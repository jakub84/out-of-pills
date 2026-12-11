import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS, type Locale } from "@/lib/i18n/locales";
import {
  hasLocalePrefix,
  isLocalizedPath,
  localizedPathname,
  resolveRequestLocale,
} from "@/lib/i18n/routing";

import type { Database } from "./database.types";

/** Auth pages for signed-out users; signed-in users are sent to `/`. */
const PUBLIC_AUTH_PATHS = ["/sign-in", "/sign-up", "/forgot-password"];

/** Paths that always pass through, regardless of session. */
const PASS_THROUGH_PATHS = ["/auth/confirm", "/auth/sign-out"];

/** Public pages, open signed in or out; the demo keeps its data in the browser tab. */
const PUBLIC_PATHS = ["/demo"];

function matches(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Where the optimistic auth check sends this request, or `null` to let it through. */
function authRedirect(pathname: string, isSignedIn: boolean): string | null {
  if (matches(pathname, PASS_THROUGH_PATHS) || matches(pathname, PUBLIC_PATHS)) return null;
  if (matches(pathname, PUBLIC_AUTH_PATHS)) return isSignedIn ? "/" : null;
  return isSignedIn ? null : "/sign-in";
}

/**
 * Refreshes the Supabase session cookies, applies optimistic auth redirects and serves each
 * page from its language's hidden `[locale]` segment. This is not the authoritative check —
 * pages and actions use `getCurrentUser()` from `@/lib/auth/dal`.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // The `[locale]` segment is internal: `/en/…` and `/pl/…` are not public URLs.
  if (hasLocalePrefix(pathname)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const { locale, setCookie } = resolveRequestLocale(
    request.cookies.get(LOCALE_COOKIE)?.value,
    request.headers.get("accept-language"),
  );
  if (setCookie) {
    // Server code handling this same request (actions, route handlers) sees the language too.
    request.cookies.set(LOCALE_COOKIE, locale);
  }

  let response = NextResponse.next({ request });
  let cacheHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          cacheHeaders = { ...cacheHeaders, ...headers };
          Object.entries(cacheHeaders).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Must run right after creating the client: it refreshes an expired session
  // and triggers setAll. Do not put other code between the two.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);

  const redirectTo = authRedirect(pathname, isSignedIn);
  if (redirectTo) {
    return withLocaleCookie(redirectWithCookies(request, redirectTo, response), locale, setCookie);
  }

  // Route handlers (`/auth/*`), Next.js internals and files are served as they are.
  if (!isLocalizedPath(pathname)) {
    return withLocaleCookie(response, locale, setCookie);
  }

  // The same visible URL serves either language, picked by the cookie, with no `Vary: Cookie`.
  // Safe on Vercel, which caches by the rewritten path (`/en/...` vs `/pl/...`); a cache placed in
  // front of it that keys on the visible URL would need `Vary: Cookie` or `private` here.
  const url = request.nextUrl.clone();
  url.pathname = localizedPathname(locale, pathname);
  // Forward the request headers, so the refreshed session and the language cookie reach the page.
  const rewrite = NextResponse.rewrite(url, { request: { headers: request.headers } });
  return withLocaleCookie(copySessionState(response, rewrite), locale, setCookie);
}

/** Builds a redirect that keeps any refreshed session cookies and cache headers. */
function redirectWithCookies(
  request: NextRequest,
  pathname: string,
  from: NextResponse,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  return copySessionState(from, NextResponse.redirect(url));
}

/** Copies the refreshed session cookies and cache headers from `from` onto `to`. */
function copySessionState(from: NextResponse, to: NextResponse): NextResponse {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  from.headers.forEach((value, key) => {
    if (["cache-control", "expires", "pragma"].includes(key.toLowerCase())) {
      to.headers.set(key, value);
    }
  });
  return to;
}

/** Stores the negotiated language when the request had no valid cookie. */
function withLocaleCookie(response: NextResponse, locale: Locale, setCookie: boolean): NextResponse {
  if (setCookie) response.cookies.set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS);
  return response;
}

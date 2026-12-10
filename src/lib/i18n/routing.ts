import { hasLocale, type Locale } from "./locales";
import { negotiateLocale } from "./negotiate";

/**
 * Pure routing decisions for the proxy: which language a request gets, and where it is
 * rewritten to inside the hidden `[locale]` segment. URLs never show the language.
 */

/** The request's language: a valid cookie wins; otherwise `Accept-Language` decides and the cookie must be (re)set. */
export function resolveRequestLocale(
  cookieValue: string | undefined,
  acceptLanguage: string | null,
): { locale: Locale; setCookie: boolean } {
  if (hasLocale(cookieValue)) return { locale: cookieValue, setCookie: false };
  return { locale: negotiateLocale(acceptLanguage), setCookie: true };
}

/** `/en`, `/pl/…`: the segment is internal, so such a URL is answered with 404, never double-prefixed. */
export function hasLocalePrefix(pathname: string): boolean {
  return hasLocale(pathname.split("/")[1]);
}

/**
 * Whether a path is a page under `[locale]`. Excluded: the `/auth/*` route handlers (outside
 * `[locale]`), Next.js internals (`/_next/*`, `/__nextjs*`) and anything that looks like a file
 * (a dot in the last segment, e.g. `/robots.txt`), which must keep resolving as-is.
 */
export function isLocalizedPath(pathname: string): boolean {
  if (pathname === "/auth" || pathname.startsWith("/auth/")) return false;
  if (pathname.startsWith("/_next/") || pathname.startsWith("/__nextjs")) return false;
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  return !lastSegment.includes(".");
}

/** `/` → `/pl`, `/demo/profiles/new` → `/pl/demo/profiles/new`. */
export function localizedPathname(locale: Locale, pathname: string): string {
  return pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
}

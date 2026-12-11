import "server-only";

import { cookies } from "next/headers";

import { DEFAULT_LOCALE, hasLocale, LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS, type Locale } from "./locales";

/**
 * The request's language, from the cookie the proxy sets. For server actions and route
 * handlers only: pages and layouts read `params.locale`, which keeps their shells static.
 */
export async function getRequestLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return hasLocale(value) ? value : DEFAULT_LOCALE;
}

/** Server-side write of the language cookie (server actions and route handlers). */
export async function setLocaleCookie(locale: Locale): Promise<void> {
  (await cookies()).set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS);
}

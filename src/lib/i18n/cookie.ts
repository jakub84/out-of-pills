import { LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS, type Locale } from "./locales";

/**
 * Browser-side write of the language cookie (the demo and the auth-screen toggle), with the
 * same attributes the proxy uses. The server-side writer is `setLocaleCookie` in `./server`.
 */
export function writeLocaleCookie(locale: Locale): void {
  const { path, maxAge, sameSite } = LOCALE_COOKIE_OPTIONS;
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=${path}; max-age=${maxAge}; samesite=${sameSite}`;
}

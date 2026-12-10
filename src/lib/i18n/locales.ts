/** The app's languages. English is the source of the dictionaries; Polish mirrors it. */
export const LOCALES = ["en", "pl"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Cookie holding the chosen language; set by the proxy, Settings and the auth toggle. */
export const LOCALE_COOKIE = "locale";

/** One year, in seconds. */
const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Shared by the proxy, the server helper and the client writer, so every copy matches. */
export const LOCALE_COOKIE_OPTIONS = {
  path: "/",
  maxAge: LOCALE_COOKIE_MAX_AGE,
  sameSite: "lax",
} as const;

export function hasLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

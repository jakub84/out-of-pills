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

/**
 * Each language's name in that language ("English", "Polski"), so a reader can find their own
 * whatever the page's language is. The same in every dictionary, hence kept here.
 */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", pl: "Polski" };

/** Outcome of saving a language choice (the workspace's `setLanguage`). */
export type LanguageResult = { status: "success" } | { status: "error"; message: string };

import { hasLocale, type Locale } from "./locales";

/**
 * One-shot note that the language was just changed, kept in `sessionStorage` across the full
 * reload that applies it: the toast fired before the reload would be lost with the old page.
 */
const CHANGE_NOTICE_KEY = "out-of-pills-language-changed";

/** Remembers the newly chosen language until the reloaded page shows its toast. */
export function noteLanguageChange(locale: Locale): void {
  try {
    window.sessionStorage.setItem(CHANGE_NOTICE_KEY, locale);
  } catch {
    // Storage blocked: the language still changes, only the confirmation toast is skipped.
  }
}

/** The language noted before the reload, once: reading it clears the note. */
export function takeLanguageChange(): Locale | null {
  try {
    const value = window.sessionStorage.getItem(CHANGE_NOTICE_KEY);
    if (value === null) return null;
    window.sessionStorage.removeItem(CHANGE_NOTICE_KEY);
    return hasLocale(value) ? value : null;
  } catch {
    return null;
  }
}

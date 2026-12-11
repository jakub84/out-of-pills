import { hasLocale, type Locale } from "./locales";

/**
 * One-shot note that the language was just changed, kept in `sessionStorage` across the full
 * reload that applies it: the toast fired before the reload would be lost with the old page.
 */
export const CHANGE_NOTICE_KEY = "out-of-pills-language-changed";

/**
 * Returns the part of `sessionStorage` the note uses; a getter, because reading
 * `window.sessionStorage` itself throws when the browser blocks storage. Tests pass a fake.
 */
export type ChangeNoticeStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type GetChangeNoticeStorage = () => ChangeNoticeStorage;

/** Remembers the newly chosen language until the reloaded page shows its toast. */
export function noteLanguageChange(storage: GetChangeNoticeStorage, locale: Locale): void {
  try {
    storage().setItem(CHANGE_NOTICE_KEY, locale);
  } catch {
    // Storage blocked: the language still changes, only the confirmation toast is skipped.
  }
}

/** The language noted before the reload, once: reading it clears the note. */
export function takeLanguageChange(storage: GetChangeNoticeStorage): Locale | null {
  try {
    const store = storage();
    const value = store.getItem(CHANGE_NOTICE_KEY);
    if (value === null) return null;
    store.removeItem(CHANGE_NOTICE_KEY);
    return hasLocale(value) ? value : null;
  } catch {
    return null;
  }
}

import type { Locale } from "./locales";

const INTL_TAGS: Record<Locale, string> = { en: "en-GB", pl: "pl-PL" };

/** The `Intl` tag for a locale: British English dates, Polish dates and numbers. */
export function intlTag(locale: Locale): string {
  return INTL_TAGS[locale];
}

/**
 * Plural forms by `Intl.PluralRules` category. English uses `one`/`other`; Polish also needs
 * `few` (2–4, 22–24…) and `many` (5–21, 25…); fractions fall into `other`.
 */
export type PluralForms = {
  one: string;
  few?: string;
  many?: string;
  other: string;
};

const pluralRules = new Map<Locale, Intl.PluralRules>();

function rulesFor(locale: Locale): Intl.PluralRules {
  let rules = pluralRules.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(intlTag(locale));
    pluralRules.set(locale, rules);
  }
  return rules;
}

/** Picks the form for `n`; a category the caller left out falls back to `other`. */
export function plural(locale: Locale, n: number, forms: PluralForms): string {
  const category = rulesFor(locale).select(n);
  if (category === "one") return forms.one;
  if (category === "few") return forms.few ?? forms.other;
  if (category === "many") return forms.many ?? forms.other;
  return forms.other;
}

/** A plain number with the locale's decimal separator ("1.5" / "1,5") and no grouping. */
export function formatNumber(locale: Locale, n: number): string {
  return new Intl.NumberFormat(intlTag(locale), { useGrouping: false }).format(n);
}

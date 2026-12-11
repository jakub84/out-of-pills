import { DEFAULT_LOCALE, hasLocale, type Locale } from "./locales";

/**
 * Picks the language for a first visit from the `Accept-Language` header: the supported
 * language with the highest weight (ties keep header order), or English when none matches.
 */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;

  let best: Locale = DEFAULT_LOCALE;
  let bestWeight = 0;

  for (const entry of acceptLanguage.split(",")) {
    const [tag, ...params] = entry.trim().split(";");
    const language = tag.trim().split("-")[0].toLowerCase();
    if (!hasLocale(language)) continue;

    const weight = parseWeight(params);
    if (weight > bestWeight) {
      best = language;
      bestWeight = weight;
    }
  }

  return best;
}

/** Reads `q=…` (default 1); a malformed or out-of-range weight counts as 0. */
function parseWeight(params: string[]): number {
  const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
  if (q === undefined) return 1;
  const value = Number(q.slice(2));
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 0;
}

"use client";

import { createContext, use, useMemo, type ReactNode } from "react";

import { getMessages, type Messages } from "@/lib/i18n";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";

type I18n = { locale: Locale; t: Messages };

// English outside a provider, so shared components (the shadcn primitives in src/components/ui/)
// still render if something is ever drawn outside the [locale] root layout.
const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, t: getMessages(DEFAULT_LOCALE) });

/**
 * Gives client components the page's language and its dictionary. Takes only the locale string:
 * the dictionaries hold functions, which can't cross the server→client boundary.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: getMessages(locale) }), [locale]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  return use(I18nContext);
}

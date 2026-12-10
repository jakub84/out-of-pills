"use client";

import { createContext, use, useMemo, type ReactNode } from "react";

import { getMessages, type Messages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";

type I18n = { locale: Locale; t: Messages };

const I18nContext = createContext<I18n | null>(null);

/**
 * Gives client components the page's language and its dictionary. Takes only the locale string:
 * the dictionaries hold functions, which can't cross the server→client boundary.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: getMessages(locale) }), [locale]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const context = use(I18nContext);
  if (!context) throw new Error("useI18n() must be used inside <I18nProvider>.");
  return context;
}

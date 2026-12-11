"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { useI18n } from "@/components/i18n/i18n-provider";
import { languageChangedMessage } from "@/lib/feedback/messages";
import { takeLanguageChange } from "@/lib/i18n/change-notice";

/**
 * Confirms a language change after the reload that applied it, in the new language. Mounted
 * in the root layout after the `Toaster`, so the Toaster is listening when this effect runs.
 * Shown only when the page really is in the chosen language.
 */
export function LanguageToast() {
  const { locale } = useI18n();

  useEffect(() => {
    if (takeLanguageChange(() => window.sessionStorage) === locale) toast.success(languageChangedMessage(locale));
  }, [locale]);

  return null;
}

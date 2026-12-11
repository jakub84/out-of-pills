"use client";

import { Fragment, useState } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { writeLocaleCookie } from "@/lib/i18n/cookie";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

/**
 * "English · Polski" on the signed-out screens (FR-025), to fix a wrong guess from the browser
 * before signing in: it changes only this browser's cookie, then reloads in that language.
 * A signed-in account's stored language takes over again at sign-in.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const [switching, setSwitching] = useState(false);

  function choose(next: Locale) {
    if (next === locale || switching) return;
    setSwitching(true);
    writeLocaleCookie(next);
    window.location.reload();
  }

  return (
    <nav aria-label={t.languageToggle.label} className={cn("flex items-center gap-1", className)}>
      {LOCALES.map((option, index) => {
        const current = option === locale;
        return (
          <Fragment key={option}>
            {index > 0 ? (
              <span aria-hidden className="text-sm text-muted-foreground">
                ·
              </span>
            ) : null}
            <Button
              type="button"
              variant="link"
              size="xs"
              lang={option}
              aria-pressed={current}
              disabled={switching}
              onClick={() => choose(option)}
              className={cn(
                "px-1.5 text-sm",
                current ? "font-semibold text-foreground hover:no-underline" : "text-primary",
              )}
            >
              {LOCALE_NAMES[option]}
            </Button>
          </Fragment>
        );
      })}
    </nav>
  );
}

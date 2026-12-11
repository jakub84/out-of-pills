"use client";

import { useId, useState, useTransition } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useWorkspaceActions } from "@/components/workspace/workspace-provider";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import { noteLanguageChange } from "@/lib/i18n/change-notice";
import { hasLocale, LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

/**
 * Settings "Language" (FR-025): English or Polski, each named in its own language, the page's
 * language selected. Picking the other saves it through the workspace (the account and cookie
 * in the app, the cookie only in the demo), then reloads the page so nothing stays in the old
 * language; the toast follows after the reload. An error stays inline.
 */
export function LanguageSection() {
  const { locale, t } = useI18n();
  const { setLanguage } = useWorkspaceActions();
  const [isPending, startTransition] = useTransition();
  // The language being saved; it stays chosen while the page reloads.
  const [chosen, setChosen] = useState<Locale | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ids = useId();
  const headingId = `${ids}-heading`;
  const statusId = `${ids}-status`;
  const busy = isPending || chosen !== null;

  function choose(value: string) {
    if (!hasLocale(value) || value === locale || busy) return;
    setError(null);
    setChosen(value);
    startTransition(async () => {
      // A failed request already showed an error toast: just let the user try again.
      const result = await runSaveAction(() => setLanguage(value), null, locale);
      if (result?.status === "success") {
        noteLanguageChange(() => window.sessionStorage, value);
        window.location.reload();
        return;
      }
      setChosen(null);
      if (result?.status === "error") setError(result.message);
    });
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="font-heading text-2xl font-normal text-foreground sm:text-[32px]">
          {t.settings.language.heading}
        </h2>
        <p className="text-base text-brand-subtle">{t.settings.language.intro}</p>
      </div>
      <RadioGroup
        aria-labelledby={headingId}
        aria-describedby={busy ? statusId : undefined}
        value={chosen ?? locale}
        onValueChange={choose}
        disabled={busy}
        className="grid grid-cols-2 gap-3 sm:max-w-[367px] sm:gap-4"
      >
        {LOCALES.map((option) => {
          const selected = option === (chosen ?? locale);
          const itemId = `${ids}-${option}`;
          return (
            <Label
              key={option}
              htmlFor={itemId}
              lang={option}
              className={cn(
                "flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border bg-card px-4 text-center text-[15px] font-semibold text-foreground transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed",
                selected
                  ? "border-primary bg-primary-tint shadow-[inset_0_0_0_1px_var(--primary)]"
                  : "border-border hover:bg-muted",
              )}
            >
              <RadioGroupItem id={itemId} value={option} className="sr-only" />
              {LOCALE_NAMES[option]}
            </Label>
          );
        })}
      </RadioGroup>
      <p id={statusId} aria-live="polite" className="text-sm text-brand-subtle">
        {busy ? t.settings.language.saving : null}
      </p>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}

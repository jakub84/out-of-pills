"use client";

import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import { useId, type FormEvent } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNumber } from "@/lib/i18n/format";
import { formatDays, formatShortDate } from "@/lib/medications/format";
import type { Stock } from "@/lib/medications/stock";
import {
  PILLS_LEFT_MAX,
  parseAmount,
  type MedicationFieldErrors,
  type MedicationInput,
} from "@/lib/medications/validation";
import { cn } from "@/lib/utils";
import { ChipGroup } from "./chip-group";
import {
  DOSE_CHIPS,
  OTHER,
  PACKAGE_CHIPS,
  chipOptions,
  packageSizeOf,
  type MedicationDraft,
} from "./medication-draft";
import { ScheduleFields, type ScheduleFieldIds } from "./schedule-fields";
import { urgencyBgClass } from "./urgency";

/** Element ids of the focusable fields, so the wizard can move focus to them. */
export type DetailsFieldIds = {
  name: string;
  packageGroup: string;
  packageOther: string;
  pills: string;
  doseGroup: string;
  doseOther: string;
  schedule: ScheduleFieldIds;
};

/** Which half of the details this step shows. */
export type DetailsSection = "stock" | "dosage";

type MedicationDetailsStepProps = {
  section: DetailsSection;
  draft: MedicationDraft;
  /** Today in Warsaw (YYYY-MM-DD) from the server. */
  today: string;
  input: MedicationInput;
  preview: Stock | null;
  errors: MedicationFieldErrors;
  fieldIds: DetailsFieldIds;
  onChange: (patch: Partial<MedicationDraft>, field: keyof MedicationFieldErrors) => void;
  onNext: () => void;
  /** Back to step 1; dosage section only. */
  onBack?: () => void;
};

/**
 * Steps 1 and 2 of the add-medication wizard (mock 177:601, split in two): `stock` asks for
 * the name, package size and tablets left; `dosage` for the schedule and tablets per dose,
 * with the run-out preview.
 */
export function MedicationDetailsStep({
  section,
  draft,
  today,
  input,
  preview,
  errors,
  fieldIds,
  onChange,
  onNext,
  onBack,
}: MedicationDetailsStepProps) {
  const { locale, t: messages } = useI18n();
  const t = messages.medications;
  const ids = useId();
  const id = (suffix: string) => `${ids}-${suffix}`;
  const packageSize = packageSizeOf(draft);
  const doseLabel = draft.scheduleKind === "daily" ? t.tabletsPerDay : t.tabletsPerDose;

  function stepPills(delta: number) {
    const current = parseAmount(input.pillsLeft) ?? 0;
    const next = Math.min(PILLS_LEFT_MAX, Math.max(0, current + delta));
    onChange({ pillsMode: "manual", pillsManual: String(next) }, "pillsLeft");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNext();
  }

  const pillsOptions =
    packageSize === null
      ? []
      : [
          { value: "full", label: t.add.fullPackage(formatNumber(locale, packageSize)) },
          { value: "double", label: t.add.twoPackages(formatNumber(locale, packageSize * 2)) },
        ];

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-12 overflow-y-auto px-5 py-6 sm:px-8">
        {section === "stock" ? (
          <>
            {/* Name and strength */}
            <div className="flex flex-col gap-3">
              <Label htmlFor={fieldIds.name} className="font-semibold">
                {t.nameLabel}
              </Label>
              <Input
                id={fieldIds.name}
                autoComplete="off"
                aria-required
                value={draft.name}
                onChange={(event) => onChange({ name: event.target.value }, "name")}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? `${id("name-error")} ${id("name-hint")}` : id("name-hint")}
              />
              <FieldError id={id("name-error")} message={errors.name} />
              <p id={id("name-hint")} className="text-[13px] text-brand-subtle">
                {t.add.nameHint}
              </p>
            </div>

            {/* Package size */}
            <div className="flex flex-col gap-3">
              <p id={id("package-label")} className="text-sm font-semibold text-foreground">
                {t.packageLabel}
              </p>
              <ChipGroup
                id={fieldIds.packageGroup}
                labelledBy={id("package-label")}
                describedBy={errors.packageSize ? id("package-error") : undefined}
                options={chipOptions(PACKAGE_CHIPS, locale)}
                value={draft.packageChoice}
                invalid={Boolean(errors.packageSize) && draft.packageChoice !== OTHER}
                onValueChange={(value) => onChange({ packageChoice: value }, "packageSize")}
              />
              {draft.packageChoice === OTHER ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={fieldIds.packageOther} className="text-[13px] font-normal">
                    {t.packageOtherLabel}
                  </Label>
                  <Input
                    id={fieldIds.packageOther}
                    inputMode="numeric"
                    autoComplete="off"
                    value={draft.packageOther}
                    onChange={(event) =>
                      onChange({ packageOther: event.target.value }, "packageSize")
                    }
                    aria-invalid={errors.packageSize ? true : undefined}
                    aria-describedby={errors.packageSize ? id("package-error") : undefined}
                    className="max-w-[160px]"
                  />
                </div>
              ) : null}
              <FieldError id={id("package-error")} message={errors.packageSize} />
            </div>

            {/* Tablets left now */}
            <div className="flex flex-col gap-3">
              <Label htmlFor={fieldIds.pills} className="font-semibold">
                {t.pillsLeftLabel}
              </Label>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  aria-label={t.oneLess}
                  onClick={() => stepPills(-1)}
                  className="rounded-full"
                >
                  <Minus aria-hidden />
                </Button>
                <Input
                  id={fieldIds.pills}
                  inputMode="decimal"
                  autoComplete="off"
                  aria-required
                  value={input.pillsLeft}
                  onChange={(event) =>
                    onChange({ pillsMode: "manual", pillsManual: event.target.value }, "pillsLeft")
                  }
                  aria-invalid={errors.pillsLeft ? true : undefined}
                  aria-describedby={
                    errors.pillsLeft ? `${id("pills-error")} ${id("pills-hint")}` : id("pills-hint")
                  }
                  className="max-w-[120px] text-center"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  aria-label={t.oneMore}
                  onClick={() => stepPills(1)}
                  className="rounded-full"
                >
                  <Plus aria-hidden />
                </Button>
              </div>
              <FieldError id={id("pills-error")} message={errors.pillsLeft} />
              {pillsOptions.length > 0 ? (
                <>
                  <p id={id("pills-chips-label")} className="sr-only">
                    {t.add.fillFromPackage}
                  </p>
                  <ChipGroup
                    labelledBy={id("pills-chips-label")}
                    options={pillsOptions}
                    value={draft.pillsMode === "manual" ? "" : draft.pillsMode}
                    onValueChange={(value) => {
                      if (value === "full" || value === "double") {
                        onChange({ pillsMode: value }, "pillsLeft");
                      }
                    }}
                  />
                </>
              ) : null}
              <p id={id("pills-hint")} className="text-[13px] text-brand-subtle">
                {t.add.pillsHint}
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Schedule */}
            <ScheduleFields
              draft={draft}
              today={today}
              error={errors.schedule}
              ids={fieldIds.schedule}
              onChange={(patch) => onChange(patch, "schedule")}
            />

            {/* Dose */}
            <div className="flex flex-col gap-3">
              <p id={id("dose-label")} className="text-sm font-semibold text-foreground">
                {doseLabel}
              </p>
              <ChipGroup
                id={fieldIds.doseGroup}
                labelledBy={id("dose-label")}
                describedBy={errors.dailyDose ? id("dose-error") : undefined}
                options={chipOptions(DOSE_CHIPS, locale)}
                value={draft.doseChoice}
                invalid={Boolean(errors.dailyDose) && draft.doseChoice !== OTHER}
                onValueChange={(value) => onChange({ doseChoice: value }, "dailyDose")}
              />
              {draft.doseChoice === OTHER ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={fieldIds.doseOther} className="text-[13px] font-normal">
                    {t.doseOther(doseLabel, formatNumber(locale, 1.5))}
                  </Label>
                  <Input
                    id={fieldIds.doseOther}
                    inputMode="decimal"
                    autoComplete="off"
                    value={draft.doseOther}
                    onChange={(event) => onChange({ doseOther: event.target.value }, "dailyDose")}
                    aria-invalid={errors.dailyDose ? true : undefined}
                    aria-describedby={errors.dailyDose ? id("dose-error") : undefined}
                    className="max-w-[160px]"
                  />
                </div>
              ) : null}
              <FieldError id={id("dose-error")} message={errors.dailyDose} />
            </div>
          </>
        )}
      </div>

      <div
        className={cn(
          "flex flex-col gap-4 border-t px-5 py-5 sm:flex-row sm:items-center sm:px-8",
          section === "dosage" ? "sm:justify-between" : "sm:justify-end",
        )}
      >
        {/* The preview needs the dose, so it shows once the dosage is on screen. */}
        {section === "dosage" ? <StockPreview preview={preview} /> : null}
        <div className="flex gap-4 sm:shrink-0">
          {section === "stock" ? (
            <DialogClose asChild>
              <Button type="button" variant="outline" size="lg" className="flex-1 sm:flex-none">
                {messages.common.cancel}
              </Button>
            </DialogClose>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onBack}
              className="flex-1 sm:flex-none"
            >
              <ArrowLeft data-icon="inline-start" aria-hidden />
              {messages.common.back}
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1 sm:flex-none">
            {section === "stock" ? t.add.nextDosage : t.add.nextReview}
            <ArrowRight data-icon="inline-end" aria-hidden />
          </Button>
        </div>
      </div>
    </form>
  );
}

/** "Lasts N days · until Fri 13 Nov" with an urgency dot; announced as it changes. */
function StockPreview({ preview }: { preview: Stock | null }) {
  const { locale, t } = useI18n();
  return (
    <p aria-live="polite" className="flex min-w-0 items-center gap-2 text-sm text-foreground">
      {preview ? (
        <>
          <span
            aria-hidden
            className={cn("size-2.5 shrink-0 rounded-full", urgencyBgClass[preview.urgency])}
          />
          {preview.runOutDate ? (
            <span>
              {t.medications.lasts}{" "}
              <span className="font-semibold">{formatDays(preview.daysLeft, locale)}</span> ·{" "}
              {t.medications.until}{" "}
              <span className="font-semibold">{formatShortDate(preview.runOutDate, locale)}</span>
            </span>
          ) : (
            <span>{t.medications.notEnoughForDose}</span>
          )}
        </>
      ) : (
        <span className="text-brand-subtle">{t.medications.add.previewEmpty}</span>
      )}
    </p>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

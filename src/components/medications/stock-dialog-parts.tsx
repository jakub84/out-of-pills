"use client";

import { Minus, Plus } from "lucide-react";
import { useActionState, useRef, useState, type FormEvent, type Ref } from "react";
import { toast } from "sonner";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readField } from "@/lib/auth/validation";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import { formatDays, formatShortDate, formatTablets } from "@/lib/medications/format";
import { initialStockFormState, type StockFormState } from "@/lib/medications/form-state";
import { scheduleColumns } from "@/lib/medications/schedule-columns";
import type { Schedule, Stock } from "@/lib/medications/stock";
import { parseAmount } from "@/lib/medications/validation";
import { cn } from "@/lib/utils";
import { urgencyBgClass, urgencyTextClass, urgencyTintClass } from "./urgency";
import type { GuardSave } from "@/components/dialogs/use-save-guard";

/** What the restock and correction dialogs need about one medication, from the server. */
export type StockDialogMedication = {
  id: string;
  name: string;
  dailyDose: number;
  packageSize: number;
  /** Stored baseline: tablets counted on `countedOn`; sent back as the expected baseline. */
  pillsCounted: number;
  countedOn: string;
  /** Stored pause day (null when taken); sent back as part of the expected baseline. */
  pausedOn: string | null;
  /** Stored dose days; sent back as part of the expected baseline. */
  schedule: Schedule;
};

export type StockDialogProps = {
  medication: StockDialogMedication;
  /**
   * Today in Warsaw (YYYY-MM-DD) from the server. Never the browser clock: a fast
   * device clock would push the previewed run-out date later than the real one.
   */
  today: string;
};

type StockAction = (prev: StockFormState, formData: FormData) => Promise<StockFormState>;

/**
 * Form state for one stock dialog: the typed amount, its field error (client or server),
 * and the server action wrapped so a success shows a toast and closes the dialog. A failed
 * request keeps the dialog open with the typed amount. The dialog content unmounts when
 * closed, so each opening starts from `initialAmount` again.
 */
export function useStockForm({
  action,
  initialAmount,
  validate,
  successMessage,
  guardSave,
  onSaved,
}: {
  action: StockAction;
  initialAmount: string;
  /** Client-side check of the typed amount, same rules as the server action. */
  validate: (value: string) => string | undefined;
  /** Toast text for a successful save of `tablets` from the submitted form. */
  successMessage: (tablets: number) => string;
  guardSave: GuardSave;
  onSaved: () => void;
}) {
  const { locale } = useI18n();
  const [amount, setAmount] = useState(initialAmount);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const inputRef = useRef<HTMLInputElement>(null);

  const [state, formAction, isPending] = useActionState(
    async (prev: StockFormState, formData: FormData) => {
      const result = await runSaveAction(
        () => guardSave(() => action(prev, formData)),
        initialStockFormState,
        locale,
      );
      if (result.status === "success") {
        // Non-null: the server action accepted this amount.
        toast.success(successMessage(parseAmount(readField(formData, "tablets")) as number));
        onSaved();
      } else if (result.fieldErrors?.tablets) {
        setFieldError(result.fieldErrors.tablets);
        inputRef.current?.focus();
      }
      return result;
    },
    initialStockFormState,
  );

  function changeAmount(value: string) {
    setAmount(value);
    if (fieldError) setFieldError(undefined);
  }

  /** Blocks the submit and points at the field when the amount is invalid. */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const error = validate(amount);
    if (error) {
      event.preventDefault();
      setFieldError(error);
      inputRef.current?.focus();
    }
  }

  return {
    amount,
    changeAmount,
    fieldError,
    inputRef,
    formAction,
    isPending,
    handleSubmit,
    errorMessage: state.status === "error" ? state.message : undefined,
  };
}

/** The baseline the user was shown, so the action applies only to that one. */
export function BaselineFields({ medication }: { medication: StockDialogMedication }) {
  const schedule = scheduleColumns(medication.schedule);
  return (
    <>
      <input type="hidden" name="medicationId" value={medication.id} />
      <input type="hidden" name="expectedPillsCounted" value={String(medication.pillsCounted)} />
      <input type="hidden" name="expectedCountedOn" value={medication.countedOn} />
      <input type="hidden" name="expectedDailyDose" value={String(medication.dailyDose)} />
      {/* Empty when not paused. */}
      <input type="hidden" name="expectedPausedOn" value={medication.pausedOn ?? ""} />
      {/* The stored schedule columns; the unused ones are empty. */}
      <input type="hidden" name="expectedScheduleKind" value={schedule.schedule_kind} />
      <input type="hidden" name="expectedIntervalDays" value={schedule.interval_days ?? ""} />
      <input type="hidden" name="expectedWeekdays" value={schedule.weekdays ?? ""} />
      <input type="hidden" name="expectedScheduleAnchor" value={schedule.schedule_anchor ?? ""} />
    </>
  );
}

/**
 * "<label>: 18 tabl. · 9 days · until Sat 14 Nov", "… · Ran out", or "… · Paused" (frozen
 * count, no date); optional urgency dot.
 */
export function StockLine({
  label,
  stock,
  showDot = false,
  className,
}: {
  label: string;
  stock: Stock;
  showDot?: boolean;
  className?: string;
}) {
  const { locale, t } = useI18n();
  return (
    <p className={cn("flex items-center gap-2 text-sm text-foreground", className)}>
      {showDot ? (
        <span
          aria-hidden
          className={cn("size-2.5 shrink-0 rounded-full", urgencyBgClass[stock.urgency])}
        />
      ) : null}
      <span>
        {label}:{" "}
        <span className="font-semibold">
          {t.format.tablets(formatTablets(stock.pillsLeft, locale))}
        </span>
        {" · "}
        {stock.urgency === "paused" ? (
          <span className="font-semibold text-muted-foreground">{t.urgency.label.paused}</span>
        ) : stock.runOutDate ? (
          <>
            {formatDays(stock.daysLeft, locale)} · {t.medications.until}{" "}
            <span className="font-semibold">{formatShortDate(stock.runOutDate, locale)}</span>
          </>
        ) : (
          <span className="font-semibold text-urgency-red">{t.medications.card.ranOut}</span>
        )}
      </span>
    </p>
  );
}

/**
 * One side of a before/after comparison: label, tablets, days left (urgency colour) and the
 * run-out date on their own lines. `highlight` tints it by urgency; `stock` null shows a dash.
 */
export function StockSnapshot({
  label,
  stock,
  highlight = false,
}: {
  label: string;
  stock: Stock | null;
  highlight?: boolean;
}) {
  const { locale, t } = useI18n();
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-lg border px-3 py-2.5",
        highlight && stock ? urgencyTintClass[stock.urgency] : "bg-card",
      )}
    >
      <span className="text-xs font-medium tracking-wide text-brand-subtle uppercase">{label}</span>
      {stock ? (
        <>
          <span className="font-heading text-2xl leading-7 font-bold text-foreground">
            {formatTablets(stock.pillsLeft, locale)}{" "}
            <span className="text-sm font-semibold">{t.format.tabletsUnit}</span>
          </span>
          {stock.runOutDate ? (
            <>
              <span
                className={cn(
                  "flex items-center gap-1.5 text-sm font-semibold",
                  urgencyTextClass[stock.urgency],
                )}
              >
                <span
                  aria-hidden
                  className={cn("size-2 shrink-0 rounded-full", urgencyBgClass[stock.urgency])}
                />
                {formatDays(stock.daysLeft, locale)}
              </span>
              <span className="text-xs text-brand-subtle">
                {t.medications.stock.untilDate(formatShortDate(stock.runOutDate, locale))}
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-urgency-red">{t.medications.card.ranOut}</span>
          )}
        </>
      ) : (
        <span className="font-heading text-2xl leading-7 font-bold text-brand-subtle">–</span>
      )}
    </div>
  );
}

/** Amount input with −/+ buttons (step 1); halves can be typed. */
export function AmountStepper({
  id,
  name,
  value,
  min,
  max,
  invalid,
  describedBy,
  inputRef,
  onChange,
}: {
  id: string;
  name: string;
  value: string;
  min: number;
  max: number;
  invalid: boolean;
  describedBy?: string;
  inputRef: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();

  function step(delta: number) {
    const current = parseAmount(value) ?? 0;
    onChange(String(Math.min(max, Math.max(min, current + delta))));
  }

  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        aria-label={t.medications.oneLess}
        onClick={() => step(-1)}
        className="rounded-full"
      >
        <Minus aria-hidden />
      </Button>
      <Input
        ref={inputRef}
        id={id}
        name={name}
        inputMode="decimal"
        autoComplete="off"
        aria-required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        className="max-w-[120px] text-center"
      />
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        aria-label={t.medications.oneMore}
        onClick={() => step(1)}
        className="rounded-full"
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

"use client";

import { Check } from "lucide-react";
import { useActionState, useId } from "react";
import { toast } from "sonner";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readField } from "@/lib/auth/validation";
import { displayNameSavedMessage } from "@/lib/feedback/messages";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import { initialProfileFormState, type ProfileFormState } from "@/lib/profiles/form-state";

type DisplayNameAction = (prevState: ProfileFormState, formData: FormData) => Promise<ProfileFormState>;

/**
 * Settings "Display name" (FR-024): saves the caregiver's first name and stays on the page,
 * confirming with a toast; field and server errors stay inline. The signed-in page passes the
 * server action.
 */
export function DisplayNameForm({
  defaultName,
  action,
}: {
  defaultName: string;
  action: DisplayNameAction;
}) {
  const { locale, t } = useI18n();
  const [state, formAction, isPending] = useActionState(
    async (prev: ProfileFormState, formData: FormData) => {
      // `displayName` refills the field, which React clears after a form action.
      const result = await runSaveAction<ProfileFormState>(
        () => action(prev, formData),
        { status: "idle", displayName: readField(formData, "displayName") },
        locale,
      );
      if (result.status === "success") toast.success(displayNameSavedMessage(locale));
      return result;
    },
    initialProfileFormState,
  );

  const ids = useId();
  const headingId = `${ids}-heading`;
  const inputId = `${ids}-input`;
  const hintId = `${ids}-hint`;
  const errorId = `${ids}-error`;
  const fieldError = state.fieldErrors?.displayName;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-5">
      <h2 id={headingId} className="font-heading text-2xl font-normal text-foreground sm:text-[32px]">
        {t.settings.displayName.heading}
      </h2>
      <form action={formAction} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 sm:max-w-[367px]">
          <Label htmlFor={inputId} className="font-light">
            {t.settings.displayName.label}
          </Label>
          <Input
            id={inputId}
            name="displayName"
            autoComplete="given-name"
            aria-required
            defaultValue={state.displayName ?? defaultName}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? `${errorId} ${hintId}` : hintId}
          />
          {fieldError ? (
            <p id={errorId} className="text-sm text-destructive">
              {fieldError}
            </p>
          ) : null}
          <p id={hintId} className="text-[13px] text-brand-subtle">
            {t.settings.displayName.hint}
          </p>
        </div>
        {state.status === "error" && state.message ? (
          <Alert variant="destructive">
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}
        <div>
          <Button type="submit" size="lg" disabled={isPending}>
            <Check data-icon="inline-start" aria-hidden />
            {isPending ? t.settings.displayName.saving : t.settings.displayName.save}
          </Button>
        </div>
      </form>
    </section>
  );
}

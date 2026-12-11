"use client";

import { ArrowRight } from "lucide-react";
import { useActionState } from "react";

import { TextField } from "@/app/[locale]/(auth)/_components/text-field";
import { useI18n } from "@/components/i18n/i18n-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { readField } from "@/lib/auth/validation";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import { saveDisplayName } from "@/lib/profiles/actions";
import { initialProfileFormState, type ProfileFormState } from "@/lib/profiles/form-state";

/** Onboarding step 2: the caregiver's first name. */
export function DisplayNameForm({ defaultName }: { defaultName: string }) {
  const { locale, t } = useI18n();
  const [state, formAction, isPending] = useActionState(
    (prev: ProfileFormState, formData: FormData) =>
      // `displayName` refills the field, which React clears after a form action.
      runSaveAction<ProfileFormState>(
        () => saveDisplayName(prev, formData),
        { status: "idle", displayName: readField(formData, "displayName") },
        locale,
      ),
    initialProfileFormState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <div className="w-full sm:max-w-[342px]">
        <TextField
          name="displayName"
          label={t.onboarding.name.label}
          autoComplete="given-name"
          aria-required
          defaultValue={state.displayName ?? defaultName}
          hint={t.onboarding.name.hint}
          error={state.fieldErrors?.displayName}
        />
      </div>
      {state.status === "error" && state.message ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      <div>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? t.common.saving : t.onboarding.name.next}
          <ArrowRight data-icon="inline-end" aria-hidden />
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useActionState } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "../actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { authHeadingClass, TextField } from "./text-field";

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const [state, formAction, isPending] = useActionState(
    requestPasswordReset,
    initialAuthFormState,
  );

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className={authHeadingClass}>{t.authForm.checkEmailHeading}</h1>
        <p role="status" className="text-sm text-muted-foreground">
          {state.message}.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className={authHeadingClass}>{t.forgotPassword.heading}</h1>
        <p className="text-sm text-muted-foreground">
          {t.forgotPassword.intro}
        </p>
      </div>
      <form action={formAction} className="flex flex-col gap-6">
        <TextField
          name="email"
          label={t.authForm.email}
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          error={state.fieldErrors?.email}
        />
        {state.status === "error" && state.message ? (
          <Alert variant="destructive">
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" disabled={isPending} className="mt-2 w-full">
          {isPending ? t.authForm.sending : t.forgotPassword.submit}
        </Button>
      </form>
    </div>
  );
}

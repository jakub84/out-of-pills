"use client";

import { useActionState } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { signUp } from "../actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/validation";
import { formatNumber } from "@/lib/i18n/format";
import { ResendLinkForm } from "./resend-link-form";
import { authHeadingClass, TextField } from "./text-field";

export function SignUpForm() {
  const { locale, t } = useI18n();
  const [state, formAction, isPending] = useActionState(signUp, initialAuthFormState);

  if (state.status === "success" && state.email) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className={authHeadingClass}>{t.authForm.checkEmailHeading}</h1>
        <p className="text-sm text-muted-foreground">
          {state.message}
          {t.signUp.sentLink.before}
          <span className="font-medium text-foreground">{state.email}</span>
          {t.signUp.sentLink.after}
        </p>
        <ResendLinkForm email={state.email} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className={authHeadingClass}>{t.signUp.heading}</h1>
        <p className="text-sm text-muted-foreground">
          {t.signUp.intro}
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
        <TextField
          name="password"
          label={t.authForm.password}
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          hint={t.authForm.passwordHint(formatNumber(locale, PASSWORD_MIN_LENGTH))}
          error={state.fieldErrors?.password}
        />
        {state.status === "error" && state.message ? (
          <Alert variant="destructive">
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}
        <Button type="submit" size="lg" disabled={isPending} className="mt-2 w-full">
          {isPending ? t.signUp.submitting : t.signUp.submit}
        </Button>
      </form>
    </div>
  );
}

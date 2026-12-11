"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";

import { updatePassword } from "@/app/[locale]/(auth)/actions";
import { TextField } from "@/app/[locale]/(auth)/_components/text-field";
import { useI18n } from "@/components/i18n/i18n-provider";
import {
  useNavigationPending,
  useSavedFormReset,
} from "@/components/navigation/navigation-pending";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { initialAuthFormState, type AuthFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/validation";
import { formatNumber } from "@/lib/i18n/format";
import { passwordChangedMessage } from "@/lib/feedback/messages";
import { runSaveAction } from "@/lib/feedback/run-save-action";

/** New-password form that confirms the change, returns to the app and clears itself. */
export function ResetPasswordForm({ email }: { email: string }) {
  const { formKey, markSaved } = useSavedFormReset();

  return <ResetPasswordFields key={formKey} email={email} onSaved={markSaved} />;
}

function ResetPasswordFields({ email, onSaved }: { email: string; onSaved: () => void }) {
  const { navigate } = useNavigationPending();
  const { locale, t } = useI18n();
  // Controlled: React clears uncontrolled fields after a form action, and a failed request
  // must leave what was typed.
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [state, formAction, isPending] = useActionState(
    async (prev: AuthFormState, formData: FormData) => {
      const result = await runSaveAction(
        () => updatePassword(prev, formData),
        initialAuthFormState,
        locale,
      );
      if (result.status === "success") {
        onSaved();
        toast.success(passwordChangedMessage(locale));
        navigate("/");
      }
      return result;
    },
    initialAuthFormState,
  );
  // Stays on after a success, until the app has opened.
  const isSubmitting = isPending || state.status === "success";

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <p className="min-w-0 break-all text-sm text-muted-foreground">
        {t.resetPassword.forAccount}{" "}
        <span className="font-medium text-foreground">{email}</span>
      </p>
      {/* Lets password managers attach the new password to the right account. */}
      <input type="hidden" name="username" autoComplete="username" value={email} />
      <TextField
        name="password"
        label={t.resetPassword.newPassword}
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        hint={t.authForm.passwordHint(formatNumber(locale, PASSWORD_MIN_LENGTH))}
        error={state.fieldErrors?.password}
      />
      <TextField
        name="confirmPassword"
        label={t.resetPassword.confirmPassword}
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        error={state.fieldErrors?.confirmPassword}
      />
      {state.status === "error" && state.message ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" size="lg" disabled={isSubmitting} className="mt-2 w-full">
        {isSubmitting ? t.common.saving : t.resetPassword.submit}
      </Button>
    </form>
  );
}

"use client";

import { useActionState } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { resendConfirmation } from "../actions";
import { initialAuthFormState } from "@/lib/auth/form-state";

/** "Resend link" button for the sign-up success panel and the unconfirmed sign-in state. */
export function ResendLinkForm({ email }: { email: string }) {
  const { t } = useI18n();
  const [state, formAction, isPending] = useActionState(
    resendConfirmation,
    initialAuthFormState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="email" value={email} />
      <Button type="submit" variant="outline" size="lg" disabled={isPending} className="w-full">
        {isPending ? t.authForm.sending : t.authForm.resendLink}
      </Button>
      {state.message ? (
        <p
          role="status"
          className={
            state.status === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

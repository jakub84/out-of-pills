import { notFound } from "next/navigation";
import { Suspense } from "react";

import { authHeadingClass } from "@/app/[locale]/(auth)/_components/text-field";
import { AuthCard } from "@/app/[locale]/_components/auth-card";
import { getCurrentUser } from "@/lib/auth/dal";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";
import { ResetPasswordForm } from "./_components/reset-password-form";

export function generateMetadata({ params }: PageProps<"/[locale]/reset-password">) {
  return pageTitle(params, (t) => t.metadata.chooseNewPassword);
}

/**
 * Outside the `(auth)` group: requires the session created by the recovery link.
 * Signed-out visitors are redirected to `/sign-in` by the proxy and by `getCurrentUser()`.
 */
export default async function ResetPasswordPage({ params }: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <AuthCard languageToggle={false}>
      <div className="flex flex-col gap-4">
        <h1 className={authHeadingClass}>{t.resetPassword.heading}</h1>
        <Suspense
          fallback={<p className="text-sm text-muted-foreground">{t.common.loading}</p>}
        >
          <SignedInResetForm />
        </Suspense>
      </div>
    </AuthCard>
  );
}

/** Reads the session, so it must stay inside the Suspense boundary above. */
async function SignedInResetForm() {
  const user = await getCurrentUser();
  return <ResetPasswordForm email={user.email} />;
}

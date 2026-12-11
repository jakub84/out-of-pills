import Link from "next/link";
import { notFound } from "next/navigation";

import { AuthCard } from "@/app/[locale]/_components/auth-card";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";

import { ForgotPasswordForm } from "../_components/forgot-password-form";
import { linkClass } from "../_components/text-field";

export function generateMetadata({ params }: PageProps<"/[locale]/forgot-password">) {
  return pageTitle(params, (t) => t.metadata.resetPassword);
}

export default async function ForgotPasswordPage({
  params,
}: PageProps<"/[locale]/forgot-password">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <AuthCard>
      <div className="flex flex-col gap-6">
        <ForgotPasswordForm />
        <p className="text-center text-sm text-muted-foreground">
          {t.forgotPassword.rememberedIt}{" "}
          <Link href="/sign-in" className={linkClass}>
            {t.forgotPassword.backToLogIn}
          </Link>
        </p>
      </div>
    </AuthCard>
  );
}

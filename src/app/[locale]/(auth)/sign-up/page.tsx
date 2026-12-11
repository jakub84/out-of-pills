import Link from "next/link";
import { notFound } from "next/navigation";

import { AuthCard } from "@/app/[locale]/_components/auth-card";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";

import { SignUpForm } from "../_components/sign-up-form";
import { linkClass } from "../_components/text-field";

export function generateMetadata({ params }: PageProps<"/[locale]/sign-up">) {
  return pageTitle(params, (t) => t.metadata.createAccount);
}

export default async function SignUpPage({ params }: PageProps<"/[locale]/sign-up">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <AuthCard>
      <div className="flex flex-col gap-6">
        <SignUpForm />
        <p className="text-center text-sm text-muted-foreground">
          {t.signUp.haveAccount}{" "}
          <Link href="/sign-in" className={linkClass}>
            {t.signUp.logIn}
          </Link>
        </p>
      </div>
    </AuthCard>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthCard } from "@/app/[locale]/_components/auth-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getMessages } from "@/lib/i18n";
import { hasLocale, type Locale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";
import { SignInForm } from "../_components/sign-in-form";
import { SignInIntro } from "../_components/sign-in-intro";
import { TryDemoButton } from "../_components/try-demo-button";
import { authHeadingClass, linkClass } from "../_components/text-field";

export function generateMetadata({ params }: PageProps<"/[locale]/sign-in">) {
  return pageTitle(params, (t) => t.metadata.logIn);
}

export default async function SignInPage({ params, searchParams }: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <AuthCard aside={<SignInIntro locale={locale} />}>
      <div className="flex flex-col gap-4">
        <h1 className={authHeadingClass}>{t.signIn.heading}</h1>
        {/* searchParams is request data: keep it behind Suspense so the page shell stays static. */}
        <Suspense fallback={null}>
          <LinkErrorNotice locale={locale} searchParams={searchParams} />
        </Suspense>
        <SignInForm />
        <TryDemoButton locale={locale} />
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {t.signIn.noAccount}{" "}
          <Link href="/sign-up" className={linkClass}>
            {t.signIn.signUp}
          </Link>
        </p>
      </div>
    </AuthCard>
  );
}

async function LinkErrorNotice({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: PageProps<"/[locale]/sign-in">["searchParams"];
}) {
  const { error } = await searchParams;
  if (error !== "link-invalid") return null;
  const t = getMessages(locale);

  return (
    <Alert variant="destructive">
      <AlertTitle>{t.signIn.linkInvalidTitle}</AlertTitle>
      <AlertDescription>{t.signIn.linkInvalidBody}</AlertDescription>
    </Alert>
  );
}

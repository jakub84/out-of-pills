import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DemoReady } from "@/components/demo/demo-provider";
import { DemoNewProfileForm } from "@/components/demo/demo-profile-forms";
import { PageLoader } from "@/components/navigation/page-loader";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";

/** Demo "+ Add new": lands on the new sample-store profile. */
export default async function DemoNewProfilePage({ params }: PageProps<"/[locale]/demo/profiles/new">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-8">
        <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
          {getMessages(locale).profiles.addTitle}
        </h1>
        <Suspense fallback={<PageLoader locale={locale} />}>
          <DemoReady>
            <DemoNewProfileForm />
          </DemoReady>
        </Suspense>
      </div>
    </div>
  );
}

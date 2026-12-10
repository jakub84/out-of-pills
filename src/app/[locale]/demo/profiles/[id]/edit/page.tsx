import { Suspense } from "react";

import { DemoReady } from "@/components/demo/demo-provider";
import { DemoEditProfileForm } from "@/components/demo/demo-profile-forms";
import { PageLoader } from "@/components/navigation/page-loader";

/** Demo "Edit profile": lands back on the profile. */
export default function DemoEditProfilePage() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-8">
        <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
          Edit profile
        </h1>
        {/* Reads the route params. */}
        <Suspense fallback={<PageLoader />}>
          <DemoReady>
            <DemoEditProfileForm />
          </DemoReady>
        </Suspense>
      </div>
    </div>
  );
}

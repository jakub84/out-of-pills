import { Suspense } from "react";

import { DemoReady } from "@/components/demo/demo-provider";
import { DemoEditProfileForm } from "@/components/demo/demo-profile-forms";
import { EditProfileLoader, EditProfileTitle } from "@/components/profiles/edit-profile-title";

/** Demo "Edit profile": lands back on the profile. */
export default function DemoEditProfilePage() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-8">
        <EditProfileTitle />
        {/* Reads the route params. */}
        <Suspense fallback={<EditProfileLoader />}>
          <DemoReady>
            <DemoEditProfileForm />
          </DemoReady>
        </Suspense>
      </div>
    </div>
  );
}

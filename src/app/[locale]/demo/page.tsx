import { Suspense } from "react";

import { DemoReady } from "@/components/demo/demo-provider";
import { DemoProfileScreen } from "@/components/demo/demo-profile-screen";
import { PageLoader } from "@/components/navigation/page-loader";

/** Demo main screen: the selected sample profile and its medication stock. */
export default function DemoHome() {
  return (
    // The demo layout's `relative isolate` wrapper anchors the header illustration, above the banner.
    <div className="w-full">
      <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
        {/* Reads the search params. */}
        <Suspense fallback={<PageLoader />}>
          <DemoReady>
            <DemoProfileScreen />
          </DemoReady>
        </Suspense>
      </div>
    </div>
  );
}

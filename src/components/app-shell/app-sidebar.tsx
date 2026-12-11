import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { Locale } from "@/lib/i18n/locales";
import { listAllMedications } from "@/lib/medications/dal";
import { todayInWarsaw } from "@/lib/medications/stock";
import { listProfiles } from "@/lib/profiles/dal";
import { buildProfileNavItems } from "@/lib/profiles/nav-items";
import { ProfileNav } from "./profile-nav";
import { SidebarAccount } from "./sidebar-account";
import { SidebarFrame } from "./sidebar-frame";

/**
 * Signed-in sidebar: the caregiver's profiles, oldest first, a red dot on those with a
 * medication running out, and "+ Add new", with the signed-in account at the bottom.
 */
export function AppSidebar({ locale }: { locale: Locale }) {
  return (
    <SidebarFrame
      locale={locale}
      profiles={
        // Reads the session and the URL: keep it behind Suspense.
        <Suspense fallback={<ProfileNavSkeleton />}>
          <SidebarProfiles />
        </Suspense>
      }
      footer={
        // Reads the session: keep it behind Suspense.
        <Suspense fallback={<SidebarAccountSkeleton />}>
          <SidebarAccount locale={locale} />
        </Suspense>
      }
    />
  );
}

/**
 * The dots are an extra: if medications fail to load, the profile list still works.
 * Returns `null` on failure, so the counts can tell "none" from "unknown".
 */
async function loadMedicationsForDots() {
  try {
    return await listAllMedications();
  } catch (error) {
    // Lets Next's own control-flow errors (redirects, dynamic rendering) through.
    unstable_rethrow(error);
    console.error("Failed to load medications for the sidebar", error);
    return null;
  }
}

async function SidebarProfiles() {
  const [profiles, medications] = await Promise.all([listProfiles(), loadMedicationsForDots()]);
  return <ProfileNav profiles={buildProfileNavItems(profiles, medications, todayInWarsaw())} />;
}

/** Same shape as `SidebarAccount`: name and email, then the Settings and Sign out rows. */
function SidebarAccountSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3 group-data-[collapsible=icon]:items-center">
      <div className="flex flex-col gap-1.5 group-data-[collapsible=icon]:hidden">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3 w-36" />
      </div>
      <div className="flex flex-col gap-1 group-data-[collapsible=icon]:items-center">
        <Skeleton className="h-[37px] w-20 group-data-[collapsible=icon]:size-9" />
        <Skeleton className="h-[37px] w-24 group-data-[collapsible=icon]:size-9" />
      </div>
    </div>
  );
}

function ProfileNavSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      {["w-24", "w-16"].map((width) => (
        <div
          key={width}
          className="flex h-12 items-center gap-3 px-7 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className={`h-4 ${width} group-data-[collapsible=icon]:hidden`} />
        </div>
      ))}
    </div>
  );
}

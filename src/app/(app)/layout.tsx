import { Suspense, type ReactNode } from "react";

import { AppFooter } from "@/components/app-shell/app-footer";
import { AppHeader } from "@/components/app-shell/app-header";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import { HeaderSidebarTrigger } from "@/components/app-shell/header-sidebar-trigger";
import { UserGreeting, UserMenu } from "@/components/app-shell/user-menu";
import { PendingRegion } from "@/components/navigation/navigation-pending";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WorkspaceProvider, type WorkspaceActions } from "@/components/workspace/workspace-provider";
import {
  addMedication,
  addPackage,
  correctPillCount,
  editMedication,
  pauseMedication,
  removeMedication,
  resumeMedication,
} from "@/lib/medications/actions";
import { createProfile, deleteProfile, updateProfile } from "@/lib/profiles/actions";

// The shared dialogs reach the server actions only through this context.
const SERVER_ACTIONS: WorkspaceActions = {
  addMedication,
  addPackage,
  correctPillCount,
  editMedication,
  pauseMedication,
  resumeMedication,
  removeMedication,
  createProfile,
  updateProfile,
  deleteProfile,
};

/**
 * Signed-in shell (mock 176:226): sticky header, profiles sidebar, main area.
 * `defaultOpen` is static on purpose: reading the `sidebar_state` cookie here would be
 * request-time work outside `<Suspense>`, which `cacheComponents` rejects.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider basePath="" actions={SERVER_ACTIONS}>
      {/* TooltipProvider: collapsed sidebar rows show the profile name on hover. */}
      <TooltipProvider>
        <SidebarProvider defaultOpen className="flex-col">
          <AppHeader className="sticky top-0 z-20" leading={<HeaderSidebarTrigger />}>
            {/* Reads the session: keep it behind Suspense so the shell stays static. */}
            <Suspense fallback={<Skeleton className="hidden size-8 rounded-full sm:block" />}>
              <UserGreeting />
              <UserMenu />
            </Suspense>
          </AppHeader>
          <div className="flex flex-1">
            <AppSidebar />
            <SidebarInset>
              <PendingRegion>{children}</PendingRegion>
              <AppFooter />
            </SidebarInset>
          </div>
        </SidebarProvider>
      </TooltipProvider>
    </WorkspaceProvider>
  );
}

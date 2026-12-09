import type { ReactNode } from "react";

import { Sidebar, SidebarContent, SidebarFooter } from "@/components/ui/sidebar";
import { SidebarEdgeToggle } from "./sidebar-edge-toggle";

const HEADING_ID = "sidebar-profiles-heading";

/**
 * Left sidebar frame (mock 176:226): the "Profiles:" list and a footer, filled by the caller,
 * so the signed-in app and the demo share it. No data access here.
 * Below `md` the shadcn Sidebar renders itself as a Sheet.
 */
export function SidebarFrame({ profiles, footer }: { profiles: ReactNode; footer: ReactNode }) {
  return (
    // On desktop the sidebar sits under the sticky header instead of covering it.
    // Collapsing leaves an icon rail with the avatars and "+ Add new".
    <Sidebar
      collapsible="icon"
      className="top-(--header-height) h-[calc(100svh-var(--header-height))]!"
    >
      <SidebarEdgeToggle />
      <SidebarContent className="pt-8 group-data-[collapsible=icon]:overflow-visible">
        <nav aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
          {/* Stays in the accessibility tree when collapsed: it labels the nav. */}
          <h2
            id={HEADING_ID}
            className="h-5 px-7 text-sm font-medium text-foreground group-data-[collapsible=icon]:sr-only"
          >
            Profiles:
          </h2>
          {profiles}
        </nav>
      </SidebarContent>
      <SidebarFooter className="gap-0 border-t border-sidebar-border px-7 py-5 group-data-[collapsible=icon]:px-0">
        {footer}
      </SidebarFooter>
    </Sidebar>
  );
}

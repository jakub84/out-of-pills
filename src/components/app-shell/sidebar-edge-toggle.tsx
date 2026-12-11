"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";

/**
 * Desktop toggle sitting on the sidebar's right border: collapses the sidebar to its
 * icon rail (avatars and "+ Add new") and expands it again. Phones use the header trigger.
 */
export function SidebarEdgeToggle() {
  const { state, toggleSidebar } = useSidebar();
  const { t } = useI18n();
  const expanded = state === "expanded";
  const Icon = expanded ? PanelLeftClose : PanelLeftOpen;

  return (
    <Button
      type="button"
      size="icon-sm"
      onClick={toggleSidebar}
      aria-label={expanded ? t.shell.collapseProfiles : t.shell.expandProfiles}
      aria-expanded={expanded}
      className="absolute top-6 -right-4 z-20 hidden rounded-full shadow-sm md:inline-flex"
    >
      <Icon aria-hidden />
    </Button>
  );
}

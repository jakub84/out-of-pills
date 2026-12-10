"use client";

import { Settings } from "lucide-react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { PendingLink } from "@/components/navigation/navigation-pending";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { useWorkspacePaths } from "@/components/workspace/workspace-provider";

/**
 * "Settings" in the sidebar footer, styled by the caller like the footer's other buttons; on
 * the collapsed icon rail only the icon stays. On phones it closes the sidebar sheet.
 */
export function SidebarSettingsLink({ className }: { className?: string }) {
  const { t } = useI18n();
  const paths = useWorkspacePaths();
  const { setOpenMobile } = useSidebar();

  return (
    <Button asChild variant="link" size="md" title={t.settings.title} className={className}>
      <PendingLink href={paths.settings} onClick={() => setOpenMobile(false)}>
        {/* Only on the icon rail, where the label is hidden. */}
        <Settings aria-hidden className="hidden group-data-[collapsible=icon]:block" />
        <span className="group-data-[collapsible=icon]:sr-only">{t.settings.title}</span>
      </PendingLink>
    </Button>
  );
}

/** "Settings" in the header avatar menu. */
export function SettingsMenuItem() {
  const { t } = useI18n();
  const paths = useWorkspacePaths();

  return (
    <DropdownMenuItem asChild>
      <PendingLink href={paths.settings}>
        <Settings aria-hidden />
        {t.settings.title}
      </PendingLink>
    </DropdownMenuItem>
  );
}

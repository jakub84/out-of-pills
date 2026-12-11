"use client";

import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { useNavigationPending } from "@/components/navigation/navigation-pending";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuAction, useSidebar } from "@/components/ui/sidebar";
import { useWorkspacePaths } from "@/components/workspace/workspace-provider";
import type { ProfileNavItem } from "@/lib/profiles/nav-items";
import { DeleteProfileDialog } from "./delete-profile-dialog";

type OpenDialog = "delete" | null;

type ProfileOptionsMenuProps = {
  profile: Pick<ProfileNavItem, "id" | "name" | "medicationCount">;
};

/**
 * The selected sidebar row's "⋯" (mock 176:226). "Edit profile" opens the edit page;
 * "Delete profile" opens its confirmation. Render it inside the row's `SidebarMenuItem`,
 * after its `SidebarMenuButton`; the icon rail hides it.
 */
export function ProfileOptionsMenu({ profile }: ProfileOptionsMenuProps) {
  const { navigate } = useNavigationPending();
  const paths = useWorkspacePaths();
  const { setOpenMobile } = useSidebar();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { t } = useI18n();

  function openEditPage() {
    navigate(paths.editProfile(profile.id));
    // On phones the sidebar is a sheet: close it once a destination is chosen.
    setOpenMobile(false);
  }

  /** Open state of one dialog; closing it closes whichever dialog is open. */
  function dialogProps(name: Exclude<OpenDialog, null>) {
    return {
      open: dialog === name,
      onOpenChange: (open: boolean) => setDialog(open ? name : null),
    };
  }

  return (
    <>
      <DropdownMenu>
        {/* Centred in the 48px row; the row's name truncates before it (see ProfileNav). */}
        <DropdownMenuTrigger asChild>
          <SidebarMenuAction
            aria-label={t.common.optionsFor(profile.name)}
            className="top-1/2 right-3 w-7 -translate-y-1/2 [&>svg]:size-5"
          >
            <Ellipsis aria-hidden />
          </SidebarMenuAction>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="bottom" align="end" className="w-48">
          <DropdownMenuItem onSelect={openEditPage}>
            <Pencil aria-hidden />
            {t.profiles.editTitle}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 aria-hidden />
            {t.profiles.deleteTitle}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Outside the dropdown, which unmounts its items once it closes. */}
      <DeleteProfileDialog profile={profile} {...dialogProps("delete")} />
    </>
  );
}

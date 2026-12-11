"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";

import { FORM_DIALOG_CONTENT_CLASS } from "@/components/dialogs/form-dialog";
import { useSaveGuard, type GuardSave } from "@/components/dialogs/use-save-guard";
import { useI18n } from "@/components/i18n/i18n-provider";
import { useNavigationPending } from "@/components/navigation/navigation-pending";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSidebar } from "@/components/ui/sidebar";
import { useWorkspaceActions, useWorkspacePaths } from "@/components/workspace/workspace-provider";
import { profileDeletedMessage } from "@/lib/feedback/messages";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import type { Messages } from "@/lib/i18n";
import { initialProfileFormState, type ProfileFormState } from "@/lib/profiles/form-state";
import type { ProfileNavItem } from "@/lib/profiles/nav-items";

type DeleteDialogProfile = Pick<ProfileNavItem, "id" | "name" | "medicationCount">;

/** What goes with the profile; without a count (failed to load) it never claims a number. */
function deletionImpact(t: Messages["profiles"]["delete"], medicationCount: number | null): string {
  if (medicationCount === null) return t.impactUnknown;
  if (medicationCount === 0) return t.impactNone;
  return t.impactCount(medicationCount);
}

/**
 * Delete confirmation (FR-005): the caller leaves the profile, and the last caregiver to leave
 * deletes it with its medications. Controlled — the sidebar row's options menu opens it.
 */
export function DeleteProfileDialog({
  profile,
  open,
  onOpenChange,
}: {
  profile: DeleteDialogProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const guard = useSaveGuard(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={guard.onOpenChange}>
      <DialogContent className={FORM_DIALOG_CONTENT_CLASS}>
        {/* Content unmounts when closed, so every opening starts without an old error. */}
        <DeleteProfileForm
          profile={profile}
          guardSave={guard.guardSave}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function DeleteProfileForm({
  profile,
  guardSave,
  onSaved,
}: {
  profile: DeleteDialogProfile;
  guardSave: GuardSave;
  onSaved: () => void;
}) {
  const { navigate } = useNavigationPending();
  const { locale, t } = useI18n();
  const { deleteProfile } = useWorkspaceActions();
  const paths = useWorkspacePaths();
  const { setOpenMobile } = useSidebar();
  // Frozen once the deletion succeeds, so the dialog keeps the name it opened with while it
  // closes, even if the sidebar re-renders before it unmounts.
  const [frozen, setFrozen] = useState<DeleteDialogProfile | null>(null);
  const shown = frozen ?? profile;

  const [state, formAction, isPending] = useActionState(
    async (prev: ProfileFormState, formData: FormData) => {
      // A failed request keeps the dialog open.
      const result = await runSaveAction(
        () => guardSave(() => deleteProfile(prev, formData)),
        initialProfileFormState,
        locale,
      );
      if (result.status === "success") {
        setFrozen(shown);
        // First: the row unmounts after the revalidation, taking the dialog with it.
        toast.success(profileDeletedMessage(locale, shown.name));
        onSaved();
        // On phones the sidebar is a sheet: close it along with the dialog.
        setOpenMobile(false);
        // Leaves `?profile=<id>` or the edit page: home shows the oldest remaining profile,
        // or sends the caregiver to onboarding when none remain.
        navigate(paths.home);
      }
      return result;
    },
    initialProfileFormState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="profileId" value={shown.id} />

      <DialogHeader className="gap-1.5 pr-8">
        <DialogTitle className="font-heading text-2xl font-normal break-words">
          {t.profiles.delete.title(shown.name)}
        </DialogTitle>
        <DialogDescription className="text-brand-subtle">
          {deletionImpact(t.profiles.delete, shown.medicationCount)} {t.profiles.delete.irreversible}
        </DialogDescription>
      </DialogHeader>

      {state.status === "error" && state.message ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-3 sm:justify-end">
        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={isPending}
            className="flex-1 sm:flex-none"
          >
            {t.common.cancel}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          variant="destructive"
          size="lg"
          disabled={isPending}
          className="flex-1 sm:flex-none"
        >
          {isPending ? t.profiles.delete.deleting : t.profiles.deleteTitle}
        </Button>
      </div>
    </form>
  );
}

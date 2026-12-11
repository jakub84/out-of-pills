"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";

import { FORM_DIALOG_CONTENT_CLASS } from "@/components/dialogs/form-dialog";
import { useSaveGuard, type GuardSave } from "@/components/dialogs/use-save-guard";
import { useI18n } from "@/components/i18n/i18n-provider";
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
import { useWorkspaceActions } from "@/components/workspace/workspace-provider";
import { medicationRemovedMessage } from "@/lib/feedback/messages";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import { initialStockFormState, type StockFormState } from "@/lib/medications/form-state";
import type { StockDialogMedication } from "./stock-dialog-parts";

type RemoveDialogMedication = Pick<StockDialogMedication, "id" | "name" | "pausedOn">;

/**
 * Remove confirmation (FR-013): deletes the medication and its stock for good; pausing stays
 * the reversible alternative. Controlled — the card's options menu opens it.
 */
export function RemoveMedicationDialog({
  medication,
  open,
  onOpenChange,
}: {
  medication: RemoveDialogMedication;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const guard = useSaveGuard(onOpenChange);

  return (
    <Dialog open={open} onOpenChange={guard.onOpenChange}>
      <DialogContent className={FORM_DIALOG_CONTENT_CLASS}>
        {/* Content unmounts when closed, so every opening starts without an old error. */}
        <RemoveMedicationForm
          medication={medication}
          guardSave={guard.guardSave}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function RemoveMedicationForm({
  medication,
  guardSave,
  onSaved,
}: {
  medication: RemoveDialogMedication;
  guardSave: GuardSave;
  onSaved: () => void;
}) {
  const { removeMedication } = useWorkspaceActions();
  const { locale, t: messages } = useI18n();
  const t = messages.medications.remove;
  // Frozen once the removal succeeds, so the dialog keeps the name it opened with while it
  // closes, even if the card re-renders before it unmounts.
  const [frozen, setFrozen] = useState<RemoveDialogMedication | null>(null);
  const shown = frozen ?? medication;
  const paused = shown.pausedOn !== null;

  const [state, formAction, isPending] = useActionState(
    async (prev: StockFormState, formData: FormData) => {
      // A failed request keeps the dialog open.
      const result = await runSaveAction(
        () => guardSave(() => removeMedication(prev, formData)),
        initialStockFormState,
        locale,
      );
      if (result.status === "success") {
        setFrozen(shown);
        // Before closing: the card unmounts after the revalidation, taking the dialog with it.
        toast.success(medicationRemovedMessage(locale, shown.name));
        onSaved();
      }
      return result;
    },
    initialStockFormState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="medicationId" value={shown.id} />

      <DialogHeader className="gap-1.5 pr-8">
        <DialogTitle className="font-heading text-2xl font-normal break-words">
          {t.title(shown.name)}
        </DialogTitle>
        <DialogDescription className="text-brand-subtle">
          {t.description(shown.name)}
          {paused ? null : t.pauseInstead}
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
            {messages.common.cancel}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          variant="destructive"
          size="lg"
          disabled={isPending}
          className="flex-1 sm:flex-none"
        >
          {isPending ? t.removing : messages.medications.menu.remove}
        </Button>
      </div>
    </form>
  );
}

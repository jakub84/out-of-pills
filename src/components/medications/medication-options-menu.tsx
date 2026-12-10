"use client";

import { Ellipsis, Pause, Pencil, Play, Scale, Trash2 } from "lucide-react";
import { useState } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CorrectCountDialog } from "./correct-count-dialog";
import { EditMedicationDialog } from "./edit-medication-dialog";
import { PauseMedicationDialog } from "./pause-medication-dialog";
import { RemoveMedicationDialog } from "./remove-medication-dialog";
import type { StockDialogProps } from "./stock-dialog-parts";

type OpenDialog = "correct" | "edit" | "pause" | "remove" | null;

/**
 * The card's "⋯" menu (mock 45:1930): "Correct count", "Edit", "Pause" (or "Resume" while
 * paused) and "Remove" each open their dialog.
 */
export function MedicationOptionsMenu({ medication, today }: StockDialogProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const paused = medication.pausedOn !== null;
  const { t } = useI18n();
  const menu = t.medications.menu;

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
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-xs" aria-label={t.common.optionsFor(medication.name)}>
            <Ellipsis className="size-6" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={() => setDialog("correct")}>
            <Scale aria-hidden />
            {menu.correctCount}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("edit")}>
            <Pencil aria-hidden />
            {menu.edit}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("pause")}>
            {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
            {paused ? menu.resume : menu.pause}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("remove")}>
            <Trash2 aria-hidden />
            {menu.remove}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <CorrectCountDialog medication={medication} today={today} {...dialogProps("correct")} />
      <EditMedicationDialog medication={medication} today={today} {...dialogProps("edit")} />
      <PauseMedicationDialog medication={medication} today={today} {...dialogProps("pause")} />
      <RemoveMedicationDialog medication={medication} {...dialogProps("remove")} />
    </>
  );
}

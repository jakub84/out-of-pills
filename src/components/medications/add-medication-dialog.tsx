"use client";

import { Plus } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";

import { useSaveGuard, type GuardSave } from "@/components/dialogs/use-save-guard";
import { useI18n } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useWorkspaceActions } from "@/components/workspace/workspace-provider";
import { readField } from "@/lib/auth/validation";
import { medicationAddedMessage } from "@/lib/feedback/messages";
import { runSaveAction } from "@/lib/feedback/run-save-action";
import {
  initialMedicationFormState,
  type MedicationFormState,
} from "@/lib/medications/form-state";
import {
  validateMedication,
  type MedicationField,
  type MedicationFieldErrors,
} from "@/lib/medications/validation";
import { cn } from "@/lib/utils";
import { focusChipGroup } from "./chip-group";
import { MedicationDetailsStep, type DetailsFieldIds } from "./medication-details-step";
import {
  OTHER,
  changeSchedule,
  draftInput,
  initialDraft,
  previewStock,
  type MedicationDraft,
} from "./medication-draft";
import { MedicationReviewStep } from "./medication-review-step";
import { focusScheduleField, scheduleFieldIds } from "./schedule-fields";

type AddMedicationDialogProps = {
  profileId: string;
  profileName: string;
  /**
   * Today in Warsaw (YYYY-MM-DD) from the server, like the database's `counted_on`.
   * Never the browser clock: a fast device clock would push the previewed
   * run-out date later than the real one.
   */
  today: string;
};

type Step = 1 | 2 | 3;

const FIELD_ORDER: MedicationField[] = ["name", "packageSize", "pillsLeft", "schedule", "dailyDose"];
/** The step that asks for each field. */
const FIELD_STEP: Record<MedicationField, 1 | 2> = {
  name: 1,
  packageSize: 1,
  pillsLeft: 1,
  schedule: 2,
  dailyDose: 2,
};

/** "Add medication" button and the three-step dialog (mocks 177:601, 182:300). */
export function AddMedicationDialog({ profileId, profileName, today }: AddMedicationDialogProps) {
  const [open, setOpen] = useState(false);
  const { onOpenChange, guardSave } = useSaveGuard(setOpen);
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="lg">
          <Plus data-icon="inline-start" aria-hidden />
          {t.medications.add.button}
        </Button>
      </DialogTrigger>
      <DialogContent
        className={cn(
          // Phones: full screen. From sm: a centred dialog.
          "top-0 left-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0",
          "sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[min(92dvh,900px)] sm:max-w-[640px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
        )}
      >
        {/* Content unmounts when closed, so every opening starts a fresh wizard. */}
        <AddMedicationWizard
          profileId={profileId}
          profileName={profileName}
          today={today}
          guardSave={guardSave}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function AddMedicationWizard({
  profileId,
  profileName,
  today,
  guardSave,
  onSaved,
}: AddMedicationDialogProps & { guardSave: GuardSave; onSaved: () => void }) {
  const { addMedication } = useWorkspaceActions();
  const { locale, t } = useI18n();
  const steps = t.medications.add.steps;
  const [step, setStep] = useState<Step>(1);
  const [draft, setDraft] = useState<MedicationDraft>(initialDraft);
  const [errors, setErrors] = useState<MedicationFieldErrors>({});

  const titleRef = useRef<HTMLHeadingElement>(null);
  const baseId = useId();
  const fieldIds: DetailsFieldIds = {
    name: `${baseId}-name`,
    packageGroup: `${baseId}-package`,
    packageOther: `${baseId}-package-other`,
    pills: `${baseId}-pills`,
    doseGroup: `${baseId}-dose`,
    doseOther: `${baseId}-dose-other`,
    schedule: scheduleFieldIds(baseId),
  };

  const [state, formAction, isPending] = useActionState(
    async (prev: MedicationFormState, formData: FormData) => {
      // A failed request keeps the wizard on this step, with the draft in its state.
      const result = await runSaveAction(
        () => guardSave(() => addMedication(prev, formData)),
        initialMedicationFormState,
        locale,
      );
      if (result.status === "success") {
        toast.success(medicationAddedMessage(locale, readField(formData, "name")));
        onSaved();
      } else if (result.fieldErrors) {
        const fieldErrors = result.fieldErrors;
        setErrors(fieldErrors);
        const first = FIELD_ORDER.find((field) => fieldErrors[field]);
        setStep(first ? FIELD_STEP[first] : 1);
      }
      return result;
    },
    initialMedicationFormState,
  );

  const input = draftInput(draft, today);
  const preview = previewStock(input, today);
  const validated = validateMedication(input, locale, today);

  function focusElement(id: string) {
    document.getElementById(id)?.focus();
  }

  function focusField(field: MedicationField) {
    switch (field) {
      case "name":
        focusElement(fieldIds.name);
        break;
      case "packageSize":
        if (draft.packageChoice === OTHER) focusElement(fieldIds.packageOther);
        else focusChipGroup(fieldIds.packageGroup);
        break;
      case "pillsLeft":
        focusElement(fieldIds.pills);
        break;
      case "dailyDose":
        if (draft.doseChoice === OTHER) focusElement(fieldIds.doseOther);
        else focusChipGroup(fieldIds.doseGroup);
        break;
      case "schedule":
        focusScheduleField(fieldIds.schedule, draft);
        break;
    }
  }

  function goToStep(next: Step, focus?: MedicationField) {
    // Render the step synchronously so focus can move into it.
    flushSync(() => setStep(next));
    if (focus) focusField(focus);
    else titleRef.current?.focus();
  }

  function handleChange(patch: Partial<MedicationDraft>, field: MedicationField) {
    setDraft((current) => (field === "schedule" ? changeSchedule(current, patch) : { ...current, ...patch }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  /**
   * Checks the fields of the current step and of every step before it; fields of later steps
   * wait for their own step. An error sends the user to the step that asks for the field.
   */
  function handleNext() {
    const current = step === 1 ? 1 : 2;
    const fieldErrors: MedicationFieldErrors = {};
    if (!validated.ok) {
      for (const field of FIELD_ORDER) {
        if (FIELD_STEP[field] <= current) fieldErrors[field] = validated.fieldErrors[field];
      }
      // "Left now" still follows an invalid package size: only the package needs fixing.
      if (draft.pillsMode !== "manual" && fieldErrors.packageSize) fieldErrors.pillsLeft = undefined;
    }
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (first) {
      setErrors(fieldErrors);
      if (FIELD_STEP[first] === step) focusField(first);
      else goToStep(FIELD_STEP[first], first);
      return;
    }
    setErrors({});
    goToStep(step === 1 ? 2 : 3);
  }

  return (
    <>
      <DialogHeader className="gap-3 border-b px-5 pt-5 pb-4 pr-12 sm:px-8 sm:pt-7">
        <DialogTitle
          ref={titleRef}
          tabIndex={-1}
          className="font-heading text-2xl font-normal outline-none sm:text-[28px]"
        >
          {t.medications.add.title}
        </DialogTitle>
        <DialogDescription className="text-brand-subtle">
          {t.medications.add.stepDescription(profileName, step, steps.length, steps[step - 1])}
        </DialogDescription>
        <ol aria-hidden className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm sm:gap-x-4">
          {steps.map((label, index) => {
            const number = index + 1;
            const current = number === step;
            return (
              <li
                key={label}
                className={cn(
                  "flex items-center gap-2",
                  // Connector line between steps.
                  index > 0 && "before:mr-1 before:h-px before:w-4 before:bg-border sm:before:mr-2 sm:before:w-14",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                    current
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {number}
                </span>
                {/* Phones show only the current step's label, so the three steps fit one row. */}
                <span
                  className={
                    current ? "font-semibold text-foreground" : "hidden text-muted-foreground sm:inline"
                  }
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </DialogHeader>

      {step === 3 && validated.ok && preview ? (
        <MedicationReviewStep
          profileId={profileId}
          values={validated.values}
          stock={preview}
          formAction={formAction}
          isPending={isPending}
          errorMessage={state.status === "error" ? state.message : undefined}
          onBack={() => goToStep(2)}
          onChangeField={(field) => goToStep(FIELD_STEP[field], field)}
        />
      ) : (
        <MedicationDetailsStep
          // A new key per step: the form remounts, so its scroll starts at the top.
          key={step === 1 ? "stock" : "dosage"}
          section={step === 1 ? "stock" : "dosage"}
          draft={draft}
          today={today}
          input={input}
          preview={preview}
          errors={errors}
          fieldIds={fieldIds}
          onChange={handleChange}
          onNext={handleNext}
          onBack={() => goToStep(1)}
        />
      )}
    </>
  );
}

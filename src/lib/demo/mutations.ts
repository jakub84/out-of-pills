// The demo's data changes: one function per workspace action, applied to the tab's demo copy.
// They read the same form fields and return the same form states as the server actions, with
// the same validation and stock maths, so dialogs, inline errors and toasts behave as in the app.
// Messages are in `locale`, the page's language, as the server actions' are in the request's.
// Pure: the state passed in is never changed; nothing here reaches Supabase.

import { readField } from "@/lib/auth/validation";
import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import type { MedicationFormState, StockFormState } from "@/lib/medications/form-state";
import {
  addPackage as addPackageToStock,
  correctCount,
  editStock,
  pauseStock,
  resumeStock,
  type StockInput,
} from "@/lib/medications/stock";
import { UUID_PATTERN, matchesBaseline, readBaseline, readScheduleInput } from "@/lib/medications/stock-form";
import type { ProfileMedication } from "@/lib/medications/types";
import {
  parseAmount,
  validateMedication,
  validateMedicationEdit,
  validatePackageAmount,
  validatePackageSize,
  validatePillsLeft,
  validateResultingCount,
} from "@/lib/medications/validation";
import type { ProfileFormState } from "@/lib/profiles/form-state";
import type { Profile } from "@/lib/profiles/types";
import { validateProfileFields, type AvatarColor, type ProfileAvatar, type ProfileKind } from "@/lib/profiles/validation";
import type { DemoState } from "./state";

export type DemoMutation<Result> = (
  state: DemoState,
  formData: FormData,
  today: string,
  locale: Locale,
) => { state: DemoState; result: Result };

/** Unchanged demo plus an error result. */
function refuse<Result>(state: DemoState, result: Result): { state: DemoState; result: Result } {
  return { state, result };
}

// ---------------------------------------------------------------------------
// Medications
// ---------------------------------------------------------------------------

export const addMedication: DemoMutation<MedicationFormState> = (state, formData, today, locale) => {
  const profileId = readField(formData, "profileId");
  const validated = validateMedication(
    {
      name: readField(formData, "name"),
      packageSize: readField(formData, "packageSize"),
      pillsLeft: readField(formData, "pillsLeft"),
      dailyDose: readField(formData, "dailyDose"),
      ...readScheduleInput(formData),
    },
    locale,
    today,
  );
  if (!validated.ok) {
    return refuse(state, { status: "error", fieldErrors: validated.fieldErrors });
  }
  if (!state.profiles.some((profile) => profile.id === profileId)) {
    return refuse(state, { status: "error", message: getMessages(locale).errors.generic });
  }

  const { name, packageSize, pillsLeft, dailyDose, schedule } = validated.values;
  const medication: ProfileMedication = {
    id: crypto.randomUUID(),
    profileId,
    name,
    packageSize,
    pillsCounted: pillsLeft,
    dailyDose,
    schedule,
    countedOn: today,
    pausedOn: null,
  };
  return {
    state: { ...state, medications: [...state.medications, medication] },
    result: { status: "success" },
  };
};

type GuardedUpdate = {
  /** New baseline from the stored one, or the error to show (e.g. pausing a paused medication). */
  rebase: (stored: Required<StockInput>, today: string) => StockInput | { error: string };
  /** Optional check of the resulting count; reported as `invalid`. */
  validateResult?: (pillsCounted: number) => string | undefined;
  name?: string;
  packageSize?: number;
};

type GuardedOutcome =
  | { status: "success" }
  | { status: "error"; message: string }
  | { status: "invalid"; error: string };

function storedStock(medication: ProfileMedication): Required<StockInput> {
  const { pillsCounted, countedOn, dailyDose, pausedOn, schedule } = medication;
  return { pillsCounted, countedOn, dailyDose, pausedOn, schedule };
}

/**
 * Rewrites a medication's baseline to the rebase result, but only when the stored baseline is
 * still the one the dialog showed (as the server action's guarded update does), so a second
 * submit of the same screen gets the stale error instead of applying twice.
 */
function guardedUpdate(
  state: DemoState,
  formData: FormData,
  today: string,
  locale: Locale,
  update: GuardedUpdate,
): { state: DemoState; outcome: GuardedOutcome } {
  const errors = getMessages(locale).errors;
  const baseline = readBaseline(formData);
  const medication = baseline && state.medications.find((m) => m.id === baseline.medicationId);
  if (!baseline || !medication) {
    return { state, outcome: { status: "error", message: errors.generic } };
  }
  const stored = storedStock(medication);
  if (!matchesBaseline(stored, baseline)) {
    return { state, outcome: { status: "error", message: errors.stale } };
  }

  const next = update.rebase(stored, today);
  if ("error" in next) {
    return { state, outcome: { status: "error", message: next.error } };
  }
  const resultError = update.validateResult?.(next.pillsCounted);
  if (resultError) {
    return { state, outcome: { status: "invalid", error: resultError } };
  }

  const updated: ProfileMedication = {
    ...medication,
    pillsCounted: next.pillsCounted,
    countedOn: next.countedOn,
    dailyDose: next.dailyDose,
    pausedOn: next.pausedOn,
    schedule: next.schedule ?? medication.schedule,
    name: update.name ?? medication.name,
    packageSize: update.packageSize ?? medication.packageSize,
  };
  return {
    state: {
      ...state,
      medications: state.medications.map((m) => (m.id === updated.id ? updated : m)),
    },
    outcome: { status: "success" },
  };
}

type StockUpdate = Omit<GuardedUpdate, "rebase"> & {
  validateTablets: (value: string) => string | undefined;
  rebase: (stored: Required<StockInput>, today: string, tablets: number) => StockInput | { error: string };
};

/** Restock and correction: validates `tablets`, then runs the guarded update. */
function updateStock(
  state: DemoState,
  formData: FormData,
  today: string,
  locale: Locale,
  update: StockUpdate,
): { state: DemoState; result: StockFormState } {
  const tabletsInput = readField(formData, "tablets");
  const tabletsError = update.validateTablets(tabletsInput);
  if (tabletsError) {
    return refuse(state, { status: "error", fieldErrors: { tablets: tabletsError } });
  }
  // Non-null: validated above.
  const tablets = parseAmount(tabletsInput) as number;

  const { state: next, outcome } = guardedUpdate(state, formData, today, locale, {
    ...update,
    rebase: (stored, day) => update.rebase(stored, day, tablets),
  });
  if (outcome.status === "invalid") {
    return refuse(state, { status: "error", fieldErrors: { tablets: outcome.error } });
  }
  return { state: next, result: outcome };
}

/** Today's tablets left plus `tablets`; an optional `packageSize` becomes the remembered size. */
export const addPackage: DemoMutation<StockFormState> = (state, formData, today, locale) => {
  const errors = getMessages(locale).errors;
  const packageSizeInput = readField(formData, "packageSize");
  if (packageSizeInput && validatePackageSize(packageSizeInput, locale)) {
    return refuse(state, { status: "error", message: errors.generic });
  }
  return updateStock(state, formData, today, locale, {
    validateTablets: (value) => validatePackageAmount(value, locale),
    rebase: (stored, day, tablets) =>
      stored.pausedOn !== null ? { error: errors.generic } : addPackageToStock(stored, day, tablets),
    validateResult: (pillsCounted) => validateResultingCount(pillsCounted, locale),
    packageSize: packageSizeInput ? (parseAmount(packageSizeInput) as number) : undefined,
  });
};

/** Exactly `tablets` left, counted today; the pause state is kept. */
export const correctPillCount: DemoMutation<StockFormState> = (state, formData, today, locale) =>
  updateStock(state, formData, today, locale, {
    validateTablets: (value) => validatePillsLeft(value, locale),
    rebase: correctCount,
  });

/** Name, package size, dose and schedule, rebased to today like the server action. */
export const editMedication: DemoMutation<MedicationFormState> = (state, formData, today, locale) => {
  const errors = getMessages(locale).errors;
  const pillsMode = readField(formData, "pillsMode");
  if (pillsMode !== "auto" && pillsMode !== "manual") {
    return refuse(state, { status: "error", message: errors.generic });
  }
  const validated = validateMedicationEdit(
    {
      name: readField(formData, "name"),
      packageSize: readField(formData, "packageSize"),
      dailyDose: readField(formData, "dailyDose"),
      pillsMode,
      pillsLeft: readField(formData, "pillsLeft"),
      ...readScheduleInput(formData),
    },
    locale,
    today,
  );
  if (!validated.ok) {
    return refuse(state, { status: "error", fieldErrors: validated.fieldErrors });
  }

  const { name, packageSize, dailyDose, pillsLeft, schedule } = validated.values;
  // A typed count from a dialog opened the day before would still hold yesterday's dose.
  if (pillsMode === "manual" && readField(formData, "shownOn") !== today) {
    return refuse(state, { status: "error", message: errors.dayChanged });
  }
  const { state: next, outcome } = guardedUpdate(state, formData, today, locale, {
    rebase: (stored, day) => editStock(stored, day, { dailyDose, schedule, pillsLeft }),
    name,
    packageSize,
  });
  if (outcome.status === "invalid") {
    return refuse(state, { status: "error", fieldErrors: { pillsLeft: outcome.error } });
  }
  return { state: next, result: outcome };
};

/** Statuses without a result check: `invalid` cannot happen. */
function stockResult(outcome: GuardedOutcome, locale: Locale): StockFormState {
  return outcome.status === "invalid"
    ? { status: "error", message: getMessages(locale).errors.generic }
    : outcome;
}

/** Today's dose is still taken, then the stock is frozen from today. */
export const pauseMedication: DemoMutation<StockFormState> = (state, formData, today, locale) => {
  const { stale } = getMessages(locale).errors;
  const { state: next, outcome } = guardedUpdate(state, formData, today, locale, {
    rebase: (stored, day) => (stored.pausedOn !== null ? { error: stale } : pauseStock(stored, day)),
  });
  return { state: next, result: stockResult(outcome, locale) };
};

/** The frozen count, counted today; an every-N-days schedule restarts today. */
export const resumeMedication: DemoMutation<StockFormState> = (state, formData, today, locale) => {
  const { stale } = getMessages(locale).errors;
  const { state: next, outcome } = guardedUpdate(state, formData, today, locale, {
    rebase: (stored, day) => (stored.pausedOn === null ? { error: stale } : resumeStock(stored, day)),
  });
  return { state: next, result: stockResult(outcome, locale) };
};

/** Removes one medication; one already gone counts as removed, as on the server. */
export const removeMedication: DemoMutation<StockFormState> = (state, formData, _today, locale) => {
  const medicationId = readField(formData, "medicationId");
  if (!UUID_PATTERN.test(medicationId)) {
    return refuse(state, { status: "error", message: getMessages(locale).errors.generic });
  }
  if (!state.medications.some((m) => m.id === medicationId)) {
    return { state, result: { status: "success" } };
  }
  return {
    state: { ...state, medications: state.medications.filter((m) => m.id !== medicationId) },
    result: { status: "success" },
  };
};

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

/** The profile form's fields, validated; an empty `avatar` means "No avatar". */
function readProfile(
  formData: FormData,
  locale: Locale,
): { ok: true; fields: Omit<Profile, "id"> } | { ok: false; result: ProfileFormState } {
  const name = readField(formData, "name");
  const kind = readField(formData, "kind");
  const avatarColor = readField(formData, "avatarColor");
  const avatar = readField(formData, "avatar");
  const fieldErrors = validateProfileFields({ name, kind, avatarColor, avatar }, locale);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, result: { status: "error", fieldErrors } };
  }
  // The casts hold: validateProfileFields checked each value against its list.
  return {
    ok: true,
    fields: {
      name,
      kind: kind as ProfileKind,
      avatarColor: avatarColor as AvatarColor,
      avatar: avatar ? (avatar as ProfileAvatar) : null,
    },
  };
}

/** Adds a profile at the end of the list; the form then opens it. */
export const createProfile: DemoMutation<ProfileFormState> = (state, formData, _today, locale) => {
  const read = readProfile(formData, locale);
  if (!read.ok) return refuse(state, read.result);
  const profile: Profile = { id: crypto.randomUUID(), ...read.fields };
  return {
    state: { ...state, profiles: [...state.profiles, profile] },
    result: { status: "success", profileId: profile.id },
  };
};

/** Saves a profile's name, type, avatar colour and avatar. */
export const updateProfile: DemoMutation<ProfileFormState> = (state, formData, _today, locale) => {
  const profileId = readField(formData, "profileId");
  const read = readProfile(formData, locale);
  if (!read.ok) return refuse(state, read.result);
  if (!state.profiles.some((profile) => profile.id === profileId)) {
    return refuse(state, { status: "error", message: getMessages(locale).errors.generic });
  }
  return {
    state: {
      ...state,
      profiles: state.profiles.map((profile) =>
        profile.id === profileId ? { id: profileId, ...read.fields } : profile,
      ),
    },
    result: { status: "success", profileId },
  };
};

/** Deletes a profile and its medications; one already gone counts as deleted, as on the server. */
export const deleteProfile: DemoMutation<ProfileFormState> = (state, formData, _today, locale) => {
  const profileId = readField(formData, "profileId");
  if (!UUID_PATTERN.test(profileId)) {
    return refuse(state, { status: "error", message: getMessages(locale).errors.generic });
  }
  return {
    state: {
      ...state,
      profiles: state.profiles.filter((profile) => profile.id !== profileId),
      medications: state.medications.filter((m) => m.profileId !== profileId),
    },
    result: { status: "success" },
  };
};

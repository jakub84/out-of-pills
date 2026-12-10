import type { PluralForms } from "../format";

/**
 * English dictionary: the source of truth for every user-facing text. `pl.ts` is typed as
 * `Messages`, so a key missing there fails type-checking. Groups are added per area.
 * Functions build whole phrases around values the caller has already formatted for the locale.
 */
export const en = {
  common: {
    appName: "Out of Pills",
  },
  settings: {
    /** Page heading, tab title and the "Settings" entry in the sidebar and avatar menu. */
    title: "Settings",
    displayName: {
      heading: "Display name",
      label: "Your first name",
      hint: "Shown in the greeting at the top and in the sidebar.",
      save: "Save",
      saving: "Saving…",
    },
    language: {
      heading: "Language",
      intro: "Choose the language of the whole app.",
      saving: "Switching the language…",
      saveError: "Couldn't change the language. Please try again.",
    },
  },
  languageToggle: {
    /** Accessible name of the "English · Polski" toggle on the signed-out screens. */
    label: "Language",
  },
  /** Dates, tablet counts and dosage (`src/lib/medications/format.ts`). */
  format: {
    /** Short weekday names, Monday first (weekday-bit order: Mon = 1 … Sun = 64). */
    weekdaysShort: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    days: { one: "day", other: "days" } as PluralForms,
    /** "2 tabl." (the amount is already formatted). */
    tablets: (amount: string) => `${amount} tabl.`,
    dosageDaily: (tablets: string) => `${tablets} daily`,
    /** "1 tabl. every 3 days" (`days` is "3 days"). */
    dosageEvery: (tablets: string, days: string) => `${tablets} every ${days}`,
    /** "1 tabl. on Mon, Thu" */
    dosageOn: (tablets: string, weekdays: string) => `${tablets} on ${weekdays}`,
  },
  /** Urgency group labels (PRD FR-015 thresholds). */
  urgency: {
    label: {
      "ran-out": "Not enough for a dose",
      red: "14 days or less",
      yellow: "30 days or less",
      green: "More than 30 days",
      paused: "Paused",
    },
    /** The run-out tiles' labels below 420px, where three tiles share one row. */
    shortLabel: {
      red: "≤ 14 days",
      yellow: "≤ 30 days",
      green: "30+ days",
    },
  },
  orderList: {
    packs: { one: "pack", other: "packs" } as PluralForms,
  },
  feedback: {
    displayNameSaved: "Display name saved",
    languageChanged: "The app is now in English",
    medicationAdded: (name: string) => `${name} added`,
    medicationUpdated: (name: string) => `${name} updated`,
    medicationPaused: (name: string) => `${name} paused`,
    medicationResumed: (name: string) => `${name} resumed`,
    medicationRemoved: (name: string) => `${name} removed`,
    /** `tablets` is "28 tabl." */
    packageAdded: (name: string, tablets: string) => `+${tablets} added to ${name}`,
    countCorrected: (name: string, tablets: string) => `${name} count set to ${tablets}`,
    profileCreated: (name: string) => `Profile ${name} created`,
    profileUpdated: (name: string) => `Profile ${name} updated`,
    profileDeleted: (name: string) => `Profile ${name} deleted`,
    demoReset: "Demo reset to the sample data",
    orderListCopied: "Order list copied",
    passwordChanged: "Password changed",
    appUpdated: "A new version is available. Reload the page and try again.",
    connectionError:
      "Couldn't confirm the save. Check your connection and reload the page before trying again.",
  },
  /** Server errors shared by the server actions and the demo mutations. */
  errors: {
    generic: "Something went wrong. Please try again.",
    stale: "The stock just changed — check the numbers and try again.",
    dayChanged: "The day just changed — check the numbers and try again.",
  },
  /** Field errors; numbers arrive already formatted for the locale. */
  validation: {
    maxLength: (max: string) => `Use at most ${max} characters`,
    halfTablets: (whole: string, half: string) => `Use whole or half tablets, e.g. ${whole} or ${half}`,
    numberRange: (min: string, max: string) => `Use a number from ${min} to ${max}`,
    wholeNumberRange: (min: string, max: string) => `Use a whole number from ${min} to ${max}`,
    medication: {
      nameRequired: "Enter the medication name",
      packageSizeRequired: "Enter how many tablets a full package has",
      pillsLeftRequired: "Enter how many tablets are left",
      dailyDoseRequired: "Enter how many tablets a day",
      doseRequired: "Enter how many tablets per dose",
      packageAmountRequired: "Enter how many tablets you added",
      resultTooLarge: (max: string) => `That would be more than ${max} tablets`,
      everyDaysRange: (min: string, max: string) => `Use a whole number of days from ${min} to ${max}`,
      nextDoseDay: "Choose the next dose day",
      weekdays: "Choose at least one day",
      scheduleKind: "Choose how often the tablets are taken",
    },
    profile: {
      displayNameRequired: "Enter your first name",
      profileNameRequired: "Enter a profile name",
      kind: "Choose whose medications these are",
      avatar: "Choose an avatar from the list",
      avatarColor: "Choose an avatar colour",
    },
    auth: {
      emailRequired: "Enter your email address",
      emailInvalid: "Enter a valid email address",
      passwordRequired: "Enter a password",
      passwordPolicy: (min: string) =>
        `Use at least ${min} characters with at least one letter and one digit`,
      confirmationRequired: "Confirm your new password",
      confirmationMismatch: "Passwords do not match",
    },
  },
  /** Results of the auth server actions. */
  auth: {
    checkEmail: "Check your email to confirm your account",
    weakPassword:
      "This password is too weak. Use at least 8 characters with at least one letter and one digit",
    rateLimited: "Please wait a minute before requesting another email",
    enterPassword: "Enter your password",
    confirmEmailFirst: "Confirm your email first",
    invalidCredentials: "Invalid email or password",
    confirmationResent: "If this email needs confirming, we sent a new link",
    resetLinkSent: "If an account exists for this email, we sent a reset link",
    samePassword: "Choose a password different from your current one",
  },
  demo: {
    /** Names in a freshly seeded (or reset) demo; a stored demo keeps the ones it was seeded with. */
    seed: {
      caregiverName: "Alex",
      mom: "Mom",
      dad: "Dad",
      me: "Me",
    },
  },
};

export type Messages = typeof en;

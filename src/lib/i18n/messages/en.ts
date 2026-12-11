import { plural, type PluralForms } from "../format";

/**
 * English dictionary: the source of truth for every user-facing text. `pl.ts` is typed as
 * `Messages`, so a key missing there fails type-checking. Groups are added per area.
 * Functions build whole phrases around values the caller has already formatted for the locale;
 * those taking a count pick the plural form with `plural`.
 */
export const en = {
  common: {
    appName: "Out of Pills",
    cancel: "Cancel",
    back: "Back",
    close: "Close",
    saving: "Saving…",
    saveChanges: "Save changes",
    /** The page loader's screen-reader text. */
    loading: "Loading…",
    /** Accessible name of a "⋯" options button. */
    optionsFor: (name: string) => `Options for ${name}`,
  },
  /** Signed-in shell: header, sidebar and footer (the demo shares the sidebar frame and footer). */
  shell: {
    /** "Hi:" before the caregiver's name in the header. */
    greeting: "Hi:",
    accountMenu: "Account menu",
    signOut: "Sign out",
    profilesHeading: "Profiles:",
    /** Screen-reader suffix after a sidebar profile name with a medication running out. */
    runningOut: ", running out",
    addNew: "Add new",
    showProfiles: "Show profiles",
    hideProfiles: "Hide profiles",
    collapseProfiles: "Collapse profiles",
    expandProfiles: "Expand profiles",
    copyright: "© 2026 Out Of Pills Soon. All rights reserved.",
  },
  profiles: {
    /** "Profile:" above the profile name (main screen, onboarding live heading). */
    label: "Profile:",
    addTitle: "Add a profile",
    editTitle: "Edit profile",
    deleteTitle: "Delete profile",
    createProfile: "Create profile",
    delete: {
      title: (name: string) => `Delete ${name}?`,
      impactUnknown: "This deletes the profile and all its medications.",
      impactNone: "This deletes the profile.",
      impactCount: (count: number) =>
        `This deletes the profile and its ${count} ${plural("en", count, { one: "medication", other: "medications" })}.`,
      irreversible: "This can't be undone.",
      deleting: "Deleting…",
    },
    form: {
      kindHeading: "Whose medications are we keeping an eye on?",
      kinds: {
        me: { label: "For me", hint: "my medications" },
        parent: { label: "For a parent", hint: "mom, dad, grandparents" },
        child: { label: "For a child", hint: "son, daughter" },
        other: { label: "For someone else", hint: "partner, someone in your care" },
      },
      nameLabel: "Profile name",
      nameSuggestions: "Name suggestions",
      /** Quick-name chips under the name field. */
      nameChips: {
        me: "Me",
        mom: "Mom",
        dad: "Dad",
        son: "Son",
        daughter: "Daughter",
        partner: "Partner",
      },
      nameHint: "Use the name you say every day. You can add more profiles later.",
      avatarColor: "Avatar colour",
      avatar: "Avatar (optional)",
      noAvatar: "No avatar",
      creating: "Creating…",
      /** `Create profile "Mom"` while creating, once a name is typed. */
      submitNamed: (label: string, name: string) => `${label} “${name}”`,
    },
    /** Screen-reader names of the avatar colours. */
    avatarColors: {
      mint: "Mint",
      slate: "Slate",
      sand: "Sand",
      rose: "Rose",
      lavender: "Lavender",
      stone: "Stone",
    },
    /** Names of the avatar portraits in the picker. */
    avatars: {
      woman: "Woman",
      man: "Man",
      mom: "Mom",
      dad: "Dad",
      grandma: "Grandma",
      grandpa: "Grandpa",
      son: "Son",
      daughter: "Daughter",
      cat: "Cat",
      dog: "Dog",
    },
  },
  medications: {
    overview: {
      totalMedications: "Total medications:",
      runningOut: (count: number) => `${count} running out!`,
      runOutHeading: "What's running out?",
      stockHeading: "Medication stock",
      /** Heading of the paused medications' group. */
      pausedGroup: "Paused",
      emptyTitle: "This shelf is empty. For now.",
      emptyBody:
        "Add the first medication and we'll do the counting, so a refill never catches you on the last pill.",
      emptyBenefits: [
        "See how many tablets are left, without opening the box.",
        "Know the day each medication runs out.",
        "Spot what needs a refill: anything with 14 days or less turns red.",
      ],
    },
    card: {
      /** Around the bold "18 tabl." in "2 tabl. daily · 18 tabl. left". */
      pillsLeft: { before: "", after: " left" },
      /** Around the big number in "9 days left". */
      daysLeft: (days: number) => ({
        before: "",
        after: plural("en", days, { one: "day left", other: "days left" }),
      }),
      ranOut: "Ran out",
      pausedSince: (date: string) => `Paused since ${date}`,
    },
    menu: {
      correctCount: "Correct count",
      edit: "Edit",
      pause: "Pause",
      resume: "Resume",
      remove: "Remove",
    },
    /** Chip after the preset values ("Other" package size, dose or interval). */
    other: "Other",
    tabletsPerDay: "Tablets per day",
    tabletsPerDose: "Tablets per dose",
    /** Label of the typed dose ("Tablets per day (halves allowed, e.g. 1.5)"); `example` is "1.5". */
    doseOther: (label: string, example: string) => `${label} (halves allowed, e.g. ${example})`,
    nameLabel: "Name and strength",
    packageLabel: "Tablets in a full package",
    packageOtherLabel: "Tablets in your package",
    pillsLeftLabel: "How many tablets are left now?",
    oneLess: "One tablet less",
    oneMore: "One tablet more",
    notEnoughForDose: "Not enough for a dose",
    /** "Lasts 9 days · until Fri 13 Nov": the words around the bold values. */
    lasts: "Lasts",
    until: "until",
    add: {
      button: "Add medication",
      title: "Add medication",
      steps: ["Medication details", "Dosage", "Review & confirm"],
      stepDescription: (profileName: string, step: number, total: number, label: string) =>
        `For ${profileName} · Step ${step} of ${total}: ${label}`,
      nameHint: "Type it as on the package, e.g. Bisocard 5 mg.",
      fillFromPackage: "Fill in from the package size",
      fullPackage: (tablets: string) => `Full package (${tablets})`,
      twoPackages: (tablets: string) => `2 packages (${tablets})`,
      pillsHint: "Count once — we count for you from then on.",
      nextDosage: "Next: dosage",
      nextReview: "Next: review",
      previewEmpty: "Enter the stock and dose to see how long it lasts.",
      review: {
        name: "Name",
        youHaveNow: "You have now",
        dosage: "Dosage",
        fullPackage: "Full package",
        change: "Change",
        /** Accessible name of a tile's "Change" button. */
        changeLabel: (label: string) => `Change ${label.toLowerCase()}`,
        lasts: (days: string) => `Lasts ${days}`,
        runsOutOn: "Runs out on",
        hint: "From tomorrow the stock updates itself. We always round the date to the earlier side.",
        save: "Save medication",
      },
    },
    schedule: {
      howOften: "How often",
      kinds: {
        daily: "Every day",
        interval: "Every few days",
        weekdays: "On chosen days",
      },
      everyHowMany: "Every how many days",
      everyOtherLabel: (min: string, max: string) => `Every … days (${min} to ${max})`,
      nextDose: "Next dose",
      today: "Today",
      tomorrow: "Tomorrow",
      onWhichDays: "On which days",
      /** Weekday chips' accessible names, Monday first. */
      weekdaysLong: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },
    stock: {
      /** The before/after snapshot's date line: "until Fri 13 Nov". */
      untilDate: (date: string) => `until ${date}`,
    },
    addPackage: {
      button: "Add package",
      /** Screen-reader end of the card's button: "Add package of Aspirin". */
      buttonOf: (name: string) => ` of ${name}`,
      title: "Add package",
      packageSize: "Package size",
      remembered: " (remembered)",
      /** `tablets` is "28 tabl." */
      sizeChangedHint: (tablets: string) =>
        `${tablets} will be remembered as the package size when you add.`,
      packages: "Packages",
      packageCount: (count: number) =>
        `${count} ${plural("en", count, { one: "package", other: "packages" })}`,
      tabletsToAdd: "Tablets to add",
      /** "+28 tabl. · stock lasts 28 days longer": the words around the bold values. */
      stockLasts: " · stock lasts ",
      longer: (days: string) => `${days} longer`,
      enterToSee: "Enter the tablets to add to see the result.",
      now: "Now",
      afterAdding: "After adding",
      adding: "Adding…",
      /** `tablets` is "28 tabl." */
      addTablets: (tablets: string) => `Add ${tablets}`,
      addTabletsEmpty: "Add tablets",
    },
    correctCount: {
      title: "Correct the count",
      expectNow: "We expect now:",
      label: "How many tablets do you have now?",
      hint: "Count every tablet you have, including open packages.",
      todayDoseHint: "Today's dose is taken from this number.",
      after: "After correcting",
      enterToSee: "Enter the tablets you have to see the result.",
      save: "Save count",
    },
    /** Hint shown in the count and edit dialogs while the medication is paused. */
    pausedCountHint: "This medication is paused, so the count stays as it is until you resume it.",
    edit: {
      title: "Edit medication",
      lowerDoseHint: "Lowering the dose assumes today's dose at the old amount was already taken.",
      after: "After saving",
      enterToSee: "Enter the dose, how often and tablets left to see the result.",
    },
    pause: {
      pauseTitle: (name: string) => `Pause ${name}?`,
      resumeTitle: (name: string) => `Resume ${name}?`,
      pauseDescription: "Stock stops decreasing. Today's dose is counted as taken.",
      resumeDescription: "Stock starts decreasing again from today, with today as the first day.",
      staysAt: "Stays at",
      afterResuming: "After resuming",
    },
    remove: {
      title: (name: string) => `Remove ${name}?`,
      description: (name: string) =>
        `This removes ${name} and its stock from this profile. This can't be undone.`,
      pauseInstead: " To stop it for a while instead, use Pause.",
      removing: "Removing…",
    },
    orderList: {
      button: "Order list",
      title: "Order list",
      description: (profileName: string) =>
        `Choose what to order for ${profileName}. Medications running out are ticked unless you untick them.`,
      fewerPacks: (name: string) => `Fewer packs of ${name}`,
      morePacks: (name: string) => `More packs of ${name}`,
      textLabel: "Text to copy",
      placeholder: "Tick a medication to add it to the list, or type here.",
      textHint: "You can edit the text. Changing a tick or a pack count writes the list again.",
      copyFailed:
        "Couldn't copy automatically. The list is selected — copy it with your device's copy command.",
      copy: "Copy",
    },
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
    /** The unit alone, where the number is styled apart from it. */
    tabletsUnit: "tabl.",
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
  /** Fields and states shared by the sign-in, sign-up, forgot- and reset-password screens. */
  authForm: {
    email: "Email",
    password: "Password",
    /** `min` is the formatted minimum length. */
    passwordHint: (min: string) => `At least ${min} characters, with letters and digits`,
    checkEmailHeading: "Check your email",
    sending: "Sending…",
    resendLink: "Resend link",
  },
  signIn: {
    heading: "Log in to your account",
    forgotPassword: "Forgot your password?",
    submit: "Log in",
    submitting: "Logging in…",
    /** Shown under "Confirm your email first." */
    confirmHint: (email: string) => `Open the link we sent to ${email}, or request a new one.`,
    noAccount: "Don't have an account?",
    signUp: "Sign up",
    linkInvalidTitle: "This link is invalid or has expired.",
    linkInvalidBody: "Log in below — if your email is not confirmed yet, you can request a new link.",
    tryDemo: "Try without signing in",
    /** Product pitch to the right of the sign-in card on wide screens. */
    intro: {
      /** "Never hear / "wait, we're out?" again." */
      headingStart: "Never hear",
      headingQuote: "\"wait, we're out?\"",
      headingEnd: " again.",
      /** The wordmark text; the product name stays English in every language. */
      brand: "Out of Pills soon?",
      /** Follows `brand`. */
      lede: " keeps an eye on your medicine cabinet, so you don't have to.",
      features: [
        {
          title: "Knows what's left.",
          body: "Track every pack, blister and bottle. We do the counting, so you can stop shaking boxes to check.",
        },
        {
          title: "Warns you before it's too late.",
          body: "You get a friendly heads-up days before you run out, not at 11 PM on a Sunday.",
        },
        {
          title: "Handles the whole family.",
          body: "Separate profiles for you, mom, your brother, or anyone whose pills you end up managing anyway.",
        },
        {
          title: "Turns panic into a shopping list.",
          body: "See exactly what to buy and when, in one tidy list.",
        },
      ],
    },
  },
  signUp: {
    heading: "Create your account",
    intro: "Track how many pills are left and when each medication runs out.",
    /** Around the e-mail address after "Check your email to confirm your account". */
    sentLink: { before: ". We sent a link to ", after: "." },
    submit: "Create account",
    submitting: "Creating account…",
    haveAccount: "Already have an account?",
    logIn: "Log in",
  },
  forgotPassword: {
    heading: "Forgot your password?",
    intro: "Enter your email and we will send you a link to choose a new password.",
    submit: "Send reset link",
    rememberedIt: "Remembered it?",
    backToLogIn: "Back to log in",
  },
  resetPassword: {
    heading: "Choose a new password",
    /** Before the account's e-mail address: "For jan@example.com". */
    forAccount: "For",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    submit: "Save new password",
  },
  onboarding: {
    progressLabel: "Onboarding progress",
    steps: {
      account: "Account",
      name: "Your name",
      profile: "First profile",
    },
    /** Screen-reader suffix of a completed step. */
    stepDone: " (done)",
    name: {
      accountReady: "Account ready",
      /** Follows the bold "Account ready". */
      welcome: " — welcome!",
      /** "What's your first name?", with the end highlighted. */
      headingStart: "What's your ",
      headingHighlight: "first name?",
      lede: "This is how we'll greet you in the app.",
      label: "First name",
      hint: "Just your first name is fine.",
      next: "Next",
    },
    profile: {
      intro:
        "Create your first profile — a folder for the person whose medications you look after. They don't need an account; you keep track of everything.",
    },
  },
  /** Browser tab titles (`· Out of Pills` is added) and the site description. */
  metadata: {
    description:
      "Know when each medication runs out: enter the stock once and Out of Pills calculates the run-out date for you.",
    logIn: "Log in",
    createAccount: "Create account",
    resetPassword: "Reset password",
    chooseNewPassword: "Choose a new password",
    yourName: "Your name",
    firstProfile: "First profile",
    demo: "Demo",
  },
  /** Screen-reader text of the shadcn primitives (`src/components/ui`). */
  ui: {
    sidebarTitle: "Sidebar",
    sidebarDescription: "Displays the mobile sidebar.",
    toggleSidebar: "Toggle Sidebar",
  },
  demo: {
    bannerLabel: "Demo mode",
    bannerTitle: "Demo",
    /** Follows the bold "Demo" in the banner. */
    bannerText: " — changes aren't saved and reset when you close this tab.",
    resetDemo: "Reset demo",
    createAccount: "Create account",
    noProfilesTitle: "No profiles yet",
    noProfilesBody:
      "Add a profile to track its medications, or reset the demo to bring the samples back.",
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

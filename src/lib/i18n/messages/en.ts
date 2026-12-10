/**
 * English dictionary: the source of truth for every user-facing text. `pl.ts` is typed as
 * `Messages`, so a key missing there fails type-checking. Groups are added per area.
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
  feedback: {
    displayNameSaved: "Display name saved",
    languageChanged: "The app is now in English",
  },
};

export type Messages = typeof en;

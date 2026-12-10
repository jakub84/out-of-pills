import type { Messages } from "./en";

/** Polish dictionary; key terms follow `context/changes/settings-language/glossary.md`. */
export const pl: Messages = {
  common: {
    appName: "Out of Pills",
  },
  settings: {
    title: "Ustawienia",
    displayName: {
      heading: "Twoje imię",
      label: "Twoje imię",
      hint: "Widać je w powitaniu u góry i w panelu bocznym.",
      save: "Zapisz",
      saving: "Zapisywanie…",
    },
    language: {
      heading: "Język",
      intro: "Wybierz język całej aplikacji.",
      saving: "Zmiana języka…",
      saveError: "Nie udało się zmienić języka. Spróbuj ponownie.",
    },
  },
  languageToggle: {
    label: "Język",
  },
  feedback: {
    displayNameSaved: "Zapisano imię",
    languageChanged: "Aplikacja jest teraz po polsku",
  },
};

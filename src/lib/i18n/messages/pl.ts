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
  format: {
    weekdaysShort: ["pn", "wt", "śr", "czw", "pt", "sob", "niedz"],
    days: { one: "dzień", few: "dni", many: "dni", other: "dnia" },
    tablets: (amount) => `${amount} tabl.`,
    dosageDaily: (tablets) => `${tablets} dziennie`,
    dosageEvery: (tablets, days) => `${tablets} co ${days}`,
    dosageOn: (tablets, weekdays) => `${tablets} w ${weekdays}`,
  },
  urgency: {
    label: {
      "ran-out": "Za mało na dawkę",
      red: "14 dni lub mniej",
      yellow: "30 dni lub mniej",
      green: "Ponad 30 dni",
      paused: "Wstrzymany",
    },
    shortLabel: {
      red: "≤ 14 dni",
      yellow: "≤ 30 dni",
      green: "30+ dni",
    },
  },
  orderList: {
    packs: { one: "opakowanie", few: "opakowania", many: "opakowań", other: "opakowania" },
  },
  feedback: {
    displayNameSaved: "Zapisano imię",
    languageChanged: "Aplikacja jest teraz po polsku",
    medicationAdded: (name) => `Dodano ${name}`,
    medicationUpdated: (name) => `Zapisano zmiany: ${name}`,
    medicationPaused: (name) => `Wstrzymano ${name}`,
    medicationResumed: (name) => `Wznowiono ${name}`,
    medicationRemoved: (name) => `Usunięto ${name}`,
    packageAdded: (name, tablets) => `Dodano +${tablets} do ${name}`,
    countCorrected: (name, tablets) => `${name}: stan ustawiony na ${tablets}`,
    profileCreated: (name) => `Utworzono profil ${name}`,
    profileUpdated: (name) => `Zapisano profil ${name}`,
    profileDeleted: (name) => `Usunięto profil ${name}`,
    demoReset: "Przywrócono przykładowe dane demo",
    orderListCopied: "Skopiowano listę zakupów",
    passwordChanged: "Hasło zostało zmienione",
    appUpdated: "Jest nowa wersja aplikacji. Odśwież stronę i spróbuj ponownie.",
    connectionError:
      "Nie udało się potwierdzić zapisu. Sprawdź połączenie i odśwież stronę, zanim spróbujesz ponownie.",
  },
  errors: {
    generic: "Coś poszło nie tak. Spróbuj ponownie.",
    stale: "Stan leku właśnie się zmienił — sprawdź liczby i spróbuj ponownie.",
    dayChanged: "Właśnie zmienił się dzień — sprawdź liczby i spróbuj ponownie.",
  },
  validation: {
    maxLength: (max) => `Użyj najwyżej ${max} znaków`,
    halfTablets: (whole, half) => `Podaj całe lub połówki tabletek, np. ${whole} lub ${half}`,
    numberRange: (min, max) => `Podaj liczbę od ${min} do ${max}`,
    wholeNumberRange: (min, max) => `Podaj liczbę całkowitą od ${min} do ${max}`,
    medication: {
      nameRequired: "Wpisz nazwę leku",
      packageSizeRequired: "Wpisz, ile tabletek ma pełne opakowanie",
      pillsLeftRequired: "Wpisz, ile tabletek zostało",
      dailyDoseRequired: "Wpisz, ile tabletek dziennie",
      doseRequired: "Wpisz, ile tabletek na dawkę",
      packageAmountRequired: "Wpisz, ile tabletek dodajesz",
      resultTooLarge: (max) => `To byłoby ponad ${max} tabletek`,
      everyDaysRange: (min, max) => `Podaj całkowitą liczbę dni od ${min} do ${max}`,
      nextDoseDay: "Wybierz dzień następnej dawki",
      weekdays: "Wybierz co najmniej jeden dzień",
      scheduleKind: "Wybierz, jak często przyjmowane są tabletki",
    },
    profile: {
      displayNameRequired: "Wpisz swoje imię",
      profileNameRequired: "Wpisz nazwę profilu",
      kind: "Wybierz, czyje to leki",
      avatar: "Wybierz awatar z listy",
      avatarColor: "Wybierz kolor awatara",
    },
    auth: {
      emailRequired: "Wpisz swój adres e-mail",
      emailInvalid: "Wpisz poprawny adres e-mail",
      passwordRequired: "Wpisz hasło",
      passwordPolicy: (min) => `Użyj co najmniej ${min} znaków, w tym co najmniej jednej litery i jednej cyfry`,
      confirmationRequired: "Potwierdź nowe hasło",
      confirmationMismatch: "Hasła nie są takie same",
    },
  },
  auth: {
    checkEmail: "Sprawdź skrzynkę e-mail, aby potwierdzić konto",
    weakPassword:
      "To hasło jest zbyt słabe. Użyj co najmniej 8 znaków, w tym co najmniej jednej litery i jednej cyfry",
    rateLimited: "Odczekaj minutę, zanim poprosisz o kolejną wiadomość",
    enterPassword: "Wpisz hasło",
    confirmEmailFirst: "Najpierw potwierdź swój adres e-mail",
    invalidCredentials: "Nieprawidłowy e-mail lub hasło",
    confirmationResent: "Jeśli ten adres wymaga potwierdzenia, wysłaliśmy nowy link",
    resetLinkSent: "Jeśli istnieje konto z tym adresem, wysłaliśmy link do zmiany hasła",
    samePassword: "Wybierz hasło inne niż obecne",
  },
  demo: {
    seed: {
      caregiverName: "Ola",
      mom: "Mama",
      dad: "Tata",
      me: "Ja",
    },
  },
};

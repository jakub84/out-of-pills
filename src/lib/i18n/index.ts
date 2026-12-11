import type { Locale } from "./locales";
import { en, type Messages } from "./messages/en";
import { pl } from "./messages/pl";

export type { Messages };

const DICTIONARIES: Record<Locale, Messages> = { en, pl };

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale];
}

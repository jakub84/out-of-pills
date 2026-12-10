// Wording of every save toast, kept in one place; the sentences live in the dictionaries.

import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { formatTablets } from "@/lib/medications/format";

function feedback(locale: Locale) {
  return getMessages(locale).feedback;
}

/** "28 tabl." / "10,5 tabl." */
function tablets(locale: Locale, amount: number): string {
  return getMessages(locale).format.tablets(formatTablets(amount, locale));
}

/** "Aspirin added" / "Dodano Aspirin" */
export function medicationAddedMessage(locale: Locale, name: string): string {
  return feedback(locale).medicationAdded(name);
}

/** "Aspirin updated" */
export function medicationUpdatedMessage(locale: Locale, name: string): string {
  return feedback(locale).medicationUpdated(name);
}

/** "Aspirin paused" */
export function medicationPausedMessage(locale: Locale, name: string): string {
  return feedback(locale).medicationPaused(name);
}

/** "Aspirin resumed" */
export function medicationResumedMessage(locale: Locale, name: string): string {
  return feedback(locale).medicationResumed(name);
}

/** "Aspirin removed" */
export function medicationRemovedMessage(locale: Locale, name: string): string {
  return feedback(locale).medicationRemoved(name);
}

/** "+28 tabl. added to Aspirin" */
export function packageAddedMessage(locale: Locale, name: string, amount: number): string {
  return feedback(locale).packageAdded(name, tablets(locale, amount));
}

/** "Aspirin count set to 18 tabl." */
export function countCorrectedMessage(locale: Locale, name: string, amount: number): string {
  return feedback(locale).countCorrected(name, tablets(locale, amount));
}

/** "Profile Mom created" */
export function profileCreatedMessage(locale: Locale, name: string): string {
  return feedback(locale).profileCreated(name);
}

/** "Profile Mom updated" */
export function profileUpdatedMessage(locale: Locale, name: string): string {
  return feedback(locale).profileUpdated(name);
}

/** "Profile Mom deleted" */
export function profileDeletedMessage(locale: Locale, name: string): string {
  return feedback(locale).profileDeleted(name);
}

/** "Display name saved", after a new name is saved in Settings. */
export function displayNameSavedMessage(locale: Locale): string {
  return feedback(locale).displayNameSaved;
}

/** "The app is now in English": shown in the newly chosen language, after the reload. */
export function languageChangedMessage(locale: Locale): string {
  return feedback(locale).languageChanged;
}

/** Reset demo brought the sample profiles and medications back. */
export function demoResetMessage(locale: Locale): string {
  return feedback(locale).demoReset;
}

/** The order list was copied to the clipboard. */
export function orderListCopiedMessage(locale: Locale): string {
  return feedback(locale).orderListCopied;
}

export function passwordChangedMessage(locale: Locale): string {
  return feedback(locale).passwordChanged;
}

/** Shown when this tab's code no longer matches the deployed server. */
export function appUpdatedMessage(locale: Locale): string {
  return feedback(locale).appUpdated;
}

/** Shown when the request failed: the save may or may not have reached the server. */
export function connectionErrorMessage(locale: Locale): string {
  return feedback(locale).connectionError;
}

// Wording of every save toast, kept in one place.

import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { formatTablets } from "@/lib/medications/format";

/** "Aspirin added" */
export function medicationAddedMessage(name: string): string {
  return `${name} added`;
}

/** "Aspirin updated" */
export function medicationUpdatedMessage(name: string): string {
  return `${name} updated`;
}

/** "Aspirin paused" */
export function medicationPausedMessage(name: string): string {
  return `${name} paused`;
}

/** "Aspirin resumed" */
export function medicationResumedMessage(name: string): string {
  return `${name} resumed`;
}

/** "Aspirin removed" */
export function medicationRemovedMessage(name: string): string {
  return `${name} removed`;
}

/** "+28 tabl. added to Aspirin" */
export function packageAddedMessage(name: string, tablets: number): string {
  return `+${formatTablets(tablets)} tabl. added to ${name}`;
}

/** "Aspirin count set to 18 tabl." */
export function countCorrectedMessage(name: string, tablets: number): string {
  return `${name} count set to ${formatTablets(tablets)} tabl.`;
}

/** "Profile Mom created" */
export function profileCreatedMessage(name: string): string {
  return `Profile ${name} created`;
}

/** "Profile Mom updated" */
export function profileUpdatedMessage(name: string): string {
  return `Profile ${name} updated`;
}

/** "Profile Mom deleted" */
export function profileDeletedMessage(name: string): string {
  return `Profile ${name} deleted`;
}

/** "Display name saved", after a new name is saved in Settings. */
export function displayNameSavedMessage(locale: Locale): string {
  return getMessages(locale).feedback.displayNameSaved;
}

/** "The app is now in English": shown in the newly chosen language, after the reload. */
export function languageChangedMessage(locale: Locale): string {
  return getMessages(locale).feedback.languageChanged;
}

/** Reset demo brought the sample profiles and medications back. */
export function demoResetMessage(): string {
  return "Demo reset to the sample data";
}

/** The order list was copied to the clipboard. */
export function orderListCopiedMessage(): string {
  return "Order list copied";
}

export function passwordChangedMessage(): string {
  return "Password changed";
}

/** Shown when this tab's code no longer matches the deployed server. */
export function appUpdatedMessage(): string {
  return "A new version is available. Reload the page and try again.";
}

/** Shown when the request failed: the save may or may not have reached the server. */
export function connectionErrorMessage(): string {
  return "Couldn't confirm the save. Check your connection and reload the page before trying again.";
}

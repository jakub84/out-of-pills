import { describe, expect, it } from "vitest";

import {
  appUpdatedMessage,
  connectionErrorMessage,
  countCorrectedMessage,
  demoResetMessage,
  displayNameSavedMessage,
  languageChangedMessage,
  medicationAddedMessage,
  medicationPausedMessage,
  medicationRemovedMessage,
  medicationResumedMessage,
  medicationUpdatedMessage,
  orderListCopiedMessage,
  packageAddedMessage,
  passwordChangedMessage,
  profileCreatedMessage,
  profileDeletedMessage,
  profileUpdatedMessage,
} from "@/lib/feedback/messages";

describe("toast messages", () => {
  it("confirms an added medication", () => {
    expect(medicationAddedMessage("en", "Aspirin")).toBe("Aspirin added");
  });

  it("confirms an updated, paused and resumed medication", () => {
    expect(medicationUpdatedMessage("en", "Aspirin")).toBe("Aspirin updated");
    expect(medicationPausedMessage("en", "Aspirin")).toBe("Aspirin paused");
    expect(medicationResumedMessage("en", "Aspirin")).toBe("Aspirin resumed");
  });

  it("confirms a removed medication", () => {
    expect(medicationRemovedMessage("en", "Aspirin")).toBe("Aspirin removed");
  });

  it("confirms an added package, with whole and half tablets", () => {
    expect(packageAddedMessage("en", "Aspirin", 28)).toBe("+28 tabl. added to Aspirin");
    expect(packageAddedMessage("en", "Aspirin", 10.5)).toBe("+10.5 tabl. added to Aspirin");
  });

  it("confirms a corrected count, with whole, half and zero tablets", () => {
    expect(countCorrectedMessage("en", "Aspirin", 18)).toBe("Aspirin count set to 18 tabl.");
    expect(countCorrectedMessage("en", "Aspirin", 12.5)).toBe("Aspirin count set to 12.5 tabl.");
    expect(countCorrectedMessage("en", "Aspirin", 0)).toBe("Aspirin count set to 0 tabl.");
  });

  it("confirms a created profile", () => {
    expect(profileCreatedMessage("en", "Mom")).toBe("Profile Mom created");
  });

  it("confirms an updated profile", () => {
    expect(profileUpdatedMessage("en", "Mom")).toBe("Profile Mom updated");
  });

  it("confirms a deleted profile", () => {
    expect(profileDeletedMessage("en", "Mom")).toBe("Profile Mom deleted");
  });

  it("confirms a saved display name, in both languages", () => {
    expect(displayNameSavedMessage("en")).toBe("Display name saved");
    expect(displayNameSavedMessage("pl")).toBe("Zapisano imię");
  });

  it("confirms a changed language, in the new language", () => {
    expect(languageChangedMessage("en")).toBe("The app is now in English");
    expect(languageChangedMessage("pl")).toBe("Aplikacja jest teraz po polsku");
  });

  it("confirms a demo reset and a copied order list", () => {
    expect(demoResetMessage("en")).toBe("Demo reset to the sample data");
    expect(orderListCopiedMessage("en")).toBe("Order list copied");
  });

  it("confirms a changed password", () => {
    expect(passwordChangedMessage("en")).toBe("Password changed");
  });

  it("asks an outdated tab to reload", () => {
    expect(appUpdatedMessage("en")).toBe("A new version is available. Reload the page and try again.");
  });

  it("explains a failed request", () => {
    expect(connectionErrorMessage("en")).toBe(
      "Couldn't confirm the save. Check your connection and reload the page before trying again.",
    );
  });
});

describe("toast messages in Polish", () => {
  it("confirms medication changes", () => {
    expect(medicationAddedMessage("pl", "Aspirin")).toBe("Dodano Aspirin");
    expect(medicationUpdatedMessage("pl", "Aspirin")).toBe("Zapisano zmiany: Aspirin");
    expect(medicationPausedMessage("pl", "Aspirin")).toBe("Wstrzymano Aspirin");
    expect(medicationResumedMessage("pl", "Aspirin")).toBe("Wznowiono Aspirin");
    expect(medicationRemovedMessage("pl", "Aspirin")).toBe("Usunięto Aspirin");
  });

  it("formats tablets with a decimal comma", () => {
    expect(packageAddedMessage("pl", "Aspirin", 28)).toBe("Dodano +28 tabl. do Aspirin");
    expect(packageAddedMessage("pl", "Aspirin", 10.5)).toBe("Dodano +10,5 tabl. do Aspirin");
    expect(countCorrectedMessage("pl", "Aspirin", 12.5)).toBe("Aspirin: stan ustawiony na 12,5 tabl.");
  });

  it("confirms profile changes", () => {
    expect(profileCreatedMessage("pl", "Mama")).toBe("Utworzono profil Mama");
    expect(profileUpdatedMessage("pl", "Mama")).toBe("Zapisano profil Mama");
    expect(profileDeletedMessage("pl", "Mama")).toBe("Usunięto profil Mama");
  });

  it("uses the glossary's order list wording", () => {
    expect(orderListCopiedMessage("pl")).toBe("Skopiowano listę zakupów");
  });

  it("explains failed requests", () => {
    expect(appUpdatedMessage("pl")).toBe("Jest nowa wersja aplikacji. Odśwież stronę i spróbuj ponownie.");
    expect(connectionErrorMessage("pl")).toContain("Sprawdź połączenie");
  });
});

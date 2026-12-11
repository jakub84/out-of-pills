/**
 * Pure validation helpers shared by the auth server actions.
 * They mirror the Supabase auth policy in `supabase/config.toml`
 * (minimum_password_length = 8, password_requirements = "letters_digits").
 * Error messages are in `locale` (the caller's language).
 */

import { getMessages } from "@/lib/i18n";
import { formatNumber } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";

export const PASSWORD_MIN_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads a form field as a trimmed string ("" when missing or not a string). */
export function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Reads a password field without trimming (spaces are valid password characters). */
export function readPassword(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Returns an error message, or `undefined` when the email is acceptable. */
export function validateEmail(email: string, locale: Locale): string | undefined {
  const t = getMessages(locale).validation.auth;
  if (!email) return t.emailRequired;
  if (!EMAIL_PATTERN.test(email)) return t.emailInvalid;
  return undefined;
}

/** Returns an error message, or `undefined` when the password meets the policy. */
export function validatePassword(password: string, locale: Locale): string | undefined {
  const t = getMessages(locale).validation.auth;
  if (!password) return t.passwordRequired;
  if (
    password.length < PASSWORD_MIN_LENGTH ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return t.passwordPolicy(formatNumber(locale, PASSWORD_MIN_LENGTH));
  }
  return undefined;
}

/** Returns an error message, or `undefined` when the confirmation matches the password. */
export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
  locale: Locale,
): string | undefined {
  const t = getMessages(locale).validation.auth;
  if (!confirmation) return t.confirmationRequired;
  if (confirmation !== password) return t.confirmationMismatch;
  return undefined;
}

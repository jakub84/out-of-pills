/**
 * Pure validation helpers and constants for caregivers and profiles.
 * They mirror the checks in `supabase/migrations/20261116165228_profiles.sql`
 * and `supabase/migrations/20261118124439_profile_avatars.sql`;
 * safe to import from client components. Error messages are in `locale` (the caller's language).
 */

import { getMessages } from "@/lib/i18n";
import { formatNumber } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";

/** Allowed `profiles.kind` values (migration check). */
export const PROFILE_KINDS = ["me", "parent", "child", "other"] as const;
export type ProfileKind = (typeof PROFILE_KINDS)[number];

/** Allowed `profiles.avatar_color` values (migration check), in display order. */
export const AVATAR_COLORS = ["mint", "slate", "sand", "rose", "lavender", "stone"] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

/** Allowed non-null `profiles.avatar` values (migration check). */
export const PROFILE_AVATARS = [
  "woman",
  "man",
  "mom",
  "dad",
  "grandma",
  "grandpa",
  "son",
  "daughter",
  "cat",
  "dog",
] as const;
export type ProfileAvatar = (typeof PROFILE_AVATARS)[number];

/** Avatars each profile kind may use (migration check), in display order. */
export const AVATARS_BY_KIND = {
  me: ["woman", "man"],
  parent: ["mom", "dad", "grandma", "grandpa"],
  child: ["son", "daughter"],
  other: ["woman", "man", "grandma", "grandpa", "cat", "dog"],
} as const satisfies Record<ProfileKind, readonly ProfileAvatar[]>;

/** Upper bound of `caregivers.display_name` and `profiles.name` after trimming. */
export const NAME_MAX_LENGTH = 40;

export function isProfileKind(value: string): value is ProfileKind {
  return (PROFILE_KINDS as readonly string[]).includes(value);
}

export function isAvatarColor(value: string): value is AvatarColor {
  return (AVATAR_COLORS as readonly string[]).includes(value);
}

export function isProfileAvatar(value: string): value is ProfileAvatar {
  return (PROFILE_AVATARS as readonly string[]).includes(value);
}

export function isAvatarForKind(kind: ProfileKind, value: string): value is ProfileAvatar {
  return (AVATARS_BY_KIND[kind] as readonly string[]).includes(value);
}

function validateName(name: string, emptyMessage: string, locale: Locale): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return emptyMessage;
  if (trimmed.length > NAME_MAX_LENGTH) {
    return getMessages(locale).validation.maxLength(formatNumber(locale, NAME_MAX_LENGTH));
  }
  return undefined;
}

/** Returns an error message, or `undefined` when the caregiver's first name is acceptable. */
export function validateDisplayName(name: string, locale: Locale): string | undefined {
  return validateName(name, getMessages(locale).validation.profile.displayNameRequired, locale);
}

/** Returns an error message, or `undefined` when the profile name is acceptable. */
export function validateProfileName(name: string, locale: Locale): string | undefined {
  return validateName(name, getMessages(locale).validation.profile.profileNameRequired, locale);
}

/** First letter of a name, upper-cased, for avatars ("" for an empty name). */
export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0] ?? "";
  return first.toLocaleUpperCase();
}

export type ProfileFieldErrors = Partial<Record<"name" | "kind" | "avatarColor" | "avatar", string>>;

/**
 * Checks the fields of the create and edit profile forms; returns only the fields in error.
 * An empty `avatar` means "No avatar".
 */
export function validateProfileFields(
  {
    name,
    kind,
    avatarColor,
    avatar,
  }: {
    name: string;
    kind: string;
    avatarColor: string;
    avatar: string;
  },
  locale: Locale,
): ProfileFieldErrors {
  const t = getMessages(locale).validation.profile;
  const errors: ProfileFieldErrors = {};
  const nameError = validateProfileName(name, locale);
  if (nameError) errors.name = nameError;
  if (!isProfileKind(kind)) {
    errors.kind = t.kind;
  } else if (avatar && !isAvatarForKind(kind, avatar)) {
    // An invalid kind is already an error, and has no avatar list to check against.
    errors.avatar = t.avatar;
  }
  if (!isAvatarColor(avatarColor)) errors.avatarColor = t.avatarColor;
  return errors;
}

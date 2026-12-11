import type { Locale } from "@/lib/i18n/locales";
import type { AvatarColor, ProfileAvatar, ProfileKind } from "./validation";

// Kept apart from the server-only DAL, so client and demo code can use the shapes.

export type Caregiver = {
  displayName: string;
  /** The language chosen in Settings (or at onboarding); `null` until one is stored. */
  language: Locale | null;
};

export type Profile = {
  id: string;
  name: string;
  kind: ProfileKind;
  avatarColor: AvatarColor;
  avatar: ProfileAvatar | null;
};

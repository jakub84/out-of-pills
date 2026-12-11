import type { AvatarColor } from "@/lib/profiles/validation";

/** Background utility per stored avatar colour (tokens in globals.css); full class names so Tailwind sees them. */
export const avatarBgClass: Record<AvatarColor, string> = {
  mint: "bg-avatar-mint",
  slate: "bg-avatar-slate",
  sand: "bg-avatar-sand",
  rose: "bg-avatar-rose",
  lavender: "bg-avatar-lavender",
  stone: "bg-avatar-stone",
};

// The colour and avatar names for screen readers and the picker live in the dictionaries:
// `profiles.avatarColors` and `profiles.avatars` (`src/lib/i18n/messages`).

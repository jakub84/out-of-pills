import type { AvatarColor, ProfileAvatar, ProfileKind } from "./validation";

// Kept apart from the server-only DAL, so client and demo code can use the shapes.

export type Caregiver = { displayName: string };

export type Profile = {
  id: string;
  name: string;
  kind: ProfileKind;
  avatarColor: AvatarColor;
  avatar: ProfileAvatar | null;
};

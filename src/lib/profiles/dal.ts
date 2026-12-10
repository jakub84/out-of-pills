import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import { hasLocale } from "@/lib/i18n/locales";
import { createClient } from "@/lib/supabase/server";
import type { Caregiver, Profile } from "./types";
import { isAvatarColor, isProfileAvatar, isProfileKind } from "./validation";

export type { Caregiver, Profile } from "./types";

/**
 * The signed-in caregiver's row, or `null` before onboarding saved a name.
 * Reads the session: call it inside `<Suspense>`, never inside `use cache`.
 * Cached per request, so the header and the page share one query.
 */
export const getCaregiver = cache(async (): Promise<Caregiver | null> => {
  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("caregivers")
    .select("display_name, language")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new Error(`Failed to load caregiver: ${error.message}`);
  if (!data) return null;
  // The migration's check constraint guarantees the value; the guard only narrows the type.
  return { displayName: data.display_name, language: hasLocale(data.language) ? data.language : null };
});

/**
 * The profiles the signed-in caregiver belongs to, oldest first.
 * RLS limits the rows to the caller's memberships; no extra filter here.
 * Reads the session: call it inside `<Suspense>`, never inside `use cache`.
 */
export const listProfiles = cache(async (): Promise<Profile[]> => {
  await getCurrentUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, kind, avatar_color, avatar")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (error) throw new Error(`Failed to load profiles: ${error.message}`);

  // The migration's check constraints guarantee the values; the guards only narrow the types.
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    kind: isProfileKind(row.kind) ? row.kind : "other",
    avatarColor: isAvatarColor(row.avatar_color) ? row.avatar_color : "mint",
    avatar: row.avatar !== null && isProfileAvatar(row.avatar) ? row.avatar : null,
  }));
});

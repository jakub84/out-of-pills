"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/dal";
import { readField } from "@/lib/auth/validation";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { ProfileFormState } from "./form-state";
import { validateDisplayName, validateProfileFields } from "./validation";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Onboarding step 2: saves (or updates) the caller's first name, then opens step 3. */
export async function saveDisplayName(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  // Also the account's language: the one the caregiver onboards in follows them to other
  // devices (FR-025).
  const locale = await getRequestLocale();

  const displayName = readField(formData, "displayName");
  const nameError = validateDisplayName(displayName, locale);
  if (nameError) {
    return { status: "error", fieldErrors: { displayName: nameError }, displayName };
  }

  const supabase = await createClient();
  // The language is written only when the row is created: re-saving the name here must not
  // replace a language already chosen in Settings (possibly on another device).
  const { data: existing, error: readError } = await supabase
    .from("caregivers")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  const { error } = readError
    ? { error: readError }
    : existing
      ? await supabase.from("caregivers").update({ display_name: displayName }).eq("user_id", user.id)
      : await supabase
          .from("caregivers")
          .insert({ user_id: user.id, display_name: displayName, language: locale });

  if (error) {
    return { status: "error", message: getMessages(locale).errors.generic, displayName };
  }

  // Refresh the onboarding layout so the header shows the new initial.
  revalidatePath("/[locale]/onboarding", "layout");
  redirect("/onboarding/profile");
}

/**
 * Settings (FR-024): saves a new first name and stays on the page; the form confirms it.
 * The saved name comes back in `displayName`, so the field keeps it after React resets the form.
 */
export async function updateDisplayName(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  const locale = await getRequestLocale();

  const displayName = readField(formData, "displayName");
  const nameError = validateDisplayName(displayName, locale);
  if (nameError) {
    return { status: "error", fieldErrors: { displayName: nameError }, displayName };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("caregivers")
    .update({ display_name: displayName })
    .eq("user_id", user.id)
    .select("user_id");

  if (error) {
    // Keep the failure visible in the server logs; the user only sees the generic message.
    console.error("updateDisplayName update failed", error);
    return { status: "error", message: getMessages(locale).errors.generic, displayName };
  }
  // No row yet: onboarding never saved a name.
  if (data.length === 0) redirect("/onboarding/name");

  // Refresh the app shell so the header greeting and the sidebar show the new name.
  revalidatePath("/", "layout");
  return { status: "success", displayName };
}

/** The profile form's fields; readField trims, and an empty `avatar` means "No avatar". */
function readProfileFields(formData: FormData) {
  return {
    name: readField(formData, "name"),
    kind: readField(formData, "kind"),
    avatarColor: readField(formData, "avatarColor"),
    avatar: readField(formData, "avatar"),
  };
}

function hasErrors(fieldErrors: object): boolean {
  return Object.keys(fieldErrors).length > 0;
}

/** Creates a profile linked to the caller (`create_profile` RPC); the form then confirms and opens it. */
export async function createProfile(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  await getCurrentUser();
  const locale = await getRequestLocale();

  // create_profile stores the name exactly as passed.
  const { name, kind, avatarColor, avatar } = readProfileFields(formData);

  const fieldErrors = validateProfileFields({ name, kind, avatarColor, avatar }, locale);
  if (hasErrors(fieldErrors)) {
    return { status: "error", fieldErrors };
  }

  const supabase = await createClient();
  const profileArgs = { p_name: name, p_kind: kind, p_avatar_color: avatarColor };
  const { data: profileId, error } = avatar
    ? await supabase.rpc("create_profile", { ...profileArgs, p_avatar: avatar })
    : await supabase.rpc("create_profile", profileArgs);

  if (error) {
    // P0001 "Caregiver name is not set": the name step was skipped.
    if (error.code === "P0001") redirect("/onboarding/name");
    // 42501 "Not authenticated": the session ended between the check above and the call.
    if (error.code === "42501") redirect("/sign-in");
    return { status: "error", message: getMessages(locale).errors.generic };
  }

  // Refresh the app shell so the sidebar lists the new profile.
  revalidatePath("/", "layout");
  return { status: "success", profileId };
}

/** Saves an edited profile's name, type, avatar colour and avatar; the form then confirms and opens it. */
export async function updateProfile(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  await getCurrentUser();
  const locale = await getRequestLocale();
  const genericError = getMessages(locale).errors.generic;

  const profileId = readField(formData, "profileId");
  const { name, kind, avatarColor, avatar } = readProfileFields(formData);

  const fieldErrors = validateProfileFields({ name, kind, avatarColor, avatar }, locale);
  if (hasErrors(fieldErrors)) {
    return { status: "error", fieldErrors };
  }
  if (!UUID_PATTERN.test(profileId)) {
    return { status: "error", message: genericError };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ name, kind, avatar_color: avatarColor, avatar: avatar || null })
    .eq("id", profileId)
    .select("id");

  if (error) {
    // Keep the failure visible in the server logs; the user only sees the generic message.
    console.error("updateProfile update failed", error);
    return { status: "error", message: genericError };
  }
  // RLS hides profiles the caller doesn't belong to: 0 rows means deleted or not theirs.
  if (data.length === 0) {
    return { status: "error", message: genericError };
  }

  // Refresh the app shell so the sidebar and the profile page show the new details.
  revalidatePath("/", "layout");
  return { status: "success", profileId };
}

/**
 * Detaches the caller from a profile (`delete_profile` RPC). The last caregiver to detach
 * deletes the profile and its medications; a profile that was already gone counts as deleted.
 */
export async function deleteProfile(
  _prevState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  await getCurrentUser();
  const genericError = getMessages(await getRequestLocale()).errors.generic;

  const profileId = readField(formData, "profileId");
  if (!UUID_PATTERN.test(profileId)) {
    return { status: "error", message: genericError };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_profile", { p_profile_id: profileId });

  if (error) {
    // 42501 "Not authenticated": the session ended between the check above and the call.
    if (error.code === "42501") redirect("/sign-in");
    // Keep the failure visible in the server logs; the user only sees the generic message.
    console.error("deleteProfile delete_profile failed", error);
    return { status: "error", message: genericError };
  }

  // Refresh the app shell so the sidebar and the main page drop the profile.
  revalidatePath("/", "layout");
  return { status: "success" };
}

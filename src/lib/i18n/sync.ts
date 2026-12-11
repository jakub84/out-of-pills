import "server-only";

import type { createClient } from "@/lib/supabase/server";
import { hasLocale } from "./locales";
import { setLocaleCookie } from "./server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Brings the account's language back when a session begins (sign-in, e-mail link): when the
 * caregiver has stored one, it replaces this browser's language cookie. Without a stored
 * language (older accounts, before onboarding) the cookie stays as it is. Call it before the
 * redirect; a failed read only skips the sync, it never blocks signing in.
 */
export async function syncLocaleFromAccount(supabase: ServerClient, userId: string): Promise<void> {
  const { data, error } = await supabase
    .from("caregivers")
    .select("language")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("syncLocaleFromAccount read failed", error);
    return;
  }
  const language = data?.language;
  if (hasLocale(language)) await setLocaleCookie(language);
}

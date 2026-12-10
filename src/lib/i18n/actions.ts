"use server";

import { getCurrentUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { getMessages } from "./index";
import { hasLocale, type LanguageResult, type Locale } from "./locales";
import { getRequestLocale, setLocaleCookie } from "./server";

/**
 * Settings (FR-025): stores the signed-in caregiver's language on their row, so it follows
 * them to other devices, and sets the language cookie. The page then reloads in that language.
 * A caregiver without a row yet (before onboarding) only gets the cookie.
 */
export async function setLanguage(locale: Locale): Promise<LanguageResult> {
  const user = await getCurrentUser();
  // The error is shown on the page as it is now, so in the request's language.
  const { saveError } = getMessages(await getRequestLocale()).settings.language;

  // A server action's argument comes from the client: check it like form data.
  if (!hasLocale(locale)) return { status: "error", message: saveError };

  const supabase = await createClient();
  const { error } = await supabase
    .from("caregivers")
    .update({ language: locale })
    .eq("user_id", user.id);

  if (error) {
    // Keep the failure visible in the server logs; the user only sees the message.
    console.error("setLanguage update failed", error);
    return { status: "error", message: saveError };
  }

  await setLocaleCookie(locale);
  return { status: "success" };
}

"use server";

import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/dal";
import type { AuthFormState } from "@/lib/auth/form-state";
import {
  readField,
  readPassword,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/auth/validation";
import { getMessages } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/i18n/server";
import { syncLocaleFromAccount } from "@/lib/i18n/sync";
import { createClient } from "@/lib/supabase/server";

export async function signUp(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = await getRequestLocale();
  const t = getMessages(locale);
  const email = readField(formData, "email");
  const password = readPassword(formData, "password");

  const fieldErrors: AuthFormState["fieldErrors"] = {
    email: validateEmail(email, locale),
    password: validatePassword(password, locale),
  };
  if (fieldErrors.email || fieldErrors.password) {
    return { status: "error", fieldErrors, email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({ email, password });

  // With confirmations on, an already-registered address returns an obfuscated
  // user and no error; any "already exists" or email rate-limit error is mapped
  // to the same success state so the response never reveals an account.
  if (
    !error ||
    error.code === "user_already_exists" ||
    error.code === "email_exists" ||
    error.code === "over_email_send_rate_limit"
  ) {
    return { status: "success", message: t.auth.checkEmail, email };
  }

  if (error.code === "weak_password") {
    return {
      status: "error",
      fieldErrors: { password: t.auth.weakPassword },
      email,
    };
  }

  if (error.code === "email_address_invalid") {
    return {
      status: "error",
      fieldErrors: { email: t.validation.auth.emailInvalid },
      email,
    };
  }

  return { status: "error", message: t.errors.generic, email };
}

export async function signIn(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = await getRequestLocale();
  const t = getMessages(locale);
  const email = readField(formData, "email");
  const password = readPassword(formData, "password");

  const fieldErrors: AuthFormState["fieldErrors"] = {
    email: validateEmail(email, locale),
    password: password ? undefined : t.auth.enterPassword,
  };
  if (fieldErrors.email || fieldErrors.password) {
    return { status: "error", fieldErrors, email };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        reason: "email_not_confirmed",
        message: t.auth.confirmEmailFirst,
        email,
      };
    }
    if (error.code === "invalid_credentials") {
      return { status: "error", message: t.auth.invalidCredentials, email };
    }
    return { status: "error", message: t.errors.generic, email };
  }

  // The account's language replaces this browser's guess before the app opens.
  await syncLocaleFromAccount(supabase, data.user.id);
  redirect("/");
}

export async function resendConfirmation(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = await getRequestLocale();
  const t = getMessages(locale);
  const email = readField(formData, "email");

  if (validateEmail(email, locale)) {
    return { status: "error", message: t.validation.auth.emailInvalid, email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email });

  if (error?.code === "over_email_send_rate_limit") {
    return { status: "error", message: t.auth.rateLimited, email };
  }

  // Neutral on success and on any other error: never reveal whether an account exists.
  return {
    status: "success",
    message: t.auth.confirmationResent,
    email,
  };
}

export async function requestPasswordReset(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = await getRequestLocale();
  const t = getMessages(locale);
  const email = readField(formData, "email");

  const emailError = validateEmail(email, locale);
  if (emailError) {
    return { status: "error", fieldErrors: { email: emailError }, email };
  }

  const supabase = await createClient();
  // No redirectTo: the recovery template builds its link from {{ .SiteURL }}
  // and points at /auth/confirm (token_hash flow).
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  if (error?.code === "over_email_send_rate_limit") {
    return { status: "error", message: t.auth.rateLimited, email };
  }

  // Neutral on success and on any other error: never reveal whether an account exists.
  return {
    status: "success",
    message: t.auth.resetLinkSent,
    email,
  };
}

export async function updatePassword(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  // Requires the session created by the recovery link; redirects to /sign-in otherwise.
  await getCurrentUser();

  const locale = await getRequestLocale();
  const t = getMessages(locale);
  const password = readPassword(formData, "password");
  const confirmPassword = readPassword(formData, "confirmPassword");

  const fieldErrors: AuthFormState["fieldErrors"] = {
    password: validatePassword(password, locale),
    confirmPassword: validatePasswordConfirmation(password, confirmPassword, locale),
  };
  if (fieldErrors.password || fieldErrors.confirmPassword) {
    return { status: "error", fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: t.auth.weakPassword } };
    }
    if (error.code === "same_password") {
      return {
        status: "error",
        fieldErrors: { password: t.auth.samePassword },
      };
    }
    return { status: "error", message: t.errors.generic };
  }

  // The form confirms the change, then returns to the app.
  return { status: "success" };
}

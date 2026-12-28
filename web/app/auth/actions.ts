"use server";

import { redirect } from "next/navigation";
import { client, configured, origin, requireUser } from "../lib/supabase";
import { allowAddress } from "../lib/rate-limit";

const unavailable = "Sign-in is temporarily unavailable. Try again later.";
const confirmationMail = () =>
  process.env.AUTH_EMAIL_OTP_ENABLED === "true"
    ? "Check your inbox. If eligible, you’ll receive a confirmation email. Open its link in this browser or enter its code here. Already confirmed? Log in instead."
    : "Check your inbox. If eligible, you’ll receive a confirmation link. Open it in this browser. Already confirmed? Log in instead.";
const field = (form: FormData, key: string) => String(form.get(key) ?? "");
const emailDeliveryUnavailable = (
  error: { code?: string; status?: number } | null,
) =>
  !!error &&
  (error.code === "email_address_not_authorized" ||
    error.status === 429 ||
    (error.status ?? 0) >= 500);
export async function authenticate(
  mode: string,
  _previous: string,
  form: FormData,
) {
  if (!(await allowAddress("auth", 10)))
    return "Too many attempts. Please wait a minute and try again.";
  if (!configured()) return unavailable;
  const db = await client(true);
  const callback = origin() + "/auth/callback";
  if (mode === "google" && process.env.GOOGLE_AUTH_ENABLED === "true") {
    const { data, error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback, skipBrowserRedirect: true },
    });
    if (error || !data.url) return unavailable;
    redirect(data.url);
  }
  const password = field(form, "password");
  if (mode === "reset" || mode === "signup") {
    if (password.length < 12 || password.length > 128)
      return "Use a password with 12 to 128 characters.";
    if (password !== field(form, "confirm"))
      return "The passwords don’t match.";
  }
  if (mode === "reset") {
    const { db: verified } = await requireUser(true);
    const { error } = await verified.auth.updateUser({ password });
    if (error)
      return "Couldn’t update your password. Try a different password or request a new link.";
    await verified.auth.signOut();
    redirect("/login?message=updated");
  }
  const email = field(form, "email").trim();
  if (email.length > 254 || !/^\S+@[^@\s]+\.[^@\s]+$/.test(email))
    return "Enter a valid email address.";
  if (mode === "verify") {
    if (process.env.AUTH_EMAIL_OTP_ENABLED !== "true")
      return "Code verification isn’t enabled here. Use the link in your confirmation email.";
    const token = field(form, "token").trim();
    if (!/^\d{6}$/.test(token))
      return "Enter the six digit code from your email.";
    const { error } = await db.auth.verifyOtp({ email, token, type: "email" });
    if (error)
      return "That code is invalid or expired. Request a new confirmation email.";
    redirect("/dashboard");
  }
  if (mode === "forgot" || mode === "resend") {
    const { error } =
      mode === "resend"
        ? await db.auth.resend({
            type: "signup",
            email,
            options: { emailRedirectTo: callback },
          })
        : await db.auth.resetPasswordForEmail(email, {
            redirectTo: callback + "?flow=recovery",
          });
    if (emailDeliveryUnavailable(error))
      return "Email delivery is temporarily unavailable. Please try again later.";
    if (mode === "resend" && process.env.AUTH_EMAIL_OTP_ENABLED === "true")
      redirect("/verify-email");
    return mode === "resend"
      ? confirmationMail()
      : "Check your inbox. If eligible, you’ll receive a password reset link.";
  }
  if (mode === "signup") {
    const name = field(form, "name").trim();
    if (!name || name.length > 60)
      return "Enter your name (up to 60 characters).";
    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: callback, data: { display_name: name } },
    });
    if (emailDeliveryUnavailable(error))
      return "Confirmation email delivery is unavailable right now. Please try again later. Early access emails may be limited to the project team.";
    if (error && error.code !== "user_already_exists")
      return "Registration failed. Check your details or try again later.";
    if (data.session) redirect("/dashboard");
    if (process.env.AUTH_EMAIL_OTP_ENABLED === "true")
      redirect("/verify-email");
    return confirmationMail();
  }
  if (mode !== "login" || !password || password.length > 128)
    return "Enter your email and password.";
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error)
    return "Couldn’t sign in. Check your email, password and verification link.";
  redirect("/dashboard");
}
export async function logout() {
  if (configured()) {
    const db = await client(true);
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) redirect("/dashboard?message=logout-failed");
  }
  redirect("/login?message=logout");
}

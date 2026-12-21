"use server";

import { redirect } from "next/navigation";
import { client, configured, origin, requireUser } from "../lib/supabase";

const unavailable = "Sign-in is temporarily unavailable. Try again later.";
const checkMail =
  "Check your inbox. If eligible, you’ll receive a link. Open it in this browser.";
const field = (form: FormData, key: string) => String(form.get(key) ?? "");
export async function authenticate(
  mode: string,
  _previous: string,
  form: FormData,
) {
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
    return error &&
      (error.code === "email_address_not_authorized" ||
        error.status === 429 ||
        (error.status ?? 0) >= 500)
      ? "Email delivery is temporarily unavailable. Please try again later."
      : checkMail;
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
    if (error && error.code !== "user_already_exists")
      return "Registration failed. Check your details or try again later.";
    if (data.session) redirect("/dashboard");
    return checkMail;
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

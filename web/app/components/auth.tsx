"use client";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Button, Logo, ThemePicker } from "./ui";
import { authenticate } from "../auth/actions";

const copy = {
  resend: [
    "Confirm your email",
    "Request a fresh confirmation email. Already confirmed? Log in instead; confirmed accounts won’t receive another confirmation email.",
    "Send confirmation email",
  ],
  verify: [
    "Verify your email",
    "If your confirmation email includes a six digit code, enter it here. Otherwise, open its link in this browser. Already confirmed? Log in instead.",
    "Verify email",
  ],
  login: ["Welcome back", "Log in to your private workspace.", "Log in"],
  signup: [
    "Create your account",
    "Use at least 12 characters for your password.",
    "Create account",
  ],
  forgot: [
    "Reset your password",
    "Enter your email to request a reset link.",
    "Send reset link",
  ],
  reset: [
    "Set a new password",
    "Use at least 12 characters. You’ll sign in again afterwards.",
    "Update password",
  ],
};
const messages = new Map([
  ["updated", "Password updated. Log in with your new password."],
  [
    "expired",
    "This link expired or was opened in another browser. Request a new link.",
  ],
  ["logout", "You’re logged out."],
  [
    "session-expired",
    "Your session couldn’t be verified. Log in again.",
  ],
  [
    "oauth-cancelled",
    "Sign-in was cancelled or couldn’t be completed. Try again or use your email.",
  ],
  [
    "code-unavailable",
    "This site currently uses confirmation links. Open the link from your email to verify your account.",
  ],
]);
export function Account({
  mode,
  google = false,
  message,
  enabled = true,
  teamOnly = false,
  otpEnabled = false,
}: {
  mode: keyof typeof copy;
  google?: boolean;
  message?: string;
  enabled?: boolean;
  teamOnly?: boolean;
  otpEnabled?: boolean;
}) {
  const [state, action, pending] = useActionState(
    authenticate.bind(null, mode),
    "",
  );
  const [oauth, googleAction, starting] = useActionState(
    authenticate.bind(null, "google"),
    "",
  );
  const [title, subtitle, button] = copy[mode];
  const creating = mode === "signup" || mode === "reset";
  const notice = state || oauth || messages.get(message ?? "");
  return (
    <main className="account">
      <div className="account-body">
        <header>
          <Logo />
          <ThemePicker />
        </header>
        <div className="auth-card">
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {enabled && teamOnly && (
            <p className="auth-notice">
              Early access · Email links are limited to the project team.
              Everyone can explore the demo.
            </p>
          )}
          {!enabled && (
            <p role="status">
              Account access isn’t configured here. You can still try the demo.
            </p>
          )}
          {google && (
            <form action={googleAction}>
              <Button
                variant="outline"
                className="w-full"
                disabled={starting || pending || !enabled}
              >
                Continue with Google
              </Button>
            </form>
          )}
          <form action={action}>
            <fieldset disabled={pending || starting || !enabled}>
              {mode === "signup" && (
                <label>
                  Name
                  <div>
                    <UserRound />
                    <input
                      name="name"
                      autoComplete="name"
                      maxLength={60}
                      required
                    />
                  </div>
                </label>
              )}
              {mode !== "reset" && (
                <label>
                  Email
                  <div>
                    <Mail />
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      maxLength={254}
                      required
                    />
                  </div>
                </label>
              )}
              {mode === "verify" && (
                <label>
                  Confirmation code
                  <div>
                    <LockKeyhole />
                    <input
                      name="token"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                    />
                  </div>
                </label>
              )}
              {mode !== "forgot" && mode !== "resend" && mode !== "verify" && (
                <label>
                  Password
                  <div>
                    <LockKeyhole />
                    <input
                      name="password"
                      type="password"
                      autoComplete={
                        creating ? "new-password" : "current-password"
                      }
                      minLength={creating ? 12 : 1}
                      maxLength={128}
                      required
                    />
                  </div>
                </label>
              )}
              {creating && (
                <label>
                  Confirm password
                  <div>
                    <LockKeyhole />
                    <input
                      type="password"
                      name="confirm"
                      minLength={12}
                      maxLength={128}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </label>
              )}
              {mode === "login" && (
                <Link href="/forgot-password" className="auth-link">
                  Forgot password?
                </Link>
              )}
              <Button type="submit" size="large" className="w-full mt-4">
                {pending ? "Please wait…" : button}
                <ArrowRight size={17} />
              </Button>
            </fieldset>
          </form>
          {notice && (
            <p className="auth-notice" role="status">
              {notice}
            </p>
          )}
          {(mode === "login" || mode === "signup" || mode === "verify") && (
            <Link href="/resend-confirmation" className="auth-link">
              Resend confirmation email
            </Link>
          )}
          {otpEnabled && (mode === "login" || mode === "signup") && (
            <Link href="/verify-email" className="auth-link block mt-2">
              Have a confirmation code?
            </Link>
          )}
          <p className="switch-account">
            {mode === "login"
              ? "New to Mentat?"
              : mode === "signup"
                ? "Already have an account?"
                : "Return to"}{" "}
            <Link href={mode === "login" ? "/signup" : "/login"}>
              {mode === "login" ? "Sign up" : "Log in"}
            </Link>
          </p>
          <Link href="/demo" className="auth-link block text-center">
            Explore demo
          </Link>
        </div>
      </div>
      <div className="account-art scene">
        <h2>
          Your day,
          <br />
          <em>in focus.</em>
        </h2>
      </div>
    </main>
  );
}

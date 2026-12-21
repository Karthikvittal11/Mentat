import { useState } from "react";
import { api } from "./data";
const titles = {
  login: "Sign in",
  signup: "Create account",
  recover: "Send reset code",
  verify: "Verify email",
  reset: "Reset password",
};
export default function Auth({ onLogin }: { onLogin: () => Promise<void> }) {
  const [mode, setMode] = useState<keyof typeof titles>("login");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const coded = mode === "verify" || mode === "reset";
  return (
    <>
      <h2 id="modal-title">{titles[mode]}</h2>
      <p>
        {coded
          ? "Enter the code from your email."
          : "Sign in to keep your tasks private and sync across devices."}
      </p>
      <form
        key={mode}
        onSubmit={async (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          setBusy(true);
          setError("");
          try {
            await api(mode, "POST", data);
            if (mode === "signup") setMode("verify");
            else if (mode === "recover") setMode("reset");
            else await onLogin();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {mode === "signup" && (
          <label>
            Name
            <input name="name" maxLength={40} required autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </label>
        {coded && (
          <label>
            Verification code
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              required
            />
          </label>
        )}
        {mode !== "verify" && mode !== "recover" && (
          <label>
            {mode === "reset" ? "New password" : "Password"}
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={72}
              required
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
            {mode !== "login" && (
              <small>Use at least 12 characters and at most 72 bytes.</small>
            )}
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Please wait…" : titles[mode]}
        </button>
      </form>
      <div className="links">
        <button
          disabled={busy}
          onClick={() => {
            setError("");
            setMode(mode === "login" ? "signup" : "login");
          }}
        >
          {mode === "login" ? "Create account" : "Back to sign in"}
        </button>
        {mode === "login" && (
          <button
            disabled={busy}
            onClick={() => {
              setError("");
              setMode("recover");
            }}
          >
            Forgot password?
          </button>
        )}
      </div>
    </>
  );
}

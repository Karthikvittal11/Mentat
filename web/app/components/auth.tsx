import Link from "next/link";
import { ArrowRight, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Button, Logo, ThemePicker } from "./ui";
export function AccountPreview({ signup = false }: { signup?: boolean }) {
  return (
    <main className="account">
      <div className="account-body">
        <header>
          <Logo />
          <ThemePicker />
        </header>
        <div className="auth-card">
          <div className="preview-label">Interface preview</div>
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p>
            These fields show sample details. Sign-in and registration aren’t
            connected yet.
          </p>
          {signup && (
            <label>
              Name
              <div>
                <UserRound />
                <input disabled value="Alex Morgan" />
              </div>
            </label>
          )}
          <label>
            Email
            <div>
              <Mail />
              <input disabled value="alex@example.com" />
            </div>
          </label>
          <label>
            Password
            <div>
              <LockKeyhole />
              <input disabled value="••••••••••••" />
            </div>
          </label>
          <Button asChild size="large" className="w-full mt-6">
            <Link href="/dashboard">
              Continue to demo <ArrowRight size={17} />
            </Link>
          </Button>
          <p className="switch-account">
            {signup ? "Already have an account?" : "New to Mentat?"}{" "}
            <Link href={signup ? "/login" : "/signup"}>
              {signup ? "Log in" : "Sign up"}
            </Link>
          </p>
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

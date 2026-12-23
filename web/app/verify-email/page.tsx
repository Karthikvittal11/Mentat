import { Account } from "../components/auth";
import { configured } from "../lib/supabase";
import { redirect } from "next/navigation";

export const metadata = { title: "Verify email · Mentat" };
export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.AUTH_EMAIL_OTP_ENABLED !== "true")
    redirect("/login?message=code-unavailable");
  return (
    <Account
      mode="verify"
      enabled={configured()}
      teamOnly={process.env.AUTH_EMAIL_MODE !== "public"}
    />
  );
}

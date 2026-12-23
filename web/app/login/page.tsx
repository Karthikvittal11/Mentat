import { Account } from "../components/auth";
import { redirect } from "next/navigation";
import { configured, client } from "../lib/supabase";
export const metadata = { title: "Log in · Mentat" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  if (configured()) {
    const db = await client();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (user?.email_confirmed_at && !user.is_anonymous) redirect("/dashboard");
  }
  return (
    <Account
      mode="login"
      message={(await searchParams).message}
      enabled={configured()}
      google={process.env.GOOGLE_AUTH_ENABLED === "true"}
      otpEnabled={process.env.AUTH_EMAIL_OTP_ENABLED === "true"}
    />
  );
}

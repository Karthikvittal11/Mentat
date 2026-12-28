import { Account } from "../components/auth";
import { redirect } from "next/navigation";
import { configured, client } from "../lib/supabase";
import { isVerifiedUser } from "../lib/auth-routing";
export const metadata = { title: "Log in · Mentat" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { message } = await searchParams;
  if (!message && configured()) {
    const db = await client();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (isVerifiedUser(user)) redirect("/dashboard");
  }
  return (
    <Account
      mode="login"
      message={message}
      enabled={configured()}
      google={process.env.GOOGLE_AUTH_ENABLED === "true"}
      otpEnabled={process.env.AUTH_EMAIL_OTP_ENABLED === "true"}
    />
  );
}

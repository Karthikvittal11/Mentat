import { Account } from "../components/auth";
import { configured } from "../lib/supabase";
export const metadata = { title: "Log in · Mentat" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { message } = await searchParams;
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

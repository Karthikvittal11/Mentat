import { Account } from "../components/auth";
import { configured } from "../lib/supabase";
export const metadata = { title: "Sign up · Mentat" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  return (
    <Account
      mode="signup"
      message={(await searchParams).message}
      enabled={configured()}
      teamOnly={process.env.AUTH_EMAIL_MODE !== "public"}
      google={process.env.GOOGLE_AUTH_ENABLED === "true"}
      otpEnabled={process.env.AUTH_EMAIL_OTP_ENABLED === "true"}
    />
  );
}

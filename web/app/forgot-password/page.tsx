import { Account } from "../components/auth";
import { configured } from "../lib/supabase";
export const metadata = { title: "Forgot password · Mentat" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  return (
    <Account
      mode="forgot"
      message={(await searchParams).message}
      enabled={configured()}
      teamOnly={process.env.AUTH_EMAIL_MODE !== "public"}
    />
  );
}

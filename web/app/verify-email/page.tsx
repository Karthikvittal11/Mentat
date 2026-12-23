import { Account } from "../components/auth";
import { configured } from "../lib/supabase";

export const metadata = { title: "Verify email · Mentat" };

export default function Page() {
  return (
    <Account
      mode="verify"
      enabled={configured()}
      teamOnly={process.env.AUTH_EMAIL_MODE !== "public"}
    />
  );
}

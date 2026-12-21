import { Account } from "../components/auth";
import { requireUser } from "../lib/supabase";
export const metadata = { title: "New password · Mentat" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  await requireUser();
  return <Account mode="reset" message={(await searchParams).message} />;
}

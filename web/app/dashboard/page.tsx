import { Workspace } from "../components/workspace";
import { requireUser } from "../lib/supabase";
import { logout } from "../auth/actions";
import type { Task } from "./actions";
import type { CalendarEvent } from "./calendar-actions";
import { loadReminderState } from "./reminder-actions";
// Render has no Supabase credentials at build time. Check sessions per request.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "My workspace · Mentat",
  robots: { index: false },
};
export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { db, user } = await requireUser();
  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  let name = profile?.display_name;
  let failed = !!profileError;
  if (!name && !failed) {
    const raw =
      user.user_metadata?.display_name ?? user.user_metadata?.full_name;
    name = (typeof raw === "string" && raw.trim().slice(0, 60)) || "there";
    const { error } = await db.from("profiles").insert({ display_name: name });
    failed = !!error && error.code !== "23505";
  }
  const { data: tasks, error } = await db
    .from("tasks")
    .select("id,name,tag,done,due_date,priority")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id")
    .returns<Task[]>();
  const { data: calendarEvents, error: calendarError } = await db
    .from("calendar_events")
    .select("id,title,starts_at,ends_at,series_id,recurrence")
    .eq("user_id", user.id)
    .order("starts_at")
    .returns<CalendarEvent[]>();
  const reminderState = await loadReminderState(user.id);
  if (failed || error || calendarError || !reminderState)
    return (
      <main className="p-8">
        <h1>We couldn’t load your workspace</h1>
        <p>Try again in a moment.</p>
        <a href="/dashboard">Retry</a>
        <form action={logout}>
          <button>Log out</button>
        </form>
      </main>
    );
  return (
    <main>
      {(await searchParams).message === "logout-failed" && (
        <p role="alert">Sign-out failed. Please try again.</p>
      )}
      <Workspace
        key={user.id}
        account={{
          id: user.id,
          name,
          tasks,
          calendarEvents: calendarEvents ?? [],
          reminderState,
        }}
      />
    </main>
  );
}

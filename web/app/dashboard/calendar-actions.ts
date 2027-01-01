"use server";
import { requireUser } from "../lib/supabase";
import { allowActor } from "../lib/rate-limit";

export type CalendarEvent = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
};
type Change = { kind: "add" | "edit" | "delete"; event: CalendarEvent };
export async function changeCalendarEvent(
  owner: string,
  change: Change,
): Promise<CalendarEvent | null> {
  const { db, user } = await requireUser(true);
  if (owner !== user.id || !allowActor("calendar", user.id, 120)) return null;
  const { kind, event } = change;
  if (
    !event ||
    typeof event.title !== "string" ||
    !event.title.trim() ||
    event.title.length > 120 ||
    typeof event.starts_at !== "string" ||
    typeof event.ends_at !== "string"
  )
    return null;
  const start = Date.parse(event.starts_at),
    end = Date.parse(event.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    return null;
  if (kind !== "add" && !/^[0-9a-f-]{36}$/i.test(event.id)) return null;
  const fields = {
    title: event.title.trim(),
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(end).toISOString(),
  };
  const table = db.from("calendar_events");
  const query =
    kind === "add"
      ? table.insert(fields)
      : kind === "edit"
        ? table.update(fields).eq("id", event.id).eq("user_id", user.id)
        : kind === "delete"
          ? table.delete().eq("id", event.id).eq("user_id", user.id)
          : null;
  if (!query) return null;
  const { data, error } = await query
    .select("id,title,starts_at,ends_at")
    .single<CalendarEvent>();
  return error ? null : data;
}

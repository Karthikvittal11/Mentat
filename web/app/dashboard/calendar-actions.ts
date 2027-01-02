"use server";
import { requireUser } from "../lib/supabase";
import { allowActor } from "../lib/rate-limit";
import { occurrenceDate, type Recurrence } from "../lib/calendar-recurrence";

export type { Recurrence } from "../lib/calendar-recurrence";
export type CalendarEvent = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  series_id: string;
  recurrence: Recurrence;
};
type Change = {
  kind: "add" | "edit" | "delete";
  event: CalendarEvent;
  repeat?: { frequency: Recurrence; count: number; timeZone: string };
};

export async function changeCalendarEvent(
  owner: string,
  change: Change,
): Promise<CalendarEvent[] | null> {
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
  const start = Date.parse(event.starts_at);
  const end = Date.parse(event.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    return null;
  if (kind !== "add" && !/^[0-9a-f-]{36}$/i.test(event.id)) return null;
  const fields = {
    title: event.title.trim(),
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(end).toISOString(),
  };
  const table = db.from("calendar_events");
  let query;
  if (kind === "add") {
    const frequency = change.repeat?.frequency ?? "none";
    const count = frequency === "none" ? 1 : change.repeat?.count;
    const timeZone = change.repeat?.timeZone ?? "UTC";
    if (
      !["none", "daily", "weekly", "monthly"].includes(frequency) ||
      !Number.isInteger(count) ||
      typeof timeZone !== "string" ||
      timeZone.length > 80 ||
      count! < 1 ||
      count! > 30 ||
      (frequency !== "none" && count! < 2)
    )
      return null;
    try { new Intl.DateTimeFormat("en-US", { timeZone }); } catch { return null; }
    const seriesId = crypto.randomUUID();
    const rows = Array.from({ length: count! }, (_, index) => {
      const occurrence = occurrenceDate(
        new Date(start),
        frequency,
        index,
        timeZone,
      );
      return {
        title: fields.title,
        starts_at: occurrence.toISOString(),
        ends_at: new Date(occurrence.getTime() + end - start).toISOString(),
        series_id: seriesId,
        recurrence: frequency,
      };
    });
    query = table.insert(rows);
  } else if (kind === "edit") {
    query = table.update(fields).eq("id", event.id).eq("user_id", user.id);
  } else if (kind === "delete") {
    query = table.delete().eq("id", event.id).eq("user_id", user.id);
  } else return null;
  const { data, error } = await query
    .select("id,title,starts_at,ends_at,series_id,recurrence")
    .returns<CalendarEvent[]>();
  return error || !data?.length ? null : data;
}

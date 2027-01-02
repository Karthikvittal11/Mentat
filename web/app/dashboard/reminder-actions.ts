"use server";
import { requireUser } from "../lib/supabase";
import { allowActor } from "../lib/rate-limit";

export type Reminder = {
  id: string;
  title: string;
  remind_at: string;
  fired_at: string | null;
};
export type Notification = {
  id: string;
  title: string;
  created_at: string;
  read_at: string | null;
};
export type NotificationPreferences = { in_app_enabled: boolean };
export type ReminderState = {
  reminders: Reminder[];
  notifications: Notification[];
  preferences: NotificationPreferences;
};
const uuid = /^[0-9a-f-]{36}$/i;

export async function loadReminderState(
  owner: string,
): Promise<ReminderState | null> {
  const { db, user } = await requireUser();
  if (owner !== user.id) return null;
  const [reminders, notifications, preferences] = await Promise.all([
    db
      .from("reminders")
      .select("id,title,remind_at,fired_at")
      .eq("user_id", user.id)
      .order("remind_at", { ascending: false })
      .limit(100)
      .returns<Reminder[]>(),
    db
      .from("notifications")
      .select("id,title,created_at,read_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<Notification[]>(),
    db
      .from("notification_preferences")
      .select("in_app_enabled")
      .eq("user_id", user.id)
      .maybeSingle<NotificationPreferences>(),
  ]);
  if (reminders.error || notifications.error || preferences.error) return null;
  return {
    reminders: reminders.data ?? [],
    notifications: notifications.data ?? [],
    preferences: preferences.data ?? { in_app_enabled: true },
  };
}

export async function createReminder(
  owner: string,
  title: string,
  remindAt: string,
): Promise<Reminder | null> {
  const { db, user } = await requireUser(true);
  if (owner !== user.id || !allowActor("reminders", user.id, 60)) return null;
  const time = Date.parse(remindAt);
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 120 ||
    !Number.isFinite(time) ||
    time < Date.now() - 60_000
  )
    return null;
  const { data, error } = await db
    .from("reminders")
    .insert({ title: title.trim(), remind_at: new Date(time).toISOString() })
    .select("id,title,remind_at,fired_at")
    .single<Reminder>();
  return error ? null : data;
}

export async function deleteReminder(
  owner: string,
  id: string,
): Promise<boolean> {
  const { db, user } = await requireUser(true);
  if (
    owner !== user.id ||
    !uuid.test(id) ||
    !allowActor("reminders", user.id, 60)
  )
    return false;
  const { data, error } = await db
    .from("reminders")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .is("fired_at", null)
    .select("id")
    .single<{ id: string }>();
  return !error && !!data;
}

export async function markNotificationRead(
  owner: string,
  id: string,
): Promise<Notification | null> {
  const { db, user } = await requireUser(true);
  if (
    owner !== user.id ||
    !uuid.test(id) ||
    !allowActor("notifications", user.id, 120)
  )
    return null;
  const { data, error } = await db
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id,title,created_at,read_at")
    .single<Notification>();
  return error ? null : data;
}

export async function saveNotificationPreferences(
  owner: string,
  enabled: boolean,
): Promise<boolean> {
  const { db, user } = await requireUser(true);
  if (
    owner !== user.id ||
    typeof enabled !== "boolean" ||
    !allowActor("notifications", user.id, 20)
  )
    return false;
  const { data: existing, error: readError } = await db
    .from("notification_preferences")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle<{ user_id: string }>();
  if (readError) return false;
  const query = existing
    ? db
        .from("notification_preferences")
        .update({ in_app_enabled: enabled })
        .eq("user_id", user.id)
    : db.from("notification_preferences").insert({ in_app_enabled: enabled });
  const { error } = await query;
  return !error;
}

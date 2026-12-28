"use server";
import { requireUser } from "../lib/supabase";
import { allowActor } from "../lib/rate-limit";
export type Priority = "Low" | "Medium" | "High";
export type Task = {
  id: string;
  name: string;
  tag: string;
  done: boolean;
  due_date: string | null;
  priority: Priority;
};
const priorities: Priority[] = ["Low", "Medium", "High"];
type Change = { kind: "add" | "edit" | "toggle" | "delete"; task: Task };
export async function changeTask(owner: string, change: Change) {
  const { db, user } = await requireUser(true);
  if (!allowActor("tasks", user.id, 120)) return null;
  if (owner !== user.id) return null;
  const { kind, task } = change;
  if (
    !task ||
    typeof task.name !== "string" ||
    !task.name.trim() ||
    task.name.length > 90 ||
    !["Work", "Personal", "Study"].includes(task.tag) ||
    !priorities.includes(task.priority) ||
    typeof task.done !== "boolean" ||
    (task.due_date !== null &&
      (typeof task.due_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(task.due_date) ||
        Number.isNaN(Date.parse(task.due_date)) ||
        new Date(task.due_date).toISOString().slice(0, 10) !== task.due_date))
  )
    return null;
  if (
    kind !== "add" &&
    (typeof task.id !== "string" || !/^[0-9a-f-]{36}$/i.test(task.id))
  )
    return null;
  const fields = {
    name: task.name.trim(),
    tag: task.tag,
    due_date: task.due_date,
    priority: task.priority,
  };
  const table = db.from("tasks");
  const query =
    kind === "add"
      ? table.insert(fields)
      : kind === "delete"
        ? table.delete().eq("id", task.id).eq("user_id", user.id)
        : kind === "toggle" || kind === "edit"
          ? table
              .update(kind === "toggle" ? { done: task.done } : fields)
              .eq("id", task.id)
              .eq("user_id", user.id)
          : null;
  if (!query) return null;
  const { data, error } = await query
    .select("id,name,tag,done,due_date,priority")
    .single<Task>();
  return error ? null : data;
}
export async function updateProfile(owner: string, name: string) {
  const { db, user } = await requireUser(true);
  if (!allowActor("profile", user.id, 20)) return null;
  if (owner !== user.id || typeof name !== "string") return null;
  const displayName = name.trim();
  if (!displayName || displayName.length > 60) return null;
  const { data, error } = await db
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", user.id)
    .select("display_name")
    .single<{ display_name: string }>();
  return error ? null : data;
}

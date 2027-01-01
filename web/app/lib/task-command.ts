import type { Task } from "../dashboard/actions";

export type CompletionResolution =
  | { kind: "ready"; task: Task }
  | { kind: "ambiguous"; tasks: Task[] }
  | { kind: "not_found" }
  | { kind: "already_done" }
  | { kind: "changed" };

function normalizedTitle(title: string) {
  return title.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function resolveTaskToComplete(
  tasks: Task[],
  title: string,
  selectedId?: string,
): CompletionResolution {
  const matching = tasks.filter(
    (task) => normalizedTitle(task.name) === normalizedTitle(title),
  );
  const open = matching.filter((task) => !task.done);
  if (selectedId) {
    const selected = open.find((task) => task.id === selectedId);
    return selected ? { kind: "ready", task: selected } : { kind: "changed" };
  }
  if (!open.length)
    return { kind: matching.length ? "already_done" : "not_found" };
  if (open.length > 1) return { kind: "ambiguous", tasks: open };
  return { kind: "ready", task: open[0] };
}

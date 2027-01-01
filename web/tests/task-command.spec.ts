import { expect, test } from "@playwright/test";
import type { Task } from "../app/dashboard/actions";
import { resolveTaskToComplete } from "../app/lib/task-command";

const task = (id: string, name: string, done = false): Task => ({
  id,
  name,
  done,
  tag: "Personal",
  due_date: null,
  priority: "Medium",
});

test("completes the one open task matching a spoken title", () => {
  const first = task("first", "Buy milk", true);
  const second = task("second", "  BUY   milk  ");
  expect(resolveTaskToComplete([first, second], "buy milk")).toEqual({
    kind: "ready",
    task: second,
  });
});

test("duplicate open titles require a specific choice", () => {
  const first = task("first", "Buy milk");
  const second = task("second", "buy MILK");
  const tasks = [first, second];
  expect(resolveTaskToComplete(tasks, "Buy milk")).toEqual({
    kind: "ambiguous",
    tasks,
  });
  expect(resolveTaskToComplete(tasks, "Buy milk", "second")).toEqual({
    kind: "ready",
    task: second,
  });
  expect(resolveTaskToComplete(tasks, "Buy milk", "other")).toEqual({
    kind: "changed",
  });
});

test("missing and completed tasks do not get changed", () => {
  const tasks = [task("done", "Buy milk", true)];
  expect(resolveTaskToComplete(tasks, "Buy milk")).toEqual({
    kind: "already_done",
  });
  expect(resolveTaskToComplete(tasks, "Pick up bread")).toEqual({
    kind: "not_found",
  });
  expect(resolveTaskToComplete(tasks, "Buy milk", "done")).toEqual({
    kind: "changed",
  });
});

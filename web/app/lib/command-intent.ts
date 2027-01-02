export type CommandView =
  "Overview" | "My tasks" | "Schedule" | "Habits" | "Focus";

export type CommandIntent =
  | { kind: "create" | "complete" | "delete"; title: string }
  | { kind: "calendar"; title: string; date: string; time: string }
  | { kind: "navigate"; view: CommandView }
  | { kind: "clarify"; message: string };

export function recognizeCommand(input: string): CommandIntent {
  const text = input
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
  const event =
    /^(?:schedule|create|add) (?:an? )?event (.+?) on (\d{4}-\d{2}-\d{2}) at (\d{2}:\d{2})$/i.exec(
      text,
    );
  if (event) {
    const title = event[1].trim();
    const [year, month, day] = event[2].split("-").map(Number);
    const [hour, minute] = event[3].split(":").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      !title ||
      title.length > 120 ||
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() + 1 !== month ||
      parsed.getUTCDate() !== day ||
      hour > 23 ||
      minute > 59
    )
      return {
        kind: "clarify",
        message:
          "Use a valid title, date and 24-hour time, for example: schedule event Team meeting on 2027-01-10 at 09:30.",
      };
    return { kind: "calendar", title, date: event[2], time: event[3] };
  }
  if (/^(?:schedule|create|add) (?:an? )?event\b/i.test(text))
    return {
      kind: "clarify",
      message:
        "Include the date and 24-hour time, for example: schedule event Team meeting on 2027-01-10 at 09:30.",
    };
  const task =
    /^(add|create|complete|finish|delete|remove) (?:a )?task(?: (.*))?$/i.exec(
      text,
    );
  if (task) {
    const title = task[2]?.trim();
    if (!title)
      return {
        kind: "clarify",
        message:
          "Which task? Please include its title, for example: create task Buy milk.",
      };
    if (title.length > 90)
      return {
        kind: "clarify",
        message: "Please use a task title of 90 characters or fewer.",
      };
    const action = task[1].toLowerCase();
    return {
      kind: ["add", "create"].includes(action)
        ? "create"
        : ["complete", "finish"].includes(action)
          ? "complete"
          : "delete",
      title,
    };
  }
  const navigation =
    /^(?:open|show|go to) (?:my )?(overview|dashboard|tasks|schedule|habits|focus|focus timer)$/i.exec(
      text,
    );
  if (navigation) {
    const views: Record<string, CommandView> = {
      overview: "Overview",
      dashboard: "Overview",
      tasks: "My tasks",
      schedule: "Schedule",
      habits: "Habits",
      focus: "Focus",
      "focus timer": "Focus",
    };
    return { kind: "navigate", view: views[navigation[1].toLowerCase()] };
  }
  return {
    kind: "clarify",
    message:
      "I’m not sure what you want to do. Please try one command, such as ‘create task Buy milk’, ‘complete task Buy milk’, or ‘show my tasks’.",
  };
}

export function commandResponse(input: string): string {
  const intent = recognizeCommand(input);
  if (intent.kind === "clarify") return intent.message;
  if (intent.kind === "navigate")
    return `You want to open ${intent.view}. Navigation commands are coming next; no view has changed.`;
  if (intent.kind === "calendar")
    return `Please confirm “${intent.title}” for ${intent.date} at ${intent.time}.`;
  return `You want to ${intent.kind} the task “${intent.title}”. Task commands are coming next; no task has changed.`;
}

export const categories = ["Work", "Personal", "Health", "Study"];
export const priorities = ["High", "Medium", "Low"];
export type Task = {
  id: string;
  title: string;
  priority: string;
  category: string;
  due: string;
  done: boolean;
};
export type User = { name: string; email: string };
export function day(offset = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offset);
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
export function examples(): Task[] {
  return [
    ["Review product roadmap", 0, 0],
    ["Book a dentist appointment", 1, 1],
    ["Complete TypeScript lesson", 3, 1],
    ["Evening run · 5 km", 2, 2],
    ["Send weekly update", 0, 1],
    ["Morning stretches", 2, 2],
    ["Plan weekend trip", 1, 2],
    ["Team design review", 0, 1],
  ].map(([title, c, p], i) => ({
    title: String(title),
    category: categories[+c],
    priority: priorities[+p],
    id: String(i),
    due: day(i > 5 ? 1 : 0),
    done: i === 4 || i === 5,
  }));
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Mentat": "1" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw new ApiError(
      res.status === 429
        ? "Too many requests. Wait a minute and retry."
        : data?.detail || "Service unavailable. Please try again.",
      res.status,
    );
  return data;
}

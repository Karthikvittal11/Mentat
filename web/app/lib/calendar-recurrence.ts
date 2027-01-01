export type Recurrence = "none" | "daily" | "weekly" | "monthly";

export function occurrenceDate(
  start: Date,
  frequency: Recurrence,
  index: number,
  offsetMinutes = 0,
) {
  if (frequency === "none" || index === 0) return start;
  const local = new Date(start.getTime() - offsetMinutes * 60000);
  if (frequency === "daily" || frequency === "weekly")
    return new Date(
      local.getTime() +
        index * (frequency === "daily" ? 1 : 7) * 86400000 +
        offsetMinutes * 60000,
    );
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth() + index;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(local.getUTCDate(), lastDay),
      local.getUTCHours(),
      local.getUTCMinutes(),
      local.getUTCSeconds(),
      local.getUTCMilliseconds(),
    ) +
      offsetMinutes * 60000,
  );
}

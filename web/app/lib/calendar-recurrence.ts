export type Recurrence = "none" | "daily" | "weekly" | "monthly";

type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};
function zonedParts(date: Date, timeZone: string): Parts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, Number(part.value)]),
  );
  return values as Parts;
}
function naiveUtc(parts: Parts) {
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
}
function localToInstant(parts: Parts, timeZone: string, milliseconds: number) {
  const target = naiveUtc(parts);
  let guess = target;
  for (let attempt = 0; attempt < 5; attempt++) {
    const difference = target - naiveUtc(zonedParts(new Date(guess), timeZone));
    if (!difference) break;
    guess += difference;
  }
  return new Date(guess + milliseconds);
}
export function occurrenceDate(
  start: Date,
  frequency: Recurrence,
  index: number,
  timeZone = "UTC",
) {
  if (frequency === "none" || index === 0) return start;
  const source = zonedParts(start, timeZone);
  const target = new Date(naiveUtc(source));
  if (frequency === "monthly") {
    const lastDay = new Date(
      Date.UTC(source.year, source.month + index, 0),
    ).getUTCDate();
    target.setUTCDate(1);
    target.setUTCMonth(target.getUTCMonth() + index);
    target.setUTCDate(Math.min(source.day, lastDay));
  } else
    target.setUTCDate(
      target.getUTCDate() + index * (frequency === "weekly" ? 7 : 1),
    );
  return localToInstant(
    {
      year: target.getUTCFullYear(),
      month: target.getUTCMonth() + 1,
      day: target.getUTCDate(),
      hour: source.hour,
      minute: source.minute,
      second: source.second,
    },
    timeZone,
    start.getUTCMilliseconds(),
  );
}

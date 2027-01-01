"use client";

import { useEffect, useState } from "react";

type Mode = "Day" | "Week" | "Month";
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const shifted = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export function CalendarView() {
  const [mode, setMode] = useState<Mode>("Month");
  const [date, setDate] = useState<Date | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDate(new Date()));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!date)
    return (
      <section className="widget calendar-view" aria-label="Calendar">
        <p>Loading calendar…</p>
      </section>
    );
  const today = new Date();
  const weekStart = shifted(date, -date.getDay());
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
  const gridStart = shifted(monthStart, -monthStart.getDay());
  const days =
    mode === "Day"
      ? [date]
      : mode === "Week"
        ? Array.from({ length: 7 }, (_, i) => shifted(weekStart, i))
        : Array.from({ length: 42 }, (_, i) => shifted(gridStart, i));
  const title =
    mode === "Month"
      ? date.toLocaleDateString(undefined, { month: "long", year: "numeric" })
      : mode === "Week"
        ? `${weekStart.toLocaleDateString()} – ${shifted(weekStart, 6).toLocaleDateString()}`
        : date.toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          });
  function move(direction: number) {
    if (!date) return;
    setDate(
      mode === "Month"
        ? new Date(date.getFullYear(), date.getMonth() + direction, 1)
        : shifted(date, direction * (mode === "Week" ? 7 : 1)),
    );
  }
  return (
    <section className="widget calendar-view" aria-label="Calendar">
      <div className="widget-head">
        <h3>Calendar</h3>
        <span>{title}</span>
      </div>
      <div className="calendar-controls" aria-label="Calendar controls">
        <div role="group" aria-label="Calendar view">
          {(["Day", "Week", "Month"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => setMode(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Calendar navigation">
          <button type="button" onClick={() => move(-1)}>
            Previous {mode.toLowerCase()}
          </button>
          <button type="button" onClick={() => setDate(new Date())}>
            Today
          </button>
          <button type="button" onClick={() => move(1)}>
            Next {mode.toLowerCase()}
          </button>
        </div>
      </div>
      <div className={`calendar-grid ${mode.toLowerCase()}`}>
        {days.map((day) => (
          <div
            className="calendar-day"
            key={`${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`}
            data-outside={
              mode === "Month" && day.getMonth() !== date.getMonth()
            }
          >
            <time
              dateTime={`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`}
              aria-current={sameDay(day, today) ? "date" : undefined}
            >
              <span>{weekdays[day.getDay()]}</span> {day.getDate()}
            </time>
          </div>
        ))}
      </div>
      <p>Calendar events will appear here in the next story.</p>
    </section>
  );
}

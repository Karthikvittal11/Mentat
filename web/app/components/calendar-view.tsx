"use client";

import { useEffect, useState } from "react";
import type { CalendarEvent, Recurrence } from "../dashboard/calendar-actions";
import type { Task } from "../dashboard/actions";

type Mode = "Day" | "Week" | "Month";
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const shifted = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const calendarDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function localInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
export function CalendarView({
  events = [],
  tasks = [],
  onChange,
  onEditTask,
}: {
  events?: CalendarEvent[];
  tasks?: Task[];
  onEditTask?: (task: Task) => void;
  onChange?: (
    kind: "add" | "edit" | "delete",
    event: CalendarEvent,
    repeat?: { frequency: Recurrence; count: number; timeZone: string },
  ) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<Mode>("Month");
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [frequency, setFrequency] = useState<Recurrence>("none");
  const [count, setCount] = useState(4);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  function openForm(event?: CalendarEvent, day = new Date()) {
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9);
    setEditing(event ?? null);
    setTitle(event?.title ?? "");
    setFrequency("none");
    setCount(4);
    setStartInput(localInput(event?.starts_at ?? start.toISOString()));
    setEndInput(
      localInput(
        event?.ends_at ?? new Date(start.getTime() + 3600000).toISOString(),
      ),
    );
    setError("");
    setFormOpen(true);
  }
  async function save(kind: "add" | "edit" | "delete") {
    if (!onChange) return;
    const start = new Date(startInput),
      end = new Date(endInput);
    if (
      !title.trim() ||
      title.length > 120 ||
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start
    ) {
      setError("Enter a title and an end time after the start time.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const ok = await onChange(
        kind,
        {
          id: editing?.id ?? "",
          title: title.trim(),
          starts_at: start.toISOString(),
          ends_at: end.toISOString(),
          series_id: editing?.series_id ?? "",
          recurrence: editing?.recurrence ?? "none",
        },
        kind === "add"
          ? {
              frequency,
              count,
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }
          : undefined,
      );
      if (ok) setFormOpen(false);
      else setError("Couldn’t save the event. Please try again.");
    } catch {
      setError("Couldn’t save the event. Please try again.");
    } finally {
      setSaving(false);
    }
  }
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
  const periodTitle =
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
        <span>{periodTitle}</span>
      </div>
      <p className="calendar-time-zone">
        Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}.
      </p>
      {onChange && (
        <button
          type="button"
          className="add-inline"
          onClick={() => openForm(undefined, date)}
        >
          Add event
        </button>
      )}
      {!onChange && <p>Sign in to manage private calendar events.</p>}
      {formOpen && (
        <form
          className="calendar-event-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save(editing ? "edit" : "add");
          }}
        >
          <h4>{editing ? "Edit event" : "Add event"}</h4>
          {editing?.recurrence !== "none" && editing && (
            <p>Changes to this occurrence leave the other repeats unchanged.</p>
          )}
          <label>
            Title
            <input
              value={title}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </label>
          <label>
            Starts
            <input
              type="datetime-local"
              value={startInput}
              onChange={(event) => setStartInput(event.target.value)}
              required
            />
          </label>
          <label>
            Ends
            <input
              type="datetime-local"
              value={endInput}
              onChange={(event) => setEndInput(event.target.value)}
              required
            />
          </label>
          {!editing && (
            <>
              <label>
                Repeat
                <select
                  value={frequency}
                  onChange={(event) =>
                    setFrequency(event.target.value as Recurrence)
                  }
                >
                  <option value="none">Does not repeat</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
              {frequency !== "none" && (
                <label>
                  Occurrences (including first)
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={count}
                    onChange={(event) => setCount(Number(event.target.value))}
                    required
                  />
                </label>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={saving}>
            {editing ? "Save event" : "Create event"}
          </button>
          {editing && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void save("delete")}
            >
              Delete event
            </button>
          )}
          <button type="button" onClick={() => setFormOpen(false)}>
            Cancel
          </button>
        </form>
      )}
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
              dateTime={calendarDate(day)}
              aria-current={sameDay(day, today) ? "date" : undefined}
            >
              <span>{weekdays[day.getDay()]}</span> {day.getDate()}
            </time>
            {events
              .filter((event) => sameDay(new Date(event.starts_at), day))
              .map((event) => (
                <button
                  type="button"
                  className="calendar-event"
                  key={event.id}
                  onClick={() => onChange && openForm(event)}
                  disabled={!onChange}
                >
                  {new Date(event.starts_at).toLocaleTimeString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}{" "}
                  {event.title}
                  {event.recurrence !== "none" ? " ↻" : ""}
                </button>
              ))}
            {tasks
              .filter((task) => task.due_date === calendarDate(day))
              .map((task) => (
                <button
                  type="button"
                  className="calendar-task"
                  key={task.id}
                  onClick={() => onEditTask?.(task)}
                  disabled={!onEditTask}
                  aria-label={`Task: ${task.name}${task.done ? ", complete" : ""}`}
                >
                  {task.done ? "✓ " : "□ "}
                  {task.name}
                </button>
              ))}
          </div>
        ))}
      </div>
      {!events.length && !tasks.some((task) => task.due_date) && (
        <p>No events or dated tasks scheduled yet.</p>
      )}
    </section>
  );
}

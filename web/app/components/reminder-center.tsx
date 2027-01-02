"use client";
import { useEffect, useState } from "react";
import {
  createReminder,
  deleteReminder,
  loadReminderState,
  markNotificationRead,
  saveNotificationPreferences,
  type ReminderState,
} from "../dashboard/reminder-actions";

function localInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ReminderCenter({
  owner,
  initial,
}: {
  owner: string;
  initial: ReminderState;
}) {
  const [state, setState] = useState(initial);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const latest = await loadReminderState(owner);
        if (latest) setState(latest);
      } catch {
        /* retry on the next poll */
      }
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [owner]);
  const pending = state.reminders.filter((reminder) => !reminder.fired_at);
  const unread = state.notifications.filter(
    (notification) => !notification.read_at,
  ).length;
  return (
    <section
      className="widget reminder-center"
      aria-label="Reminders and notifications"
    >
      <div className="widget-head">
        <h3>Reminders</h3>
        <span>{unread} unread</span>
      </div>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const selected = new Date(time);
          if (
            !title.trim() ||
            !Number.isFinite(selected.getTime()) ||
            selected.getTime() < Date.now()
          ) {
            setMessage("Choose a future date and time.");
            return;
          }
          setBusy(true);
          setMessage("");
          try {
            const saved = await createReminder(
              owner,
              title,
              selected.toISOString(),
            );
            if (saved) {
              setState((old) => ({
                ...old,
                reminders: [saved, ...old.reminders],
              }));
              setTitle("");
              setTime("");
              setMessage("Reminder scheduled.");
            } else setMessage("Couldn’t schedule the reminder.");
          } catch {
            setMessage("Couldn’t schedule the reminder.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Reminder title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label>
          Remind me at
          <input
            type="datetime-local"
            min={localInput(new Date())}
            value={time}
            onChange={(event) => setTime(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          Schedule reminder
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      <h4>Upcoming</h4>
      {pending.length ? (
        <ul>
          {pending.map((reminder) => (
            <li key={reminder.id}>
              <span>
                {reminder.title} ·{" "}
                {new Date(reminder.remind_at).toLocaleString()}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    if (await deleteReminder(owner, reminder.id))
                      setState((old) => ({
                        ...old,
                        reminders: old.reminders.filter(
                          (item) => item.id !== reminder.id,
                        ),
                      }));
                    else setMessage("Couldn’t cancel the reminder.");
                  } catch {
                    setMessage("Couldn’t cancel the reminder.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Cancel
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>No upcoming reminders.</p>
      )}
      <h4>Notifications</h4>
      {state.notifications.length ? (
        <ul>
          {state.notifications.map((notification) => (
            <li
              key={notification.id}
              className={notification.read_at ? "read" : "unread"}
            >
              <span>
                {notification.title} ·{" "}
                {new Date(notification.created_at).toLocaleString()}
              </span>
              {!notification.read_at && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const saved = await markNotificationRead(
                        owner,
                        notification.id,
                      );
                      if (saved)
                        setState((old) => ({
                          ...old,
                          notifications: old.notifications.map((item) =>
                            item.id === saved.id ? saved : item,
                          ),
                        }));
                      else
                        setMessage("Couldn’t mark the notification as read.");
                    } catch {
                      setMessage("Couldn’t mark the notification as read.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Mark as read
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No notifications yet.</p>
      )}
      <label className="reminder-preference">
        <input
          type="checkbox"
          checked={state.preferences.in_app_enabled}
          disabled={busy}
          onChange={async (event) => {
            const enabled = event.target.checked;
            setBusy(true);
            try {
              if (await saveNotificationPreferences(owner, enabled)) {
                setState((old) => ({
                  ...old,
                  preferences: { in_app_enabled: enabled },
                }));
                setMessage(
                  enabled
                    ? "In-app notifications enabled."
                    : "Future in-app notifications disabled.",
                );
              } else setMessage("Couldn’t save notification preference.");
            } catch {
              setMessage("Couldn’t save notification preference.");
            } finally {
              setBusy(false);
            }
          }}
        />{" "}
        Enable in-app notifications
      </label>
    </section>
  );
}

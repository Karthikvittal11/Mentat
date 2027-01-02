"use client";
import { useState, useEffect, useRef } from "react";
import {
  changeTask,
  updateProfile,
  type Priority,
  type Task,
} from "../dashboard/actions";
import { logout } from "../auth/actions";
import { LogOut } from "lucide-react";
import Link from "next/link";
import {
  ArrowUpRight,
  AudioLines,
  CalendarDays,
  Check,
  Circle,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Clock3,
  Command,
  Flag,
  LayoutDashboard,
  Menu,
  PanelLeft,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Timer,
  Trash2,
  House,
  UserRound,
} from "lucide-react";
import { Button, Logo, ThemePicker, Modal, ProgressRing, BlurFade } from "./ui";
import { MicrophoneControl } from "./microphone";
import { CalendarView } from "./calendar-view";
import { ReminderCenter } from "./reminder-center";
import type { ReminderState } from "../dashboard/reminder-actions";
import {
  changeCalendarEvent,
  type CalendarEvent,
} from "../dashboard/calendar-actions";
import { resolveTaskToComplete } from "../lib/task-command";

const tools = {
  Overview: LayoutDashboard,
  "My tasks": CheckCircle2,
  Schedule: CalendarDays,
  Habits: CircleDashed,
  Focus: Timer,
};
type View = keyof typeof tools;
const views = Object.keys(tools) as View[];
const priorityOptions: Priority[] = ["Low", "Medium", "High"];
const sample: Task[] = [
  {
    id: "demo-1",
    name: "Review design mockups",
    tag: "Work",
    done: false,
    due_date: null,
    priority: "High",
  },
  {
    id: "demo-2",
    name: "Book a dentist appointment",
    tag: "Personal",
    done: false,
    due_date: null,
    priority: "Medium",
  },
  {
    id: "demo-3",
    name: "Finish the TypeScript lesson",
    tag: "Study",
    done: false,
    due_date: null,
    priority: "Low",
  },
  {
    id: "demo-4",
    name: "Plan the morning",
    tag: "Personal",
    done: true,
    due_date: null,
    priority: "Low",
  },
  {
    id: "demo-5",
    name: "Reply to client feedback",
    tag: "Work",
    done: true,
    due_date: null,
    priority: "High",
  },
  {
    id: "demo-6",
    name: "Read one chapter",
    tag: "Study",
    done: true,
    due_date: null,
    priority: "Low",
  },
  {
    id: "demo-7",
    name: "Send the weekly update",
    tag: "Work",
    done: true,
    due_date: null,
    priority: "Medium",
  },
  {
    id: "demo-8",
    name: "Pick up groceries",
    tag: "Personal",
    done: true,
    due_date: null,
    priority: "Medium",
  },
];
function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const events = [
  ["09:00", "Team standup", "30 min"],
  ["11:30", "Product review", "45 min"],
  ["16:00", "Yoga class", "1 hour"],
];
const initialHabits = [
  "Morning walk",
  "Drink water",
  "Read for 20 minutes",
  "Stretch",
];

type Dialog = "search" | "task" | "magi" | "delete" | "menu" | "profile" | null;

function useTimer() {
  const [end, setEnd] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(1500);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) setEnd(null);
    }, 250);
    return () => clearInterval(id);
  }, [end]);
  const reset = () => {
    setEnd(null);
    setSeconds(1500);
  };
  const toggle = () => {
    if (seconds === 0) setSeconds(1500);
    setEnd(end ? null : Date.now() + (seconds || 1500) * 1000);
  };
  return { seconds, end, toggle, reset };
}

export function Workspace({
  embedded = false,
  account,
}: {
  embedded?: boolean;
  account?: {
    id: string;
    name: string;
    tasks: Task[];
    calendarEvents: CalendarEvent[];
    reminderState: ReminderState;
  };
}) {
  const [view, setView] = useState<View>("Overview");
  const [small, setSmall] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [calendarEvents, setCalendarEvents] = useState(
    account?.calendarEvents ?? [],
  );
  const [tasks, setTasks] = useState(account?.tasks ?? sample);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function commit(
    kind: "add" | "edit" | "toggle" | "delete",
    task: Task,
  ) {
    if (busy) return;
    setFailure("");
    setBusy(true);
    try {
      const saved = account
        ? await changeTask(account.id, { kind, task })
        : { ...task, id: task.id || crypto.randomUUID() };
      if (!saved) {
        setFailure("Couldn’t save. Refresh and try again.");
        return;
      }
      setTasks((items) =>
        kind === "delete"
          ? items.filter((t) => t.id !== saved.id)
          : kind === "add"
            ? [saved, ...items]
            : items.map((t) => (t.id === saved.id ? saved : t)),
      );
      if (kind !== "toggle") {
        if (full && kind !== "delete") go("My tasks");
        close();
        setNotice(
          kind === "delete"
            ? "Task deleted"
            : kind === "add"
              ? "Task added"
              : "Changes saved",
        );
      }
    } catch {
      setFailure("Connection interrupted. Refresh to check your changes.");
    } finally {
      setBusy(false);
    }
  }
  const signOut = (
    <form action={logout}>
      <button className="option" aria-label="Log out">
        <LogOut />
        <span>Log out</span>
      </button>
    </form>
  );
  const [draft, setDraft] = useState<Task>({
    id: "",
    name: "",
    tag: "Work",
    done: false,
    due_date: null,
    priority: "Medium",
  });
  const [checked, setChecked] = useState(
    account ? [false, false, false, false] : [true, false, true, false],
  );
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [greeting, setGreeting] = useState("Good morning");
  const [displayName, setDisplayName] = useState(account?.name ?? "Alex");
  const [profileName, setProfileName] = useState(account?.name ?? "");
  const [filters, setFilters] = useState({
    text: "",
    tag: "All",
    status: "All",
    priority: "All",
  });
  const shell = useRef<HTMLDivElement>(null);
  const timer = useTimer();
  useEffect(() => {
    function updateClock() {
      const date = new Date();
      setToday(localDate(date));
      setDate(
        date.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        }),
      );
      setGreeting(
        date.getHours() < 12
          ? "Good morning"
          : date.getHours() < 18
            ? "Good afternoon"
            : "Good evening",
      );
    }
    const initial = requestAnimationFrame(updateClock);
    const interval = setInterval(updateClock, 60000);
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector('[role="dialog"]')) {
          setQuery("");
          setDialog("search");
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      cancelAnimationFrame(initial);
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(id);
  }, [notice]);
  function go(v: View) {
    setDialog(null);
    setView(v);
    if (embedded) shell.current?.scrollIntoView({ block: "start" });
  }
  function edit(task?: Task) {
    setFailure("");
    setDraft(
      task
        ? { ...task, priority: task.priority ?? "Medium" }
        : {
            id: "",
            name: "",
            tag: "Work",
            done: false,
            due_date: null,
            priority: "Medium",
          },
    );
    setDialog("task");
  }
  function openProfile() {
    setFailure("");
    setProfileName(displayName);
    setDialog("profile");
  }
  const close = () => setDialog(null);
  const Heading = embedded ? "h2" : "h1";
  const full = view !== "Overview";
  const done = tasks.filter((t) => t.done).length;
  const filteredTasks = tasks.filter((t) => {
    const priority = t.priority ?? "Medium";
    return (
      t.name.toLowerCase().includes(filters.text.trim().toLowerCase()) &&
      (filters.tag === "All" || t.tag === filters.tag) &&
      (filters.status === "All" ||
        (filters.status === "Done" ? t.done : !t.done)) &&
      (filters.priority === "All" || priority === filters.priority)
    );
  });
  const visibleTasks = full ? filteredTasks : tasks;
  const dueToday = today ? tasks.filter((t) => t.due_date === today) : [];
  const doneToday = dueToday.filter((t) => t.done).length;
  const overdue = today
    ? tasks.filter((t) => t.due_date && t.due_date < today && !t.done).length
    : 0;
  const nav = (
    <nav aria-label="Workspace">
      {views.map((v) => {
        const Icon = tools[v];
        return (
          <button
            key={v}
            title={v}
            aria-label={v}
            aria-current={view === v ? "page" : undefined}
            onClick={() => go(v)}
          >
            <Icon />
            <span>{v}</span>
          </button>
        );
      })}
    </nav>
  );
  const list = (
    <section className="widget task-list">
      <div className="widget-head">
        <h3>Today’s tasks</h3>
        <small>{tasks.length - done} left</small>
        {!full && (
          <button className="view-all" onClick={() => go("My tasks")}>
            View all <ChevronRight size={14} />
          </button>
        )}
      </div>
      {full && (
        <div className="task-filters" role="group" aria-label="Task filters">
          <input
            className="field"
            aria-label="Search tasks"
            placeholder="Search tasks…"
            value={filters.text}
            onChange={(e) => setFilters({ ...filters, text: e.target.value })}
          />
          <select
            className="field"
            aria-label="Category filter"
            value={filters.tag}
            onChange={(e) => setFilters({ ...filters, tag: e.target.value })}
          >
            <option>All</option>
            {["Work", "Personal", "Study"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            className="field"
            aria-label="Status filter"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option>All</option>
            <option>Open</option>
            <option>Done</option>
          </select>
          <select
            className="field"
            aria-label="Priority filter"
            value={filters.priority}
            onChange={(e) =>
              setFilters({ ...filters, priority: e.target.value })
            }
          >
            <option>All</option>
            {priorityOptions.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      )}
      {visibleTasks.slice(0, full ? visibleTasks.length : 4).map((t) => (
        <div className={"task-row" + (t.done ? " finished" : "")} key={t.id}>
          <button
            role="checkbox"
            aria-checked={t.done}
            aria-label={t.name}
            className="tick"
            disabled={busy}
            onClick={() => commit("toggle", { ...t, done: !t.done })}
          >
            {t.done && <Check />}
          </button>
          <button
            disabled={busy}
            className="task-title"
            onClick={() => edit(t)}
          >
            {t.name}
          </button>
          <span className="task-meta">
            <span className={"priority " + (t.priority ?? "Medium")}>
              {t.priority ?? "Medium"}
            </span>
            <span className={"tag " + t.tag}>{t.tag}</span>
            {t.due_date && (
              <time dateTime={t.due_date} className="task-due">
                Due {t.due_date}
              </time>
            )}
          </span>
        </div>
      ))}
      {!visibleTasks.length && (
        <p>
          {full
            ? "No tasks match these filters."
            : "Your list is clear. Add a task to plan your day."}
        </p>
      )}
      <button className="add-inline" onClick={() => edit()}>
        <Plus /> Add task
      </button>
    </section>
  );

  const schedule = (
    <section className="widget schedule">
      <div className="widget-head">
        <h3>Schedule</h3>
        <CalendarDays />
      </div>
      {account ? (
        <p>No events scheduled.</p>
      ) : (
        events.map(([time, name, length]) => (
          <div className="event" key={time}>
            <time>{time}</time>
            <b>{name}</b>
            <small>{length}</small>
          </div>
        ))
      )}
    </section>
  );
  const habits = (
    <section className="widget habits">
      <div className="widget-head">
        <h3>Daily habits</h3>
        <small>
          {checked.filter(Boolean).length} / {checked.length}
        </small>
      </div>
      {initialHabits.map((habit, i) => (
        <button
          key={habit}
          className="habit"
          onClick={() => setChecked(checked.map((x, j) => (i === j ? !x : x)))}
          aria-pressed={checked[i]}
        >
          {habit}
          {checked[i] ? <CheckCircle2 /> : <Circle />}
        </button>
      ))}
    </section>
  );
  const focus = (
    <section className="widget focus">
      <div className="widget-head">
        <h3>Focus timer</h3>
        <Timer />
      </div>
      <div className="time">
        {String(Math.floor(timer.seconds / 60)).padStart(2, "0")}:
        {String(timer.seconds % 60).padStart(2, "0")}
      </div>
      <div className="flex justify-center gap-2">
        <Button size="small" onClick={timer.toggle}>
          {timer.end ? <Pause /> : <Play />}
          {timer.end
            ? "Pause"
            : timer.seconds && timer.seconds < 1500
              ? "Resume"
              : "Start focus"}
        </Button>
        <Button
          size="small"
          variant="outline"
          aria-label="Reset timer"
          onClick={timer.reset}
        >
          <RotateCcw />
        </Button>
      </div>
    </section>
  );

  return (
    <div
      ref={shell}
      className={
        "workspace " +
        (embedded ? "embedded " : "standalone ") +
        (small ? "collapsed" : "")
      }
    >
      <aside>
        <div className="side-brand">
          <Logo />
          <button
            className="icon"
            aria-label={small ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSmall(!small)}
          >
            <PanelLeft />
          </button>
        </div>
        <button
          className="search-btn"
          aria-label="Search workspace"
          onClick={() => {
            setQuery("");
            setDialog("search");
          }}
        >
          <Search />
          <span>Search</span>
          <kbd>
            <Command /> K
          </kbd>
        </button>
        {nav}
        <button
          className="magi"
          aria-label="MAGI preview"
          onClick={() => setDialog("magi")}
        >
          <AudioLines />
          <span>MAGI</span>
        </button>
        {account && (
          <>
            <button
              className="option profile-edit"
              aria-label="Edit profile"
              onClick={openProfile}
            >
              <UserRound />
              <span>Edit profile</span>
            </button>
            {signOut}
          </>
        )}
        <div className="side-bottom">
          {embedded ? (
            <Link href="/demo" aria-label="Open demo">
              <ArrowUpRight />
              <span>Open demo</span>
            </Link>
          ) : (
            <Link href="/" aria-label="Back home">
              <House />
              <span>Back home</span>
            </Link>
          )}
          <ThemePicker />
        </div>
      </aside>
      <div className="work-body">
        <div className="compact-nav">
          <button
            className="icon"
            aria-label="Workspace menu"
            onClick={() => setDialog("menu")}
          >
            <Menu />
          </button>
          {embedded ? (
            <Link href="/demo" className="demo-link">
              Open demo <ArrowUpRight size={15} />
            </Link>
          ) : (
            <Logo />
          )}
          <ThemePicker />
        </div>
        <div className="work-head">
          <div>
            <Heading>
              {full
                ? view
                : greeting + ", " + (displayName.split(/\s/)[0] || "Alex")}{" "}
              {!full && <Sun className="sunrise" />}
            </Heading>
            <p>{date}</p>
          </div>
          <Button className="new-task" onClick={() => edit()}>
            <Plus size={17} />
            New task
          </Button>
        </div>
        {!full ? (
          <div className="widgets">
            <div>
              {list}
              {schedule}
            </div>
            <div>
              <section className="widget progress-card">
                <div className="widget-head">
                  <h3>Daily progress</h3>
                  <Flag />
                </div>
                <div className="progress-content">
                  <ProgressRing done={done} total={tasks.length} />
                  <div>
                    <b>
                      {done} of {tasks.length}
                    </b>
                    <p>tasks completed</p>
                  </div>
                </div>
              </section>
              <section
                className="widget today-stats"
                aria-label="Today’s task statistics"
              >
                <div className="widget-head">
                  <h3>Today</h3>
                  <CalendarDays />
                </div>
                <dl>
                  <div className="stat">
                    <dt>Due today</dt>
                    <dd>{dueToday.length}</dd>
                  </div>
                  <div className="stat">
                    <dt>Done today</dt>
                    <dd>{doneToday}</dd>
                  </div>
                  <div className="stat">
                    <dt>Overdue</dt>
                    <dd>{overdue}</dd>
                  </div>
                </dl>
              </section>
              {focus}
              {habits}
            </div>
          </div>
        ) : (
          <BlurFade>
            <div className="single">
              {view === "My tasks" ? (
                list
              ) : view === "Schedule" ? (
                <>
                  <CalendarView
                    events={calendarEvents}
                    tasks={tasks}
                    onEditTask={edit}
                    onChange={async (kind, event, repeat) => {
                      if (!account) return false;
                      const saved = await changeCalendarEvent(account.id, {
                        kind,
                        event,
                        repeat,
                      });
                      if (!saved) return false;
                      setCalendarEvents((items) =>
                        kind === "delete"
                          ? items.filter((item) => item.id !== event.id)
                          : kind === "add"
                            ? [...items, ...saved]
                            : items.map((item) =>
                                item.id === event.id ? saved[0] : item,
                              ),
                      );
                      return true;
                    }}
                  />
                  {account && (
                    <ReminderCenter
                      owner={account.id}
                      initial={account.reminderState}
                    />
                  )}
                </>
              ) : view === "Habits" ? (
                habits
              ) : (
                focus
              )}
            </div>
          </BlurFade>
        )}
        {failure && !dialog && <p role="alert">{failure}</p>}
        <p className="demo-note">
          <Clock3 size={14} />{" "}
          {account
            ? "Tasks sync to your account. Habit checks reset on reload."
            : "Demo workspace · Edits reset on reload."}
        </p>
      </div>
      {dialog === "menu" && (
        <Modal title="Workspace" close={close}>
          {nav}
          <button
            className="option"
            onClick={() => {
              setQuery("");
              setDialog("search");
            }}
          >
            <Search />
            Search workspace
          </button>
          <button className="option" onClick={() => setDialog("magi")}>
            <AudioLines />
            MAGI preview
          </button>
          {account && (
            <>
              <button className="option" onClick={openProfile}>
                <UserRound />
                Edit profile
              </button>
              {signOut}
            </>
          )}
          <Link className="option" href={embedded ? "/demo" : "/"}>
            <ArrowUpRight />
            {embedded ? "Open demo" : "Back home"}
          </Link>
        </Modal>
      )}
      {dialog === "search" && (
        <Modal title="Search workspace" close={close}>
          <input
            className="field"
            placeholder="Find a page or task…"
            aria-label="Search pages and tasks"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="results">
            {views
              .filter((v) => v.toLowerCase().includes(query.toLowerCase()))
              .map((v) => (
                <button key={v} className="option" onClick={() => go(v)}>
                  <ChevronRight />
                  {v}
                </button>
              ))}
            {tasks
              .filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
              .map((t) => (
                <button key={t.id} className="option" onClick={() => edit(t)}>
                  <CheckCircle2 />
                  {t.name}
                </button>
              ))}
          </div>
        </Modal>
      )}
      {dialog === "task" && (
        <Modal title={draft.id ? "Edit task" : "New task"} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.name.trim()) return;
              void commit(draft.id ? "edit" : "add", {
                ...draft,
                name: draft.name.trim(),
              });
            }}
          >
            <label>
              Task name
              <input
                autoComplete="off"
                className="field"
                placeholder="What needs doing?"
                maxLength={90}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                required
              />
            </label>
            <label>
              Category
              <select
                className="field"
                value={draft.tag}
                onChange={(e) => setDraft({ ...draft, tag: e.target.value })}
              >
                {["Work", "Personal", "Study"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select
                className="field"
                value={draft.priority ?? "Medium"}
                onChange={(e) =>
                  setDraft({ ...draft, priority: e.target.value as Priority })
                }
              >
                {priorityOptions.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Due date (optional)
              <input
                className="field"
                type="date"
                value={draft.due_date ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, due_date: e.target.value || null })
                }
              />
            </label>
            {!account && <p>Sample workspace. Changes reset on reload.</p>}
            {failure && <p role="alert">{failure}</p>}
            <div className="actions">
              {!!draft.id && (
                <Button
                  type="button"
                  variant="ghost"
                  className="danger"
                  onClick={() => setDialog("delete")}
                >
                  <Trash2 />
                  Delete
                </Button>
              )}
              <Button disabled={busy || !draft.name.trim()}>
                {draft.id ? "Save changes" : "Add task"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {dialog === "delete" && (
        <Modal title="Delete task?" close={close}>
          <p>{draft.name}</p>
          {failure && <p role="alert">{failure}</p>}
          <div className="actions">
            <Button variant="outline" onClick={() => edit(draft)}>
              Cancel
            </Button>
            <Button disabled={busy} onClick={() => commit("delete", draft)}>
              Delete task
            </Button>
          </div>
        </Modal>
      )}
      {dialog === "magi" && (
        <Modal title="MAGI preview" close={close}>
          <p>
            Speak or type a task command, or schedule an event with a title,
            date and time.
          </p>
          <MicrophoneControl
            onNavigate={go}
            onCreateCalendarEvent={
              account
                ? async (title, date, time) => {
                    const starts = new Date(`${date}T${time}:00`);
                    const localDate = `${starts.getFullYear()}-${String(starts.getMonth() + 1).padStart(2, "0")}-${String(starts.getDate()).padStart(2, "0")}`;
                    const localTime = `${String(starts.getHours()).padStart(2, "0")}:${String(starts.getMinutes()).padStart(2, "0")}`;
                    if (
                      !Number.isFinite(starts.getTime()) ||
                      localDate !== date ||
                      localTime !== time
                    )
                      return "Please give a valid date and time.";
                    const saved = await changeCalendarEvent(account.id, {
                      kind: "add",
                      event: {
                        id: "",
                        title,
                        starts_at: starts.toISOString(),
                        ends_at: new Date(
                          starts.getTime() + 3600000,
                        ).toISOString(),
                        series_id: "",
                        recurrence: "none",
                      },
                    });
                    if (!saved)
                      return "Couldn’t save the event. Please try again.";
                    setCalendarEvents((items) => [...items, ...saved]);
                    return `Scheduled “${title}” on ${date} at ${time}. Open Schedule to view it.`;
                  }
                : undefined
            }
            onConfirmDeleteTask={
              account
                ? async (id) => {
                    const selected = tasks.find((task) => task.id === id);
                    if (!selected)
                      return "That task is no longer available. Review your tasks and try again.";
                    const removed = await changeTask(account.id, {
                      kind: "delete",
                      task: selected,
                    });
                    if (!removed)
                      return "Couldn’t delete the task. Check your tasks before trying again.";
                    setTasks((items) => items.filter((task) => task.id !== id));
                    return `Deleted the private task “${selected.name}”.`;
                  }
                : undefined
            }
            onDeleteTask={
              account
                ? async (title, selectedId) => {
                    const matches = tasks.filter(
                      (task) =>
                        task.name
                          .trim()
                          .replace(/\s+/g, " ")
                          .toLocaleLowerCase() ===
                        title.trim().replace(/\s+/g, " ").toLocaleLowerCase(),
                    );
                    if (!matches.length)
                      return { message: `No task named “${title}” was found.` };
                    if (!selectedId && matches.length > 1)
                      return {
                        message: `I found ${matches.length} tasks named “${title}”. Choose one to delete.`,
                        choices: matches.map((task, index) => ({
                          id: task.id,
                          label: `Option ${index + 1}: ${task.tag}${task.due_date ? `, due ${task.due_date}` : ", no due date"}`,
                        })),
                      };
                    const selected = selectedId
                      ? matches.find((task) => task.id === selectedId)
                      : matches[0];
                    if (!selected)
                      return {
                        message:
                          "That task is no longer available. Review your tasks and try again.",
                      };
                    return {
                      message: `Please confirm deletion of “${selected.name}”.`,
                      confirmId: selected.id,
                    };
                  }
                : undefined
            }
            onCreateTask={
              account
                ? async (title) => {
                    const saved = await changeTask(account.id, {
                      kind: "add",
                      task: {
                        id: "",
                        name: title,
                        tag: "Personal",
                        done: false,
                        due_date: null,
                        priority: "Medium",
                      },
                    });
                    if (!saved)
                      return "Couldn’t save the task. Check your tasks before trying again.";
                    setTasks((items) => [saved, ...items]);
                    return `Created the private task “${saved.name}”.`;
                  }
                : undefined
            }
            onCompleteTask={
              account
                ? async (title, selectedId) => {
                    const resolution = resolveTaskToComplete(
                      tasks,
                      title,
                      selectedId,
                    );
                    if (resolution.kind === "not_found")
                      return { message: `No task named “${title}” was found.` };
                    if (resolution.kind === "already_done")
                      return {
                        message: `The task “${title}” is already complete.`,
                      };
                    if (resolution.kind === "changed")
                      return {
                        message:
                          "That task is no longer available. Review your tasks and try again.",
                      };
                    if (resolution.kind === "ambiguous")
                      return {
                        message: `I found ${resolution.tasks.length} open tasks named “${title}”. Choose one to complete.`,
                        choices: resolution.tasks.map((task, index) => ({
                          id: task.id,
                          label: `Option ${index + 1}: ${task.tag}${task.due_date ? `, due ${task.due_date}` : ", no due date"}`,
                        })),
                      };
                    const saved = await changeTask(account.id, {
                      kind: "toggle",
                      task: { ...resolution.task, done: true },
                    });
                    if (!saved)
                      return {
                        message:
                          "Couldn’t complete the task. Check your tasks before trying again.",
                      };
                    setTasks((items) =>
                      items.map((task) =>
                        task.id === saved.id ? saved : task,
                      ),
                    );
                    return {
                      message: `Completed the private task “${saved.name}”.`,
                    };
                  }
                : undefined
            }
          />
          <button className="option" onClick={() => go("My tasks")}>
            <CheckCircle2 />
            Show my tasks
          </button>
          <button className="option" onClick={() => go("Focus")}>
            <Timer />
            Open the focus timer
          </button>
        </Modal>
      )}
      {dialog === "profile" && account && (
        <Modal title="Edit profile" close={close}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || !profileName.trim()) return;
              setFailure("");
              setBusy(true);
              try {
                const saved = await updateProfile(account.id, profileName);
                if (!saved) {
                  setFailure("Couldn’t save your name. Try again.");
                  return;
                }
                setDisplayName(saved.display_name);
                close();
                setNotice("Profile updated");
              } catch {
                setFailure("Connection interrupted. Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Display name
              <input
                className="field"
                autoComplete="name"
                maxLength={60}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
              />
            </label>
            {failure && <p role="alert">{failure}</p>}
            <div className="actions">
              <Button disabled={busy || !profileName.trim()}>Save name</Button>
            </div>
          </form>
        </Modal>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  );
}

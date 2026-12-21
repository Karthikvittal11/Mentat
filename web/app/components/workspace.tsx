"use client";
import { useState, useEffect, useRef } from "react";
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
} from "lucide-react";
import { Button, Logo, ThemePicker, Modal, ProgressRing, BlurFade } from "./ui";

const tools = {
  Overview: LayoutDashboard,
  "My tasks": CheckCircle2,
  Schedule: CalendarDays,
  Habits: CircleDashed,
  Focus: Timer,
};
type View = keyof typeof tools;
const views = Object.keys(tools) as View[];
const sample = [
  { id: 1, name: "Review design mockups", tag: "Work", done: false },
  { id: 2, name: "Book a dentist appointment", tag: "Personal", done: false },
  { id: 3, name: "Finish the TypeScript lesson", tag: "Study", done: false },
  { id: 4, name: "Plan the morning", tag: "Personal", done: true },
  { id: 5, name: "Reply to client feedback", tag: "Work", done: true },
  { id: 6, name: "Read one chapter", tag: "Study", done: true },
  { id: 7, name: "Send the weekly update", tag: "Work", done: true },
  { id: 8, name: "Pick up groceries", tag: "Personal", done: true },
];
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
type Task = (typeof sample)[number];
type Dialog = "search" | "task" | "magi" | "delete" | "menu" | null;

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

export function Workspace({ embedded = false }: { embedded?: boolean }) {
  const [view, setView] = useState<View>("Overview");
  const [small, setSmall] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [tasks, setTasks] = useState(sample);
  const [draft, setDraft] = useState<Task>({
    id: 0,
    name: "",
    tag: "Work",
    done: false,
  });
  const [checked, setChecked] = useState([true, false, true, false]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [date, setDate] = useState("");
  const [greeting, setGreeting] = useState("Good morning");
  const shell = useRef<HTMLDivElement>(null);
  const timer = useTimer();
  useEffect(() => {
    function updateClock() {
      const date = new Date();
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
    setDraft(task || { id: 0, name: "", tag: "Work", done: false });
    setDialog("task");
  }
  const close = () => setDialog(null);
  const Heading = embedded ? "h2" : "h1";
  const full = view !== "Overview";
  const done = tasks.filter((t) => t.done).length;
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
      {tasks.slice(0, full ? tasks.length : 4).map((t) => (
        <div className={"task-row" + (t.done ? " finished" : "")} key={t.id}>
          <button
            role="checkbox"
            aria-checked={t.done}
            aria-label={t.name}
            className="tick"
            onClick={() =>
              setTasks(
                tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
              )
            }
          >
            {t.done && <Check />}
          </button>
          <button className="task-title" onClick={() => edit(t)}>
            {t.name}
          </button>
          <span className={"tag " + t.tag}>{t.tag}</span>
        </div>
      ))}
      {!tasks.length && <p>Your list is clear. Add a task to plan your day.</p>}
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
      {events.map(([time, name, length]) => (
        <div className="event" key={time}>
          <time>{time}</time>
          <b>{name}</b>
          <small>{length}</small>
        </div>
      ))}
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
        <div className="side-bottom">
          {embedded ? (
            <Link href="/dashboard" aria-label="Open demo">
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
            <Link href="/dashboard" className="demo-link">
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
              {full ? view : greeting + ", Alex"}{" "}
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
              {focus}
              {habits}
            </div>
          </div>
        ) : (
          <BlurFade>
            <div className="single">
              {view === "My tasks"
                ? list
                : view === "Schedule"
                  ? schedule
                  : view === "Habits"
                    ? habits
                    : focus}
            </div>
          </BlurFade>
        )}
        <p className="demo-note">
          <Clock3 size={14} /> Demo workspace · Edits reset on reload.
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
          <Link className="option" href={embedded ? "/dashboard" : "/"}>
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
              const item = {
                ...draft,
                name: draft.name.trim(),
                id: draft.id || Date.now(),
              };
              setTasks(
                draft.id
                  ? tasks.map((t) => (t.id === item.id ? item : t))
                  : [item, ...tasks],
              );
              if (full) go("My tasks");
              close();
              setNotice(
                draft.id ? "Changes saved in demo" : "Task added to demo",
              );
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
            <p>Sample workspace. Changes reset on reload.</p>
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
              <Button disabled={!draft.name.trim()}>
                {draft.id ? "Save changes" : "Add task"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {dialog === "delete" && (
        <Modal title="Delete task?" close={close}>
          <p>{draft.name}</p>
          <div className="actions">
            <Button variant="outline" onClick={() => edit(draft)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setTasks(tasks.filter((t) => t.id !== draft.id));
                close();
                setNotice("Task deleted");
              }}
            >
              Delete task
            </Button>
          </div>
        </Modal>
      )}
      {dialog === "magi" && (
        <Modal title="MAGI preview" close={close}>
          <p>
            Voice commands are planned for Sprint 2. Try an example action in
            the demo.
          </p>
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
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  );
}

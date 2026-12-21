"use client";
import { useState, useEffect, useRef } from "react";
import {
  Sun,
  CalendarDays,
  Layers,
  CheckCircle2,
  Plus,
  Search,
  SlidersHorizontal,
  ChevronRight,
  ChevronDown,
  Flag,
  Ellipsis,
  Menu,
  Moon,
  Check,
  X,
  Trash2,
  LogOut,
  ListChecks,
  CalendarClock,
} from "lucide-react";
import {
  Task,
  User,
  categories,
  priorities,
  day,
  examples,
  api,
  ApiError,
} from "./data";
import Mountains from "./Mountains";
import Auth from "./Auth";

const views = ["Today", "Upcoming", "All tasks", "Completed"];
const icons = [Sun, CalendarDays, Layers, CheckCircle2];
const demoKey = "mentat.sample.v1";
const empty = {
  id: "",
  title: "",
  category: "Personal",
  priority: "Medium",
  due: "",
  done: false,
};
type Modal = "account" | "task" | "delete" | null;

export default function Planner() {
  const [ready, setReady] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState("Today");
  const [today, setToday] = useState("");
  const [dark, setDark] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [priority, setPriority] = useState("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(empty);
  const [modal, setModal] = useState<Modal>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  function demo() {
    setUser(null);
    const stored = localStorage.getItem(demoKey);
    setTasks(stored ? JSON.parse(stored) : examples());
  }
  async function connect() {
    const profile = await api<User>("me");
    const data = await api<Task[]>("tasks");
    setTasks(data);
    setUser(profile);
    navigate("Today");
    setModal(null);
    setError("");
  }
  useEffect(() => {
    const start = async () => {
      setToday(day());
      setDark(localStorage.getItem("theme") === "dark");
      try {
        await connect();
      } catch (err) {
        demo();
        if (!(err instanceof ApiError && err.status === 401))
          setError("Could not reach your account. Showing the local demo.");
      } finally {
        setReady(true);
      }
    };
    void start();
    const timer = setInterval(() => setToday(day()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  function navigate(to: string) {
    setView(to);
    setSearch("");
    setPriority("");
    setDrawer(false);
  }
  function open(which: Modal, task = empty) {
    setError("");
    setDrawer(false);
    setDraft(
      task.id
        ? task
        : {
            ...empty,
            category: categories.includes(view) ? view : "Personal",
            due: view === "Upcoming" ? day(1) : today,
          },
    );
    setModal(which);
  }
  async function save(task: Task, remove = false) {
    setBusy(true);
    setError("");
    try {
      const { id, ...fields } = task;
      let item = task;
      if (user) {
        item = await api<Task>(
          id ? "tasks/" + id : "tasks",
          remove ? "DELETE" : id ? "PUT" : "POST",
          remove ? undefined : fields,
        );
      } else if (!id) item = { ...fields, id: crypto.randomUUID() };
      const next = remove
        ? tasks.filter((t) => t.id !== id)
        : id
          ? tasks.map((t) => (t.id === id ? item : t))
          : [item, ...tasks];
      if (!user) localStorage.setItem(demoKey, JSON.stringify(next));
      setTasks(next);
      setModal(null);
      if (!id) {
        navigate(
          task.due === today
            ? "Today"
            : task.due > today
              ? "Upcoming"
              : "All tasks",
        );
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        demo();
        open("account");
      }
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!ready) return <div className="loading">Opening MENTAT…</div>;
  const inView = (t: Task, v: string) =>
    v === "Today"
      ? t.due === today
      : v === "Upcoming"
        ? t.due > today && !t.done
        : v === "All tasks"
          ? true
          : v === "Completed"
            ? t.done
            : t.category === v;
  const count = (v: string) =>
    tasks.filter((t) => inView(t, v) && (!t.done || v === "Completed")).length;
  const visible = tasks
    .filter(
      (t) =>
        inView(t, view) &&
        (!priority || priority === t.priority) &&
        t.title.toLowerCase().includes(search.toLowerCase()),
    )
    .sort(
      (a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due),
    );
  const dayTasks = tasks.filter((t) => t.due === today);
  const finished = dayTasks.filter((t) => t.done).length;
  const percent = dayTasks.length
    ? Math.round((finished / dayTasks.length) * 100)
    : 0;
  const date = new Date(today + "T12:00");
  const name = user?.name || "Alex";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return (
    <div className={"shell" + (dark ? " dark" : "")}>
      {drawer && (
        <button
          aria-label="Close menu"
          className="shade"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside className={drawer ? "show" : ""}>
        <div className="brand">
          <span className="mark" />
          MENTAT
        </div>
        <nav>
          <h3>Workspace</h3>
          {views.map((v, i) => {
            const Icon = icons[i];
            return (
              <button
                aria-current={v === view ? "page" : undefined}
                key={v}
                onClick={() => navigate(v)}
              >
                <Icon />
                {v}
                <small>{count(v)}</small>
              </button>
            );
          })}
          <h3>Categories</h3>
          {categories.map((v) => (
            <button
              key={v}
              aria-current={v === view ? "page" : undefined}
              onClick={() => navigate(v)}
            >
              <i className={"dot " + v} />
              {v}
              <small>{count(v)}</small>
            </button>
          ))}
        </nav>
        <footer>
          <button
            onClick={() => {
              setDark(!dark);
              localStorage.setItem("theme", dark ? "light" : "dark");
            }}
          >
            {dark ? <Sun /> : <Moon />}
            {dark ? "Light" : "Dark"} mode
          </button>
          <button className="profile" onClick={() => open("account")}>
            <b>{name[0].toUpperCase()}</b>
            <span>
              {user ? name : "Demo workspace"}
              <small>{user ? user.email : "Sign in or register"}</small>
            </span>
            <ChevronRight />
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <button
            aria-label="Open menu"
            className="mobile"
            onClick={() => setDrawer(true)}
          >
            <Menu />
          </button>
          <div>
            <div className="date">
              <CalendarDays />
              {date.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </div>
            <h1>
              {view === "Today"
                ? "Good " + greeting + ", " + name.split(" ")[0]
                : view}
            </h1>
          </div>
          <button className="primary new" onClick={() => open("task")}>
            <Plus />
            New task
          </button>
        </header>
        {view === "Today" && (
          <section className="hero">
            <Mountains />
            <div className="progress">
              <div className="caption">
                <ListChecks />
                Daily progress
              </div>
              <strong>
                {finished} <span>of</span> {dayTasks.length}{" "}
                <span>tasks completed</span>
              </strong>
              <div className="meter">
                <div>
                  <i style={{ width: percent + "%" }} />
                </div>
                {percent}%
              </div>
            </div>
          </section>
        )}
        {error && !modal && <p role="alert">{error}</p>}
        <section>
          <div className="toolbar">
            <h2>
              {view === "Today" ? "Today’s tasks" : "Tasks"}{" "}
              <small>{visible.length}</small>
            </h2>
            <label className="search">
              <Search />
              <input
                placeholder="Search tasks"
                aria-label="Search tasks"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label className={"filter" + (priority ? " active" : "")}>
              <SlidersHorizontal />
              {priority || "Filter"}
              <ChevronDown />
              <select
                aria-label="Filter by priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="">All priorities</option>
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="list">
            {visible.map((t) => (
              <div key={t.id} className={"row" + (t.done ? " done" : "")}>
                <button
                  className="check"
                  disabled={busy}
                  role="checkbox"
                  aria-checked={t.done}
                  aria-label={t.title}
                  onClick={() => save({ ...t, done: !t.done })}
                >
                  {t.done && <Check />}
                </button>
                <button className="task" onClick={() => open("task", t)}>
                  <span>{t.title}</span>
                  {view !== "Today" && (
                    <small className={t.due < today && !t.done ? "late" : ""}>
                      <CalendarClock />
                      {t.due}
                    </small>
                  )}
                </button>
                <span className={"tag " + t.category}>
                  <i />
                  {t.category}
                </span>
                <span
                  className={"priority " + t.priority}
                  title={t.priority + " priority"}
                >
                  <Flag />
                  <span>{t.priority}</span>
                </span>
                <button
                  className="more"
                  aria-label={"Edit " + t.title}
                  onClick={() => open("task", t)}
                >
                  <Ellipsis />
                </button>
              </div>
            ))}
            {!visible.length && (
              <div className="empty">
                {priority || search
                  ? "No matching tasks."
                  : "No tasks here yet."}
              </div>
            )}
            <button className="add" onClick={() => open("task")}>
              <Plus />
              Add task
            </button>
          </div>
        </section>
      </main>
      <dialog
        ref={dialog}
        aria-labelledby="modal-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) setModal(null);
        }}
      >
        <button
          className="close"
          aria-label="Close"
          disabled={busy}
          onClick={() => setModal(null)}
        >
          <X />
        </button>
        {modal === "account" &&
          (user ? (
            <>
              <h2 id="modal-title">{user.name}</h2>
              <p>{user.email}</p>
              <button
                className="primary"
                onClick={async () => {
                  try {
                    await api("logout", "POST");
                    demo();
                    setModal(null);
                    navigate("Today");
                  } catch {
                    setError("Sign out failed. Try again.");
                  }
                }}
              >
                <LogOut />
                Sign out
              </button>
            </>
          ) : (
            <Auth onLogin={connect} />
          ))}
        {modal === "task" && (
          <>
            <h2 id="modal-title">{draft.id ? "Edit task" : "New task"}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void save({ ...draft, title: draft.title.trim() });
              }}
            >
              <label>
                Task name
                <input
                  required
                  pattern=".*\S.*"
                  placeholder="What needs doing?"
                  maxLength={160}
                  value={draft.title}
                  onChange={(e) =>
                    setDraft({ ...draft, title: e.target.value })
                  }
                />
              </label>
              <label>
                Due date
                <input
                  type="date"
                  required
                  max="9999-12-31"
                  value={draft.due}
                  onChange={(e) => setDraft({ ...draft, due: e.target.value })}
                />
              </label>
              <div className="pair">
                <label>
                  Category
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value })
                    }
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Priority
                  <select
                    value={draft.priority}
                    onChange={(e) =>
                      setDraft({ ...draft, priority: e.target.value })
                    }
                  >
                    {priorities.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </div>
              {!user && <small>Demo tasks stay in this browser.</small>}
              <div className="actions">
                {draft.id && (
                  <button
                    type="button"
                    className="danger"
                    onClick={() => setModal("delete")}
                  >
                    <Trash2 />
                    Delete
                  </button>
                )}
                <button
                  disabled={busy || !draft.title.trim()}
                  className="primary"
                >
                  {draft.id ? "Save changes" : "Create task"}
                </button>
              </div>
            </form>
          </>
        )}
        {modal === "delete" && (
          <>
            <h2 id="modal-title">Delete task?</h2>
            <p>“{draft.title}” will be removed permanently.</p>
            <div className="actions">
              <button onClick={() => setModal("task")}>Cancel</button>
              <button
                disabled={busy}
                className="primary red"
                onClick={() => save(draft, true)}
              >
                Delete task
              </button>
            </div>
          </>
        )}
        {modal && error && <p role="alert">{error}</p>}
      </dialog>
    </div>
  );
}

"use client";
import css from "./status.module.css";
import { useEffect, useState } from "react";

type Status = "Checking" | "Online" | "Offline" | "Unknown";
async function check(path: string, expected: string): Promise<boolean> {
  try {
    const res = await fetch("/api/" + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    return res.ok && (await res.json()).status === expected;
  } catch {
    return false;
  }
}

export default function StatusPage() {
  const [api, setApi] = useState<Status>("Checking");
  const [db, setDb] = useState<Status>("Checking");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    async function refresh() {
      const alive = await check("health", "ok");
      if (!active) return;
      setApi(alive ? "Online" : "Offline");
      if (!alive) {
        setDb("Unknown");
        return;
      }
      const ready = await check("ready", "ready");
      if (active) setDb(ready ? "Online" : "Offline");
    }
    void refresh();
    return () => {
      active = false;
    };
  }, [attempt]);
  const busy = db === "Checking";
  return (
    <main className={css.page}>
      <header>
        <b>MENTAT</b>
        <span>System health</span>
      </header>
      <h1>System status</h1>
      <p aria-live="polite">
        {busy
          ? "Checking the connection…"
          : api !== "Online"
            ? "Check the FastAPI process and API_URL."
            : db !== "Online"
              ? "Check PostgreSQL and the API’s DATABASE_URL."
              : "The frontend can reach FastAPI and PostgreSQL."}
      </p>
      <ul>
        {[
          ["01", "Frontend", "Next.js", "Online"],
          ["02", "API", "FastAPI", api],
          ["03", "Database", "PostgreSQL", db],
        ].map(([n, label, technology, state]) => (
          <li key={n}>
            <small>{n}</small>
            <strong>{label}</strong>
            <span>{technology}</span>
            <span className={css[state]}>{state}</span>
          </li>
        ))}
      </ul>
      <button
        disabled={busy}
        onClick={() => {
          setApi("Checking");
          setDb("Checking");
          setAttempt((x) => x + 1);
        }}
      >
        {busy ? "Checking…" : "Run checks again"}
      </button>
    </main>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CalendarDays,
  ChevronRight,
  Timer,
  Menu,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import { Logo, Button, ThemePicker, Modal, BlurFade } from "./components/ui";
import { Workspace } from "./components/workspace";

const tour = [
  {
    icon: CheckCircle2,
    name: "Choose today’s tasks",
    text: "Use New task to add something to your day. Select a task to rename it or change its category.",
  },
  {
    icon: CalendarDays,
    name: "Make room for what matters",
    text: "Check the sample schedule for a free stretch of time. Open Focus and start a 25-minute session.",
  },
  {
    icon: Timer,
    name: "See your progress",
    text: "Tick off a task to update your progress ring. Check in on daily habits before you wrap up.",
  },
];
const faq = [
  [
    "Can I try Mentat without an account?",
    "Yes. Explore the sample workspace here or open the full demo. You can edit tasks, check off habits and run the focus timer.",
  ],
  [
    "Will my changes be saved?",
    "The demo resets when you leave or reload the page. Only your theme preference stays in this browser. Account screens are previews.",
  ],
  [
    "Can I use voice commands?",
    "MAGI is planned for Sprint 2. Today’s preview shows example actions without requesting microphone access.",
  ],
  [
    "Is there a keyboard shortcut for search?",
    "Press Ctrl + K or ⌘ + K to find a page or task. Press Escape to dismiss the dialog.",
  ],
];
export default function Landing() {
  const [modal, setModal] = useState<"menu" | "tour" | "magi" | null>(null);
  const [step, setStep] = useState(0);
  const close = () => setModal(null);
  const start = () => {
    setStep(0);
    setModal("tour");
  };
  const links = (
    <>
      <a href="#features" onClick={close}>
        Features
      </a>
      <button onClick={start}>How it works</button>
      <a href="#faq" onClick={close}>
        FAQ
      </a>
    </>
  );
  const current = tour[step];
  return (
    <main className="landing">
      <div className="hero-scene scene" aria-hidden="true" />
      <header className="top">
        <Logo />
        <nav aria-label="Main">{links}</nav>
        <div className="top-actions">
          <ThemePicker />
          <Link className="login" href="/login">
            Log in
          </Link>
          <Button asChild variant="ink">
            <Link href="/signup">
              Get started <ArrowUpRight size={16} />
            </Link>
          </Button>
          <button
            className="menu"
            aria-label="Open navigation"
            onClick={() => setModal("menu")}
          >
            <Menu size={22} />
          </button>
        </div>
      </header>
      <div className="hero">
        <button className="announcement" onClick={() => setModal("magi")}>
          <Sparkles size={15} />
          Meet MAGI, your AI assistant <ChevronRight size={14} />
        </button>
        <h1>
          Your day, <em>in focus.</em>
        </h1>
        <p>
          Bring your tasks, habits, and schedule together
          <br className="wide-break" /> in one calm, personal workspace.
        </p>
        <div className="hero-actions">
          <Button size="large" asChild>
            <Link href="/dashboard">
              Explore demo <ArrowRight size={18} />
            </Link>
          </Button>
          <Button size="large" variant="outline" onClick={start}>
            <Play size={15} fill="currentColor" />
            Take a tour
          </Button>
        </div>
      </div>
      <div className="frame" id="workspace">
        <Workspace embedded />
      </div>
      <section id="features" className="content">
        <h2>
          A little structure for <em>every day.</em>
        </h2>
        <div className="features">
          {tour.map(({ name, text, icon: Icon }) => (
            <article key={name}>
              <Icon />
              <h3>{name}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="faq" className="content">
        <h2>Common questions</h2>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={18} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer>
        <Logo />
        <Link href="/status">System status</Link>
        <Link href="/dashboard">
          Explore demo <ArrowUpRight size={15} />
        </Link>
      </footer>
      {modal === "menu" && (
        <Modal title="Mentat" close={close}>
          <nav className="phone-links">
            {links}
            <Link href="/login">Log in</Link>
            <Link href="/signup">Get started</Link>
          </nav>
        </Modal>
      )}
      {modal === "magi" && (
        <Modal title="Meet MAGI" close={close}>
          <BlurFade>
            <div className="orb">
              <Sparkles />
            </div>
            <p>
              Mentat’s planned voice assistant will turn spoken requests into
              tasks. For now, open MAGI in the workspace to try sample actions
              without using a microphone.
            </p>
            <Button asChild className="mt-5">
              <Link href="/dashboard">
                Explore demo <ArrowRight />
              </Link>
            </Button>
          </BlurFade>
        </Modal>
      )}
      {modal === "tour" && (
        <Modal title={"Workspace tour · " + (step + 1) + " of 3"} close={close}>
          <BlurFade key={step}>
            <div className="orb">
              <current.icon />
            </div>
            <h3>{current.name}</h3>
            <p>{current.text}</p>
          </BlurFade>
          <div className="actions">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {step === 2 ? (
              <Button asChild>
                <Link href="/dashboard">
                  Open demo <ArrowRight />
                </Link>
              </Button>
            ) : (
              <Button onClick={() => setStep(step + 1)}>
                Next <ArrowRight />
              </Button>
            )}
          </div>
        </Modal>
      )}
    </main>
  );
}

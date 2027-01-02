"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "./ui";
import { commandResponse, recognizeCommand } from "../lib/command-intent";
import { SpokenResponse } from "./spoken-response";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type RecognitionError = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
type CompletionChoice = { id: string; label: string };
export type CompletionResult = {
  message: string;
  choices?: CompletionChoice[];
  confirmId?: string;
};

export function MicrophoneControl({
  onCreateTask,
  onCompleteTask,
  onNavigate,
  onDeleteTask,
  onConfirmDeleteTask,
  onCreateCalendarEvent,
}: {
  onCreateTask?: (title: string) => Promise<string>;
  onDeleteTask?: (
    title: string,
    selectedId?: string,
  ) => Promise<CompletionResult>;
  onConfirmDeleteTask?: (id: string) => Promise<string>;
  onCreateCalendarEvent?: (
    title: string,
    date: string,
    time: string,
  ) => Promise<string>;
  onNavigate?: (
    view: "Overview" | "My tasks" | "Schedule" | "Habits" | "Focus",
  ) => void;
  onCompleteTask?: (
    title: string,
    selectedId?: string,
  ) => Promise<CompletionResult>;
}) {
  const [phase, setPhase] = useState<"idle" | "listening">("idle");
  const [message, setMessage] = useState("");
  const [transcript, setTranscript] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [response, setResponse] = useState("");
  const [choices, setChoices] = useState<CompletionChoice[]>([]);
  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    id?: string;
  } | null>(null);
  const [pendingCalendar, setPendingCalendar] = useState<{
    title: string;
    date: string;
    time: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [supported, setSupported] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const commandInput = useRef<HTMLTextAreaElement | null>(null);
  const recognition = useRef<Recognition | null>(null);

  useEffect(() => {
    const browser = window as RecognitionWindow;
    const check = window.setTimeout(
      () =>
        setSupported(
          Boolean(browser.SpeechRecognition || browser.webkitSpeechRecognition),
        ),
      0,
    );
    return () => {
      window.clearTimeout(check);
      const active = recognition.current;
      recognition.current = null;
      if (active) {
        active.onend = null;
        active.onerror = null;
        active.onresult = null;
        active.abort();
      }
    };
  }, []);

  function stop() {
    const active = recognition.current;
    recognition.current = null;
    if (active) {
      active.onend = null;
      active.onerror = null;
      active.onresult = null;
      active.stop();
    }
    setPhase("idle");
    setMessage("Review and correct your transcript before submitting.");
  }

  function start() {
    const browser = window as RecognitionWindow;
    const Constructor =
      browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Constructor) {
      setSupported(false);
      return;
    }
    setPermissionDenied(false);
    const active = new Constructor();
    active.lang = navigator.language || "en-US";
    active.continuous = false;
    active.interimResults = true;
    active.onresult = (event) => {
      const words = Array.from(
        event.results,
        (result) => result[0]?.transcript || "",
      )
        .join(" ")
        .trim();
      setTranscript(words);
      if (Array.from(event.results).some((result) => result.isFinal)) {
        setMessage(
          "Speech recognized. Stop listening to review your transcript.",
        );
      }
    };
    active.onerror = (event) => {
      if (recognition.current !== active) return;
      recognition.current = null;
      setPhase("idle");
      const denied =
        event.error === "not-allowed" || event.error === "service-not-allowed";
      setPermissionDenied(denied);
      if (denied)
        window.requestAnimationFrame(() => commandInput.current?.focus());
      setMessage(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone access was denied. Type your command below, or allow microphone access in your browser settings and try again."
          : event.error === "no-speech"
            ? "No speech was detected. Please try again."
            : "Speech recognition stopped. Please try again.",
      );
    };
    active.onend = () => {
      if (recognition.current === active) {
        recognition.current = null;
        setPhase("idle");
      }
    };
    setSubmitted("");
    setResponse("");
    setChoices([]);
    setPendingDelete(null);
    setTranscript("");
    setMessage("Listening. Say a short test phrase.");
    try {
      active.start();
      recognition.current = active;
      setPhase("listening");
    } catch {
      setMessage("Couldn’t start speech recognition. Please try again.");
      setPhase("idle");
    }
  }

  async function runCommand(input: string, selectedId?: string) {
    if (!input || submittingRef.current || phase === "listening") return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitted(input);
    setChoices([]);
    setPendingDelete(null);
    setPendingCalendar(null);
    const intent = recognizeCommand(input);
    try {
      if (intent.kind === "calendar" && onCreateCalendarEvent) {
        setPendingCalendar(intent);
        setResponse(
          `Please confirm “${intent.title}” on ${intent.date} at ${intent.time}.`,
        );
      } else if (intent.kind === "calendar") {
        setResponse("Sign in to schedule a private calendar event.");
      } else if (intent.kind === "create" && onCreateTask) {
        setResponse(await onCreateTask(intent.title));
      } else if (intent.kind === "create") {
        setResponse("Sign in to create a private task.");
      } else if (intent.kind === "complete" && onCompleteTask) {
        const result = await onCompleteTask(intent.title, selectedId);
        setResponse(result.message);
        setChoices(result.choices ?? []);
      } else if (intent.kind === "complete") {
        setResponse("Sign in to complete a private task.");
      } else if (intent.kind === "delete" && onDeleteTask) {
        const result = await onDeleteTask(intent.title, selectedId);
        setResponse(result.message);
        setChoices(result.choices ?? []);
        if (result.confirmId)
          setPendingDelete({ title: intent.title, id: result.confirmId });
      } else if (intent.kind === "delete") {
        setResponse("Sign in to delete a private task.");
      } else if (intent.kind === "navigate" && onNavigate) {
        onNavigate(intent.view);
      } else {
        setResponse(commandResponse(input));
      }
    } catch {
      setResponse(
        "Couldn’t update the task. Check your tasks before trying again.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="magi-listener">
      <Button
        type="button"
        variant={phase === "listening" ? "outline" : "default"}
        onClick={phase === "listening" ? stop : start}
        disabled={!supported}
        aria-pressed={phase === "listening"}
      >
        {phase === "listening" ? <MicOff size={18} /> : <Mic size={18} />}
        {phase === "listening" ? "Stop listening" : "Start listening"}
      </Button>
      <p role="status" aria-live="polite">
        {!supported
          ? "Speech recognition is unavailable in this browser. You can type a command below."
          : message ||
            "Your microphone stays off until you start it. Browser speech recognition may process audio using your browser’s speech service."}
        {permissionDenied && (
          <span>
            {" "}
            Your typed commands still work without microphone access.
          </span>
        )}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void runCommand(transcript.trim());
        }}
      >
        <label htmlFor="speech-transcript">
          Type a command or edit recognized speech
        </label>
        <textarea
          id="speech-transcript"
          ref={commandInput}
          rows={3}
          value={transcript}
          readOnly={phase === "listening"}
          placeholder="Type your command here, or use Start listening"
          maxLength={2000}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          onChange={(event) => {
            setTranscript(event.target.value);
            setSubmitted("");
            setResponse("");
            setChoices([]);
            setPendingDelete(null);
            setPendingCalendar(null);
          }}
        />
        <p>
          Type without a microphone. Submit with the button or Ctrl+Enter
          (⌘+Enter on Mac). Stop listening before editing speech.
        </p>
        <Button
          type="submit"
          disabled={phase === "listening" || submitting || !transcript.trim()}
        >
          Submit command
        </Button>
      </form>
      {submitted && response && (
        <>
          <p aria-label="Submitted transcript">{submitted}</p>
          <SpokenResponse key={`${submitted}:${response}`} text={response} />
          {pendingDelete && (
            <div role="group" aria-label="Confirm task deletion">
              <p>Delete “{pendingDelete.title}”? This cannot be undone.</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPendingDelete(null);
                  setResponse("Deletion cancelled. Your task is unchanged.");
                }}
              >
                Cancel deletion
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  if (!onConfirmDeleteTask || !pendingDelete?.id) return;
                  setSubmitting(true);
                  try {
                    setResponse(await onConfirmDeleteTask(pendingDelete.id));
                  } catch {
                    setResponse(
                      "Couldn’t delete the task. Check your tasks before trying again.",
                    );
                  } finally {
                    setPendingDelete(null);
                    setSubmitting(false);
                  }
                }}
              >
                Confirm delete
              </Button>
            </div>
          )}
          {pendingCalendar && (
            <div role="group" aria-label="Confirm calendar event">
              <p>
                Schedule “{pendingCalendar.title}” on {pendingCalendar.date} at{" "}
                {pendingCalendar.time}?
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPendingCalendar(null);
                  setResponse("Event cancelled. Nothing was saved.");
                }}
              >
                Cancel event
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  if (!onCreateCalendarEvent) return;
                  setSubmitting(true);
                  try {
                    setResponse(
                      await onCreateCalendarEvent(
                        pendingCalendar.title,
                        pendingCalendar.date,
                        pendingCalendar.time,
                      ),
                    );
                  } catch {
                    setResponse("Couldn’t save the event. Please try again.");
                  } finally {
                    setPendingCalendar(null);
                    setSubmitting(false);
                  }
                }}
              >
                Confirm event
              </Button>
            </div>
          )}
          {choices.length > 0 && (
            <div role="group" aria-label="Matching tasks">
              {choices.map((choice) => (
                <Button
                  key={choice.id}
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => void runCommand(submitted, choice.id)}
                >
                  {choice.label}
                </Button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

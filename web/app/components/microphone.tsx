"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "./ui";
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

export function MicrophoneControl() {
  const [phase, setPhase] = useState<"idle" | "listening">("idle");
  const [message, setMessage] = useState("");
  const [transcript, setTranscript] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [supported, setSupported] = useState(true);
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
      recognition.current = null;
      setPhase("idle");
      setMessage(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission was denied. Allow access in your browser and try again."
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
          ? "Speech recognition is unavailable in this browser. Chrome or Edge supports it."
          : message ||
            "Your microphone stays off until you start it. Browser speech recognition may process audio using your browser’s speech service."}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (phase === "listening" || !transcript.trim()) return;
          setSubmitted(transcript.trim());
          setMessage(
            "Transcript submitted for preview. Command execution is coming next.",
          );
        }}
      >
        <label htmlFor="speech-transcript">Recognized speech</label>
        <textarea
          id="speech-transcript"
          rows={3}
          value={transcript}
          readOnly={phase === "listening"}
          placeholder="Your spoken words will appear here"
          onChange={(event) => {
            setTranscript(event.target.value);
            setSubmitted("");
          }}
        />
        <p>Stop listening, then correct any words before submitting.</p>
        <Button
          type="submit"
          disabled={phase === "listening" || !transcript.trim()}
        >
          Submit transcript
        </Button>
      </form>
      {submitted && (
        <>
          <p aria-label="Submitted transcript">{submitted}</p>
          <SpokenResponse
            key={submitted}
            text={`I received your transcript: ${submitted}. Command execution is coming next.`}
          />
        </>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./ui";

export function SpokenResponse({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");
  const [supported, setSupported] = useState(true);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);

  function cancel() {
    const active = utterance.current;
    utterance.current = null;
    if (active) {
      active.onend = null;
      active.onerror = null;
      window.speechSynthesis?.cancel();
    }
  }

  useEffect(() => {
    const check = window.setTimeout(
      () =>
        setSupported(
          Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance),
        ),
      0,
    );
    return () => {
      window.clearTimeout(check);
      cancel();
    };
  }, [text]);

  function stop() {
    cancel();
    setSpeaking(false);
  }

  function read() {
    if (muted) return;
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setError(
        "Read aloud is unavailable in this browser. You can read the response below.",
      );
      return;
    }
    stop();
    setError("");
    const active = new SpeechSynthesisUtterance(text);
    active.lang = navigator.language || "en-US";
    active.onend = () => {
      utterance.current = null;
      setSpeaking(false);
    };
    active.onerror = () => {
      utterance.current = null;
      setSpeaking(false);
      setError("Couldn’t read the response aloud. Please try again.");
    };
    utterance.current = active;
    setSpeaking(true);
    try {
      window.speechSynthesis.speak(active);
    } catch {
      stop();
      setError("Couldn’t start read aloud. Please try again.");
    }
  }

  return (
    <section aria-label="MAGI response">
      <p>{text}</p>
      <Button
        type="button"
        onClick={read}
        disabled={!supported || muted || speaking}
      >
        Read response aloud
      </Button>
      <Button type="button" onClick={stop} disabled={!supported || !speaking}>
        Stop speaking
      </Button>
      <Button
        type="button"
        aria-pressed={muted}
        disabled={!supported}
        onClick={() => {
          stop();
          setMuted(!muted);
        }}
      >
        {muted ? "Unmute voice" : "Mute voice"}
      </Button>
      <p aria-live="polite">
        {!supported
          ? "Read aloud is unavailable in this browser. You can read the response above."
          : error ||
            (muted
              ? "Voice muted"
              : speaking
                ? "Reading response…"
                : "Voice ready")}
      </p>
    </section>
  );
}

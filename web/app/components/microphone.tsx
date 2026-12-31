"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "./ui";

type Phase = "idle" | "requesting" | "listening";

export function MicrophoneControl() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
    };
  }, []);

  function stop() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setPhase("idle");
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone access is unavailable in this browser.");
      return;
    }
    setError("");
    setPhase("requesting");
    try {
      const capture = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (!mounted.current) {
        capture.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = capture;
      capture.getAudioTracks().forEach((track) => {
        track.addEventListener(
          "ended",
          () => {
            if (stream.current === capture && mounted.current) {
              stream.current = null;
              setPhase("idle");
            }
          },
          { once: true },
        );
      });
      setPhase("listening");
    } catch (cause) {
      if (!mounted.current) return;
      setPhase("idle");
      setError(
        cause instanceof DOMException && cause.name === "NotAllowedError"
          ? "Microphone access was denied. You can still use the example actions below."
          : "Couldn’t start the microphone. Check that a microphone is connected and try again.",
      );
    }
  }

  return (
    <div className="magi-listener">
      <Button
        type="button"
        variant={phase === "listening" ? "outline" : "default"}
        onClick={phase === "listening" ? stop : start}
        disabled={phase === "requesting"}
        aria-pressed={phase === "listening"}
      >
        {phase === "listening" ? <MicOff size={18} /> : <Mic size={18} />}
        {phase === "listening"
          ? "Stop listening"
          : phase === "requesting"
            ? "Waiting for microphone…"
            : "Start listening"}
      </Button>
      <p role="status" aria-live="polite">
        {error ||
          (phase === "listening"
            ? "Microphone on. Speech recognition is coming next."
            : "Your microphone stays off until you start it. No audio is saved or sent to Mentat.")}
      </p>
    </div>
  );
}

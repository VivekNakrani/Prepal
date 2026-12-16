import { useEffect, useRef, useState } from "react";
import { Mic, Volume2, RotateCcw } from "lucide-react";

type Recognition = {
  continuous: boolean;
  lang: string;
  start: () => void;
  abort: () => void;
  onend: () => void;
  onerror: (e: { error: string }) => void;
  onresult: (e: {
    resultIndex: number;
    results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
  }) => void;
};
type MicWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function say(text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(
    text.replace(/°C/g, " degrees Celsius").replace(/≤/g, " at most "),
  );
  line.lang = "en-GB";
  speechSynthesis.speak(line);
}
type Props = {
  active: boolean;
  paused: boolean;
  text: string;
  due: boolean;
  onDone: () => void;
  pause: (paused: boolean) => void;
  blocked: boolean;
};
export function Coach({
  active,
  paused,
  text,
  due,
  onDone,
  pause,
  blocked,
}: Props) {
  const [voice, speak] = useState(false),
    [mic, listen] = useState(false);
  const [note, setNote] = useState("");
  const [explain, show] = useState(false);
  const commands = useRef<(what: string) => void>(() => {});
  const api =
    (window as MicWindow).SpeechRecognition ??
    (window as MicWindow).webkitSpeechRecognition;
  useEffect(() => {
    commands.current = (what) => {
      if (blocked) return;
      if (what === "repeat") say(text);
      if (!active) return;
      if (what === "done" && !paused) onDone();
      if (what === "pause" && !paused) pause(true);
      if (what === "resume" && paused) pause(false);
    };
    const key = (e: KeyboardEvent) => {
      if (
        !active ||
        blocked ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      const target = e.target as HTMLElement;
      if (target.closest("input,textarea,select,dialog,[contenteditable=true]"))
        return;
      if (e.code === "Space" && !target.closest("button,a,summary")) {
        e.preventDefault();
        commands.current(paused ? "resume" : "done");
      }
      if (e.code === "KeyR") commands.current("repeat");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, paused, blocked, text, pause, onDone]);
  useEffect(() => {
    if (voice && !blocked)
      say(
        due
          ? "Check the oven now."
          : paused
            ? "Paused. Your timers are still running."
            : text,
      );
    return () => {
      if (voice && "speechSynthesis" in window) speechSynthesis.cancel();
    };
  }, [voice, text, paused, due, blocked]);
  useEffect(() => {
    if (!active || !mic || !api || blocked) return;
    let off = false;
    const recognition = new api();
    recognition.continuous = true;
    recognition.lang = "en-US";
    recognition.onresult = (e) => {
      if (off) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (!result.isFinal) continue;
        const match = result[0].transcript
          .trim()
          .match(/^chef[, ]+ *(done|pause|resume|repeat)[.!?]?$/i);
        if (match) {
          commands.current(match[1].toLowerCase());
          break;
        }
      }
    };
    function stop(message: string) {
      off = true;
      setNote(message);
      listen(false);
    }
    recognition.onerror = (e) => {
      if (!off)
        stop("Voice stopped (" + e.error + "). Use the step buttons or retry.");
    };
    recognition.onend = () => {
      if (!off) stop("Listening ended. Tap Voice to restart.");
    };
    try {
      recognition.start();
    } catch {
      stop("Couldn’t start the microphone. Try the keyboard controls.");
    }
    return () => {
      off = true;
      recognition.abort();
    };
  }, [api, mic, active, blocked]);
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let ended = false,
      lock: WakeLockSentinel | undefined;
    async function hold() {
      if (document.visibilityState !== "visible" || (lock && !lock.released))
        return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (ended) await lock.release();
      } catch {
        /* User agent controls screen wake permission. */
      }
    }
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", hold);
      lock?.release();
    };
  }, [active]);
  return (
    <div className="coach">
      <div className="coachBtns">
        {"speechSynthesis" in window && (
          <>
            <button
              className="sub"
              aria-pressed={voice}
              onClick={() => speak(!voice)}
            >
              <Volume2 />
              Read aloud
            </button>
            {active && (
              <button
                className="icon"
                title="Repeat (R)"
                aria-label="Repeat"
                onClick={() => say(text)}
              >
                <RotateCcw />
              </button>
            )}
          </>
        )}
        {active && (
          <button
            className="sub"
            aria-pressed={mic}
            onClick={() => {
              setNote("");
              if (mic) listen(false);
              else show(!explain);
            }}
          >
            <Mic />
            {mic ? "Listening" : "Voice"}
          </button>
        )}
        {active && <small className="keyboard">Space · next R · repeat</small>}
      </div>
      {active &&
        explain &&
        (api ? (
          <div className="scanButtons">
            <small>
              Your browser may send audio to its speech service. Only listen
              while Prep is open.
            </small>
            <button
              className="sub"
              onClick={() => {
                listen(true);
                show(false);
              }}
            >
              Enable mic
            </button>
          </div>
        ) : (
          <small>
            Voice recognition is unavailable in this browser. Try Chrome, or use
            Space to advance.
          </small>
        ))}
      {active && mic && (
        <small>
          Say “Chef done”, “Chef repeat”, “Chef pause” or “Chef resume”.
        </small>
      )}
      {note && <small>{note}</small>}
    </div>
  );
}

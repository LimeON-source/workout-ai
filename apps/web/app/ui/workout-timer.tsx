"use client";

import { useEffect, useRef, useState } from "react";
import { IconClock, IconPlayerPlay } from "@tabler/icons-react";
import { ICON_PROPS } from "@/app/ui/icons";
import { TYPE_LABELS } from "@/lib/labels";
import type { Exercise, WorkoutResponse } from "@/lib/types";

type Status = "idle" | "running" | "paused" | "done";

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function prescription(exercise: Exercise) {
  return exercise.reps !== undefined
    ? `${exercise.reps} reps`
    : `${exercise.durationSeconds} s`;
}

function beep(ctx: AudioContext, frequency: number, ms: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = frequency;
  gain.gain.value = 0.2;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + ms / 1000);
}

export default function WorkoutTimer({ workout }: { workout: WorkoutResponse }) {
  const { type, durationMinutes, exercises } = workout;
  const totalMs = durationMinutes * 60_000;

  const [status, setStatus] = useState<Status>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [rounds, setRounds] = useState(0);

  // Date.now() at which elapsed time would have been zero; shifted on resume
  // so pauses don't count. Deriving from the clock avoids interval drift.
  const startedAtRef = useRef(0);
  const lastMinuteRef = useRef(-1);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (status !== "running") return;
    const id = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      const audio = audioRef.current;
      if (elapsed >= totalMs) {
        setElapsedMs(totalMs);
        setStatus("done");
        if (audio) beep(audio, 440, 800);
        return;
      }
      const minute = Math.floor(elapsed / 60_000);
      if (minute !== lastMinuteRef.current) {
        lastMinuteRef.current = minute;
        if (type === "EMOM" && audio) beep(audio, 880, 200);
      }
      setElapsedMs(elapsed);
    }, 200);
    return () => clearInterval(id);
  }, [status, totalMs, type]);

  function start() {
    // Audio must be unlocked from a user gesture.
    audioRef.current ??= new AudioContext();
    void audioRef.current.resume();
    startedAtRef.current = Date.now() - elapsedMs;
    setStatus("running");
  }

  function pause() {
    setElapsedMs(Date.now() - startedAtRef.current);
    setStatus("paused");
  }

  function reset() {
    setStatus("idle");
    setElapsedMs(0);
    setRounds(0);
    lastMinuteRef.current = -1;
  }

  const remainingSeconds = Math.ceil((totalMs - elapsedMs) / 1000);

  // EMOM: each minute is one exercise, cycling through the list.
  const minute = Math.min(Math.floor(elapsedMs / 60_000), durationMinutes - 1);
  const current = exercises[minute % exercises.length];
  const next =
    minute + 1 < durationMinutes ? exercises[(minute + 1) % exercises.length] : null;
  const round = Math.floor(minute / exercises.length) + 1;
  const totalRounds = Math.ceil(durationMinutes / exercises.length);
  const secondsLeftInMinute = Math.ceil((60_000 - (elapsedMs % 60_000)) / 1000);

  return (
    <section className="flex flex-col gap-6 rounded-[20px] bg-ink p-5 text-card">
      <div className="flex items-center justify-between gap-4 text-label text-mist">
        <span className="font-semibold">{TYPE_LABELS[type]}</span>
        <span className="inline-flex shrink-0 items-center gap-1.5">
          <IconClock {...ICON_PROPS} />
          {durationMinutes} min
        </span>
      </div>

      {status === "done" ? (
        <p className="text-center font-display text-5xl font-bold text-volt">Done!</p>
      ) : type === "EMOM" ? (
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-label text-mist">
            Minute {minute + 1} of {durationMinutes} · Round {round} of {totalRounds}
          </p>
          <p className="font-display text-7xl font-bold text-volt tabular-nums">
            {formatTime(secondsLeftInMinute)}
          </p>
          <p className="font-display text-2xl font-bold">{current.name}</p>
          <p className="text-lg">{prescription(current)}</p>
          {current.notes && (
            <p className="text-label text-mist">{current.notes}</p>
          )}
          {next && (
            <p className="mt-2 text-label text-mist">
              Next: {next.name} · {prescription(next)}
            </p>
          )}
          <p className="text-label text-mist">
            Total left {formatTime(remainingSeconds)}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="font-display text-7xl font-bold text-volt tabular-nums">
            {formatTime(remainingSeconds)}
          </p>
          <ol className="w-full space-y-1 text-left">
            {exercises.map((exercise) => (
              <li key={exercise.name} className="flex justify-between gap-4">
                <span>{exercise.name}</span>
                <span className="text-mist">
                  {prescription(exercise)}
                </span>
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setRounds((r) => Math.max(0, r - 1))}
              className="size-12 cursor-pointer rounded-2xl border border-mist text-xl focus-visible:outline-volt"
              aria-label="Remove a round"
            >
              −
            </button>
            <span className="text-lg">
              Rounds: <span className="font-display font-bold tabular-nums">{rounds}</span>
            </span>
            <button
              type="button"
              onClick={() => setRounds((r) => r + 1)}
              className="size-12 cursor-pointer rounded-2xl border border-mist text-xl focus-visible:outline-volt"
              aria-label="Add a round"
            >
              +
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        {status === "running" ? (
          <button
            type="button"
            onClick={pause}
            className="button flex-1 bg-volt text-ink focus-visible:outline-volt"
          >
            Pause
          </button>
        ) : (
          status !== "done" && (
            <button
              type="button"
              onClick={start}
              className="button flex-1 bg-volt text-ink focus-visible:outline-volt"
            >
              <IconPlayerPlay {...ICON_PROPS} />
              {status === "paused" ? "Resume" : "Start"}
            </button>
          )
        )}
        <button
          type="button"
          onClick={reset}
          className="button flex-1 border border-mist focus-visible:outline-volt"
        >
          Reset
        </button>
      </div>
    </section>
  );
}

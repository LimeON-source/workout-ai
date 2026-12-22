"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import WorkoutLoading from "@/app/ui/workout-loading";
import WorkoutView from "@/app/ui/workout-view";
import { WorkoutError, generateWorkout, parseWorkoutRequest } from "@/lib/api";
import { summarizeChoices } from "@/lib/labels";
import type { WorkoutResponse } from "@/lib/types";

type Result = { key: string } & ({ workout: WorkoutResponse } | { error: string });

export default function GeneratedWorkout() {
  const query = useSearchParams().toString();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  const request = parseWorkoutRequest(new URLSearchParams(query));
  // A result belongs to one query and one attempt; anything else means we're still loading.
  const key = `${query}#${attempt}`;

  useEffect(() => {
    const request = parseWorkoutRequest(new URLSearchParams(query));
    if (!request) return;

    const thisKey = `${query}#${attempt}`;
    const controller = new AbortController();
    generateWorkout(request, controller.signal).then(
      (workout) => setResult({ key: thisKey, workout }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setResult({
          key: thisKey,
          error:
            error instanceof WorkoutError
              ? error.message
              : "Something went wrong. Please try again.",
        });
      },
    );
    // Runs when the user leaves or the query changes. Next keeps this page's state while it
    // is hidden, so drop the result too: generating the same choices again starts fresh.
    return () => {
      controller.abort();
      setResult(null);
    };
  }, [query, attempt]);

  if (!request) {
    return (
      <ErrorMessage message="Your workout choices are missing or invalid. Go back and pick them again." />
    );
  }

  if (result?.key !== key) {
    return (
      <WorkoutLoading summary={summarizeChoices(request)} />
    );
  }

  if ("error" in result) {
    return <ErrorMessage message={result.error} onRetry={() => setAttempt((a) => a + 1)} />;
  }

  return <WorkoutView workout={result.workout} />;
}

function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/40"
    >
      <div>
        <h1 className="text-lg font-semibold">We couldn&apos;t build your workout</h1>
        <p className="mt-1 text-zinc-700 dark:text-zinc-300">{message}</p>
      </div>
      <div className="flex gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="h-12 flex-1 rounded-full bg-foreground font-medium text-background"
          >
            Try again
          </button>
        )}
        <Link
          href="/"
          className="inline-flex h-12 flex-1 items-center justify-center rounded-full border border-zinc-300 font-medium dark:border-zinc-700"
        >
          Change choices
        </Link>
      </div>
    </div>
  );
}

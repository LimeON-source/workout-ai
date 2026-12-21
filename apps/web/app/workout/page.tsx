import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import GeneratedWorkout from "@/app/ui/generated-workout";
import WorkoutLoading from "@/app/ui/workout-loading";

export const metadata: Metadata = {
  title: "Workout",
};

export default function WorkoutPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-8">
      <Link
        href="/"
        className="-ml-2 -mb-6 inline-flex min-h-11 items-center self-start px-2 text-sm font-medium text-zinc-600 dark:text-zinc-400"
      >
        ← New workout
      </Link>

      {/* GeneratedWorkout reads the query string, so it renders in the browser
          inside this boundary while the rest of the page is prerendered. */}
      <Suspense fallback={<WorkoutLoading />}>
        <GeneratedWorkout />
      </Suspense>
    </main>
  );
}

"use client";

import { useSyncExternalStore, type FormEvent } from "react";
import Form from "next/form";
import Link from "next/link";
import EquipmentChips from "@/app/ui/equipment-chips";
import SegmentedControl from "@/app/ui/segmented-control";
import { parseWorkoutRequest, toQueryString } from "@/lib/api";
import { COACH_LABEL, GOAL_LABELS, TYPE_HELP, TYPE_LABELS, summarizeChoices } from "@/lib/labels";
import { parseLastChoices, readLastChoices, saveLastChoices } from "@/lib/last-choices";
import { WORKOUT_GOALS, WORKOUT_MINUTES, WORKOUT_TYPES } from "@/lib/types";

// Nothing to listen to: React re-reads the saved choices whenever this page is shown again.
const subscribe = () => () => {};

function handleSubmit(event: FormEvent<HTMLFormElement>) {
  const choices = parseWorkoutRequest(new FormData(event.currentTarget));
  if (choices) saveLastChoices(choices);
}

export default function WorkoutForm() {
  // The prerendered page has no saved choices; they appear once the browser takes over.
  const raw = useSyncExternalStore(subscribe, readLastChoices, () => null);
  const saved = parseLastChoices(raw);

  return (
    <>
      {saved && (
        <Link
          href={`/workout?${toQueryString(saved)}`}
          className="mb-8 flex min-h-16 flex-col items-center justify-center rounded-2xl bg-foreground px-4 py-3 text-center text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          <span className="text-lg font-semibold">Generate my usual</span>
          <span className="text-sm opacity-80">{summarizeChoices(saved)}</span>
        </Link>
      )}

      {/* Bottom padding on phones keeps the last field clear of the fixed button. */}
      <Form action="/workout" onSubmit={handleSubmit} className="pb-28 md:pb-0">
        {/* The fields only read their defaults on mount, so the key remounts them
            when the saved choices change. */}
        <div key={raw} className="flex flex-col gap-8">
          <SegmentedControl
            name="minutes"
            legend="Minutes"
            options={WORKOUT_MINUTES.map((m) => ({ value: m, label: `${m}` }))}
            defaultValue={saved?.minutes ?? 30}
            className="grid-cols-4"
          />
          {/* An empty value means the coach decides; it is left out of the API request. */}
          <SegmentedControl
            name="goal"
            legend="Goal"
            options={[
              { value: "", label: COACH_LABEL },
              ...WORKOUT_GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] })),
            ]}
            defaultValue={saved?.goal ?? ""}
            className="grid-cols-2 sm:grid-cols-3"
          />
          <EquipmentChips name="equipment" defaultSelected={saved?.equipment} />
          <SegmentedControl
            name="type"
            legend="Format"
            options={[
              { value: "", label: COACH_LABEL, help: "The best format for your session" },
              ...WORKOUT_TYPES.map((t) => ({
                value: t,
                label: TYPE_LABELS[t],
                help: TYPE_HELP[t],
              })),
            ]}
            defaultValue={saved?.type ?? ""}
          />

          <div className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:static md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none dark:border-zinc-800">
            <button
              type="submit"
              className="mx-auto block h-12 w-full max-w-xl rounded-full bg-foreground font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              Generate
            </button>
          </div>
        </div>
      </Form>
    </>
  );
}

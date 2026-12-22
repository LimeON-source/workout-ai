"use client";

import { useSyncExternalStore, type FormEvent } from "react";
import Form from "next/form";
import Link from "next/link";
import { IconClock, IconPlayerPlay } from "@tabler/icons-react";
import EquipmentChips from "@/app/ui/equipment-chips";
import { COACH_ICON, GOAL_ICONS, ICON_PROPS } from "@/app/ui/icons";
import OptionGroup from "@/app/ui/option-group";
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
        <>
          <div className="mb-8 flex flex-col gap-4 rounded-[20px] bg-volt p-5">
            <p className="font-semibold">{summarizeChoices(saved)}</p>
            <Link href={`/workout?${toQueryString(saved)}`} className="button bg-ink text-card">
              <IconPlayerPlay {...ICON_PROPS} />
              Generate my usual
            </Link>
          </div>
          <h2 className="mb-4 text-xl">Or build a new one</h2>
        </>
      )}

      {/* Bottom padding on phones keeps the last field clear of the fixed button. */}
      <Form action="/workout" onSubmit={handleSubmit} className="pb-28 md:pb-0">
        {/* The fields only read their defaults on mount, so the key remounts them
            when the saved choices change. */}
        <div key={raw} className="flex flex-col gap-8">
          <OptionGroup
            name="minutes"
            legend="Minutes"
            legendIcon={IconClock}
            variant="segments"
            options={WORKOUT_MINUTES.map((m) => ({ value: m, label: `${m}` }))}
            defaultValue={saved?.minutes ?? 30}
          />
          {/* An empty value means the coach decides; it is left out of the API request. */}
          <OptionGroup
            name="goal"
            legend="Goal"
            variant="tiles"
            options={[
              { value: "", label: COACH_LABEL, icon: COACH_ICON },
              ...WORKOUT_GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g], icon: GOAL_ICONS[g] })),
            ]}
            defaultValue={saved?.goal ?? ""}
          />
          <EquipmentChips name="equipment" defaultSelected={saved?.equipment} />
          <OptionGroup
            name="type"
            legend="Format"
            variant="rows"
            options={[
              {
                value: "",
                label: COACH_LABEL,
                help: "The best format for your session",
                icon: COACH_ICON,
              },
              ...WORKOUT_TYPES.map((t) => ({
                value: t,
                label: TYPE_LABELS[t],
                help: TYPE_HELP[t],
              })),
            ]}
            defaultValue={saved?.type ?? ""}
          />

          <div className="fixed inset-x-0 bottom-0 border-t border-mist bg-ground px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:border-0 md:p-0">
            <button
              type="submit"
              className="button mx-auto flex w-full max-w-xl bg-ink text-card"
            >
              <IconPlayerPlay {...ICON_PROPS} />
              Generate
            </button>
          </div>
        </div>
      </Form>
    </>
  );
}

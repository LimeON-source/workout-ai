"use client";

import { useState } from "react";
import { EQUIPMENT_LABELS } from "@/lib/labels";
import { EQUIPMENT, type Equipment } from "@/lib/types";

// "None" is exclusive: picking it clears the rest, picking anything else clears it.
function toggle(selected: Equipment[], item: Equipment): Equipment[] {
  if (item === "none") return ["none"];
  const next = selected.includes(item)
    ? selected.filter((e) => e !== item)
    : [...selected.filter((e) => e !== "none"), item];
  return next.length > 0 ? next : ["none"];
}

export default function EquipmentChips({
  name,
  defaultSelected = ["none"],
}: {
  name: string;
  defaultSelected?: Equipment[];
}) {
  const [selected, setSelected] = useState<Equipment[]>(defaultSelected);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-label font-semibold">Equipment</legend>
      <div className="flex flex-wrap gap-2">
        {EQUIPMENT.map((item) => (
          <label
            key={item}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-mist bg-mist px-4 text-label font-semibold transition-colors has-checked:border-ink has-checked:bg-volt has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input
              type="checkbox"
              name={name}
              value={item}
              checked={selected.includes(item)}
              onChange={() => setSelected((s) => toggle(s, item))}
              className="sr-only"
            />
            {EQUIPMENT_LABELS[item]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

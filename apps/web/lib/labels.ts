import type { Equipment, WorkoutGoal, WorkoutRequest, WorkoutType } from "./types";

export const COACH_LABEL = "Let the coach decide";

export const GOAL_LABELS: Record<WorkoutGoal, string> = {
  strength: "Strength",
  "fat-loss": "Fat loss",
  endurance: "Endurance",
  mobility: "Mobility",
  core: "Core",
};

export const TYPE_LABELS: Record<WorkoutType, string> = {
  AMRAP: "As many rounds as possible",
  EMOM: "Every minute, on the minute",
};

export const TYPE_HELP: Record<WorkoutType, string> = {
  AMRAP: "Repeat the circuit until time runs out",
  EMOM: "A new exercise each minute, rest in between",
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  none: "None",
  dumbbells: "Dumbbells",
  kettlebell: "Kettlebell",
  bands: "Bands",
  "pull-up-bar": "Pull-up bar",
  "full-gym": "Full gym",
};

/** E.g. "30 min · Strength · Dumbbells". Choices left to the coach are not listed. */
export function summarizeChoices({ minutes, goal, equipment, type }: WorkoutRequest): string {
  return [
    `${minutes} min`,
    goal && GOAL_LABELS[goal],
    equipment.map((e) => (e === "none" ? "No equipment" : EQUIPMENT_LABELS[e])).join(", "),
    type && TYPE_LABELS[type],
  ]
    .filter(Boolean)
    .join(" · ");
}

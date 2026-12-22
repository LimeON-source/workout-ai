import {
  IconActivity,
  IconBarbell,
  IconFlame,
  IconSparkles,
  IconStretching,
  IconTarget,
  type Icon,
} from "@tabler/icons-react";
import type { WorkoutGoal } from "@/lib/types";

// Icons are decorative: always place them next to a word.
export const ICON_PROPS = { size: 20, stroke: 1.8, "aria-hidden": true } as const;

export const COACH_ICON: Icon = IconSparkles;

export const GOAL_ICONS: Record<WorkoutGoal, Icon> = {
  strength: IconBarbell,
  "fat-loss": IconFlame,
  endurance: IconActivity,
  mobility: IconStretching,
  core: IconTarget,
};

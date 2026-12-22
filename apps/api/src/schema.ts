import { z } from "zod";

// Mirrors apps/web/lib/types.ts. Keep the two in sync.

export const WORKOUT_MINUTES = [15, 30, 45, 60] as const;
export const WORKOUT_GOALS = ["strength", "fat-loss", "endurance", "mobility", "core"] as const;
export const EQUIPMENT = [
  "none",
  "dumbbells",
  "kettlebell",
  "bands",
  "pull-up-bar",
  "full-gym",
] as const;
export const WORKOUT_TYPES = ["AMRAP", "EMOM"] as const;

// goal and type (the workout format) are optional: when one is left out, the model chooses it.
export const WorkoutRequestSchema = z.object({
  minutes: z.union(WORKOUT_MINUTES.map((m) => z.literal(m))),
  goal: z.enum(WORKOUT_GOALS).optional(),
  equipment: z.array(z.enum(EQUIPMENT)).min(1),
  type: z.enum(WORKOUT_TYPES).optional(),
});
export type WorkoutRequest = z.infer<typeof WorkoutRequestSchema>;

const ExerciseBase = {
  name: z.string().min(1),
  sets: z.int().positive(),
  restSeconds: z.int().nonnegative(),
  notes: z.string().optional(),
};

// An exercise is prescribed either by reps or by time, never both.
export const ExerciseSchema = z.union([
  z.object({ ...ExerciseBase, reps: z.int().positive() }).strict(),
  z.object({ ...ExerciseBase, durationSeconds: z.int().positive() }).strict(),
]);

export const WorkoutResponseSchema = z.object({
  title: z.string().min(1),
  type: z.enum(WORKOUT_TYPES),
  // Length of the timed main block: the AMRAP time cap, or the EMOM's total minutes.
  durationMinutes: z.number().positive(),
  warmUp: z.array(z.string().min(1)).min(1),
  exercises: z.array(ExerciseSchema).min(1),
  coolDown: z.array(z.string().min(1)).min(1),
});
export type WorkoutResponse = z.infer<typeof WorkoutResponseSchema>;

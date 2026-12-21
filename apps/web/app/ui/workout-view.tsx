import WorkoutTimer from "@/app/ui/workout-timer";
import type { Exercise, WorkoutResponse, WorkoutType } from "@/lib/types";

function setsAndReps(exercise: Exercise) {
  const amount =
    exercise.reps !== undefined ? `${exercise.reps} reps` : `${exercise.durationSeconds} s`;
  return `${exercise.sets} × ${amount}`;
}

function rest(exercise: Exercise, type: WorkoutType) {
  if (exercise.restSeconds > 0) return `Rest ${exercise.restSeconds} s`;
  return type === "EMOM" ? "Rest for the rest of the minute" : "No rest";
}

export default function WorkoutView({ workout }: { workout: WorkoutResponse }) {
  return (
    <>
      <h1 className="text-2xl font-bold">{workout.title}</h1>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Warm-up</h2>
        <ul className="list-disc space-y-1 pl-5">
          {workout.warmUp.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Exercises</h2>
        <ol className="flex flex-col gap-3">
          {workout.exercises.map((exercise) => (
            <li
              key={exercise.name}
              className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <h3 className="font-semibold">{exercise.name}</h3>
              <p className="mt-1 text-lg tabular-nums">{setsAndReps(exercise)}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {rest(exercise, workout.type)}
              </p>
              {exercise.notes && (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{exercise.notes}</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <WorkoutTimer workout={workout} />

      <section>
        <h2 className="mb-2 text-lg font-semibold">Cool-down</h2>
        <ul className="list-disc space-y-1 pl-5">
          {workout.coolDown.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

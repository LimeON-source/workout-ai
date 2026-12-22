import { IconClock } from "@tabler/icons-react";
import { GOAL_ICONS, ICON_PROPS } from "@/app/ui/icons";
import WorkoutTimer from "@/app/ui/workout-timer";
import { GOAL_LABELS } from "@/lib/labels";
import type { Exercise, WorkoutRequest, WorkoutResponse, WorkoutType } from "@/lib/types";

function setsAndReps(exercise: Exercise) {
  const amount =
    exercise.reps !== undefined ? `${exercise.reps} reps` : `${exercise.durationSeconds} s`;
  return `${exercise.sets} × ${amount}`;
}

function rest(exercise: Exercise, type: WorkoutType) {
  if (exercise.restSeconds > 0) return `Rest ${exercise.restSeconds} s`;
  return type === "EMOM" ? "Rest for the rest of the minute" : "No rest";
}

const CARD = "divide-y divide-mist rounded-[20px] border border-mist bg-card px-5";

function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <section>
      <h2 className="mb-3 text-xl">{title}</h2>
      <ul className={CARD}>
        {steps.map((step) => (
          <li key={step} className="py-4">
            {step}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function WorkoutView({
  workout,
  request,
}: {
  workout: WorkoutResponse;
  request: WorkoutRequest;
}) {
  const GoalIcon = request.goal && GOAL_ICONS[request.goal];

  return (
    <>
      <div>
        <h1 className="text-3xl">{workout.title}</h1>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-display font-bold">
          {request.goal && GoalIcon && (
            <span className="inline-flex items-center gap-1.5">
              <GoalIcon {...ICON_PROPS} className="text-moss" />
              {GOAL_LABELS[request.goal]}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <IconClock {...ICON_PROPS} className="text-moss" />
            {request.minutes} min
          </span>
        </p>
      </div>

      <WorkoutTimer workout={workout} />

      <Steps title="Warm-up" steps={workout.warmUp} />

      <section>
        <h2 className="mb-3 text-xl">Exercises</h2>
        <ol className={CARD}>
          {workout.exercises.map((exercise) => (
            <li key={exercise.name} className="py-4">
              <h3>{exercise.name}</h3>
              <p className="mt-1 tabular-nums">{setsAndReps(exercise)}</p>
              <p className="text-label text-slate">{rest(exercise, workout.type)}</p>
              {exercise.notes && (
                <p className="mt-2 text-label text-slate">{exercise.notes}</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <Steps title="Cool-down" steps={workout.coolDown} />
    </>
  );
}

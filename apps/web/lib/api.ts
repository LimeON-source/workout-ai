import {
  EQUIPMENT,
  WORKOUT_GOALS,
  WORKOUT_MINUTES,
  WORKOUT_TYPES,
  type Equipment,
  type WorkoutRequest,
  type WorkoutResponse,
} from "./types";

// Generation usually takes several seconds; give up well after that.
const TIMEOUT_MS = 60_000;

/** An error whose message is safe and readable to show the user. */
export class WorkoutError extends Error {}

function isOneOf<T extends string | number>(list: readonly T[], value: unknown): value is T {
  return list.includes(value as T);
}

/** Reads the form's query string (e.g. ?minutes=30&goal=strength&equipment=bands&type=EMOM). */
export function parseWorkoutRequest(params: URLSearchParams): WorkoutRequest | null {
  const minutes = Number(params.get("minutes"));
  const goal = params.get("goal");
  const type = params.get("type");
  const equipment = params.getAll("equipment");

  if (
    !isOneOf(WORKOUT_MINUTES, minutes) ||
    !isOneOf(WORKOUT_GOALS, goal) ||
    !isOneOf(WORKOUT_TYPES, type) ||
    equipment.length === 0 ||
    !equipment.every((e): e is Equipment => isOneOf(EQUIPMENT, e))
  ) {
    return null;
  }
  return { minutes, goal, type, equipment };
}

function messageForStatus(status: number): string {
  switch (status) {
    case 400:
      return "Some of your choices weren't accepted. Go back and pick them again.";
    case 429:
    case 503:
      return "The workout generator is busy right now. Please try again in a moment.";
    case 502:
      return "The workout that came back wasn't usable. Please try again.";
    default:
      return `Something went wrong on our side (error ${status}). Please try again.`;
  }
}

export async function generateWorkout(
  request: WorkoutRequest,
  signal: AbortSignal,
): Promise<WorkoutResponse> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    throw new WorkoutError("The app isn't connected to the workout service yet (NEXT_PUBLIC_API_URL is not set).");
  }

  let res: Response;
  try {
    res = await fetch(`${apiUrl.replace(/\/+$/, "")}/workout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new WorkoutError("Building your workout took too long. Please try again.");
    }
    if (signal.aborted) throw error; // Cancelled by the caller; not shown to the user.
    throw new WorkoutError(
      "Couldn't reach the workout service. Check your connection and try again.",
    );
  }

  if (!res.ok) throw new WorkoutError(messageForStatus(res.status));

  const data: unknown = await res.json().catch(() => null);
  if (!data || typeof data !== "object" || !Array.isArray((data as WorkoutResponse).exercises)) {
    throw new WorkoutError(messageForStatus(502));
  }
  return data as WorkoutResponse;
}

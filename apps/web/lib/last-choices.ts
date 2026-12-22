import { toWorkoutRequest } from "./api";
import type { WorkoutRequest } from "./types";

const KEY = "workout-ai:last-choices";

// Storage can throw (blocked cookies, private mode, full quota). The app works without it,
// so failures are ignored and behave as if nothing was saved.

/** The saved choices as stored. A string, so it can be compared between renders. */
export function readLastChoices(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Returns null when nothing usable is saved, e.g. values from an older version of the app. */
export function parseLastChoices(raw: string | null): WorkoutRequest | null {
  if (!raw) return null;
  try {
    return toWorkoutRequest(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLastChoices(choices: WorkoutRequest): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(choices));
  } catch {
    // Not saved; the user just won't see "Generate my usual" next time.
  }
}

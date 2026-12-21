import { beforeEach, describe, expect, it, vi } from "vitest";

// Replace the Anthropic client with a stub so tests never touch the network.
// The real error classes are kept, because the route checks errors with instanceof.
const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class FakeAnthropic {
    static APIError = actual.default.APIError;
    static RateLimitError = actual.default.RateLimitError;
    messages = { create };
  }
  return { default: FakeAnthropic };
});

import app from "./index";

const ALLOWED_ORIGIN = "http://localhost:3000";
const env = {
  ANTHROPIC_API_KEY: "test-key",
  ALLOWED_ORIGINS: `${ALLOWED_ORIGIN}, https://workout.example.com`,
} as unknown as CloudflareBindings;

const validRequest = {
  minutes: 30,
  goal: "strength",
  equipment: ["dumbbells"],
  type: "EMOM",
};

const validWorkout = {
  title: "Dumbbell Strength EMOM",
  type: "EMOM",
  durationMinutes: 20,
  warmUp: ["Arm circles, 30 seconds"],
  exercises: [
    { name: "Goblet squat", sets: 10, restSeconds: 0, reps: 8 },
    { name: "Plank", sets: 10, restSeconds: 0, durationSeconds: 30, notes: "Brace your core." },
  ],
  coolDown: ["Child's pose, 60 seconds"],
};

function modelReply(text: string, stop_reason = "end_turn") {
  return { stop_reason, content: [{ type: "text", text }] };
}

function postWorkout(body: unknown, headers: Record<string, string> = {}) {
  return app.request(
    "/workout",
    {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
    env,
  );
}

beforeEach(() => {
  create.mockReset();
});

describe("POST /workout: invalid requests", () => {
  it.each([
    ["body that is not JSON", "not json"],
    ["missing fields", {}],
    ["minutes outside the allowed values", { ...validRequest, minutes: 20 }],
    ["unknown goal", { ...validRequest, goal: "bulk" }],
    ["empty equipment list", { ...validRequest, equipment: [] }],
    ["unknown equipment", { ...validRequest, equipment: ["rowing-machine"] }],
    ["unknown workout type", { ...validRequest, type: "TABATA" }],
  ])("returns 400 for %s", async (_label, body) => {
    const res = await postWorkout(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toHaveProperty("error");
    expect(create).not.toHaveBeenCalled();
  });
});

describe("POST /workout: valid model response", () => {
  it("returns 200 with the workout", async () => {
    create.mockResolvedValue(modelReply(JSON.stringify(validWorkout)));

    const res = await postWorkout(validRequest);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(validWorkout);
    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0][0]).toMatchObject({ model: "claude-haiku-5-5" });
  });

  it("accepts JSON wrapped in a code fence", async () => {
    create.mockResolvedValue(modelReply("```json\n" + JSON.stringify(validWorkout) + "\n```"));

    const res = await postWorkout(validRequest);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(validWorkout);
  });

  it("accepts the core goal", async () => {
    create.mockResolvedValue(modelReply(JSON.stringify(validWorkout)));

    const res = await postWorkout({ ...validRequest, goal: "core" });

    expect(res.status).toBe(200);
  });
});

describe("POST /workout: malformed model response", () => {
  beforeEach(() => {
    // The route logs bad model output; keep test output clean.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it.each([
    ["text that is not JSON", "Here is your workout: squats!"],
    ["JSON missing required fields", JSON.stringify({ title: "Oops" })],
    [
      "an exercise with both reps and durationSeconds",
      JSON.stringify({
        ...validWorkout,
        exercises: [{ name: "Squat", sets: 3, restSeconds: 0, reps: 10, durationSeconds: 30 }],
      }),
    ],
    [
      "an exercise with neither reps nor durationSeconds",
      JSON.stringify({
        ...validWorkout,
        exercises: [{ name: "Squat", sets: 3, restSeconds: 0 }],
      }),
    ],
  ])("returns 502 for %s", async (_label, text) => {
    create.mockResolvedValue(modelReply(text));

    const res = await postWorkout(validRequest);

    expect(res.status).toBe(502);
    expect(await res.json()).toHaveProperty("error");
  });

  it("returns 502 when the model stops before finishing", async () => {
    create.mockResolvedValue(modelReply('{"title": "Cut o', "max_tokens"));

    const res = await postWorkout(validRequest);

    expect(res.status).toBe(502);
  });
});

describe("CORS", () => {
  function preflight(origin: string) {
    return app.request(
      "/workout",
      {
        method: "OPTIONS",
        headers: {
          origin,
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type",
        },
      },
      env,
    );
  }

  function corsHeaders(res: Response): string[] {
    return [...res.headers.keys()].filter((name) => name.startsWith("access-control-"));
  }

  it("answers a preflight from an allowed origin with POST and Content-Type", async () => {
    const res = await preflight(ALLOWED_ORIGIN);

    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(ALLOWED_ORIGIN);
    expect(res.headers.get("access-control-allow-methods")).toBe("POST");
    expect(res.headers.get("access-control-allow-headers")).toBe("Content-Type");
  });

  it("allows a POST from any origin in the list", async () => {
    create.mockResolvedValue(modelReply(JSON.stringify(validWorkout)));

    const res = await postWorkout(validRequest, { origin: "https://workout.example.com" });

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://workout.example.com");
  });

  it("sends no CORS headers to a disallowed origin", async () => {
    create.mockResolvedValue(modelReply(JSON.stringify(validWorkout)));
    const evil = "https://evil.example.com";

    const post = await postWorkout(validRequest, { origin: evil });
    const pre = await preflight(evil);

    expect(corsHeaders(post)).toEqual([]);
    expect(corsHeaders(pre)).toEqual([]);
    expect(post.headers.get("vary")).toContain("Origin");
  });

  it("allows no origins when ALLOWED_ORIGINS is unset", async () => {
    const res = await app.request(
      "/workout",
      {
        method: "OPTIONS",
        headers: { origin: ALLOWED_ORIGIN, "access-control-request-method": "POST" },
      },
      { ANTHROPIC_API_KEY: "test-key" } as unknown as CloudflareBindings,
    );

    expect(corsHeaders(res)).toEqual([]);
  });
});

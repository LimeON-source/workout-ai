import Anthropic from "@anthropic-ai/sdk";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { SYSTEM_PROMPT } from "./prompt";
import { WorkoutRequestSchema, WorkoutResponseSchema, type WorkoutRequest } from "./schema";

type Bindings = CloudflareBindings & {
  // Set with `wrangler secret put ANTHROPIC_API_KEY`, or in .dev.vars for local dev.
  ANTHROPIC_API_KEY: string;
  // Comma-separated origins allowed to call the API from a browser,
  // e.g. "http://localhost:3000,https://workout.example.com".
  ALLOWED_ORIGINS?: string;
  // Optional regular expression for origins that can't be listed one by one, such as
  // preview deployments. Must be anchored with ^ and $ so it matches the whole origin.
  ALLOWED_ORIGIN_PATTERN?: string;
};

// Haiku is the fast, cheap model and is enough for generating a single workout.
const MODEL = "claude-haiku-5-5";

const app = new Hono<{ Bindings: Bindings }>();

// Only origins allowed by ALLOWED_ORIGINS or ALLOWED_ORIGIN_PATTERN get CORS headers. Hono's cors() would still
// send Allow-Methods/Allow-Headers on a preflight from any origin, so it runs only for
// allowed ones. Requests without an Origin header (curl, server-to-server) pass through.
app.use("/workout", async (c, next) => {
  const origin = c.req.header("origin");
  if (origin && isAllowedOrigin(origin, c.env)) {
    return cors({ origin, allowMethods: ["POST"], allowHeaders: ["Content-Type"] })(c, next);
  }
  await next();
  // The response depends on Origin, so caches must not reuse it across origins.
  c.header("Vary", "Origin", { append: true });
});

app.post("/workout", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Request body must be valid JSON" }, 400);
  }

  const request = WorkoutRequestSchema.safeParse(body);
  if (!request.success) {
    return c.json(
      { error: "Invalid workout request", issues: z.flattenError(request.error).fieldErrors },
      400,
    );
  }

  if (!c.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set");
    return c.json({ error: "Server is not configured" }, 500);
  }

  const client = new Anthropic({ apiKey: c.env.ANTHROPIC_API_KEY });

  let message: Anthropic.Message;
  try {
    message = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserPrompt(request.data) }],
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return c.json({ error: "Workout generator is busy, try again shortly" }, 503);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}:`, error.message);
    } else {
      console.error("Anthropic request failed:", error);
    }
    return c.json({ error: "Workout generator is unavailable" }, 502);
  }

  if (message.stop_reason !== "end_turn") {
    console.error("Unexpected stop_reason:", message.stop_reason);
    return c.json(
      { error: `Workout generator did not finish (stop reason: ${message.stop_reason})` },
      502,
    );
  }

  const text = message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  let json: unknown;
  try {
    json = JSON.parse(stripCodeFence(text));
  } catch {
    console.error("Model returned non-JSON output:", text.slice(0, 500));
    return c.json({ error: "Workout generator returned invalid JSON" }, 502);
  }

  // Bad model output returns a 502 so the website gets a clean error instead of a crash.
  const workout = WorkoutResponseSchema.safeParse(json);
  if (!workout.success) {
    console.error(
      "Model output failed validation:",
      z.prettifyError(workout.error),
      "\nRaw output:",
      text.slice(0, 2000),
    );
    return c.json(
      {
        error: "Workout generator returned a workout in an unexpected shape",
        issues: workout.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`),
      },
      502,
    );
  }

  return c.json(workout.data);
});

function buildUserPrompt(req: WorkoutRequest): string {
  // Leave out the line for an optional choice the user didn't make; SYSTEM_PROMPT covers that case.
  return [
    `minutes: ${req.minutes}`,
    req.goal && `goal: ${req.goal}`,
    `equipment: ${req.equipment.join(", ")}`,
    req.type && `type: ${req.type}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function isAllowedOrigin(origin: string, env: Bindings): boolean {
  return (
    parseAllowedOrigins(env.ALLOWED_ORIGINS).includes(origin) ||
    matchesOriginPattern(origin, env.ALLOWED_ORIGIN_PATTERN)
  );
}

// A pattern that is unanchored or invalid allows nothing, so a config mistake can't
// open the API to look-alike origins or crash the request.
function matchesOriginPattern(origin: string, pattern: string | undefined): boolean {
  if (!pattern) return false;
  if (!pattern.startsWith("^") || !pattern.endsWith("$")) {
    console.error("ALLOWED_ORIGIN_PATTERN must start with ^ and end with $");
    return false;
  }
  try {
    return new RegExp(pattern).test(origin);
  } catch (error) {
    console.error("ALLOWED_ORIGIN_PATTERN is not a valid regular expression:", error);
    return false;
  }
}

function parseAllowedOrigins(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

// Tolerate a model that wraps its JSON in a ```json fence despite instructions.
function stripCodeFence(text: string): string {
  const match = text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return match ? match[1] : text.trim();
}

export default app;

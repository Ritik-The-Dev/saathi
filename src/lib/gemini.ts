/**
 * Google Gemini client for Saathi's intent understanding.
 *
 * Server-only: called from the `understandIntent` server function. Talks to the
 * public Generative Language REST API with a free-tier API key, so there is no
 * SDK dependency and no gateway in between.
 *
 * Free-tier models (Google AI Studio key), cheapest and fastest first. Override
 * the first entry with `GEMINI_MODEL`.
 */

import { CONTACTS, GOALS, type Recipient } from "./intent";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.8-flash"];

export type GeminiTurn = { role: "user" | "assistant"; text: string };

type GeminiPart = { text?: string; thought?: boolean };
type GeminiCandidate = { content?: { parts?: GeminiPart[] }; finishReason?: string };
export type GeminiResponse = {
  candidates?: GeminiCandidate[];
  error?: { message?: string; status?: string; code?: number };
};

/** The models to try, in order, with duplicates removed. */
export function geminiModels(preferred = process.env["GEMINI_MODEL"]): string[] {
  const first = preferred?.trim() || DEFAULT_GEMINI_MODEL;
  return [...new Set([first, ...GEMINI_FALLBACK_MODELS])];
}

/** Gemini calls the assistant turn "model", not "assistant". */
export function buildContents(history: GeminiTurn[], payload: unknown) {
  return [
    ...history.map((turn) => ({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text: turn.text }],
    })),
    { role: "user", parts: [{ text: JSON.stringify(payload) }] },
  ];
}

/** Joins the answer text, skipping internal "thinking" parts. */
export function extractText(res: GeminiResponse): string {
  const parts = res.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => part.thought !== true)
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

/**
 * Structured-output schema, in Gemini's OpenAPI subset: uppercase types and
 * `nullable` instead of union types like ["string", "null"].
 */
export const INTENT_SCHEMA = {
  type: "OBJECT",
  properties: {
    goal: { type: "STRING", enum: [...GOALS] },
    recipient: { type: "STRING", nullable: true, enum: Object.keys(CONTACTS) as Recipient[] },
    details: { type: "STRING", nullable: true },
    amount: { type: "NUMBER", nullable: true },
    plan: {
      type: "OBJECT",
      nullable: true,
      properties: {
        appName: { type: "STRING" },
        goalLabel: { type: "STRING" },
        steps: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              instruction: { type: "STRING" },
            },
            required: ["title", "instruction"],
            propertyOrdering: ["title", "instruction"],
          },
        },
      },
      required: ["appName", "goalLabel", "steps"],
      propertyOrdering: ["appName", "goalLabel", "steps"],
    },
    reply: { type: "STRING" },
  },
  required: ["goal", "recipient", "reply", "details", "amount", "plan"],
  propertyOrdering: ["goal", "recipient", "details", "amount", "plan", "reply"],
};

export type AskGeminiOptions = {
  system: string;
  history: GeminiTurn[];
  payload: unknown;
  timeoutMs?: number;
};

type Attempt = { ok: true; text: string } | { ok: false; error: Error; retry: boolean };

async function attempt(model: string, key: string, options: AskGeminiOptions): Promise<Attempt> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: options.system }] },
    contents: buildContents(options.history, options.payload),
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 2048,
      responseMimeType: "application/json",
      responseSchema: INTENT_SCHEMA,
    },
  });

  let res: Response;
  try {
    res = await fetch(`${ENDPOINT}/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body,
      signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
    });
  } catch (error) {
    return { ok: false, error: asError(error), retry: true };
  }

  let json: GeminiResponse = {};
  try {
    json = (await res.json()) as GeminiResponse;
  } catch {
    // Fall through: an unreadable body still carries the HTTP status.
  }

  if (!res.ok) {
    const message = json.error?.message ?? "request failed";
    // A retired model returns 404; any other status (bad key, quota, bad
    // request) would fail the same way on the next model.
    return { ok: false, error: new Error(`Gemini ${res.status} (${model}): ${message}`), retry: res.status === 404 };
  }

  const text = extractText(json);
  if (!text) {
    return { ok: false, error: new Error(`Gemini (${model}) returned no text`), retry: true };
  }
  return { ok: true, text };
}

function asError(error: unknown): Error {
  if (error instanceof Error) return error;
  return new Error(String(error));
}

/**
 * Sends one structured request and returns the raw JSON text. Tries the next
 * free-tier model only when the current one is gone or came back empty.
 */
export async function askGemini(options: AskGeminiOptions): Promise<string> {
  const key = process.env["GEMINI_API_KEY"]?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set");

  let lastError = new Error("Gemini request failed");
  for (const model of geminiModels()) {
    const result = await attempt(model, key, options);
    if (result.ok) return result.text;
    lastError = result.error;
    if (!result.retry) break;
  }
  throw lastError;
}

/** True when a Gemini key is configured, so callers can skip the network. */
export function geminiConfigured(): boolean {
  return Boolean(process.env["GEMINI_API_KEY"]?.trim());
}

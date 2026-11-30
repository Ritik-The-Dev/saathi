import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_FALLBACK_MODELS,
  INTENT_SCHEMA,
  askGemini,
  buildContents,
  extractText,
  geminiModels,
} from "@/lib/gemini";

describe("geminiModels", () => {
  it("starts with the free-tier default", () => {
    expect(geminiModels("")).toEqual([DEFAULT_GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS]);
  });

  it("honours an override and drops duplicates", () => {
    expect(geminiModels("gemini-3.8-flash")).toEqual(["gemini-3.8-flash", "gemini-3.6-flash"]);
  });
});

describe("buildContents", () => {
  it("renames the assistant turn and appends the request payload", () => {
    const contents = buildContents(
      [
        { role: "assistant", text: "namaste" },
        { role: "user", text: "paisa bhejo" },
      ],
      { request: "250 rupees" },
    );

    expect(contents[0]).toEqual({ role: "model", parts: [{ text: "namaste" }] });
    expect(contents[1]).toEqual({ role: "user", parts: [{ text: "paisa bhejo" }] });
    expect(contents[2]).toEqual({ role: "user", parts: [{ text: '{"request":"250 rupees"}' }] });
  });
});

describe("extractText", () => {
  it("ignores internal thinking parts", () => {
    const text = extractText({
      candidates: [{ content: { parts: [{ text: "hmm", thought: true }, { text: '{"reply":"ok"}' }] } }],
    });
    expect(text).toBe('{"reply":"ok"}');
  });

  it("returns an empty string when there is no candidate", () => {
    expect(extractText({})).toBe("");
  });
});

describe("INTENT_SCHEMA", () => {
  it("uses Gemini's nullable form instead of JSON Schema union types", () => {
    const json = JSON.stringify(INTENT_SCHEMA);
    expect(json).not.toContain('"type":["');
    expect(INTENT_SCHEMA.properties.recipient.nullable).toBe(true);
    expect(INTENT_SCHEMA.properties.amount.type).toBe("NUMBER");
  });
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("askGemini", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("posts a structured request with the API key in a header", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        jsonResponse({ candidates: [{ content: { parts: [{ text: '{"goal":"call"}' }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const raw = await askGemini({ system: "be kind", history: [], payload: { request: "call son" } });

    expect(raw).toBe('{"goal":"call"}');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain(`/models/${DEFAULT_GEMINI_MODEL}:generateContent`);
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-key");
    const body = JSON.parse(String(init?.body));
    expect(body.systemInstruction.parts[0].text).toBe("be kind");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.responseSchema).toEqual(INTENT_SCHEMA);
  });

  it("tries the next free model when one has been retired", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi
      .fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes(DEFAULT_GEMINI_MODEL)) {
          return jsonResponse({ error: { message: "model not found" } }, 404);
        }
        return jsonResponse({ candidates: [{ content: { parts: [{ text: '{"goal":"call"}' }] } }] });
      })
      .mockName("fetch");
    vi.stubGlobal("fetch", fetchMock);

    await expect(askGemini({ system: "s", history: [], payload: {} })).resolves.toBe('{"goal":"call"}');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]![0])).toContain(GEMINI_FALLBACK_MODELS[0]);
  });

  it("stops retrying on a non-404 error such as a bad key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "bad-key");
    const fetchMock = vi.fn(async () => jsonResponse({ error: { message: "API key not valid" } }, 400));
    vi.stubGlobal("fetch", fetchMock);

    await expect(askGemini({ system: "s", history: [], payload: {} })).rejects.toThrow(/API key not valid/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses to call out without a key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const fetchMock = vi.fn(async () => jsonResponse({}));
    vi.stubGlobal("fetch", fetchMock);

    await expect(askGemini({ system: "s", history: [], payload: {} })).rejects.toThrow(/GEMINI_API_KEY/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

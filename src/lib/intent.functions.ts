import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { buildIntent, ruleIntent, type Intent, type Lang, type Recipient } from "./intent";

const Input = z.object({
  text: z.string().min(1).max(500),
  lang: z.string(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(500) })).max(10),
  prevAction: z.string().nullable(),
  prevRecipient: z.string().nullable(),
});

const SYSTEM = `You are "Saathi", a gentle voice assistant for elderly Indian users. Understand the user's intention from natural speech in Hindi, English, Hinglish or other Indian languages, regardless of exact wording.
Supported task in this prototype: share live location on WhatsApp (action "share_location"). Requests to send a WhatsApp message to family about where they are also map to share_location. If unrelated, action "unknown".
recipient: one of son, daughter, wife, husband, grandson, brother, or null if not stated (use earlier context if the user already said it). beta/ladka=son, beti=daughter, patni/biwi=wife, pati=husband, pota=grandson, bhai=brother.
reply: one short, warm sentence in the user's selected language (Hindi in Devanagari for hi-IN). If recipient missing, ask who. If clear, confirm you will help send the location to that person on WhatsApp. If unknown, politely say you can currently help share location.`;

export const understandIntent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<Intent & { source: "ai" | "rules" }> => {
    const lang = data.lang as Lang;
    const prev = { action: (data.prevAction ?? undefined) as Intent["action"] | undefined, recipient: (data.prevRecipient ?? null) as Recipient | null };
    try {
      const { generateResponse } = await import("@lovable.dev/ai-gateway");
      const res = await generateResponse({
        model: "openai/gpt-6.1-sol",
        instructions: SYSTEM,
        input: [
          ...data.history.map((h) => ({ role: h.role, content: h.text })),
          { role: "user" as const, content: `[selected language: ${lang}] [earlier action: ${prev.action ?? "none"}, earlier recipient: ${prev.recipient ?? "none"}]\n${data.text}` },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "intent",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["action", "recipient", "reply"],
              properties: {
                action: { type: "string", enum: ["share_location", "unknown"] },
                recipient: { type: ["string", "null"], enum: ["son", "daughter", "wife", "husband", "grandson", "brother", null] },
                reply: { type: "string" },
              },
            },
          },
        },
      } as never);
      let raw = "";
      for (const item of (res as { output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> }).output ?? [])
        if (item.type === "message") for (const c of item.content ?? []) if (c.type === "output_text") raw += c.text ?? "";
      const p = JSON.parse(raw) as { action: Intent["action"]; recipient: Recipient | null; reply: string };
      return { ...buildIntent(p.action, p.recipient ?? prev.recipient, lang, p.reply), source: "ai" };
    } catch (e) {
      console.error("intent AI failed, using rules", e);
      return { ...ruleIntent(data.text, lang, prev), source: "rules" };
    }
  });

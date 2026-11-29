import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ACTIONS, LANGS, buildIntent, ruleIntent, type Intent } from "./intent";

const Input = z.object({
  text: z.string().min(1).max(500),
  lang: z.enum(LANGS.map((l) => l.code)),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(500) })).max(10),
  prevAction: z.enum(ACTIONS).nullable(),
  prevRecipient: z.enum(["son", "daughter", "wife", "husband", "grandson", "brother"]).nullable(),
  prevDetails: z.string().max(500).nullable(),
});

const SYSTEM = `You are Saathi, an all-round, gentle voice-first everyday assistant for India, especially elderly users. Understand Hindi, Hinglish, English and Indian languages. Never restrict help to location.
Choose action: share_location only for sharing whereabouts; send_message for an actual WhatsApp message; call for calling family; directions for travel routes; search for web searches, videos, nearby services, weather or current information; answer for all other useful conversation, learning, translation, technology help, civic services, shopping, bills and everyday advice. Use unknown only when the request is genuinely unintelligible.
recipient: son, daughter, wife, husband, grandson, brother, or null. beta=son, beti=daughter, patni/biwi=wife, pati=husband, pota=grandson, bhai=brother. Never guess a recipient or substitute unsupported contacts: ask for clarification using unknown if needed.
details: exact message body for send_message, destination for directions, query for search; otherwise null. Preserve already provided slots ONLY when answering a clarification about that pending task. New explicit requests replace previous task context. Do not treat a general question as a continuation of location sharing. A bare recipient may continue a pending task.
reply: speak naturally in the selected language (hi-IN Devanagari, mr-IN Marathi, bn-IN Bengali, ta-IN Tamil, te-IN Telugu). For answer give a useful direct answer in 2–4 short sentences, not merely an offer to help. For task actions ask one missing detail or briefly acknowledge preparation.
This is a web prototype, not a device-control agent. WhatsApp sending, location and family calls are simulations with invented family contacts. Search and directions can open an external website after confirmation, but you cannot see live results. Never claim you sent a message, made a call, booked, paid, set an alarm, changed device settings or obtained live data. For unsupported execution tasks provide actionable guidance with answer, rather than pretending completion. No transactions or account access. Never request OTPs, PINs or passwords. For health, give general safe information, not diagnosis or prescriptions; serious symptoms require urgent professional care (India emergency 112). Never fabricate current facts.`;

const Result = z.object({ action: z.enum(ACTIONS), recipient: Input.shape.prevRecipient, details: z.string().max(500).nullable(), reply: z.string().min(1).max(2000) });

export const understandIntent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<Intent & { source: "ai" | "rules" }> => {
    const lang = data.lang;
    const prev = { action: data.prevAction ?? undefined, recipient: data.prevRecipient, details: data.prevDetails };
    try {
      const { generateResponse } = await import("@lovable.dev/ai-gateway");
      const res = await generateResponse({
        model: "openai/gpt-6.1-sol",
        instructions: SYSTEM,
        input: [
          ...data.history.map((h) => ({ role: h.role, content: h.text })),
          { role: "user" as const, content: JSON.stringify({ selectedLanguage: lang, pendingTask: prev, request: data.text }) },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "intent",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["action", "recipient", "reply", "details"],
              properties: {
                action: { type: "string", enum: [...ACTIONS] },
                recipient: { type: ["string", "null"], enum: ["son", "daughter", "wife", "husband", "grandson", "brother", null] },
                reply: { type: "string" },
                details: { type: ["string", "null"] },
              },
            },
          },
        },
      });
      let raw = "";
      for (const item of res.output ?? [])
        if (item.type === "message") for (const c of item.content ?? []) if (c.type === "output_text") raw += c.text ?? "";
      const p = Result.parse(JSON.parse(raw));
      const prepared = buildIntent(p.action, p.recipient, lang, p.reply, p.details);
      // Ready task slots must not be paired with another AI clarification question.
      return { ...(prepared.app && !prepared.needsClarification ? buildIntent(p.action, p.recipient, lang, undefined, p.details) : prepared), source: "ai" };
    } catch (e) {
      console.error("intent AI failed, using rules", e);
      return { ...ruleIntent(data.text, lang, prev), source: "rules" };
    }
  });

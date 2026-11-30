import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ACTIONS, GOALS, LANGS, buildIntent, ruleIntent, type Intent } from "./intent";

const Input = z.object({
  text: z.string().min(1).max(500),
  lang: z.enum(LANGS.map((l) => l.code)),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(500) })).max(10),
  prevAction: z.enum(ACTIONS).nullable(),
  prevGoal: z.enum(GOALS).nullable(),
  prevRecipient: z.enum(["son", "daughter", "wife", "husband", "grandson", "brother"]).nullable(),
  prevDetails: z.string().max(500).nullable(),
});

const Plan = z.object({
  appName: z.string().min(1).max(80),
  goalLabel: z.string().min(1).max(80),
  steps: z
    .array(z.object({ title: z.string().min(1).max(80), instruction: z.string().min(1).max(240) }))
    .min(1)
    .max(8),
});

const SYSTEM = `You are Saathi, a gentle voice-first everyday assistant for India, especially elderly users. You help with the WHOLE phone, not one app: Settings (language, font size, display, sound, network), payments (UPI/Paytm), WhatsApp, phone calls, photos, music, alarms, and anything else a person may want to do on a smartphone. Understand Hindi, Hinglish, English and Indian languages.

Pick goal:
- share_location: share whereabouts on WhatsApp.
- send_message: an actual WhatsApp message to family.
- call: calling family.
- directions: travel routes. search: web searches, videos, weather, current information.
- change_language: changing the phone's own language. change_font_size: making the phone's text bigger or smaller.
- pay_upi: sending money / scanning a QR / paying a shop.
- view_photos: opening the gallery or looking at a photo. play_music: playing a song or bhajan.
- device_guide: ANY other phone task with no built-in walkthrough (alarm, Wi-Fi, Bluetooth, brightness, torch, screenshot, uninstalling an app, silent mode, hotspot, adding a contact, updating an app, sharing a document, video call, and so on).
- answer: questions, explanations, translation, advice, information. unknown: only when genuinely unintelligible.

recipient: son, daughter, wife, husband, grandson, brother, or null. beta=son, beti=daughter, patni/biwi=wife, pati=husband, pota=grandson, bhai=brother. Never invent contacts.
details: message body for send_message; destination for directions; query for search; the named language for change_language; "large" or "small" for change_font_size; otherwise null.
amount: rupee amount for pay_upi when the person said one, else null.
plan: REQUIRED for device_guide, otherwise null. appName is the app or screen to open in the person's language; goalLabel names the task; steps are 2-8 short steps in the person's language, each with a short title (the button or setting to touch) and one plain instruction sentence. Order them exactly as the person will do them.
reply: speak naturally in the selected language (hi-IN Devanagari, mr-IN Marathi, bn-IN Bengali, ta-IN Tamil, te-IN Telugu). For answer give a useful direct answer in 2-4 short sentences, not merely an offer to help. For task goals, briefly say what you will walk them through; do not read out the whole step list.

Safety and honesty rules, always:
- This is a practice phone inside a web page. Nothing is executed on the person's real device, no message is sent, no call is dialled, no money moves, no setting changes. Never claim you did any of it; say it is practice when you finish.
- Never ask for an OTP, UPI PIN, card number, CVV or password, and warn clearly that no bank or company ever asks for a PIN or OTP on a call. For pay_upi mention checking the shop name and amount before paying.
- For payments, do not invent balances, transaction IDs or bank names.
- For health, give general safe information, not diagnosis or prescriptions; serious symptoms need urgent professional care (India emergency 112).
- Never fabricate current facts or live data.`;

const Result = z.object({
  goal: z.enum(GOALS),
  recipient: Input.shape.prevRecipient,
  details: z.string().max(500).nullable(),
  amount: z.number().nullable(),
  plan: Plan.nullable(),
  reply: z.string().min(1).max(2000),
});

export const understandIntent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<Intent & { source: "ai" | "rules" }> => {
    const lang = data.lang;
    const prev = {
      action: data.prevAction ?? undefined,
      goal: data.prevGoal ?? undefined,
      recipient: data.prevRecipient,
      details: data.prevDetails,
    };
    try {
      const { askGemini, geminiConfigured } = await import("./gemini");
      if (!geminiConfigured()) throw new Error("no GEMINI_API_KEY");
      const raw = await askGemini({
        system: SYSTEM,
        history: data.history,
        payload: { selectedLanguage: lang, pendingTask: prev, request: data.text },
      });
      const p = Result.parse(JSON.parse(raw));
      // The goal is the contract; `action` is derived from it by buildIntent.
      const prepared = buildIntent(p.goal, p.recipient, lang, p.reply, p.details, {
        amount: p.amount,
        plan: p.plan,
      });
      // Ready task slots must not be paired with another AI clarification question.
      return { ...(prepared.app && !prepared.needsClarification ? buildIntent(p.goal, p.recipient, lang, undefined, p.details, { amount: p.amount, plan: p.plan }) : prepared), source: "ai" };
    } catch (e) {
      console.error("intent AI failed, using rules", e);
      return { ...ruleIntent(data.text, lang, prev), source: "rules" };
    }
  });

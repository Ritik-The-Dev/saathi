export type Lang = "hi-IN" | "en-IN" | "bn-IN" | "ta-IN" | "te-IN" | "mr-IN";
export const LANGS: { code: Lang; label: string }[] = [
  { code: "hi-IN", label: "हिन्दी" },
  { code: "en-IN", label: "English" },
  { code: "bn-IN", label: "বাংলা" },
  { code: "ta-IN", label: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు" },
  { code: "mr-IN", label: "मराठी" },
];

export type Recipient = "son" | "daughter" | "wife" | "husband" | "grandson" | "brother";
export type Action = "share_location" | "send_message" | "unknown";

export interface Intent {
  action: Action;
  app: "whatsapp" | null;
  recipient: Recipient | null;
  needsClarification: boolean;
  reply: string;
}

export const CONTACTS: Record<Recipient, { name: string; label: { hi: string; en: string } }> = {
  son: { name: "Rahul (Beta)", label: { hi: "बेटे", en: "son" } },
  daughter: { name: "Priya (Beti)", label: { hi: "बेटी", en: "daughter" } },
  wife: { name: "Sunita (Patni)", label: { hi: "पत्नी", en: "wife" } },
  husband: { name: "Ramesh (Pati)", label: { hi: "पति", en: "husband" } },
  grandson: { name: "Aarav (Pota)", label: { hi: "पोते", en: "grandson" } },
  brother: { name: "Suresh (Bhai)", label: { hi: "भाई", en: "brother" } },
};

const RECIPIENT_WORDS: [Recipient, RegExp][] = [
  ["grandson", /grand ?son|pota|pote|पोत/i],
  ["son", /\bson\b|bet[ea]\b|बेट[ाे]|ladk[ae]\b|लड़क[ाे]|chhot[ae]/i],
  ["daughter", /daughter|beti|बेटी|ladki|लड़की/i],
  ["wife", /wife|patni|पत्नी|biwi|बीवी/i],
  ["husband", /husband|pati\b|पति/i],
  ["brother", /brother|bhai|भाई/i],
];

export const isHindi = (l: Lang) => l === "hi-IN" || l === "mr-IN";

/** Offline intent understanding, used when the AI is unreachable. */
export function ruleIntent(text: string, lang: Lang, prev?: { action?: Action | undefined; recipient?: Recipient | null }): Intent {
  const t = text.toLowerCase();
  const loc = /locat|लोकेशन|lokesh|kahan hoon|कहाँ|where i am|pata bhej|address/i.test(t);
  const msg = /message|msg|मैसेज|sandesh|whatsapp|व्हाट्सएप/i.test(t);
  let recipient: Recipient | null = prev?.recipient ?? null;
  for (const [r, re] of RECIPIENT_WORDS) if (re.test(t)) { recipient = r; break; }
  const action: Action = loc ? "share_location" : prev?.action && prev.action !== "unknown" ? prev.action : msg ? "share_location" : "unknown";
  return buildIntent(action, recipient, lang);
}

export function buildIntent(action: Action, recipient: Recipient | null, lang: Lang, reply?: string): Intent {
  const hi = isHindi(lang);
  if (action === "unknown")
    return { action, app: null, recipient, needsClarification: true, reply: reply || (hi ? "माफ़ कीजिए, मैं समझ नहीं पाया। क्या आप अपनी लोकेशन किसी को भेजना चाहते हैं?" : "Sorry, I didn't catch that. Would you like to share your location with someone?") };
  if (!recipient)
    return { action, app: "whatsapp", recipient, needsClarification: true, reply: reply || (hi ? "ज़रूर! किसे भेजना है — बेटे, बेटी, या किसी और को?" : "Sure! Who should I send it to — your son, daughter, or someone else?") };
  const c = CONTACTS[recipient];
  return { action, app: "whatsapp", recipient, needsClarification: false, reply: reply || (hi ? `बिल्कुल! मैं आपकी लोकेशन आपके ${c.label.hi} को WhatsApp पर भेजने में मदद करता हूँ।` : `Of course! I'll help you send your location to your ${c.label.en} on WhatsApp.`) };
}

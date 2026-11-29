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
export const ACTIONS = ["share_location", "send_message", "call", "directions", "search", "answer", "unknown"] as const;
export type Action = typeof ACTIONS[number];

export interface Intent {
  action: Action;
  app: "whatsapp" | "phone" | "maps" | "browser" | null;
  recipient: Recipient | null;
  needsClarification: boolean;
  reply: string;
  details: string | null;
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
export function ruleIntent(text: string, lang: Lang, prev?: { action?: Action | undefined; recipient?: Recipient | null; details?: string | null }): Intent {
  const t = text.toLowerCase();
  const loc = /locat|लोकेशन|lokesh|kahan hoon|कहाँ|where i am|pata bhej|address/i.test(t);
  const msg = /message|msg|मैसेज|sandesh|whatsapp|व्हाट्सएप/i.test(t);
  let recipient: Recipient | null = null;
  for (const [r, re] of RECIPIENT_WORDS) if (re.test(t)) { recipient = r; break; }
  const call = /\bcall\b|phone karo|फोन करो|कॉल|बात करनी/i.test(t);
  const directions = /direction|rasta|raasta|रास्ता|navigate|kaise jaun|कैसे जाऊँ/i.test(t);
  const search = /search|ढूँढ|ढूंढ|khoj|खोज|youtube|यूट्यूब|weather|mausam|मौसम/i.test(t);
  let action: Action = loc ? "share_location" : call ? "call" : directions ? "directions" : search ? "search" : msg ? "send_message" : "answer";
  const followUp = prev?.action && prev.action !== "answer" && prev.action !== "unknown" && action === "answer";
  if (followUp) action = prev.action ?? "answer";
  if (followUp) recipient ??= prev?.recipient ?? null;
  let details: string | null = null;
  if (action === "send_message") {
    const match = text.match(/(?:saying|that|ki|कि|:)[\s]+(.+)/i);
    details = match?.[1]?.trim() ?? (followUp && prev?.recipient ? text.trim() : prev?.details ?? null);
  }
  if (action === "directions") details = text.match(/(?:to|for)\s+(.+)/i)?.[1]?.trim() ?? text.match(/^(.+?)\s+(?:ka|ke|का|के)\s+(?:rasta|raasta|रास्ता)/i)?.[1]?.trim() ?? (followUp ? text.trim() : null);
  if (action === "search") details = text.replace(/^(?:search|ढूँढो|ढूंढो)\s*(?:for)?\s*/i, "").trim() || null;
  return buildIntent(action, recipient, lang, undefined, details);
}

export function buildIntent(action: Action, recipient: Recipient | null, lang: Lang, reply?: string, details: string | null = null): Intent {
  const hi = isHindi(lang);
  const app: Intent["app"] = action === "share_location" || action === "send_message" ? "whatsapp" : action === "call" ? "phone" : action === "directions" ? "maps" : action === "search" ? "browser" : null;
  const base = { action, app, recipient, details };
  if (action === "unknown") return { ...base, needsClarification: true, reply: reply || (hi ? "आप क्या करना चाहते हैं? थोड़ा और बताइए।" : "What would you like to do? Tell me a little more.") };
  if (action === "answer") return { ...base, needsClarification: false, reply: reply || (hi ? "अभी AI से संपर्क नहीं हो पा रहा है, इसलिए इस सवाल का भरोसेमंद जवाब नहीं दे सकता। फिर कोशिश करें; मैसेज, कॉल या रास्ते की मदद अभी भी कर सकता हूँ।" : "AI is unavailable, so I cannot reliably answer this question right now. Please try again; I can still help with messages, calls or directions.") };
  if ((action === "share_location" || action === "send_message" || action === "call") && !recipient)
    return { ...base, needsClarification: true, reply: hi ? "किसके लिए — बेटे, बेटी, पत्नी, पति, पोते या भाई?" : "Who is it for — your son, daughter, wife, husband, grandson or brother?" };
  if (action === "send_message" && !details) return { ...base, needsClarification: true, reply: hi ? "मैसेज में क्या लिखूँ? बोलकर बताइए।" : "What should the message say? Tell me in your own words." };
  if ((action === "directions" || action === "search") && !details) return { ...base, needsClarification: true, reply: hi ? "कौन सी जगह या जानकारी चाहिए?" : "Which place or information do you need?" };
  const task = action === "share_location" ? (hi ? "लोकेशन शेयर करने" : "sharing your location") : action === "send_message" ? (hi ? "मैसेज तैयार करने" : "preparing your message") : action === "call" ? (hi ? "कॉल करने की प्रैक्टिस" : "practising a call") : action === "directions" ? (hi ? "रास्ता खोजने" : "finding directions") : (hi ? "जानकारी खोजने" : "searching for information");
  return { ...base, needsClarification: false, reply: reply || (hi ? `ज़रूर, ${task} में मदद करता हूँ।` : `Of course, I'll help with ${task}.`) };
}

export function confirmationCommand(text: string): "yes" | "no" | null {
  const t = text.trim().toLowerCase().replace(/[.!?,।]/g, "");
  if (/^(no|nahi|nahin|नहीं|नही|cancel|रद्द|मत भेजो)(\s.*)?$/.test(t)) return "no";
  if (/^(yes|haan|han|हाँ|हां|जी हाँ|ठीक है|okay|ok|send it|भेज दो)(\s.*)?$/.test(t)) return "yes";
  return null;
}

export function taskLink(intent: Intent): string | null {
  if (!intent.details || intent.needsClarification) return null;
  const q = encodeURIComponent(intent.details);
  if (intent.action === "directions") return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  if (intent.action === "search") return `https://www.google.com/search?q=${q}`;
  return null;
}

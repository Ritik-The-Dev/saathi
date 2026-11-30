import type { AppId } from "./phone";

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

/**
 * What the person wants to get done. `goal` is the real contract between the
 * assistant and the phone simulation; `action` is the coarser bucket used by
 * previews and links.
 */
export const GOALS = [
  "share_location",
  "send_message",
  "call",
  "directions",
  "search",
  "change_language",
  "change_font_size",
  "pay_upi",
  "view_photos",
  "play_music",
  "device_guide",
  "answer",
  "unknown",
] as const;
export type Goal = (typeof GOALS)[number];

/** Goals that run as a step-by-step walkthrough on the practice phone. */
export const DEVICE_GOALS: Goal[] = [
  "share_location",
  "send_message",
  "call",
  "change_language",
  "change_font_size",
  "pay_upi",
  "view_photos",
  "play_music",
];

export const ACTIONS = [
  "share_location",
  "send_message",
  "call",
  "directions",
  "search",
  "device_task",
  "guide",
  "answer",
  "unknown",
] as const;
export type Action = (typeof ACTIONS)[number];

/** A walkthrough the AI invents for a task Saathi has no built-in script for. */
export interface GuidePlan {
  /** App or screen the person must open, in their own language. */
  appName: string;
  /** One line naming the task, e.g. "अलार्म सेट करना". */
  goalLabel: string;
  steps: { title: string; instruction: string }[];
}

export interface Intent {
  action: Action;
  goal: Goal;
  app: AppId | null;
  recipient: Recipient | null;
  needsClarification: boolean;
  reply: string;
  details: string | null;
  /** Present for `device_guide`: the AI's own step list. */
  plan: GuidePlan | null;
  /** Rupee amount for a payment, when the person said one. */
  amount: number | null;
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

const ACTION_FOR: Record<Goal, Action> = {
  share_location: "share_location",
  send_message: "send_message",
  call: "call",
  directions: "directions",
  search: "search",
  change_language: "device_task",
  change_font_size: "device_task",
  pay_upi: "device_task",
  view_photos: "device_task",
  play_music: "device_task",
  device_guide: "guide",
  answer: "answer",
  unknown: "unknown",
};

const APP_FOR: Record<Goal, AppId | null> = {
  share_location: "whatsapp",
  send_message: "whatsapp",
  call: "phone",
  directions: "maps",
  search: "browser",
  change_language: "settings",
  change_font_size: "settings",
  pay_upi: "paytm",
  view_photos: "photos",
  play_music: "music",
  device_guide: null,
  answer: null,
  unknown: null,
};

/** Goals that need a family member before anything can be prepared. */
const NEEDS_RECIPIENT: Goal[] = ["share_location", "send_message", "call"];
/** Goals that cannot be prepared without the extra detail. */
const NEEDS_DETAILS: Goal[] = ["send_message", "directions", "search"];

const LANGUAGE_WORDS: [string, RegExp][] = [
  ["हिन्दी", /hindi|हिन्दी|हिंदी/i],
  ["English", /english|अंग्रेज़ी|अंग्रेजी|angrezi/i],
  ["मराठी", /marathi|मराठी/i],
  ["தமிழ்", /tamil|तमिल|தமிழ்/i],
  ["বাংলা", /bengali|bangla|बंगाली|বাংলা/i],
  ["తెలుగు", /telugu|तेलुगु|తెలుగు/i],
];

/** "Hindi", "Tamil", … when the person named a phone language, else null. */
export function namedLanguage(text: string): string | null {
  for (const [name, re] of LANGUAGE_WORDS) if (re.test(text)) return name;
  return null;
}

export function parseAmount(text: string): number | null {
  const m =
    text.match(/(?:₹|rs\.?|inr)\s*([\d,]{1,7})/i) ??
    text.match(/([\d,]{1,7})\s*(?:rupees?|rupaye|rupay|रुपये|रुपए|रुपया|रु\.?)/i) ??
    text.match(/(?:pay|bhejo|bhej do|de do|transfer|भेजो|दो)\s*(?:₹|rs\.?)?\s*([\d,]{2,7})/i);
  const n = m?.[1] ? Number(m[1].replace(/,/g, "")) : NaN;
  return Number.isFinite(n) && n > 0 && n <= 200000 ? n : null;
}

/** Questions about a topic are answered, never turned into a device action. */
const ASKING = /(kya hota hai|क्या होता है|what is\b|what's\b|whats\b|kya hai\b|क्या है\b|explain|samjha|समझा|matlab|मतलब|kaise kaam|कैसे काम)/i;

interface Detected {
  goal: Goal;
  details?: string | undefined;
  amount?: number | undefined;
}

/**
 * Walkthroughs Saathi can give with no AI at all: the everyday phone jobs that
 * are not big enough for their own simulated app, but still deserve step-by-step
 * help. The practice phone renders these on its generic screen.
 */
interface OfflinePlan {
  re: RegExp;
  appName: string;
  goalLabel: { hi: string; en: string };
  steps: { title: { hi: string; en: string }; instruction: { hi: string; en: string } }[];
}

const DEVICE_PLANS: OfflinePlan[] = [
  {
    re: /alarm|अलार्म|uthana|जगाना|wake me|clock|घड़ी/i,
    appName: "घड़ी · Clock",
    goalLabel: { hi: "अलार्म सेट करना", en: "Set an alarm" },
    steps: [
      { title: { hi: "Clock", en: "Clock" }, instruction: { hi: "फ़ोन में घड़ी (Clock) ऐप खोलिए।", en: "Open the Clock app on your phone." } },
      { title: { hi: "अलार्म", en: "Alarm" }, instruction: { hi: "नीचे 'अलार्म' वाला टैब दबाइए।", en: "Tap the 'Alarm' tab at the bottom." } },
      { title: { hi: "+", en: "+" }, instruction: { hi: "प्लस (+) का निशान दबाइए।", en: "Tap the plus (+) sign." } },
      { title: { hi: "समय", en: "Time" }, instruction: { hi: "घंटा और मिनट चुनिए, जैसे सुबह 6:00।", en: "Choose the hour and minute, for example 6:00 AM." } },
      { title: { hi: "OK", en: "OK" }, instruction: { hi: "'OK' या 'Save' दबाइए। अलार्म सेट हो जाएगा।", en: "Tap 'OK' or 'Save'. The alarm is set." } },
    ],
  },
  {
    re: /wi-?fi|वाईफ़ाई|वाई-फ़ाई|internet|इंटरनेट/i,
    appName: "सेटिंग · Settings",
    goalLabel: { hi: "Wi-Fi चालू करना", en: "Turn on Wi-Fi" },
    steps: [
      { title: { hi: "Settings", en: "Settings" }, instruction: { hi: "फ़ोन में Settings (सेटिंग) खोलिए।", en: "Open Settings on your phone." } },
      { title: { hi: "नेटवर्क", en: "Network" }, instruction: { hi: "'Network और internet' दबाइए।", en: "Tap 'Network & internet'." } },
      { title: { hi: "Wi-Fi", en: "Wi-Fi" }, instruction: { hi: "'Wi-Fi' दबाइए।", en: "Tap 'Wi-Fi'." } },
      { title: { hi: "चालू करें", en: "Turn on" }, instruction: { hi: "ऊपर वाला बटन दबाकर Wi-Fi चालू कीजिए।", en: "Tap the switch at the top to turn Wi-Fi on." } },
      { title: { hi: "अपना नाम", en: "Your network" }, instruction: { hi: "अपने घर के Wi-Fi का नाम चुनिए।", en: "Choose your home Wi-Fi name." } },
      { title: { hi: "जुड़ें", en: "Connect" }, instruction: { hi: "पासवर्ड डालकर 'Connect' दबाइए।", en: "Type the password and tap 'Connect'." } },
    ],
  },
  {
    re: /bluetooth|ब्लूटूथ/i,
    appName: "सेटिंग · Settings",
    goalLabel: { hi: "Bluetooth जोड़ना", en: "Connect Bluetooth" },
    steps: [
      { title: { hi: "Settings", en: "Settings" }, instruction: { hi: "Settings खोलिए।", en: "Open Settings." } },
      { title: { hi: "Bluetooth", en: "Bluetooth" }, instruction: { hi: "'Bluetooth' दबाइए और चालू कीजिए।", en: "Tap 'Bluetooth' and turn it on." } },
      { title: { hi: "डिवाइस", en: "Device" }, instruction: { hi: "जो चीज़ जोड़नी है उसका नाम चुनिए।", en: "Choose the name of the device you want to pair." } },
      { title: { hi: "जोड़ें", en: "Pair" }, instruction: { hi: "'Pair' दबाइए और दोनों स्क्रीन पर दिख रहा कोड मिलाइए।", en: "Tap 'Pair' and check that the code matches on both screens." } },
    ],
  },
  {
    re: /brightness|चमक|screen dark|andhera|अंधेरा|light kam|रोशनी/i,
    appName: "सेटिंग · Settings",
    goalLabel: { hi: "स्क्रीन की चमक बदलना", en: "Change screen brightness" },
    steps: [
      { title: { hi: "ऊपर से खींचें", en: "Swipe down" }, instruction: { hi: "स्क्रीन के ऊपर से नीचे की ओर दो बार खींचिए।", en: "Swipe down twice from the top of the screen." } },
      { title: { hi: "चमक", en: "Brightness" }, instruction: { hi: "चमक वाली पट्टी को दाएँ-बाएँ खींचकर सेट कीजिए।", en: "Drag the brightness slider left or right." } },
    ],
  },
  {
    re: /torch|flash ?light|टॉर्च|बत्ती/i,
    appName: "क्विक सेटिंग",
    goalLabel: { hi: "टॉर्च जलाना", en: "Turn on the torch" },
    steps: [
      { title: { hi: "ऊपर से खींचें", en: "Swipe down" }, instruction: { hi: "स्क्रीन के ऊपर से नीचे की ओर खींचिए।", en: "Swipe down from the top of the screen." } },
      { title: { hi: "टॉर्च", en: "Torch" }, instruction: { hi: "'टॉर्च' (Torch) का बटन दबाइए। बंद करने के लिए फिर दबाइए।", en: "Tap the 'Torch' button. Tap it again to switch it off." } },
    ],
  },
  {
    re: /screenshot|स्क्रीनशॉट|screen shot|स्क्रीन शॉट/i,
    appName: "फ़ोन के बटन",
    goalLabel: { hi: "स्क्रीनशॉट लेना", en: "Take a screenshot" },
    steps: [
      { title: { hi: "दो बटन", en: "Two buttons" }, instruction: { hi: "पावर बटन और आवाज़ कम करने वाला बटन एक साथ दबाइए।", en: "Press the power button and the volume-down button together." } },
      { title: { hi: "देखें", en: "Check" }, instruction: { hi: "स्क्रीन चमकेगी — तस्वीर Photos में सेव हो जाएगी।", en: "The screen will flash — the picture is saved in Photos." } },
    ],
  },
  {
    re: /volume|आवाज़|awaaz|sound kam|धीमा|तेज़ आवाज़/i,
    appName: "फ़ोन के बटन",
    goalLabel: { hi: "आवाज़ बदलना", en: "Change the volume" },
    steps: [
      { title: { hi: "साइड बटन", en: "Side buttons" }, instruction: { hi: "फ़ोन के किनारे वाले बटन से आवाज़ घटाइए या बढ़ाइए।", en: "Use the buttons on the side of the phone to turn the volume down or up." } },
      { title: { hi: "जाँचें", en: "Check" }, instruction: { hi: "स्क्रीन पर आवाज़ की पट्टी दिखेगी।", en: "A volume bar appears on the screen." } },
    ],
  },
];

function offlinePlan(text: string, lang: Lang): GuidePlan | null {
  const hi = isHindi(lang);
  for (const plan of DEVICE_PLANS) {
    if (!plan.re.test(text)) continue;
    return {
      appName: plan.appName,
      goalLabel: hi ? plan.goalLabel.hi : plan.goalLabel.en,
      steps: plan.steps.map((step) => ({
        title: hi ? step.title.hi : step.title.en,
        instruction: hi ? step.instruction.hi : step.instruction.en,
      })),
    };
  }
  return null;
}

/** Keyword detection for the built-in walkthroughs, used offline and as a safety net. */
function detectDeviceGoal(text: string): Detected | null {
  const t = text.toLowerCase();
  if (ASKING.test(t)) return null;

  if (/language|bhasha|भाषा|bhaasha|dialect/i.test(t)) {
    return { goal: "change_language", details: namedLanguage(text) ?? undefined };
  }
  if (/font|text size|akshar|अक्षर|likhai|लिखाई|likhawat|zoom in|bada kar do|बड़ा कर/i.test(t)) {
    return { goal: "change_font_size", details: /chhota|small|छोटा/i.test(t) ? "small" : "large" };
  }
  if (/\bpay\b|payment|paytm|upi|qr|scan|paise|paisa|पैसे|पैसा|भुगतान|rupee|rupay|रुपय|रुपए|transfer/i.test(t)) {
    return { goal: "pay_upi", amount: parseAmount(text) ?? undefined };
  }
  if (/photo|gallery|tasveer|तस्वीर|फोटो|album|एल्बम|\bpic\b|picture/i.test(t)) {
    return { goal: "view_photos" };
  }
  if (/music|song|gana|गाना|गीत|संगीत|gaana|sangeet|bhajan|भजन/i.test(t)) {
    return { goal: "play_music" };
  }
  return null;
}

/** Older callers only pass `action`; recover the goal so follow-ups still work. */
const GOAL_FOR_ACTION: Partial<Record<Action, Goal>> = {
  share_location: "share_location",
  send_message: "send_message",
  call: "call",
  directions: "directions",
  search: "search",
};

/** Offline intent understanding, used when the AI is unreachable. */
export function ruleIntent(
  text: string,
  lang: Lang,
  prev?: { action?: Action | undefined; goal?: Goal | undefined; recipient?: Recipient | null; details?: string | null },
): Intent {
  const t = text.toLowerCase();
  const loc = /locat|लोकेशन|lokesh|kahan hoon|कहाँ|where i am|pata bhej|address/i.test(t);
  const msg = /message|msg|मैसेज|sandesh|whatsapp|व्हाट्सएप/i.test(t);
  let recipient: Recipient | null = null;
  for (const [r, re] of RECIPIENT_WORDS) if (re.test(t)) {
    recipient = r;
    break;
  }
  const call = /\bcall\b|phone karo|फोन करो|कॉल|बात करनी/i.test(t);
  const directions = /direction|rasta|raasta|रास्ता|navigate|kaise jaun|कैसे जाऊँ/i.test(t);
  const search = /search|ढूँढ|ढूंढ|khoj|खोज|youtube|यूट्यूब|weather|mausam|मौसम/i.test(t);

  const device = detectDeviceGoal(text);
  if (device && !loc && !msg && !call && !directions && !search) {
    return buildIntent(device.goal, recipient, lang, undefined, device.details ?? null, {
      amount: device.amount ?? null,
    });
  }
  if (!loc && !msg && !call && !directions && !search && !ASKING.test(text)) {
    const plan = offlinePlan(text, lang);
    if (plan) return buildIntent("device_guide", null, lang, undefined, null, { plan });
  }

  const goal: Goal = loc ? "share_location" : call ? "call" : directions ? "directions" : search ? "search" : msg ? "send_message" : "answer";
  const prevGoal = prev?.goal ?? (prev?.action ? GOAL_FOR_ACTION[prev.action] : undefined);
  const followUp = !!prevGoal && prevGoal !== "answer" && prevGoal !== "unknown" && goal === "answer";
  let finalGoal: Goal = followUp ? (prevGoal ?? "answer") : goal;
  if (finalGoal === "device_guide") finalGoal = "answer";
  if (followUp) recipient ??= prev?.recipient ?? null;

  let details: string | null = null;
  if (finalGoal === "send_message") {
    const match = text.match(/(?:saying|that|ki|कि|:)[\s]+(.+)/i);
    details = match?.[1]?.trim() ?? (followUp && prev?.recipient ? text.trim() : prev?.details ?? null);
  }
  if (finalGoal === "directions")
    details =
      text.match(/(?:to|for)\s+(.+)/i)?.[1]?.trim() ??
      text.match(/^(.+?)\s+(?:ka|ke|का|के)\s+(?:rasta|raasta|रास्ता)/i)?.[1]?.trim() ??
      (followUp ? text.trim() : null);
  if (finalGoal === "search") details = text.replace(/^(?:search|ढूँढो|ढूंढो)\s*(?:for)?\s*/i, "").trim() || null;
  return buildIntent(finalGoal, recipient, lang, undefined, details);
}

const GOAL_TASK: Record<Goal, { hi: string; en: string }> = {
  share_location: { hi: "लोकेशन शेयर करने", en: "sharing your location" },
  send_message: { hi: "मैसेज तैयार करने", en: "preparing your message" },
  call: { hi: "कॉल करने की प्रैक्टिस", en: "practising a call" },
  directions: { hi: "रास्ता खोजने", en: "finding directions" },
  search: { hi: "जानकारी खोजने", en: "searching for information" },
  change_language: { hi: "फ़ोन की भाषा बदलने", en: "changing your phone language" },
  change_font_size: { hi: "अक्षर बड़े करने", en: "making the text bigger" },
  pay_upi: { hi: "पैसे भेजने की प्रैक्टिस", en: "practising a payment" },
  view_photos: { hi: "फ़ोटो देखने", en: "opening your photos" },
  play_music: { hi: "संगीत चलाने", en: "playing music" },
  device_guide: { hi: "फ़ोन पर मार्गदर्शन", en: "guiding you on your phone" },
  answer: { hi: "आपके सवाल का", en: "your question" },
  unknown: { hi: "मदद करने", en: "helping you" },
};

export function buildIntent(
  goal: Goal,
  recipient: Recipient | null,
  lang: Lang,
  reply?: string,
  details: string | null = null,
  extra?: { amount?: number | null; plan?: GuidePlan | null },
): Intent {
  const hi = isHindi(lang);
  const base: Intent = {
    action: ACTION_FOR[goal],
    goal,
    app: APP_FOR[goal],
    recipient,
    details,
    plan: extra?.plan ?? null,
    amount: extra?.amount ?? null,
    needsClarification: false,
    reply: "",
  };
  if (goal === "unknown")
    return {
      ...base,
      needsClarification: true,
      reply: reply || (hi ? "आप क्या करना चाहते हैं? थोड़ा और बताइए।" : "What would you like to do? Tell me a little more."),
    };
  if (goal === "answer")
    return {
      ...base,
      reply:
        reply ||
        (hi
          ? "अभी AI से संपर्क नहीं हो पा रहा है, इसलिए इस सवाल का भरोसेमंद जवाब नहीं दे सकता। फिर कोशिश करें; मैसेज, कॉल, सेटिंग, फ़ोटो, संगीत या रास्ते की मदद अभी भी कर सकता हूँ।"
          : "AI is unavailable, so I cannot reliably answer this question right now. Please try again; I can still help with messages, calls, settings, photos, music or directions."),
    };
  if (goal === "device_guide")
    return {
      ...base,
      reply: reply || (hi ? "चलिए, कदम-दर-कदम बताता हूँ।" : "Let's go step by step."),
    };
  if (NEEDS_RECIPIENT.includes(goal) && !recipient)
    return {
      ...base,
      needsClarification: true,
      reply: hi
        ? "किसके लिए — बेटे, बेटी, पत्नी, पति, पोते या भाई?"
        : "Who is it for — your son, daughter, wife, husband, grandson or brother?",
    };
  if (goal === "send_message" && !details)
    return {
      ...base,
      needsClarification: true,
      reply: hi ? "मैसेज में क्या लिखूँ? बोलकर बताइए।" : "What should the message say? Tell me in your own words.",
    };
  if ((goal === "directions" || goal === "search") && !details)
    return {
      ...base,
      needsClarification: true,
      reply: hi ? "कौन सी जगह या जानकारी चाहिए?" : "Which place or information do you need?",
    };
  const task = GOAL_TASK[goal];
  return {
    ...base,
    reply: reply || (hi ? `ज़रूर, ${task.hi} में मदद करता हूँ।` : `Of course, I'll help with ${task.en}.`),
  };
}

export function confirmationCommand(text: string): "yes" | "no" | null {
  const t = text.trim().toLowerCase().replace(/[.!?,।]/g, "");
  if (/^(no|nahi|nahin|नहीं|नही|cancel|रद्द|मत भेजो|band karo|बंद करो)(\s.*)?$/.test(t)) return "no";
  if (/^(yes|haan|han|हाँ|हां|जी हाँ|ठीक है|okay|ok|send it|भेज दो|कर दो|kar do)(\s.*)?$/.test(t)) return "yes";
  return null;
}

/** A spoken "next" while a walkthrough is on screen. */
export function advanceCommand(text: string): boolean {
  return /^(next|aage|आगे|अगला|agla|continue|aage badho|आगे बढ़ो)(\s.*)?$/i.test(text.trim());
}

/** A spoken "go back one step". */
export function backCommand(text: string): boolean {
  return /^(back|peeche|पीछे|pichhe|wapas|वापस)(\s.*)?$/i.test(text.trim());
}

export function taskLink(intent: Intent): string | null {
  if (!intent.details || intent.needsClarification) return null;
  const q = encodeURIComponent(intent.details);
  if (intent.goal === "directions") return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  if (intent.goal === "search") return `https://www.google.com/search?q=${q}`;
  return null;
}

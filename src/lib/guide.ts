import { CONTACTS, type Goal, type GuidePlan, type Intent } from "./intent";
import { DEFAULT_AMOUNT, PAYTM_MERCHANT, type AppId, type ScreenId } from "./phone";

/**
 * Walkthrough scripts.
 *
 * A script is plain data: which screen to show, which element to light up, and
 * what Saathi says. The phone simulation only renders; the script decides. That
 * keeps every app on the same contract, so adding Settings, Paytm, Photos or
 * Music never touches the assistant logic.
 */

export type StepKind = "tap" | "choose" | "type" | "confirm" | "warning" | "info" | "done";

export interface GuideStep {
  screen: ScreenId;
  /** Element id that glows on this screen, or null when nothing is tapped. */
  target: string | null;
  hi: string;
  en: string;
  kind: StepKind;
  /** Short caption under the pointer, e.g. "भाषा" or "Pay". */
  hint: { hi: string; en: string } | null;
}

export interface TaskScript {
  goal: Goal;
  app: AppId | null;
  title: { hi: string; en: string };
  /** Always-on safety line shown for the whole script. */
  safety: { hi: string; en: string } | null;
  steps: GuideStep[];
}

const s = (
  screen: ScreenId,
  target: string | null,
  hi: string,
  en: string,
  kind: StepKind = "tap",
  hint: { hi: string; en: string } | null = null,
): GuideStep => ({ screen, target, hi, en, kind, hint });

const WHATSAPP_SAFETY = {
  hi: "प्रैक्टिस फ़ोन · कोई असली संदेश, कॉल या लोकेशन नहीं भेजी जाएगी",
  en: "Practice phone · no real message, call or location is sent",
};

const PAY_SAFETY = {
  hi: "भुगतान प्रैक्टिस है · असली पैसा नहीं जाएगा · UPI पिन कभी किसी को न बताएँ",
  en: "Payment practice · no real money moves · never share your UPI PIN with anyone",
};

export const SCRIPTS: Partial<Record<Goal, TaskScript>> = {
  share_location: {
    goal: "share_location",
    app: "whatsapp",
    title: { hi: "लोकेशन भेजना", en: "Share your location" },
    safety: WHATSAPP_SAFETY,
    steps: [
      s("home", "app-whatsapp", "सबसे पहले WhatsApp का हरा बटन दबाइए।", "First tap the green WhatsApp button.", "tap", {
        hi: "WhatsApp",
        en: "WhatsApp",
      }),
      s("wa-chats", "chat-contact", "अब अपने {{relation}} का नाम दबाइए — {{contact}}।", "Now tap your {{relationEn}}'s name — {{contact}}."),
      s("wa-chat", "wa-attach", "चैट खुल गई। नीचे पिन वाला बटन दबाइए।", "The chat is open. Tap the paperclip button at the bottom."),
      s("wa-attach", "attach-location", "अब 'Location' चुनिए।", "Now choose 'Location'."),
      s("wa-live-location", "send-live-location", "यह आपकी लोकेशन है। 'Send live location' दबाइए।", "This is your location. Tap 'Send live location'."),
      s("wa-live-location", null, "क्या सच में अपनी लोकेशन {{contact}} को भेजनी है?", "Do you really want to share your location with {{contact}}?", "confirm"),
      s("wa-chat", null, "लोकेशन भेज दी गई। यह प्रैक्टिस थी, असली लोकेशन नहीं गई।", "Location shared. This was practice, no real location was sent.", "done"),
    ],
  },

  send_message: {
    goal: "send_message",
    app: "whatsapp",
    title: { hi: "मैसेज भेजना", en: "Send a message" },
    safety: WHATSAPP_SAFETY,
    steps: [
      s("home", "app-whatsapp", "सबसे पहले WhatsApp दबाइए।", "First tap WhatsApp.", "tap", { hi: "WhatsApp", en: "WhatsApp" }),
      s("wa-chats", "chat-contact", "अपने {{relation}} {{contact}} की चैट दबाइए।", "Tap your {{relationEn}} {{contact}}'s chat."),
      s("wa-chat", "wa-input", "नीचे 'Message' वाली जगह दबाइए। आपका संदेश वहाँ लिखा है।", "Tap the 'Message' box below. Your message is already written there.", "type"),
      s("wa-chat", "wa-send", "संदेश तैयार है। हरा भेजने वाला बटन दबाइए।", "Your message is ready. Tap the green send button."),
      s("wa-chat", null, "क्या यह संदेश {{contact}} को भेजना है?", "Do you want to send this message to {{contact}}?", "confirm"),
      s("wa-chat", null, "संदेश भेज दिया गया। यह प्रैक्टिस थी, असली मैसेज नहीं गया।", "Message sent. This was practice, no real message went out.", "done"),
    ],
  },

  call: {
    goal: "call",
    app: "phone",
    title: { hi: "कॉल करना", en: "Make a call" },
    safety: WHATSAPP_SAFETY,
    steps: [
      s("home", "app-phone", "फ़ोन का हरा बटन दबाइए।", "Tap the green Phone button.", "tap", { hi: "Phone", en: "Phone" }),
      s("call-dial", "contact-call", "अपने {{relation}} {{contact}} का नाम दबाइए।", "Tap your {{relationEn}} {{contact}}'s name."),
      s("call-dial", null, "क्या {{contact}} को कॉल करना है?", "Do you want to call {{contact}}?", "confirm"),
      s("call-ringing", "call-end", "घंटी बज रही है। यह प्रैक्टिस है, कोई असली बात नहीं होगी।", "It is ringing. This is practice, nobody real is on the line.", "info"),
      s("call-ringing", null, "कॉल की प्रैक्टिस पूरी हुई।", "Call practice complete.", "done"),
    ],
  },

  change_language: {
    goal: "change_language",
    app: "settings",
    title: { hi: "फ़ोन की भाषा बदलना", en: "Change phone language" },
    safety: {
      hi: "सेटिंग प्रैक्टिस · आपके असली फ़ोन में कुछ नहीं बदलेगा",
      en: "Settings practice · nothing changes on your real phone",
    },
    steps: [
      s("home", "app-settings", "सबसे पहले Settings (सेटिंग) का ग्रे बटन दबाइए।", "First tap the grey Settings button.", "tap", { hi: "Settings", en: "Settings" }),
      s("settings-root", "row-language", "अब 'Language' वाली पंक्ति दबाइए।", "Now tap the 'Language' row.", "tap", { hi: "भाषा", en: "Language" }),
      s("settings-language", "lang-target", "अपनी भाषा चुनिए — {{language}}।", "Choose your language — {{language}}.", "choose"),
      s("settings-language", null, "क्या फ़ोन की भाषा {{language}} कर दें?", "Should the phone language become {{language}}?", "confirm"),
      s("settings-root", null, "भाषा बदल गई। यह प्रैक्टिस थी, आपके असली फ़ोन में कुछ नहीं बदला।", "Language changed. This was practice, nothing changed on your real phone.", "done"),
    ],
  },

  change_font_size: {
    goal: "change_font_size",
    app: "settings",
    title: { hi: "अक्षर बड़े करना", en: "Make text bigger" },
    safety: {
      hi: "सेटिंग प्रैक्टिस · आपके असली फ़ोन में कुछ नहीं बदलेगा",
      en: "Settings practice · nothing changes on your real phone",
    },
    steps: [
      s("home", "app-settings", "सबसे पहले Settings दबाइए।", "First tap Settings.", "tap", { hi: "Settings", en: "Settings" }),
      s("settings-root", "row-display", "'Display' वाली पंक्ति दबाइए।", "Tap the 'Display' row.", "tap", { hi: "डिस्प्ले", en: "Display" }),
      s("settings-display", "row-font-size", "अब 'Font size' दबाइए।", "Now tap 'Font size'.", "tap", { hi: "अक्षर का आकार", en: "Font size" }),
      s("settings-font", "font-target", "अक्षर बड़ा कीजिए — '{{fontSize}}' चुनिए।", "Make the letters bigger — choose '{{fontSizeEn}}'.", "choose"),
      s("settings-font", null, "क्या अक्षर इस आकार में कर दें?", "Set the text to this size?", "confirm"),
      s("settings-font", null, "अक्षर बड़े हो गए। यह प्रैक्टिस थी।", "Text is bigger now. This was practice.", "done"),
    ],
  },

  pay_upi: {
    goal: "pay_upi",
    app: "paytm",
    title: { hi: "पैसे भेजना (UPI)", en: "Pay with UPI" },
    safety: PAY_SAFETY,
    steps: [
      s("home", "app-paytm", "सबसे पहले Paytm का नीला बटन दबाइए।", "First tap the blue Paytm button.", "tap", { hi: "Paytm", en: "Paytm" }),
      s("paytm-home", "paytm-scan", "अब 'Scan any QR' दबाइए।", "Now tap 'Scan any QR'.", "tap", { hi: "स्कैन", en: "Scan" }),
      s("paytm-scan", "paytm-scanned", "कैमरा QR कोड पर रखिए। दुकान का नाम ध्यान से पढ़िए।", "Hold the camera over the QR code. Read the shop name carefully.", "choose"),
      s("paytm-amount", "paytm-pay-button", "रकम ₹{{amount}} लिखी है। ठीक है तो 'Pay' दबाइए।", "The amount is ₹{{amount}}. If it is correct, tap 'Pay'.", "tap"),
      s("paytm-amount", null, "₹{{amount}} {{merchant}} को भेजने हैं? नाम और रकम फिर देख लीजिए।", "Send ₹{{amount}} to {{merchant}}? Please check the name and amount again.", "confirm"),
      s("paytm-pin", "paytm-pin-confirm", "अब अपना UPI पिन डालिए। पिन कभी किसी को मत बताइए — बैंक कभी फ़ोन पर पिन नहीं माँगता।", "Now enter your UPI PIN. Never tell your PIN to anyone — a bank never asks for it on a call.", "warning"),
      s("paytm-done", null, "भुगतान पूरा हुआ। यह प्रैक्टिस थी, कोई असली पैसा नहीं गया।", "Payment complete. This was practice, no real money moved.", "done"),
    ],
  },

  view_photos: {
    goal: "view_photos",
    app: "photos",
    title: { hi: "फ़ोटो देखना", en: "Open your photos" },
    safety: {
      hi: "प्रैक्टिस फ़ोन · आपकी असली तस्वीरें नहीं खुलेंगी",
      en: "Practice phone · your real photos are not opened",
    },
    steps: [
      s("home", "app-photos", "Photos का गुलाबी बटन दबाइए।", "Tap the pink Photos button.", "tap", { hi: "Photos", en: "Photos" }),
      s("photos-albums", "album-family", "'परिवार' वाला एल्बम दबाइए।", "Tap the 'Family' album.", "tap", { hi: "परिवार", en: "Family" }),
      s("photos-grid", "photo-1", "कोई भी तस्वीर दबाइए।", "Tap any photo.", "tap"),
      s("photos-viewer", "photo-share", "तस्वीर खुल गई। साझा करने के लिए शेयर बटन दबाइए।", "The photo is open. Tap share to send it to someone.", "tap", { hi: "शेयर", en: "Share" }),
      s("photos-viewer", null, "तस्वीर देखने की प्रैक्टिस पूरी हुई।", "Photo practice complete.", "done"),
    ],
  },

  play_music: {
    goal: "play_music",
    app: "music",
    title: { hi: "संगीत चलाना", en: "Play music" },
    safety: {
      hi: "प्रैक्टिस फ़ोन · आवाज़ आपके असली फ़ोन से नहीं आएगी",
      en: "Practice phone · sound does not come from your real phone",
    },
    steps: [
      s("home", "app-music", "Music का लाल बटन दबाइए।", "Tap the red Music button.", "tap", { hi: "Music", en: "Music" }),
      s("music-home", "song-1", "कोई गाना दबाइए — जैसे 'Tere Bina'।", "Tap a song — for example 'Tere Bina'.", "tap"),
      s("music-player", "play-pause", "गाना चल रहा है। रोकने के लिए यही बटन दबाइए।", "The song is playing. Tap the same button to pause.", "info", { hi: "रोकें", en: "Pause" }),
      s("music-player", "volume", "आवाज़ कम या ज़्यादा कीजिए।", "Turn the volume down or up.", "choose", { hi: "आवाज़", en: "Volume" }),
      s("music-player", null, "संगीत की प्रैक्टिस पूरी हुई।", "Music practice complete.", "done"),
    ],
  },
};

/** A script built from the AI's own plan, for tasks with no built-in walkthrough. */
export function planScript(plan: GuidePlan): TaskScript {
  const steps: GuideStep[] = plan.steps.map((step, i) =>
    s(
      "generic",
      "generic-primary",
      step.instruction,
      step.instruction,
      i === plan.steps.length - 1 ? "done" : "tap",
      { hi: step.title, en: step.title },
    ),
  );
  if (steps.length === 0) steps.push(s("generic", null, plan.goalLabel, plan.goalLabel, "done"));
  return {
    goal: "device_guide",
    app: null,
    title: { hi: plan.goalLabel, en: plan.goalLabel },
    safety: {
      hi: "गाइडेड टूर · असली फ़ोन में आपको खुद यही कदम उठाने हैं",
      en: "Guided tour · you take these same steps on your real phone",
    },
    steps,
  };
}

export function scriptFor(intent: Intent): TaskScript | null {
  if (intent.goal === "device_guide") return intent.plan ? planScript(intent.plan) : null;
  return SCRIPTS[intent.goal] ?? null;
}

export interface GuideVars {
  amount: string;
  merchant: string;
  contact: string;
  relation: string;
  relationEn: string;
  language: string;
  fontSize: string;
  fontSizeEn: string;
}

export function guideVars(intent: Intent, hi: boolean): GuideVars {
  const c = intent.recipient ? CONTACTS[intent.recipient] : null;
  const wantsSmall = intent.details === "small";
  return {
    amount: String(intent.amount ?? DEFAULT_AMOUNT),
    merchant: PAYTM_MERCHANT.name,
    contact: c?.name ?? "",
    relation: c?.label.hi ?? "",
    relationEn: c?.label.en ?? "",
    language: intent.details ?? (hi ? "हिन्दी" : "Hindi"),
    fontSize: wantsSmall ? "छोटा" : "बड़ा",
    fontSizeEn: wantsSmall ? "small" : "large",
  };
}

/** Replaces {{amount}}, {{contact}} and friends in a cue. */
export function interpolate(text: string, vars: GuideVars): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = (vars as unknown as Record<string, string>)[key];
    return value ?? "";
  });
}

export const stepText = (step: GuideStep, hi: boolean, vars: GuideVars) => interpolate(hi ? step.hi : step.en, vars);

export const hintText = (step: GuideStep, hi: boolean) => (step.hint ? (hi ? step.hint.hi : step.hint.en) : null);

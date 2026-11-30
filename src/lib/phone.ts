/**
 * The simulated phone.
 *
 * Saathi is not a WhatsApp assistant: it walks a person through the whole phone.
 * Every screen of the practice phone lives here as data (id, app, breadcrumb), and
 * every element a guide step may point at is named as a `target`. Screens render
 * themselves, but which screen is shown and which element glows comes from the
 * guide script, never from the screen component.
 */

export type AppId =
  | "settings"
  | "whatsapp"
  | "paytm"
  | "photos"
  | "music"
  | "phone"
  | "maps"
  | "browser";

export interface AppMeta {
  id: AppId;
  /** English name shown on the practice home screen. */
  name: string;
  /** Name spoken in Hindi. */
  nameHi: string;
  /** Tailwind background token for the icon tile. */
  tint: string;
}

/** Home-screen order. Kept short so the icons stay big enough for older eyes. */
export const APPS: AppMeta[] = [
  { id: "phone", name: "Phone", nameHi: "फ़ोन", tint: "bg-app-green" },
  { id: "whatsapp", name: "WhatsApp", nameHi: "व्हाट्सएप", tint: "bg-wa" },
  { id: "paytm", name: "Paytm", nameHi: "पेटीएम", tint: "bg-app-blue" },
  { id: "photos", name: "Photos", nameHi: "फ़ोटो", tint: "bg-app-pink" },
  { id: "music", name: "Music", nameHi: "संगीत", tint: "bg-app-red" },
  { id: "settings", name: "Settings", nameHi: "सेटिंग", tint: "bg-app-gray" },
  { id: "maps", name: "Maps", nameHi: "नक्शा", tint: "bg-app-green" },
  { id: "browser", name: "Browser", nameHi: "ब्राउज़र", tint: "bg-app-blue" },
];

export const appMeta = (id: AppId): AppMeta => APPS.find((a) => a.id === id) ?? APPS[0]!;

export const SCREENS = [
  "home",
  "settings-root",
  "settings-language",
  "settings-display",
  "settings-font",
  "wa-chats",
  "wa-chat",
  "wa-attach",
  "wa-live-location",
  "paytm-home",
  "paytm-scan",
  "paytm-amount",
  "paytm-pin",
  "paytm-done",
  "photos-albums",
  "photos-grid",
  "photos-viewer",
  "music-home",
  "music-player",
  "call-dial",
  "call-ringing",
  "generic",
] as const;

export type ScreenId = (typeof SCREENS)[number];

export interface ScreenMeta {
  app: AppId | null;
  /** Breadcrumb shown above the phone so the person always knows where they are. */
  title: { hi: string; en: string };
}

export const SCREEN_META: Record<ScreenId, ScreenMeta> = {
  home: { app: null, title: { hi: "फ़ोन की मुख्य स्क्रीन", en: "Phone home screen" } },
  "settings-root": { app: "settings", title: { hi: "सेटिंग", en: "Settings" } },
  "settings-language": { app: "settings", title: { hi: "सेटिंग › भाषा", en: "Settings › Language" } },
  "settings-display": { app: "settings", title: { hi: "सेटिंग › डिस्प्ले", en: "Settings › Display" } },
  "settings-font": { app: "settings", title: { hi: "सेटिंग › डिस्प्ले › अक्षर का आकार", en: "Settings › Display › Font size" } },
  "wa-chats": { app: "whatsapp", title: { hi: "व्हाट्सएप › चैट", en: "WhatsApp › Chats" } },
  "wa-chat": { app: "whatsapp", title: { hi: "व्हाट्सएप › बातचीत", en: "WhatsApp › Conversation" } },
  "wa-attach": { app: "whatsapp", title: { hi: "व्हाट्सएप › अटैच", en: "WhatsApp › Attach" } },
  "wa-live-location": { app: "whatsapp", title: { hi: "व्हाट्सएप › लोकेशन", en: "WhatsApp › Location" } },
  "paytm-home": { app: "paytm", title: { hi: "पेटीएम", en: "Paytm" } },
  "paytm-scan": { app: "paytm", title: { hi: "पेटीएम › QR स्कैन", en: "Paytm › Scan QR" } },
  "paytm-amount": { app: "paytm", title: { hi: "पेटीएम › रकम", en: "Paytm › Amount" } },
  "paytm-pin": { app: "paytm", title: { hi: "पेटीएम › UPI पिन", en: "Paytm › UPI PIN" } },
  "paytm-done": { app: "paytm", title: { hi: "पेटीएम › भुगतान पूरा", en: "Paytm › Payment done" } },
  "photos-albums": { app: "photos", title: { hi: "फ़ोटो › एल्बम", en: "Photos › Albums" } },
  "photos-grid": { app: "photos", title: { hi: "फ़ोटो › तस्वीरें", en: "Photos › All photos" } },
  "photos-viewer": { app: "photos", title: { hi: "फ़ोटो › तस्वीर", en: "Photos › Photo" } },
  "music-home": { app: "music", title: { hi: "संगीत › गाने", en: "Music › Songs" } },
  "music-player": { app: "music", title: { hi: "संगीत › चल रहा है", en: "Music › Now playing" } },
  "call-dial": { app: "phone", title: { hi: "फ़ोन › संपर्क", en: "Phone › Contacts" } },
  "call-ringing": { app: "phone", title: { hi: "फ़ोन › कॉल", en: "Phone › Call" } },
  generic: { app: null, title: { hi: "गाइडेड टूर", en: "Guided walkthrough" } },
};

/** The twelve photos in the practice gallery. */
export const PHOTO_ALBUMS = [
  { id: "album-family", name: "परिवार", nameEn: "Family", count: 42, tint: "from-app-pink to-app-red" },
  { id: "album-trips", name: "यात्रा", nameEn: "Trips", count: 18, tint: "from-app-blue to-app-green" },
  { id: "album-recent", name: "हाल की", nameEn: "Recent", count: 9, tint: "from-primary to-primary-glow" },
] as const;

export const PHOTOS = [
  { id: "photo-1", label: "Rahul के साथ", labelEn: "With Rahul", tint: "from-app-pink to-app-red" },
  { id: "photo-2", label: "बगीचा", labelEn: "Garden", tint: "from-app-green to-app-blue" },
  { id: "photo-3", label: "त्योहार", labelEn: "Festival", tint: "from-primary to-primary-glow" },
  { id: "photo-4", label: "आरव", labelEn: "Aarav", tint: "from-app-blue to-app-pink" },
  { id: "photo-5", label: "घर", labelEn: "Home", tint: "from-app-gray to-app-blue" },
  { id: "photo-6", label: "यात्रा", labelEn: "Trip", tint: "from-app-green to-app-pink" },
] as const;

export const SONGS = [
  { id: "song-1", title: "Tere Bina", artist: "A. R. Rahman", length: "4:12", tint: "from-app-red to-app-pink" },
  { id: "song-2", title: "Lag Ja Gale", artist: "Lata Mangeshkar", length: "3:48", tint: "from-app-blue to-app-green" },
  { id: "song-3", title: "Kesariya", artist: "Arijit Singh", length: "4:28", tint: "from-primary to-app-pink" },
] as const;

/** A fake shop the person "scans" in the Paytm practice flow. */
export const PAYTM_MERCHANT = { name: "Sharma Kirana Store", upi: "sharma.kirana@paytm", place: "Sector 21, Dwarka" };

export const PAYTM_TARGETS = {
  scan: "paytm-scan",
  scanned: "paytm-scanned",
  pay: "paytm-pay-button",
  pin: "paytm-pin-confirm",
  done: "paytm-done-button",
} as const;

export const DEFAULT_AMOUNT = 250;

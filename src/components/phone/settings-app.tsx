import { Languages, Monitor, Volume2, Wifi, Info, Type, Sun } from "lucide-react";
import { LANGS } from "@/lib/intent";
import { cn } from "@/lib/utils";
import { AppHeader, Highlight, Row, type ScreenProps } from "./chrome";

const SETTINGS_TINT = "bg-app-gray";

function languageWanted(wanted: string, code: string, label: string) {
  const w = wanted.toLowerCase();
  return label.toLowerCase() === w || code.split("-")[0] === w.slice(0, 2) || code.split("-")[0] === w.slice(0, 3);
}

export function SettingsRootScreen({ step, hi, onTap, onBack }: ScreenProps) {
  const label = (id: string, text: string) => (
    <Highlight on={step.target === id} label={hi ? "यहाँ टैप करें" : "Tap here"} side="right">
      <Row
        icon={<Languages className="h-4 w-4" />}
        label={text}
        value={hi ? "हिन्दी" : "Hindi"}
        onClick={() => onTap(id)}
      />
    </Highlight>
  );

  return (
    <div className="flex h-full flex-col bg-card">
      <AppHeader title={hi ? "सेटिंग" : "Settings"} tint={SETTINGS_TINT} onBack={onBack} />
      <div className="mt-1 flex items-center gap-2 px-4 py-2">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground">A</span>
        <div>
          <p className="text-sm font-bold">{hi ? "सुनीता शर्मा" : "Sunita Sharma"}</p>
          <p className="text-[11px] text-muted-foreground">{hi ? "मेरा फ़ोन" : "My phone"}</p>
        </div>
      </div>

      {label("row-language", hi ? "भाषा (Language)" : "Language")}

      <Highlight on={step.target === "row-display"} label={hi ? "यहाँ टैप करें" : "Tap here"} side="right">
        <Row icon={<Monitor className="h-4 w-4" />} label={hi ? "डिस्प्ले" : "Display"} value={hi ? "अक्षर, चमक" : "Font, brightness"} onClick={() => onTap("row-display")} />
      </Highlight>
      <Row icon={<Volume2 className="h-4 w-4" />} label={hi ? "आवाज़" : "Sound"} onClick={() => onTap("row-sound")} />
      <Row icon={<Wifi className="h-4 w-4" />} label={hi ? "नेटवर्क और इंटरनेट" : "Network & internet"} onClick={() => onTap("row-network")} />
      <Row icon={<Info className="h-4 w-4" />} label={hi ? "फ़ोन के बारे में" : "About phone"} onClick={() => onTap("row-about")} />

      <p className="mt-auto px-4 py-3 text-[10px] leading-snug text-muted-foreground">
        {hi ? "यह प्रैक्टिस फ़ोन है — आपके असली फ़ोन की सेटिंग नहीं बदलेगी।" : "This is a practice phone — your real settings do not change."}
      </p>
    </div>
  );
}

export function SettingsLanguageScreen({ step, hi, vars, onTap, onBack }: ScreenProps) {
  const wanted = vars.language;
  return (
    <div className="flex h-full flex-col bg-card">
      <AppHeader title={hi ? "भाषा" : "Language"} tint={SETTINGS_TINT} onBack={onBack} />
      <p className="px-4 py-2 text-[11px] text-muted-foreground">
        {hi ? "फ़ोन की भाषा चुनिए" : "Choose your phone language"}
      </p>
      <div>
        {LANGS.map((l) => {
          const active = languageWanted(wanted, l.code, l.label);
          return (
            <Highlight key={l.code} on={step.target === "lang-target" && active} label={l.label} side="right">
              <button
                type="button"
                onClick={() => onTap(active ? "lang-target" : `lang-${l.code}`)}
                className={cn(
                  "flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left",
                  active && "bg-accent",
                )}
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full border-2",
                    active ? "border-primary bg-primary text-[10px] text-primary-foreground" : "border-border",
                  )}
                >
                  {active ? "✓" : ""}
                </span>
                <span className="text-base font-semibold">{l.label}</span>
              </button>
            </Highlight>
          );
        })}
      </div>
      <p className="mt-auto px-4 py-3 text-[10px] leading-snug text-muted-foreground">
        {hi ? "प्रैक्टिस — असली फ़ोन की भाषा नहीं बदलेगी।" : "Practice — your real phone language does not change."}
      </p>
    </div>
  );
}

export function SettingsDisplayScreen({ step, hi, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <AppHeader title={hi ? "डिस्प्ले" : "Display"} tint={SETTINGS_TINT} onBack={onBack} />
      <Highlight on={step.target === "row-font-size"} label={hi ? "यहाँ टैप करें" : "Tap here"} side="right">
        <Row icon={<Type className="h-4 w-4" />} label={hi ? "अक्षर का आकार" : "Font size"} value={hi ? "सामान्य" : "Default"} onClick={() => onTap("row-font-size")} />
      </Highlight>
      <Row icon={<Sun className="h-4 w-4" />} label={hi ? "चमक" : "Brightness"} value="70%" onClick={() => onTap("row-brightness")} chevron={false} />
      <Row icon={<Monitor className="h-4 w-4" />} label={hi ? "डार्क मोड" : "Dark theme"} value={hi ? "बंद" : "Off"} onClick={() => onTap("row-dark")} chevron={false} />
      <p className="mt-auto px-4 py-3 text-[10px] leading-snug text-muted-foreground">
        {hi ? "प्रैक्टिस — असली फ़ोन में कुछ नहीं बदलेगा।" : "Practice — nothing changes on your real phone."}
      </p>
    </div>
  );
}

const SIZES = [
  { id: "font-small", hi: "छोटा", en: "Small", cls: "text-xs" },
  { id: "font-default", hi: "सामान्य", en: "Default", cls: "text-sm" },
  { id: "font-large", hi: "बड़ा", en: "Large", cls: "text-lg" },
  { id: "font-xlarge", hi: "बहुत बड़ा", en: "Largest", cls: "text-2xl" },
];

export function SettingsFontScreen({ step, hi, vars, onTap, onBack }: ScreenProps) {
  const wanted = vars.fontSizeEn === "small" ? "font-small" : "font-large";
  return (
    <div className="flex h-full flex-col bg-card">
      <AppHeader title={hi ? "अक्षर का आकार" : "Font size"} tint={SETTINGS_TINT} onBack={onBack} />
      <div className="border-b border-border px-4 py-3">
        <p className="text-sm font-semibold">{hi ? "नमूना" : "Preview"}</p>
        <p className={cn("mt-1 font-semibold leading-snug", SIZES.find((x) => x.id === wanted)?.cls ?? "text-lg")}>
          {hi ? "यह अक्षर ऐसा दिखेगा।" : "Your text will look like this."}
        </p>
      </div>
      <div className="mt-2">
        {SIZES.map((size) => {
          const active = step.target === "font-target" && size.id === wanted;
          return (
            <Highlight key={size.id} on={active} label={hi ? size.hi : size.en} side="right">
              <button
                type="button"
                onClick={() => onTap(active ? "font-target" : size.id)}
                className={cn("flex w-full items-center justify-between border-b border-border px-4 py-3 text-left", active && "bg-accent")}
              >
                <span className={cn("font-semibold", size.cls)}>{hi ? size.hi : size.en}</span>
                {active && <span className="text-primary">✓</span>}
              </button>
            </Highlight>
          );
        })}
      </div>
      <p className="mt-auto px-4 py-3 text-[10px] leading-snug text-muted-foreground">
        {hi ? "प्रैक्टिस — असली फ़ोन में कुछ नहीं बदलेगा।" : "Practice — nothing changes on your real phone."}
      </p>
    </div>
  );
}

import { Phone, PhoneOff, User, Grid3x3, Clock, Star } from "lucide-react";
import { CONTACTS, type Recipient } from "@/lib/intent";
import { cn } from "@/lib/utils";
import { Highlight, type ScreenProps } from "./chrome";

const TINT = "bg-app-green";

export function CallDialScreen({ step, hi, intent, onTap }: ScreenProps) {
  const recipient = intent.recipient ?? "son";
  return (
    <div className="flex h-full flex-col bg-card">
      <div className={cn("flex items-center justify-between px-3 py-3 text-primary-foreground", TINT)}>
        <span className="text-base font-bold">{hi ? "फ़ोन" : "Phone"}</span>
        <span className="text-[10px] opacity-90">{hi ? "संपर्क" : "Contacts"}</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {(Object.keys(CONTACTS) as Recipient[]).map((key) => {
          const active = key === recipient;
          const row = (
            <button
              type="button"
              onClick={() => onTap(active ? "contact-call" : `contact-${key}`)}
              className="flex w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left"
            >
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", active ? "bg-app-green/15 text-app-green" : "bg-secondary")}>
                <User className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{CONTACTS[key].name}</span>
                <span className="block text-[10px] text-muted-foreground">{hi ? "मोबाइल" : "Mobile"}</span>
              </span>
              <Phone className="h-4 w-4 text-app-green" />
            </button>
          );
          if (!active) return <div key={key} className="opacity-60">{row}</div>;
          return (
            <Highlight key={key} on={step.target === "contact-call"} label={hi ? "यहाँ टैप करें" : "Tap here"} side="right">
              {row}
            </Highlight>
          );
        })}
      </div>
      <div className="flex items-center justify-around border-t border-border bg-card py-2 text-[9px] text-muted-foreground">
        <span className="flex flex-col items-center gap-0.5 text-app-green"><Star className="h-4 w-4" />{hi ? "पसंदीदा" : "Favourites"}</span>
        <span className="flex flex-col items-center gap-0.5"><Clock className="h-4 w-4" />{hi ? "हाल के" : "Recent"}</span>
        <span className="flex flex-col items-center gap-0.5"><Grid3x3 className="h-4 w-4" />{hi ? "कीपैड" : "Keypad"}</span>
      </div>
    </div>
  );
}

export function CallRingingScreen({ step, hi, intent, onTap }: ScreenProps) {
  const c = CONTACTS[intent.recipient ?? "son"];
  return (
    <div className="flex h-full flex-col items-center justify-between bg-gradient-to-b from-app-green to-phone py-8 text-primary-foreground">
      <div className="text-center">
        <p className="text-[11px] opacity-80">{hi ? "कॉल जा रही है…" : "Calling…"}</p>
        <p className="mt-1 text-lg font-bold">{c.name}</p>
      </div>
      <div className="grid h-28 w-28 place-items-center rounded-full bg-primary-foreground/20">
        <User className="h-14 w-14" />
      </div>
      <div className="text-center">
        <p className="text-[10px] opacity-80">{hi ? "प्रैक्टिस कॉल" : "Practice call"}</p>
        <Highlight on={step.target === "call-end"} label={hi ? "काटें" : "End"} side="top">
          <button
            type="button"
            onClick={() => onTap("call-end")}
            className="mt-3 grid h-14 w-14 place-items-center rounded-full bg-destructive text-destructive-foreground shadow-lg"
            aria-label={hi ? "कॉल काटें" : "End call"}
          >
            <PhoneOff className="h-6 w-6" />
          </button>
        </Highlight>
      </div>
    </div>
  );
}

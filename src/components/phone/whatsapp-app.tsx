import { MapPin, Paperclip, Camera, FileText, Image as ImageIcon, User, Mic, UserPlus, BarChart3 } from "lucide-react";
import { CONTACTS, type Recipient } from "@/lib/intent";
import { cn } from "@/lib/utils";
import { Highlight, BackButton, type ScreenProps } from "./chrome";

const WA_TINT = "bg-wa";

function recipientOf(intent: ScreenProps["intent"]): Recipient {
  return intent.recipient ?? "son";
}

function LocationCard({ compact, hi }: { compact?: boolean; hi: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-lg bg-card", compact ? "w-48" : "w-full")}>
      <div className="map-bg relative h-24">
        <MapPin className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-full fill-destructive text-destructive" />
        <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-app-blue/60" />
      </div>
      <div className="p-2 text-[11px]">
        <p className="font-bold">{hi ? "लाइव लोकेशन" : "Live location"}</p>
        <p className="text-muted-foreground">{hi ? "सेक्टर 21, द्वारका, नई दिल्ली (नमूना)" : "Sector 21, Dwarka, New Delhi (sample)"}</p>
      </div>
    </div>
  );
}

export function WhatsAppChatsScreen({ step, hi, intent, onTap }: ScreenProps) {
  const recipient = recipientOf(intent);
  return (
    <div className="flex h-full flex-col bg-card">
      <div className={cn("flex items-center justify-between px-3 py-3 text-primary-foreground", WA_TINT)}>
        <span className="text-base font-bold">WhatsApp</span>
        <span className="flex gap-2 text-sm opacity-90">
          <Camera className="h-4 w-4" />
          <Paperclip className="h-4 w-4" />
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {(Object.keys(CONTACTS) as Recipient[]).map((key) => {
          const active = key === recipient;
          const row = (
            <button
              type="button"
              onClick={() => onTap(active ? "chat-contact" : `chat-${key}`)}
              className="flex w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left"
            >
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", active ? "bg-wa/15 text-wa" : "bg-secondary")}>
                <User className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{CONTACTS[key].name}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{hi ? "ठीक है" : "Okay"}</span>
              </span>
              <span className="text-[10px] text-muted-foreground">9:38</span>
            </button>
          );
          if (!active) return <div key={key} className="opacity-60">{row}</div>;
          return (
            <Highlight key={key} on={step.target === "chat-contact"} label={hi ? "यहाँ टैप करें" : "Tap here"} side="right">
              {row}
            </Highlight>
          );
        })}
      </div>
    </div>
  );
}

export function WhatsAppChatScreen({ step, hi, intent, done, onTap, onBack }: ScreenProps) {
  const c = CONTACTS[recipientOf(intent)];
  const mode = step.screen;
  const sentMessage = done.includes("wa-send");
  const sentLocation = done.includes("send-live-location");
  const typing = done.includes("wa-input") || step.kind === "type" || step.target === "wa-input";

  return (
    <div className="flex h-full flex-col bg-wa-bg">
      <div className={cn("flex items-center gap-2 px-2 py-2 text-primary-foreground", WA_TINT)}>
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="grid h-8 w-8 place-items-center rounded-full bg-primary-foreground/20">
          <User className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.name}</span>
        <Mic className="h-4 w-4" />
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
        <p className="w-fit max-w-[78%] rounded-xl bg-card px-3 py-1.5 text-[12px]">
          {hi ? "पापा, घर पहुँच गए?" : "Papa, did you reach home?"}
        </p>
        {mode === "wa-live-location" && <LocationCard hi={hi} />}
        {sentLocation && (
          <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-wa-out p-1">
            <LocationCard compact hi={hi} />
            <p className="px-1 text-right text-[10px] text-muted-foreground">✓✓ {hi ? "भेजा गया" : "Sent"}</p>
          </div>
        )}
        {sentMessage && (
          <div className="ml-auto w-fit max-w-[80%] rounded-xl bg-wa-out px-3 py-1.5 text-[12px]">
            <p className="break-words">{intent.details}</p>
            <p className="text-right text-[10px] text-muted-foreground">✓✓ 9:41</p>
          </div>
        )}
      </div>

      {mode === "wa-attach" && (
        <div className="grid grid-cols-4 gap-2 border-t border-border bg-card p-3">
          {[
            { n: hi ? "डॉक्यूमेंट" : "Document", I: FileText, id: "attach-document" },
            { n: hi ? "कैमरा" : "Camera", I: Camera, id: "attach-camera" },
            { n: hi ? "गैलरी" : "Gallery", I: ImageIcon, id: "attach-gallery" },
            { n: hi ? "संपर्क" : "Contact", I: UserPlus, id: "attach-contact" },
            { n: hi ? "पोल" : "Poll", I: BarChart3, id: "attach-poll" },
          ].map(({ n, I, id }) => (
            <div key={id} className="flex flex-col items-center gap-1 opacity-50">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-secondary">
                <I className="h-5 w-5" />
              </span>
              <span className="text-[9px]">{n}</span>
            </div>
          ))}
          <Highlight on={step.target === "attach-location"} label="Location">
            <button type="button" onClick={() => onTap("attach-location")} className="flex w-full flex-col items-center gap-1">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-wa text-primary-foreground">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="text-[9px] font-bold">Location</span>
            </button>
          </Highlight>
        </div>
      )}

      {mode === "wa-live-location" && (
        <div className="border-t border-border bg-card p-2.5">
          <Highlight on={step.target === "send-live-location"} label={hi ? "यहाँ टैप करें" : "Tap here"}>
            <button
              type="button"
              onClick={() => onTap("send-live-location")}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-wa py-2.5 text-sm font-bold text-primary-foreground"
            >
              <MapPin className="h-4 w-4" />
              {hi ? "लाइव लोकेशन भेजें" : "Send live location"}
            </button>
          </Highlight>
        </div>
      )}

      {(mode === "wa-chat" || mode === "wa-attach") && (
        <div className="flex items-center gap-1.5 bg-wa-bg p-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-card px-2.5 py-1.5">
            {typing ? (
              <span className="min-w-0 flex-1 truncate text-[12px] text-foreground">{intent.details ?? (hi ? "संदेश" : "Message")}</span>
            ) : (
              <span className="flex-1 text-[12px] text-muted-foreground">{hi ? "संदेश" : "Message"}</span>
            )}
            {mode === "wa-chat" ? (
              <Highlight on={step.target === "wa-input"} label={hi ? "यहाँ लिखें" : "Type here"} side="top">
                <button type="button" aria-label="Message box" onClick={() => onTap("wa-input")} className="px-1">
                  <span className="block h-4 w-px animate-pulse bg-primary" />
                </button>
              </Highlight>
            ) : null}
            {mode === "wa-chat" ? (
              <Highlight on={step.target === "wa-attach"} label={hi ? "पिन दबाइए" : "Tap pin"} side="top">
                <button type="button" aria-label="Attach" onClick={() => onTap("wa-attach")} className="p-0.5">
                  <Paperclip className="h-4 w-4 text-foreground" />
                </button>
              </Highlight>
            ) : (
              <Paperclip className="h-4 w-4 text-foreground" />
            )}
          </div>
          <Highlight on={step.target === "wa-send"} label={hi ? "भेजें" : "Send"} side="top">
            <button
              type="button"
              onClick={() => onTap("wa-send")}
              className="grid h-8 w-8 place-items-center rounded-full bg-wa text-primary-foreground"
              aria-label={hi ? "भेजें" : "Send"}
            >
              <span className="text-sm">➤</span>
            </button>
          </Highlight>
        </div>
      )}
    </div>
  );
}

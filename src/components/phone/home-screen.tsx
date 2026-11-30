import { Phone, MessageCircle, Wallet, Image as ImageIcon, Music, Settings, MapPin, Globe, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { APPS, type AppId } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { Highlight, type ScreenProps } from "./chrome";

const ICONS: Record<AppId, ReactNode> = {
  phone: <Phone className="h-7 w-7" />,
  whatsapp: <MessageCircle className="h-7 w-7" />,
  paytm: <Wallet className="h-7 w-7" />,
  photos: <ImageIcon className="h-7 w-7" />,
  music: <Music className="h-7 w-7" />,
  settings: <Settings className="h-7 w-7" />,
  maps: <MapPin className="h-7 w-7" />,
  browser: <Globe className="h-7 w-7" />,
};

export function HomeScreen({ step, hi, onTap }: ScreenProps) {
  return (
    <div className="relative flex h-full flex-col bg-gradient-wall px-4 pb-6 pt-2">
      <p className="text-center text-4xl font-light text-primary-foreground">9:41</p>
      <p className="text-center text-[11px] text-primary-foreground/80">
        {hi ? "सोमवार, 29 नवंबर" : "Monday, 29 November"}
      </p>

      <div className="mt-6 grid grid-cols-4 gap-x-1 gap-y-6">
        {APPS.map((app) => {
          const target = `app-${app.id}`;
          const label = step.hint ? (hi ? step.hint.hi : step.hint.en) : hi ? app.nameHi : app.name;
          return (
            <Highlight key={app.id} on={step.target === target} label={label} className="mx-auto">
              <button
                type="button"
                onClick={() => onTap(target)}
                className="flex w-16 flex-col items-center gap-1"
                aria-label={app.name}
              >
                <span className={cn("grid h-14 w-14 place-items-center rounded-2xl text-primary-foreground shadow-md", app.tint)}>
                  {ICONS[app.id]}
                </span>
                <span className="text-[10px] font-medium leading-tight text-primary-foreground">{hi ? app.nameHi : app.name}</span>
              </button>
            </Highlight>
          );
        })}
      </div>

      <div className="mt-auto flex items-center justify-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-2 text-[11px] font-medium text-primary-foreground">
        <Sparkles className="h-4 w-4" />
        {hi ? "बस बोलिए — बाकी मैं संभाल लूँगा" : "Just speak — I'll handle the rest"}
      </div>
    </div>
  );
}

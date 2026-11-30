import { Play, Pause, SkipBack, SkipForward, Volume2, Search } from "lucide-react";
import { SONGS } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { Highlight, BackButton, type ScreenProps } from "./chrome";

export function MusicHomeScreen({ step, hi, onTap }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className="bg-app-red px-3 py-3 text-primary-foreground">
        <p className="text-base font-bold">{hi ? "संगीत" : "Music"}</p>
        <p className="text-[10px] opacity-90">{hi ? "आपके गाने" : "Your songs"}</p>
      </div>
      <div className="mx-2.5 mt-2 flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5">
        <Search className="h-4 w-4 text-muted-foreground" />
        <span className="text-[11px] text-muted-foreground">{hi ? "गाना खोजें" : "Search songs"}</span>
      </div>
      <div className="mt-2">
        {SONGS.map((song) => (
          <Highlight key={song.id} on={step.target === song.id} label={hi ? "यहाँ टैप करें" : "Tap here"} side="right">
            <button type="button" onClick={() => onTap(song.id)} className="flex w-full items-center gap-2.5 border-b border-border px-3 py-2.5 text-left">
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-primary-foreground", song.tint)}>
                <Play className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{song.title}</span>
                <span className="block truncate text-[10px] text-muted-foreground">{song.artist}</span>
              </span>
              <span className="text-[10px] text-muted-foreground">{song.length}</span>
            </button>
          </Highlight>
        ))}
      </div>
      <p className="mt-auto px-3 py-2 text-[10px] leading-snug text-muted-foreground">
        {hi ? "प्रैक्टिस ऐप — आवाज़ नहीं आएगी।" : "Practice app — no sound plays."}
      </p>
    </div>
  );
}

export function MusicPlayerScreen({ step, hi, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-phone">
      <div className="flex items-center gap-1 px-2 py-2 text-primary-foreground">
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="text-[11px]">{hi ? "चल रहा है" : "Now playing"}</span>
      </div>
      <div className="mx-6 mt-2 grid aspect-square place-items-center rounded-2xl bg-gradient-to-br from-app-red to-app-pink text-primary-foreground">
        <span className="text-4xl">♪</span>
      </div>
      <div className="mt-3 px-4 text-center text-primary-foreground">
        <p className="text-sm font-bold">Tere Bina</p>
        <p className="text-[11px] opacity-80">A. R. Rahman</p>
      </div>
      <div className="mt-3 px-4">
        <div className="h-1 w-full rounded-full bg-primary-foreground/25">
          <div className="h-1 w-1/3 rounded-full bg-primary" />
        </div>
        <div className="mt-1 flex justify-between text-[9px] text-primary-foreground/70">
          <span>1:24</span>
          <span>4:12</span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-5 text-primary-foreground">
        <SkipBack className="h-5 w-5 opacity-80" />
        <Highlight on={step.target === "play-pause"} label={hi ? "रोकें" : "Pause"}>
          <button type="button" onClick={() => onTap("play-pause")} className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground">
            <Pause className="h-6 w-6" />
          </button>
        </Highlight>
        <button type="button" onClick={() => onTap("next-track")} className="opacity-80">
          <SkipForward className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-auto mb-4 px-6">
        <Highlight on={step.target === "volume"} label={hi ? "आवाज़" : "Volume"} side="top">
          <div className="flex items-center gap-2 text-primary-foreground">
            <Volume2 className="h-4 w-4" />
            <button type="button" onClick={() => onTap("volume")} className="relative h-2 flex-1 rounded-full bg-primary-foreground/25">
              <span className="absolute inset-y-0 left-0 w-2/3 rounded-full bg-primary" />
              <span className="absolute -top-1 left-2/3 h-4 w-4 -translate-x-1/2 rounded-full bg-primary-foreground" />
            </button>
          </div>
        </Highlight>
      </div>
    </div>
  );
}

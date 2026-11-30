import type { ReactNode } from "react";
import { Hand, Wifi, BatteryFull, Signal } from "lucide-react";
import type { GuideVars, GuideStep } from "@/lib/guide";
import type { Intent } from "@/lib/intent";
import { cn } from "@/lib/utils";

/**
 * Shared pieces of the practice phone.
 *
 * Screens never decide where the guide is: they only report which element the
 * person touched. `Highlight` is the single place that decides how "tap here"
 * looks, so every app glows and points the same way.
 */

export interface ScreenProps {
  step: GuideStep;
  hi: boolean;
  intent: Intent;
  vars: GuideVars;
  /** Targets the person already touched in earlier steps. */
  done: string[];
  /** Report a tapped element id; the phone decides if it was the right one. */
  onTap: (target: string) => void;
  /** The phone's own back arrow: steps the guide back one. */
  onBack: () => void;
}

export function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-5 py-1 text-[11px] font-semibold",
        dark ? "bg-phone text-primary-foreground" : "bg-card text-foreground",
      )}
    >
      <span>9:41</span>
      <span className="flex items-center gap-1">
        <Signal className="h-3 w-3" />
        <Wifi className="h-3 w-3" />
        <BatteryFull className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

export function PhoneFrame({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <div className="w-full max-w-[320px] shrink-0 rounded-[2.75rem] border-[10px] border-phone bg-phone shadow-soft">
      <div className="relative h-[600px] overflow-hidden rounded-[2rem] bg-card">
        <StatusBar dark={dark} />
        <div className="h-[calc(100%-26px)] overflow-hidden">{children}</div>
        <div className="pointer-events-none absolute bottom-1.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-foreground/25" />
      </div>
    </div>
  );
}

/** Wraps the element the current step points at, with a glow and a pointing hand. */
export function Highlight({
  on,
  label,
  children,
  className,
  side = "bottom",
}: {
  on: boolean;
  label: string;
  children: ReactNode;
  className?: string;
  side?: "bottom" | "top" | "right";
}) {
  return (
    <div className={cn("relative", on && "z-20", className)}>
      <div className={cn("rounded-xl", on && "guide-glow")}>{children}</div>
      {on && (
        <span
          className={cn(
            "pointer-events-none absolute z-30 flex flex-col items-center",
            side === "bottom" && "left-1/2 top-full mt-0.5 -translate-x-1/2",
            side === "top" && "bottom-full left-1/2 mb-0.5 -translate-x-1/2",
            side === "right" && "left-full top-1/2 ml-1 -translate-y-1/2",
          )}
        >
          {side !== "right" && <Hand className="h-6 w-6 rotate-180 animate-bounce text-primary" />}
          <span className="whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground shadow">
            {label}
          </span>
        </span>
      )}
    </div>
  );
}

/** A tappable row inside an app: big touch target, big label. */
export function Row({
  icon,
  label,
  value,
  onClick,
  chevron = true,
  active = false,
  className,
}: {
  icon?: ReactNode;
  label: string;
  value?: string;
  onClick: () => void;
  chevron?: boolean;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors active:bg-accent",
        active && "bg-accent",
        className,
      )}
    >
      {icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{label}</span>
        {value && <span className="block truncate text-xs text-muted-foreground">{value}</span>}
      </span>
      {chevron && <span className="text-lg text-muted-foreground">›</span>}
    </button>
  );
}

/** App title bar. The arrow always steps the guide back, never just the UI. */
export function AppHeader({ title, onBack, tint }: { title: string; onBack: () => void; tint: string }) {
  return (
    <div className={cn("flex items-center gap-2 px-3 py-3 text-primary-foreground", tint)}>
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="grid h-8 w-8 place-items-center rounded-full bg-black/10 text-lg leading-none active:bg-black/20"
      >
        ‹
      </button>
      <span className="truncate text-base font-bold">{title}</span>
    </div>
  );
}

/** Back arrow for app screens that paint their own coloured header. */
export function BackButton({ onBack, className }: { onBack: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back"
      className={cn("-ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-lg leading-none active:bg-black/10", className)}
    >
      ‹
    </button>
  );
}

/** Completion card, shown for any script whose last step is `done`. */
export function SuccessScreen({ text, hi, note }: { text: string; hi: boolean; note: string | null }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-card px-6 text-center">
      <span className="grid h-24 w-24 place-items-center rounded-full bg-success text-5xl text-success-foreground">✓</span>
      <p className="font-display text-xl font-bold leading-snug text-foreground">{text}</p>
      {note && <p className="rounded-2xl bg-secondary px-3 py-2 text-sm text-muted-foreground">{note}</p>}
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {hi ? "प्रैक्टिस पूरी" : "Practice complete"}
      </p>
    </div>
  );
}

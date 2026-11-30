import { ArrowRight, ArrowLeft, RotateCcw, X, ShieldAlert, Check, Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { stepText, type TaskScript, type GuideVars } from "@/lib/guide";
import { SCREEN_META } from "@/lib/phone";
import { cn } from "@/lib/utils";

/**
 * The coaching panel beside the phone: where you are, what to do now, and a
 * fallback "next" for anyone who cannot find the glowing button.
 */
export function GuidePanel({
  script,
  stepIndex,
  hi,
  vars,
  onNext,
  onBack,
  onRepeat,
  onStop,
}: {
  script: TaskScript;
  stepIndex: number;
  hi: boolean;
  vars: GuideVars;
  onNext: () => void;
  onBack: () => void;
  onRepeat: () => void;
  onStop: () => void;
}) {
  const index = Math.min(Math.max(stepIndex, 0), script.steps.length - 1);
  const step = script.steps[index]!;
  const total = script.steps.length;
  const meta = SCREEN_META[step.screen];
  const cue = stepText(step, hi, vars);
  const finished = step.kind === "done";
  const needsConfirm = step.kind === "confirm";
  const isWarning = step.kind === "warning";

  return (
    <section className="w-full max-w-[420px] rounded-3xl border-2 border-border bg-card p-4 shadow-soft" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
          {hi ? meta.title.hi : meta.title.en}
        </span>
        <span className="shrink-0 text-sm font-bold text-muted-foreground">
          {hi ? `कदम ${index + 1} / ${total}` : `Step ${index + 1} / ${total}`}
        </span>
      </div>

      <div className="mt-2 flex gap-1" aria-hidden>
        {script.steps.map((_, i) => (
          <span
            key={i}
            className={cn("h-1.5 flex-1 rounded-full", i < index ? "bg-success" : i === index ? "bg-primary" : "bg-secondary")}
          />
        ))}
      </div>

      <h2 className="mt-3 font-display text-xl font-bold leading-snug text-foreground">{hi ? script.title.hi : script.title.en}</h2>

      <div
        className={cn(
          "mt-2 flex items-start gap-2 rounded-2xl p-3",
          isWarning ? "border-2 border-destructive/40 bg-destructive/10" : "bg-accent",
        )}
      >
        {isWarning ? (
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        ) : finished ? (
          <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" />
        ) : (
          <Hand className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        )}
        <p className={cn("text-lg font-semibold leading-snug", isWarning ? "text-destructive" : "text-accent-foreground")}>{cue}</p>
      </div>

      {script.safety && !finished && (
        <p className="mt-2 text-sm leading-snug text-muted-foreground">{hi ? script.safety.hi : script.safety.en}</p>
      )}

      <div className="mt-4 grid gap-2">
        {needsConfirm ? (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={onNext} className="h-auto rounded-2xl bg-success px-3 py-4 text-lg font-bold text-success-foreground hover:opacity-90">
              <Check className="h-6 w-6" />
              {hi ? "हाँ" : "Yes"}
            </Button>
            <Button variant="outline" onClick={onStop} className="h-auto rounded-2xl border-2 px-3 py-4 text-lg font-bold">
              <X className="h-6 w-6" />
              {hi ? "नहीं" : "No"}
            </Button>
          </div>
        ) : finished ? (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={onStop} className="h-auto rounded-2xl px-3 py-4 text-lg font-bold">
              <Check className="h-6 w-6" />
              {hi ? "ठीक है" : "Done"}
            </Button>
            <Button variant="outline" onClick={onBack} className="h-auto rounded-2xl border-2 px-3 py-4 text-lg font-bold">
              <ArrowLeft className="h-6 w-6" />
              {hi ? "पीछे" : "Back"}
            </Button>
          </div>
        ) : (
          <Button onClick={onNext} className="h-auto rounded-2xl px-3 py-4 text-lg font-bold">
            {hi ? "मैंने कर लिया — आगे" : "I did it — next"}
            <ArrowRight className="h-6 w-6" />
          </Button>
        )}

        {!needsConfirm && !finished && (
          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" onClick={onRepeat} className="h-auto rounded-2xl border-2 px-2 py-3 text-sm">
              <RotateCcw className="h-4 w-4" />
              {hi ? "फिर बोलिए" : "Say again"}
            </Button>
            <Button variant="outline" onClick={onBack} disabled={index === 0} className="h-auto rounded-2xl border-2 px-2 py-3 text-sm">
              <ArrowLeft className="h-4 w-4" />
              {hi ? "पीछे" : "Back"}
            </Button>
            <Button variant="outline" onClick={onStop} className="h-auto rounded-2xl border-2 px-2 py-3 text-sm">
              <X className="h-4 w-4" />
              {hi ? "रोकें" : "Stop"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

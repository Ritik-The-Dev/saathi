import { Sparkles, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Highlight, BackButton, type ScreenProps } from "./chrome";

/**
 * Fallback screen for tasks Saathi has no built-in walkthrough for (alarm,
 * Wi-Fi, brightness, uninstalling an app…). The AI's plan supplies the app name
 * and the step titles; this screen renders them as a phone that the person can
 * tap through, so the tour still feels like a phone and not like a manual.
 */
export function GenericAppScreen({ step, hi, intent, onTap, onBack }: ScreenProps) {
  const plan = intent.plan;
  const title = plan?.appName ?? (hi ? "फ़ोन" : "Phone");
  const stepTitle = step.hint ? (hi ? step.hint.hi : step.hint.en) : hi ? "यहाँ टैप करें" : "Tap here";
  const index = plan?.steps.findIndex((s) => s.title === stepTitle) ?? -1;

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center gap-1 bg-gradient-primary px-2 py-3 text-primary-foreground">
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold">{title}</span>
          <span className="block truncate text-[10px] opacity-90">{plan?.goalLabel ?? (hi ? "गाइडेड टूर" : "Guided tour")}</span>
        </span>
      </div>

      <div className="mx-2.5 mt-2.5 flex items-start gap-2 rounded-xl bg-accent p-2.5">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-[11px] font-semibold leading-snug text-accent-foreground">
          {hi ? "यह नकली फ़ोन है — असली फ़ोन में आपको यही कदम उठाने हैं।" : "This is a practice phone — you take these same steps on your real phone."}
        </p>
      </div>

      <div className="mt-3 space-y-2 px-2.5">
        {plan?.steps.map((s, i) => {
          const active = i === index;
          const row = (
            <button
              type="button"
              onClick={() => onTap(active ? "generic-primary" : `_step-${i}`)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-left",
                active ? "bg-primary/10" : "bg-card opacity-60",
              )}
            >
              <span
                className={cn(
                  "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                  active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{s.title}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          );
          if (!active) return <div key={i}>{row}</div>;
          return (
            <Highlight key={i} on={step.target === "generic-primary"} label={hi ? "यहाँ टैप करें" : "Tap here"}>
              {row}
            </Highlight>
          );
        })}
        {!plan && (
          <p className="rounded-xl border border-border p-3 text-[12px] text-muted-foreground">
            {hi ? "इस काम के कदम तैयार नहीं हो सके। फिर से पूछिए।" : "The steps for this task could not be prepared. Please ask again."}
          </p>
        )}
      </div>
    </div>
  );
}

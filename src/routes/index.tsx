import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Send, User, Sparkles, Keyboard, RotateCcw, Hand } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { LANGS, advanceCommand, backCommand, confirmationCommand, isHindi, type Intent, type Lang } from "@/lib/intent";
import { guideVars, scriptFor, stepText, type TaskScript } from "@/lib/guide";
import { EverydayTask } from "@/components/everyday-task";
import { GuidePanel } from "@/components/guide-panel";
import { InstallPrompt } from "@/components/install-prompt";
import { PhoneSim } from "@/components/phone/phone-sim";
import { Button } from "@/components/ui/button";
import { understandIntent } from "@/lib/intent.functions";
import { listen, speak, speechSupported } from "@/lib/speech";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Saathi — Just tell your phone what you want" },
      { name: "description", content: "A voice-first assistant that helps elderly people in India do everyday phone tasks — WhatsApp, payments, Settings, photos and music — by speaking in their own language." },
      { property: "og:title", content: "Saathi — Everyday Access for All" },
      { property: "og:description", content: "Don't learn technology. Just tell your technology what you want." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Msg = { role: "user" | "assistant"; text: string };
type Phase = "idle" | "listening" | "thinking";

const EXAMPLES: Record<"hi" | "en", string[]> = {
  hi: [
    "बेटे को मेरी लोकेशन भेजो।",
    "फ़ोन की भाषा हिन्दी कर दो।",
    "अक्षर बड़े कर दो।",
    "दुकान पर 250 रुपये भेजने हैं।",
    "मेरी तस्वीरें दिखाओ।",
    "अलार्म सेट करो सुबह 6 बजे।",
  ],
  en: [
    "Send my location to my son.",
    "Change my phone language to Hindi.",
    "Make the text bigger.",
    "I need to pay 250 rupees at a shop.",
    "Show me my photos.",
    "Set an alarm for 6 in the morning.",
  ],
};

function Index() {
  const [lang, setLang] = useState<Lang>("hi-IN");
  const [phase, setPhase] = useState<Phase>("idle");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [interim, setInterim] = useState("");
  const [intent, setIntent] = useState<Intent | null>(null);
  const [script, setScript] = useState<TaskScript | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [externalDone, setExternalDone] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [showText, setShowText] = useState(false);
  const [micOk, setMicOk] = useState(true);

  const stopRef = useRef<(() => void) | null>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const spokenRef = useRef("");
  const understand = useServerFn(understandIntent);
  const hi = isHindi(lang);

  useEffect(() => {
    setMicOk(speechSupported());
    window.speechSynthesis?.getVoices();
  }, []);
  useEffect(
    () => () => {
      requestRef.current += 1;
      stopRef.current?.();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, interim]);

  // Every new step is spoken once. `startTask` pre-marks the first cue so the
  // opening reply and the first instruction are read as one sentence.
  useEffect(() => {
    if (!script || !intent) return;
    const step = script.steps[stepIndex];
    if (!step) return;
    const text = stepText(step, hi, guideVars(intent, hi));
    if (spokenRef.current === text) return;
    spokenRef.current = text;
    speak(text, lang);
  }, [script, stepIndex, intent, hi, lang]);

  const say = (text: string, spoken: string = text) => {
    setMsgs((m) => [...m, { role: "assistant", text }]);
    speak(spoken, lang);
  };

  const currentStep = script?.steps[stepIndex] ?? null;
  const isConfirm = currentStep?.kind === "confirm";
  const showExternal = !!intent && !script && (intent.goal === "directions" || intent.goal === "search");

  function startTask(res: Intent) {
    const next = scriptFor(res);
    if (!next) return false;
    setIntent(res);
    setScript(next);
    setStepIndex(0);
    setNudge(null);
    setExternalDone(false);
    const first = next.steps[0];
    if (first) {
      const cue = stepText(first, hi, guideVars(res, hi));
      spokenRef.current = cue;
      say(res.reply, `${res.reply} ${cue}`);
    }
    return true;
  }

  function advance() {
    if (!script) return;
    setNudge(null);
    setStepIndex((i) => Math.min(i + 1, script.steps.length - 1));
  }

  function goBack() {
    if (!script) return;
    setNudge(null);
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  function stopGuide() {
    const finished = currentStep?.kind === "done";
    const confirming = currentStep?.kind === "confirm";
    setScript(null);
    setStepIndex(0);
    setNudge(null);
    spokenRef.current = "";
    if (finished) say(hi ? "बहुत बढ़िया! और क्या मदद करूँ?" : "Very good! What else can I help with?");
    else if (confirming) say(hi ? "ठीक है, रद्द कर दिया। कोई असली कार्रवाई नहीं हुई।" : "Okay, cancelled. Nothing real happened.");
    else say(hi ? "ठीक है, रोक दिया। और क्या करें?" : "Okay, stopped. What else would you like?");
  }

  function repeatStep() {
    if (!script || !intent) return;
    const step = script.steps[stepIndex];
    if (!step) return;
    speak(stepText(step, hi, guideVars(intent, hi)), lang);
  }

  /** A tap on the practice phone. Only the glowing element moves the guide on. */
  function handleTap(target: string) {
    if (!script || !intent) return;
    if (target.startsWith("_")) return;
    const step = script.steps[stepIndex];
    if (!step) return;
    if (step.target === target) {
      advance();
      return;
    }
    setNudge(
      step.kind === "confirm"
        ? hi
          ? "पहले नीचे 'हाँ' या 'नहीं' दबाइए।"
          : "First answer 'Yes' or 'No' below."
        : hi
          ? "यह नहीं। जो बटन चमक रहा है उसे दबाइए।"
          : "Not that one. Tap the button that is glowing.",
    );
    speak(hi ? "जो बटन चमक रहा है उसे दबाइए।" : "Tap the button that is glowing.", lang);
  }

  async function handleText(text: string) {
    if (!text.trim()) return;
    const clean = text.trim();

    if (script) {
      const command = confirmationCommand(clean);
      if (isConfirm && command) {
        setMsgs((m) => [...m, { role: "user", text: clean }]);
        if (command === "yes") advance();
        else stopGuide();
        return;
      }
      if (advanceCommand(clean)) {
        setMsgs((m) => [...m, { role: "user", text: clean }]);
        advance();
        return;
      }
      if (backCommand(clean)) {
        setMsgs((m) => [...m, { role: "user", text: clean }]);
        goBack();
        return;
      }
    }

    const request = ++requestRef.current;
    const history = msgs.slice(-8);
    setMsgs((m) => [...m, { role: "user", text: clean }]);
    setNudge(null);
    setPhase("thinking");
    try {
      const pending = intent?.needsClarification ? intent : null;
      const res = await understand({
        data: {
          text: clean.slice(0, 500),
          lang,
          history: history.map((m) => ({ ...m, text: m.text.slice(0, 500) })),
          prevAction: pending?.action ?? null,
          prevGoal: pending?.goal ?? null,
          prevRecipient: pending?.recipient ?? null,
          prevDetails: pending?.details ?? null,
        },
      });
      if (request !== requestRef.current) return;
      setExternalDone(false);
      if (!res.needsClarification && startTask(res)) {
        setPhase("idle");
        return;
      }
      setScript(null);
      setIntent(res);
      say(res.reply);
      setPhase("idle");
    } catch {
      if (request !== requestRef.current) return;
      say(hi ? "माफ़ कीजिए, कुछ गड़बड़ हुई। फिर से बोलिए।" : "Sorry, something went wrong. Please try again.");
      setPhase("idle");
    }
  }

  async function startListening() {
    if (phase === "listening") {
      stopRef.current?.();
      return;
    }
    if (!micOk) {
      setShowText(true);
      return;
    }
    window.speechSynthesis?.cancel();
    setInterim("");
    setPhase("listening");
    try {
      const { promise, stop } = listen(lang, setInterim);
      stopRef.current = stop;
      const text = await promise;
      setInterim("");
      setPhase("idle");
      if (text) await handleText(text);
    } catch (e) {
      setInterim("");
      setPhase("idle");
      if (String(e).includes("not-allowed") || String(e).includes("service")) {
        setMicOk(false);
        setShowText(true);
      }
      say(hi ? "मुझे सुनाई नहीं दिया। आप नीचे लिखकर भी बता सकते हैं।" : "I couldn't hear you. You can also type below.");
    }
  }

  function reset() {
    requestRef.current += 1;
    stopRef.current?.();
    window.speechSynthesis?.cancel();
    setInterim("");
    setPhase("idle");
    setIntent(null);
    setScript(null);
    setStepIndex(0);
    setExternalDone(false);
    setNudge(null);
    setMsgs([]);
    spokenRef.current = "";
  }

  function finishExternal() {
    setExternalDone(true);
    say(hi ? "लिंक तैयार है। Google खोलने के लिए नीचे बटन दबाइए।" : "Your link is ready. Select Open Google below.");
  }

  function cancelExternal() {
    setIntent(null);
    say(hi ? "ठीक है, रद्द कर दिया। और क्या मदद करूँ?" : "Okay, cancelled. What else can I help with?");
  }

  const busy = phase === "thinking";
  const guiding = !!script && !!intent;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 pt-5">
        <div className="flex items-center gap-3">
          <Avatar size="sm" state="idle" />
          <div>
            <p className="font-display text-2xl font-bold leading-none">Saathi</p>
            <p className="text-sm text-muted-foreground">{hi ? "आपका अपना सहायक" : "Your everyday helper"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {msgs.length > 0 && (
            <Button variant="outline" size="icon" onClick={reset} aria-label="Start over" className="h-12 w-12 rounded-full">
              <RotateCcw className="h-5 w-5" />
            </Button>
          )}
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => {
              reset();
              setLang(e.target.value as Lang);
            }}
            className="rounded-full border border-border bg-card px-4 py-3 text-lg font-semibold"
          >
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className={cn("mx-auto grid max-w-6xl gap-6 px-5 py-6", guiding ? "lg:grid-cols-[minmax(0,1fr)_400px]" : "")}>
        <section className={cn("flex flex-col items-center", guiding && "order-2 lg:order-1")}>
          {msgs.length === 0 && (
            <div className="mt-4 text-center">
              <h1 className="font-display text-4xl font-bold sm:text-5xl">
                {hi ? "नमस्ते! मैं आपकी क्या मदद करूँ?" : "Hello! What would you like me to do?"}
              </h1>
              <p className="mt-3 text-xl text-muted-foreground">
                {hi ? "बस बोलिए — ऐप ढूँढने की ज़रूरत नहीं।" : "Just speak. No need to find any app."}
              </p>
            </div>
          )}

          {msgs.length > 0 && (
            <div className="w-full max-w-2xl space-y-4 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-6" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={cn("flex items-end gap-3", m.role === "user" && "flex-row-reverse")}>
                  {m.role === "assistant" ? (
                    <Avatar size="xs" state="idle" />
                  ) : (
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary">
                      <User className="h-5 w-5" />
                    </div>
                  )}
                  <p
                    className={cn(
                      "max-w-[80%] rounded-3xl px-5 py-3 text-xl leading-snug",
                      m.role === "assistant" ? "rounded-bl-md bg-accent text-accent-foreground" : "rounded-br-md bg-primary text-primary-foreground",
                    )}
                  >
                    {m.text}
                  </p>
                </div>
              ))}
              {interim && <p className="text-right text-xl italic text-muted-foreground">“{interim}”</p>}
              {busy && (
                <div className="flex items-center gap-3">
                  <Avatar size="xs" state="thinking" />
                  <span className="flex gap-1.5 rounded-3xl bg-accent px-5 py-4">
                    <Dot d={0} />
                    <Dot d={150} />
                    <Dot d={300} />
                  </span>
                </div>
              )}
              <div ref={chatEnd} />
            </div>
          )}

          {showExternal && intent && (
            <div className="mt-6 w-full max-w-2xl">
              <EverydayTask intent={intent} done={externalDone} hi={hi} onConfirm={finishExternal} onCancel={cancelExternal} />
            </div>
          )}

          <div className="mt-8 flex flex-col items-center">
            <Button
              onClick={startListening}
              disabled={busy}
              aria-label={phase === "listening" ? "Stop listening" : "Tap to speak"}
              className={cn(
                "relative grid h-36 w-36 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 disabled:opacity-60 sm:h-44 sm:w-44 [&_svg]:size-16",
                phase === "listening" && "mic-listening",
              )}
            >
              {phase === "listening" ? <Square className="h-12 w-12" /> : <Mic className="h-16 w-16" />}
            </Button>
            <p className="mt-4 font-display text-2xl font-bold">
              {phase === "listening"
                ? hi
                  ? "सुन रहा हूँ… बोलिए"
                  : "Listening… speak now"
                : busy
                  ? hi
                    ? "समझ रहा हूँ…"
                    : "Understanding…"
                  : hi
                    ? "बोलने के लिए टैप करें"
                    : "Tap to Speak"}
            </p>
            {!micOk && (
              <p className="mt-2 max-w-md text-center text-lg text-muted-foreground">
                {hi ? "इस ब्राउज़र में माइक उपलब्ध नहीं है — नीचे लिखिए।" : "Microphone isn't available here — please type below."}
              </p>
            )}
          </div>

          <div className="mt-6 w-full max-w-2xl">
            {showText || !micOk ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const t = typed;
                  setTyped("");
                  void handleText(t);
                }}
                className="flex gap-2"
              >
                <input
                  aria-label="Your request"
                  maxLength={500}
                  disabled={busy || phase === "listening"}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={hi ? "यहाँ लिखिए…" : "Type here…"}
                  className="min-w-0 flex-1 rounded-2xl border-2 border-border bg-card px-5 py-4 text-xl"
                />
                <Button type="submit" disabled={!typed.trim() || busy || phase === "listening"} aria-label="Send" className="h-auto rounded-2xl px-5">
                  <Send className="h-6 w-6" />
                </Button>
              </form>
            ) : (
              <Button variant="ghost" onClick={() => setShowText(true)} className="mx-auto flex text-lg text-muted-foreground underline-offset-4 hover:underline">
                <Keyboard className="h-5 w-5" />
                {hi ? "लिखकर बताना है?" : "Prefer to type?"}
              </Button>
            )}

            {msgs.length === 0 && (
              <div className="mt-6">
                <p className="mb-3 text-center text-lg text-muted-foreground">{hi ? "आप ऐसे बोल सकते हैं:" : "You can say things like:"}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {EXAMPLES[hi ? "hi" : "en"].map((example) => (
                    <Button
                      key={example}
                      variant="outline"
                      onClick={() => void handleText(example)}
                      className="h-auto justify-start whitespace-normal rounded-2xl px-4 py-3 text-left text-lg hover:border-primary"
                    >
                      “{example}”
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {msgs.length === 0 && <InstallPrompt hi={hi} />}
        </section>

        {guiding && script && intent && (
          <aside className="order-1 flex flex-col items-center gap-3 lg:order-2 lg:sticky lg:top-6 lg:self-start">
            <PhoneSim script={script} stepIndex={stepIndex} intent={intent} lang={lang} onTap={handleTap} onBack={goBack} />
            {nudge && (
              <p role="status" className="flex w-full max-w-[360px] items-center gap-2 rounded-2xl border-2 border-destructive/40 bg-destructive/10 px-3 py-2 text-base font-semibold text-destructive">
                <Hand className="h-5 w-5 shrink-0" />
                {nudge}
              </p>
            )}
            <GuidePanel
              script={script}
              stepIndex={stepIndex}
              hi={hi}
              vars={guideVars(intent, hi)}
              onNext={advance}
              onBack={goBack}
              onRepeat={repeatStep}
              onStop={stopGuide}
            />
          </aside>
        )}
      </div>

      {msgs.length === 0 && (
        <p className="px-5 pb-8 text-center font-display text-lg text-muted-foreground">
          “Don't learn how to use technology. Just tell your technology what you want.”
        </p>
      )}
    </main>
  );
}

function Dot({ d }: { d: number }) {
  return <span className="h-3 w-3 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${d}ms` }} />;
}

function Avatar({ size, state }: { size: "xs" | "sm"; state: "idle" | "thinking" }) {
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-primary text-primary-foreground",
        size === "xs" ? "h-10 w-10" : "h-12 w-12",
        state === "thinking" && "animate-pulse",
      )}
    >
      <Sparkles className={size === "xs" ? "h-5 w-5" : "h-6 w-6"} />
    </div>
  );
}

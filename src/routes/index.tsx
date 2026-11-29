import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Mic, Square, Send, MapPin, Paperclip, ArrowLeft, Camera, FileText, Image as ImageIcon, User, Phone, Check, X, Hand, Sparkles, Keyboard, RotateCcw } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { CONTACTS, LANGS, confirmationCommand, isHindi, type Intent, type Lang, type Recipient } from "@/lib/intent";
import { EverydayTask } from "@/components/everyday-task";
import { Button } from "@/components/ui/button";
import { understandIntent } from "@/lib/intent.functions";
import { listen, speak, speechSupported } from "@/lib/speech";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Saathi — Just tell your phone what you want" },
      { name: "description", content: "A voice-first assistant that helps elderly people in India do everyday phone tasks by speaking in their own language." },
      { property: "og:title", content: "Saathi — Everyday Access for All" },
      { property: "og:description", content: "Don't learn technology. Just tell your technology what you want." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Stage = "idle" | "listening" | "thinking" | "phone-home" | "wa-chats" | "wa-chat" | "wa-attach" | "wa-location" | "confirm" | "done" | "task-confirm" | "task-done";
type Msg = { role: "user" | "assistant"; text: string };

const EXAMPLES = ["Bete ko message bhejo ki main ghar aa gaya.", "Beti ko call karo.", "New Delhi railway station ka raasta batao.", "UPI kya hota hai?", "Search for dal recipe", "Mujhe apni location bete ko bhejni hai."];

function stepLine(stage: Stage, r: Recipient, lang: Lang): string {
  const hi = isHindi(lang);
  const c = CONTACTS[r];
  const L: Partial<Record<Stage, [string, string]>> = {
    "phone-home": ["मैंने WhatsApp को चमका दिया है। उस पर टैप कीजिए।", "I've highlighted WhatsApp. Tap on it to continue."],
    "wa-chats": [`WhatsApp खुल गया। अब आपके ${c.label.hi} की चैट ढूँढते हैं — ${c.name} पर टैप कीजिए।`, `WhatsApp is open. Let's find your ${c.label.en} — tap on ${c.name}.`],
    "wa-chat": [`अब ${c.label.hi} की चैट खुल गई है। नीचे पिन वाला बटन दबाइए।`, `Your ${c.label.en}'s chat is open. Now tap the pin button below.`],
    "wa-attach": ["अब लोकेशन विकल्प चुनते हैं। 'Location' पर टैप कीजिए।", "Now let's choose the location option. Tap 'Location'."],
    "wa-location": ["यह आपकी लोकेशन है। 'Send live location' दबाइए।", "This is your location. Tap 'Send live location'."],
    confirm: [`क्या आप सच में अपनी लोकेशन अपने ${c.label.hi} को भेजना चाहते हैं?`, `Are you sure you want to share your location with your ${c.label.en}?`],
    done: ["प्रैक्टिस पूरी हुई! असली लोकेशन नहीं भेजी गई है।", "Practice completed! No real location was sent."],
  };
  const p = L[stage];
  return p ? (hi ? p[0] : p[1]) : "";
}

function Index() {
  const [lang, setLang] = useState<Lang>("hi-IN");
  const [stage, setStage] = useState<Stage>("idle");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [interim, setInterim] = useState("");
  const [intent, setIntent] = useState<Intent | null>(null);
  const [typed, setTyped] = useState("");
  const [showText, setShowText] = useState(false);
  const [micOk, setMicOk] = useState(true);
  const stopRef = useRef<(() => void) | null>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const requestRef = useRef(0);
  const listeningFrom = useRef<Stage>("idle");
  const understand = useServerFn(understandIntent);
  const hi = isHindi(lang);

  useEffect(() => { setMicOk(speechSupported()); window.speechSynthesis?.getVoices(); }, []);
  useEffect(() => () => { requestRef.current += 1; stopRef.current?.(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, interim]);

  const say = (text: string) => { setMsgs((m) => [...m, { role: "assistant", text }]); speak(text, lang); };

  const go = (s: Stage, r = intent?.recipient) => { setStage(s); if (r) say(stepLine(s, r, lang)); };

  function finishTask() {
    if (!intent || intent.needsClarification) return;
    if (intent.action === "share_location") { go("done"); return; }
    setStage("task-done");
    say(intent.action === "directions" || intent.action === "search"
      ? (hi ? "लिंक तैयार है। Google खोलने के लिए नीचे बटन दबाइए।" : "Your link is ready. Select Open Google below.")
      : (hi ? "प्रैक्टिस पूरी हुई। कोई असली मैसेज या कॉल नहीं किया गया है।" : "Practice completed. No real message or call was made."));
  }

  async function handleText(text: string) {
    if (!text.trim()) return;
    const currentStage = stage === "listening" ? listeningFrom.current : stage;
    const command = confirmationCommand(text);
    if ((currentStage === "confirm" || currentStage === "task-confirm") && command) {
      setMsgs((m) => [...m, { role: "user", text }]);
      if (command === "no") cancel(); else finishTask();
      return;
    }
    if (/^(next|continue|आगे|अगला)(\s.*)?$/i.test(text.trim()) && intent?.action === "share_location") {
      const next: Partial<Record<Stage, Stage>> = { "phone-home": "wa-chats", "wa-chats": "wa-chat", "wa-chat": "wa-attach", "wa-attach": "wa-location", "wa-location": "confirm" };
      const target = next[currentStage];
      if (target) { setMsgs((m) => [...m, { role: "user", text }]); go(target); return; }
    }
    const request = ++requestRef.current;
    const history = msgs.slice(-8);
    setMsgs((m) => [...m, { role: "user", text }]);
    setStage("thinking");
    try {
      const pending = intent?.needsClarification ? intent : null;
      const res = await understand({ data: { text: text.slice(0, 500), lang, history: history.map((m) => ({ ...m, text: m.text.slice(0, 500) })), prevAction: pending?.action ?? null, prevRecipient: pending?.recipient ?? null, prevDetails: pending?.details ?? null } });
      if (request !== requestRef.current) return;
      setIntent(res);
      say(res.reply);
      if (!res.needsClarification && res.action === "share_location" && res.recipient) setStage("phone-home");
      else if (!res.needsClarification && res.app) setStage("task-confirm");
      else setStage("idle");
    } catch {
      if (request !== requestRef.current) return;
      say(hi ? "माफ़ कीजिए, कुछ गड़बड़ हुई। फिर से बोलिए।" : "Sorry, something went wrong. Please try again.");
      setStage("idle");
    }
  }

  async function startListening() {
    if (stage === "listening") { stopRef.current?.(); return; }
    if (!micOk) { setShowText(true); return; }
    window.speechSynthesis?.cancel();
    listeningFrom.current = stage;
    setInterim(""); setStage("listening");
    try {
      const { promise, stop } = listen(lang, setInterim);
      stopRef.current = stop;
      const text = await promise;
      setInterim("");
      if (text) await handleText(text); else setStage(listeningFrom.current);
    } catch (e) {
      setInterim(""); setStage("idle");
      if (String(e).includes("not-allowed") || String(e).includes("service")) { setMicOk(false); setShowText(true); }
      say(hi ? "मुझे सुनाई नहीं दिया। आप नीचे लिखकर भी बता सकते हैं।" : "I couldn't hear you. You can also type below.");
    }
  }

  function reset() { requestRef.current += 1; stopRef.current?.(); window.speechSynthesis?.cancel(); setInterim(""); setStage("idle"); setIntent(null); setMsgs([]); }
  function cancel() { requestRef.current += 1; say(hi ? "ठीक है, रद्द कर दिया। कोई असली कार्रवाई नहीं हुई। और क्या मदद करूँ?" : "Okay, cancelled. No real action was taken. What else can I help with?"); setStage("idle"); setIntent(null); }

  const displayStage = stage === "listening" ? listeningFrom.current : stage;
  const inTask = intent?.action === "share_location" && !["idle", "listening", "thinking", "task-confirm", "task-done"].includes(displayStage);
  const r = intent?.recipient ?? "son";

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
          {msgs.length > 0 && <Button variant="outline" size="icon" onClick={reset} aria-label="Start over" className="h-12 w-12 rounded-full"><RotateCcw className="h-5 w-5" /></Button>}
          <select aria-label="Language" value={lang} onChange={(e) => { reset(); setLang(e.target.value as Lang); }} className="rounded-full border border-border bg-card px-4 py-3 text-lg font-semibold">
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
      </header>

      <div className={cn("mx-auto grid max-w-6xl gap-8 px-5 py-6", inTask ? "lg:grid-cols-[1fr_380px]" : "")}>
        <section className="flex flex-col items-center">
          {msgs.length === 0 && (
            <div className="mt-6 text-center">
              <h1 className="font-display text-4xl font-bold sm:text-5xl">{hi ? "नमस्ते! मैं आपकी क्या मदद करूँ?" : "Hello! What would you like me to do?"}</h1>
              <p className="mt-3 text-xl text-muted-foreground">{hi ? "बस बोलिए, ऐप ढूँढने की ज़रूरत नहीं।" : "Just speak. No need to find any app."}</p>
            </div>
          )}

          {msgs.length > 0 && (
            <div className="w-full max-w-2xl space-y-4 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-6" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={cn("flex items-end gap-3", m.role === "user" && "flex-row-reverse")}>
                  {m.role === "assistant" ? <Avatar size="xs" state="idle" /> : <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary"><User className="h-5 w-5" /></div>}
                  <p className={cn("max-w-[80%] rounded-3xl px-5 py-3 text-xl leading-snug", m.role === "assistant" ? "rounded-bl-md bg-accent text-accent-foreground" : "rounded-br-md bg-primary text-primary-foreground")}>{m.text}</p>
                </div>
              ))}
              {interim && <p className="text-right text-xl italic text-muted-foreground">“{interim}”</p>}
              {stage === "thinking" && <div className="flex items-center gap-3"><Avatar size="xs" state="thinking" /><span className="flex gap-1.5 rounded-3xl bg-accent px-5 py-4"><Dot d={0} /><Dot d={150} /><Dot d={300} /></span></div>}
              <div ref={chatEnd} />
            </div>
          )}

          {intent && (displayStage === "task-confirm" || displayStage === "task-done") && <div className="mt-6 w-full max-w-2xl"><EverydayTask intent={intent} done={displayStage === "task-done"} hi={hi} onConfirm={finishTask} onCancel={cancel} /></div>}

          {displayStage === "confirm" && (
            <div className="mt-6 w-full max-w-2xl rounded-3xl border-2 border-primary bg-card p-6 text-center shadow-soft">
              <MapPin className="mx-auto h-12 w-12 text-primary" />
              <p className="mt-3 font-display text-2xl font-bold">{stepLine("confirm", r, lang)}</p>
              <p className="mt-1 text-lg text-muted-foreground">{CONTACTS[r].name}</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <p className="text-lg text-muted-foreground sm:col-span-2">{hi ? "प्रैक्टिस · असली लोकेशन नहीं भेजी जाएगी" : "Practice · No real location will be sent"}</p>
                <Button onClick={finishTask} className="h-auto whitespace-normal rounded-2xl bg-success px-6 py-5 text-xl font-bold text-success-foreground hover:opacity-90"><Check className="h-7 w-7" />{hi ? "हाँ, लोकेशन भेजें" : "Yes, Send Location"}</Button>
                <Button variant="outline" onClick={cancel} className="h-auto whitespace-normal rounded-2xl border-2 px-6 py-5 text-xl font-bold"><X className="h-7 w-7" />{hi ? "नहीं, रद्द करें" : "No, Cancel"}</Button>
              </div>
            </div>
          )}

          {(
            <div className="mt-10 flex flex-col items-center">
              <Button onClick={startListening} disabled={stage === "thinking"} aria-label={stage === "listening" ? "Stop listening" : "Tap to speak"}
                className={cn("relative grid h-40 w-40 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 disabled:opacity-60 sm:h-48 sm:w-48 [&_svg]:size-20", stage === "listening" && "mic-listening")}>
                {stage === "listening" ? <Square className="h-14 w-14" /> : <Mic className="h-20 w-20" />}
              </Button>
              <p className="mt-5 font-display text-2xl font-bold">
                {stage === "listening" ? (hi ? "सुन रहा हूँ… बोलिए" : "Listening… speak now") : stage === "thinking" ? (hi ? "समझ रहा हूँ…" : "Understanding…") : (hi ? "बोलने के लिए टैप करें" : "Tap to Speak")}
              </p>
              {!micOk && <p className="mt-2 text-lg text-muted-foreground">{hi ? "इस ब्राउज़र में माइक उपलब्ध नहीं है — नीचे लिखिए।" : "Microphone isn't available here — please type below."}</p>}
            </div>
          )}

          {(
            <div className="mt-8 w-full max-w-2xl">
              {(showText || !micOk) ? (
                <form onSubmit={(e) => { e.preventDefault(); const t = typed; setTyped(""); void handleText(t); }} className="flex gap-2">
                  <input aria-label="Your request" maxLength={500} disabled={stage === "thinking" || stage === "listening"} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={hi ? "यहाँ लिखिए…" : "Type here…"} className="min-w-0 flex-1 rounded-2xl border-2 border-border bg-card px-5 py-4 text-xl" />
                  <Button type="submit" disabled={!typed.trim() || stage === "thinking" || stage === "listening"} aria-label="Send" className="h-auto rounded-2xl px-5"><Send className="h-6 w-6" /></Button>
                </form>
              ) : (
                <Button variant="ghost" onClick={() => setShowText(true)} className="mx-auto flex text-lg text-muted-foreground underline-offset-4 hover:underline"><Keyboard className="h-5 w-5" />{hi ? "लिखकर बताना है?" : "Prefer to type?"}</Button>
              )}
              {msgs.length === 0 && (
                <div className="mt-8">
                  <p className="mb-3 text-center text-lg text-muted-foreground">{hi ? "आप ऐसे बोल सकते हैं:" : "You can say things like:"}</p>
                  <div className="grid gap-3">
                    {EXAMPLES.map((e) => <Button variant="outline" key={e} onClick={() => handleText(e)} className="h-auto justify-start whitespace-normal rounded-2xl px-5 py-4 text-left text-xl hover:border-primary">“{e}”</Button>)}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {inTask && (
          <section className="flex justify-center lg:sticky lg:top-6 lg:self-start">
            <PhoneSim stage={displayStage} recipient={r} go={go} hi={hi} />
          </section>
        )}
      </div>

      {msgs.length === 0 && <p className="pb-8 text-center font-display text-lg text-muted-foreground">“Don't learn how to use technology. Just tell your technology what you want.”</p>}
    </main>
  );
}

function Dot({ d }: { d: number }) { return <span className="h-3 w-3 animate-bounce rounded-full bg-primary" style={{ animationDelay: `${d}ms` }} />; }

function Avatar({ size, state }: { size: "xs" | "sm"; state: "idle" | "thinking" }) {
  return <div className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-primary text-primary-foreground", size === "xs" ? "h-10 w-10" : "h-12 w-12", state === "thinking" && "animate-pulse")}><Sparkles className={size === "xs" ? "h-5 w-5" : "h-6 w-6"} /></div>;
}

function Guide({ on, label, children, className }: { on: boolean; label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <div className={cn("rounded-2xl", on && "guide-glow")}>{children}</div>
      {on && <div className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 flex -translate-x-1/2 flex-col items-center"><Hand className="h-8 w-8 rotate-180 animate-bounce text-primary" /><span className="whitespace-nowrap rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">{label}</span></div>}
    </div>
  );
}

const APPS = [
  { n: "Phone", c: "bg-app-blue" }, { n: "Camera", c: "bg-app-gray" }, { n: "Gallery", c: "bg-app-pink" }, { n: "YouTube", c: "bg-app-red" },
  { n: "Maps", c: "bg-app-green" }, { n: "Paytm", c: "bg-app-blue" }, { n: "Settings", c: "bg-app-gray" }, { n: "WhatsApp", c: "bg-wa" },
];

function PhoneSim({ stage, recipient, go, hi }: { stage: Stage; recipient: Recipient; go: (s: Stage) => void; hi: boolean }) {
  const tap = hi ? "यहाँ टैप करें" : "Tap here";
  const c = CONTACTS[recipient];
  const sent = stage === "done";
  const view = stage === "phone-home" ? "home" : stage === "wa-chats" ? "chats" : "chat";
  return (
    <div className="w-[320px] rounded-[2.75rem] border-[10px] border-phone bg-phone p-0 shadow-soft">
      <div className="relative h-[600px] overflow-hidden rounded-[2rem] bg-card">
        <div className="flex justify-between bg-phone px-5 py-1.5 text-xs text-primary-foreground"><span>9:41</span><span>4G ▮▮▮</span></div>
        {view === "home" && (
          <div className="h-full bg-gradient-wall p-5">
            <p className="mt-6 text-center text-5xl font-light text-primary-foreground">9:41</p>
            <div className="mt-14 grid grid-cols-4 gap-x-3 gap-y-10">
              {APPS.map((a) => a.n === "WhatsApp" ? (
                <Guide key={a.n} on label={tap}><button onClick={() => go("wa-chats")} className="flex w-full flex-col items-center gap-1"><span className={cn("grid h-14 w-14 place-items-center rounded-2xl text-primary-foreground", a.c)}><Phone className="h-7 w-7" /></span><span className="text-xs text-primary-foreground">{a.n}</span></button></Guide>
              ) : (
                <div key={a.n} className="flex flex-col items-center gap-1 opacity-60"><span className={cn("h-14 w-14 rounded-2xl", a.c)} /><span className="text-xs text-primary-foreground">{a.n}</span></div>
              ))}
            </div>
          </div>
        )}
        {view === "chats" && (
          <div>
            <div className="bg-wa px-4 py-4 text-lg font-bold text-primary-foreground">WhatsApp</div>
            {(Object.keys(CONTACTS) as Recipient[]).map((k) => {
              const row = <button onClick={() => k === recipient && go("wa-chat")} className="flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left"><span className="grid h-11 w-11 place-items-center rounded-full bg-secondary"><User className="h-5 w-5" /></span><span><span className="block font-semibold">{CONTACTS[k].name}</span><span className="text-sm text-muted-foreground">{hi ? "ठीक है" : "Okay"}</span></span></button>;
              return k === recipient ? <Guide key={k} on label={tap} className="z-10">{row}</Guide> : <div key={k} className="opacity-60">{row}</div>;
            })}
          </div>
        )}
        {view === "chat" && (
          <div className="flex h-[calc(100%-28px)] flex-col">
            <div className="flex items-center gap-3 bg-wa px-3 py-3 text-primary-foreground"><ArrowLeft className="h-5 w-5" /><span className="grid h-9 w-9 place-items-center rounded-full bg-primary-foreground/20"><User className="h-4 w-4" /></span><span className="font-semibold">{c.name}</span></div>
            <div className="flex-1 space-y-2 overflow-hidden bg-wa-bg p-3">
              <p className="w-fit max-w-[75%] rounded-xl bg-card px-3 py-2 text-sm">{hi ? "पापा, घर पहुँच गए?" : "Papa, did you reach home?"}</p>
              {stage === "wa-location" && <LocationCard />}
              {sent && <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-wa-out p-1.5"><LocationCard compact /><p className="px-1 text-right text-xs text-muted-foreground">✓✓ {hi ? "भेजा गया" : "Sent"}</p></div>}
            </div>
            {stage === "wa-attach" && (
              <div className="grid grid-cols-3 gap-4 border-t border-border bg-card p-4">
                {[{ n: "Document", I: FileText }, { n: "Camera", I: Camera }, { n: "Gallery", I: ImageIcon }].map(({ n, I }) => <div key={n} className="flex flex-col items-center gap-1 opacity-50"><span className="grid h-12 w-12 place-items-center rounded-full bg-secondary"><I className="h-5 w-5" /></span><span className="text-xs">{n}</span></div>)}
                <Guide on label={tap} className="col-start-2"><button onClick={() => go("wa-location")} className="flex w-full flex-col items-center gap-1"><span className="grid h-12 w-12 place-items-center rounded-full bg-wa text-primary-foreground"><MapPin className="h-6 w-6" /></span><span className="text-xs font-bold">Location</span></button></Guide>
              </div>
            )}
            {stage === "wa-location" && (
              <div className="border-t border-border bg-card p-3 pb-14">
                <Guide on label={tap}><button onClick={() => go("confirm")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-wa py-3 font-bold text-primary-foreground"><MapPin className="h-5 w-5" />Send live location</button></Guide>
              </div>
            )}
            {(stage === "wa-chat" || stage === "confirm" || sent) && (
              <div className="flex items-center gap-2 bg-wa-bg p-2 pb-4">
                <div className="flex flex-1 items-center gap-2 rounded-full bg-card px-3 py-2 text-sm text-muted-foreground">
                  <span className="flex-1">Message</span>
                  {stage === "wa-chat" ? <Guide on label={tap}><button aria-label="Attach" onClick={() => go("wa-attach")} className="p-1"><Paperclip className="h-5 w-5 text-foreground" /></button></Guide> : <Paperclip className="h-5 w-5" />}
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-wa text-primary-foreground"><Mic className="h-5 w-5" /></span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LocationCard({ compact }: { compact?: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-lg bg-card", compact ? "w-52" : "w-full")}>
      <div className="map-bg relative h-28"><MapPin className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-full fill-destructive text-destructive" /><span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-app-blue/60" /></div>
      <div className="p-2 text-xs"><p className="font-bold">Live location</p><p className="text-muted-foreground">Sector 21, Dwarka, New Delhi (simulated)</p></div>
    </div>
  );
}

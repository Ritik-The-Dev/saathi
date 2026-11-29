import { Check, Phone, Send, MapPin, Search, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CONTACTS, taskLink, type Intent } from "@/lib/intent";

export function EverydayTask({ intent, done, hi, onConfirm, onCancel }: { intent: Intent; done: boolean; hi: boolean; onConfirm: () => void; onCancel: () => void }) {
  const Icon = intent.action === "call" ? Phone : intent.action === "send_message" ? Send : intent.action === "directions" ? MapPin : Search;
  const title = intent.action === "call" ? (hi ? "परिवार को कॉल" : "Call family") : intent.action === "send_message" ? (hi ? "आपका मैसेज" : "Your message") : intent.action === "directions" ? (hi ? "आपका रास्ता" : "Your directions") : (hi ? "आपकी खोज" : "Your search");
  const link = taskLink(intent);
  return (
    <section className="w-full max-w-2xl border-y border-border py-6" aria-label="Task preview">
      <div className="flex items-center gap-3"><Icon className="h-8 w-8 text-primary" /><h2 className="font-display text-2xl font-bold">{title}</h2></div>
      {intent.recipient && <p className="mt-3 text-xl font-semibold">{CONTACTS[intent.recipient].name}</p>}
      {intent.details && <p className="mt-3 break-words whitespace-pre-wrap border-l-4 border-primary pl-4 text-xl">{intent.details}</p>}
      <p className="mt-4 text-lg text-muted-foreground">{link ? (hi ? "Google की वेबसाइट खुलेगी; नतीजे वहाँ दिखेंगे।" : "Google will open; results appear on its website.") : (hi ? "प्रैक्टिस फोन · कोई असली मैसेज या कॉल नहीं होगा।" : "Practice phone · No real message or call will be made.")}</p>
      {done ? (
        <div className="mt-5 flex items-center gap-2 text-xl font-semibold text-success"><Check />{link ? (hi ? "लिंक तैयार है" : "Link ready") : (hi ? "प्रैक्टिस पूरी हुई" : "Practice completed")}</div>
      ) : <p className="mt-5 text-xl font-semibold">{hi ? "क्या आगे बढ़ें?" : "Shall we continue?"}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {!done && <Button onClick={onConfirm} className="h-auto whitespace-normal px-5 py-4 text-xl"><Check />{hi ? "हाँ, आगे बढ़ें" : "Yes, continue"}</Button>}
        {done && link && <Button asChild className="h-auto whitespace-normal px-5 py-4 text-xl"><a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink />{hi ? "Google खोलें" : "Open Google"}</a></Button>}
        {!done && <Button variant="outline" onClick={onCancel} className="h-auto px-5 py-4 text-xl"><X />{hi ? "रद्द करें" : "Cancel"}</Button>}
      </div>
    </section>
  );
}
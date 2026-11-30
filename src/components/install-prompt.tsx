import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isIos, isStandalone, registerServiceWorker, type InstallEvent } from "@/lib/pwa";

const DISMISS_KEY = "saathi:install-dismissed";

/**
 * "Install on your phone" card.
 *
 * Android/Chrome gives us a real install prompt; iPhone has no such event, so we
 * show the two taps Safari needs instead of pretending a button exists.
 */
export function InstallPrompt({ hi }: { hi: boolean }) {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(true);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    registerServiceWorker();
    setInstalled(isStandalone());
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || dismissed) return null;

  const ios = isIos();
  // Nothing to offer on desktop browsers that cannot install.
  if (!event && !ios) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode */
    }
  };

  return (
    <section className="mt-6 w-full max-w-2xl rounded-3xl border-2 border-primary/40 bg-card p-4 text-left shadow-soft">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground">
          <Smartphone className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold leading-snug">
            {hi ? "Saathi को फ़ोन में इंस्टॉल करें" : "Install Saathi on your phone"}
          </p>
          <p className="mt-1 text-base leading-snug text-muted-foreground">
            {ios
              ? hi
                ? "Safari में नीचे शेयर बटन दबाइए, फिर 'Add to Home Screen' चुनिए।"
                : "In Safari tap the Share button below, then choose 'Add to Home Screen'."
              : hi
                ? "फ़ोन की स्क्रीन पर Saathi का आइकन बन जाएगा। ब्राउज़र खोलने की ज़रूरत नहीं।"
                : "Saathi gets its own icon on your phone. No need to open a browser."}
          </p>
        </div>
        <button type="button" onClick={dismiss} aria-label={hi ? "बंद करें" : "Dismiss"} className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-secondary">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {ios ? (
          <span className="flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-base font-semibold">
            <Share className="h-5 w-5" />
            {hi ? "शेयर → Add to Home Screen" : "Share → Add to Home Screen"}
          </span>
        ) : (
          <Button
            onClick={() => {
              void event?.prompt();
              void event?.userChoice.then((choice) => {
                if (choice.outcome === "accepted") setInstalled(true);
                else dismiss();
              });
            }}
            className="h-auto rounded-2xl px-5 py-3 text-lg font-bold"
          >
            <Download className="h-5 w-5" />
            {hi ? "इंस्टॉल करें" : "Install"}
          </Button>
        )}
        <Button variant="outline" onClick={dismiss} className="h-auto rounded-2xl border-2 px-5 py-3 text-lg">
          {hi ? "बाद में" : "Later"}
        </Button>
      </div>
    </section>
  );
}

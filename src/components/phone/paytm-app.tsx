import { ScanLine, Wallet, Smartphone, Zap, ReceiptText, ShieldAlert, Check, Delete } from "lucide-react";
import { PAYTM_MERCHANT, PAYTM_TARGETS } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { Highlight, Row, BackButton, type ScreenProps } from "./chrome";

const TINT = "bg-app-blue";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

function Keypad({ onKey }: { onKey: () => void }) {
  return (
    <div className="grid grid-cols-3 gap-1 px-6 pb-3">
      {KEYS.map((k, i) =>
        k === "" ? (
          <span key={i} />
        ) : (
          <button
            key={i}
            type="button"
            onClick={onKey}
            className="rounded-lg py-2 text-lg font-semibold text-foreground active:bg-secondary"
          >
            {k === "⌫" ? <Delete className="mx-auto h-4 w-4" /> : k}
          </button>
        ),
      )}
    </div>
  );
}

export function PaytmHomeScreen({ step, hi, onTap }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className={cn("px-3 py-3 text-primary-foreground", TINT)}>
        <p className="text-[11px] opacity-90">{hi ? "पेटीएम बैलेंस (नमूना)" : "Paytm balance (sample)"}</p>
        <p className="text-2xl font-bold">₹1,240</p>
      </div>

      <div className="p-3">
        <Highlight on={step.target === PAYTM_TARGETS.scan} label={hi ? "यहाँ टैप करें" : "Tap here"}>
          <button
            type="button"
            onClick={() => onTap(PAYTM_TARGETS.scan)}
            className="flex w-full items-center gap-3 rounded-2xl bg-primary px-4 py-3 text-left text-primary-foreground shadow"
          >
            <ScanLine className="h-7 w-7" />
            <span>
              <span className="block text-sm font-bold">{hi ? "कोई भी QR स्कैन करें" : "Scan any QR"}</span>
              <span className="block text-[10px] opacity-90">{hi ? "दुकान पर भुगतान करने के लिए" : "Pay at a shop"}</span>
            </span>
          </button>
        </Highlight>
      </div>

      <div className="grid grid-cols-3 gap-2 px-3 pb-3 text-center">
        {[
          { I: Smartphone, hi: "मोबाइल पर भेजें", en: "To mobile", id: "paytm-to-mobile" },
          { I: Zap, hi: "रिचार्ज", en: "Recharge", id: "paytm-recharge" },
          { I: ReceiptText, hi: "बिल", en: "Bills", id: "paytm-bills" },
        ].map(({ I, hi: h, en, id }) => (
          <button key={id} type="button" onClick={() => onTap(id)} className="rounded-xl bg-secondary px-1 py-2.5 opacity-70">
            <I className="mx-auto h-5 w-5" />
            <span className="mt-1 block text-[10px] font-semibold">{hi ? h : en}</span>
          </button>
        ))}
      </div>

      <Row icon={<Wallet className="h-4 w-4" />} label={hi ? "बैंक और UPI" : "Bank & UPI"} onClick={() => onTap("_bank")} />
      <Row icon={<ReceiptText className="h-4 w-4" />} label={hi ? "पिछला भुगतान" : "Payment history"} onClick={() => onTap("_history")} />

      <p className="mt-auto px-3 py-2 text-[10px] leading-snug text-muted-foreground">
        {hi ? "प्रैक्टिस ऐप — कोई असली पैसा नहीं जाएगा।" : "Practice app — no real money moves."}
      </p>
    </div>
  );
}

export function PaytmScanScreen({ step, hi, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-phone">
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-primary-foreground">
        <span className="flex min-w-0 items-center gap-1">
          <BackButton onBack={onBack} className="text-primary-foreground" />
          <span className="truncate text-sm font-bold">{hi ? "QR स्कैन करें" : "Scan QR"}</span>
        </span>
        <span className="shrink-0 rounded-full bg-primary-foreground/15 px-2 py-0.5 text-[10px]">{hi ? "कैमरा" : "Camera"}</span>
      </div>

      <div className="relative mx-4 mt-2 grid aspect-square place-items-center rounded-2xl bg-primary-foreground/10">
        <div className="grid grid-cols-5 gap-1 opacity-60">
          {Array.from({ length: 25 }).map((_, i) => (
            <span key={i} className={cn("h-3 w-3 rounded-[2px]", (i * 7) % 3 === 0 ? "bg-primary-foreground" : "bg-primary-foreground/25")} />
          ))}
        </div>
        <span className="pointer-events-none absolute inset-6 rounded-xl border-2 border-primary" />
        <span className="absolute inset-x-6 top-1/2 h-0.5 animate-pulse bg-primary" />
      </div>

      <p className="mt-3 text-center text-[11px] text-primary-foreground/80">
        {hi ? "QR कोड को फ़्रेम के अंदर रखिए" : "Keep the QR code inside the frame"}
      </p>

      <div className="mt-auto rounded-t-2xl bg-card p-3">
        <Highlight on={step.target === PAYTM_TARGETS.scanned} label={hi ? "दुकान देखें" : "Check shop"}>
          <button type="button" onClick={() => onTap(PAYTM_TARGETS.scanned)} className="flex w-full items-center gap-3 rounded-xl bg-secondary p-2.5 text-left">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-app-blue text-primary-foreground">
              <Check className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{PAYTM_MERCHANT.name}</span>
              <span className="block truncate text-[10px] text-muted-foreground">{PAYTM_MERCHANT.upi}</span>
            </span>
            <span className="text-lg text-muted-foreground">›</span>
          </button>
        </Highlight>
        <p className="mt-2 text-[10px] leading-snug text-muted-foreground">
          {hi ? "नाम न पहचानें तो भुगतान न करें।" : "If you do not recognise the name, do not pay."}
        </p>
      </div>
    </div>
  );
}

export function PaytmAmountScreen({ step, hi, vars, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className={cn("flex items-center gap-1 px-3 py-2.5 text-primary-foreground", TINT)}>
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{PAYTM_MERCHANT.name}</span>
      </div>

      <div className="px-4 pt-4 text-center">
        <p className="text-[11px] text-muted-foreground">{hi ? "भेजने की रकम" : "Amount to pay"}</p>
        <p className="mt-1 text-4xl font-bold text-foreground">₹{vars.amount}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">{PAYTM_MERCHANT.upi}</p>
      </div>

      <div className="mx-4 mt-3 rounded-xl bg-secondary px-3 py-2 text-[11px] text-muted-foreground">
        {hi ? "नोट: किराना का सामान" : "Note: grocery"}
      </div>

      <div className="mt-auto">
        <Keypad onKey={() => onTap("_key")} />
        <div className="px-4 pb-4">
          <Highlight on={step.target === PAYTM_TARGETS.pay} label={hi ? "यहाँ टैप करें" : "Tap here"} side="top">
            <button
              type="button"
              onClick={() => onTap(PAYTM_TARGETS.pay)}
              className="w-full rounded-xl bg-app-blue py-3 text-base font-bold text-primary-foreground shadow"
            >
              {hi ? `₹${vars.amount} भेजें` : `Pay ₹${vars.amount}`}
            </button>
          </Highlight>
        </div>
      </div>
    </div>
  );
}

export function PaytmPinScreen({ step, hi, vars, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className={cn("flex items-center gap-1 px-3 py-2.5 text-primary-foreground", TINT)}>
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{hi ? "UPI पिन डालिए" : "Enter UPI PIN"}</span>
      </div>

      <div className="px-4 pt-3 text-center">
        <p className="text-sm font-bold text-foreground">
          ₹{vars.amount} → {PAYTM_MERCHANT.name}
        </p>
        <div className="mt-3 flex justify-center gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className={cn("h-3 w-3 rounded-full", i < 4 ? "bg-app-blue" : "bg-secondary")} />
          ))}
        </div>
      </div>

      <div className="mx-3 mt-3 flex items-start gap-2 rounded-xl border-2 border-destructive/40 bg-destructive/10 p-2.5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <p className="text-[10px] font-semibold leading-snug text-destructive">
          {hi
            ? "पिन किसी को न बताइए। बैंक कभी फ़ोन पर पिन या OTP नहीं माँगता।"
            : "Never share your PIN. A bank never asks for a PIN or OTP on a call."}
        </p>
      </div>

      <div className="mt-auto">
        <Keypad onKey={() => onTap("_key")} />
        <div className="px-4 pb-4">
          <Highlight on={step.target === PAYTM_TARGETS.pin} label={hi ? "यहाँ टैप करें" : "Tap here"} side="top">
            <button
              type="button"
              onClick={() => onTap(PAYTM_TARGETS.pin)}
              className="w-full rounded-xl bg-success py-3 text-base font-bold text-success-foreground shadow"
            >
              {hi ? "पिन से भुगतान करें" : "Pay with PIN"}
            </button>
          </Highlight>
        </div>
      </div>
    </div>
  );
}

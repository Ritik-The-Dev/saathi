# Saathi — Everyday Access for All

Voice-first everyday assistant for India. Speak in Hindi, English or Hinglish and Saathi walks you through **any task on your phone** — not just WhatsApp. It asks for missing details and accepts spoken confirmation ("हाँ" / "yes") or cancellation ("नहीं" / "no").

- Every task is a guided walkthrough on a practice phone: the next element glows, and the instruction is spoken aloud. Say "आगे" / "next" or "पीछे" / "back", or use the phone's own back arrow.
- Built-in walkthroughs: send a WhatsApp message, share live location, make a call, change phone language, change font size, pay a shop by QR/UPI, browse photos, play music.
- Other phone tasks (alarm, Wi-Fi, Bluetooth, brightness, torch, screenshot, volume) work offline from built-in plans, and any other request is planned by the AI into the same step-by-step screen.
- The phone, its apps and its money are simulations and say so on screen. Nothing is really sent, dialled, paid or changed on your device.
- Directions and search prepare a Google link after confirmation; select Open Google to view real results externally.
- General questions receive AI answers from Google Gemini (free tier), including technology help, translation and safe everyday guidance.
- Without a Gemini key, keyword matching still runs the guided flows and the built-in walkthroughs; general answers are unavailable.

## AI model

Intent understanding runs server-side against the free-tier Gemini API (no SDK, no gateway). Get a key from [Google AI Studio](https://aistudio.google.com/apikey) and put it in `.env`:

```sh
cp .env.example .env    # then paste the key
```

- Default model: `gemini-3.5-flash-lite` (free tier, fastest). If it is unavailable, Saathi retries `gemini-3.6-flash`, then `gemini-3.8-flash`.
- Override with `GEMINI_MODEL=...`.
- Every failure (missing key, quota, timeout, malformed JSON) falls back to the built-in rule matcher, so the app never breaks.
- The key is read only in `src/lib/gemini.ts`, which is imported by the server function — never by browser code.

## Run with one command (Docker)

```sh
docker compose up --build
```

Open http://localhost:8080 in Chrome (needed for speech recognition). Allow microphone access.

Optional: `GEMINI_API_KEY=... docker compose up --build` enables AI intent understanding; otherwise keyword matching is used.

## Run locally

```sh
bun install && bun run dev
```

Open http://localhost:8080 in Chrome (needed for speech recognition).

## Install on a phone (PWA)

Saathi is installable and runs full-screen without a browser bar.

- Android / Chrome: open the site, then menu → **Add to Home screen** → **Install**.
- iPhone / Safari: open the site, then Share → **Add to Home Screen**.
- The app also shows its own "install" card on the home screen when the browser supports it.

`public/manifest.webmanifest` describes the app, and `public/sw.js` is a network-first service worker: guidance always comes from the network when possible, with the last good copy as an offline fallback (dev-server and server-function traffic is never cached).

App icons are real PNGs generated without any dependency:

```sh
node scripts/generate-icons.mjs
```

Re-run it after changing `public/icons/*.png`.

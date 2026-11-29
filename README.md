# Saathi — Everyday Access for All

Voice-first everyday assistant for India. Speak in Hindi, English or Hinglish to ask questions, learn, get everyday advice, prepare a family message, practise a call, find directions or search the web. Saathi asks for missing details and accepts spoken confirmation ("हाँ" / "yes") or cancellation ("नहीं" / "no").

- Messages and family calls use clearly labelled practice flows; nothing is actually sent or dialled.
- Location sharing retains its guided simulated phone flow. Say "आगे" / "next" to advance, then confirm.
- Directions and search prepare a Google link after confirmation; select Open Google to view real results externally.
- General questions receive AI answers, including technology help, translation and safe everyday guidance. Saathi cannot pay, book, change device settings, access accounts or schedule background reminders.
- Without AI access, keyword matching supports the guided task flows, but general answers are unavailable.

## Run with one command (Docker)

```sh
docker compose up --build
```

Open http://localhost:8080 in Chrome (needed for speech recognition). Allow microphone access.

Optional: `LOVABLE_API_KEY=... docker compose up --build` enables AI intent understanding; otherwise keyword matching is used.

## Run locally

```sh
bun install && bun run dev
```

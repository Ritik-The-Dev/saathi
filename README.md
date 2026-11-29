# Saathi — Everyday Access for All

Voice-first assistant for India. Speak in Hindi, English or Hinglish ("Mujhe apni location bete ko bhejni hai") and Saathi understands the intent, highlights each step on a simulated phone (WhatsApp → chat → attach → location), asks for confirmation, and completes the task.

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

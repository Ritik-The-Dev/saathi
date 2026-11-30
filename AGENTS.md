# Saathi — working notes

- Keep everyday task classification and safe external links in the shared intent module, with guided UI separated from AI inference, so offline fallback and voice confirmation use the same task contract.
- Treat family messaging, calls and location sharing as explicit simulations; external search and directions use user-confirmed links, so the web prototype never claims device actions it cannot execute.

## AI

- Intent understanding calls Google Gemini (free tier) from the `understandIntent` server function through `src/lib/gemini.ts`. There is no vendor gateway.
- Keep `GEMINI_API_KEY` server-side. Never import `src/lib/gemini.ts` from a component, and never expose the key through a `VITE_` variable.
- Any AI failure (no key, quota, timeout, bad JSON) must fall back to `ruleIntent`, so the app still works offline.
- Gemini's structured-output schema lives in `gemini.ts` (`INTENT_SCHEMA`); update it together with the Zod schema in `intent.functions.ts`.

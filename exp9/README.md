# Exp 9 — StudyMate AI (OpenAI / Gemini text generation)

Kritarth Sharma · B.Tech CSE, JECRC University

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp9
npm install
copy .env.example .env      # then paste your GEMINI_API_KEY or OPENAI_API_KEY into .env
npm start
```

Open http://localhost:4009

- **No key?** The app runs in **demo mode** (template answers) so it can always be demonstrated.
- **Gemini key (free tier):** https://aistudio.google.com/apikey → `GEMINI_API_KEY=...`
- **OpenAI key:** https://platform.openai.com/api-keys → `OPENAI_API_KEY=...`
- Default models: `gemini-3.8-flash`, `gpt-5.4-mini` (change with `GEMINI_MODEL` / `OPENAI_MODEL`).
- Restart `npm start` after editing `.env`. The header shows "Live · Gemini" when a key is active.

## How it works

```
Browser (public/app.js) ── POST /api/generate {prompt, mode, level, length, provider}
   ▼
Express (server.js) ── validate input · rate limit 15/min/IP
   ▼
lib/modes.js  → system prompt for the chosen mode + level + length
lib/ai.js     → fetch() to OpenAI Chat Completions or Gemini generateContent
                (key from .env, 45 s timeout, readable errors) — or demo template
   ▼
{ text, provider, model, demo, ms }  → rendered as safe Markdown in the browser
```

Modes: **Explain**, **Summarize**, **Quiz** (MCQs), **Flashcards**, **Fix grammar**.
Levels: beginner · intermediate · exam revision. Lengths: short · medium · long.

## API

| Method | Route | Result |
|---|---|---|
| GET | /api/config | active provider, which providers have keys, models (never the keys) |
| POST | /api/generate | 200 `{ text, provider, model, demo, ms }` · 400 validation · 429 rate limit · 502/504 provider error |

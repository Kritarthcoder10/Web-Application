# Exp 10 — JU Assist: AI chatbot for the JECRC University website

Kritarth Sharma · B.Tech CSE, JECRC University

A helpdesk page with a floating chatbot ("JU Assist") that answers questions about
**JECRC University, Jaipur**, powered by Gemini or OpenAI.

> **Unofficial student lab project** — not the university's official website or chatbot.
> All facts in `lib/kb.js` were taken from the official site **jecrcuniversity.edu.in on 1 Dec 2026**
> (FAQ, Contact Us, Admission instructions, Placements pages) and every answer links to its source page.
> Facts change: update `lib/kb.js` before a demo and always confirm on the official website.

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp10
npm install
copy .env.example .env      # optional: add GEMINI_API_KEY or OPENAI_API_KEY
npm start
```

Open http://localhost:4010 and click the 💬 button (bottom-right) or "Ask JU Assist".

- **With a key:** natural answers from the model, grounded in the college facts.
- **Without a key:** demo mode — answers are picked from the FAQ by keyword matching.

## How it works

```
chat widget (public/app.js)  ── POST /api/chat { message, sessionId }
        ▼
server.js  ── validate (1–500 chars) · rate limit 20/min/IP
        │      session memory: last 12 messages per sessionId (forgotten after 30 min idle)
        ▼
system prompt = persona "JU Assist" + rules + ALL facts (with source links) from lib/kb.js
        ▼
lib/ai.js → Gemini / OpenAI (history + new message)   — or demo keyword search in kb.js
        ▼
{ reply, sessionId, provider, demo }  → bubble with safe Markdown
```

**Grounding:** the model is told to answer only from `lib/kb.js`, to end with "Source: <official link>",
and to send users to the official website / helpline 1800-120-5616 when the answer is not there —
so it does not invent fees, dates or rankings. Items not on the official pages used (NAAC grade,
mess details, scholarship amounts) are answered honestly as "not available here". Edit `lib/kb.js` to
change what the bot knows.

## API

| Method | Route | Result |
|---|---|---|
| GET | /api/chat/config | bot name, active provider, demo flag, suggestion chips |
| POST | /api/chat | 200 `{ reply, sessionId, provider, demo, ms, remembered }` · 400 · 429 |
| DELETE | /api/chat/:sessionId | 204 — forget the conversation |

## Widget features
Launcher button, greeting, suggestion chips, typing indicator, timestamps, Enter to send
(Shift+Enter for a new line), auto-growing input, reset (↺), Esc to close, chat kept on page
reload (sessionStorage), demo/live status in the header, mobile full-width layout.

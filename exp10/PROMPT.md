# Exp 10 — AI Prompt Used

Build an AI helpdesk chatbot that answers questions about JECRC University, Jaipur, using
Express.js and the Gemini / OpenAI APIs (reuse the provider module from Exp 9). It is an
UNOFFICIAL student project, so the page and the bot must say so clearly.

KNOWLEDGE BASE (lib/kb.js)
- Collect facts ONLY from the official website (FAQ, Contact Us, admission instructions,
  placements pages), note the date checked, and keep the source URL with every fact.
- 12 entries: about & recognition, schools & programmes, admission status 2026-27, how to apply,
  entrance exams, fees & instalments, hostel, location & transport, placements 2025-26,
  facilities & clubs, scholarships, contact.
- Do not fill gaps with guesses (e.g. NAAC grade, mess details) — mark them as "not stated".

PERSONA / SYSTEM PROMPT
"You are JU Assist, a friendly helpdesk assistant for JECRC University, part of an
unofficial student project. Answer ONLY from the FACTS below and end with 'Source: <link>'.
If the answer is not there, say so and point to the official website and helpline. Never invent dates, fees or numbers. Keep answers under 90 words, use bullets for
lists and bold for key numbers. Use earlier messages for follow-ups like 'and for MBA?'.
Politely decline unrelated topics." + all facts appended.

API
- POST /api/chat { message, sessionId? } → { reply, sessionId, provider, demo }
- DELETE /api/chat/:sessionId → 204 (reset)
- GET /api/chat/config → provider, demo flag, suggestion chips
- Keep the last 12 messages per session in memory (30-minute idle timeout) and send them as
  history so follow-up questions work.
- Validate: message 1–500 chars → 400; rate limit 20 messages/minute/IP → 429.
- No API key → demo mode: keyword search over the knowledge base, greeting/thanks replies,
  follow-up detection ("and…", "what about…"), source link under every answer, and an honest
  "I don't have that — check the official website" answer for anything else.

UI
- Sticky student bar "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 10".
- A landing page (hero, schools, admission steps, campus, contact) with an "Unofficial student project" notice bar and no university logo.
- Floating chat widget: launcher with unread dot, header with avatar + live/demo status,
  reset and close buttons, user/bot bubbles with time, typing indicator, suggestion chips,
  auto-growing input (Enter sends), disclaimer line, Esc closes, chat kept in sessionStorage,
  full-width on phones. Bot text rendered as safe Markdown (HTML escaped first).
- Warm UI matching the earlier experiments.

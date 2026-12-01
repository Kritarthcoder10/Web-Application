# Exp 9 — AI Prompt Used

Integrate the OpenAI and Google Gemini APIs into a web application called "StudyMate AI",
a study assistant for engineering students.

SERVER (Node.js + Express, no SDKs — native fetch)
- Shared provider module (lib/ai.js):
  * openai → POST https://api.openai.com/v1/chat/completions (model from OPENAI_MODEL, default gpt-5.4-mini)
  * gemini → POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent
             with systemInstruction + contents (model from GEMINI_MODEL, default gemini-3.8-flash)
  * demo   → local template answer when no key is configured
- Choose the provider: explicit request → AI_PROVIDER env → whichever key exists → demo.
- 45-second timeout; turn provider errors (bad key, quota/429, unknown model, timeout) into
  short readable messages; never send API keys to the browser.

ROUTE — POST /api/generate { prompt, mode, level, length, provider }
- Modes, each with its own system prompt:
  explain     definition, how it works in steps, one analogy, example, 3 "remember" bullets
  summarize   2–3 sentence summary, 5–7 key points keeping every fact, one-line revision
  quiz        5 MCQs with options A–D and the answer + one-line reason
  flashcards  6 cards as "Front / Back"
  grammar     corrected text + what changed
- Level (beginner | intermediate | exam) and length (short | medium | long) change the prompt.
- Validate: prompt 3–4000 chars, mode/level/length/provider whitelisted → 400 with details.
- Rate limit 15 requests per minute per IP.
- GET /api/config → active provider + which providers have keys (no secrets).

UI
- Sticky student bar "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 9".
- Mode buttons, prompt box with counter and example chips, level / length / provider selects
  (providers without a key are disabled), Ctrl+Enter to generate, loading skeleton,
  result rendered as Markdown safely (escape HTML first), provider / model / time tags,
  copy button and an in-session history list.
- Warm UI matching the earlier experiments; works without any API key (demo mode).

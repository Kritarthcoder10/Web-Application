# Exp 11 — PostCraft (AI content generator)

Kritarth Sharma · B.Tech CSE, JECRC University

Generate **blog posts, emails, LinkedIn posts, Instagram captions, X threads and event notices**
with Gemini or OpenAI, preview them like the real platform, refine, edit, copy and download.

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp11
npm install
copy .env.example .env      # optional: add GEMINI_API_KEY or OPENAI_API_KEY
npm start
```

Open http://localhost:4011 — without a key it runs in demo mode (template content, English only).

## Features
- 6 content types, each with its own format guide (e.g. X: numbered tweets ≤ 280 chars; Instagram: caption + 8–12 hashtags; Email: Subject line + sign-off).
- Tone (professional · friendly · casual · persuasive · formal), length (short · medium · long),
  language (English · Hinglish · Hindi), audience and key points.
- Platform-style preview with the author name, word / character count, reading time (blog)
  and a platform limit meter (LinkedIn 3000, Instagram 2200, X 280 per tweet).
- **Refine with AI:** shorter · more formal · catchier hook · add emojis · simpler — plus Undo.
- Edit tab (changes update the preview and counts), Copy, Download `.md` / `.txt`.

## API

| Method | Route | Body / result |
|---|---|---|
| GET | /api/content/config | types (with limits), tones, lengths, languages, refines, active provider |
| POST | /api/content | `{ type, topic, audience?, tone, length, language, keyPoints?, refine?: { action, text } }` → `{ text, provider, model, demo, ms, limit }` · 400 · 429 (15/min) |

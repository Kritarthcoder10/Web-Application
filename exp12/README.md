# Exp 12 — PixelMuse (AI image generation + image captioning)

Kritarth Sharma · B.Tech CSE, JECRC University

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp12
npm install
npm start
```

Open http://localhost:4012

## Generate (works with NO key)
- Uses the public **Pollinations** image endpoint (`image.pollinations.ai`) — real AI images, no sign-up.
- Free tier limit (checked 1 Dec 2026): **1 new image every 45 seconds per IP**. The app shows the
  wait time and counts down on the button. Asking again for the *same* prompt + seed returns the
  cached image at once.
- Optional keys in `.env` (copy `.env.example`):
  `POLLINATIONS_KEY` (Pollinations gateway, higher limits) · `OPENAI_API_KEY` (OpenAI Images, model
  `gpt-image-2.5-flare` by default, change with `OPENAI_IMAGE_MODEL`).
- 8 styles, 3 aspect ratios, seed (same seed = same image), ✨ prompt enhancer, download,
  new variation, and a gallery saved in `generated/` (kept after restart, last 40 images).
- If the network is down, a clearly labelled offline demo SVG is made instead.

## Caption
- Upload / drag-drop / paste an image (PNG, JPG, WEBP, GIF ≤ 4 MB; big photos are resized to 1600 px in the browser).
- Modes: **Caption**, **Description**, **Alt-text** (accessibility) and **Hashtags**.
- Real AI captions need `GEMINI_API_KEY` (Gemini vision) or `OPENAI_API_KEY`.
- Without a key, demo mode only uses the size, brightness and main colour measured in the
  browser — and says so — because it cannot actually "see" the picture.
- "Caption this image" on the Generate tab sends the generated image straight to the Caption tab.

## API

| Method | Route | Result |
|---|---|---|
| GET | /api/image/config | providers, styles, aspects, caption modes |
| POST | /api/image/generate | `{ prompt, style, aspect, seed?, provider? }` → 201 item · 400 · 429 + `retryAfter` |
| GET | /generated/:file | the image (`?download=1` to download) |
| GET | /api/image/gallery | saved images |
| DELETE | /api/image/:id | 204 |
| POST | /api/image/enhance | `{ prompt }` → richer prompt |
| POST | /api/image/caption | `{ image: dataURL, mode, stats? }` → `{ text, provider, model, demo }` |

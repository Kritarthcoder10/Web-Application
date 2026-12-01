# Exp 12 — AI Prompt Used

Build "PixelMuse", an AI image studio with Express.js that does both text-to-image generation
and image captioning using publicly available AI APIs.

GENERATION
- Providers: Pollinations public endpoint (default, no key) · Pollinations gateway when
  POLLINATIONS_KEY is set · OpenAI Images when OPENAI_API_KEY is set · offline demo SVG.
- Styles with prompt suffixes: photo, illustration, watercolour, anime, 3D render, pixel art,
  Indian poster (plus "no style"). Aspects: square 1024×1024, portrait 768×1024, landscape 1280×720.
- Optional seed 1–999999 so the same prompt + seed gives the same image; random otherwise.
- The server downloads the image, saves it in generated/ with a small JSON index (keep the
  last 40) and returns { id, url, prompt, finalPrompt, seed, provider, width, height, ms }.
- Pollinations free tier is "1 image every 45 seconds per IP" (HTTP 402 FREE_LIMIT / 429 with
  Retry-After): return 429 + retryAfter and show a countdown — never pay and never hide the
  error behind a demo image. Use the demo image only when the network really fails.
- POST /api/image/enhance turns a short idea into one vivid prompt (subject, setting, lighting,
  style, mood) with the text AI from Exp 9, or a demo enhancer.
- Serve files only by safe names (no path traversal); SVGs get a strict Content-Security-Policy.

CAPTIONING
- POST /api/image/caption { image (base64 data URL ≤ 4 MB), mode } with modes:
  caption (≤ 20 words) · describe (3–5 sentences) · alt (accessibility alt-text ≤ 25 words) · hashtags (8).
- Gemini vision (inline_data) or OpenAI vision (image_url) when a key exists.
- Without a key: an honest demo caption built only from size, brightness and main colour
  measured in the browser, clearly marked as demo.

UI
- Sticky student bar "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 12".
- Generate tab: prompt with ideas and ✨ Enhance, style cards, aspect pills, seed + 🎲,
  provider select (disabled without key), loading skeleton with timer, image with provider /
  seed / size / time tags, Download, Copy prompt, New variation, "Caption this image",
  and a gallery with delete.
- Caption tab: drag-and-drop / click / paste upload, client-side resize to 1600 px, preview,
  mode pills, result with Copy (copy leaves out the demo note).
- Warm UI matching the earlier experiments.

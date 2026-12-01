// Image captioning with Gemini or OpenAI vision (image sent as base64), or an honest demo caption.
import { MODELS, geminiOrder, coolDown } from './ai.js';

export const CAPTION_MODES = {
  caption: 'Write ONE short, natural caption (max 20 words) for this image, suitable for a social media post.',
  describe: 'Describe this image in 3–5 sentences: the main subject, the setting, colours and mood, and any visible text.',
  alt: 'Write accessibility alt-text for this image for screen-reader users: one sentence, max 25 words, start with the main subject, no "image of" or "picture of".',
  hashtags: 'Suggest 8 relevant hashtags for this image, space-separated, lower-case, no explanation.',
};

export function captionProviders() {
  return { gemini: Boolean(process.env.GEMINI_API_KEY), openai: Boolean(process.env.OPENAI_API_KEY), demo: true };
}

export function pickCaptionProvider() {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return 'demo';
}

class VisionError extends Error { constructor(m, status = 502) { super(m); this.status = status; } }

async function post(url, headers, body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000); // per model attempt
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    const msg = data?.error?.message || `HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403 || /api key/i.test(msg)) throw new VisionError('The AI provider rejected the API key — check .env');
    if (res.status === 429) { const e = new VisionError('Rate limit or quota reached — try again in a minute', 429); e.retryable = true; throw e; }
    // 404 model missing or 5xx / "high demand" → another model may answer (see GEMINI_CHAIN)
    if (res.status === 404 || res.status >= 500 || /high demand|overloaded|unavailable/i.test(msg)) {
      const e = new VisionError('The AI model is busy right now (high demand) — please try again in a minute', 503); e.retryable = true; throw e;
    }
    if (!res.ok) throw new VisionError(`AI provider error: ${msg}`);
    return data;
  } catch (e) {
    if (e instanceof VisionError) throw e;
    const err = new VisionError(e.name === 'AbortError' ? 'The AI provider took too long' : 'Could not reach the AI provider', 504);
    if (e.name === 'AbortError') err.retryable = true;
    throw err;
  } finally { clearTimeout(t); }
}

export async function captionImage({ base64, mimeType, mode, stats }) {
  const provider = pickCaptionProvider();
  const started = Date.now();
  let text;
  let model = MODELS[provider] || 'local-demo';
  if (provider === 'gemini') {
    const body = {
      contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mimeType, data: base64 } }, { text: CAPTION_MODES[mode] }] }],
      generationConfig: { maxOutputTokens: 1024 },
    };
    let data; let lastErr;
    for (const m of geminiOrder()) {
      try { data = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, { 'x-goog-api-key': process.env.GEMINI_API_KEY }, body); model = m; break; }
      catch (e) { lastErr = e; if (!e.retryable) throw e; coolDown(m, e); console.warn(`[vision] ${m}: ${e.message} → trying next model`); }
    }
    if (!data) throw lastErr;
    text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
  } else if (provider === 'openai') {
    const data = await post('https://api.openai.com/v1/chat/completions', { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, {
      model: MODELS.openai,
      max_completion_tokens: 1024,
      messages: [{ role: 'user', content: [{ type: 'text', text: CAPTION_MODES[mode] }, { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } }] }],
    });
    text = data.choices?.[0]?.message?.content;
  } else {
    text = demoCaption(mode, stats);
  }
  if (!text?.trim()) throw new VisionError('The AI returned an empty caption — try again');
  return { text: text.trim(), provider, model, demo: provider === 'demo', ms: Date.now() - started };
}

// Demo mode cannot "see" the picture. It only uses simple numbers the browser measured
// (size, brightness, main colour) and says so clearly.
function demoCaption(mode, s = {}) {
  const shape = !s.width ? 'an' : s.width > s.height * 1.2 ? 'a wide (landscape)' : s.height > s.width * 1.2 ? 'a tall (portrait)' : 'a square';
  const light = s.brightness > 170 ? 'bright' : s.brightness < 80 ? 'dark' : 'softly lit';
  const colour = s.colour || 'mixed';
  const size = s.width ? ` (${s.width}×${s.height} px)` : '';
  const base = `${shape} ${light} image with mostly ${colour} tones${size}`;
  const note = '\n\n_Demo mode: this is based only on size, brightness and colour measured in your browser — add GEMINI_API_KEY in .env for a real AI caption._';
  if (mode === 'hashtags') return `#${colour.replace(/\s+/g, '')} #${light.replace(/\s+/g, '')} #photography #aiart #student #webdev #jaipur #picoftheday${note}`;
  if (mode === 'alt') return `${base.charAt(0).toUpperCase() + base.slice(1)}.${note}`;
  if (mode === 'describe') return `This is ${base}. The overall colour palette leans ${colour}, and the image looks ${light}. ${s.saturation > 0.45 ? 'Colours are vivid and saturated.' : 'Colours are soft and muted.'}${note}`;
  return `${/^[aeiou]/i.test(light) ? 'An' : 'A'} ${light} moment in ${colour} tones ✨${note}`;
}

// Exp 12 — PixelMuse: AI image generation (Pollinations / OpenAI) + image captioning (Gemini / OpenAI vision).
// Developed by Kritarth Sharma.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { generate, pickProvider, availableProviders } from './lib/ai.js';
import { STYLES, ASPECTS, generateImage, imageProviders, OPENAI_IMAGE_MODEL } from './lib/images.js';
import { CAPTION_MODES, captionImage, captionProviders, pickCaptionProvider } from './lib/vision.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4012);
const OUT = path.join(__dirname, 'generated');          // generated images are kept here
const INDEX = path.join(OUT, 'index.json');
const MAX_SAVED = 40;
fs.mkdirSync(OUT, { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));                // room for one base64 photo (≤ 4 MB file)
app.use(express.static(path.join(__dirname, 'public')));

// ---------- gallery index (small JSON file) ----------
const readIndex = () => { try { return JSON.parse(fs.readFileSync(INDEX, 'utf8')); } catch { return []; } };
const writeIndex = (list) => fs.writeFileSync(INDEX, JSON.stringify(list, null, 2));
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/svg+xml': 'svg' };

// ---------- rate limits ----------
function limiter(max) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const list = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
    if (list.length >= max) return res.status(429).json({ error: 'Too many requests — wait a minute and try again' });
    list.push(now); hits.set(req.ip, list); next();
  };
}

// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) => res.json({ status: 'ok', experiment: 12 }));

app.get('/api/image/config', (_req, res) => {
  res.json({
    generation: { ...imageProviders(), openaiModel: OPENAI_IMAGE_MODEL, pollinationsKey: Boolean(process.env.POLLINATIONS_KEY) },
    caption: { ...captionProviders(), active: pickCaptionProvider() },
    textAI: { ...availableProviders(), active: pickProvider() },
    styles: Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.label])),
    aspects: Object.fromEntries(Object.entries(ASPECTS).map(([k, v]) => [k, v.label])),
    captionModes: Object.keys(CAPTION_MODES),
  });
});

// POST /api/image/generate { prompt, style, aspect, seed?, provider? }
app.post('/api/image/generate', limiter(10), async (req, res) => {
  const { prompt = '', style = 'none', aspect = 'square', provider = 'auto' } = req.body || {};
  const details = {};
  const p = String(prompt).trim();
  if (p.length < 3) details.prompt = 'Describe the image in at least 3 characters';
  if (p.length > 600) details.prompt = 'Keep the prompt under 600 characters';
  if (!STYLES[style]) details.style = 'Unknown style';
  if (!ASPECTS[aspect]) details.aspect = 'Unknown aspect ratio';
  if (!['auto', 'pollinations', 'openai', 'demo'].includes(provider)) details.provider = 'Unknown provider';
  let seed;
  if (req.body?.seed !== undefined && req.body.seed !== '' && req.body.seed !== null) {
    seed = Number(req.body.seed);
    if (!Number.isInteger(seed) || seed < 1 || seed > 999999) details.seed = 'Seed must be a whole number from 1 to 999999';
  }
  if (Object.keys(details).length) return res.status(400).json({ error: 'Validation failed', details });

  try {
    const img = await generateImage({ prompt: p, style, aspect, seed, provider });
    const id = crypto.randomUUID().slice(0, 12);
    const file = `${id}.${EXT[img.type] || 'img'}`;
    fs.writeFileSync(path.join(OUT, file), img.buf);
    const item = { id, file, url: `/generated/${file}`, prompt: p, finalPrompt: img.finalPrompt, style, aspect, seed: img.seed, provider: img.provider, width: img.width, height: img.height, ms: img.ms, createdAt: new Date().toISOString() };
    const list = [item, ...readIndex()];
    for (const old of list.slice(MAX_SAVED)) fs.rmSync(path.join(OUT, old.file), { force: true });
    writeIndex(list.slice(0, MAX_SAVED));
    console.log(`${new Date().toLocaleTimeString()} image via ${img.provider} seed ${img.seed} in ${img.ms} ms`);
    res.status(201).json(item);
  } catch (err) {
    console.error('[generate]', err.message);
    if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Image generation failed', ...(err.retryAfter ? { retryAfter: err.retryAfter } : {}) });
  }
});

// generated files (with a download option)
app.get('/generated/:file', (req, res) => {
  const file = path.basename(req.params.file);                 // no path traversal
  const full = path.join(OUT, file);
  if (!/^[a-z0-9-]+\.(jpg|png|webp|svg)$/.test(file) || !fs.existsSync(full)) return res.status(404).json({ error: 'Image not found' });
  if (req.query.download) res.attachment(`pixelmuse-${file}`);
  res.set('Cache-Control', 'public, max-age=86400');
  if (file.endsWith('.svg')) res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  res.sendFile(full);
});

app.get('/api/image/gallery', (_req, res) => res.json({ data: readIndex() }));

app.delete('/api/image/:id', (req, res) => {
  const list = readIndex();
  const item = list.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Image not found' });
  fs.rmSync(path.join(OUT, item.file), { force: true });
  writeIndex(list.filter((x) => x.id !== item.id));
  res.status(204).end();
});

// POST /api/image/enhance { prompt } — turn a short idea into a detailed prompt
app.post('/api/image/enhance', limiter(15), async (req, res) => {
  const p = String(req.body?.prompt ?? '').trim();
  if (p.length < 3 || p.length > 300) return res.status(400).json({ error: 'Validation failed', details: { prompt: 'Write 3–300 characters' } });
  try {
    const r = await generate({
      provider: pickProvider(),
      system: 'You improve prompts for AI image generators. Rewrite the idea as ONE vivid prompt (max 60 words): main subject, setting, lighting, camera or art style, mood and colours. Return only the prompt, no quotes.',
      messages: [{ role: 'user', content: p }],
      maxTokens: 160,
      demo: () => `${p}, detailed scene, golden-hour lighting, rich colours, shallow depth of field, cinematic composition, high detail`,
    });
    res.json({ prompt: r.text.replace(/^["']|["']$/g, ''), provider: r.provider, demo: r.demo });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Could not enhance the prompt' });
  }
});

// POST /api/image/caption { image: dataURL, mode, stats? }
app.post('/api/image/caption', limiter(15), async (req, res) => {
  const { image = '', mode = 'caption', stats } = req.body || {};
  const m = /^data:(image\/(png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(image));
  const details = {};
  if (!m) details.image = 'Upload a PNG, JPG, WEBP or GIF image';
  else if (m[3].length * 0.75 > 4 * 1024 * 1024) details.image = 'Image must be 4 MB or smaller';
  if (!CAPTION_MODES[mode]) details.mode = 'Unknown caption mode';
  if (Object.keys(details).length) return res.status(400).json({ error: 'Validation failed', details });
  try {
    const r = await captionImage({ base64: m[3], mimeType: m[1], mode, stats: typeof stats === 'object' && stats ? stats : {} });
    res.json({ ...r, mode });
  } catch (err) {
    console.error('[caption]', err.message);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Captioning failed' });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Image is too large (max 4 MB)' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`[exp12] PixelMuse → http://localhost:${PORT}`);
  console.log(`[exp12] generation: Pollinations${process.env.POLLINATIONS_KEY ? ' (gateway key)' : ' (public, no key)'}${process.env.OPENAI_API_KEY ? ' + OpenAI' : ''} · captions: ${pickCaptionProvider()}`);
});

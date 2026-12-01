// Exp 9 — StudyMate AI: OpenAI / Gemini text generation through an Express backend.
// Developed by Kritarth Sharma. API keys stay on the server (.env), never in the browser.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { MODES, LEVELS, LENGTHS } from './lib/modes.js';
import { generate, pickProvider, availableProviders, MODELS } from './lib/ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4009);
const app = express();
// on Render one proxy sits in front → per-visitor rate limits need the real IP
if (process.env.RENDER) app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(express.json({ limit: '30kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---- tiny in-memory rate limit: 15 generations per minute per IP (protects the API quota) ----
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const list = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
  if (list.length >= 15) return res.status(429).json({ error: 'Too many requests — wait a minute and try again' });
  list.push(now);
  hits.set(req.ip, list);
  next();
}

// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) => res.json({ status: 'ok', experiment: 9 }));

// GET /api/config — what the UI needs to know (never returns keys)
app.get('/api/config', (_req, res) => {
  const has = availableProviders();
  res.json({
    active: pickProvider(),
    providers: Object.fromEntries(Object.entries(has).map(([k, v]) => [k, { available: v, model: MODELS[k] }])),
    modes: Object.fromEntries(Object.entries(MODES).map(([k, m]) => [k, m.label])),
    levels: Object.keys(LEVELS),
    lengths: Object.keys(LENGTHS),
  });
});

// POST /api/generate { prompt, mode, level, length, provider }
app.post('/api/generate', rateLimit, async (req, res) => {
  const { prompt = '', mode = 'explain', level = 'beginner', length = 'medium', provider = 'auto' } = req.body || {};
  const details = {};
  const text = String(prompt).trim();
  if (text.length < 3) details.prompt = 'Write at least 3 characters';
  if (text.length > 4000) details.prompt = 'Keep it under 4000 characters';
  if (!MODES[mode]) details.mode = 'Unknown mode';
  if (!LEVELS[level]) details.level = 'Level must be beginner, intermediate or exam';
  if (!LENGTHS[length]) details.length = 'Length must be short, medium or long';
  if (!['auto', 'openai', 'gemini', 'demo'].includes(provider)) details.provider = 'Unknown provider';
  if (Object.keys(details).length) return res.status(400).json({ error: 'Validation failed', details });

  try {
    const chosen = pickProvider(provider);
    const [maxTokens, lenText] = LENGTHS[length];
    const m = MODES[mode];
    const result = await generate({
      provider: chosen,
      system: m.system(level, lenText),
      messages: [{ role: 'user', content: text }],
      maxTokens,
      demo: () => m.demo(text),
    });
    console.log(`${new Date().toLocaleTimeString()} ${mode}/${level}/${length} via ${result.provider} (${result.ms} ms)`);
    res.json({ ...result, mode, level, length });
  } catch (err) {
    console.error('[generate]', err.message);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server' });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  const has = availableProviders();
  console.log(`[exp9] StudyMate AI → http://localhost:${PORT}`);
  console.log(`[exp9] providers: gemini ${has.gemini ? 'ON' : 'off'} · openai ${has.openai ? 'ON' : 'off'} · active: ${pickProvider()}`);
});

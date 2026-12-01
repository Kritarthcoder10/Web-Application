// Exp 11 — PostCraft: AI content generator for blogs, emails and social media posts.
// Express + OpenAI / Gemini (lib/ai.js). Developed by Kritarth Sharma.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { generate, pickProvider, availableProviders, MODELS } from './lib/ai.js';
import { TYPES, TONES, LENGTHS, LANGUAGES, REFINES } from './lib/formats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4011);
const app = express();
// on Render one proxy sits in front → per-visitor rate limits need the real IP
if (process.env.RENDER) app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(express.json({ limit: '30kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const list = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
  if (list.length >= 15) return res.status(429).json({ error: 'Too many requests — wait a minute and try again' });
  list.push(now); hits.set(req.ip, list); next();
}

// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) => res.json({ status: 'ok', experiment: 11 }));

app.get('/api/content/config', (_req, res) => {
  const active = pickProvider();
  res.json({
    active, model: MODELS[active], demo: active === 'demo', providers: availableProviders(),
    types: Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, { label: t.label, limit: t.limit }])),
    tones: Object.keys(TONES), lengths: Object.keys(LENGTHS), languages: Object.keys(LANGUAGES), refines: Object.keys(REFINES),
  });
});

function validate(b) {
  const d = {};
  const topic = String(b.topic ?? '').trim();
  if (topic.length < 3) d.topic = 'Topic must be at least 3 characters';
  else if (topic.length > 300) d.topic = 'Keep the topic under 300 characters';
  if (!TYPES[b.type]) d.type = 'Choose a content type';
  if (!TONES[b.tone]) d.tone = 'Unknown tone';
  if (!LENGTHS[b.length]) d.length = 'Unknown length';
  if (!LANGUAGES[b.language]) d.language = 'Unknown language';
  if (String(b.audience ?? '').length > 100) d.audience = 'Keep the audience under 100 characters';
  if (String(b.keyPoints ?? '').length > 1000) d.keyPoints = 'Keep key points under 1000 characters';
  if (b.refine !== undefined) {
    if (!REFINES[b.refine?.action]) d.refine = 'Unknown refine action';
    else if (!String(b.refine.text ?? '').trim() || String(b.refine.text).length > 8000) d.refine = 'Nothing to refine';
  }
  return d;
}

// POST /api/content
// { type, topic, audience, tone, length, language, keyPoints, refine?: { action, text } }
app.post('/api/content', rateLimit, async (req, res) => {
  const b = { type: 'blog', tone: 'professional', length: 'medium', language: 'english', audience: '', keyPoints: '', ...req.body };
  const details = validate(b);
  if (Object.keys(details).length) return res.status(400).json({ error: 'Validation failed', details });

  const t = TYPES[b.type];
  const audience = String(b.audience).trim() || 'general audience';
  const points = String(b.keyPoints).split('\n').map((s) => s.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean).slice(0, 8);
  const topic = String(b.topic).trim();

  const system = [
    'You are PostCraft, an expert content writer for Indian college students, clubs and small businesses.',
    `Content type: ${t.label}. Format: ${t.guide}`,
    `Tone: ${TONES[b.tone]}.`,
    `Target length: ${LENGTHS[b.length].words}.`,
    LANGUAGES[b.language],
    `Audience: ${audience}.`,
    'Rules: return ONLY the finished content (no explanations, no "Here is your post"). Do not invent facts, prices, dates or names — use placeholders like [Date] when needed. Keep it original and respectful.',
  ].join('\n');

  const userMsg = b.refine
    ? `Here is a ${t.label}:\n"""\n${String(b.refine.text).trim()}\n"""\n\nInstruction: ${REFINES[b.refine.action]}`
    : `Topic: ${topic}${points.length ? `\nKey points to include:\n- ${points.join('\n- ')}` : ''}`;

  try {
    const result = await generate({
      provider: pickProvider(),
      system,
      messages: [{ role: 'user', content: userMsg }],
      maxTokens: LENGTHS[b.length].tokens,
      demo: () => (b.refine ? demoRefine(String(b.refine.text), b.refine.action) : t.demo({ topic, audience, tone: b.tone, points })),
    });
    console.log(`${new Date().toLocaleTimeString()} ${b.type}/${b.tone}/${b.length}/${b.language}${b.refine ? ' refine:' + b.refine.action : ''} via ${result.provider}`);
    res.json({ ...result, type: b.type, limit: t.limit });
  } catch (err) {
    console.error('[content]', err.message);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server' });
  }
});

// simple, honest demo refinements (no AI) so the buttons still do something visible
function demoRefine(text, action) {
  if (action === 'shorter') {
    const lines = text.split('\n');
    return lines.filter((l, i) => !l.trim() || i % 3 !== 2 || /^#|^Subject:|^\d+\/|#\w/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n');
  }
  if (action === 'emojis') {
    const em = ['✨', '🚀', '✅', '💡', '🎯'];
    let i = 0;
    return text.split('\n').map((l) => (l.trim() && !/^#|#\w|^Subject:/.test(l) && i < 5 ? `${l} ${em[i++]}` : l)).join('\n');
  }
  if (action === 'formal') return text.replace(/\bHey!?/gi, 'Hello,').replace(/\bHi everyone\b/g, 'Dear all').replace(/\bThanks\b/g, 'Regards').replace(/ 😊| 👇| 💬/g, '').replace(/Okay, real talk about/g, 'Let us discuss');
  if (action === 'catchy') return text.replace(/^(#?\s*)(.*)$/m, (m, h, line) => `${h}🔥 ${line.replace(/[.:]?$/, '')} — here is the truth!`);
  if (action === 'simpler') {
    // keep the capital letter when the word starts a sentence
    const swap = (from, to) => (s) => s.replace(new RegExp(`\\b${from}\\b`, 'gi'), (m) => (m[0] === m[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to));
    return [swap('important', 'useful'), swap('regarding', 'about'), swap('kindly', 'please'), swap('consistency', 'doing it every day')].reduce((s, f) => f(s), text);
  }
  return text;
}

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => console.log(`[exp11] PostCraft → http://localhost:${PORT} (provider: ${pickProvider()})`));

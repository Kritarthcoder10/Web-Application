// Exp 10 — JU Assist: AI helpdesk chatbot for the JECRC University website
// (UNOFFICIAL student lab project — facts from jecrcuniversity.edu.in, see lib/kb.js)
// Express + OpenAI / Gemini (lib/ai.js) with a grounded knowledge base and per-session memory.
// Developed by Kritarth Sharma.
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { generate, pickProvider, availableProviders, MODELS } from './lib/ai.js';
import { COLLEGE, FACTS, CHECKED_ON, factsAsText, searchFacts } from './lib/kb.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4010);
const MAX_HISTORY = 12;               // messages remembered per session
const SESSION_TTL = 30 * 60 * 1000;   // forget idle chats after 30 minutes
const app = express();
// on Render one proxy sits in front → per-visitor rate limits need the real IP
if (process.env.RENDER) app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- system prompt: persona + rules + the only facts it may use ----------
const SYSTEM = `You are "JU Assist", a friendly helpdesk assistant that answers questions about ${COLLEGE.name}, ${COLLEGE.city}.
You are part of an UNOFFICIAL student lab project — you are not the university's official chatbot. Say this if anyone asks who you are.
Help visitors with admissions, programmes, entrance exams, fees, hostel, transport, placements, facilities, scholarships and contact details.

RULES
- Answer ONLY from the FACTS below (taken from the official website on ${CHECKED_ON}). End each answer with "Source: <link>" using the source of the fact you used.
- If the answer is not in the facts, say you do not have that information and suggest the official website ${COLLEGE.website} or the helpline ${COLLEGE.phone}.
- Never invent dates, fees, ranks, numbers or names. Facts can change, so for fees and dates add "please confirm on the official website".
- Keep answers under 90 words, warm and simple. Use short bullet points ("- ") for 3 or more items. Use **bold** for key numbers.
- Use earlier messages to understand follow-ups such as "and for MBA?".
- If the user writes in Hinglish, you may reply in simple Hinglish.
- Politely decline topics unrelated to the university.

FACTS
${factsAsText()}`;

// ---------- in-memory sessions ----------
const sessions = new Map(); // id → { history: [{role, content}], lastTopic, updated }
function getSession(id) {
  if (id && sessions.has(id)) return { id, s: sessions.get(id) };
  const newId = crypto.randomUUID();
  const s = { history: [], lastTopic: null, updated: Date.now() };
  sessions.set(newId, s);
  return { id: newId, s };
}
setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) if (now - s.updated > SESSION_TTL) sessions.delete(id);
}, 60_000).unref();

// ---------- rate limit: 20 messages / minute / IP ----------
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const list = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
  if (list.length >= 20) return res.status(429).json({ error: 'You are sending messages too fast — please wait a few seconds.' });
  list.push(now); hits.set(req.ip, list); next();
}

// ---------- demo-mode answer (no API key): keyword retrieval + follow-up memory ----------
function demoReply(message, s) {
  const m = message.toLowerCase().trim();
  if (/^(hi|hello|hey|namaste|hii+|good (morning|afternoon|evening))\b/.test(m)) {
    return `Hello! 👋 I'm **JU Assist**. Ask me about JECRC University admissions, programmes, hostel, transport, placements or campus life.`;
  }
  if (/\b(who are you|are you official|official)\b/.test(m)) {
    return `I'm **JU Assist**, an unofficial chatbot made as a student lab project. My answers come from ${COLLEGE.website} (checked on ${CHECKED_ON}). For anything official, call **${COLLEGE.phone}**.`;
  }
  if (/\b(thanks|thank you|thx|dhanyavaad|shukriya)\b/.test(m)) return 'You are welcome! 😊 Anything else you would like to know about JECRC University?';
  if (/\b(bye|goodbye|see you)\b/.test(m)) return 'Goodbye! All the best for your admission. 🎓';

  let found = searchFacts(message);
  // follow-ups such as "and for MBA?" or "what about girls?" → stay on the last topic.
  // Only when the message LOOKS like a follow-up, so an unrelated question is not answered with old facts.
  const followUp = /^(and|aur|what about|how about|for|same for|also|or)\b/i.test(m) && message.split(/\s+/).length <= 6;
  const onlyNamesACourse = found.length && found[0].id === 'courses' && !/course|program|branch|offer|seat/i.test(message);
  if (s.lastTopic && followUp && (!found.length || (onlyNamesACourse && s.lastTopic !== 'courses'))) {
    found = [FACTS.find((f) => f.id === s.lastTopic)];
  }
  if (!found.length) {
    return `I don't have that information. 🤔 Please check **${COLLEGE.website}** or call the admissions helpline **${COLLEGE.phone}** (email ${COLLEGE.email}).`;
  }
  s.lastTopic = found[0].id;
  const parts = found.map((f) => `**${f.title}:** ${f.text}\nSource: ${f.source}`);
  return parts.join('\n\n') + '\n\n_Demo mode: answer picked from the FAQ data. Add an API key in .env for natural AI replies._';
}

// ---------- routes ----------
// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) => res.json({ status: 'ok', experiment: 10 }));

app.get('/api/chat/config', (_req, res) => {
  const active = pickProvider();
  res.json({
    bot: 'JU Assist',
    college: COLLEGE.name,
    checkedOn: CHECKED_ON,
    active,
    model: MODELS[active],
    demo: active === 'demo',
    providers: availableProviders(),
    suggestions: ['Are admissions open?', 'B.Tech admission criteria', 'Hostel fees', 'Placements 2025-26', 'Bus facility'],
  });
});

// POST /api/chat { message, sessionId? }
app.post('/api/chat', rateLimit, async (req, res) => {
  const message = String(req.body?.message ?? '').trim();
  if (!message) return res.status(400).json({ error: 'Message is required', details: { message: 'Type a question first' } });
  if (message.length > 500) return res.status(400).json({ error: 'Message is too long', details: { message: 'Keep it under 500 characters' } });

  const { id, s } = getSession(req.body?.sessionId);
  const provider = pickProvider();
  try {
    const result = await generate({
      provider,
      system: SYSTEM,
      messages: [...s.history, { role: 'user', content: message }],
      maxTokens: 250,
      demo: () => demoReply(message, s),
    });
    s.history.push({ role: 'user', content: message }, { role: 'assistant', content: result.text });
    if (s.history.length > MAX_HISTORY) s.history.splice(0, s.history.length - MAX_HISTORY);
    s.updated = Date.now();
    res.json({ reply: result.text, sessionId: id, provider: result.provider, demo: result.demo, ms: result.ms, remembered: s.history.length });
  } catch (err) {
    console.error('[chat]', err.message);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong — please try again.', sessionId: id });
  }
});

// DELETE /api/chat/:sessionId — start over
app.delete('/api/chat/:sessionId', (req, res) => {
  sessions.delete(req.params.sessionId);
  res.status(204).end();
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`[exp10] JU Assist (JECRC University helpdesk, unofficial) → http://localhost:${PORT}`);
  console.log(`[exp10] provider: ${pickProvider()} (gemini key: ${availableProviders().gemini ? 'yes' : 'no'}, openai key: ${availableProviders().openai ? 'yes' : 'no'})`);
});

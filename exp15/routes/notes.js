// /api/notes — each user sees and edits ONLY their own notes
import { Router } from 'express';
import mongoose from 'mongoose';
import Note, { AI_MODES } from '../models/Note.js';
import { requireAuth } from '../middleware/auth.js';
import { generate, pickProvider } from '../lib/ai.js';
import { MODES, LEVELS } from '../lib/modes.js';

const router = Router();
router.use(requireAuth);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pick = (b = {}) => {
  const out = {};
  for (const k of ['title', 'subject', 'content', 'pinned']) if (b[k] !== undefined) out[k] = b[k];
  if (b.tags !== undefined) out.tags = (Array.isArray(b.tags) ? b.tags : String(b.tags).split(',')).map((t) => String(t).trim()).filter(Boolean);
  return out;
};
const LIST_FIELDS = 'title subject tags pinned content updatedAt createdAt ai.mode';

// load a note only if it belongs to the logged-in user (404 otherwise — no hint that it exists)
async function ownNote(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid note id' });
  const note = await Note.findOne({ _id: req.params.id, owner: req.user._id });
  if (!note) return res.status(404).json({ error: 'Note not found' });
  req.note = note;
  next();
}

// GET /api/notes?search=&subject=&page=
router.get('/', async (req, res) => {
  const filter = { owner: req.user._id };
  const search = String(req.query.search || '').trim().slice(0, 100);
  if (search) { const rx = new RegExp(escapeRegex(search), 'i'); filter.$or = [{ title: rx }, { content: rx }, { tags: rx }]; }
  if (req.query.subject) filter.subject = String(req.query.subject).slice(0, 40);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const [rows, total, subjects] = await Promise.all([
    Note.find(filter, LIST_FIELDS).sort({ pinned: -1, updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Note.countDocuments(filter),
    Note.distinct('subject', { owner: req.user._id }),
  ]);
  const data = rows.map(({ content, ai, ...n }) => ({ ...n, id: n._id, excerpt: content.slice(0, 160), aiCount: ai?.length || 0 }));
  res.json({ data, subjects: subjects.sort(), meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// GET /api/notes/stats — numbers for the dashboard
router.get('/stats', async (req, res) => {
  const [agg] = await Note.aggregate([
    { $match: { owner: req.user._id } },
    { $facet: {
      totals: [{ $group: { _id: null, notes: { $sum: 1 }, aiUses: { $sum: { $size: '$ai' } }, words: { $sum: { $size: { $split: ['$content', ' '] } } } } }],
      bySubject: [{ $group: { _id: '$subject', count: { $sum: 1 } } }, { $sort: { count: -1 } }],
      recent: [{ $sort: { updatedAt: -1 } }, { $limit: 4 }, { $project: { title: 1, subject: 1, updatedAt: 1 } }],
    } },
  ]);
  const t = agg.totals[0] || { notes: 0, aiUses: 0, words: 0 };
  res.json({ notes: t.notes, aiUses: t.aiUses, words: t.words, bySubject: agg.bySubject.map((s) => ({ subject: s._id, count: s.count })), recent: agg.recent.map((r) => ({ id: r._id, title: r.title, subject: r.subject, updatedAt: r.updatedAt })) });
});

router.get('/:id', ownNote, (req, res) => res.json(req.note));

router.post('/', async (req, res) => {
  const note = await Note.create({ ...pick(req.body), owner: req.user._id });
  res.status(201).location(`/api/notes/${note._id}`).json(note);
});

router.put('/:id', ownNote, async (req, res) => {
  Object.assign(req.note, pick(req.body));
  await req.note.save();
  res.json(req.note);
});

router.delete('/:id', ownNote, async (req, res) => {
  await req.note.deleteOne();
  res.status(204).end();
});

// ---------- AI on a note ----------
const aiHits = new Map(); // per user: 20 AI calls / 10 minutes
function aiLimit(req, res, next) {
  const now = Date.now(); const key = String(req.user._id);
  const list = (aiHits.get(key) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (list.length >= 20) return res.status(429).json({ error: 'AI limit reached (20 requests per 10 minutes). Try again later.' });
  list.push(now); aiHits.set(key, list); next();
}

// POST /api/notes/:id/ai { mode, level }
router.post('/:id/ai', ownNote, aiLimit, async (req, res) => {
  const mode = req.body?.mode; const level = req.body?.level || 'beginner';
  if (!AI_MODES.includes(mode)) return res.status(400).json({ error: 'Validation failed', details: { mode: `mode must be one of ${AI_MODES.join(', ')}` } });
  if (!LEVELS[level]) return res.status(400).json({ error: 'Validation failed', details: { level: 'level must be beginner or exam' } });
  const n = req.note;
  try {
    const r = await generate({
      provider: pickProvider(),
      system: MODES[mode].system(level),
      messages: [{ role: 'user', content: `Note title: ${n.title}\nSubject: ${n.subject}\n\n"""\n${n.content.slice(0, 12000)}\n"""` }],
      maxTokens: 700,
      demo: () => MODES[mode].demo(n),
    });
    n.ai.unshift({ mode, text: r.text.slice(0, 8000), provider: r.provider, model: r.model, demo: r.demo });
    n.ai = n.ai.slice(0, 10); // keep the latest 10 results per note
    await n.save();
    res.status(201).json({ result: n.ai[0], ms: r.ms });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : 'AI request failed' });
  }
});

router.delete('/:id/ai/:aiId', ownNote, async (req, res) => {
  const before = req.note.ai.length;
  req.note.ai = req.note.ai.filter((a) => String(a._id) !== req.params.aiId);
  if (req.note.ai.length === before) return res.status(404).json({ error: 'AI result not found' });
  await req.note.save();
  res.status(204).end();
});

export default router;

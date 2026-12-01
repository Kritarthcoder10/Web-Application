// v2 (debugged + optimized) — /api/students
// Every fix is tagged [FIX n] / [OPT n] and explained in DEBUG_LOG.md and OPTIMIZATION.md.
import { Router } from 'express';
import mongoose from 'mongoose';
import Student, { BRANCHES } from '../models/Student.js';

const router = Router();
const FIELDS = ['name', 'rollNo', 'email', 'branch', 'year', 'cgpa', 'attendance'];
const pick = (b = {}) => Object.fromEntries(FIELDS.filter((k) => b[k] !== undefined && b[k] !== '').map((k) => [k, b[k]]));

// [FIX 6] sort keys come from a whitelist, never straight from the query string
const SORTS = {
  name: { name: 1, _id: 1 },
  rollNo: { rollNo: 1 },
  '-cgpa': { cgpa: -1, _id: 1 },
  cgpa: { cgpa: 1, _id: 1 },
  '-attendance': { attendance: -1, _id: 1 },
  attendance: { attendance: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
};
const MAX_LIMIT = 100; // [FIX 6] hard cap so ?limit=100000 cannot dump the whole collection
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // [FIX 5]
// [OPT 3] list view only needs these fields
const LIST_FIELDS = 'name rollNo email branch year cgpa attendance';

function buildQuery(q) {
  const filter = {};
  const bad = {};
  if (q.search?.trim()) {
    const term = q.search.trim();
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { rollNo: new RegExp('^' + escapeRegex(term.toUpperCase())) }];
  }
  if (q.branch) BRANCHES.includes(q.branch) ? (filter.branch = q.branch) : (bad.branch = 'Unknown branch');
  if (q.year) ['1', '2', '3', '4'].includes(String(q.year)) ? (filter.year = Number(q.year)) : (bad.year = 'year must be 1–4');
  if (q.defaulters === 'true') filter.attendance = { $lt: 75 };
  const sortKey = q.sort || 'name';
  if (!SORTS[sortKey]) bad.sort = `sort must be one of: ${Object.keys(SORTS).join(', ')}`;
  return { filter, sort: SORTS[sortKey], bad };
}

function checkId(req, res, next) {
  // [FIX 1] a malformed id is a client error (400), not a server crash (500)
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid student id' });
  next();
}

// GET /api/students
router.get('/', async (req, res) => {
  const { filter, sort, bad } = buildQuery(req.query);
  if (Object.keys(bad).length) return res.status(400).json({ error: 'Invalid query parameters', details: bad });
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(req.query.limit, 10) || 10));

  // [FIX 7] page 1 must start at 0 → skip (page - 1) * limit
  // [OPT 2] .lean() returns plain objects (no Mongoose documents) — faster for read-only lists
  // [OPT 4] list + count run in parallel
  const [data, total] = await Promise.all([
    Student.find(filter, LIST_FIELDS).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Student.countDocuments(filter),
  ]);
  res.json({ data, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// [FIX 4] fixed routes (/stats, /diagnostics) are registered BEFORE /:id,
// otherwise Express treats "stats" as an id.
// GET /api/students/stats — [OPT 5] computed inside MongoDB with one aggregation
router.get('/stats', async (_req, res) => {
  const [result] = await Student.aggregate([
    {
      $facet: {
        overall: [{ $group: { _id: null, total: { $sum: 1 }, avgCgpa: { $avg: '$cgpa' }, avgAttendance: { $avg: '$attendance' }, defaulters: { $sum: { $cond: [{ $lt: ['$attendance', 75] }, 1, 0] } } } }],
        byBranch: [{ $group: { _id: '$branch', count: { $sum: 1 }, avgCgpa: { $avg: '$cgpa' } } }, { $sort: { _id: 1 } }],
        byYear: [{ $group: { _id: '$year', count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        topper: [{ $sort: { cgpa: -1, name: 1 } }, { $limit: 1 }, { $project: { _id: 0, name: 1, rollNo: 1, branch: 1, cgpa: 1 } }],
      },
    },
  ]);
  const o = result.overall[0] || { total: 0, avgCgpa: 0, avgAttendance: 0, defaulters: 0 };
  const round = (n) => Math.round((n || 0) * 100) / 100;
  res.json({
    total: o.total,
    avgCgpa: round(o.avgCgpa),
    avgAttendance: round(o.avgAttendance),
    defaulters: o.defaulters,
    byBranch: result.byBranch.map((b) => ({ branch: b._id, count: b.count, avgCgpa: round(b.avgCgpa) })),
    byYear: result.byYear.map((y) => ({ year: y._id, count: y.count })),
    topper: result.topper[0] || null,
  });
});

// GET /api/students/diagnostics — shows HOW MongoDB runs the current list query (for the practical)
router.get('/diagnostics', async (req, res) => {
  const { filter, sort, bad } = buildQuery(req.query);
  if (Object.keys(bad).length) return res.status(400).json({ error: 'Invalid query parameters', details: bad });
  const explain = await Student.find(filter, LIST_FIELDS).sort(sort).limit(10).explain('executionStats');
  const stats = explain.executionStats || explain[0]?.executionStats;
  const stages = [];
  let plan = (explain.queryPlanner || explain[0]?.queryPlanner).winningPlan;
  plan = plan.queryPlan || plan;
  for (let p = plan; p; p = p.inputStage || p.inputStages?.[0]) stages.push(p.stage + (p.indexName ? ` (${p.indexName})` : ''));
  res.json({
    filter, sort,
    stages,
    usesIndex: stages.some((s) => s.startsWith('IXSCAN')),
    docsExamined: stats.totalDocsExamined,
    keysExamined: stats.totalKeysExamined,
    returned: stats.nReturned,
    timeMs: stats.executionTimeMillis,
  });
});

// GET /api/students/:id
router.get('/:id', checkId, async (req, res) => {
  const s = await Student.findById(req.params.id).lean();
  if (!s) return res.status(404).json({ error: 'Student not found' });
  res.json(s);
});

// POST /api/students
router.post('/', async (req, res) => {
  const s = await Student.create(pick(req.body));
  res.status(201).location(`/api/students/${s._id}`).json(s);
});

// PUT /api/students/:id — full update
router.put('/:id', checkId, async (req, res) => {
  const s = await Student.findById(req.params.id);
  if (!s) return res.status(404).json({ error: 'Student not found' });
  s.overwrite({ ...pick(req.body), createdAt: s.createdAt });
  await s.save();
  res.json(s);
});

// PATCH /api/students/:id — [FIX 8] runValidators so cgpa: 15 is rejected on update too
router.patch('/:id', checkId, async (req, res) => {
  const changes = pick(req.body);
  if (!Object.keys(changes).length) return res.status(400).json({ error: 'No valid fields to update' });
  const s = await Student.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true });
  if (!s) return res.status(404).json({ error: 'Student not found' });
  res.json(s);
});

// DELETE /api/students/:id
router.delete('/:id', checkId, async (req, res) => {
  const s = await Student.findByIdAndDelete(req.params.id);
  if (!s) return res.status(404).json({ error: 'Student not found' });
  res.status(204).end();
});

export default router;

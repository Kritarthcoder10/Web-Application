// REST routes for /api/jobs
// Correct HTTP verbs + status codes: 200, 201 (+ Location), 204, 400, 404, 409
import { Router } from 'express';
import mongoose from 'mongoose';
import Job, { JOB_TYPES, JOB_STATUS } from '../models/Job.js';

const router = Router();
const FIELDS = ['company', 'role', 'type', 'location', 'ctcLpa', 'minCgpa', 'skills', 'deadline', 'status'];
const pick = (body = {}) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

const SORTS = {
  deadline: { deadline: 1, _id: 1 },
  '-ctc': { ctcLpa: -1, _id: 1 },
  company: { company: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
};
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function checkId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid job id' });
  next();
}

// GET /api/jobs — list with filters, search, sort, pagination
router.get('/', async (req, res) => {
  const { search, type, status, minCtc, cgpa, sort = 'deadline' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};
  const bad = {};

  if (search?.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { skills: rx }];
  }
  if (type) JOB_TYPES.includes(type) ? (filter.type = type) : (bad.type = 'type must be Internship or Full-time');
  if (status) JOB_STATUS.includes(status) ? (filter.status = status) : (bad.status = 'status must be open or closed');
  if (minCtc !== undefined) {
    const n = Number(minCtc);
    Number.isFinite(n) && n >= 0 ? (filter.ctcLpa = { $gte: n }) : (bad.minCtc = 'minCtc must be a positive number');
  }
  if (cgpa !== undefined) {            // "which jobs am I eligible for?"
    const n = Number(cgpa);
    n >= 0 && n <= 10 ? (filter.minCgpa = { $lte: n }) : (bad.cgpa = 'cgpa must be between 0 and 10');
  }
  if (!SORTS[sort]) bad.sort = `sort must be one of: ${Object.keys(SORTS).join(', ')}`;
  if (Object.keys(bad).length) return res.status(400).json({ error: 'Invalid query parameters', details: bad });

  const [data, total] = await Promise.all([
    Job.find(filter).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);
  res.json({ data, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// GET /api/jobs/:id
router.get('/:id', checkId, async (req, res) => {
  const job = await Job.findById(req.params.id).lean();
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

// POST /api/jobs
router.post('/', async (req, res) => {
  const job = await Job.create(pick(req.body));
  res.status(201).location(`/api/jobs/${job._id}`).json(job);
});

// PUT /api/jobs/:id — full replace
router.put('/:id', checkId, async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  job.overwrite({ ...pick(req.body), createdAt: job.createdAt });
  await job.save();
  res.json(job);
});

// PATCH /api/jobs/:id — partial update
router.patch('/:id', checkId, async (req, res) => {
  const changes = pick(req.body);
  if (!Object.keys(changes).length) return res.status(400).json({ error: 'No valid fields to update' });
  const job = await Job.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true });
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

// DELETE /api/jobs/:id
router.delete('/:id', checkId, async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.status(204).end();
});

export default router;

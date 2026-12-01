// v1 — FIRST DRAFT of the students router (kept only for the debugging demo).
// Run with:  npm run start:v1
// It works for the "happy path" but has the bugs listed in DEBUG_LOG.md.
// Do not use this file in a real app — routes/students.js is the fixed version.
import { Router } from 'express';
import Student from '../models/Student.js';

const router = Router();

// list
router.get('/', async (req, res) => {
  const page = req.query.page || 1;
  const limit = Number(req.query.limit) || 10;            // BUG 6: no upper limit
  const filter = {};
  if (req.query.search) filter.name = new RegExp(req.query.search, 'i'); // BUG 5: raw user input in RegExp
  if (req.query.branch) filter.branch = req.query.branch;
  const data = await Student.find(filter)
    .sort(req.query.sort || 'name')                       // BUG 6: any field can be used to sort
    .skip(page * limit)                                   // BUG 7: page 1 skips the first page
    .limit(limit);                                        // OPT: full Mongoose documents, every field
  const total = await Student.countDocuments(filter);    // OPT: runs after the find, not in parallel
  res.json({ data, meta: { page: Number(page), limit, total } });
});

// get one — BUG 1: a malformed id throws CastError → 500
router.get('/:id', async (req, res) => {
  const s = await Student.findById(req.params.id);
  if (!s) return res.status(404).json({ error: 'Student not found' });
  res.json(s);
});

// BUG 4: registered after "/:id", so GET /stats never reaches this handler
// OPT: loads every student into Node.js memory to calculate averages
router.get('/stats', async (_req, res) => {
  const all = await Student.find();
  const total = all.length;
  const avgCgpa = all.reduce((s, x) => s + x.cgpa, 0) / (total || 1);
  res.json({ total, avgCgpa });
});

// create — BUG 2 / BUG 3: duplicate key and validation errors fall through to a 500
router.post('/', async (req, res) => {
  const s = await Student.create(req.body);              // also accepts any field the client sends
  res.status(201).json(s);
});

// update — BUG 8: validators do not run on findByIdAndUpdate by default
router.patch('/:id', async (req, res) => {
  const s = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(s);
});

router.delete('/:id', async (req, res) => {
  await Student.findByIdAndDelete(req.params.id);
  res.json({ message: 'deleted' });
});

export default router;

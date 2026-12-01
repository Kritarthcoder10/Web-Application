// /api/notices — any logged-in user can read; only admins can post / delete
import { Router } from 'express';
import mongoose from 'mongoose';
import Notice from '../models/Notice.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// GET /api/notices
router.get('/', async (_req, res) => {
  const notices = await Notice.find().sort({ createdAt: -1 }).limit(30).populate('author', 'name').lean();
  res.json({
    data: notices.map((n) => ({ id: n._id, title: n.title, body: n.body, tag: n.tag, author: n.author?.name || 'Admin', createdAt: n.createdAt })),
  });
});

// POST /api/notices (admin)
router.post('/', requireRole('admin'), async (req, res) => {
  const { title, body, tag } = req.body || {};
  const n = await Notice.create({ title, body, tag, author: req.user._id });
  res.status(201).json({ id: n._id, title: n.title, body: n.body, tag: n.tag, author: req.user.name, createdAt: n.createdAt });
});

// DELETE /api/notices/:id (admin)
router.delete('/:id', requireRole('admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid notice id' });
  const n = await Notice.findByIdAndDelete(req.params.id);
  if (!n) return res.status(404).json({ error: 'Notice not found' });
  res.status(204).end();
});

export default router;

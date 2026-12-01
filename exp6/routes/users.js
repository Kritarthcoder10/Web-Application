// /api/users — admin only
import { Router } from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

function checkId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid user id' });
  next();
}

// GET /api/users
router.get('/', async (_req, res) => {
  const users = await User.find().sort({ createdAt: 1 });
  res.json({ data: users.map((u) => u.toSafeJSON()) });
});

// PATCH /api/users/:id/role  { role: "admin" | "student" }
router.patch('/:id/role', checkId, async (req, res) => {
  const { role } = req.body || {};
  if (!['admin', 'student'].includes(role)) return res.status(400).json({ error: 'Role must be admin or student' });
  if (req.params.id === String(req.user._id)) return res.status(400).json({ error: 'You cannot change your own role' });
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: user.toSafeJSON() });
});

// DELETE /api/users/:id
router.delete('/:id', checkId, async (req, res) => {
  if (req.params.id === String(req.user._id)) return res.status(400).json({ error: 'You cannot delete your own account' });
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.status(204).end();
});

export default router;

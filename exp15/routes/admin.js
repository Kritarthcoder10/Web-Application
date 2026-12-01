// /api/admin — admin only: overview numbers and user management
import { Router } from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Note from '../models/Note.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/overview', async (_req, res) => {
  const [users, admins, notes, [ai]] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    Note.countDocuments(),
    Note.aggregate([{ $group: { _id: null, uses: { $sum: { $size: '$ai' } } } }]),
  ]);
  res.json({ users, admins, students: users - admins, notes, aiUses: ai?.uses || 0 });
});

router.get('/users', async (_req, res) => {
  const [users, counts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(100),
    Note.aggregate([{ $group: { _id: '$owner', notes: { $sum: 1 } } }]),
  ]);
  const byOwner = Object.fromEntries(counts.map((c) => [String(c._id), c.notes]));
  res.json({ data: users.map((u) => ({ ...u.toSafeJSON(), notes: byOwner[String(u._id)] || 0 })) });
});

function checkTarget(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid user id' });
  if (req.params.id === String(req.user._id)) return res.status(400).json({ error: 'You cannot change or delete your own account here' });
  next();
}

router.patch('/users/:id/role', checkTarget, async (req, res) => {
  const role = req.body?.role;
  if (!['admin', 'student'].includes(role)) return res.status(400).json({ error: 'Role must be admin or student' });
  const u = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
  if (!u) return res.status(404).json({ error: 'User not found' });
  res.json({ user: u.toSafeJSON() });
});

router.delete('/users/:id', checkTarget, async (req, res) => {
  const u = await User.findByIdAndDelete(req.params.id);
  if (!u) return res.status(404).json({ error: 'User not found' });
  const { deletedCount } = await Note.deleteMany({ owner: u._id }); // their notes go too
  res.json({ deleted: true, notesDeleted: deletedCount });
});

export default router;

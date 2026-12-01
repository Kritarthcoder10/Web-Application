// Exp 6 — CampusBoard: authentication & authorization
// Express.js + MongoDB + bcrypt + JWT. Developed by Kritarth Sharma.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './lib/db.js';
import authRouter from './routes/auth.js';
import usersRouter from './routes/users.js';
import noticesRouter from './routes/notices.js';
import User from './models/User.js';
import Notice from './models/Notice.js';
import { DEMO_ACCOUNTS } from './seed-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4006);
const app = express();

app.set('trust proxy', 'loopback');
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => {                         // basic security headers
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' });
  if (req.path.startsWith('/api')) console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.originalUrl}`);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', experiment: 6, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/notices', noticesRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

// Central error handler — never leaks stack traces
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (err.name === 'ValidationError') {
    const details = Object.fromEntries(Object.entries(err.errors).map(([k, e]) => [k, e.message]));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.code === 11000) return res.status(409).json({ error: 'Duplicate value', details: err.keyValue });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// Seed demo accounts + notices once (development/demo only)
async function seed() {
  if (process.env.NODE_ENV === 'production') return;
  let admin = null;
  for (const acc of DEMO_ACCOUNTS) {
    let u = await User.findOne({ email: acc.email });
    if (!u) {
      u = await User.create({ name: acc.name, email: acc.email, role: acc.role, passwordHash: await bcrypt.hash(acc.password, 10) });
      console.log(`[seed] demo ${acc.role}: ${acc.email}`);
    }
    if (u.role === 'admin') admin = u;
  }
  if (admin && !(await Notice.estimatedDocumentCount())) {
    await Notice.insertMany([
      { title: 'Mid-semester exams from 15 Dec', body: 'Mid-semester exams start on 15 December. The detailed timetable is on the exam cell board.', tag: 'Exam', author: admin._id },
      { title: 'Coding club hack night', body: 'ByteClub is hosting a 6-hour hack night on 10 January in the Innovation Lab. Register by 5 January.', tag: 'Event', author: admin._id },
      { title: 'Placement drive — registrations open', body: 'Final-year students can register for the on-campus placement drive on the placement portal till 20 December.', tag: 'Placement', author: admin._id },
    ]);
    console.log('[seed] added 3 demo notices');
  }
}

await connectDB();
await User.syncIndexes();
await seed();
const server = app.listen(PORT, () => console.log(`[exp6] CampusBoard running → http://localhost:${PORT}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => { server.close(); await disconnectDB(); process.exit(0); });
}

// Exp 15 — StudyHub AI: complete AI-enabled full-stack web application
// Frontend (responsive SPA) + Express REST API + MongoDB (Atlas in the cloud) + JWT auth
// + Generative AI (Gemini / OpenAI, demo fallback) + cloud deployment (Render).
// Developed by Kritarth Sharma.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './lib/db.js';
import { pickProvider, availableProviders, MODELS } from './lib/ai.js';
import authRouter from './routes/auth.js';
import notesRouter from './routes/notes.js';
import adminRouter from './routes/admin.js';
import User from './models/User.js';
import Note from './models/Note.js';
import { DEMO_ACCOUNTS, DEMO_NOTES } from './seed-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4015);
const isProd = process.env.NODE_ENV === 'production';
const app = express();

const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com", "img-src 'self' data:", "connect-src 'self'",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

// Render sits behind one proxy → trust it so req.ip is the real visitor (rate limits work per user)
app.set('trust proxy', isProd ? 1 : 'loopback');
app.disable('x-powered-by');
app.use(compression());
app.use(express.json({ limit: '64kb' }));
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer', 'Cross-Origin-Opener-Policy': 'same-origin',
  });
  if (isProd) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store');
  next();
});
// no-cache = browser keeps the file but checks the ETag each time (cheap 304),
// so a new deploy is picked up immediately (file names have no version hash)
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res) { res.set('Cache-Control', 'no-cache'); },
}));

// ---------- API ----------
// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', experiment: 15, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', ai: pickProvider() })
);
app.get('/api/config', (_req, res) => {
  const active = pickProvider();
  res.json({ ai: { active, model: MODELS[active], demo: active === 'demo', providers: availableProviders() }, demoAccounts: process.env.SEED_DEMO !== 'false' });
});
app.use('/api/auth', authRouter);
app.use('/api/notes', notesRouter);
app.use('/api/admin', adminRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

// single-page app: unknown non-API paths return index.html
app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  if (err.name === 'ValidationError') {
    const details = Object.fromEntries(Object.entries(err.errors).map(([k, e]) => [k.split('.')[0], e.message]));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: `Invalid value for ${err.path}` });
  if (err.code === 11000) return res.status(409).json({ error: 'Duplicate value' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// ---------- demo data (set SEED_DEMO=false to disable) ----------
async function seed() {
  if (process.env.SEED_DEMO === 'false') return;
  for (const acc of DEMO_ACCOUNTS) {
    let u = await User.findOne({ email: acc.email });
    if (!u) {
      u = await User.create({ name: acc.name, email: acc.email, role: acc.role, passwordHash: await bcrypt.hash(acc.password, 10) });
      console.log(`[seed] demo ${acc.role}: ${acc.email}`);
    }
    if (acc.role === 'student' && !(await Note.exists({ owner: u._id }))) {
      await Note.insertMany(DEMO_NOTES.map((n) => ({ ...n, owner: u._id })));
      console.log(`[seed] ${DEMO_NOTES.length} demo notes for ${acc.email}`);
    }
  }
}

await connectDB();
await Promise.all([User.syncIndexes(), Note.syncIndexes()]);
await seed();
const server = app.listen(PORT, () => console.log(`[exp15] StudyHub AI → http://localhost:${PORT} (AI: ${pickProvider()})`));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { server.close(); await disconnectDB(); process.exit(0); });

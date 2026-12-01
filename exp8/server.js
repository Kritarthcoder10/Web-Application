// Exp 8 — Student Management System (MongoDB + Express)
// AI-assisted debugging & optimization. Developed by Kritarth Sharma.
//
//   npm start      → v2: debugged + optimized API (default)
//   npm run start:v1 → v1: the first AI-generated draft, kept to show the bugs (see DEBUG_LOG.md)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './lib/db.js';
import { makeStudents } from './lib/seed.js';
import Student from './models/Student.js';

const VERSION = process.argv.includes('--v1') ? 'v1' : 'v2';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4008);
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use((req, _res, next) => {
  if (req.path.startsWith('/api/')) console.log(`${new Date().toLocaleTimeString()} [${VERSION}] ${req.method} ${req.originalUrl}`);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', experiment: 8, apiVersion: VERSION, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
);

if (VERSION === 'v1') {
  // first draft: no central error handler (that was one of the bugs)
  const { default: v1 } = await import('./debugging/students.v1.js');
  app.use('/api/students', v1);
} else {
  const { default: v2 } = await import('./routes/students.js');
  app.use('/api/students', v2);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

  // [FIX 2, FIX 3] central error handler: clean JSON, correct status codes, no stack traces
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
    if (err.name === 'ValidationError') {
      const details = Object.fromEntries(Object.entries(err.errors).map(([k, e]) => [k, e.kind === 'Number' || e.name === 'CastError' ? `${k} must be a number` : e.message]));
      return res.status(400).json({ error: 'Validation failed', details });
    }
    if (err.name === 'CastError') return res.status(400).json({ error: `Invalid value for ${err.path}` });
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
      const label = field === 'rollNo' ? 'roll number' : field;
      return res.status(409).json({ error: `A student with this ${label} already exists`, details: { [field]: `This ${label} is already registered` } });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });
}

await connectDB(VERSION === 'v1' ? 'sms_v1' : 'sms'); // v1 uses its own database so bad data never reaches v2
await Student.syncIndexes(); // [OPT 1] build the indexes defined in the model
// countDocuments (exact) — estimatedDocumentCount can be stale after an unclean shutdown
if (!(await Student.countDocuments())) {
  await Student.insertMany(makeStudents(60));
  console.log('[seed] added 60 demo students');
}
const server = app.listen(PORT, () => console.log(`[exp8] Student Management System (${VERSION}) → http://localhost:${PORT}`));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { server.close(); await disconnectDB(); process.exit(0); });

// Exp 5 — LibraryDesk: CRUD web application
// Node.js + Express.js + MongoDB (Mongoose). Developed by Kritarth Sharma.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './lib/db.js';
import booksRouter from './routes/books.js';
import Book from './models/Book.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4005);
const app = express();

// ---------- Middleware ----------
app.use(express.json({ limit: '50kb' }));                     // parse JSON bodies
app.use((req, _res, next) => {                               // tiny request logger
  if (req.path.startsWith('/api')) console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.originalUrl}`);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));      // serve the UI

// ---------- Routes ----------
// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', experiment: 5, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use('/api/books', booksRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

// ---------- Central error handler ----------
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (err.name === 'ValidationError') {
    const details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: `Invalid value for ${err.path}` });
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ error: `A book with this ${field} already exists`, details: { [field]: `This ${field} is already used` } });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' }); // no stack traces to the client
});

// ---------- Seed demo data once ----------
async function seed() {
  if (await Book.estimatedDocumentCount()) return;
  await Book.insertMany([
    { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', isbn: '9780262046305', category: 'Programming', year: 2022, copies: 4, shelf: 'A-12' },
    { title: 'Clean Code', author: 'Robert C. Martin', isbn: '9780132350884', category: 'Programming', year: 2008, copies: 3, shelf: 'A-14' },
    { title: 'Database System Concepts', author: 'Abraham Silberschatz', isbn: '9780078022159', category: 'Programming', year: 2019, copies: 5, shelf: 'B-03' },
    { title: 'Higher Engineering Mathematics', author: 'B. S. Grewal', isbn: '9788174091956', category: 'Mathematics', year: 2017, copies: 6, shelf: 'C-01' },
    { title: 'Digital Design', author: 'M. Morris Mano', isbn: '9780134549897', category: 'Electronics', year: 2018, copies: 2, shelf: 'D-07' },
    { title: 'Principles of Management', author: 'P. C. Tripathi', category: 'Management', year: 2015, copies: 2, shelf: 'E-02' },
    { title: 'The Pragmatic Programmer', author: 'David Thomas', isbn: '9780135957059', category: 'Programming', year: 2019, copies: 2, shelf: 'A-15' },
  ]);
  console.log('[seed] added 7 demo books');
}

// ---------- Start ----------
await connectDB();
await Book.syncIndexes();
await seed();
const server = app.listen(PORT, () => console.log(`[exp5] LibraryDesk running → http://localhost:${PORT}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  });
}

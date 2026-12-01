// Exp 7 — PlacementHub REST API with OpenAPI (Swagger UI) docs and Postman tests
// Developed by Kritarth Sharma.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import { connectDB, disconnectDB } from './lib/db.js';
import jobsRouter from './routes/jobs.js';
import Job from './models/Job.js';
import openapi from './docs/openapi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4007);
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use((req, _res, next) => {
  if (req.path.startsWith('/api/')) console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.originalUrl}`);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));
app.use('/postman', express.static(path.join(__dirname, 'postman'))); // download the collection

// ---------- Docs ----------
app.get('/api/openapi.json', (_req, res) => res.json(openapi));
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openapi, {
    customSiteTitle: 'PlacementHub API Docs — Kritarth Sharma',
    customCssUrl: '/swagger-theme.css',
    customJs: '/swagger-namebar.js',
    swaggerOptions: { docExpansion: 'list', defaultModelsExpandDepth: 0, tryItOutEnabled: true },
  })
);

// ---------- API ----------
// the lab portal (another origin) reads this to show a live status dot
app.use('/api/health', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next(); });
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', experiment: 7, db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
);
app.use('/api/jobs', jobsRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

// ---------- Errors ----------
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
  if (err.name === 'ValidationError') {
    const details = Object.fromEntries(Object.entries(err.errors).map(([k, e]) => [k.split('.')[0], e.kind === 'Date' || e.name === 'CastError' ? `${k} has an invalid value` : e.message]));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: `Invalid value for ${err.path}` });
  if (err.code === 11000) return res.status(409).json({ error: 'This company has already posted this role', details: { role: 'Duplicate company + role' } });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// ---------- Seed ----------
async function seed() {
  if (await Job.estimatedDocumentCount()) return;
  const d = (days) => new Date(Date.now() + days * 86400000);
  await Job.insertMany([
    { company: 'Infosys', role: 'Systems Engineer', type: 'Full-time', location: 'Pune', ctcLpa: 3.6, minCgpa: 6, skills: ['Java', 'SQL'], deadline: d(12) },
    { company: 'TCS', role: 'Digital Developer', type: 'Full-time', location: 'Jaipur', ctcLpa: 7, minCgpa: 7, skills: ['DSA', 'Java'], deadline: d(8) },
    { company: 'Razorpay', role: 'SDE Intern', type: 'Internship', location: 'Bengaluru', ctcLpa: 12, minCgpa: 7.5, skills: ['JavaScript', 'Node.js', 'DSA'], deadline: d(5) },
    { company: 'Zoho', role: 'Member Technical Staff', type: 'Full-time', location: 'Chennai', ctcLpa: 8.4, minCgpa: 6.5, skills: ['C++', 'DSA'], deadline: d(15) },
    { company: 'Wipro', role: 'Project Engineer', type: 'Full-time', location: 'Hyderabad', ctcLpa: 3.5, minCgpa: 6, skills: ['Python'], deadline: d(20) },
    { company: 'Flipkart', role: 'Web Developer Intern', type: 'Internship', location: 'Remote', ctcLpa: 6, minCgpa: 8, skills: ['React', 'JavaScript'], deadline: d(3) },
  ]);
  console.log('[seed] added 6 demo jobs');
}

await connectDB();
await Job.syncIndexes();
await seed();
const server = app.listen(PORT, () => {
  console.log(`[exp7] PlacementHub API → http://localhost:${PORT}`);
  console.log(`[exp7] Swagger UI     → http://localhost:${PORT}/api-docs`);
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { server.close(); await disconnectDB(); process.exit(0); });

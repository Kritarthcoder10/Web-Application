// Starts Exp 6 (CampusBoard) for testing:
// - its own in-memory MongoDB (your demo data in exp6/.data is never touched)
// - a fixed test JWT secret, a random free port
import { spawn } from 'node:child_process';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

const here = path.dirname(fileURLToPath(import.meta.url));
export const APP_DIR = path.resolve(here, '..', '..', 'exp6');
export const TEST_SECRET = 'exp14-test-secret-not-for-production';

const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

export async function startApp() {
  const mongo = await MongoMemoryServer.create();
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: APP_DIR,
    env: { ...process.env, PORT: String(port), MONGODB_URI: mongo.getUri('campusboard_test'), JWT_SECRET: TEST_SECRET, NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(base + '/api/health'); if (r.ok) break; } catch { /* not up yet */ }
    if (child.exitCode !== null) throw new Error('CampusBoard exited during start:\n' + log);
    await new Promise((r) => setTimeout(r, 150));
  }
  return {
    base,
    log: () => log,
    async stop() { child.kill(); await mongo.stop(); },
  };
}

// small fetch helper used by every test
export async function call(base, method, url, { body, token, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined || raw !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const t0 = performance.now();
  const res = await fetch(base + url, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const ms = performance.now() - t0;
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text, headers: res.headers, ms };
}

export const DEMO = { admin: { email: 'admin@campusboard.test', password: 'Admin@2026' }, student: { email: 'student@campusboard.test', password: 'Student@2026' } };

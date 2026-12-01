// End-to-end API tests for StudyHub AI (own in-memory MongoDB, test secret, random port)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let mongo; let child; let base;
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function call(method, url, { body, token } = {}) {
  const h = {}; if (body) h['Content-Type'] = 'application/json'; if (token) h.Authorization = `Bearer ${token}`;
  const r = await fetch(base + url, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text, headers: r.headers };
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  const port = await freePort();
  child = spawn(process.execPath, ['server.js'], { cwd: APP, env: { ...process.env, PORT: String(port), MONGODB_URI: mongo.getUri('studyhub_test'), JWT_SECRET: 'test-secret', NODE_ENV: 'test' }, stdio: 'ignore' });
  base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/api/health')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 150)); }
});
after(async () => { child?.kill(); await mongo?.stop(); });

let alice; let bob; let admin; let noteId;

test('health + config', async () => {
  const h = await call('GET', '/api/health');
  assert.equal(h.status, 200); assert.equal(h.json.db, 'connected');
  assert.equal((await call('GET', '/api/config')).json.ai.active, 'demo');
});

test('register two students and log in the demo admin', async () => {
  const a = await call('POST', '/api/auth/register', { body: { name: 'Alice', email: 'alice@example.com', password: 'Strong123' } });
  const b = await call('POST', '/api/auth/register', { body: { name: 'Bob', email: 'bob@example.com', password: 'Strong123', role: 'admin' } });
  assert.equal(a.status, 201); assert.equal(b.json.user.role, 'student', 'role from the body is ignored');
  alice = a.json.token; bob = b.json.token;
  admin = (await call('POST', '/api/auth/login', { body: { email: 'admin@studyhub.test', password: 'Admin@2026' } })).json.token;
  assert.ok(admin);
});

test('notes need a login', async () => {
  assert.equal((await call('GET', '/api/notes')).status, 401);
});

test('create, read, update a note (validation too)', async () => {
  const bad = await call('POST', '/api/notes', { token: alice, body: { title: 'x', content: 'short' } });
  assert.equal(bad.status, 400); assert.ok(bad.json.details.title && bad.json.details.content);
  const c = await call('POST', '/api/notes', { token: alice, body: { title: 'TCP vs UDP', subject: 'CN', content: 'TCP is connection oriented and reliable. UDP is connectionless and faster.', tags: 'cn, exam' } });
  assert.equal(c.status, 201); assert.deepEqual(c.json.tags, ['cn', 'exam']);
  noteId = c.json._id;
  const u = await call('PUT', `/api/notes/${noteId}`, { token: alice, body: { pinned: true, title: 'TCP vs UDP (unit 2)' } });
  assert.equal(u.json.pinned, true);
  const list = await call('GET', '/api/notes?search=udp', { token: alice });
  assert.equal(list.json.data.length, 1); assert.deepEqual(list.json.subjects, ['CN']);
});

test('another student cannot see, edit or delete it (404)', async () => {
  assert.equal((await call('GET', `/api/notes/${noteId}`, { token: bob })).status, 404);
  assert.equal((await call('PUT', `/api/notes/${noteId}`, { token: bob, body: { title: 'hacked' } })).status, 404);
  assert.equal((await call('DELETE', `/api/notes/${noteId}`, { token: bob })).status, 404);
  assert.equal((await call('GET', '/api/notes', { token: bob })).json.data.length, 0);
});

test('AI on a note: saved with the note, validated, own notes only', async () => {
  const r = await call('POST', `/api/notes/${noteId}/ai`, { token: alice, body: { mode: 'summarize', level: 'exam' } });
  assert.equal(r.status, 201); assert.equal(r.json.result.mode, 'summarize'); assert.match(r.json.result.text, /Summary/);
  assert.equal((await call('POST', `/api/notes/${noteId}/ai`, { token: alice, body: { mode: 'poem' } })).status, 400);
  assert.equal((await call('POST', `/api/notes/${noteId}/ai`, { token: bob, body: { mode: 'quiz' } })).status, 404);
  const n = await call('GET', `/api/notes/${noteId}`, { token: alice });
  assert.equal(n.json.ai.length, 1);
  assert.equal((await call('DELETE', `/api/notes/${noteId}/ai/${n.json.ai[0]._id}`, { token: alice })).status, 204);
});

test('dashboard stats', async () => {
  const s = await call('GET', '/api/notes/stats', { token: alice });
  assert.equal(s.json.notes, 1); assert.equal(s.json.bySubject[0].subject, 'CN');
});

test('admin: overview and users; students are blocked', async () => {
  assert.equal((await call('GET', '/api/admin/overview', { token: alice })).status, 403);
  const o = await call('GET', '/api/admin/overview', { token: admin });
  assert.ok(o.json.users >= 4); assert.ok(o.json.notes >= 4);
  const users = await call('GET', '/api/admin/users', { token: admin });
  assert.doesNotMatch(users.text, /passwordHash|\$2[aby]\$/);
  const bobRow = users.json.data.find((u) => u.email === 'bob@example.com');
  const del = await call('DELETE', `/api/admin/users/${bobRow.id}`, { token: admin });
  assert.equal(del.status, 200);
  assert.equal((await call('GET', '/api/auth/me', { token: bob })).status, 401, 'deleted user token stops working');
});

test('delete note → 204, then 404', async () => {
  assert.equal((await call('DELETE', `/api/notes/${noteId}`, { token: alice })).status, 204);
  assert.equal((await call('GET', `/api/notes/${noteId}`, { token: alice })).status, 404);
});

test('security headers and SPA fallback', async () => {
  const r = await call('GET', '/notes/anything');
  assert.equal(r.status, 200); assert.match(r.text, /Kritarth Sharma/);
  assert.ok(r.headers.get('content-security-policy')); assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal((await call('GET', '/api/nope')).status, 404);
});

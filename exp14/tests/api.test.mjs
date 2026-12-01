// API / integration tests — the real Express server with its own in-memory MongoDB
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, DEMO } from '../lib/app-under-test.mjs';

let app; let adminToken; let studentToken;
before(async () => {
  app = await startApp();
  adminToken = (await call(app.base, 'POST', '/api/auth/login', { body: DEMO.admin })).json.token;
  studentToken = (await call(app.base, 'POST', '/api/auth/login', { body: DEMO.student })).json.token;
});
after(async () => app?.stop());

test('health endpoint answers 200', async () => {
  const r = await call(app.base, 'GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.json.db, 'connected');
});

test('register → 201 with a token; same email again → 409', async () => {
  const body = { name: 'New Student', email: 'new.student@example.com', password: 'Strong123' };
  const r1 = await call(app.base, 'POST', '/api/auth/register', { body });
  assert.equal(r1.status, 201);
  assert.ok(r1.json.token);
  const r2 = await call(app.base, 'POST', '/api/auth/register', { body: { ...body, email: 'NEW.student@example.com' } });
  assert.equal(r2.status, 409);
});

test('register validation → 400 with a message per field', async () => {
  const r = await call(app.base, 'POST', '/api/auth/register', { body: { name: 'A', email: 'bad', password: 'short' } });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.json.details).sort(), ['email', 'name', 'password']);
});

test('login with the right password → 200, wrong password → 401', async () => {
  assert.equal((await call(app.base, 'POST', '/api/auth/login', { body: DEMO.student })).status, 200);
  const bad = await call(app.base, 'POST', '/api/auth/login', { body: { ...DEMO.student, password: 'Wrong1234' } });
  assert.equal(bad.status, 401);
});

test('GET /api/auth/me needs a token', async () => {
  assert.equal((await call(app.base, 'GET', '/api/auth/me')).status, 401);
  const r = await call(app.base, 'GET', '/api/auth/me', { token: studentToken });
  assert.equal(r.status, 200);
  assert.equal(r.json.user.role, 'student');
});

test('student can read notices but cannot post them', async () => {
  assert.equal((await call(app.base, 'GET', '/api/notices', { token: studentToken })).status, 200);
  const r = await call(app.base, 'POST', '/api/notices', { token: studentToken, body: { title: 'Hack', body: 'Students should not post.' } });
  assert.equal(r.status, 403);
});

test('admin can post and delete a notice', async () => {
  const c = await call(app.base, 'POST', '/api/notices', { token: adminToken, body: { title: 'Lab viva', body: 'Viva on Friday at 10 AM.', tag: 'Exam' } });
  assert.equal(c.status, 201);
  assert.equal((await call(app.base, 'DELETE', `/api/notices/${c.json.id}`, { token: adminToken })).status, 204);
});

test('admin user management: list, cannot delete self', async () => {
  const list = await call(app.base, 'GET', '/api/users', { token: adminToken });
  assert.equal(list.status, 200);
  const me = list.json.data.find((u) => u.email === DEMO.admin.email);
  assert.equal((await call(app.base, 'DELETE', `/api/users/${me.id}`, { token: adminToken })).status, 400);
});

test('static page is served with the student name bar', async () => {
  const r = await call(app.base, 'GET', '/');
  assert.equal(r.status, 200);
  assert.match(r.text, /Kritarth Sharma/);
});

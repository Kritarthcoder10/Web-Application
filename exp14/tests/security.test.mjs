// SECURITY tests — each one is a real attack against the running app (OWASP Top 10 based)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { startApp, call, DEMO, TEST_SECRET, APP_DIR } from '../lib/app-under-test.mjs';

let app; let studentToken; let studentId;
before(async () => {
  app = await startApp();
  const r = await call(app.base, 'POST', '/api/auth/login', { body: DEMO.student });
  studentToken = r.json.token;
  studentId = r.json.user.id;
});
after(async () => app?.stop());

// ---- A03 Injection ----
test('[A03] NoSQL operator injection in login is rejected', async () => {
  const r = await call(app.base, 'POST', '/api/auth/login', { body: { email: { $ne: null }, password: { $ne: null } } });
  assert.notEqual(r.status, 200, 'must never log in');
  assert.ok(!r.json?.token);
});

test('[A03] ReDoS: a 15 000-character crafted email is answered quickly', async () => {
  const evil = 'a@' + 'a.'.repeat(7500) + '!';
  const r = await call(app.base, 'POST', '/api/auth/register', { body: { name: 'Evil', email: evil, password: 'Strong123' } });
  assert.equal(r.status, 400);
  assert.ok(r.ms < 300, `server took ${Math.round(r.ms)} ms (regex backtracking blocks the event loop)`);
});

// ---- A07 Identification & authentication failures ----
test('[A07] JWT with "alg: none" is rejected', async () => {
  const p = Buffer.from(JSON.stringify({ sub: studentId, role: 'admin' })).toString('base64url');
  const r = await call(app.base, 'GET', '/api/auth/me', { token: `eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.${p}.` });
  assert.equal(r.status, 401);
});

test('[A07] JWT signed with a different secret is rejected', async () => {
  const forged = jwt.sign({ sub: studentId, role: 'admin' }, 'guessed-secret', { expiresIn: '1h' });
  assert.equal((await call(app.base, 'GET', '/api/users', { token: forged })).status, 401);
});

test('[A07] expired JWT is rejected', async () => {
  const old = jwt.sign({ sub: studentId, role: 'student', exp: Math.floor(Date.now() / 1000) - 60 }, TEST_SECRET);
  const r = await call(app.base, 'GET', '/api/auth/me', { token: old });
  assert.equal(r.status, 401);
  assert.match(r.json.error, /expired/i);
});

test('[A07] login does not reveal whether an email exists (same message AND similar time)', async () => {
  const known = []; const unknown = [];
  for (let i = 0; i < 4; i++) {
    known.push(await call(app.base, 'POST', '/api/auth/login', { body: { email: `student@campusboard.test`, password: `Wrong${i}abcd` }, headers: { 'X-Forwarded-For': `10.0.0.${i}` } }));
    unknown.push(await call(app.base, 'POST', '/api/auth/login', { body: { email: `nobody${i}@example.com`, password: 'Wrong1234' } }));
  }
  assert.equal(known[0].json.error, unknown[0].json.error);
  const avg = (a) => a.reduce((s, r) => s + r.ms, 0) / a.length;
  const k = avg(known); const u = avg(unknown);
  assert.ok(u > k * 0.5, `unknown e-mail answered in ${u.toFixed(1)} ms vs known ${k.toFixed(1)} ms — the timing difference reveals which accounts exist`);
});

test('[A07] brute force: 6th wrong password for one account is blocked (429)', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call(app.base, 'POST', '/api/auth/login', { body: { email: 'locktest@example.com', password: 'Nope12345' } });
  assert.equal(last.status, 429);
});

test('[A04] registration is rate-limited (no mass account creation)', async () => {
  let blocked = false;
  for (let i = 0; i < 25 && !blocked; i++) {
    const r = await call(app.base, 'POST', '/api/auth/register', { body: { name: 'Bot', email: `bot${i}.${Date.now()}@example.com`, password: 'Strong123' } });
    if (r.status === 429) blocked = true;
  }
  assert.ok(blocked, '25 sign-ups in a row were all accepted');
});

// ---- A01 Broken access control ----
test('[A01] a student cannot make themself admin (mass assignment on register)', async () => {
  const r = await call(app.base, 'POST', '/api/auth/register', { body: { name: 'Sneaky', email: `sneaky.${Date.now()}@example.com`, password: 'Strong123', role: 'admin' } });
  assert.equal(r.json?.user?.role ?? 'student', 'student');
});

test('[A01] student token cannot list or delete users', async () => {
  assert.equal((await call(app.base, 'GET', '/api/users', { token: studentToken })).status, 403);
  assert.equal((await call(app.base, 'DELETE', `/api/users/${studentId}`, { token: studentToken })).status, 403);
});

// ---- A02 Cryptographic failures / data exposure ----
test('[A02] password hash never appears in any API response', async () => {
  const login = await call(app.base, 'POST', '/api/auth/login', { body: DEMO.admin });
  const me = await call(app.base, 'GET', '/api/auth/me', { token: login.json.token });
  const users = await call(app.base, 'GET', '/api/users', { token: login.json.token });
  for (const r of [login, me, users]) assert.doesNotMatch(r.text, /passwordHash|\$2[aby]\$/);
});

// ---- A05 Security misconfiguration ----
test('[A05] security headers are set (CSP, nosniff, frame, referrer)', async () => {
  const r = await call(app.base, 'GET', '/');
  const h = r.headers;
  const missing = ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy'].filter((k) => !h.get(k));
  assert.deepEqual(missing, []);
  assert.equal(h.get('x-powered-by'), null);
});

test('[A05] errors never leak stack traces or file paths', async () => {
  const r = await call(app.base, 'POST', '/api/auth/login', { raw: '{"email": ' });
  assert.equal(r.status, 400);
  assert.doesNotMatch(r.text, /at \w+ \(|node_modules|[A-Z]:\\/);
});

test('[A05] oversized request body is refused (413)', async () => {
  const r = await call(app.base, 'POST', '/api/auth/register', { body: { name: 'x'.repeat(30_000), email: 'big@example.com', password: 'Strong123' } });
  assert.equal(r.status, 413);
});

// ---- A03 XSS (stored) ----
test('[A03] front end renders notices with textContent, not innerHTML (no stored XSS)', () => {
  const js = fs.readFileSync(path.join(APP_DIR, 'public', 'app.js'), 'utf8');
  const noticeBlock = js.slice(js.indexOf('async function loadNotices'), js.indexOf('// ---------- users (admin)'));
  assert.ok(noticeBlock.length > 100, 'could not find the notices renderer');
  assert.doesNotMatch(noticeBlock, /innerHTML\s*=\s*[^'"`]*\bn\./, 'notice fields must not be written with innerHTML');
});

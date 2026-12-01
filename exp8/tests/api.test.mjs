// API tests (Node.js built-in test runner + fetch).
// Start the server first, then:  npm test
// Each test is named after the bug it guards against (see DEBUG_LOG.md).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const BASE = (process.env.BASE_URL || 'http://localhost:4008') + '/api/students';
const uid = Date.now().toString().slice(-4);
const created = [];

async function call(method, path = '', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML or empty body */ }
  return { status: res.status, json, text, type: res.headers.get('content-type') || '' };
}

const student = (n) => ({ name: `Test Student ${n}`, rollNo: `23TS${'ABCDE'[n]}${uid}`, email: `test${uid}.${n}@college.edu`, branch: 'CSE', year: 3, cgpa: 8.1, attendance: 80 });

before(async () => {
  const r = await call('POST', '', student(1));
  assert.equal(r.status, 201, 'setup: could not create a test student');
  created.push(r.json._id);
});

after(async () => {
  for (const id of created) await call('DELETE', '/' + id);
});

test('happy path: list returns data + meta', async () => {
  const r = await call('GET', '?limit=5');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.json.data));
  assert.ok(r.json.data.length <= 5);
});

test('BUG 1: malformed id returns 400 JSON (not a 500 crash)', async () => {
  const r = await call('GET', '/abc123');
  assert.equal(r.status, 400, `got ${r.status}`);
  assert.match(r.type, /json/);
});

test('BUG 2: duplicate roll number returns 409 with a clear message', async () => {
  const r = await call('POST', '', { ...student(1), email: `other${uid}@college.edu` });
  assert.equal(r.status, 409, `got ${r.status}`);
  assert.ok(r.json?.details?.rollNo, 'details.rollNo should explain the conflict');
  assert.doesNotMatch(r.text, /E11000/, 'raw MongoDB error must not leak');
});

test('BUG 3: invalid body returns 400 with per-field details', async () => {
  const r = await call('POST', '', { name: 'X', rollNo: 'abc', email: 'nope', branch: 'Arts', year: 7, cgpa: 11 });
  assert.equal(r.status, 400, `got ${r.status}`);
  for (const f of ['name', 'rollNo', 'email', 'branch', 'year', 'cgpa']) assert.ok(r.json?.details?.[f], `missing error for ${f}`);
});

test('BUG 4: GET /stats reaches the stats handler', async () => {
  const r = await call('GET', '/stats');
  assert.equal(r.status, 200, `got ${r.status}`);
  assert.equal(typeof r.json.total, 'number');
});

test('BUG 5: special characters in search do not crash the server', async () => {
  const r = await call('GET', '?search=' + encodeURIComponent('(['));
  assert.equal(r.status, 200, `got ${r.status}`);
});

test('BUG 6: limit is capped and unknown sort keys are rejected', async () => {
  const big = await call('GET', '?limit=100000');
  assert.ok(big.json.data.length <= 100, `returned ${big.json.data.length} rows`);
  const s = await call('GET', '?sort=email');
  assert.equal(s.status, 400, `got ${s.status}`);
});

test('BUG 7: page 1 starts with the first record', async () => {
  const all = await call('GET', '?sort=name&limit=3&page=1');
  const first = await call('GET', '?sort=name&limit=1&page=1');
  assert.equal(first.json.data[0]._id, all.json.data[0]._id);
});

test('BUG 8: PATCH validates values (cgpa 15 rejected)', async () => {
  const r = await call('PATCH', '/' + created[0], { cgpa: 15 });
  assert.equal(r.status, 400, `got ${r.status}`);
  const after = await call('GET', '/' + created[0]);
  assert.equal(after.json.cgpa, 8.1, 'stored value must not change');
});

test('delete returns 204 and the record is gone', async () => {
  const c = await call('POST', '', student(2));
  const d = await call('DELETE', '/' + c.json._id);
  assert.equal(d.status, 204, `got ${d.status}`);
  const g = await call('GET', '/' + c.json._id);
  assert.equal(g.status, 404);
});

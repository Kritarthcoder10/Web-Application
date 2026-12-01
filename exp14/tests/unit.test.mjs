// UNIT tests — pure pieces of Exp 6 tested without a server
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP_DIR, TEST_SECRET } from '../lib/app-under-test.mjs';

process.env.JWT_SECRET = TEST_SECRET; // the auth middleware reads it when imported
const mod = (p) => import(pathToFileURL(path.join(APP_DIR, p)).href);
const { default: User } = await mod('models/User.js');
const { requireRole, signToken } = await mod('middleware/auth.js');
const jwt = (await import('jsonwebtoken')).default;

function fakeRes() {
  return { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
}

test('User.toSafeJSON never contains the password hash', () => {
  const u = new User({ name: 'Test', email: 'T@Example.com', passwordHash: '$2b$10$abc', role: 'student' });
  const safe = u.toSafeJSON();
  assert.equal(safe.email, 't@example.com', 'email is stored lower-case');
  assert.ok(!('passwordHash' in safe));
});

test('User model rejects an invalid email and an unknown role', () => {
  const u = new User({ name: 'X', email: 'not-an-email', passwordHash: 'h', role: 'superuser' });
  const err = u.validateSync();
  assert.ok(err.errors.email);
  assert.ok(err.errors.role);
  assert.ok(err.errors.name, 'name shorter than 2 characters');
});

test('requireRole("admin") blocks a student with 403', () => {
  const res = fakeRes();
  let nextCalled = false;
  requireRole('admin')({ user: { role: 'student' } }, res, () => { nextCalled = true; });
  assert.equal(res.code, 403);
  assert.equal(nextCalled, false);
});

test('requireRole("admin") lets an admin through', () => {
  let nextCalled = false;
  requireRole('admin')({ user: { role: 'admin' } }, fakeRes(), () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('signToken puts only id, role and name in a 1-hour HS256 token', () => {
  const token = signToken({ _id: 'abc123', role: 'student', name: 'Riya', passwordHash: 'secret' });
  const { header, payload } = jwt.decode(token, { complete: true });
  assert.equal(header.alg, 'HS256');
  assert.deepEqual(Object.keys(payload).sort(), ['exp', 'iat', 'name', 'role', 'sub']);
  assert.equal(payload.exp - payload.iat, 3600);
});

# Exp 14 — Testing, debugging, performance & security analysis

Kritarth Sharma · B.Tech CSE, JECRC University

**App under test:** Exp 6 *CampusBoard* (Express + MongoDB + bcrypt + JWT), the AI-generated login / roles app.  
**Measured:** 2026-12-01 · Node v24.15 · each run uses its own in-memory MongoDB (demo data untouched).

## Summary

| | Before | After |
|---|---|---|
| Tests passing (unit + API + security) | 24/29 | **29/29** |
| Security tests failing | 5 | **0** |
| npm audit vulnerabilities | 0 | 0 |
| Lighthouse Performance | 86 | **85** |
| Lighthouse Accessibility | 100 | **100** |
| Lighthouse Best Practices | 96 | **100** |
| Lighthouse SEO | 100 | **100** |
| GET /api/notices p50 / p95 | 4.6 / 6.7 ms | 4.3 / 5.4 ms |
| GET /api/auth/me p50 / p95 | 1.7 / 3.6 ms | 1.9 / 2.6 ms |
| CSS caching | `public, max-age=0` | `public, max-age=3600` |
| Compression | (none) | gzip |

Lighthouse Performance moves ±2 between runs (86 → 85 is noise). The remaining cost is the render-blocking Google Fonts stylesheet; self-hosting the fonts would remove it.
API latency was already low (a few ms locally); the index mainly matters as the notices collection grows.

## Method

1. **Test plan** — unit (model, middleware, token), API (every route, both roles), security (attacks mapped to the OWASP Top 10).
2. **Baseline run** — `npm run qa:before`: tests, `npm audit`, Lighthouse (desktop, headless Chrome), API latency with 300 notices.
3. **AI-assisted debugging** — each failing test and Lighthouse issue was given to the AI assistant to find the root cause; the fix was reviewed and applied in `exp6/`.
4. **Re-run** — `npm run qa:after`, same scripts, same data.
5. **Report** — this file + the dashboard (`index.html`).

## Findings (all fixed)

| # | Severity | OWASP | Finding | Root cause | Fix |
|---|---|---|---|---|---|
| F1 | High | A03 Injection / input validation | **No length limit on email and name** — Security test sent a 15 000-character crafted email: the account was created (HTTP 201) and stored. | validateRegister only ran a regex; it never checked length (the model's maxlength on name was not reached because the email check came first). | Reject emails over 254 characters before the regex and names over 60 characters (routes/auth.js). |
| F2 | Medium | A07 Authentication failures | **Login response time revealed which emails are registered** — Unknown email answered in 2.9 ms, known email (wrong password) in 81.8 ms — the message was the same but the timing was not. | bcrypt.compare (slow on purpose) only ran when the user existed. | Always run one bcrypt comparison — against a dummy hash when the user does not exist. |
| F3 | Medium | A04 Insecure design | **No rate limit on registration** — 25 accounts were created in a row from one IP. | Only login had brute-force protection. | Allow at most 10 new accounts per IP per 15 minutes (429 after that). |
| F4 | Medium | A05 Security misconfiguration | **No Content-Security-Policy header** — Header check: content-security-policy missing. The JWT is kept in localStorage, so any XSS could steal it. | Only nosniff, X-Frame-Options and Referrer-Policy were set. | Strict CSP (scripts only from self, fonts from Google Fonts, frame-ancestors none) + Cross-Origin-Opener-Policy; Cache-Control: no-store on API responses. |
| F5 | Low | A05 Security misconfiguration | **Oversized request body returned 500** — A 30 KB register body got HTTP 500 "Something went wrong" instead of 413. | The error handler did not map express.json's entity.too.large error. | Return 413 Request body is too large. |
| F6 | Low | Best practice (Lighthouse) | **Console error on every page load** — Lighthouse: "Browser errors were logged to the console" (Best Practices 96). | No favicon, so the browser's /favicon.ico request returned 404. | Inline SVG favicon in index.html (Best Practices 100). |
| F7 | Low | Code review | **Failed-login map could grow forever** — Review of routes/auth.js: entries were only deleted when the same email logged in again. | No clean-up of old entries — memory grows with every new email tried. | Clean up expired entries every 10 minutes. |
| F8 | Low | A02 Cryptographic failures | **Production could start with an auto-generated JWT secret** — Review of lib/db.js: without JWT_SECRET the server silently creates a development secret. | Development convenience applied in every environment. | Refuse to start when NODE_ENV=production and JWT_SECRET is missing. |

## Performance changes

- **compression middleware** — HTML 9.5 KB → 2.9 KB, CSS 9.9 KB → 2.8 KB, JS 14.7 KB → 4.8 KB over the network (~70 % smaller)
- **Cache-Control for CSS/JS (1 hour), no-cache for HTML, no-store for API** — repeat visits reuse CSS/JS; personal API data is never cached
- **index on notices.createdAt** — newest-first list uses the index instead of sorting in memory

## Checks that already passed

- npm audit: 0 known vulnerabilities in dependencies
- NoSQL operator injection in login is rejected
- JWT alg:none, wrong-secret and expired tokens are rejected
- role cannot be set during registration (mass assignment)
- students get 403 on admin routes
- password hashes never appear in responses
- errors do not leak stack traces
- notices are rendered with textContent (no stored XSS)
- brute-force lock after 5 wrong passwords

## Test list (after)

| Suite | Test | Before | After |
|---|---|---|---|
| api | health endpoint answers 200 | ✓ | ✓ |
| api | register → 201 with a token; same email again → 409 | ✓ | ✓ |
| api | register validation → 400 with a message per field | ✓ | ✓ |
| api | login with the right password → 200, wrong password → 401 | ✓ | ✓ |
| api | GET /api/auth/me needs a token | ✓ | ✓ |
| api | student can read notices but cannot post them | ✓ | ✓ |
| api | admin can post and delete a notice | ✓ | ✓ |
| api | admin user management: list, cannot delete self | ✓ | ✓ |
| api | static page is served with the student name bar | ✓ | ✓ |
| security | [A03] NoSQL operator injection in login is rejected | ✓ | ✓ |
| security | [A03] ReDoS: a 15 000-character crafted email is answered quickly | ✖ | ✓ |
| security | [A07] JWT with &quot;alg: none&quot; is rejected | ✓ | ✓ |
| security | [A07] JWT signed with a different secret is rejected | ✓ | ✓ |
| security | [A07] expired JWT is rejected | ✓ | ✓ |
| security | [A07] login does not reveal whether an email exists (same message AND similar time) | ✖ | ✓ |
| security | [A07] brute force: 6th wrong password for one account is blocked (429) | ✓ | ✓ |
| security | [A04] registration is rate-limited (no mass account creation) | ✖ | ✓ |
| security | [A01] a student cannot make themself admin (mass assignment on register) | ✓ | ✓ |
| security | [A01] student token cannot list or delete users | ✓ | ✓ |
| security | [A02] password hash never appears in any API response | ✓ | ✓ |
| security | [A05] security headers are set (CSP, nosniff, frame, referrer) | ✖ | ✓ |
| security | [A05] errors never leak stack traces or file paths | ✓ | ✓ |
| security | [A05] oversized request body is refused (413) | ✖ | ✓ |
| security | [A03] front end renders notices with textContent, not innerHTML (no stored XSS) | ✓ | ✓ |
| unit | User.toSafeJSON never contains the password hash | ✓ | ✓ |
| unit | User model rejects an invalid email and an unknown role | ✓ | ✓ |
| unit | requireRole(&quot;admin&quot;) blocks a student with 403 | ✓ | ✓ |
| unit | requireRole(&quot;admin&quot;) lets an admin through | ✓ | ✓ |
| unit | signToken puts only id, role and name in a 1-hour HS256 token | ✓ | ✓ |

Raw output: `results/before-tests.txt`, `results/after-tests.txt`, `results/before.json`, `results/after.json`.

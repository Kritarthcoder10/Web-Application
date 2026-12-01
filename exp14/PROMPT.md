# Exp 14 — AI Prompts Used

## Prompt 1 — test plan and tests
Act as a QA engineer and application-security reviewer for my Express + MongoDB + JWT app
(Exp 6 CampusBoard). Write tests with Node's built-in test runner (node:test) that start the
app on a free port with its own in-memory MongoDB and a test JWT secret:
- unit: User.toSafeJSON hides the hash, model validation, requireRole, token payload
- API: health, register (201 / 409 / 400), login (200 / 401), /me, notices for both roles,
  admin user management, static page
- security, one test per attack, labelled with the OWASP Top 10 category: NoSQL operator
  injection, ReDoS / oversized email, JWT alg:none, forged secret, expired token, user
  enumeration by response time, brute-force lock, sign-up flood, mass assignment of role,
  access control, password-hash exposure, security headers (CSP, nosniff, frame, referrer),
  stack-trace leaks, oversized body (413), stored XSS in the notice renderer.

## Prompt 2 — performance
Write a script that seeds 300 notices, measures p50 / p95 latency of GET /api/notices and
/api/auth/me over 150 requests, checks Cache-Control and Content-Encoding headers, and runs
Lighthouse (desktop, headless Chrome) for performance, accessibility, best practices and SEO.

## Prompt 3 — debugging
Here are the failing tests and Lighthouse issues from the baseline run. For each one explain
the root cause in one or two sentences and give the smallest safe fix:
1. a 15 000-character email was accepted (201)
2. unknown email answers in 2.9 ms, known email in 81.8 ms
3. 25 sign-ups in a row were accepted
4. no Content-Security-Policy header
5. 30 KB body returns 500 instead of 413
6. "Browser errors were logged to the console"
Also review routes/auth.js and lib/db.js for memory growth and unsafe production defaults.

## Prompt 4 — report
Produce a before / after table, a findings table (severity, OWASP category, finding, root
cause, fix) and a dashboard page in the same warm UI as my other experiments with the
student bar "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 14".

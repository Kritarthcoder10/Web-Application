# Exp 14 — Testing, debugging, performance & security analysis

Kritarth Sharma · B.Tech CSE, JECRC University

QA toolkit for **Exp 6 CampusBoard**. Every run starts its own copy of the app with an
in-memory MongoDB and a test JWT secret, so your demo data is never touched.

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp14
npm install
npm test            # unit + API + security tests (29)
npm run qa:after    # tests + npm audit + Lighthouse + latency → results/after.json
```

Open the dashboard: serve this folder (e.g. `python -m http.server 5514`) and open
http://localhost:5514 — it reads `results/before.json`, `results/after.json`, `results/findings.json`.

## Files

| File | What |
|---|---|
| `tests/unit.test.mjs` | model, role middleware, JWT payload |
| `tests/api.test.mjs` | every route for student and admin |
| `tests/security.test.mjs` | OWASP-based attacks: NoSQL injection, ReDoS, JWT alg:none / forged / expired, user enumeration by timing, brute force, sign-up flood, mass assignment, access control, hash exposure, headers, stack traces, oversized body, stored XSS |
| `perf/measure.mjs` | Lighthouse (headless Chrome) + API p50/p95 + caching / compression headers |
| `qa.mjs` | runs everything, writes `results/<label>.json` |
| `REPORT.md` | before / after tables, findings with root cause and fix |
| `index.html` | QA dashboard |

Result: **24/29 → 29/29 tests**, 8 findings fixed in `exp6/` (marked `[Exp14 FIX n]` / `[Exp14 PERF n]` in the code).

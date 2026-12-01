# Exp 8 — Student Management System (MongoDB + Express)

Kritarth Sharma · B.Tech CSE, JECRC University

Database-driven student records with AI-assisted **debugging** (`DEBUG_LOG.md`) and
**optimization** (`OPTIMIZATION.md`).

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp8
npm install
npm start
```

Open http://localhost:4008 — 60 demo students are seeded on first start
(local MongoDB in `.data/db` unless `MONGODB_URI` is set).

## Practical demo

| Command | What it shows |
|---|---|
| `npm run start:v1` | The first AI-generated draft with 8 bugs (separate `sms_v1` database) |
| `npm test` (with a server running) | 10 API tests — v1: 1 pass / 9 fail · v2: 10 / 10 pass |
| `npm start` | The debugged + optimized v2 |
| `npm run bench` | Before/after timings on 20,000 students (own temporary MongoDB) |

Saved evidence: `debugging/test-results-v1.txt`, `debugging/test-results-v2.txt`,
`debugging/v1-raw-responses.txt`, `bench/bench-report.md`.

In the app, the **Query diagnostics** card shows `explain()` for the current filters
(IXSCAN = index used, COLLSCAN = full scan).

## API (v2)

| Method | Route | Notes |
|---|---|---|
| GET | /api/students?search=&branch=&year=&defaulters=true&sort=&page=&limit= | limit ≤ 100, sort whitelist |
| GET | /api/students/stats | one `$facet` aggregation |
| GET | /api/students/diagnostics?… | explain() of the list query |
| GET | /api/students/:id | 400 bad id · 404 |
| POST | /api/students | 201 + Location · 400 · 409 duplicate roll no / email |
| PUT | /api/students/:id | full update |
| PATCH | /api/students/:id | partial, validators run |
| DELETE | /api/students/:id | 204 · 404 |

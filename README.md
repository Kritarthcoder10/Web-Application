# Web Development using AI — Lab (2026-27)

**Kritarth Sharma** · B.Tech CSE, JECRC University

All 15 lab experiments in one repository. Every page shows a student bar with my name and the
experiment number.

## Live

**Lab portal — all 15 experiments in one place: https://kritarth-webdev-lab.vercel.app**

| Exp | App | Live |
|---|---|---|
| 1–4, 14 | Static pages (portfolio, CodeNest, StudyDesk, ByteClub, QA report) | Vercel — linked from the portal |
| 5 | LibraryDesk | https://librarydesk-kritarth.onrender.com |
| 6 | CampusBoard | https://campusboard-kritarth.onrender.com |
| 7 | PlacementHub API | https://placementhub-kritarth.onrender.com |
| 8 | Student Management | https://sms-kritarth.onrender.com |
| 9 | StudyMate AI | https://studymate-kritarth.onrender.com |
| 10 | JU Assist (unofficial) | https://juassist-kritarth.onrender.com |
| 11 | PostCraft | https://postcraft-kritarth.onrender.com |
| 12 | PixelMuse | https://pixelmuse-kritarth.onrender.com |
| 15 | StudyHub AI | https://studyhub-kritarth.onrender.com |

Render free services sleep when idle — the first visit can take ~50 s. Exp 5–8 and 15 share one
MongoDB Atlas cluster, each in its own database. The portal source is in `portal/`
(`node scripts/build-static.mjs` builds `dist/`).

## Experiments

| # | Experiment | Stack | Run |
|---|---|---|---|
| 1 | Responsive personal portfolio | HTML5, CSS3 | open `exp1/index.html` |
| 2 | Startup landing page — CodeNest | Bootstrap 5.3 | open `exp2/index.html` |
| 3 | StudyDesk — DOM manipulation | Vanilla JS | open `exp3/index.html` |
| 4 | ByteClub — multi-page site, forms & validation | HTML, CSS, JS | open `exp4/index.html` |
| 5 | LibraryDesk — CRUD | Node, Express, MongoDB | `cd exp5; npm install; npm start` → :4005 |
| 6 | CampusBoard — authentication & roles | Express, MongoDB, bcrypt, JWT | `cd exp6; npm start` → :4006 |
| 7 | PlacementHub — REST API, OpenAPI, Postman | Express, MongoDB, Swagger, Newman | `cd exp7; npm start` → :4007 |
| 8 | Student Management — debugging & optimization | Express, MongoDB, node:test | `cd exp8; npm start` → :4008 |
| 9 | StudyMate AI — text generation | Express, Gemini / OpenAI | `cd exp9; npm start` → :4009 |
| 10 | JU Assist — AI chatbot (unofficial, student project) | Express, Gemini / OpenAI | `cd exp10; npm start` → :4010 |
| 11 | PostCraft — AI content generator | Express, Gemini / OpenAI | `cd exp11; npm start` → :4011 |
| 12 | PixelMuse — AI image generation & captioning | Express, Pollinations, Gemini vision | `cd exp12; npm start` → :4012 |
| 13 | Deployment & version control | Git, GitHub, Vercel, Render, GitHub Actions | see `exp13/DEPLOYMENT.md` |
| 14 | Testing, security & performance (on Exp 6) | node:test, OWASP checks, Lighthouse | `cd exp14; npm test` |
| 15 | StudyHub AI — complete AI full-stack app | SPA, Express, MongoDB Atlas, JWT, Gemini / OpenAI, Render | `cd exp15; npm start` → :4015 |

Each experiment folder has its own `README.md` and the AI prompt used (`PROMPT.md`).
AI experiments (9–12) run in **demo mode** without API keys; copy `.env.example` to `.env` to add keys.
MongoDB experiments (5–8, 15) start a local MongoDB automatically when `MONGODB_URI` is not set.

## Version control

- Branch `main` is the release branch; work happens on feature branches and is merged by pull request.
- Commit messages follow Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `ci:`.
- Releases are tagged (`v1.0.0` = Experiments 1–13).
- CI (`.github/workflows/ci.yml`) builds the static portal, starts Exp 12 and checks `/api/health`,
  and syntax-checks every server file on each push and pull request.
- Secrets (`.env`), local databases (`.data/`) and `node_modules/` are never committed.

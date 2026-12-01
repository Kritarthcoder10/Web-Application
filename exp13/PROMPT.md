# Exp 13 — AI Prompt Used

Act as a DevOps engineer. Take my "webdev-lab" folder (15 lab experiments: static HTML/CSS/JS
sites and Node.js/Express apps) and set up version control and deployment.

VERSION CONTROL
- Initialise one Git repository with a .gitignore for node_modules, .env files (keep
  .env.example), local databases (.data/), generated images, build output and OS files.
- Scan for secrets before the first commit.
- Make one commit per experiment using Conventional Commits (feat / fix / docs / chore / ci),
  then tag the submitted version v1.0.0. main is protected; changes come through pull requests.

DEPLOYMENT
- Static: a build script that copies Experiments 1–4 into dist/ with a portal index page
  (student name bar, links to each experiment); vercel.json with the build command and output
  folder; auto-deploy on push and preview deployments for pull requests.
- Backend: render.yaml Blueprint for Experiment 12 (Express): rootDir exp12, npm ci,
  npm start, health check /api/health, Node 22, optional secret env vars set in the dashboard.
- CI: a GitHub Actions workflow that builds the portal, starts Exp 12 and checks /api/health,
  and runs node --check on every server file.

DELIVERABLES
- Root README with an experiment index and live links.
- DEPLOYMENT.md: architecture diagram, step-by-step checklist, environment-variable table,
  smoke-test list, rollback procedure, and a table of common deployment failures with fixes.

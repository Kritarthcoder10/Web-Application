# Exp 13 — Deployment & version control

Kritarth Sharma · B.Tech CSE, JECRC University

## Architecture

```
            git push (main)
 laptop ─────────────────────▶ GitHub repo ──┬──▶ GitHub Actions CI  (build + health check + syntax)
                                             ├──▶ Vercel  → static lab portal (Exp 1–4)   [auto deploy + PR previews]
                                             └──▶ Render  → Exp 12 PixelMuse (Node/Express) [auto deploy, /api/health]
```

| Part | Platform | Config file | Build | Start / output |
|---|---|---|---|---|
| Lab portal (Exp 1–4) | Vercel | `vercel.json` | `node scripts/build-static.mjs` | `dist/` |
| PixelMuse (Exp 12) | Render (free web service) | `render.yaml` | `npm ci` (in `exp12/`) | `npm start`, health `/api/health` |
| CI | GitHub Actions | `.github/workflows/ci.yml` | — | 3 jobs on every push / PR |

## Version control steps (done)

1. `git init -b main` in `webdev-lab/`, `.gitignore` for `node_modules/`, `.env`, `.data/`, `generated/`, `dist/`.
2. Secret scan before the first commit (no `.env`, keys or tokens in tracked files).
3. One commit per experiment with Conventional Commit messages (`feat(exp5): …`), then `ci:` and `docs:` commits.
4. Tag `v1.0.0` for the submitted version.
5. Push `main` and the tag to GitHub.

## Deployment checklist

**Vercel (lab portal)** — live at https://kritarth-webdev-lab.vercel.app
1. `vercel login` (browser sign-in).
2. `node scripts/build-static.mjs` builds `dist/` (Exp 1–4 + portal page).
3. `cd dist; vercel link --project kritarth-webdev-lab; vercel deploy --prod`.
   (Deploying from the repo root made the Vercel CLI auto-detect `render.yaml` as a second
   "service" and refuse the top-level build settings, so the built `dist/` folder is deployed.)
4. Optional: Project → Settings → Git → connect the repo with Root Directory `./` for automatic deploys.

**Render (PixelMuse)** — live at https://pixelmuse-kritarth.onrender.com
1. render.com → New → Blueprint → pick the repo. Render reads `render.yaml`.
2. Optional environment variables (Render dashboard → Environment): `GEMINI_API_KEY` (AI captions), `POLLINATIONS_KEY` (higher image limits).
3. Deploy. Render calls `/api/health`; the service turns "Live" when it answers 200.

## Environment variables

| Variable | Where | Needed? | Purpose |
|---|---|---|---|
| `PORT` | Render (set automatically) | auto | port the Express server listens on |
| `NODE_VERSION` | `render.yaml` | yes | Node.js 22 on Render |
| `GEMINI_API_KEY` | Render dashboard | optional | real AI captions / prompt enhancer |
| `POLLINATIONS_KEY` | Render dashboard | optional | Pollinations gateway (higher limits) |
| `PIXELMUSE_URL` | Vercel dashboard | optional | link from the portal to the Render app |

Secrets live only in the platform dashboards or a local `.env` — never in Git.

## Smoke test after each deploy

- [ ] Vercel URL opens the portal; Exp 1–4 links open and show the student bar.
- [ ] Exp 2 Bootstrap modal opens; Exp 4 register form shows validation errors.
- [ ] Render URL → `/api/health` returns `{"status":"ok","experiment":12}`.
- [ ] PixelMuse generates one image (wait 45 s between images on the free tier).
- [ ] GitHub → Actions shows the latest CI run green.

## Rollback

- **Vercel:** Deployments → pick the last good deployment → *Promote to Production* (instant).
- **Render:** Events → pick the last good deploy → *Rollback*.
- **Git:** `git revert <bad-commit>` and push (history stays intact; never force-push `main`).

## Common problems

| Problem | Cause | Fix |
|---|---|---|
| Vercel 404 on `/exp1/` | output directory not `dist` | keep `vercel.json`; redeploy |
| Render build fails `npm ci` | `package-lock.json` missing | commit the lock file in `exp12/` |
| Render "port scan timeout" | server not using `PORT` | `server.js` already reads `process.env.PORT` |
| First Render request takes ~50 s | free instances sleep after 15 min idle | open the URL once before the demo |
| "Free limit reached" on images | Pollinations: 1 image / 45 s per IP | wait, or add `POLLINATIONS_KEY` |
| Gallery empty after Render restart | free Render disk is not persistent | expected on the free plan |

// Builds the static "lab portal" for Vercel: copies Exp 1–4 into dist/ and writes an index page.
// Vercel runs:  node scripts/build-static.mjs   (see vercel.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const STATIC = [
  { dir: 'exp1', title: 'Responsive Personal Portfolio', tech: 'HTML5 · CSS3', icon: '🧑‍💻' },
  { dir: 'exp2', title: 'Startup Landing Page — CodeNest', tech: 'Bootstrap 5.3', icon: '🚀' },
  { dir: 'exp3', title: 'StudyDesk — DOM Manipulation', tech: 'Vanilla JavaScript', icon: '📚' },
  { dir: 'exp4', title: 'ByteClub — Multi-page Site with Forms', tech: 'HTML · CSS · JS validation', icon: '🧩' },
];
const SERVER_APPS = [
  ['exp5', 'LibraryDesk — CRUD (Express + MongoDB)'], ['exp6', 'CampusBoard — Auth & JWT'], ['exp7', 'PlacementHub — REST API + Postman'],
  ['exp8', 'Student Management — Debugging & Optimization'], ['exp9', 'StudyMate AI — Text Generation'], ['exp10', 'JU Assist — AI Chatbot'],
  ['exp11', 'PostCraft — AI Content Generator'], ['exp12', 'PixelMuse — AI Image Studio'],
];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
for (const e of STATIC) {
  fs.cpSync(path.join(root, e.dir), path.join(dist, e.dir), {
    recursive: true,
    filter: (src) => !/node_modules|PROMPT\.md$|README\.md$/.test(src),
  });
}

const renderUrl = process.env.PIXELMUSE_URL || 'https://pixelmuse-kritarth.onrender.com';
const cards = STATIC.map((e, i) => `
      <a class="card" href="/${e.dir}/">
        <span class="num">Exp ${i + 1}</span><span class="icon">${e.icon}</span>
        <strong>${e.title}</strong><span class="tech">${e.tech}</span>
      </a>`).join('');
const others = SERVER_APPS.map(([d, t]) => `<li><span class="num">${d.replace('exp', 'Exp ')}</span> ${t}${d === 'exp12' ? ` — <a href="${renderUrl}">live on Render ↗</a>` : ''}</li>`).join('');
const built = new Date().toISOString().slice(0, 10);

fs.writeFileSync(path.join(dist, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Web Development using AI Lab — Kritarth Sharma</title>
<meta name="description" content="Lab experiments of Kritarth Sharma, B.Tech CSE, JECRC University — Web Development using AI." />
<link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />
<style>
  :root { --cream:#fffaf2; --sand:#f7efe1; --turmeric:#f2b233; --chili:#c8442a; --leaf:#1f6b4e; --ink:#1f2328; --muted:#5f6670; --line:#e7dfd1; }
  * { box-sizing: border-box; } body { margin:0; background:var(--cream); color:var(--ink); font:16px/1.6 "DM Sans",system-ui,sans-serif; }
  .bar { background:var(--ink); color:rgba(255,255,255,.85); font-size:.85rem; } .bar div { width:min(100% - 32px,1080px); margin:auto; padding:8px 0; display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 16px; }
  .bar strong { color:#fff; } main { width:min(100% - 32px,1080px); margin:auto; padding:36px 0 48px; }
  h1 { font-family:"Bricolage Grotesque",sans-serif; font-size:clamp(2rem,5vw,3rem); line-height:1.1; margin:0 0 8px; } h1 span { color:var(--chili); }
  h2 { font-family:"Bricolage Grotesque",sans-serif; margin:36px 0 14px; font-size:1.35rem; }
  .lead { color:var(--muted); max-width:62ch; margin:0; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:16px; margin-top:24px; }
  .card { display:flex; flex-direction:column; gap:4px; padding:20px; background:#fff; border:1px solid var(--line); border-radius:16px; box-shadow:0 10px 30px rgba(31,35,40,.07); color:var(--ink); text-decoration:none; transition:transform .15s; }
  .card:hover { transform:translateY(-3px); } .card strong { font-size:1.05rem; } .icon { font-size:1.8rem; }
  .num { align-self:flex-start; padding:2px 10px; font-size:.75rem; font-weight:700; color:var(--chili); background:rgba(200,68,42,.1); border-radius:999px; }
  .tech { font-size:.85rem; color:var(--muted); }
  ul { list-style:none; padding:0; margin:0; display:grid; gap:8px; } li { padding:12px 16px; background:#fff; border:1px solid var(--line); border-radius:12px; }
  li .num { margin-right:6px; } a { color:var(--chili); font-weight:700; }
  footer { margin-top:40px; color:var(--muted); font-size:.85rem; text-align:center; }
</style>
</head>
<body>
<div class="bar"><div><span><strong>Kritarth Sharma</strong> | B.Tech CSE, JECRC University</span><span>Web Development using AI Lab · 2026-27</span></div></div>
<main>
  <h1>Web Development <span>using AI</span> — Lab</h1>
  <p class="lead">Experiments 1–4 run right here as static pages (deployed on Vercel). The Node.js / Express experiments are listed below; Experiment 12 is live on Render.</p>
  <div class="grid">${cards}
  </div>
  <h2>Server experiments (Node.js · Express · MongoDB · AI APIs)</h2>
  <ul>${others}</ul>
  <footer>Built ${built} from GitHub · Designed &amp; developed by Kritarth Sharma</footer>
</main>
</body>
</html>`);
console.log(`[build] static portal → dist/ (${STATIC.length} experiments)`);

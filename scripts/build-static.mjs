// Builds the static lab portal for Vercel → dist/
//   /            portal (portal/*: all 15 experiments with live status)
//   /exp1–exp4/  static experiments
//   /exp14/      QA dashboard (page + results JSON)
// Server experiments (5–12, 15) run on Render and are linked from the portal.
// Run:  node scripts/build-static.mjs   (see vercel.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const skip = (src) => !/node_modules|PROMPT\.md$|README\.md$/.test(src);

// clean dist/ but keep .vercel (the CLI link to the kritarth-webdev-lab project)
fs.mkdirSync(dist, { recursive: true });
for (const f of fs.readdirSync(dist)) if (f !== '.vercel') fs.rmSync(path.join(dist, f), { recursive: true, force: true });

fs.cpSync(path.join(root, 'portal'), dist, { recursive: true, filter: skip });
for (const dir of ['exp1', 'exp2', 'exp3', 'exp4']) {
  fs.cpSync(path.join(root, dir), path.join(dist, dir), { recursive: true, filter: skip });
}
const qa = path.join(dist, 'exp14');
fs.mkdirSync(path.join(qa, 'results'), { recursive: true });
for (const f of ['index.html', 'dashboard.css', 'dashboard.js']) fs.copyFileSync(path.join(root, 'exp14', f), path.join(qa, f));
for (const f of ['before.json', 'after.json', 'findings.json']) fs.copyFileSync(path.join(root, 'exp14', 'results', f), path.join(qa, 'results', f));

const count = (d) => fs.readdirSync(d, { recursive: true }).length;
console.log(`[build] lab portal → dist/ (${count(dist)} files)`);

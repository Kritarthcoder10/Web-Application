// Exp 8 — optimization benchmark
// Starts its own temporary MongoDB, loads 20,000 students, and measures each
// optimization "before" vs "after". Run:  npm run bench
// Results are printed and written to bench/bench-report.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { makeStudents } from '../lib/seed.js';

const N = Number(process.env.BENCH_N || 20000);
const RUNS = 15;
const dir = path.dirname(fileURLToPath(import.meta.url));

const server = await MongoMemoryServer.create();
await mongoose.connect(server.getUri('sms_bench'));
const col = mongoose.connection.db.collection('students');

// lightweight model (no indexes declared) for the Mongoose-document vs .lean() test
const Student = mongoose.model('BenchStudent', new mongoose.Schema({
  name: String, rollNo: String, email: String, branch: String, year: Number, cgpa: Number, attendance: Number,
}, { timestamps: true, autoIndex: false }), 'students');

console.log(`Inserting ${N.toLocaleString()} students…`);
const docs = makeStudents(N, 7).map((d) => ({ ...d, createdAt: new Date(), updatedAt: new Date() }));
for (let i = 0; i < docs.length; i += 5000) await col.insertMany(docs.slice(i, i + 5000));
const sampleRoll = docs[Math.floor(N * 0.73)].rollNo;

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
async function time(fn) {
  await fn(); // warm-up
  const t = [];
  for (let i = 0; i < RUNS; i++) { const t0 = performance.now(); await fn(); t.push(performance.now() - t0); }
  return Math.round(median(t) * 100) / 100;
}
async function explain(cursor) {
  const e = await cursor.explain('executionStats');
  const s = e.executionStats;
  let p = e.queryPlanner.winningPlan; p = p.queryPlan || p;
  const stages = []; for (let q = p; q; q = q.inputStage || q.inputStages?.[0]) stages.push(q.stage);
  return { plan: stages.join('→'), docs: s.totalDocsExamined, keys: s.totalKeysExamined };
}

const rows = [];
const queries = [
  { name: 'Top 10 CSE students by CGPA', idx: [{ branch: 1, cgpa: -1 }], run: () => col.find({ branch: 'CSE' }).sort({ cgpa: -1 }).limit(10) },
  { name: 'Find one student by roll number', idx: [{ rollNo: 1 }], run: () => col.find({ rollNo: sampleRoll }).limit(1) },
  { name: 'Attendance defaulters (< 75%), first 20', idx: [{ attendance: 1 }], run: () => col.find({ attendance: { $lt: 75 } }).sort({ attendance: 1 }).limit(20) },
  { name: '3rd-year ECE students, first 20', idx: [{ year: 1, branch: 1 }], run: () => col.find({ year: 3, branch: 'ECE' }).limit(20) },
];

// ---- OPT 1: indexes ----
for (const q of queries) {
  await col.dropIndexes(); // fair "before": only the default _id index exists
  const before = await explain(q.run());
  const tBefore = await time(() => q.run().toArray());
  for (const k of q.idx) await col.createIndex(k);
  const after = await explain(q.run());
  const tAfter = await time(() => q.run().toArray());
  rows.push({ group: 'OPT 1 — indexes', name: q.name, before: `${tBefore} ms · ${before.plan} · ${before.docs.toLocaleString()} docs`, after: `${tAfter} ms · ${after.plan} · ${after.docs.toLocaleString()} docs`, gain: tBefore / tAfter });
}

// restore all indexes for the remaining measurements
for (const q of queries) for (const k of q.idx) await col.createIndex(k);

// ---- OPT 2: .lean() ----
{
  const tDocs = await time(() => Student.find({ branch: 'IT' }).limit(1000));
  const tLean = await time(() => Student.find({ branch: 'IT' }).limit(1000).lean());
  rows.push({ group: 'OPT 2 — .lean()', name: 'Read 1,000 students (read-only list)', before: `${tDocs} ms · Mongoose documents`, after: `${tLean} ms · plain objects`, gain: tDocs / tLean });
}

// ---- OPT 3: projection ----
{
  const tAll = await time(() => Student.find({ branch: 'ME' }).limit(1000).lean());
  const tProj = await time(() => Student.find({ branch: 'ME' }, 'name rollNo branch cgpa').limit(1000).lean());
  rows.push({ group: 'OPT 3 — projection', name: 'Read 1,000 students, only list columns', before: `${tAll} ms · all fields`, after: `${tProj} ms · 4 fields`, gain: tAll / tProj });
}

// ---- OPT 4: parallel list + count ----
{
  const filter = { branch: 'CE' };
  const seq = async () => { await col.find(filter).sort({ cgpa: -1 }).limit(10).toArray(); await col.countDocuments(filter); };
  const par = () => Promise.all([col.find(filter).sort({ cgpa: -1 }).limit(10).toArray(), col.countDocuments(filter)]);
  const tSeq = await time(seq);
  const tPar = await time(par);
  rows.push({ group: 'OPT 4 — Promise.all', name: 'Page of results + total count', before: `${tSeq} ms · one after the other`, after: `${tPar} ms · in parallel`, gain: tSeq / tPar });
}

// ---- OPT 5: aggregation instead of JS loops ----
{
  const js = async () => {
    const all = await Student.find();
    const by = {};
    for (const s of all) { by[s.branch] ??= { n: 0, sum: 0 }; by[s.branch].n++; by[s.branch].sum += s.cgpa; }
    return by;
  };
  const agg = () => col.aggregate([{ $group: { _id: '$branch', n: { $sum: 1 }, avg: { $avg: '$cgpa' } } }]).toArray();
  const tJs = await time(js);
  const tAgg = await time(agg);
  rows.push({ group: 'OPT 5 — aggregation', name: `Branch-wise count + avg CGPA (${N.toLocaleString()} students)`, before: `${tJs} ms · load all into Node.js`, after: `${tAgg} ms · $group in MongoDB`, gain: tJs / tAgg });
}

// ---- report ----
const fmtGain = (g) => (g >= 1.05 ? `${g.toFixed(1)}× faster` : g <= 0.95 ? `${(1 / g).toFixed(1)}× slower` : 'about the same');
let md = `# Exp 8 — Optimization benchmark\n\n` +
  `Measured on ${new Date().toLocaleString('en-IN')} · ${N.toLocaleString()} students · median of ${RUNS} runs · Node ${process.version} · MongoDB ${(await mongoose.connection.db.admin().serverInfo()).version}\n\n` +
  `| Optimization | Query | Before | After | Result |\n|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.group} | ${r.name} | ${r.before} | ${r.after} | **${fmtGain(r.gain)}** |\n`;
md += `\n"docs" = documents MongoDB had to examine (from \`explain('executionStats')\`). COLLSCAN = full collection scan, IXSCAN = index scan.\n`;
fs.writeFileSync(path.join(dir, 'bench-report.md'), md);
console.log('\n' + md);

await mongoose.disconnect();
await server.stop();

# Exp 8 — Optimization (AI-assisted)

Kritarth Sharma · B.Tech CSE, JECRC University

After the bugs were fixed (see `DEBUG_LOG.md`), the AI assistant was asked to review the
queries for performance. Each suggestion was **measured** with `npm run bench`, which loads
20,000 students into a temporary MongoDB and times every query before and after
(median of 15 runs, plus `explain('executionStats')` to see how MongoDB ran it).

Measured on 1/12/2026, 4:50:27 pm · 20,000 students · median of 15 runs · Node v24.15.0 · MongoDB 8.2.6

| Optimization | Query | Before | After | Result |
|---|---|---|---|---|
| OPT 1 — indexes | Top 10 CSE students by CGPA | 10.6 ms · SORT→COLLSCAN · 20,000 docs | 0.79 ms · LIMIT→FETCH→IXSCAN · 10 docs | **13.4× faster** |
| OPT 1 — indexes | Find one student by roll number | 6.46 ms · LIMIT→COLLSCAN · 14,601 docs | 0.67 ms · EXPRESS_IXSCAN · 1 docs | **9.6× faster** |
| OPT 1 — indexes | Attendance defaulters (< 75%), first 20 | 11.3 ms · SORT→COLLSCAN · 20,000 docs | 0.74 ms · LIMIT→FETCH→IXSCAN · 20 docs | **15.3× faster** |
| OPT 1 — indexes | 3rd-year ECE students, first 20 | 0.91 ms · LIMIT→COLLSCAN · 383 docs | 0.74 ms · LIMIT→FETCH→IXSCAN · 20 docs | **1.2× faster** |
| OPT 2 — .lean() | Read 1,000 students (read-only list) | 9.05 ms · Mongoose documents | 6.05 ms · plain objects | **1.5× faster** |
| OPT 3 — projection | Read 1,000 students, only list columns | 5.89 ms · all fields | 4.78 ms · 4 fields | **1.2× faster** |
| OPT 4 — Promise.all | Page of results + total count | 2.61 ms · one after the other | 2.47 ms · in parallel | **1.1× faster** |
| OPT 5 — aggregation | Branch-wise count + avg CGPA (20,000 students) | 151.69 ms · load all into Node.js | 11.48 ms · $group in MongoDB | **13.2× faster** |

"docs" = documents MongoDB had to examine (from `explain('executionStats')`). COLLSCAN = full collection scan, IXSCAN = index scan.

## What each optimization does

**OPT 1 — indexes** (`models/Student.js`)
Without an index MongoDB reads every document (COLLSCAN) and, for sorted queries, sorts them in memory.
With the right index it walks the index (IXSCAN) and stops after the first N matches —
e.g. "top 10 CSE students" went from examining 20,000 documents to 10.
Indexes added: `rollNo` (unique), `email` (unique), `{ branch: 1, cgpa: -1, _id: 1 }`, `{ year: 1, branch: 1 }`, `{ attendance: 1, _id: 1 }`.
The unique indexes also enforce "no duplicate roll number / email" at the database level.

**OPT 2 — `.lean()`** — read-only lists return plain JavaScript objects instead of full Mongoose
documents (no getters, change tracking or methods), so less CPU and memory per row.

**OPT 3 — projection** — the list endpoint asks only for the columns it shows
(`name rollNo email branch year cgpa attendance`), so less data travels from MongoDB to Node.js.

**OPT 4 — `Promise.all`** — the page of results and the total count are independent, so they run at the same time.

**OPT 5 — aggregation** — `/stats` uses one `$facet` / `$group` pipeline inside MongoDB instead of
loading every student into Node.js and looping over them.

**OPT 6 — index matches the sort (found with the diagnostics card)**
The API sorts by `cgpa` and then `_id` (tie-breaker for stable pagination). With the index
`{ branch: 1, cgpa: -1 }` the plan still had an in-memory `SORT` stage. Adding `_id` to the index
removed it:

| Query (60 students) | Before | After |
|---|---|---|
| `branch=CSE&sort=-cgpa` | `SORT → FETCH → IXSCAN` · 21 docs examined for 10 returned | `LIMIT → FETCH → IXSCAN` · 10 examined, 10 returned |
| `defaulters=true&sort=attendance` | `SORT → FETCH → IXSCAN` · 27 docs examined | `LIMIT → FETCH → IXSCAN` · 10 examined, 10 returned |

## Honest notes
- OPT 3 and OPT 4 give small gains on a local machine with 20,000 rows; they matter more with a
  remote database (Atlas) where network time is larger.
- The "3rd-year ECE" query was already fast without an index because matching rows are common
  and it stops after 20; the index still cut documents examined from 383 to 20.
- Indexes are not free: each insert/update also updates every index, so only indexes used by real queries were added.
- Text search uses a case-insensitive "contains" regex on name/email, which cannot use an index;
  roll-number search uses an anchored `^` regex, which can.

## See it live
The **Query diagnostics** card in the app (`GET /api/students/diagnostics`) runs `explain()` on the
current filters and shows whether the list query used an index.

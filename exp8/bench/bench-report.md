# Exp 8 — Optimization benchmark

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

# Exp 8 — AI Prompts Used

## Prompt 1 — first implementation
Build a Student Management System with Express.js and MongoDB (Mongoose).
Student: name, rollNo (unique, format 23BCS1234), email (unique), branch CSE | IT | ECE | ME | CE,
year 1–4, cgpa 0–10, attendance 0–100 %, timestamps.
Routes under /api/students: list with search / branch filter / sort / pagination, get one,
create, update (PATCH), delete, and /stats with total and average CGPA. Seed 60 demo students.

## Prompt 2 — debugging
Here is the output of my API test suite (node:test) run against the first version.
For each failing test, explain the root cause and give the minimal fix:
1. GET /api/students/abc123 returns 500 with a CastError stack trace.
2. Duplicate roll number returns 500 with "E11000 duplicate key".
3. Invalid body (cgpa 11, branch "Arts") returns 500 instead of field errors.
4. GET /api/students/stats returns a CastError for value "stats".
5. ?search=([ crashes with "Invalid regular expression".
6. ?limit=100000 returns every row and any field is accepted in ?sort=.
7. With limit=3, page=1 returns the 4th–6th records.
8. PATCH { cgpa: 15 } succeeds and stores 15.
Return clean JSON errors (400 / 404 / 409) from one central error handler, never stack traces.

## Prompt 3 — optimization
Review the fixed API for MongoDB performance. Suggest indexes for the real queries
(lookup by roll number, branch + top CGPA, year + branch, attendance defaulters),
use .lean() and projection for read-only lists, run list + count in parallel, and compute
/stats with an aggregation pipeline instead of loading every document.
Write a benchmark that loads 20,000 students and measures each change before and after
(median of several runs, with explain('executionStats') documents examined).
Add a /diagnostics endpoint that returns the query plan for the current filters.

## UI
Sticky student bar "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 8";
stats cards, branch-wise bar chart, filterable table with pagination, add/edit form
(POST / PUT) with server-side error display, two-click delete, and a "Query diagnostics" card.
Warm UI matching the earlier experiments.

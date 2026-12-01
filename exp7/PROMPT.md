# Exp 7 — AI Prompt Used

Design, document and test a RESTful API called "PlacementHub" for campus placement and
internship openings, using Node.js, Express.js and MongoDB (Mongoose).

RESOURCE — Job
- company (2–80, required), role (2–80, required), type: Internship | Full-time
- location (required), ctcLpa (0–100, required), minCgpa (0–10, default 0)
- skills: up to 10 strings, deadline (date, required), status: open | closed (default open)
- timestamps; unique compound index on company + role (case-insensitive)

ENDPOINTS (base /api/jobs)
- GET /        ?search=&type=&status=&minCtc=&cgpa=&sort=&page=&limit=
               search matches company / role / skills (escaped regex);
               cgpa returns only jobs the student is eligible for (minCgpa ≤ cgpa);
               sort whitelist: deadline | -ctc | company | newest;
               invalid query values → 400 with per-parameter details;
               response { data, meta: { page, limit, total, pages } }
- GET /:id     200, 400 malformed id, 404 unknown
- POST /       201 + Location header; validation → 400; duplicate → 409
- PUT /:id     full replace (keep createdAt)
- PATCH /:id   partial update
- DELETE /:id  204
- GET /api/health

DOCUMENTATION
- Write a complete OpenAPI 3.0.3 document: info (with the developer's name), servers, tags,
  component schemas (JobInput, JobPatch, Job, JobList, Error), query/path parameters,
  request bodies and every response code (200, 201, 204, 400, 404, 409) with examples.
- Serve Swagger UI at /api-docs and the raw spec at /api/openapi.json.
- Theme Swagger UI to the lab's light warm style and add the student bar
  "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 7".

POSTMAN
- Generate a Postman v2.1 collection in dependency order:
  health → list → create (save {{jobId}}) → get → put → patch → filters → error cases
  → delete → get deleted (404). Every request has pm.test assertions
  (status code, response shape, business rules such as eligibility and sort order).
- Matching environment file with {{baseUrl}} and {{jobId}}.
- Use a fresh {{runId}} per run so the collection can be run again and again.
- Run it with Newman (npm run test:postman) and save the report.

OVERVIEW PAGE
- Same warm UI as earlier experiments: links to Swagger UI / OpenAPI JSON / Postman files,
  an endpoint table, and a live GET /api/jobs request builder showing the real response.

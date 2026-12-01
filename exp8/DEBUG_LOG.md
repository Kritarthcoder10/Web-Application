# Exp 8 — Debugging log (AI-assisted)

Kritarth Sharma · B.Tech CSE, JECRC University

**Process:** the first AI-generated draft of the students API (`debugging/students.v1.js`)
worked for the happy path. An automated test suite (`tests/api.test.mjs`, Node's built-in
test runner) was then run against it, the failures were given to the AI assistant to explain
the root cause, and each fix was applied in `routes/students.js` (v2) and re-tested.

| | v1 (first draft) | v2 (debugged) |
|---|---|---|
| Tests passed | **1 / 10** | **10 / 10** |
| Raw output | `debugging/test-results-v1.txt` | `debugging/test-results-v2.txt` |

Real v1 responses are saved in `debugging/v1-raw-responses.txt`.
To see the bugs live: `npm run start:v1` (uses a separate database `sms_v1`).

---

## BUG 1 — malformed id crashes with 500
- **Symptom:** `GET /api/students/abc123` → `500` HTML page containing
  `CastError: Cast to ObjectId failed for value "abc123"` and the full stack trace with file paths.
- **Root cause:** Mongoose throws a `CastError` when the id is not a valid ObjectId; there was no check and no error handler.
- **Fix:** `checkId` middleware returns `400 { error: "Invalid student id" }` before querying. **[FIX 1]**
- **Test:** `BUG 1: malformed id returns 400 JSON`

## BUG 2 — duplicate roll number leaks a raw MongoDB error
- **Symptom:** creating a student with an existing roll number → `500` with
  `MongoServerError: E11000 duplicate key error … index: rollNo_1`.
- **Root cause:** the unique index correctly rejected the insert, but error code `11000` was not handled.
- **Fix:** central error handler maps `11000` → `409 { error: "A student with this roll number already exists", details: { rollNo } }`. **[FIX 2]**
- **Test:** `BUG 2: duplicate roll number returns 409`

## BUG 3 — validation errors return 500
- **Symptom:** `POST` with `cgpa: 11`, `branch: "Arts"` … → `500` HTML page.
- **Root cause:** `ValidationError` from Mongoose was never converted to a client error.
- **Fix:** error handler returns `400 { error: "Validation failed", details: { field: message } }`. **[FIX 3]**
- **Test:** `BUG 3: invalid body returns 400 with per-field details`

## BUG 4 — `/stats` is unreachable
- **Symptom:** `GET /api/students/stats` → `500 CastError … value "stats"`.
- **Root cause:** Express matches routes in order; `/:id` was registered before `/stats`, so `"stats"` was treated as an id.
- **Fix:** register `/stats` and `/diagnostics` **before** `/:id`. **[FIX 4]**
- **Test:** `BUG 4: GET /stats reaches the stats handler`

## BUG 5 — special characters in search crash the server
- **Symptom:** `GET /api/students?search=([` → `500 SyntaxError: Invalid regular expression: /([/i`.
- **Root cause:** user input was passed directly to `new RegExp()` — also a ReDoS risk.
- **Fix:** escape regex metacharacters before building the pattern. **[FIX 5]**
- **Test:** `BUG 5: special characters in search do not crash the server`

## BUG 6 — no limit cap, any sort field allowed
- **Symptom:** `?limit=100000` returned every row; `?sort=email` (or any field) was accepted.
- **Root cause:** query values were used without checks.
- **Fix:** `limit` capped at 100; `sort` must be a key of a whitelist map, otherwise `400`. **[FIX 6]**
- **Test:** `BUG 6: limit is capped and unknown sort keys are rejected`

## BUG 7 — page 1 skips the first page
- **Symptom:** with `limit=3`, `page=1` returned the 4th–6th names; the first three only appeared at `page=0`.
- **Root cause:** `skip(page * limit)` instead of `skip((page - 1) * limit)`.
- **Fix:** correct offset and `page` clamped to ≥ 1. **[FIX 7]**
- **Test:** `BUG 7: page 1 starts with the first record`

## BUG 8 — PATCH saves invalid values
- **Symptom:** `PATCH { cgpa: 15 }` → `200`, and the stored CGPA became 15.
- **Root cause:** `findByIdAndUpdate` does not run schema validators unless `runValidators: true` is passed. v1 also passed the whole `req.body`, so any field could be written.
- **Fix:** `runValidators: true` + only whitelisted fields are accepted. **[FIX 8]**
- **Test:** `BUG 8: PATCH validates values`

## Also fixed while debugging
- DELETE returned `200 { message }` even for unknown ids → now `204`, and `404` when the student does not exist.
- No `Location` header on create → added.
- No JSON 404 for unknown `/api/*` routes → added.

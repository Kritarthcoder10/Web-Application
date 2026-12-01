# Exp 5 — AI Prompt Used

You are a backend engineer. Generate a complete CRUD web application called "LibraryDesk"
— a department library book manager — using Node.js, Express.js and MongoDB (Mongoose),
with a plain HTML/CSS/JS front end served by the same Express server.

DATA MODEL — Book
- title: required, trimmed, 2–150 chars
- author: required, max 100 chars
- isbn: optional, unique when present (sparse index), 10 or 13 digits
- category: Programming | Mathematics | Electronics | Management | Fiction | Other
- year: integer 1900 – current year
- copies: integer 0–500, default 1
- shelf: optional, format "A-12", stored in uppercase
- timestamps: true

API (mounted at /api/books)
- GET    /            list with ?search=&category=&sort=&page=&limit=
                      → { data, meta: { page, limit, total, pages } }
                      search matches title / author / ISBN (escaped regex, case-insensitive);
                      sort must be a whitelisted key, never raw user input
- GET    /summary     total titles, total copies, categories used
- GET    /:id         read one; 400 for a malformed id, 404 when missing
- POST   /            create → 201 + Location header
- PUT    /:id         full update (replace every field, keep createdAt)
- PATCH  /:id         partial update (used for the +/- copies buttons)
- DELETE /:id         204 No Content
- GET    /api/health  { status, experiment, db }

QUALITY
- Accept only known fields from the request body.
- Central error handler: validation → 400 with per-field details, bad id → 400,
  duplicate ISBN → 409, invalid JSON → 400, everything else → 500 without stack traces.
- Use MONGODB_URI when set; otherwise start a local MongoDB (mongodb-memory-server)
  that stores data in ./.data/db. Seed 7 demo books only when the collection is empty.

UI
- Sticky student bar: "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 5".
- Summary chips, an Add/Edit form (switches between POST and PUT), a book list with
  search (debounced), category filter, sort, pagination, +/- copies (PATCH) and a
  two-click delete confirmation.
- Show server validation errors under the matching field.
- An "HTTP request log" card listing the last requests with method, URL, status and time.
- Warm UI: cream background, turmeric / chili-red / leaf-green accents, rounded cards.

# Exp 6 — AI Prompt Used

Implement user authentication and authorization for a college notice board called
"CampusBoard" using Express.js, MongoDB (Mongoose), bcrypt and JWT, with a plain
HTML/CSS/JS front end served by the same server.

MODELS
- User: name (2–60), email (unique, lowercase, validated), passwordHash (select: false),
  role "student" | "admin" (default student), lastLoginAt, timestamps;
  method toSafeJSON() that never exposes the hash.
- Notice: title (4–100), body (10–600), tag General | Exam | Event | Placement, author → User.

ROUTES
- POST /api/auth/register  validate name / email / password (8+ chars, letter + number),
                           409 for a duplicate email, hash with bcrypt (10 rounds),
                           always create a student (ignore any role in the body),
                           return 201 { user, token }.
- POST /api/auth/login     compare with bcrypt; wrong email or password → 401 with ONE
                           generic message; lock an email for 5 minutes after 5 failures (429).
- GET  /api/auth/me        requires a valid Bearer token.
- GET  /api/notices        any logged-in user.
- POST / DELETE /api/notices        admin only.
- GET /api/users, PATCH /api/users/:id/role, DELETE /api/users/:id   admin only,
                           an admin cannot change or delete their own account.

MIDDLEWARE
- requireAuth: parse "Authorization: Bearer <token>", verify the JWT, load the user from
  the database (so deleted users and role changes apply immediately); otherwise 401.
- requireRole(...roles): 403 when the role is not allowed.

SECURITY
- JWT_SECRET from the environment (generate a dev secret if missing), 1-hour expiry.
- Never return passwordHash; central error handler without stack traces; basic security headers.
- Seed one admin and one student demo account plus three notices (not in production).

UI
- Sticky student bar: "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 6".
- Login / Register tabs with field errors, show/hide password, password-strength meter,
  confirm-password check, and "Fill admin / Fill student" demo buttons.
- Dashboard: profile card with role badge and session countdown, decoded JWT header/payload,
  notices list; admin-only "Post a notice" form and users table (change role, delete).
- "Try the access rules" buttons that show the real 200 / 401 / 403 responses.
- HTTP request log card. Warm UI matching the earlier experiments.

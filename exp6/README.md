# Exp 6 — CampusBoard (Authentication & Authorization)

Kritarth Sharma · B.Tech CSE, JECRC University

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp6
npm install
npm start
```

Open http://localhost:4006

- Without `MONGODB_URI`, a local MongoDB starts automatically (data in `.data/db`).
- Without `JWT_SECRET`, a random development secret is generated once in `.data/jwt-secret`.
  In production always set `JWT_SECRET` (and `NODE_ENV=production`, which also disables demo seeding).

## Demo accounts (development only — defined in `seed-data.js`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@campusboard.test | Admin@2026 |
| Student | student@campusboard.test | Student@2026 |

The login page also has "Fill admin" / "Fill student" buttons.

## API

| Method | Route | Access | Result |
|---|---|---|---|
| POST | /api/auth/register | public | 201 {user, token} · 400 · 409 duplicate email |
| POST | /api/auth/login | public | 200 {user, token} · 401 generic message · 429 after 5 failures |
| GET | /api/auth/me | logged in | 200 · 401 |
| GET | /api/notices | logged in | 200 |
| POST | /api/notices | admin | 201 · 403 for students |
| DELETE | /api/notices/:id | admin | 204 · 403 |
| GET | /api/users | admin | 200 · 403 |
| PATCH | /api/users/:id/role | admin (not self) | 200 · 400 · 403 |
| DELETE | /api/users/:id | admin (not self) | 204 · 400 · 403 |

## Security points

- Passwords stored only as bcrypt hashes (`passwordHash`, `select: false`, never returned).
- JWT signed with HS256, expires in 1 hour; a changed payload fails verification.
- The role is re-read from the database on every request, so role changes and deleted
  accounts take effect immediately.
- New accounts are always students — a `role` field in the register body is ignored.
- Same error for wrong email and wrong password; 5 failed logins lock that email for 5 minutes.

# Exp 5 — LibraryDesk (CRUD with Node.js, Express.js, MongoDB)

Kritarth Sharma · B.Tech CSE, JECRC University

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp5
npm install
npm start
```

Open http://localhost:4005

- Without `MONGODB_URI`, a local MongoDB starts automatically and keeps data in `.data/db`.
  The first start on a new computer downloads the MongoDB binary once.
- To use MongoDB Atlas instead: `$env:MONGODB_URI="mongodb+srv://..."; npm start`

## API

| Method | Route | Result |
|---|---|---|
| GET | /api/books?search=&category=&sort=&page=&limit= | 200 list + meta |
| GET | /api/books/summary | 200 totals |
| GET | /api/books/:id | 200 / 400 bad id / 404 |
| POST | /api/books | 201 + Location / 400 / 409 duplicate ISBN |
| PUT | /api/books/:id | 200 full update |
| PATCH | /api/books/:id | 200 partial update |
| DELETE | /api/books/:id | 204 |
| GET | /api/health | 200 |

# Exp 7 — PlacementHub REST API (Postman + OpenAPI docs)

Kritarth Sharma · B.Tech CSE, JECRC University

## Run

```powershell
cd C:\Users\Kritarth\webdev-lab\exp7
npm install
npm start
```

| URL | What |
|---|---|
| http://localhost:4007 | Overview page (endpoints, live request tester) |
| http://localhost:4007/api-docs | Swagger UI (interactive OpenAPI docs) |
| http://localhost:4007/api/openapi.json | Raw OpenAPI 3.0.3 spec |

Without `MONGODB_URI` a local MongoDB starts automatically (data in `.data/db`); 6 demo jobs are seeded once.

## Postman

1. Postman → **Import** → `postman/PlacementHub.postman_collection.json` and `postman/PlacementHub.postman_environment.json`.
2. Pick the **PlacementHub — Local** environment.
3. Collection → **Run** → 16 requests, 38 tests, in order:
   health → list → create (saves `{{jobId}}`) → get → PUT → PATCH → filters → error cases (400 / 409 / 404) → delete → 404.

Same tests from the terminal (server must be running):

```powershell
npm run test:postman
```

The last run's output is saved in `postman/newman-report.txt`.
To change the collection, edit `postman/build-collection.mjs` and run `node postman/build-collection.mjs`.

## Endpoints

| Method | Route | Success | Errors |
|---|---|---|---|
| GET | /api/health | 200 | — |
| GET | /api/jobs?search=&type=&status=&minCtc=&cgpa=&sort=&page=&limit= | 200 | 400 |
| POST | /api/jobs | 201 + Location | 400, 409 |
| GET | /api/jobs/:id | 200 | 400, 404 |
| PUT | /api/jobs/:id | 200 | 400, 404, 409 |
| PATCH | /api/jobs/:id | 200 | 400, 404 |
| DELETE | /api/jobs/:id | 204 | 400, 404 |

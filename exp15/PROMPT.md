# Exp 15 — AI Prompts Used

## Prompt 1 — plan the app
I have built separate lab experiments: a responsive frontend, an Express + MongoDB CRUD API,
bcrypt + JWT authentication with roles, AI text generation with Gemini / OpenAI, deployment on
Render, and security testing. Combine them into one simple, complete app for students called
StudyHub AI: users save class notes and turn a note into a summary, quiz, flashcards or a
simple explanation. Give me the folder structure, the Mongoose models, the REST endpoints with
who can call each one, and the page flow. Keep it simple enough to explain in a viva.

## Prompt 2 — backend
Write the Express 5 backend (ES modules): Note model (owner, title, subject, content, tags,
pinned, saved AI results), routes where a student can only reach their own notes (answer 404
for others), search and subject filter, a stats endpoint using aggregation, and
POST /api/notes/:id/ai that builds the prompt from the note, calls the shared AI layer, and
saves the result on the note. Reuse my hardened auth routes from Exp 6. Add an admin router.
Add a per-user rate limit for AI calls and a demo-mode answer when no API key is set.

## Prompt 3 — frontend
Make a single-page frontend with plain JavaScript (no framework) using <template> views and a
hash router: login / sign-up, dashboard with stat cards and a bar chart, notes grid with search,
note editor with an AI panel and saved results, admin page. Warm, friendly UI (cream
background, turmeric and chili accents), mobile first, my name in a top bar. It must work
under a strict Content-Security-Policy (no inline scripts or styles).

## Prompt 4 — test and deploy
Write node:test end-to-end tests that start the server with an in-memory MongoDB: auth, note
CRUD and validation, another student gets 404, AI result saved, admin access, security headers.
Then add a Render Blueprint service with MongoDB Atlas, where all secrets stay in the Render
dashboard, and list the steps to deploy and check it.

## Debugging prompts
- "The Saved results list says 'Nothing yet' although the API returns an AI result. Console:
  ReferenceError: Cannot access 'LABEL' before initialization." → the constant was declared
  after the function that used it ran (temporal dead zone); moved to module level.
- "After fixing app.js the browser still runs the old file." → static files were cached for 1 h;
  changed to `Cache-Control: no-cache` so the ETag is checked on every load.
- "Bar chart widths are ignored; console shows a CSP inline-style error." → `style=""` attributes
  are blocked by the CSP; widths are now set with `element.style.width` from JavaScript.

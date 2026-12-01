# Exp 3 — AI Prompt Used

You are a JavaScript instructor. Build a simple interactive "StudyDesk" study-planner page
where every behaviour is written in plain JavaScript using DOM manipulation — no
frameworks, no libraries.

HEADER
- A sticky student bar: "Kritarth Sharma | B.Tech CSE, JECRC University |
  Experiment 3 · JavaScript & DOM Manipulation".
- App title, a live clock with date, and a greeting that changes with the time of day.

FEATURES
1. Add task form (text + subject select). Validate: at least 3 characters, no duplicates;
   show an inline error message.
2. Task list built with createElement / appendChild; each row has a checkbox, text,
   subject tag and delete button.
3. Use ONE click listener on the list (event delegation) for toggle and delete.
4. Double-click a task to edit it in place (Enter saves, Esc cancels).
5. Filter buttons (All / Pending / Done) and a live search box ("/" focuses search).
6. "Clear completed" button.
7. Progress card: percentage, animated bar (style.width) and per-subject done counts.
8. Focus timer with 25 / 15 / 5 minute modes, Start / Pause / Reset (setInterval,
   clearInterval) and a completed-sessions counter.
9. Toast messages created and removed with JavaScript.
10. Save tasks in localStorage so a refresh keeps them.

RULES
- Select elements with data-* attributes, not styling classes.
- Use textContent (not innerHTML) for user text to avoid HTML injection.
- Comment each block with the DOM API it demonstrates.
- Warm UI: cream background, turmeric / chili-red / leaf-green accents, rounded cards,
  soft shadows; Bricolage Grotesque + DM Sans. Responsive down to 375 px.

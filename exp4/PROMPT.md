# Exp 4 — AI Prompt Used

Build a four-page website for a fictional student coding club called "ByteClub" using
plain HTML5, CSS3 and JavaScript (no frameworks).

PAGES
- index.html     Home: hero with code card, four stats, "what we do" cards, next 3 events, CTA.
- events.html    Events: six event cards with date, type and venue; filter buttons
                 (All / Workshops / Contests / Talks / Hack nights); each "Register" link
                 opens register.html?event=<id>.
- about.html     About: mission cards, "first month" numbered steps, four team members.
- register.html  Join: full member-registration form + side info card.

SHARED SHELL (same on every page)
- Sticky header: student bar "Kritarth Sharma | B.Tech CSE, JECRC University |
  Experiment 4" above the main navigation.
- Navigation highlights the current page (aria-current) using <body data-page>.
- Hamburger menu below 760 px (Esc closes it).
- Footer with page links, a newsletter form and "Designed & developed by Kritarth Sharma".

FORMS & VALIDATION
- Registration fields: full name, roll number (e.g. 23BCS1234), email, 10-digit Indian
  mobile, year (select), branch (select), events (checkboxes, at least one),
  "why do you want to join" (20–300 chars with live counter), code-of-conduct checkbox.
- Validate each field when the user leaves it; re-check live once it shows an error.
- On submit: validate everything, show a summary ("Please fix 3 fields"), focus the first
  invalid field, link messages with aria-describedby and aria-invalid.
- Pre-tick the event passed in ?event= from the Events page.
- On success, hide the form and show a success panel listing the submitted data.
- Newsletter: one email field that reuses the same email validator.
- Put all validators in one shared module (js/validation.js) as pure functions.

STYLE
- Same warm UI as the earlier experiments: cream background, turmeric / chili-red /
  leaf-green accents, rounded cards, soft shadows, Bricolage Grotesque + DM Sans.
- Responsive grids that collapse at 960 / 760 / 560 px; no horizontal scroll at 375 px.

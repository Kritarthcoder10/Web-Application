# Exp 1 — AI Prompt Used

You are a front-end developer and editorial designer. Build a responsive personal
portfolio as a single page using only HTML5 and CSS3 (a few lines of JavaScript are
allowed only to show the form's success message).

STYLE
- Theme: "field notes" print look — warm cream paper with faint ruled lines, black ink,
  one vermilion accent colour. Large serif display type (Fraunces) with a monospace body
  (IBM Plex Mono).
- Hard offset shadows instead of soft ones; a slightly rotated "index card" of quick facts;
  a tilted accent-coloured ticker strip of skills.
- Automatic dark mode with prefers-color-scheme.

CONTENT SECTIONS (numbered 01–04 in the navigation)
1. Hero — availability pill, name as an oversized headline, index card (role, course,
   city, current focus), one-line lede, two CTAs.
2. Work — an editorial numbered list (not cards): year, title, one-line description,
   tech tags, arrow that animates on hover.
3. About — pull quote, two short paragraphs, vertical timeline.
4. Toolkit — three columns: front end, back end, AI & tooling.
5. Contact — email and links on the left; form (name, email, message) on the right.

ENGINEERING RULES
- Semantic landmarks (header, nav, main, section, footer), exactly one <h1>.
- CSS custom properties for every colour; clamp() for fluid type.
- Mobile-first breakpoints at 640 / 768 / 1024 px; CSS-only hamburger menu below 768 px.
- HTML5 validation (required, type="email", minlength); show errors with :user-invalid
  only after the user interacts.
- Skip link, visible :focus-visible rings, labelled inputs, aria-live status message.
- Respect prefers-reduced-motion (stop the ticker and transitions).
- No frameworks, no build step, no lorem ipsum.

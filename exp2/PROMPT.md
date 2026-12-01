# Exp 2 — AI Prompt Used

Act as a product designer and Bootstrap 5 developer. Create a compact, professional
landing page for a fictional ed-tech startup called "CodeNest" — daily DSA practice and
mock interviews for college students.

STRUCTURE (in this order)
1. Sticky header: a thin student-info bar ("Kritarth Sharma | B.Tech CSE, JECRC University |
   Experiment 2") above a navbar with logo, links (Features / Pricing / Reviews / FAQ) and a
   "Join free" button. Navbar collapses to a hamburger below lg; Scrollspy highlights the
   current section.
2. Hero — headline, one-line pitch, two CTAs, and a code-editor mock (HTML/CSS only)
   showing a solved "Two Sum" problem; four stat boxes below.
3. Features — six cards in a 3/2/1 responsive grid with Bootstrap Icons.
4. Pricing — three plans (Starter ₹0, Pro ₹199, Placement Pack ₹999); Pro highlighted.
5. Reviews — Bootstrap carousel with three student quotes.
6. FAQ — Bootstrap accordion with three questions.
7. CTA band and a one-line footer with the developer's name.
8. Sign-up modal (name, college email, year, plan) using Bootstrap's .needs-validation
   pattern, plus a success toast. Pricing buttons pre-select the plan in the modal.

STYLE
- Clean and professional: white / light-grey sections, one teal brand colour, dark slate
  for the header, code block and carousel.
- Plus Jakarta Sans for text, JetBrains Mono for code. Soft shadows, rounded corners.

RULES
- Use Bootstrap grid, utilities and components for layout and behaviour; keep custom CSS
  in one small file that mostly overrides Bootstrap CSS variables.
- Mobile-first; verify at 375 / 768 / 992 / 1280 px with no horizontal scroll.
- Accessible: aria-labels on the toggler and carousel controls, labelled fields,
  visible focus, prefers-reduced-motion respected.
- Realistic copy, no lorem ipsum.

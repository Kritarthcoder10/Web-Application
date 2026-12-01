# Exp 11 — AI Prompt Used

Create an AI content generation web app called "PostCraft" for blogs, emails and social media
posts, using Express.js and the Gemini / OpenAI APIs (reuse the provider module from Exp 9).

INPUT
- type: blog | email | linkedin | instagram | x | notice (college event announcement)
- topic (3–300 chars), audience (optional), key points (optional, one per line)
- tone: professional | friendly | casual | persuasive | formal
- length: short | medium | long (changes both max tokens and a word-count instruction)
- language: english | hinglish | hindi

FORMAT GUIDES (one per type, sent in the system prompt)
- blog: Markdown "# " title, short intro, 3–4 "## " sections, conclusion with a call to action
- email: "Subject:" line, greeting, 2–3 short paragraphs, clear next step, sign-off "[Your Name]"
- linkedin: one-line hook, 3–5 insight lines, takeaway, question for comments, 3–5 hashtags
- instagram: scroll-stopping first line, short lines with emojis, call to action, 8–12 hashtags
- x: 4–6 numbered tweets ("1/" …) under 270 characters each, hook first, CTA last
- notice: bold title, welcome line, What / When / Where / Who / How to register bullets
Rules: return only the finished content; never invent facts, prices, dates or names — use
placeholders like [Date].

REFINE
- POST the current text with one action: shorter | formal | catchy | emojis | simpler,
  each mapped to a fixed instruction; show an Undo button.

VALIDATION
- Whitelist every option, topic length, key points ≤ 1000 chars, refine text ≤ 8000 chars → 400;
  rate limit 15 requests/minute/IP → 429. Demo templates when no API key is set.

UI
- Sticky student bar "Kritarth Sharma | B.Tech CSE, JECRC University | Experiment 11".
- Left: type cards, topic with example chips, audience, language, tone and length pills, key points.
- Right: platform-style preview (LinkedIn / Instagram / X cards with the author's name,
  email client view, blog article with byline and reading time, event poster), Edit tab,
  word / character count, platform limit meter, refine buttons, Copy and Download .md / .txt.
- Warm UI matching the earlier experiments.

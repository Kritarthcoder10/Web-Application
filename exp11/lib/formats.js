// Content types, tones, lengths and languages for PostCraft.
// Each type has a format guide for the real model and a demo template for keyless mode.

export const TONES = {
  professional: 'professional and confident, clear sentences, no slang',
  friendly: 'warm and friendly, conversational, like talking to a classmate',
  casual: 'relaxed and casual, short sentences, light humour is fine',
  persuasive: 'persuasive and energetic, focus on benefits, strong call to action',
  formal: 'formal and respectful, suitable for teachers, officials or companies',
};

export const LENGTHS = {
  short: { tokens: 250, words: 'about 60–90 words' },
  medium: { tokens: 500, words: 'about 150–200 words' },
  long: { tokens: 900, words: 'about 300–400 words' },
};

export const LANGUAGES = {
  english: 'Write in simple Indian English.',
  hinglish: 'Write in natural Hinglish (Hindi words in Roman script mixed with English), like students text each other.',
  hindi: 'Write in simple Hindi using Devanagari script; keep technical words in English.',
};

export const REFINES = {
  shorter: 'Make it about 40% shorter. Keep the main message and the same format.',
  formal: 'Rewrite it in a more formal, professional tone. Keep the same format.',
  catchy: 'Make the opening line much more catchy and attention-grabbing. Keep everything else similar.',
  emojis: 'Add a few relevant emojis where they fit naturally. Do not change the wording much.',
  simpler: 'Use simpler words and shorter sentences so a first-year student understands easily.',
};

export const TYPES = {
  blog: {
    label: 'Blog post', limit: null,
    guide: 'A Markdown blog post: a "# " title, a 2-sentence intro, 3–4 sections with "## " headings and short paragraphs or bullets, and a short conclusion with a call to action.',
    demo: (d) => `# ${cap(d.topic)}: what every student should know\n\n${hook(d)} In this post we look at why it matters and how you can get started today.\n\n## Why it matters\n${pointsOr(d, ['It saves time and effort.', 'It builds skills that recruiters look for.', 'It helps you stand out in college.'])}\n\n## How to get started\n1. Learn the basics from one good source.\n2. Practise with a small project for ${d.audience}.\n3. Share what you built and ask for feedback.\n\n## Common mistakes\n- Trying to learn everything at once.\n- Skipping practice.\n\n## Final thoughts\nStart small, stay consistent, and you will see results within a few weeks. ${cta(d)}`,
  },
  email: {
    label: 'Email', limit: null,
    guide: 'An email: first line "Subject: …", then a greeting, 2–3 short paragraphs (or bullets for details), a clear request or next step, and a polite sign-off with the placeholder "[Your Name]".',
    demo: (d) => `Subject: ${cap(d.topic)}\n\n${d.tone === 'formal' || d.tone === 'professional' ? 'Dear Sir/Madam,' : 'Hi everyone,'}\n\nI am writing regarding ${lowerFirst(d.topic)}. ${d.audience !== 'general audience' ? `This is mainly for ${d.audience}.` : ''}\n\n${pointsOr(d, ['The details are shared below.', 'Please go through them at the earliest.'])}\n\nPlease let me know if you need any more information. ${cta(d)}\n\n${d.tone === 'formal' ? 'Regards' : 'Thanks'},\n[Your Name]`,
  },
  linkedin: {
    label: 'LinkedIn post', limit: 3000,
    guide: 'A LinkedIn post: a strong one-line hook, a blank line, 3–5 short insight lines or bullets, one personal takeaway, a question to invite comments, and 3–5 relevant hashtags on the last line.',
    demo: (d) => `${hook(d)}\n\nHere is what I learned${isPersonal(d.topic) ? '' : ' about ' + lowerFirst(d.topic)}:\n\n${pointsOr(d, ['Consistency beats intensity.', 'Small projects teach more than long tutorials.', 'Asking for feedback early saves weeks.'], '✅ ')}\n\nMy biggest takeaway: start before you feel ready.\n\nWhat has your experience been? Let me know in the comments 👇\n\n${tags(d, 4)}`,
  },
  instagram: {
    label: 'Instagram caption', limit: 2200,
    guide: 'An Instagram caption: a scroll-stopping first line, 2–4 short lines with a few emojis, a call to action, then 8–12 relevant hashtags on separate lines at the end.',
    demo: (d) => `${hook(d)} ✨\n\n${pointsOr(d, ['Swipe to see how it works 👉', 'Save this for later 📌'])}\n\n${cta(d)} 💬\n\n${tags(d, 10).split(' ').join('\n')}`,
  },
  x: {
    label: 'X (Twitter) thread', limit: 280,
    guide: 'An X thread of 4–6 numbered tweets ("1/", "2/" …), each under 270 characters, hook first, one idea per tweet, call to action in the last tweet. Separate tweets with a blank line.',
    demo: (d) => [`1/ ${hook(d)} A quick thread${isPersonal(d.topic) ? '' : ' on ' + lowerFirst(d.topic)} 🧵`, ...pointsOr(d, ['Start with the basics — do not skip them.', 'Build one small project end to end.', 'Share your work and learn in public.'], '').split('\n').map((p, i) => `${i + 2}/ ${p.replace(/^[-•]\s*/, '')}`), `${(d.points.length || 3) + 2}/ ${cta(d)} Follow for more.`].join('\n\n'),
  },
  notice: {
    label: 'Event notice', limit: null,
    guide: 'A college event announcement: a bold title line, one welcoming sentence, then details as bullets (What, When, Where, Who can join, How to register — use placeholders like [Date] if not given), and a short closing line.',
    demo: (d) => `**📢 ${cap(d.topic)}**\n\nWe are happy to invite ${who(d)} to the ${lowerFirst(d.topic)}!\n\n- **What:** ${cap(d.topic)}\n- **When:** [Date, Time]\n- **Where:** [Venue]\n- **Who can join:** ${cap(who(d))}\n- **How to register:** [Registration link]\n${d.points.length ? d.points.map((p) => `- ${p}`).join('\n') + '\n' : ''}\n${cta(d)} See you there!`,
  },
};

// ---------- demo helpers ----------
const who = (d) => (d.audience === 'general audience' ? 'everyone' : d.audience);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// "I completed my first project" is a personal story, not a subject to "talk about"
const isPersonal = (t) => /^(i|i'm|im|my|we|our)\b/i.test(t.trim());
// lower-case the first letter only, but keep "I" as "I"
const lowerFirst = (t) => (/^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
export function about(d) { return isPersonal(d.topic) ? 'this' : lowerFirst(d.topic); }
function hook(d) {
  if (isPersonal(d.topic)) {
    return {
      professional: `${cap(d.topic)}.`,
      friendly: `${cap(d.topic)}! 🎉`,
      casual: `So… ${lowerFirst(d.topic)} 😄`,
      persuasive: `${cap(d.topic)} — and you can too.`,
      formal: `I am pleased to share that ${lowerFirst(d.topic).replace(/^I\b/, 'I')}.`,
    }[d.tone];
  }
  const t = lowerFirst(d.topic);
  return {
    professional: `${cap(d.topic)} is becoming an important skill.`,
    friendly: `Hey! Let's talk about ${t} 😊`,
    casual: `Okay, real talk about ${t}.`,
    persuasive: `Still ignoring ${t}? You are missing out.`,
    formal: `This is regarding ${t}.`,
  }[d.tone];
}
function cta(d) {
  return { persuasive: 'Start today — do not wait!', formal: 'Kindly take note and act accordingly.', professional: 'Feel free to reach out with questions.', friendly: 'Share it with your friends!', casual: 'Give it a try!' }[d.tone];
}
function pointsOr(d, fallback, bullet = '- ') {
  return (d.points.length ? d.points : fallback).map((p) => bullet + p).join('\n');
}
const TAG_SKIP = new Set(['the', 'and', 'for', 'why', 'how', 'what', 'every', 'should', 'with', 'from', 'this', 'that', 'your', 'our', 'my', 'first', 'completed', 'learned', 'about', 'tips', 'free', 'more']);
function tags(d, n) {
  const words = d.topic.split(/\s+/).map((w) => w.replace(/[^a-z0-9]/gi, '')).filter((w) => w.length > 2 && !TAG_SKIP.has(w.toLowerCase())).slice(0, 3).map((w) => '#' + w.toLowerCase());
  const base = ['#students', '#learning', '#college', '#tech', '#growth', '#careers', '#coding', '#motivation', '#jaipur', '#skills'];
  return [...new Set([...words, ...base])].slice(0, n).join(' ');
}

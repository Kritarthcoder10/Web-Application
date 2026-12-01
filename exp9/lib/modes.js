// The five StudyMate modes: a system prompt for the real model + a demo template.

export const LEVELS = {
  beginner: 'a first-year student who is new to the topic',
  intermediate: 'a student who knows the basics',
  exam: 'a final-year student revising for an exam (precise terms, likely exam points)',
};
export const LENGTHS = { short: [120, 'about 100 words'], medium: [350, 'about 200–250 words'], long: [700, 'about 400–450 words'] };

const BASE = 'You are StudyMate, a patient study assistant for Indian engineering college students. ' +
  'Write in clear, simple English. Use Markdown: ## headings, short paragraphs, "-" bullet lists, **bold** for key terms. ' +
  'Never invent facts; if the input is not a study topic or text, say so briefly and suggest a better request.';

export const MODES = {
  explain: {
    label: 'Explain a concept',
    system: (lvl, len) => `${BASE}\nTask: explain the concept the student gives for ${LEVELS[lvl]}. ` +
      `Structure: one-line definition, "## How it works" in steps, one everyday analogy, "## Example", "## Remember" with 3 bullets. Length: ${len}.`,
    demo: (t) => `## ${title(t)} — in simple words\n\n**${title(t)}** is a core idea you will meet again and again in your subject. ` +
      `In one line: it describes *what* happens, *why* it happens and *where* it is used.\n\n## How it works\n1. Start with the input or situation.\n2. Apply the main rule of **${title(t)}** step by step.\n3. Check the result against the definition.\n\n` +
      `**Analogy:** think of it like a college canteen queue — every request waits its turn and is served by a clear rule.\n\n` +
      `## Example\nA textbook question on ${title(t)} usually gives a small case and asks you to apply the rule once.\n\n## Remember\n- Learn the one-line definition.\n- Practise one worked example.\n- Note one real-world use.\n\n` +
      `_Demo mode: add GEMINI_API_KEY or OPENAI_API_KEY in .env for a real AI answer._`,
  },
  summarize: {
    label: 'Summarize notes',
    system: (lvl, len) => `${BASE}\nTask: summarise the notes the student pastes for ${LEVELS[lvl]}. ` +
      `Output: "## Summary" (2–3 sentences), "## Key points" (5–7 bullets keeping every important fact, number and term), "## One-line revision". Length: ${len}. Do not add facts that are not in the notes.`,
    demo: (t) => {
      const sentences = t.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 15);
      const points = (sentences.length ? sentences : [t]).slice(0, 6).map((s) => '- ' + s.trim().replace(/\s+/g, ' ').slice(0, 140));
      return `## Summary\nThese notes cover ${words(t)} words on **${title(t)}**. The main ideas are listed below.\n\n## Key points\n${points.join('\n')}\n\n## One-line revision\n${(sentences[0] || t).slice(0, 120).trim()}\n\n_Demo mode: this summary just picks sentences from your text. A real model rewrites them._`;
    },
  },
  quiz: {
    label: 'Make a quiz',
    system: (lvl, len) => `${BASE}\nTask: write a multiple-choice quiz on the topic for ${LEVELS[lvl]}. ` +
      `Write 5 questions (short length: 3, long: 8). Format each as "**Q1.** question" then options "A) … B) … C) … D) …" on separate lines, then "**Answer:** X — one-line reason". Target length: ${len}.`,
    demo: (t) => [1, 2, 3].map((n) => `**Q${n}.** Which statement about **${title(t)}** is correct? (practice question ${n})\nA) It has no real-world use\nB) It follows a clear rule that can be applied step by step\nC) It only appears in theory exams\nD) It cannot be explained with an example\n**Answer:** B — every core concept can be applied with a rule and an example.`).join('\n\n') +
      '\n\n_Demo mode: questions are generic. A real model writes topic-specific questions._',
  },
  flashcards: {
    label: 'Flashcards',
    system: (lvl, len) => `${BASE}\nTask: create revision flashcards on the topic for ${LEVELS[lvl]}. ` +
      `Write 6 cards (short: 4, long: 10). Format each as "**Front:** term or question" and on the next line "**Back:** answer in one or two lines". Separate cards with a blank line. Target length: ${len}.`,
    demo: (t) => ['Definition', 'Why it matters', 'One example', 'Common mistake'].map((f) => `**Front:** ${f} — ${title(t)}?\n**Back:** Write the ${f.toLowerCase()} of ${title(t)} in your own words, then check your textbook.`).join('\n\n') +
      '\n\n_Demo mode: cards are templates. A real model fills in the answers._',
  },
  grammar: {
    label: 'Fix grammar',
    system: (lvl, len) => `${BASE}\nTask: correct the grammar, spelling and clarity of the student's text while keeping their meaning and tone. ` +
      `Output: "## Corrected text" then "## What changed" with 3–5 bullets explaining the main fixes simply. Length: similar to the input.`,
    demo: (t) => {
      const fixed = t.replace(/\s+/g, ' ').trim().replace(/\bi\b/g, 'I').replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\s+([,.!?])/g, '$1');
      return `## Corrected text\n${/[.!?]$/.test(fixed) ? fixed : fixed + '.'}\n\n## What changed\n- Capitalised the first word of each sentence and "I".\n- Removed extra spaces before punctuation.\n- Added a full stop at the end.\n\n_Demo mode: only simple rules are applied. A real model fixes grammar properly._`;
    },
  },
};

function title(t) {
  const s = t.trim().replace(/\s+/g, ' ').replace(/[?.!]+$/, '');
  return s.length > 60 ? s.slice(0, 57) + '…' : s;
}
function words(t) { return t.trim().split(/\s+/).length; }

// AI modes for notes: a system prompt for the real model + a demo answer built from the note
export const LEVELS = {
  beginner: 'a first-year student who is new to the topic',
  exam: 'a student revising for an exam (precise terms, likely exam points)',
};

const BASE = 'You are StudyHub AI, a study assistant for Indian engineering students. Use ONLY the student\'s note as your source; do not add facts that are not in it. ' +
  'Write clear, simple English in Markdown ("## " headings, "- " bullets, **bold** key terms).';

const sentences = (t) => t.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 20);
const keyTerms = (t) => [...new Set((t.match(/\b[A-Z][a-zA-Z]{3,}(?:\s[A-Z][a-zA-Z]{3,})?\b/g) || []))].slice(0, 6);
const DEMO_NOTE = '\n\n_Demo mode: built from your note with simple rules — add GEMINI_API_KEY for real AI._';

export const MODES = {
  summarize: {
    label: 'Summarize',
    system: (lvl) => `${BASE}\nTask: summarise the note for ${LEVELS[lvl]}: "## Summary" (2–3 sentences), "## Key points" (5–7 bullets keeping every important fact and number), "## One-line revision".`,
    demo: (n) => {
      const s = sentences(n.content);
      return `## Summary\n${(s.slice(0, 2).join(' ') || n.content.slice(0, 200))}\n\n## Key points\n${(s.length ? s : [n.content]).slice(0, 6).map((x) => '- ' + x.slice(0, 160)).join('\n')}\n\n## One-line revision\n**${n.title}** — ${(s[0] || n.content).slice(0, 110)}${DEMO_NOTE}`;
    },
  },
  quiz: {
    label: 'Quiz me',
    system: (lvl) => `${BASE}\nTask: write 5 multiple-choice questions from the note for ${LEVELS[lvl]}. Format: "**Q1.** question" then "A) … B) … C) … D) …" on separate lines, then "**Answer:** X — one-line reason".`,
    demo: (n) => {
      const s = sentences(n.content).slice(0, 3);
      return (s.length ? s : [n.content.slice(0, 120)]).map((x, i) => `**Q${i + 1}.** Which statement is true according to your note on **${n.title}**?\nA) ${x.slice(0, 120)}\nB) The note says the opposite\nC) This is not covered in the note\nD) None of the above\n**Answer:** A — it is written in your note.`).join('\n\n') + DEMO_NOTE;
    },
  },
  flashcards: {
    label: 'Flashcards',
    system: (lvl) => `${BASE}\nTask: make 6 revision flashcards from the note for ${LEVELS[lvl]}. Format each as "**Front:** question or term" and on the next line "**Back:** one or two line answer". Blank line between cards.`,
    demo: (n) => {
      const terms = keyTerms(n.content);
      const s = sentences(n.content);
      const cards = (terms.length ? terms : [n.title]).slice(0, 5).map((t) => `**Front:** What does your note say about ${t}?\n**Back:** ${(s.find((x) => x.includes(t)) || s[0] || n.content).slice(0, 150)}`);
      return cards.join('\n\n') + DEMO_NOTE;
    },
  },
  explain: {
    label: 'Explain simply',
    system: (lvl) => `${BASE}\nTask: explain the main idea of the note to ${LEVELS[lvl]}: one-line definition, "## How it works" in 3–5 steps, one everyday analogy, "## Remember" with 3 bullets. Under 220 words.`,
    demo: (n) => `## ${n.title} — in simple words\n${(sentences(n.content)[0] || n.content.slice(0, 160))}\n\n## How it works\n${sentences(n.content).slice(1, 4).map((x, i) => `${i + 1}. ${x.slice(0, 140)}`).join('\n') || '1. Read the definition.\n2. Try one example.'}\n\n**Analogy:** think of it like a college library — everything has a place and a rule for finding it.\n\n## Remember\n${(keyTerms(n.content).length ? keyTerms(n.content) : [n.title]).slice(0, 3).map((t) => `- **${t}**`).join('\n')}${DEMO_NOTE}`,
  },
};

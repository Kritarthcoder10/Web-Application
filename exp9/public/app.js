// Exp 9 — StudyMate AI front end
const $ = (s) => document.querySelector(s);
const form = $('[data-form]');
const promptEl = $('[data-prompt]');
let mode = 'explain';
let lastText = '';
const history = [];

const MODE_UI = {
  explain: { label: 'What should I explain?', ph: 'e.g. Deadlock in operating systems', ex: ['Deadlock in OS', 'Normalization in DBMS', 'How HTTPS works', 'Big-O notation'] },
  summarize: { label: 'Paste your notes', ph: 'Paste a paragraph or two from your notes…', ex: ['A process is a program in execution. Each process has its own memory space. The OS uses a PCB to track every process. Context switching saves one process state and loads another. Scheduling decides which process runs next.'] },
  quiz: { label: 'Quiz topic', ph: 'e.g. TCP vs UDP', ex: ['TCP vs UDP', 'SQL joins', 'Sorting algorithms', 'React hooks'] },
  flashcards: { label: 'Flashcards topic', ph: 'e.g. OSI model layers', ex: ['OSI model layers', 'OOP principles', 'Git commands', 'HTTP status codes'] },
  grammar: { label: 'Text to correct', ph: 'Paste a sentence or email you wrote…', ex: ['i has completed the assignment and submited it yesterday , please check it sir'] },
};

// ---------- safe Markdown → HTML (escape first, then format) ----------
function escapeHtml(s) { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function inline(s) {
  return s
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,!?]|$)/g, '$1<em>$2</em>');
}
function renderMarkdown(md) {
  const lines = escapeHtml(md).split('\n');
  let html = '';
  let list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { close(); continue; }
    if ((m = line.match(/^#{1,3}\s+(.*)/))) { close(); html += `<h3>${inline(m[1])}</h3>`; continue; }
    if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; continue; }
    close();
    html += `<p>${inline(line)}</p>`;
  }
  close();
  return html;
}

// ---------- modes + examples ----------
function setMode(next) {
  mode = next;
  document.querySelectorAll('[data-mode]').forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-checked', on);
  });
  const ui = MODE_UI[mode];
  $('[data-prompt-label]').textContent = ui.label;
  promptEl.placeholder = ui.ph;
  const box = $('[data-examples]');
  box.replaceChildren();
  for (const ex of ui.ex) {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'chip';
    c.textContent = ex.length > 42 ? ex.slice(0, 40) + '…' : ex;
    c.title = ex;
    c.addEventListener('click', () => { promptEl.value = ex; updateCount(); promptEl.focus(); });
    box.appendChild(c);
  }
}
$('[data-modes]').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });

function updateCount() {
  $('[data-count]').textContent = `${promptEl.value.length} / 4000`;
  promptEl.classList.remove('bad');
  $('[data-err]').textContent = '';
}
promptEl.addEventListener('input', updateCount);
promptEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });

// ---------- generate ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = promptEl.value.trim();
  if (text.length < 3) {
    promptEl.classList.add('bad');
    $('[data-err]').textContent = 'Write at least 3 characters.';
    promptEl.focus();
    return;
  }
  const body = { prompt: text, mode, level: $('[data-level]').value, length: $('[data-length]').value, provider: $('[data-provider]').value };
  const go = $('[data-go]');
  go.disabled = true; go.textContent = 'Thinking…';
  $('[data-copy]').disabled = true;
  $('[data-meta]').replaceChildren();
  const out = $('[data-result]');
  out.className = 'result';
  out.innerHTML = '<div class="loading"><span></span><span></span><span></span></div>';

  try {
    const res = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.details ? Object.values(data.details).join(' ') : data.error);
    showResult(data);
    history.unshift({ ...data, prompt: text });
    renderHistory();
  } catch (err) {
    out.className = 'result error';
    out.textContent = '⚠ ' + (err.message || 'Request failed');
  } finally {
    go.disabled = false; go.textContent = 'Generate ✨';
  }
});

function showResult(d) {
  lastText = d.text;
  $('[data-result]').className = 'result';
  $('[data-result]').innerHTML = renderMarkdown(d.text);
  const meta = $('[data-meta]');
  meta.replaceChildren();
  for (const [cls, t] of [[d.demo ? 'demo' : 'live', d.demo ? 'Demo mode' : d.provider === 'gemini' ? 'Gemini' : 'OpenAI'], ['', d.model], ['', d.mode], ['', `${(d.ms / 1000).toFixed(1)} s`]]) {
    const s = document.createElement('span'); s.className = 'tag ' + cls; s.textContent = t; meta.appendChild(s);
  }
  $('[data-copy]').disabled = false;
}

function renderHistory() {
  const ul = $('[data-history]');
  ul.replaceChildren();
  for (const h of history.slice(0, 6)) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    const t = document.createElement('span'); t.className = 'h-text'; t.textContent = h.prompt;
    const m = document.createElement('span'); m.className = 'h-mode'; m.textContent = h.mode;
    b.append(t, m);
    b.addEventListener('click', () => { showResult(h); promptEl.value = h.prompt; setMode(h.mode); updateCount(); });
    li.appendChild(b);
    ul.appendChild(li);
  }
}

$('[data-copy]').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(lastText); $('[data-copy]').textContent = 'Copied ✓'; }
  catch { $('[data-copy]').textContent = 'Copy failed'; }
  setTimeout(() => { $('[data-copy]').textContent = 'Copy'; }, 1500);
});

// ---------- config: which providers are ready ----------
(async () => {
  setMode('explain');
  const st = $('[data-status]');
  try {
    const c = await (await fetch('/api/config')).json();
    const sel = $('[data-provider]');
    for (const opt of sel.options) {
      if (opt.value === 'gemini' || opt.value === 'openai') {
        const p = c.providers[opt.value];
        opt.disabled = !p.available;
        opt.textContent = `${opt.value === 'gemini' ? 'Gemini' : 'OpenAI'}${p.available ? '' : ' (no key)'}`;
      }
    }
    if (c.active === 'demo') { st.className = 'status demo'; st.textContent = '● Demo mode — add an API key in .env'; }
    else { st.className = 'status live'; st.textContent = `● Live · ${c.active === 'gemini' ? 'Gemini' : 'OpenAI'} (${c.providers[c.active].model})`; }
  } catch {
    st.textContent = '● Server offline — run "npm start"';
  }
})();

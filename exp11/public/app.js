// Exp 11 — PostCraft front end
const $ = (s) => document.querySelector(s);
const st = { type: 'blog', tone: 'professional', length: 'medium', text: '', prev: null, limit: null, last: null };

const EXAMPLES = {
  blog: ['Why every student should learn Git', 'How to prepare for placements in 3rd year', '5 habits of good programmers'],
  email: ['Request for leave on Friday', 'Asking a professor for a project guide', 'Follow-up after an internship interview'],
  linkedin: ['I completed my first full-stack project', 'What I learned at a 24-hour hackathon', 'My summer internship experience'],
  instagram: ['Coding club orientation for freshers', 'Our team won the college hackathon', 'Tech fest is coming this weekend'],
  x: ['Tips to crack DSA rounds', 'Why I switched from Windows to Linux for coding', 'Free resources to learn web development'],
  notice: ['Web development workshop by the coding club', 'Blood donation camp on campus', 'Hackathon registration open'],
};

// ---------- helpers ----------
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bold = (s) => s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const hashtags = (s) => s.replace(/(^|\s)(#[\p{L}\p{N}_]+)/gu, '$1<span class="ht">$2</span>');
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);

function mdArticle(text) {
  let html = ''; let list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of esc(text).split('\n')) {
    const l = raw.trim(); let m;
    if (!l) { close(); continue; }
    if ((m = l.match(/^#\s+(.*)/))) { close(); html += `<h1>${bold(m[1])}</h1><p class="byline">By Kritarth Sharma · ${Math.max(1, Math.round(words(text) / 200))} min read</p>`; continue; }
    if ((m = l.match(/^#{2,3}\s+(.*)/))) { close(); html += `<h2>${bold(m[1])}</h2>`; continue; }
    if ((m = l.match(/^[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${bold(m[1])}</li>`; continue; }
    if ((m = l.match(/^\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${bold(m[1])}</li>`; continue; }
    close(); html += `<p>${bold(l)}</p>`;
  }
  close();
  return html;
}

function postHead(sub) {
  return `<div class="post-head"><div class="av">KS</div><div><strong>Kritarth Sharma</strong><small>${sub}</small></div></div>`;
}

// ---------- platform previews ----------
function renderPreview() {
  const t = st.text;
  const stage = $('[data-stage]');
  if (!t) return;
  const body = (s) => hashtags(bold(esc(s)));
  let html;
  if (st.type === 'linkedin') {
    html = `<div class="post">${postHead('B.Tech CSE, JECRC University · now')}<div class="post-body">${body(t)}</div><div class="post-foot"><span>👍 Like</span><span>💬 Comment</span><span>🔁 Repost</span><span>➤ Send</span></div></div>`;
  } else if (st.type === 'instagram') {
    html = `<div class="post insta">${postHead('Jaipur, Rajasthan')}<div class="insta-img" aria-hidden="true">📸</div><div class="post-foot"><span>♡</span><span>💬</span><span>➤</span><span>🔖</span></div><div class="post-body"><strong>kritarth.sharma</strong> ${body(t)}</div></div>`;
  } else if (st.type === 'x') {
    const tweets = t.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    html = `<div class="post">${tweets.map((tw) => `<div class="tweet"><div class="post-head" style="padding:0"><div class="av">KS</div><div><strong>Kritarth Sharma</strong><small>@kritarth_codes</small></div></div><div class="post-body">${body(tw)}</div><span class="count ${tw.length > 280 ? 'over' : ''}">${tw.length} / 280</span></div>`).join('')}</div>`;
  } else if (st.type === 'email') {
    const m = t.match(/^Subject:\s*(.*)\n+/i);
    const subject = m ? m[1] : '(no subject)';
    const rest = m ? t.slice(m[0].length) : t;
    html = `<div class="mail"><div class="mail-head"><div><b>From</b>Kritarth Sharma</div><div><b>To</b>[recipient]</div><div><b>Subject</b><strong>${esc(subject)}</strong></div></div><div class="mail-body">${bold(esc(rest))}</div></div>`;
  } else if (st.type === 'notice') {
    html = `<div class="poster">${mdArticle(t).replace(/<p class="byline">.*?<\/p>/, '')}</div>`;
  } else {
    html = `<div class="article">${mdArticle(t)}</div>`;
  }
  stage.innerHTML = html;
}

function renderStats() {
  const t = st.text;
  $('[data-stats]').hidden = !t;
  $('[data-words]').textContent = `${words(t)} words`;
  $('[data-chars]').textContent = `${t.length} characters`;
  $('[data-read]').textContent = st.type === 'blog' ? `· ${Math.max(1, Math.round(words(t) / 200))} min read` : '';
  const wrap = $('[data-limit-wrap]');
  const bar = $('[data-limit-bar]');
  if (st.type === 'x') {
    const tweets = t.split(/\n\s*\n/).filter((s) => s.trim());
    const longest = Math.max(0, ...tweets.map((s) => s.trim().length));
    wrap.hidden = false;
    bar.style.width = Math.min(100, (longest / 280) * 100) + '%';
    bar.className = longest > 280 ? 'over' : longest > 240 ? 'warn' : '';
    $('[data-limit-text]').textContent = `${tweets.length} tweets · longest ${longest}/280 ${longest > 280 ? '⚠ too long' : '✓'}`;
  } else if (st.limit) {
    wrap.hidden = false;
    const pct = (t.length / st.limit) * 100;
    bar.style.width = Math.min(100, pct) + '%';
    bar.className = pct > 100 ? 'over' : pct > 85 ? 'warn' : '';
    $('[data-limit-text]').textContent = `${t.length} / ${st.limit} ${pct > 100 ? '⚠ over the platform limit' : '✓ fits'}`;
  } else wrap.hidden = true;
}

function showMeta(d) {
  const meta = $('[data-meta]');
  meta.replaceChildren();
  const items = [[d.demo ? 'demo' : 'live', d.demo ? 'Demo mode' : d.provider === 'gemini' ? 'Gemini' : 'OpenAI'], ['', d.model], ['', `${(d.ms / 1000).toFixed(1)} s`]];
  if (d.demo && $('#language').value !== 'english') items.push(['demo', 'Demo writes English only']);
  for (const [cls, text] of items) { const s = document.createElement('span'); s.className = 'tag ' + cls; s.textContent = text; meta.appendChild(s); }
}

function setText(t) {
  st.text = t;
  $('[data-editor]').value = t;
  renderPreview();
  renderStats();
  for (const sel of ['[data-refine]', '[data-actions]']) $(sel).hidden = !t;
}

// ---------- request ----------
async function request(extra = {}) {
  const f = $('[data-form]');
  const body = {
    type: st.type, topic: f.topic.value.trim(), audience: f.audience.value.trim(), tone: st.tone,
    length: st.length, language: f.language.value, keyPoints: f.keyPoints.value, ...extra,
  };
  const res = await fetch('/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { details: data.details });
  return data;
}

function loading(on) {
  $('[data-go]').disabled = on;
  $('[data-go]').textContent = on ? 'Writing…' : 'Generate ✨';
  document.querySelectorAll('[data-refine-act]').forEach((b) => { b.disabled = on; });
}

$('[data-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const topic = $('[data-topic]');
  if (topic.value.trim().length < 3) {
    topic.classList.add('bad');
    $('[data-err="topic"]').textContent = 'Write a topic (at least 3 characters).';
    topic.focus();
    return;
  }
  loading(true);
  showTab('preview');
  $('[data-stage]').innerHTML = '<div class="loading"><span></span><span></span><span></span></div>';
  try {
    const d = await request();
    st.limit = d.limit; st.prev = null; $('[data-undo]').hidden = true;
    showMeta(d);
    setText(d.text);
  } catch (err) {
    $('[data-stage]').innerHTML = `<div class="error-box">⚠ ${esc(err.details ? Object.values(err.details).join(' ') : err.message)}</div>`;
  } finally { loading(false); }
});

// refine = send the current text + an instruction
document.querySelectorAll('[data-refine-act]').forEach((b) => b.addEventListener('click', async () => {
  if (!st.text) return;
  loading(true);
  const before = st.text;
  try {
    const d = await request({ refine: { action: b.dataset.refineAct, text: st.text } });
    st.prev = before;
    $('[data-undo]').hidden = false;
    showMeta(d);
    setText(d.text);
  } catch (err) { alertBox(err.message); } finally { loading(false); }
}));
$('[data-undo]').addEventListener('click', () => { if (st.prev !== null) { setText(st.prev); st.prev = null; $('[data-undo]').hidden = true; } });

function alertBox(msg) {
  const meta = $('[data-meta]');
  const s = document.createElement('span'); s.className = 'tag demo'; s.textContent = '⚠ ' + msg; meta.appendChild(s);
}

// ---------- edit tab ----------
function showTab(name) {
  document.querySelectorAll('[data-tab]').forEach((t) => { const on = t.dataset.tab === name; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); });
  $('[data-stage]').hidden = name !== 'preview';
  $('[data-editor]').hidden = name !== 'edit';
  if (name === 'preview') renderPreview();
}
document.querySelectorAll('[data-tab]').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
$('[data-editor]').addEventListener('input', (e) => { st.text = e.target.value; renderStats(); });

// ---------- copy / download ----------
$('[data-copy]').addEventListener('click', async () => {
  const b = $('[data-copy]');
  try { await navigator.clipboard.writeText(st.text); b.textContent = 'Copied ✓'; } catch { b.textContent = 'Copy failed'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1500);
});
document.querySelectorAll('[data-dl]').forEach((b) => b.addEventListener('click', () => {
  const ext = b.dataset.dl;
  const name = ($('[data-topic]').value.trim() || 'postcraft').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'postcraft';
  const blob = new Blob([st.text], { type: ext === 'md' ? 'text/markdown' : 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${st.type}-${name}.${ext}`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}));

// ---------- type / tone / length pickers ----------
function setType(type) {
  st.type = type;
  document.querySelectorAll('[data-type]').forEach((b) => { const on = b.dataset.type === type; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on); });
  const box = $('[data-examples]');
  box.replaceChildren();
  for (const ex of EXAMPLES[type]) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = ex;
    c.addEventListener('click', () => { $('[data-topic]').value = ex; clearTopicErr(); });
    box.appendChild(c);
  }
  $('[data-topic]').placeholder = 'e.g. ' + EXAMPLES[type][0];
  if (st.text) { renderPreview(); renderStats(); }
}
$('[data-types]').addEventListener('click', (e) => { const b = e.target.closest('[data-type]'); if (b) setType(b.dataset.type); });
for (const [sel, key, attr] of [['[data-tones]', 'tone', 'tone'], ['[data-lengths]', 'length', 'length']]) {
  $(sel).addEventListener('click', (e) => {
    const b = e.target.closest(`[data-${attr}]`); if (!b) return;
    st[key] = b.dataset[attr];
    $(sel).querySelectorAll('button').forEach((x) => x.classList.toggle('is-active', x === b));
  });
}
function clearTopicErr() { $('[data-topic]').classList.remove('bad'); $('[data-err="topic"]').textContent = ''; }
$('[data-topic]').addEventListener('input', clearTopicErr);

// ---------- start ----------
(async () => {
  setType('blog');
  const s = $('[data-status]');
  try {
    const c = await (await fetch('/api/content/config')).json();
    if (c.demo) { s.className = 'status demo'; s.textContent = '● Demo mode — add an API key in .env'; }
    else { s.className = 'status live'; s.textContent = `● Live · ${c.active === 'gemini' ? 'Gemini' : 'OpenAI'} (${c.model})`; }
  } catch { s.textContent = '● Server offline — run "npm start"'; }
})();

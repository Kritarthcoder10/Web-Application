// Exp 15 — StudyHub AI front end (single-page app with hash routes)
//   #/login · #/dashboard · #/notes · #/notes/new · #/notes/:id · #/admin
const $ = (s, root = document) => root.querySelector(s);
const root = $('[data-view-root]');
const TOKEN_KEY = 'studyhub-token';
// module level on purpose: viewEditor() calls setupAI() before its later lines run,
// so a `const` declared further down inside viewEditor would still be in its TDZ
const LABEL = { summarize: 'Summary', quiz: 'Quiz', flashcards: 'Flashcards', explain: 'Explanation' };
const DEMO = { student: ['student@studyhub.test', 'Student@2026'], admin: ['admin@studyhub.test', 'Admin@2026'] }; // lab demo accounts
let token = null; let me = null; let config = { ai: { demo: true }, demoAccounts: true };
try { token = localStorage.getItem(TOKEN_KEY); } catch { /* storage blocked */ }
const setToken = (t) => { token = t; try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {} };

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (d) => { const s = (Date.now() - new Date(d)) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
function toast(msg, bad = false) { const el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = msg; $('[data-toasts]').appendChild(el); setTimeout(() => el.remove(), 2800); }

// one API client: adds the token, turns errors into exceptions, logs out on 401
async function api(method, url, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try { res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('Cannot reach the server. Check your connection.'); }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && token && !url.startsWith('/api/auth/login')) { logout('Your session ended — please log in again'); }
  if (!res.ok) throw Object.assign(new Error(data?.error || `Request failed (${res.status})`), { status: res.status, details: data?.details });
  return data;
}

// safe mini-Markdown for AI output (escape first)
function md(text) {
  const inline = (s) => s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|\s)_([^_]+)_(?=\s|$|[.,!?])/g, '$1<em>$2</em>');
  let html = ''; let list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of esc(text).split('\n')) {
    const l = raw.trim(); let m;
    if (!l) { close(); continue; }
    if ((m = l.match(/^#{1,4}\s+(.*)/))) { close(); html += `<h3>${inline(m[1])}</h3>`; continue; }
    if ((m = l.match(/^[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = l.match(/^\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; continue; }
    close(); html += `<p>${inline(l)}</p>`;
  }
  close();
  return html;
}

function showErrors(form, details = {}, msg = '') {
  form.querySelectorAll('[data-err]').forEach((p) => { const m = details[p.dataset.err] || ''; p.textContent = m; p.closest('.field')?.classList.toggle('bad', !!m); });
  const box = $('[data-msg]', form); if (box) box.textContent = msg;
}
function mount(id) { root.replaceChildren(document.getElementById(id).content.cloneNode(true)); root.focus({ preventScroll: true }); window.scrollTo(0, 0); }

// ---------- session ----------
function logout(message = 'Logged out') {
  setToken(null); me = null;
  $('[data-nav]').hidden = true;
  if (location.hash !== '#/login') location.hash = '#/login'; else route();
  toast(message);
}
$('[data-logout]').addEventListener('click', () => logout());
$('[data-menu-btn]').addEventListener('click', () => { const open = $('[data-links]').classList.toggle('open'); $('[data-menu-btn]').setAttribute('aria-expanded', open); });

async function loadMe() {
  if (!token) return null;
  try { me = (await api('GET', '/api/auth/me')).user; } catch { setToken(null); me = null; }
  return me;
}

// ---------- router ----------
async function route() {
  const hash = location.hash || '#/dashboard';
  const [, page, id] = hash.split('/');
  $('[data-links]').classList.remove('open');
  if (!me && token) await loadMe();
  if (!me) { $('[data-nav]').hidden = true; return viewAuth(); }
  $('[data-nav]').hidden = false;
  $('[data-who]').textContent = `${me.name} · ${me.role}`;
  document.querySelectorAll('[data-admin-only]').forEach((el) => { el.hidden = me.role !== 'admin'; });
  document.querySelectorAll('[data-route-link]').forEach((a) => a.classList.toggle('active', a.dataset.routeLink === page));
  if (page === 'notes' && id) return viewEditor(id === 'new' ? null : id);
  if (page === 'notes') return viewNotes();
  if (page === 'admin') return me.role === 'admin' ? viewAdmin() : (location.hash = '#/dashboard');
  return viewDashboard();
}
window.addEventListener('hashchange', route);

// ---------- views ----------
function viewAuth() {
  mount('t-auth');
  document.title = 'StudyHub AI — Log in';
  $('[data-demo-box]').hidden = !config.demoAccounts;
  const tabs = root.querySelectorAll('[data-tab]');
  const show = (n) => { tabs.forEach((t) => { const on = t.dataset.tab === n; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); }); $('[data-form="login"]').hidden = n !== 'login'; $('[data-form="register"]').hidden = n !== 'register'; };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab)));
  root.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => { show('login'); const f = $('[data-form="login"]'); [f.email.value, f.password.value] = DEMO[b.dataset.demo]; }));

  const after = async (res) => { setToken(res.token); me = res.user; toast(`Welcome, ${me.name.split(' ')[0]}!`); location.hash = '#/dashboard'; if (location.hash === '#/dashboard') route(); };
  $('[data-form="login"]').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.currentTarget;
    const body = { email: f.email.value.trim(), password: f.password.value };
    const errs = {}; if (!body.email) errs.email = 'Email is required'; if (!body.password) errs.password = 'Password is required';
    showErrors(f, errs); if (Object.keys(errs).length) return;
    try { await after(await api('POST', '/api/auth/login', body)); } catch (err) { showErrors(f, err.details, err.message); }
  });
  $('[data-form="register"]').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.currentTarget;
    const body = { name: f.name.value.trim(), email: f.email.value.trim(), password: f.password.value };
    const errs = {};
    if (body.name.length < 2) errs.name = 'At least 2 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) errs.email = 'Enter a valid email';
    if (body.password.length < 8 || !/[A-Za-z]/.test(body.password) || !/\d/.test(body.password)) errs.password = '8+ characters with a letter and a number';
    showErrors(f, errs); if (Object.keys(errs).length) return;
    try { await after(await api('POST', '/api/auth/register', body)); } catch (err) { showErrors(f, err.details, err.message); }
  });
}

async function viewDashboard() {
  mount('t-dashboard');
  document.title = 'StudyHub AI — Dashboard';
  const h = new Date().getHours();
  $('[data-hello]').textContent = `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${me.name.split(' ')[0]} 👋`;
  try {
    const s = await api('GET', '/api/notes/stats');
    $('[data-stats]').innerHTML = [[s.notes, 'notes'], [s.bySubject.length, 'subjects'], [s.aiUses, 'AI results saved'], [s.words.toLocaleString('en-IN'), 'words written']]
      .map(([v, l]) => `<div class="stat"><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('');
    $('[data-recent]').innerHTML = s.recent.length
      ? s.recent.map((n) => `<li><a href="#/notes/${esc(n.id)}"><span><strong>${esc(n.title)}</strong> <span class="subj">${esc(n.subject)}</span></span><small>${esc(ago(n.updatedAt))}</small></a></li>`).join('')
      : '<li class="muted">No notes yet — <a href="#/notes/new">write one</a>.</li>';
    const max = Math.max(1, ...s.bySubject.map((b) => b.count));
    $('[data-bars]').innerHTML = s.bySubject.map((b) => `<div class="bar-row"><span>${esc(b.subject)}</span><div class="track"><div class="fill" data-w="${(b.count / max) * 100}"></div></div><strong>${b.count}</strong></div>`).join('') || '<p class="muted">Subjects appear here.</p>';
    // CSP blocks inline style="" attributes, so widths are set through the CSSOM instead
    document.querySelectorAll('[data-bars] .fill').forEach((el) => { el.style.width = `${el.dataset.w}%`; });
  } catch (err) { toast(err.message, true); }
}

async function viewNotes() {
  mount('t-notes');
  document.title = 'StudyHub AI — My notes';
  const grid = $('[data-grid]');
  const state = { search: '', subject: '' };
  async function load() {
    const q = new URLSearchParams({ limit: 50 });
    if (state.search) q.set('search', state.search);
    if (state.subject) q.set('subject', state.subject);
    try {
      const { data, subjects } = await api('GET', `/api/notes?${q}`);
      const sel = $('[data-subject]');
      if (sel.options.length === 1) for (const s of subjects) sel.add(new Option(s, s));
      grid.innerHTML = data.map((n) => `
        <a class="note-card" href="#/notes/${esc(n.id)}">
          <h3>${n.pinned ? '📌 ' : ''}${esc(n.title)}</h3>
          <p>${esc(n.excerpt)}</p>
          <div class="note-meta"><span class="subj">${esc(n.subject)}</span>${n.aiCount ? `<span>✨ ${n.aiCount}</span>` : ''}<span>· ${esc(ago(n.updatedAt))}</span></div>
        </a>`).join('');
      $('[data-empty]').hidden = data.length > 0;
      if (!data.length && (state.search || state.subject)) $('[data-empty]').textContent = 'No notes match this search.';
    } catch (err) { toast(err.message, true); }
  }
  let t;
  $('[data-search]').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { state.search = e.target.value.trim(); load(); }, 300); });
  $('[data-subject]').addEventListener('change', (e) => { state.subject = e.target.value; load(); });
  load();
}

async function viewEditor(id) {
  mount('t-editor');
  document.title = id ? 'StudyHub AI — Edit note' : 'StudyHub AI — New note';
  const f = $('[data-note-form]');
  let note = null;
  const countWords = () => { const w = f.content.value.trim() ? f.content.value.trim().split(/\s+/).length : 0; $('[data-words]').textContent = `${w} words`; };
  f.content.addEventListener('input', countWords);

  try {
    const { subjects } = await api('GET', '/api/notes?limit=1');
    $('[data-subject-list]').innerHTML = subjects.map((s) => `<option value="${esc(s)}">`).join('');
  } catch { /* optional */ }

  if (id) {
    try { note = await api('GET', `/api/notes/${encodeURIComponent(id)}`); }
    catch (err) { toast(err.message, true); location.hash = '#/notes'; return; }
    $('[data-editor-title]').textContent = 'Edit note';
    f.title.value = note.title; f.subject.value = note.subject; f.content.value = note.content;
    f.tags.value = (note.tags || []).join(', '); f.pinned.checked = note.pinned;
    $('[data-delete]').hidden = false;
  }
  countWords();
  setupAI();

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = { title: f.title.value.trim(), subject: f.subject.value.trim() || 'General', content: f.content.value.trim(), tags: f.tags.value, pinned: f.pinned.checked };
    const errs = {};
    if (body.title.length < 3) errs.title = 'At least 3 characters';
    if (body.content.length < 10) errs.content = 'Write at least 10 characters';
    showErrors(f, errs); if (Object.keys(errs).length) return;
    const btn = $('[data-save]'); btn.disabled = true;
    try {
      if (note) { note = await api('PUT', `/api/notes/${note._id}`, body); toast('Note saved'); }
      else { note = await api('POST', '/api/notes', body); toast('Note created'); history.replaceState(null, '', `#/notes/${note._id}`); $('[data-editor-title]').textContent = 'Edit note'; $('[data-delete]').hidden = false; }
      setupAI();
    } catch (err) { showErrors(f, err.details, err.message); }
    finally { btn.disabled = false; }
  });

  $('[data-delete]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    if (!b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'Click again to delete'; setTimeout(() => { b.classList.remove('confirm'); b.textContent = 'Delete'; }, 3000); return; }
    try { await api('DELETE', `/api/notes/${note._id}`); toast('Note deleted'); location.hash = '#/notes'; } catch (err) { toast(err.message, true); }
  });

  function setupAI() {
    const ready = Boolean(note?._id);
    $('[data-ai-badge]').className = 'tag ' + (config.ai.demo ? 'demo' : 'live');
    $('[data-ai-badge]').textContent = config.ai.demo ? 'Demo mode' : `${config.ai.active === 'gemini' ? 'Gemini' : 'OpenAI'}`;
    $('[data-ai-hint]').textContent = ready ? 'Pick a tool — the result is saved with this note.' : 'Save the note first, then pick a tool.';
    root.querySelectorAll('[data-mode]').forEach((b) => { b.disabled = !ready; b.onclick = () => runAI(b.dataset.mode); });
    renderHistory();
  }
  function showResult(r) {
    $('[data-ai-out]').innerHTML = `<div class="ai-meta"><span class="tag ${r.demo ? 'demo' : 'live'}">${esc(r.demo ? 'Demo' : r.provider)}</span><span class="tag">${esc(LABEL[r.mode])}</span><span class="tag">${esc(ago(r.createdAt))}</span></div><div class="ai-result">${md(r.text)}</div>`;
  }
  function renderHistory() {
    const ul = $('[data-ai-history]');
    const list = note?.ai || [];
    if (!list.length) { ul.innerHTML = '<li class="muted small">Nothing yet.</li>'; return; }
    ul.innerHTML = list.map((r, i) => `<li><button class="open" data-i="${i}"><span>${esc(LABEL[r.mode])}${r.demo ? ' · demo' : ''}</span><small class="muted">${esc(ago(r.createdAt))}</small></button><button class="x" data-del="${esc(r._id)}" aria-label="Delete this result">✕</button></li>`).join('');
    ul.querySelectorAll('.open').forEach((b) => b.addEventListener('click', () => showResult(list[Number(b.dataset.i)])));
    ul.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      try { await api('DELETE', `/api/notes/${note._id}/ai/${b.dataset.del}`); note.ai = note.ai.filter((x) => x._id !== b.dataset.del); renderHistory(); $('[data-ai-out]').replaceChildren(); } catch (err) { toast(err.message, true); }
    }));
  }
  async function runAI(mode) {
    const btns = root.querySelectorAll('[data-mode]');
    btns.forEach((b) => { b.disabled = true; });
    $('[data-ai-out]').innerHTML = '<div class="loading"><span></span><span></span><span></span></div>';
    try {
      const { result } = await api('POST', `/api/notes/${note._id}/ai`, { mode, level: $('[data-level]').value });
      note.ai = [result, ...(note.ai || [])].slice(0, 10);
      showResult(result);
      renderHistory();
    } catch (err) { $('[data-ai-out]').innerHTML = `<p class="err">⚠ ${esc(err.message)}</p>`; }
    finally { btns.forEach((b) => { b.disabled = false; }); }
  }
}

async function viewAdmin() {
  mount('t-admin');
  document.title = 'StudyHub AI — Admin';
  async function load() {
    try {
      const [o, { data }] = await Promise.all([api('GET', '/api/admin/overview'), api('GET', '/api/admin/users')]);
      $('[data-admin-stats]').innerHTML = [[o.users, 'users'], [o.students, 'students'], [o.notes, 'notes'], [o.aiUses, 'AI results']]
        .map(([v, l]) => `<div class="stat"><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('');
      $('[data-users]').innerHTML = data.map((u) => {
        const self = u.id === me.id;
        return `<tr class="${self ? 'me' : ''}"><td>${esc(u.name)}${self ? ' (you)' : ''}</td><td>${esc(u.email)}</td><td><span class="role ${esc(u.role)}">${esc(u.role)}</span></td><td>${u.notes}</td><td>${esc(new Date(u.createdAt).toLocaleDateString('en-IN'))}</td>
          <td>${self ? '' : `<button class="mini" data-role="${esc(u.id)}" data-next="${u.role === 'admin' ? 'student' : 'admin'}">Make ${u.role === 'admin' ? 'student' : 'admin'}</button><button class="mini danger" data-del="${esc(u.id)}">Delete</button>`}</td></tr>`;
      }).join('');
    } catch (err) { toast(err.message, true); }
  }
  $('[data-users]').addEventListener('click', async (e) => {
    const r = e.target.closest('[data-role]'); const d = e.target.closest('[data-del]');
    try {
      if (r) { await api('PATCH', `/api/admin/users/${r.dataset.role}/role`, { role: r.dataset.next }); toast('Role updated'); load(); }
      if (d) {
        if (!d.classList.contains('confirm')) { d.classList.add('confirm'); d.textContent = 'Confirm?'; setTimeout(() => { d.classList.remove('confirm'); d.textContent = 'Delete'; }, 3000); return; }
        const res = await api('DELETE', `/api/admin/users/${d.dataset.del}`); toast(`User deleted (${res.notesDeleted} notes removed)`); load();
      }
    } catch (err) { toast(err.message, true); }
  });
  load();
}

// ---------- start ----------
(async () => {
  try { config = await api('GET', '/api/config'); } catch { /* defaults */ }
  route();
})();

// Exp 6 — CampusBoard front end
// Stores the JWT in localStorage and sends it as "Authorization: Bearer <token>".
const $ = (s, root = document) => root.querySelector(s);
const TOKEN_KEY = 'campusboard-token';
let token = null;
let me = null;
let countdownTimer = null;

// Demo accounts (same as server/seed-data.js — for the lab demo only)
const DEMO = {
  admin: { email: 'admin@campusboard.test', password: 'Admin@2026' },
  student: { email: 'student@campusboard.test', password: 'Student@2026' },
};

try { token = localStorage.getItem(TOKEN_KEY); } catch { /* storage blocked */ }
const saveToken = (t) => { token = t; try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {} };

// ---------- fetch wrapper (+ on-page request log) ----------
async function api(method, url, body, { auth = true } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  const t0 = performance.now();
  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    log(method, url, 'offline', performance.now() - t0, auth && token);
    setStatus(false);
    throw Object.assign(new Error('API is not reachable — is the server running?'), { status: 0 });
  }
  log(method, url, res.status, performance.now() - t0, auth && !!token);
  setStatus(true);
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error || `Request failed (${res.status})`), { status: res.status, details: data?.details });
  return data;
}

const STATUS_TEXT = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 429: 'Too Many', 500: 'Error' };
function log(method, url, status, ms, withToken) {
  const li = document.createElement('li');
  for (const [cls, text] of [['m', method], ['', url + (withToken ? '  🔑' : '')], [typeof status === 'number' ? `s${String(status)[0]}` : 's5', typeof status === 'number' ? `${status} ${STATUS_TEXT[status] || ''}` : status], ['t', `${Math.round(ms)} ms`]]) {
    const s = document.createElement('span'); s.className = cls; s.textContent = text; li.appendChild(s);
  }
  const ol = $('[data-log]');
  ol.prepend(li);
  while (ol.children.length > 7) ol.lastChild.remove();
}
function setStatus(ok) {
  const el = $('[data-status]');
  el.className = 'status ' + (ok ? 'ok' : 'bad');
  el.textContent = ok ? '● API online · MongoDB connected' : '● API offline — run "npm start"';
}
function toast(msg, bad = false) {
  const el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = msg;
  $('[data-toasts]').appendChild(el); setTimeout(() => el.remove(), 2600);
}
function showErrors(form, details = {}, msg = '') {
  form.querySelectorAll('[data-err]').forEach((p) => {
    const m = details[p.dataset.err] || '';
    p.textContent = m;
    p.closest('.field').classList.toggle('bad', !!m);
  });
  $('[data-msg]', form).textContent = msg;
}

// ---------- tabs, show/hide password, strength meter, demo fill ----------
document.querySelectorAll('[data-tab]').forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));
function switchTab(name) {
  document.querySelectorAll('[data-tab]').forEach((t) => { const on = t.dataset.tab === name; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); });
  $('[data-form="login"]').hidden = name !== 'login';
  $('[data-form="register"]').hidden = name !== 'register';
}
document.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
  const input = b.previousElementSibling;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  b.textContent = show ? 'Hide' : 'Show';
  b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
}));
$('[data-strength-input]').addEventListener('input', (e) => {
  const p = e.target.value;
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Za-z]/.test(p) && /\d/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  if (p.length >= 12) score++;
  const levels = [['0%', '#d8cdb9', 'At least 8 characters with a letter and a number.'], ['30%', '#c8442a', 'Weak'], ['55%', '#f2b233', 'Okay'], ['80%', '#1f6b4e', 'Strong'], ['100%', '#1f6b4e', 'Very strong']];
  const [w, c, t] = p ? levels[score] : levels[0];
  Object.assign($('[data-meter]').style, { width: p ? w : '0%', background: c });
  $('[data-strength-text]').textContent = p && score === 0 ? 'Too short' : t;
});
document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => {
  switchTab('login');
  const f = $('[data-form="login"]');
  f.email.value = DEMO[b.dataset.demo].email;
  f.password.value = DEMO[b.dataset.demo].password;
  f.password.focus();
}));

// ---------- REGISTER ----------
$('[data-form="register"]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const data = { name: f.name.value.trim(), email: f.email.value.trim(), password: f.password.value };
  const errs = {};
  if (data.name.length < 2) errs.name = 'Name must be at least 2 characters';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errs.email = 'Enter a valid email address';
  if (data.password.length < 8 || !/[A-Za-z]/.test(data.password) || !/\d/.test(data.password)) errs.password = 'At least 8 characters with a letter and a number';
  if (f.confirm.value !== data.password) errs.confirm = 'Passwords do not match';
  showErrors(f, errs);
  if (Object.keys(errs).length) return;
  try {
    const res = await api('POST', '/api/auth/register', data, { auth: false });
    saveToken(res.token);
    f.reset();
    toast(`Welcome, ${res.user.name.split(' ')[0]}! Account created.`);
    await enterApp();
  } catch (err) { showErrors(f, err.details, err.message); }
});

// ---------- LOGIN ----------
$('[data-form="login"]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const data = { email: f.email.value.trim(), password: f.password.value };
  const errs = {};
  if (!data.email) errs.email = 'Email is required';
  if (!data.password) errs.password = 'Password is required';
  showErrors(f, errs);
  if (Object.keys(errs).length) return;
  try {
    const res = await api('POST', '/api/auth/login', data, { auth: false });
    saveToken(res.token);
    f.reset();
    toast(`Logged in as ${res.user.role}`);
    await enterApp();
  } catch (err) { showErrors(f, err.details, err.message); }
});

// ---------- logged-in app ----------
async function enterApp() {
  try {
    const res = await api('GET', '/api/auth/me');
    me = res.user;
  } catch (err) {
    saveToken(null);
    showView('auth');
    if (err.status === 401) $('[data-msg]', $('[data-form="login"]')).textContent = err.message;
    return;
  }
  showView('app');
  renderProfile();
  loadNotices();
  if (me.role === 'admin') loadUsers();
}

function showView(name) {
  document.querySelector('[data-view="auth"]').hidden = name !== 'auth';
  document.querySelector('[data-view="app"]').hidden = name !== 'app';
}

function decodeJwt(t) {
  const part = (p) => JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/')));
  const [h, p] = t.split('.');
  return { header: part(h), payload: part(p) };
}

function renderProfile() {
  $('[data-p-name]').textContent = me.name;
  $('[data-p-email]').textContent = me.email;
  const role = $('[data-p-role]');
  role.textContent = me.role;
  role.className = 'role ' + me.role;
  $('[data-avatar]').textContent = me.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  document.querySelectorAll('[data-admin-only]').forEach((el) => { el.hidden = me.role !== 'admin'; });

  const { header, payload } = decodeJwt(token);
  const nice = { ...payload, iat: `${payload.iat}  (${new Date(payload.iat * 1000).toLocaleTimeString()})`, exp: `${payload.exp}  (${new Date(payload.exp * 1000).toLocaleTimeString()})` };
  $('[data-token-view]').textContent = `HEADER  ${JSON.stringify(header)}\nPAYLOAD ${JSON.stringify(nice, null, 2)}\nSIGNATURE ${token.split('.')[2].slice(0, 22)}…`;

  clearInterval(countdownTimer);
  const tick = () => {
    const left = Math.max(0, payload.exp * 1000 - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    $('[data-countdown]').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    if (left === 0) { clearInterval(countdownTimer); logout('Session expired — please log in again'); }
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

function logout(message = 'Logged out') {
  clearInterval(countdownTimer);
  saveToken(null);
  me = null;
  showView('auth');
  switchTab('login');
  toast(message);
}
$('[data-logout]').addEventListener('click', () => logout());

// ---------- notices ----------
async function loadNotices() {
  const ul = $('[data-notices]');
  try {
    const { data } = await api('GET', '/api/notices');
    ul.replaceChildren();
    if (!data.length) { const li = document.createElement('li'); li.className = 'muted'; li.textContent = 'No notices yet.'; ul.appendChild(li); }
    for (const n of data) {
      const li = document.createElement('li'); li.className = 'notice';
      const top = document.createElement('div'); top.className = 'notice-top';
      const h = document.createElement('h3'); h.textContent = n.title;
      const tag = document.createElement('span'); tag.className = 'tag ' + n.tag; tag.textContent = n.tag;
      top.append(h, tag);
      const p = document.createElement('p'); p.textContent = n.body;
      const meta = document.createElement('div'); meta.className = 'meta';
      meta.textContent = `${n.author} · ${new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`;
      li.append(top, p, meta);
      if (me?.role === 'admin') {
        const del = document.createElement('button'); del.className = 'link danger'; del.textContent = 'Delete'; del.dataset.noticeId = n.id;
        meta.append(' · ', del);
      }
      ul.appendChild(li);
    }
  } catch (err) { handleAuthError(err); }
}

$('[data-notices]').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-notice-id]');
  if (!btn) return;
  if (!btn.classList.contains('confirm')) {
    btn.classList.add('confirm'); btn.textContent = 'Confirm?';
    setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = 'Delete'; }, 3000);
    return;
  }
  try { await api('DELETE', `/api/notices/${btn.dataset.noticeId}`); toast('Notice deleted'); loadNotices(); }
  catch (err) { handleAuthError(err); }
});

$('[data-form="notice"]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget;
  const data = { title: f.title.value.trim(), body: f.body.value.trim(), tag: f.tag.value };
  const errs = {};
  if (data.title.length < 4) errs.title = 'Title must be at least 4 characters';
  if (data.body.length < 10) errs.body = 'Notice text must be at least 10 characters';
  showErrors(f, errs);
  if (Object.keys(errs).length) return;
  try { await api('POST', '/api/notices', data); f.reset(); toast('Notice published'); loadNotices(); }
  catch (err) { showErrors(f, err.details, err.message); handleAuthError(err); }
});

// ---------- users (admin) ----------
async function loadUsers() {
  try {
    const { data } = await api('GET', '/api/users');
    const tb = $('[data-users]');
    tb.replaceChildren();
    for (const u of data) {
      const tr = document.createElement('tr');
      if (u.id === me.id) tr.className = 'me';
      const cells = [u.name + (u.id === me.id ? ' (you)' : ''), u.email, u.role, u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'];
      for (const c of cells) { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); }
      const act = document.createElement('td');
      if (u.id !== me.id) {
        const r = document.createElement('button'); r.className = 'link'; r.dataset.userRole = u.id; r.dataset.next = u.role === 'admin' ? 'student' : 'admin';
        r.textContent = u.role === 'admin' ? 'Make student' : 'Make admin';
        const d = document.createElement('button'); d.className = 'link danger'; d.dataset.userDel = u.id; d.textContent = 'Delete';
        act.append(r, d);
      }
      tr.appendChild(act);
      tb.appendChild(tr);
    }
  } catch (err) { handleAuthError(err); }
}

$('[data-users]').addEventListener('click', async (e) => {
  const roleBtn = e.target.closest('[data-user-role]');
  const delBtn = e.target.closest('[data-user-del]');
  try {
    if (roleBtn) {
      await api('PATCH', `/api/users/${roleBtn.dataset.userRole}/role`, { role: roleBtn.dataset.next });
      toast('Role updated'); loadUsers();
    }
    if (delBtn) {
      if (!delBtn.classList.contains('confirm')) {
        delBtn.classList.add('confirm'); delBtn.textContent = 'Confirm?';
        setTimeout(() => { delBtn.classList.remove('confirm'); delBtn.textContent = 'Delete'; }, 3000);
        return;
      }
      await api('DELETE', `/api/users/${delBtn.dataset.userDel}`);
      toast('User deleted'); loadUsers();
    }
  } catch (err) { toast(err.message, true); handleAuthError(err); }
});

// ---------- "try the access rules" ----------
document.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', async () => {
  const out = $('[data-try-out]');
  const calls = {
    users: () => api('GET', '/api/users'),
    post: () => api('POST', '/api/notices', { title: 'Access test', body: 'This checks the admin-only rule.', tag: 'General' }),
    notoken: () => api('GET', '/api/auth/me', null, { auth: false }),
  };
  try {
    const data = await calls[b.dataset.try]();
    out.className = 'try-out s2';
    out.textContent = `✔ Allowed — ${b.dataset.try === 'users' ? data.data.length + ' users returned' : 'request succeeded'}`;
    if (b.dataset.try === 'post') loadNotices();
  } catch (err) {
    out.className = 'try-out s4';
    out.textContent = `✖ ${err.status} — ${err.message}`;
  }
}));

// token expired / account deleted while using the app
function handleAuthError(err) {
  if (err.status === 401 && token) logout(err.message);
}

// ---------- start ----------
(async () => {
  try { await api('GET', '/api/health', null, { auth: false }); } catch {}
  if (token) await enterApp(); else showView('auth');
})();

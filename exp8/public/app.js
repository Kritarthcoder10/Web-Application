// Exp 8 — Student Management System front end
const $ = (s) => document.querySelector(s);
const form = $('[data-form]');
const st = { page: 1, pages: 1, q: '', branch: '', year: '', sort: 'name', def: false, editing: null };

function toast(msg, bad = false) {
  const el = document.createElement('div'); el.className = 'toast' + (bad ? ' bad' : ''); el.textContent = msg;
  $('[data-toasts]').appendChild(el); setTimeout(() => el.remove(), 2600);
}

async function api(method, url, body) {
  let res;
  try {
    res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch {
    $('[data-status]').className = 'status bad';
    $('[data-status]').textContent = '● API offline — run "npm start"';
    throw new Error('API is not reachable');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error || `Request failed (${res.status})`), { status: res.status, details: data?.details });
  return data;
}

function queryString(extra = {}) {
  const p = new URLSearchParams({ sort: st.sort, ...extra });
  if (st.q) p.set('search', st.q);
  if (st.branch) p.set('branch', st.branch);
  if (st.year) p.set('year', st.year);
  if (st.def) p.set('defaulters', 'true');
  return p.toString();
}

// ---------- stats + chart ----------
async function loadStats() {
  const s = await api('GET', '/api/students/stats');
  $('[data-s-total]').textContent = s.total;
  $('[data-s-cgpa]').textContent = s.avgCgpa.toFixed(2);
  $('[data-s-att]').textContent = s.avgAttendance.toFixed(1) + '%';
  $('[data-s-def]').textContent = s.defaulters;
  $('[data-s-top]').textContent = s.topper ? s.topper.name : '–';
  $('[data-s-top-sub]').textContent = s.topper ? `Topper · ${s.topper.branch} · ${s.topper.cgpa}` : 'Topper';

  const max = Math.max(1, ...s.byBranch.map((b) => b.count));
  const wrap = $('[data-bars]');
  wrap.replaceChildren();
  for (const b of s.byBranch) {
    const bar = document.createElement('div'); bar.className = 'bar';
    const col = document.createElement('div'); col.className = 'bar-col';
    const fill = document.createElement('div'); fill.className = 'bar-fill';
    fill.style.height = Math.max(14, (b.count / max) * 100) + '%';
    fill.textContent = b.count;
    col.appendChild(fill);
    const label = document.createElement('span'); label.className = 'bar-label'; label.textContent = b.branch;
    const sub = document.createElement('span'); sub.className = 'bar-sub'; sub.textContent = `avg ${b.avgCgpa.toFixed(2)}`;
    bar.append(col, label, sub);
    wrap.appendChild(bar);
  }
}

// ---------- list ----------
async function loadList() {
  let res;
  try { res = await api('GET', `/api/students?${queryString({ page: st.page, limit: 8 })}`); }
  catch (e) { toast(e.message, true); return; }
  const { data, meta } = res;
  st.pages = meta.pages;
  if (st.page > meta.pages) { st.page = meta.pages; return loadList(); }
  const tb = $('[data-rows]');
  tb.replaceChildren();
  for (const s of data) {
    const tr = document.createElement('tr');
    if (s._id === st.editing) tr.className = 'editing';
    tr.dataset.id = s._id;
    tr._s = s;
    const cell = (cls, text) => { const td = document.createElement('td'); if (cls) td.className = cls; td.textContent = text; return td; };
    const nameTd = document.createElement('td');
    nameTd.textContent = s.name;
    const em = document.createElement('span'); em.className = 'email'; em.textContent = s.email; nameTd.appendChild(em);
    const brTd = document.createElement('td'); const chip = document.createElement('span'); chip.className = 'chip'; chip.textContent = s.branch; brTd.appendChild(chip);
    const actTd = document.createElement('td');
    actTd.innerHTML = '<button class="link" data-act="edit">Edit</button><button class="link danger" data-act="del">Delete</button>';
    tr.append(cell('roll', s.rollNo), nameTd, brTd, cell('', s.year), cell('cg', s.cgpa.toFixed(2)), cell('att ' + (s.attendance < 75 ? 'low' : 'ok'), s.attendance + '%'), actTd);
    tb.appendChild(tr);
  }
  $('[data-empty]').hidden = data.length > 0;
  $('[data-page]').textContent = `Page ${meta.page} of ${meta.pages}`;
  $('[data-page-info]').textContent = `${meta.total} found`;
  $('[data-prev]').disabled = meta.page <= 1;
  $('[data-next]').disabled = meta.page >= meta.pages;
  loadDiagnostics();
}

// ---------- diagnostics ----------
async function loadDiagnostics() {
  try {
    const d = await api('GET', `/api/students/diagnostics?${queryString()}`);
    const v = $('[data-diag-verdict]');
    const hasFilter = Object.keys(d.filter).length > 0;
    v.className = 'diag-verdict ' + (d.usesIndex ? 'good' : hasFilter ? 'slow' : '');
    v.textContent = d.usesIndex
      ? '✔ Uses an index — MongoDB jumps straight to the matching students'
      : hasFilter ? '✖ Collection scan — every document is checked' : 'Full list — no filter, scans by sort order';
    $('[data-diag-plan]').textContent = d.stages.join(' → ');
    $('[data-diag-keys]').textContent = d.keysExamined;
    $('[data-diag-docs]').textContent = d.docsExamined;
    $('[data-diag-ret]').textContent = d.returned;
    $('[data-diag-time]').textContent = d.timeMs + ' ms';
  } catch { /* diagnostics are optional */ }
}

// ---------- form ----------
function showErrors(details = {}, msg = '') {
  form.querySelectorAll('[data-err]').forEach((p) => {
    const m = details[p.dataset.err] || '';
    p.textContent = m;
    p.closest('.field').classList.toggle('bad', !!m);
  });
  $('[data-form-msg]').textContent = msg;
}
function readForm() {
  const v = (n) => form.elements[n].value.trim();
  return {
    name: v('name'), rollNo: v('rollNo').toUpperCase(), email: v('email'), branch: v('branch'),
    year: v('year') ? Number(v('year')) : '', cgpa: v('cgpa') === '' ? '' : Number(v('cgpa')),
    attendance: v('attendance') === '' ? '' : Number(v('attendance')),
  };
}
function clientCheck(d) {
  const e = {};
  if (d.name.length < 3) e.name = 'At least 3 characters';
  if (!/^\d{2}[A-Z]{3,5}\d{3,4}$/.test(d.rollNo)) e.rollNo = 'Format 23BCS1234';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) e.email = 'Enter a valid email';
  if (!d.branch) e.branch = 'Choose a branch';
  if (!d.year) e.year = 'Pick';
  if (d.cgpa === '' || d.cgpa < 0 || d.cgpa > 10) e.cgpa = '0–10';
  if (d.attendance !== '' && (d.attendance < 0 || d.attendance > 100)) e.attendance = '0–100';
  return e;
}
form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const d = readForm();
  const errs = clientCheck(d);
  showErrors(errs);
  if (Object.keys(errs).length) return;
  try {
    if (st.editing) { await api('PUT', `/api/students/${st.editing}`, d); toast(`Updated ${d.name}`); }
    else { await api('POST', '/api/students', d); toast(`Added ${d.name}`); }
    resetForm();
    await Promise.all([loadList(), loadStats()]);
  } catch (e) { showErrors(e.details, e.message); }
});
function startEdit(s) {
  st.editing = s._id;
  for (const k of ['name', 'rollNo', 'email', 'branch', 'year', 'cgpa', 'attendance']) form.elements[k].value = s[k];
  $('[data-form-title]').textContent = 'Edit student';
  $('[data-form-method]').textContent = 'PUT'; $('[data-form-method]').className = 'badge put';
  $('[data-submit]').textContent = 'Save changes';
  $('[data-cancel]').hidden = false;
  showErrors();
  document.querySelectorAll('[data-rows] tr').forEach((tr) => tr.classList.toggle('editing', tr.dataset.id === s._id));
  form.elements.name.focus();
}
function resetForm() {
  st.editing = null; form.reset(); form.elements.attendance.value = 100;
  $('[data-form-title]').textContent = 'Add student';
  $('[data-form-method]').textContent = 'POST'; $('[data-form-method]').className = 'badge';
  $('[data-submit]').textContent = 'Add student';
  $('[data-cancel]').hidden = true;
  showErrors();
  document.querySelectorAll('[data-rows] tr.editing').forEach((tr) => tr.classList.remove('editing'));
}
$('[data-cancel]').addEventListener('click', resetForm);

$('[data-rows]').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const s = btn.closest('tr')._s;
  if (btn.dataset.act === 'edit') return startEdit(s);
  if (!btn.classList.contains('confirm')) {
    btn.classList.add('confirm'); btn.textContent = 'Confirm?';
    setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = 'Delete'; }, 3000);
    return;
  }
  try {
    await api('DELETE', `/api/students/${s._id}`);
    toast(`Deleted ${s.name}`);
    if (st.editing === s._id) resetForm();
    await Promise.all([loadList(), loadStats()]);
  } catch (err) { toast(err.message, true); }
});

// ---------- toolbar ----------
let t;
$('[data-q]').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value.trim(); st.page = 1; loadList(); }, 300); });
for (const [sel, key] of [['[data-branch]', 'branch'], ['[data-year]', 'year'], ['[data-sort]', 'sort']]) {
  $(sel).addEventListener('change', (e) => { st[key] = e.target.value; st.page = 1; loadList(); });
}
$('[data-def]').addEventListener('change', (e) => { st.def = e.target.checked; st.page = 1; loadList(); });
$('[data-prev]').addEventListener('click', () => { if (st.page > 1) { st.page--; loadList(); } });
$('[data-next]').addEventListener('click', () => { if (st.page < st.pages) { st.page++; loadList(); } });

// ---------- start ----------
(async () => {
  try {
    const h = await api('GET', '/api/health');
    $('[data-status]').className = 'status ok';
    $('[data-status]').textContent = `● API ${h.apiVersion} online · MongoDB connected`;
  } catch { return; }
  await Promise.all([loadStats(), loadList()]);
})();

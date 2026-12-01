// Exp 7 — overview page: health badge + live GET /api/jobs tester
const $ = (s) => document.querySelector(s);

async function health() {
  const el = $('[data-status]');
  try {
    const h = await (await fetch('/api/health')).json();
    el.className = 'status ok';
    el.textContent = `● API online · DB ${h.db}`;
  } catch {
    el.className = 'status bad';
    el.textContent = '● API offline — run "npm start"';
  }
}

async function send(e) {
  e?.preventDefault();
  const f = $('[data-tester]');
  const params = new URLSearchParams();
  for (const k of ['type', 'cgpa', 'sort', 'search']) if (f[k].value.trim()) params.set(k, f[k].value.trim());
  const url = '/api/jobs' + (params.toString() ? '?' + params : '');
  $('[data-req-url]').textContent = url;
  const t0 = performance.now();
  const res = await fetch(url);
  const body = await res.json();
  const ms = Math.round(performance.now() - t0);
  const code = $('[data-req-status]');
  code.className = 'code ' + (res.ok ? 'ok' : 'bad');
  code.textContent = `${res.status} · ${ms} ms`;
  $('[data-json]').textContent = JSON.stringify(body, null, 2);

  const ul = $('[data-jobs]');
  ul.replaceChildren();
  if (!res.ok) {
    const li = document.createElement('li'); li.className = 'empty';
    li.textContent = body.error + (body.details ? ' — ' + Object.values(body.details).join('; ') : '');
    ul.appendChild(li); return;
  }
  if (!body.data.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'No jobs match.'; ul.appendChild(li); }
  for (const j of body.data) {
    const li = document.createElement('li'); li.className = 'job';
    const a = document.createElement('strong'); a.textContent = `${j.company} — ${j.role}`;
    const ctc = document.createElement('span'); ctc.className = 'ctc'; ctc.textContent = `${j.ctcLpa} LPA`;
    const sub = document.createElement('span'); sub.className = 'sub';
    sub.textContent = `${j.type} · ${j.location} · min CGPA ${j.minCgpa} · apply by ${new Date(j.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
    const st = document.createElement('span'); st.className = 'sub'; st.style.textAlign = 'right'; st.textContent = j.status;
    li.append(a, ctc, sub, st); ul.appendChild(li);
  }
}

$('[data-tester]').addEventListener('submit', send);
health();
send();

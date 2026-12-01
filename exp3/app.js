/* ==========================================================
   Exp 3 — StudyDesk: plain JavaScript DOM manipulation
   DOM APIs used: querySelector, addEventListener, createElement,
   appendChild, remove, classList, dataset, textContent,
   style.width, setAttribute, setInterval, localStorage
   ========================================================== */

// ---------- 1. Select elements with data-* hooks ----------
const $ = (sel) => document.querySelector(sel);
const form = $('[data-add-form]');
const input = $('[data-task-input]');
const subjectSelect = $('[data-subject]');
const formError = $('[data-form-error]');
const list = $('[data-list]');
const emptyMsg = $('[data-empty]');
const countChip = $('[data-count]');
const searchBox = $('[data-search]');
const filterGroup = $('[data-filters]');

// ---------- 2. State (saved in localStorage so a refresh keeps tasks) ----------
const STORE_KEY = 'studydesk-tasks';
let tasks = loadTasks();
let currentFilter = 'all';
let searchTerm = '';
let justAddedId = null;   // only this row gets the "enter" animation

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch { /* ignore broken storage */ }
  // starter tasks for the first visit
  return [
    { id: 1, text: 'Solve 3 binary tree problems', subject: 'DSA', done: true },
    { id: 2, text: 'Revise normalization (1NF–BCNF)', subject: 'DBMS', done: false },
    { id: 3, text: 'Read about CPU scheduling', subject: 'OS', done: false },
    { id: 4, text: 'Finish Exp 3 lab record', subject: 'Web', done: false },
  ];
}
function saveTasks() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(tasks)); } catch { /* storage may be blocked */ }
}

// ---------- 3. Build one <li> with createElement ----------
function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = 'task' + (task.done ? ' done' : '') + (task.id === justAddedId ? ' enter' : '');
  li.dataset.id = task.id;

  const check = document.createElement('input');
  check.type = 'checkbox';
  check.checked = task.done;
  check.setAttribute('aria-label', `Mark "${task.text}" as done`);
  check.dataset.action = 'toggle';

  const text = document.createElement('span');
  text.className = 'task-text';
  text.textContent = task.text;          // textContent, never innerHTML → safe from HTML injection

  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.dataset.subject = task.subject;
  tag.textContent = task.subject;

  const del = document.createElement('button');
  del.className = 'del';
  del.type = 'button';
  del.textContent = '✕';
  del.setAttribute('aria-label', `Delete "${task.text}"`);
  del.dataset.action = 'delete';

  li.append(check, text, tag, del);
  return li;
}

// ---------- 4. Render list based on filter + search ----------
function render() {
  list.replaceChildren();               // clear old items
  const visible = tasks.filter((t) => {
    const matchFilter = currentFilter === 'all' || (currentFilter === 'done' ? t.done : !t.done);
    const matchSearch = t.text.toLowerCase().includes(searchTerm) || t.subject.toLowerCase().includes(searchTerm);
    return matchFilter && matchSearch;
  });
  visible.forEach((t) => list.appendChild(createTaskElement(t)));
  justAddedId = null;

  emptyMsg.hidden = visible.length > 0;
  countChip.textContent = `${tasks.length} task${tasks.length === 1 ? '' : 's'}`;
  updateProgress();
  saveTasks();
}

// ---------- 5. Progress bar + per-subject stats ----------
function updateProgress() {
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  $('[data-percent]').textContent = pct + '%';
  $('[data-bar]').style.width = pct + '%';
  $('[data-bar-wrap]').setAttribute('aria-valuenow', pct);
  $('[data-progress-text]').textContent = `${done} of ${tasks.length} done`;

  const statsList = $('[data-subject-stats]');
  statsList.replaceChildren();
  const subjects = [...new Set(tasks.map((t) => t.subject))];
  subjects.forEach((s) => {
    const all = tasks.filter((t) => t.subject === s);
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = s;
    const val = document.createElement('strong');
    val.textContent = `${all.filter((t) => t.done).length}/${all.length}`;
    li.append(name, val);
    statsList.appendChild(li);
  });
}

// ---------- 6. Add task (form submit + validation) ----------
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (text.length < 3) {
    formError.textContent = 'Task must be at least 3 characters.';
    input.classList.add('invalid');
    input.focus();
    return;
  }
  if (tasks.some((t) => t.text.toLowerCase() === text.toLowerCase())) {
    formError.textContent = 'This task is already in your list.';
    input.classList.add('invalid');
    return;
  }
  justAddedId = Date.now();
  tasks.unshift({ id: justAddedId, text, subject: subjectSelect.value, done: false });
  input.value = '';
  formError.textContent = '';
  input.classList.remove('invalid');
  render();
  toast(`Added "${text}"`);
});
input.addEventListener('input', () => { formError.textContent = ''; input.classList.remove('invalid'); });

// ---------- 7. Event delegation: one listener handles every task row ----------
list.addEventListener('click', (e) => {
  const action = e.target.dataset.action;
  if (!action) return;
  const li = e.target.closest('.task');
  const id = Number(li.dataset.id);
  const task = tasks.find((t) => t.id === id);

  if (action === 'toggle') {
    task.done = e.target.checked;
    li.classList.toggle('done', task.done);
    render();
    if (task.done) toast('Nice! Task completed ✅');
  }
  if (action === 'delete') {
    li.classList.add('removing');                       // play exit animation, then remove
    li.addEventListener('animationend', () => {
      tasks = tasks.filter((t) => t.id !== id);
      render();
    }, { once: true });
    setTimeout(() => { if (tasks.some((t) => t.id === id)) { tasks = tasks.filter((t) => t.id !== id); render(); } }, 400);
    toast('Task deleted');
  }
});

// Double-click to edit: swap the <span> for an <input>
list.addEventListener('dblclick', (e) => {
  const span = e.target.closest('.task-text');
  if (!span) return;
  const li = span.closest('.task');
  const task = tasks.find((t) => t.id === Number(li.dataset.id));
  const editor = document.createElement('input');
  editor.className = 'task-edit';
  editor.value = task.text;
  span.replaceWith(editor);
  editor.focus();
  editor.select();
  const finish = (save) => {
    const val = editor.value.trim();
    if (save && val.length >= 3) task.text = val;
    render();
  };
  editor.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') finish(true);
    if (ev.key === 'Escape') finish(false);
  });
  editor.addEventListener('blur', () => finish(true), { once: true });
});

// ---------- 8. Filter buttons + live search ----------
filterGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  currentFilter = btn.dataset.filter;
  filterGroup.querySelectorAll('.filter').forEach((b) => {
    const on = b === btn;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on);
  });
  render();
});
searchBox.addEventListener('input', () => { searchTerm = searchBox.value.trim().toLowerCase(); render(); });
document.addEventListener('keydown', (e) => {   // press "/" to jump to search
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); searchBox.focus(); }
});

$('[data-clear-done]').addEventListener('click', () => {
  const removed = tasks.filter((t) => t.done).length;
  tasks = tasks.filter((t) => !t.done);
  render();
  toast(removed ? `Cleared ${removed} completed task${removed > 1 ? 's' : ''}` : 'Nothing to clear');
});

// ---------- 9. Live clock + greeting (setInterval) ----------
function tickClock() {
  const now = new Date();
  $('[data-clock]').textContent = now.toLocaleTimeString('en-IN');
  $('[data-date]').textContent = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const h = now.getHours();
  $('[data-greeting]').textContent = h < 12 ? 'Good morning, Kritarth ☀️' : h < 17 ? 'Good afternoon, Kritarth 🌤️' : 'Good evening, Kritarth 🌙';
}
tickClock();
setInterval(tickClock, 1000);

// ---------- 10. Focus timer (setInterval / clearInterval) ----------
const timerEl = $('[data-timer]');
const startBtn = $('[data-start]');
const timerCard = $('.timer-card');
let totalSeconds = 25 * 60;
let remaining = totalSeconds;
let timerId = null;
let sessions = 0;

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function showTime() { timerEl.textContent = fmt(remaining); document.title = timerId ? `${fmt(remaining)} · StudyDesk` : 'StudyDesk — Interactive Study Planner'; }

function stopTimer() { clearInterval(timerId); timerId = null; startBtn.textContent = 'Start'; timerCard.classList.remove('running'); showTime(); }

startBtn.addEventListener('click', () => {
  if (timerId) { stopTimer(); return; }        // pause
  startBtn.textContent = 'Pause';
  timerCard.classList.add('running');
  timerId = setInterval(() => {
    remaining -= 1;
    showTime();
    if (remaining <= 0) {
      stopTimer();
      sessions += 1;
      $('[data-sessions]').textContent = `Sessions completed: ${sessions}`;
      remaining = totalSeconds;
      showTime();
      toast('Time up! Take a short break 🎉');
    }
  }, 1000);
});
$('[data-reset]').addEventListener('click', () => { stopTimer(); remaining = totalSeconds; showTime(); });

$('[data-modes]').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-minutes]');
  if (!btn) return;
  document.querySelectorAll('.mode').forEach((b) => b.classList.toggle('is-active', b === btn));
  stopTimer();
  totalSeconds = Number(btn.dataset.minutes) * 60;
  remaining = totalSeconds;
  showTime();
});

// ---------- 11. Toast messages (create → append → remove) ----------
function toast(message) {
  const area = $('[data-toasts]');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  area.appendChild(el);
  setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 250); }, 2200);
}

// ---------- First paint ----------
render();
showTime();

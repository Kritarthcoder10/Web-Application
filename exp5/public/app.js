// Exp 5 — LibraryDesk front end
// Talks to the Express API with fetch(): GET (read), POST (create), PUT (update), PATCH (copies), DELETE.

const $ = (s) => document.querySelector(s);
const form = $('[data-form]');
const list = $('[data-list]');
const state = { page: 1, search: '', category: '', sort: 'newest', editingId: null, pages: 1 };

// ---------- fetch wrapper that also writes to the on-page request log ----------
async function api(method, url, body) {
  const started = performance.now();
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    logRequest(method, url, 'offline', performance.now() - started);
    setStatus(false);
    throw new Error('API is not reachable — is the server running?');
  }
  logRequest(method, url, res.status, performance.now() - started);
  setStatus(true);
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data?.details;
    throw err;
  }
  return data;
}

function logRequest(method, url, status, ms) {
  const li = document.createElement('li');
  const cls = typeof status === 'number' ? `s${String(status)[0]}` : 's5';
  li.innerHTML = '<span class="m"></span><span class="u"></span><span></span><span class="t"></span>';
  li.children[0].textContent = method;
  li.children[1].textContent = url;
  li.children[2].textContent = typeof status === 'number' ? `${status} ${statusText(status)}` : status;
  li.children[2].className = cls;
  li.children[3].textContent = `${Math.round(ms)} ms`;
  const log = $('[data-log]');
  log.prepend(li);
  while (log.children.length > 6) log.lastChild.remove();
}
const statusText = (s) => ({ 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 404: 'Not Found', 409: 'Conflict', 500: 'Error' }[s] || '');

function setStatus(ok) {
  const el = $('[data-status]');
  el.className = 'status ' + (ok ? 'ok' : 'bad');
  el.textContent = ok ? '● API online · MongoDB connected' : '● API offline — run "npm start"';
}

function toast(msg, bad = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : '');
  el.textContent = msg;
  $('[data-toasts]').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------- READ ----------
async function loadBooks() {
  const params = new URLSearchParams({ page: state.page, limit: 5, sort: state.sort });
  if (state.search) params.set('search', state.search);
  if (state.category) params.set('category', state.category);
  try {
    const { data, meta } = await api('GET', `/api/books?${params}`);
    state.pages = meta.pages;
    if (state.page > meta.pages) { state.page = meta.pages; return loadBooks(); }
    renderBooks(data);
    $('[data-page-info]').textContent = `Page ${meta.page} of ${meta.pages} · ${meta.total} found`;
    $('[data-prev]').disabled = meta.page <= 1;
    $('[data-next]').disabled = meta.page >= meta.pages;
  } catch (e) {
    list.replaceChildren();
    $('[data-empty]').hidden = false;
    $('[data-empty]').textContent = e.message;
  }
}

async function loadSummary() {
  try {
    const s = await api('GET', '/api/books/summary');
    $('[data-sum-books]').textContent = s.books;
    $('[data-sum-copies]').textContent = s.copies;
    $('[data-sum-cats]').textContent = s.categories;
    return s.allCategories;
  } catch { return []; }
}

function renderBooks(books) {
  list.replaceChildren();
  $('[data-empty]').hidden = books.length > 0;
  $('[data-empty]').textContent = 'No books match. Try another search or add a new book.';
  for (const b of books) {
    const li = document.createElement('li');
    li.className = 'book' + (b._id === state.editingId ? ' editing' : '');
    li.dataset.id = b._id;

    const info = document.createElement('div');
    const h3 = document.createElement('h3'); h3.textContent = b.title;
    const meta = document.createElement('p'); meta.className = 'meta';
    meta.textContent = `${b.author}${b.year ? ' · ' + b.year : ''}${b.isbn ? ' · ISBN ' + b.isbn : ''}`;
    const tags = document.createElement('div'); tags.className = 'tags';
    tags.append(tag(b.category, 'cat'));
    if (b.shelf) tags.append(tag('Shelf ' + b.shelf));
    tags.append(b.copies > 0 ? tag('Available') : tag('Not available', 'none'));
    info.append(h3, meta, tags);

    const actions = document.createElement('div'); actions.className = 'book-actions';
    const copies = document.createElement('div'); copies.className = 'copies';
    copies.innerHTML = '<button type="button" data-act="dec" aria-label="One copy less">−</button><span></span><button type="button" data-act="inc" aria-label="One copy more">+</button>';
    copies.querySelector('span').textContent = `${b.copies} cop${b.copies === 1 ? 'y' : 'ies'}`;
    const btns = document.createElement('div'); btns.className = 'row-btns';
    btns.innerHTML = '<button type="button" class="link" data-act="edit">Edit</button><button type="button" class="link danger" data-act="delete">Delete</button>';
    actions.append(copies, btns);

    li.append(info, actions);
    li._book = b;
    list.appendChild(li);
  }
}
function tag(text, extra = '') {
  const s = document.createElement('span');
  s.className = 'tag ' + extra;
  s.textContent = text;
  return s;
}

// ---------- CREATE / UPDATE ----------
function formData() {
  const v = (n) => form.elements[n].value.trim();
  return {
    title: v('title'), author: v('author'), category: v('category'),
    year: v('year') ? Number(v('year')) : '', copies: v('copies') === '' ? '' : Number(v('copies')),
    shelf: v('shelf').toUpperCase(), isbn: v('isbn'),
  };
}

// quick client-side checks (the server validates again — never trust the client)
function clientCheck(d) {
  const e = {};
  if (d.title.length < 2) e.title = 'Title must be at least 2 characters';
  if (!d.author) e.author = 'Author is required';
  if (!d.category) e.category = 'Pick a category';
  if (d.isbn && !/^(\d{10}|\d{13})$/.test(d.isbn)) e.isbn = 'ISBN must be 10 or 13 digits';
  if (d.shelf && !/^[A-Z]-\d{1,3}$/.test(d.shelf)) e.shelf = 'Use format A-12';
  return e;
}

function showErrors(errors = {}) {
  form.querySelectorAll('[data-err]').forEach((p) => {
    const msg = errors[p.dataset.err] || '';
    p.textContent = msg;
    p.closest('.field').classList.toggle('bad', !!msg);
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = formData();
  const errs = clientCheck(data);
  showErrors(errs);
  $('[data-form-msg]').textContent = '';
  if (Object.keys(errs).length) return;

  const btn = $('[data-submit]');
  btn.disabled = true;
  try {
    if (state.editingId) {
      await api('PUT', `/api/books/${state.editingId}`, data);
      toast(`Updated "${data.title}"`);
    } else {
      await api('POST', '/api/books', data);
      toast(`Added "${data.title}"`);
      state.page = 1;
    }
    resetForm();
    await Promise.all([loadBooks(), loadSummary()]);
  } catch (err) {
    showErrors(err.details);                       // server-side field errors (400 / 409)
    $('[data-form-msg]').textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

function startEdit(book) {
  state.editingId = book._id;
  for (const k of ['title', 'author', 'category', 'year', 'copies', 'shelf', 'isbn']) form.elements[k].value = book[k] ?? '';
  $('[data-form-title]').textContent = 'Edit book';
  $('[data-form-method]').textContent = 'PUT';
  $('[data-form-method]').className = 'method put';
  $('[data-submit]').textContent = 'Save changes';
  $('[data-cancel]').hidden = false;
  showErrors();
  form.elements.title.focus();
  list.querySelectorAll('.book').forEach((li) => li.classList.toggle('editing', li.dataset.id === book._id));
}

function resetForm() {
  state.editingId = null;
  form.reset();
  form.elements.copies.value = 1;
  $('[data-form-title]').textContent = 'Add a book';
  $('[data-form-method]').textContent = 'POST';
  $('[data-form-method]').className = 'method';
  $('[data-submit]').textContent = 'Add book';
  $('[data-cancel]').hidden = true;
  $('[data-form-msg]').textContent = '';
  showErrors();
  list.querySelectorAll('.editing').forEach((li) => li.classList.remove('editing'));
}
$('[data-cancel]').addEventListener('click', resetForm);

// ---------- list actions: edit, delete (two-step), PATCH copies ----------
list.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const li = btn.closest('.book');
  const book = li._book;

  if (btn.dataset.act === 'edit') return startEdit(book);

  if (btn.dataset.act === 'delete') {
    if (!btn.classList.contains('confirm')) {          // first click asks for confirmation
      btn.classList.add('confirm');
      btn.textContent = 'Confirm?';
      setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = 'Delete'; }, 3000);
      return;
    }
    try {
      await api('DELETE', `/api/books/${book._id}`);
      toast(`Deleted "${book.title}"`);
      if (state.editingId === book._id) resetForm();
      await Promise.all([loadBooks(), loadSummary()]);
    } catch (err) { toast(err.message, true); }
    return;
  }

  // inc / dec copies with PATCH (partial update)
  const next = book.copies + (btn.dataset.act === 'inc' ? 1 : -1);
  if (next < 0) return toast('Copies cannot go below 0', true);
  try {
    await api('PATCH', `/api/books/${book._id}`, { copies: next });
    await Promise.all([loadBooks(), loadSummary()]);
  } catch (err) { toast(err.message, true); }
});

// ---------- search (debounced), filter, sort, pagination ----------
let timer;
$('[data-search]').addEventListener('input', (e) => {
  clearTimeout(timer);
  timer = setTimeout(() => { state.search = e.target.value.trim(); state.page = 1; loadBooks(); }, 300);
});
$('[data-filter-category]').addEventListener('change', (e) => { state.category = e.target.value; state.page = 1; loadBooks(); });
$('[data-sort]').addEventListener('change', (e) => { state.sort = e.target.value; loadBooks(); });
$('[data-prev]').addEventListener('click', () => { if (state.page > 1) { state.page--; loadBooks(); } });
$('[data-next]').addEventListener('click', () => { if (state.page < state.pages) { state.page++; loadBooks(); } });

// ---------- start ----------
(async () => {
  try { await api('GET', '/api/health'); } catch { /* status shows offline */ }
  const cats = await loadSummary();
  for (const c of cats) {
    for (const sel of [$('[data-category-select]'), $('[data-filter-category]')]) {
      const o = document.createElement('option'); o.value = c; o.textContent = c; sel.appendChild(o);
    }
  }
  loadBooks();
})();

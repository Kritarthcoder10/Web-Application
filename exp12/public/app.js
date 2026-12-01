// Exp 12 — PixelMuse front end
const $ = (s) => document.querySelector(s);
const st = { style: 'none', aspect: 'square', last: null, capImage: null, capStats: null, capMode: 'caption', cfg: null };
const IDEAS = ['A lighthouse on a cliff at sunset', 'Hawa Mahal in Jaipur at night with fairy lights', 'A cosy study desk with a laptop and chai', 'A robot reading a book in a library', 'Monsoon rain on a busy Indian street'];
const STYLE_ICONS = { none: '⬜', photo: '📷', illustration: '✏️', watercolor: '🎨', anime: '🌸', '3d': '🧊', pixel: '👾', poster: '🪔' };

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function tags(el, items) {
  el.replaceChildren();
  for (const [cls, text] of items) { const s = document.createElement('span'); s.className = 'tag ' + cls; s.textContent = text; el.appendChild(s); }
}
async function api(method, url, body) {
  const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data?.error || `Request failed (${res.status})`), { details: data?.details, retryAfter: data?.retryAfter });
  return data;
}

// ---------- view tabs ----------
function showView(name) {
  document.querySelectorAll('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== name; });
  document.querySelectorAll('[data-view-btn]').forEach((b) => { const on = b.dataset.viewBtn === name; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
}
document.querySelectorAll('[data-view-btn]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.viewBtn)));

// ======================= GENERATE =======================
const promptEl = $('[data-prompt]');
promptEl.addEventListener('input', () => { $('[data-count]').textContent = `${promptEl.value.length} / 600`; promptEl.classList.remove('bad'); $('[data-err="prompt"]').textContent = ''; });
for (const idea of IDEAS) {
  const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = idea;
  c.addEventListener('click', () => { promptEl.value = idea; promptEl.dispatchEvent(new Event('input')); });
  $('[data-ideas]').appendChild(c);
}
$('[data-dice]').addEventListener('click', () => { $('[data-seed]').value = Math.floor(Math.random() * 999999) + 1; });

function buildPickers(cfg) {
  const sBox = $('[data-styles]');
  for (const [k, label] of Object.entries(cfg.styles)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'style' + (k === st.style ? ' is-active' : ''); b.dataset.style = k;
    b.innerHTML = `<span aria-hidden="true">${STYLE_ICONS[k] || '🎨'}</span>`; b.append(label);
    b.addEventListener('click', () => { st.style = k; sBox.querySelectorAll('.style').forEach((x) => x.classList.toggle('is-active', x === b)); });
    sBox.appendChild(b);
  }
  const aBox = $('[data-aspects]');
  for (const [k, label] of Object.entries(cfg.aspects)) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.aspect = k;
    if (k === st.aspect) b.className = 'is-active';
    b.addEventListener('click', () => { st.aspect = k; aBox.querySelectorAll('button').forEach((x) => x.classList.toggle('is-active', x === b)); });
    aBox.appendChild(b);
  }
}

// enhance prompt
$('[data-enhance]').addEventListener('click', async () => {
  const p = promptEl.value.trim();
  if (p.length < 3) { $('[data-err="prompt"]').textContent = 'Type a short idea first, then enhance it.'; return; }
  const b = $('[data-enhance]'); b.disabled = true; b.textContent = 'Enhancing…';
  try {
    const r = await api('POST', '/api/image/enhance', { prompt: p });
    promptEl.value = r.prompt.slice(0, 600);
    promptEl.dispatchEvent(new Event('input'));
  } catch (e) { $('[data-err="prompt"]').textContent = e.message; }
  finally { b.disabled = false; b.textContent = '✨ Enhance prompt'; }
});

let timerId;
async function generateImage(extra = {}) {
  const p = promptEl.value.trim();
  if (p.length < 3) { promptEl.classList.add('bad'); $('[data-err="prompt"]').textContent = 'Describe the image in at least 3 characters.'; promptEl.focus(); return; }
  const seedVal = extra.seed ?? $('[data-seed]').value;
  $('[data-err="seed"]').textContent = '';
  $('[data-gen-error]').textContent = '';
  const btn = $('[data-gen-btn]');
  btn.disabled = true; btn.textContent = 'Generating…';
  $('[data-empty]').hidden = true;
  $('[data-skeleton]').hidden = false;
  const t0 = Date.now();
  timerId = setInterval(() => { $('[data-timer]').textContent = `${Math.round((Date.now() - t0) / 1000)} s`; }, 500);
  try {
    const item = await api('POST', '/api/image/generate', { prompt: p, style: st.style, aspect: st.aspect, seed: seedVal === '' ? undefined : Number(seedVal), provider: $('[data-provider]').value });
    await showImage(item);
    loadGallery();
  } catch (e) {
    $('[data-skeleton]').hidden = true;
    if (!st.last) $('[data-empty]').hidden = false;
    if (e.details?.seed) $('[data-err="seed"]').textContent = e.details.seed;
    $('[data-gen-error]').textContent = '⚠ ' + (e.details ? Object.values(e.details).join(' ') : e.message);
    if (e.retryAfter) { clearInterval(timerId); return cooldown(e.retryAfter); }
  } finally {
    clearInterval(timerId);
  }
  btn.disabled = false; btn.textContent = 'Generate image 🎨';
}

// free-tier wait: count down on the button, then enable it again
let coolId;
function cooldown(seconds) {
  const btn = $('[data-gen-btn]');
  let left = seconds;
  btn.disabled = true;
  clearInterval(coolId);
  const tick = () => {
    btn.textContent = `Free limit — wait ${left} s`;
    if (left-- <= 0) { clearInterval(coolId); btn.disabled = false; btn.textContent = 'Generate image 🎨'; $('[data-gen-error]').textContent = ''; }
  };
  tick();
  coolId = setInterval(tick, 1000);
}
$('[data-gen-form]').addEventListener('submit', (e) => { e.preventDefault(); generateImage(); });
$('[data-variation]').addEventListener('click', () => { $('[data-seed]').value = ''; generateImage({ seed: '' }); });

function showImage(item) {
  return new Promise((resolve) => {
    const img = $('[data-img]');
    img.onload = () => { $('[data-skeleton]').hidden = true; img.hidden = false; resolve(); };
    img.onerror = () => { $('[data-skeleton]').hidden = true; $('[data-gen-error]').textContent = '⚠ The image file could not be loaded.'; resolve(); };
    img.alt = item.prompt;
    img.src = item.url;
    st.last = item;
    const prov = { pollinations: 'Pollinations', openai: 'OpenAI', demo: 'Demo (offline)' }[item.provider] || item.provider;
    tags($('[data-meta]'), [[item.provider === 'demo' ? 'demo' : 'live', prov], ['', `seed ${item.seed}`], ['', `${item.width}×${item.height}`], ['', st.cfg?.styles[item.style] || item.style], ['', `${(item.ms / 1000).toFixed(1)} s`]]);
    $('[data-final]').hidden = false;
    $('[data-final]').textContent = 'Prompt sent: ' + item.finalPrompt;
    $('[data-img-actions]').hidden = false;
    $('[data-download]').href = item.url + '?download=1';
    $('[data-seed]').value = item.seed;
  });
}

$('[data-copy-prompt]').addEventListener('click', async () => {
  const b = $('[data-copy-prompt]');
  try { await navigator.clipboard.writeText(st.last.finalPrompt); b.textContent = 'Copied ✓'; } catch { b.textContent = 'Copy failed'; }
  setTimeout(() => { b.textContent = 'Copy prompt'; }, 1500);
});

// send the generated image to the Caption tab
$('[data-to-caption]').addEventListener('click', async () => {
  if (!st.last) return;
  if (st.last.url.endsWith('.svg')) { $('[data-gen-error]').textContent = 'Demo SVG images cannot be captioned — generate a real image first.'; return; }
  const blob = await (await fetch(st.last.url)).blob();
  showView('caption');
  loadCaptionFile(new File([blob], st.last.file, { type: blob.type }));
});

// ---------- gallery ----------
async function loadGallery() {
  const ul = $('[data-gallery]');
  let data = [];
  try { ({ data } = await api('GET', '/api/image/gallery')); } catch { /* ignore */ }
  ul.replaceChildren();
  $('[data-gallery-count]').textContent = data.length ? `${data.length} saved` : '';
  if (!data.length) { const li = document.createElement('li'); li.className = 'empty-msg'; li.textContent = 'Generated images are saved here.'; ul.appendChild(li); return; }
  for (const it of data) {
    const li = document.createElement('li');
    const b = document.createElement('button'); b.className = 'thumb'; b.title = it.prompt;
    const img = document.createElement('img'); img.src = it.url; img.alt = it.prompt; img.loading = 'lazy';
    b.appendChild(img);
    b.addEventListener('click', () => { promptEl.value = it.prompt; promptEl.dispatchEvent(new Event('input')); showImage(it); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    const cap = document.createElement('span'); cap.className = 'g-prompt'; cap.textContent = it.prompt;
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '✕'; del.setAttribute('aria-label', 'Delete image');
    del.addEventListener('click', async () => { await api('DELETE', `/api/image/${it.id}`).catch(() => {}); loadGallery(); });
    li.append(b, cap, del);
    ul.appendChild(li);
  }
}

// ======================= CAPTION =======================
const drop = $('[data-drop]');
const fileInput = $('[data-file]');
drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
fileInput.addEventListener('change', () => { if (fileInput.files[0]) loadCaptionFile(fileInput.files[0]); });
['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) loadCaptionFile(f); });
document.addEventListener('paste', (e) => {
  if ($('[data-view="caption"]').hidden) return;
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) loadCaptionFile(f);
});

const COLOUR_NAMES = [[0, 'red'], [20, 'orange'], [45, 'yellow'], [70, 'green'], [160, 'teal'], [190, 'blue'], [250, 'purple'], [290, 'pink'], [340, 'red']];
function colourName(h, s, l) {
  if (l < 0.15) return 'black'; if (l > 0.88) return 'white'; if (s < 0.15) return 'grey';
  let name = 'red'; for (const [deg, n] of COLOUR_NAMES) if (h >= deg) name = n; return name;
}

// downscale big photos (max 1600 px) and measure simple stats for demo mode
async function loadCaptionFile(file) {
  const err = $('[data-cap-error]');
  err.textContent = '';
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { err.textContent = 'Please choose a PNG, JPG, WEBP or GIF image.'; return; }
  if (file.size > 15 * 1024 * 1024) { err.textContent = 'That file is very large (over 15 MB). Please choose a smaller image.'; return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    // stats from a 64×64 sample
    const s = document.createElement('canvas'); s.width = 64; s.height = 64;
    const sctx = s.getContext('2d'); sctx.drawImage(img, 0, 0, 64, 64);
    const px = sctx.getImageData(0, 0, 64, 64).data;
    let r = 0, g = 0, b = 0, sat = 0;
    const hueBins = {};
    for (let i = 0; i < px.length; i += 4) {
      const R = px[i] / 255, G = px[i + 1] / 255, B = px[i + 2] / 255;
      r += px[i]; g += px[i + 1]; b += px[i + 2];
      const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn;
      const sv = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); sat += sv;
      let h = 0; if (d) { h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360; }
      const n = colourName(h, sv, l); hueBins[n] = (hueBins[n] || 0) + 1;
    }
    const count = px.length / 4;
    st.capStats = {
      width: img.width, height: img.height,
      brightness: Math.round((0.299 * r + 0.587 * g + 0.114 * b) / count),
      saturation: Math.round((sat / count) * 100) / 100,
      colour: Object.entries(hueBins).sort((a, b2) => b2[1] - a[1])[0][0],
    };
    st.capImage = c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88);
    URL.revokeObjectURL(url);
    $('[data-cap-img]').src = st.capImage;
    $('[data-cap-figure]').hidden = false;
    $('[data-cap-info]').textContent = `${file.name} · ${img.width}×${img.height}${scale < 1 ? ` (sent at ${c.width}×${c.height})` : ''}`;
    $('[data-cap-btn]').disabled = false;
    $('[data-cap-out]').hidden = true;
  };
  img.onerror = () => { err.textContent = 'This file could not be read as an image.'; URL.revokeObjectURL(url); };
  img.src = url;
}

$('[data-modes]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-mode]'); if (!b) return;
  st.capMode = b.dataset.mode;
  $('[data-modes]').querySelectorAll('button').forEach((x) => x.classList.toggle('is-active', x === b));
});

$('[data-cap-btn]').addEventListener('click', async () => {
  if (!st.capImage) return;
  const btn = $('[data-cap-btn]');
  btn.disabled = true; btn.textContent = 'Looking at your image…';
  $('[data-cap-error]').textContent = '';
  try {
    const r = await api('POST', '/api/image/caption', { image: st.capImage, mode: st.capMode, stats: st.capStats });
    $('[data-cap-out]').hidden = false;
    tags($('[data-cap-meta]'), [[r.demo ? 'demo' : 'live', r.demo ? 'Demo mode' : r.provider === 'gemini' ? 'Gemini vision' : 'OpenAI vision'], ['', r.model], ['', { caption: 'Caption', describe: 'Description', alt: 'Alt-text', hashtags: 'Hashtags' }[r.mode]], ['', `${(r.ms / 1000).toFixed(1)} s`]]);
    // plain text; the demo note (if any) is shown in italics and left out of "Copy"
    const [main, note] = r.text.split(/\n*_Demo mode:/);
    $('[data-cap-text]').innerHTML = esc(main.trim()) + (note ? `<br><br><em>Demo mode:${esc(note.replace(/_\s*$/, ''))}</em>` : '');
    $('[data-cap-text]').dataset.raw = main.trim();
  } catch (e) {
    $('[data-cap-error]').textContent = '⚠ ' + (e.details ? Object.values(e.details).join(' ') : e.message);
  } finally { btn.disabled = false; btn.textContent = 'Write caption 💬'; }
});

$('[data-cap-copy]').addEventListener('click', async () => {
  const b = $('[data-cap-copy]');
  try { await navigator.clipboard.writeText($('[data-cap-text]').dataset.raw || ''); b.textContent = 'Copied ✓'; } catch { b.textContent = 'Copy failed'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1500);
});

// ======================= START =======================
(async () => {
  try {
    const cfg = await api('GET', '/api/image/config');
    st.cfg = cfg;
    buildPickers(cfg);
    const opt = [...$('[data-provider]').options].find((o) => o.value === 'openai');
    if (!cfg.generation.openai) { opt.disabled = true; opt.textContent = 'OpenAI Images (no key)'; }
    $('[data-cap-note]').textContent = cfg.caption.active === 'demo'
      ? 'Demo mode: no vision key — add GEMINI_API_KEY in .env for real AI captions.'
      : `Captions by ${cfg.caption.active === 'gemini' ? 'Gemini' : 'OpenAI'} vision.`;
  } catch { $('[data-gen-note]').textContent = 'Server offline — run "npm start".'; }
  loadGallery();
})();

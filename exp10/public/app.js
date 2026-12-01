// Exp 10 — JU Assist chat widget (unofficial JECRC University helpdesk, student project)
const $ = (s) => document.querySelector(s);
const chat = $('[data-chat]');
const list = $('[data-messages]');
const input = $('[data-input]');
const KEY = 'ju-assist-chat';
let state = { sessionId: null, messages: [] };   // kept in sessionStorage so a page reload keeps the chat
let config = { suggestions: [], demo: true };
let busy = false;

try { state = JSON.parse(sessionStorage.getItem(KEY)) || state; } catch { /* ignore */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } };

// ---------- safe mini-Markdown (escape first) ----------
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function md(text) {
  const inline = (s) => s
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,!?])/g, '$1<em>$2</em>')
    // make https links clickable (text is already HTML-escaped, so only real URLs match)
    .replace(/(https:\/\/[a-z0-9.\-]+\.[a-z]{2,}(?:\/[a-z0-9\-._~/%]*)?)/gi, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  let html = ''; let inList = false;
  for (const raw of esc(text).split('\n')) {
    const line = raw.trim();
    if (/^[-*•]\s+/.test(line)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(line.replace(/^[-*•]\s+/, ''))}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (line) html += `<p>${inline(line)}</p>`;
  }
  if (inList) html += '</ul>';
  return html;
}

function timeNow() { return new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); }

function addMessage(role, text, { time = timeNow(), error = false, store = true } = {}) {
  const li = document.createElement('li');
  li.className = `msg ${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble' + (error ? ' error' : '');
  if (role === 'bot') bubble.innerHTML = md(text); else bubble.textContent = text;
  const t = document.createElement('span'); t.className = 'time'; t.textContent = time;
  li.append(bubble, t);
  list.appendChild(li);
  list.scrollTop = list.scrollHeight;
  if (store && !error) { state.messages.push({ role, text, time }); save(); }
}

function showTyping(on) {
  const old = list.querySelector('.typing');
  if (old) old.remove();
  if (on) {
    const li = document.createElement('li');
    li.className = 'msg bot typing';
    li.innerHTML = '<div class="bubble" aria-label="JU Assist is typing"><span></span><span></span><span></span></div>';
    list.appendChild(li);
    list.scrollTop = list.scrollHeight;
  }
}

function renderSuggestions() {
  const box = $('[data-suggest]');
  box.replaceChildren();
  for (const s of config.suggestions) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = s;
    b.addEventListener('click', () => send(s));
    box.appendChild(b);
  }
}

function greet() {
  addMessage('bot', "Hi! 👋 I'm **JU Assist** — an unofficial helpdesk for JECRC University, made as a student project. Ask me about admissions, programmes, hostel, transport, placements or campus life.");
}

// ---------- send ----------
async function send(text) {
  const message = text.trim();
  if (!message || busy) return;
  busy = true;
  $('[data-send]').disabled = true;
  addMessage('user', message);
  input.value = '';
  autoGrow();
  showTyping(true);
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sessionId: state.sessionId }),
    });
    const data = await res.json();
    if (data.sessionId) { state.sessionId = data.sessionId; save(); }
    showTyping(false);
    if (!res.ok) throw new Error(data.details?.message || data.error);
    addMessage('bot', data.reply);
  } catch (err) {
    showTyping(false);
    addMessage('bot', err.message || 'Sorry, I could not reach the server. Please try again.', { error: true });
  } finally {
    busy = false;
    $('[data-send]').disabled = false;
    input.focus();
  }
}

$('[data-composer]').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); } });
function autoGrow() {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 110) + 'px';
  input.style.overflowY = input.scrollHeight > 110 ? 'auto' : 'hidden'; // scrollbar only when really needed
}
input.addEventListener('input', autoGrow);

// ---------- open / close / reset ----------
function openChat() {
  chat.hidden = false;
  $('[data-launcher]').setAttribute('aria-expanded', 'true');
  $('[data-launcher] .launcher-icon').textContent = '✕';
  $('[data-dot]').hidden = true;
  if (!list.children.length) {
    if (state.messages.length) state.messages.forEach((m) => addMessage(m.role, m.text, { time: m.time, store: false }));
    else greet();
  }
  input.focus();
}
function closeChat() {
  chat.hidden = true;
  $('[data-launcher]').setAttribute('aria-expanded', 'false');
  $('[data-launcher] .launcher-icon').textContent = '💬';
  $('[data-launcher]').focus();
}
$('[data-launcher]').addEventListener('click', () => (chat.hidden ? openChat() : closeChat()));
$('[data-close]').addEventListener('click', closeChat);
document.querySelectorAll('[data-open-chat]').forEach((b) => b.addEventListener('click', openChat));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chat.hidden) closeChat(); });

$('[data-reset]').addEventListener('click', async () => {
  if (state.sessionId) fetch(`/api/chat/${state.sessionId}`, { method: 'DELETE' }).catch(() => {});
  state = { sessionId: null, messages: [] };
  save();
  list.replaceChildren();
  greet();
});

// ---------- start ----------
(async () => {
  try {
    config = await (await fetch('/api/chat/config')).json();
    const st = $('[data-chat-status]');
    st.innerHTML = config.demo
      ? '<span class="online demo"></span>Online · demo mode (FAQ answers)'
      : `<span class="online"></span>Online · powered by ${config.active === 'gemini' ? 'Gemini' : 'OpenAI'}`;
  } catch { /* the chat still opens and shows an error on send */ }
  renderSuggestions();
})();

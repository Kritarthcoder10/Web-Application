/* ==========================================================
   Exp 4 — shared script for every page
   1) Mobile menu toggle
   2) Highlight the current page in the nav
   3) Footer newsletter form (reuses Validators.email)
   ========================================================== */

// 1) Mobile menu
const menuBtn = document.querySelector('[data-menu-btn]');
const navLinks = document.querySelector('[data-nav-links]');
menuBtn.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? '✕' : '☰';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) menuBtn.click();
});

// 2) Active page: <body data-page="events"> ↔ <a data-nav="events">
const page = document.body.dataset.page;
document.querySelectorAll('[data-nav]').forEach((a) => {
  if (a.dataset.nav === page) a.setAttribute('aria-current', 'page');
});

// 3) Newsletter
const newsForm = document.querySelector('[data-news-form]');
if (newsForm) {
  const input = newsForm.querySelector('input');
  const msg = document.querySelector('[data-news-msg]');
  newsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const error = Validators.email(input.value);
    msg.className = 'news-msg ' + (error ? 'bad' : 'ok');
    msg.textContent = error || `Subscribed! Updates will reach ${input.value.trim()}.`;
    if (error) input.focus(); else newsForm.reset();
  });
}

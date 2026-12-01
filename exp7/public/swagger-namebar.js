// Adds the student name bar on top of the Swagger UI page
(function () {
  const bar = document.createElement('div');
  bar.className = 'lab-bar';
  bar.innerHTML =
    '<div class="lab-row">' +
    '<span><strong>Kritarth Sharma</strong><span class="sep">|</span>B.Tech CSE, JECRC University</span>' +
    '<span>Experiment 7 · REST API Docs (OpenAPI 3) · <a href="/">← Back to overview</a></span>' +
    '</div>';
  document.body.prepend(bar);

  // Keep the docs in the same light theme as the rest of the lab:
  // Swagger UI adds "dark-mode" to <html> when the OS is in dark mode, so remove it (and keep it removed).
  const html = document.documentElement;
  const forceLight = () => { if (html.classList.contains('dark-mode')) html.classList.remove('dark-mode'); };
  forceLight();
  new MutationObserver(forceLight).observe(html, { attributes: true, attributeFilter: ['class'] });
})();

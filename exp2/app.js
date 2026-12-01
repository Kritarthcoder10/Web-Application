// Exp 2 — small script on top of Bootstrap's own JS
// 1) Pre-select the plan when a pricing button opens the modal
// 2) Bootstrap-style form validation (.was-validated) + success toast
// 3) Collapse the mobile navbar after a link is tapped

const modalEl = document.getElementById('signupModal');
const form = document.getElementById('signupForm');
const planError = form.querySelector('.cn-plan-error');

modalEl.addEventListener('show.bs.modal', (event) => {
  const plan = event.relatedTarget?.dataset.plan;
  form.reset();
  form.classList.remove('was-validated');
  planError.classList.remove('d-block');
  if (plan) form.querySelector(`input[name="plan"][value="${plan}"]`).checked = true;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const planChosen = !!form.querySelector('input[name="plan"]:checked');
  planError.classList.toggle('d-block', !planChosen); // show "Choose a plan." only when none is picked
  form.classList.add('was-validated');

  if (!form.checkValidity() || !planChosen) {
    form.querySelector(':invalid')?.focus();
    return;
  }

  const name = document.getElementById('suName').value.trim().split(' ')[0];
  const plan = form.querySelector('input[name="plan"]:checked').nextElementSibling.textContent;
  document.getElementById('okToastBody').textContent =
    `Welcome, ${name}! Your ${plan} account is ready — first problem unlocks tomorrow at 8 AM.`;

  bootstrap.Modal.getInstance(modalEl).hide();
  bootstrap.Toast.getOrCreateInstance(document.getElementById('okToast')).show();
});

// Highlight the nav link of the section currently under the sticky header
const navLinks = [...document.querySelectorAll('#navLinks .nav-link')];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href')));
function markActive() {
  const line = document.querySelector('.sticky-top').offsetHeight + 40;
  let current = -1;
  sections.forEach((sec, i) => { if (sec.getBoundingClientRect().top <= line) current = i; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = sections.length - 1;
  navLinks.forEach((a, i) => a.classList.toggle('active', i === current));
}
addEventListener('scroll', markActive, { passive: true });
markActive();

const navCollapse = document.getElementById('navLinks');
document.querySelectorAll('#navLinks .nav-link').forEach((link) =>
  link.addEventListener('click', () => {
    if (navCollapse.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
  })
);

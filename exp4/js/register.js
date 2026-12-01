/* ==========================================================
   Exp 4 — Register page logic
   - validate on blur (after the user leaves a field)
   - validate everything on submit, show a summary,
     focus the first invalid field
   - pre-tick the event from ?event=... in the URL
   - show a success panel with the submitted data
   ========================================================== */

const form = document.querySelector('[data-register-form]');
const summary = document.querySelector('[data-summary]');
const successBox = document.querySelector('[data-success]');
const why = form.why;
const counter = document.querySelector('[data-counter]');

// One rule per field → returns "" or an error message (uses shared Validators)
const rules = {
  name:   () => Validators.name(form.name.value),
  roll:   () => Validators.rollNo(form.roll.value),
  email:  () => Validators.email(form.email.value),
  phone:  () => Validators.phone(form.phone.value),
  year:   () => Validators.select(form.year.value, 'year'),
  branch: () => Validators.select(form.branch.value, 'branch'),
  events: () => Validators.atLeastOne(form.querySelectorAll('input[name="events"]:checked').length, 'event'),
  why:    () => Validators.minLength(why.value, 20, 'This answer'),
  agree:  () => Validators.agree(form.agree.checked),
};

// Show / clear the message under one field
function showResult(field, message) {
  const errorEl = document.getElementById(`${field}-error`);
  const wrapper = errorEl.closest('.field');
  errorEl.textContent = message;
  wrapper.classList.toggle('has-error', !!message);
  wrapper.classList.toggle('is-valid', !message && field !== 'agree' && field !== 'events');
  const control = form.elements[field];
  if (control && control.setAttribute) control.setAttribute('aria-invalid', !!message);
}

function validateField(field) {
  const message = rules[field]();
  showResult(field, message);
  return message;
}

// Validate a field when the user leaves it; re-check live once it has an error
Object.keys(rules).forEach((field) => {
  const controls = form.querySelectorAll(`[name="${field}"]`);
  controls.forEach((el) => {
    const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur';
    el.addEventListener(evt, () => validateField(field));
    el.addEventListener('input', () => {
      if (el.closest('.field').classList.contains('has-error')) validateField(field);
    });
  });
});

// Roll number always shown in capitals
form.roll.addEventListener('input', () => { form.roll.value = form.roll.value.toUpperCase(); });
// Phone accepts digits only
form.phone.addEventListener('input', () => { form.phone.value = form.phone.value.replace(/\D/g, ''); });

// Character counter for the textarea
why.addEventListener('input', () => { counter.textContent = `${why.value.length} / 300`; });

// Pre-select an event when arriving from events.html?event=...
const fromEvent = new URLSearchParams(location.search).get('event');
if (fromEvent) {
  const box = form.querySelector(`input[name="events"][value="${CSS.escape(fromEvent)}"]`);
  if (box) box.checked = true;
}

// Submit: validate all fields
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const errors = {};
  Object.keys(rules).forEach((field) => { errors[field] = validateField(field); });

  if (hasErrors(errors)) {
    const count = Object.values(errors).filter(Boolean).length;
    summary.textContent = `Please fix ${count} field${count > 1 ? 's' : ''} highlighted below.`;
    summary.hidden = false;
    const first = Object.keys(errors).find((f) => errors[f]);
    const firstControl = form.querySelector(`[name="${first}"]`);
    firstControl.focus();
    return;
  }

  // Success: build a summary list with createElement + textContent
  summary.hidden = true;
  const chosen = [...form.querySelectorAll('input[name="events"]:checked')].map((c) => c.parentElement.textContent.trim());
  const data = [
    ['Name', form.name.value.trim()],
    ['Roll no.', form.roll.value.trim()],
    ['Email', form.email.value.trim()],
    ['Mobile', form.phone.value.trim()],
    ['Year / Branch', `${form.year.value} · ${form.branch.value}`],
    ['Events', chosen.join(', ')],
  ];
  const list = document.querySelector('[data-success-list]');
  list.replaceChildren();
  data.forEach(([k, v]) => {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    list.append(dt, dd);
  });
  document.querySelector('[data-success-name]').textContent = form.name.value.trim().split(' ')[0];
  form.hidden = true;
  successBox.hidden = false;
  successBox.scrollIntoView({ block: 'center' });
});

// Clear form also clears all messages
form.addEventListener('reset', () => {
  setTimeout(() => {
    Object.keys(rules).forEach((f) => showResult(f, ''));
    form.querySelectorAll('.is-valid').forEach((el) => el.classList.remove('is-valid'));
    summary.hidden = true;
    counter.textContent = '0 / 300';
  });
});

// Register another
document.querySelector('[data-again]').addEventListener('click', () => {
  form.reset();
  successBox.hidden = true;
  form.hidden = false;
  form.name.focus();
});

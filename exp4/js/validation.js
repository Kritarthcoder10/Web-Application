/* ==========================================================
   Exp 4 — shared validation module (pure functions)
   Used by the Register form AND the footer newsletter form.
   Each validator returns "" when valid, or an error message.
   ========================================================== */

const Validators = {
  name(value) {
    const v = value.trim();
    if (!v) return 'Name is required.';
    if (v.length < 3) return 'Name must be at least 3 characters.';
    if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return 'Use letters and spaces only.';
    return '';
  },

  rollNo(value) {
    const v = value.trim().toUpperCase();
    if (!v) return 'Roll number is required.';
    // e.g. 23BCS1234 → 2-digit batch, 3–5 letters, 3–4 digits
    if (!/^\d{2}[A-Z]{3,5}\d{3,4}$/.test(v)) return 'Format: 2 digits, 3–5 letters, 3–4 digits (e.g. 23BCS1234).';
    return '';
  },

  email(value) {
    const v = value.trim();
    if (!v) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email address.';
    return '';
  },

  phone(value) {
    const v = value.replace(/\s+/g, '');
    if (!v) return 'Mobile number is required.';
    if (!/^[6-9]\d{9}$/.test(v)) return 'Enter a 10-digit Indian mobile number.';
    return '';
  },

  select(value, label) {
    return value ? '' : `Please choose your ${label}.`;
  },

  atLeastOne(checkedCount, label) {
    return checkedCount > 0 ? '' : `Pick at least one ${label}.`;
  },

  minLength(value, min, label) {
    const len = value.trim().length;
    if (!len) return `${label} is required.`;
    if (len < min) return `${label} must be at least ${min} characters (${len}/${min}).`;
    return '';
  },

  agree(checked) {
    return checked ? '' : 'Please accept the code of conduct.';
  },
};

// True when an object of { field: message } has at least one error
function hasErrors(errors) {
  return Object.values(errors).some(Boolean);
}

/* ==========================================================
   settings.js  |  the Settings page

   Two forms:
     1. Profile          change name, phone, email
     2. Change password  needs the current password
   Role and collection center cannot be changed here (the Admin sets them).
   ========================================================== */

const user = appData.user;

/* ---------- 1. Profile ---------- */
function saveProfile(event) {
  event.preventDefault();
  const name = $('#set-name').value.trim();
  const phone = $('#set-phone').value.trim();
  const email = $('#set-email').value.trim();

  // Check every field. showFieldError shows the red text under the field.
  showFieldError('set-name', '');
  showFieldError('set-phone', '');
  showFieldError('set-email', '');
  let hasProblem = false;
  if (!name) { showFieldError('set-name', 'Enter your full name.'); hasProblem = true; }
  const phoneDigits = onlyDigits(phone).length;
  if (phoneDigits < 10 || phoneDigits > 13) { showFieldError('set-phone', 'Enter a valid phone number, for example 01712-345678.'); hasProblem = true; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showFieldError('set-email', 'Enter a valid email address.'); hasProblem = true; }
  if (hasProblem) return;

  // Save, and refresh the header so the new name shows at once
  user.name = name;
  user.phone = phone;
  user.email = email;
  saveData();
  renderHeader();
  showToast('Profile saved.');
}

/* ---------- 2. Change password ---------- */
function savePassword(event) {
  event.preventDefault();
  const current = $('#pw-current').value;
  const newPassword = $('#pw-new').value;
  const confirmation = $('#pw-confirm').value;

  showFieldError('pw-current', '');
  showFieldError('pw-new', '');
  showFieldError('pw-confirm', '');
  let hasProblem = false;
  if (current !== user.password) { showFieldError('pw-current', 'The current password is wrong.'); hasProblem = true; }
  if (newPassword.length < 8) { showFieldError('pw-new', 'The new password must have at least 8 characters.'); hasProblem = true; }
  else if (newPassword === current) { showFieldError('pw-new', 'Choose a password different from the current one.'); hasProblem = true; }
  if (confirmation !== newPassword) { showFieldError('pw-confirm', 'The two passwords do not match.'); hasProblem = true; }
  if (hasProblem) return;

  user.password = newPassword;
  saveData();
  $('#pw-current').value = '';
  $('#pw-new').value = '';
  $('#pw-confirm').value = '';
  showToast('Password updated.');
}

/* ---------- 3. Start: fill the boxes and connect the forms ---------- */
$('#set-name').value = user.name;
$('#set-phone').value = user.phone;
$('#set-email').value = user.email;
$('#set-center').value = CENTER_NAME;
$('#profile-form').addEventListener('submit', saveProfile);
$('#password-form').addEventListener('submit', savePassword);

/* ==========================================================
   auth.js  |  sign in, sign out and page protection

   - isSignedIn()   is someone signed in?
   - signIn()       remember that the operator signed in
   - signOut()      forget it
   - protectPage()  runs on every page:
         * a page that needs sign in sends visitors to login.html
         * login.html sends an already signed-in operator to the dashboard
   login.html is marked with  data-public  in its <body> tag.
   ========================================================== */

const SESSION_KEY = 'gk_operator_session_v1';

/* ---------- 1. Is someone signed in? ---------- */
function isSignedIn() {
  try {
    if (sessionStorage.getItem(SESSION_KEY) === '1') return true;   // signed in for this browser tab
    if (localStorage.getItem(SESSION_KEY) === '1') return true;     // "Keep me signed in"
  } catch (error) { /* storage is blocked */ }
  return Boolean(readBackup().signedIn);
}

/* ---------- 2. Sign in and sign out ---------- */
function signIn(rememberMe) {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    (rememberMe ? localStorage : sessionStorage).setItem(SESSION_KEY, '1');
  } catch (error) { /* storage is blocked */ }
  const backup = readBackup();
  backup.signedIn = true;
  writeBackup(backup);
}
function signOut() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch (error) { /* storage is blocked */ }
  const backup = readBackup();
  backup.signedIn = false;
  writeBackup(backup);
}

/* ---------- 3. A message that appears on the NEXT page ----------
   A toast disappears when the page changes, so we save the text now
   and show it as soon as the next page opens. */
function showMessageOnNextPage(text, kind = 'ok') {
  const backup = readBackup();
  backup.message = { text, kind };
  writeBackup(backup);
}
function showSavedMessage() {
  const backup = readBackup();
  if (!backup.message) return;
  const message = backup.message;
  delete backup.message;
  writeBackup(backup);
  showToast(message.text, message.kind);
}

/* ---------- 4. Protect the page ---------- */
function protectPage() {
  const isLoginPage = document.body.hasAttribute('data-public');
  if (!isSignedIn() && !isLoginPage) goTo('login.html', true);
  else if (isSignedIn() && isLoginPage) goTo('dashboard.html', true);
}
protectPage();
showSavedMessage();

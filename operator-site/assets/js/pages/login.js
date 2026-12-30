/* ==========================================================
   login.js  |  the sign in page (login.html)

   This is a prototype, so the sign in is kept simple:
   ANY email or phone and ANY password opens the operator portal
   (even empty boxes). The real site will check the account in MySQL.
   ========================================================== */

function handleSignIn(event) {
  event.preventDefault();                                   // do not reload the page
  signIn($('#login-keep').checked);                         // remember that the operator signed in (auth.js)
  showMessageOnNextPage(`Welcome, ${appData.user.name}.`);  // shown on the next page
  goTo('dashboard.html');
}

$('#login-form').addEventListener('submit', handleSignIn);
$('#login-id').focus();

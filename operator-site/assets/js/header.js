/* ==========================================================
   header.js  |  the COMMON HEADER, called into every page

   Every page has an empty  <div id="site-header"></div>.
   This file fills it. LEFT: logo. MIDDLE: menu. RIGHT: bell, chat, profile.
     - Signed out  -> Guest menu and a Guest profile menu
     - Signed in   -> the 7 operator links and the operator profile menu
   Each page says which menu link to highlight in its <body data-page="...">.
   ========================================================== */

// The operator menu: [page name, label, file]
const OPERATOR_MENU = [
  ['dashboard',  'Dashboard',       'dashboard.html'],
  ['record',     'Record Delivery', 'record-delivery.html'],
  ['deliveries', 'Deliveries',      'deliveries.html'],
  ['stock',      'Stock',           'stock.html'],
  ['dispatch',   'Dispatch',        'dispatch.html'],
  ['sheets',     'Payment Sheets',  'payment-sheets.html'],
  ['reports',    'Reports',         'reports.html']
];

// Small pictures (icons) drawn as SVG
const ICON_BELL   = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>';
const ICON_CHAT   = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>';
const ICON_ARROW  = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7A73" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const ICON_MENU   = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
const ICON_DROP   = '<svg width="18" height="22" viewBox="0 0 22 26" aria-hidden="true"><path d="M11 1C11 1 2 11 2 17a9 9 0 0018 0C20 11 11 1 11 1z" fill="#1F8A5B"/></svg>';

/* ---------- 1. The menu links (middle of the header) ---------- */
function buildOperatorLinks(currentPage) {
  return OPERATOR_MENU.map(([page, label, file]) => {
    const isCurrent = page === currentPage;
    return `<a href="${file}"${isCurrent ? ' class="active" aria-current="page"' : ''}>${label}</a>`;
  }).join('');
}
function buildGuestLinks() {
  const message = 'Public pages are built by Member 1 (not part of this prototype).';
  return ['Home', 'Milk Rates', 'Collection Centers', 'How to Join', 'Contact']
    .map(label => `<a href="login.html" data-action="toast" data-msg="${message}">${label}</a>`)
    .join('');
}

/* ---------- 2. The right side of the header ---------- */
function buildOperatorRight() {
  const user = appData.user;
  const initial = escapeHtml((user.name || 'O').charAt(0).toUpperCase());
  const name = escapeHtml(user.name);
  return `
    <button class="icon-btn" type="button" data-action="toast" data-msg="Notices are built by Member 1 (not part of this prototype)." aria-label="Notices and notifications">${ICON_BELL}</button>
    <button class="icon-btn" type="button" data-action="toast" data-msg="Chat will be added at the end." aria-label="Chat messages">${ICON_CHAT}<span class="dot">0</span></button>
    <details class="profile">
      <summary>
        <span class="avatar" aria-hidden="true">${initial}</span>
        <span class="who"><b>${name}</b><span>Center Operator</span></span>${ICON_ARROW}
      </summary>
      <div class="panel right-panel">
        <div class="panel-head"><b>${name}</b><span>Center Operator</span></div>
        <a href="settings.html">Settings</a>
        <a href="settings.html">My profile</a>
        <a href="settings.html">Change password</a>
        <button class="item danger" type="button" data-action="logout">Log out</button>
      </div>
    </details>`;
}
function buildGuestRight() {
  return `
    <details class="profile">
      <summary>
        <span class="avatar" aria-hidden="true">G</span>
        <span class="who"><b>Guest</b><span>Log in or register</span></span>${ICON_ARROW}
      </summary>
      <div class="panel right-panel">
        <div class="panel-head"><b>Browsing as Guest</b><span>Log in to use your account.</span></div>
        <a class="btn btn-primary" href="login.html">Log in</a>
        <div class="panel-sep">Register as</div>
        <button class="item" type="button" data-action="toast" data-msg="Farmer registration is built by Member 3.">Dairy farmer</button>
        <button class="item" type="button" data-action="toast" data-msg="Buyer registration is built by Member 4.">Bulk buyer</button>
      </div>
    </details>`;
}

/* ---------- 3. Put the whole header on the page ---------- */
function renderHeader() {
  const currentPage = document.body.getAttribute('data-page') || '';
  const signedIn = isSignedIn();
  const links = signedIn ? buildOperatorLinks(currentPage) : buildGuestLinks();
  const right = signedIn ? buildOperatorRight() : buildGuestRight();
  const homePage = signedIn ? 'dashboard.html' : 'login.html';

  document.getElementById('site-header').innerHTML = `
    <header class="header"><div class="header-in">
      <a class="logo" href="${homePage}" aria-label="Go-Khamar home">${ICON_DROP}<span><span class="go">Go</span><span class="dash">-</span>Khamar</span></a>
      <div class="mid">
        <nav class="nav-desktop" aria-label="Main menu">${links}</nav>
        <details class="nav-mobile"><summary>${ICON_MENU} Menu</summary><div class="panel">${links}</div></details>
      </div>
      <div class="right">${right}</div>
    </div></header>`;
}

/* ---------- 4. Header clicks ---------- */
document.addEventListener('click', event => {
  // Clicking outside an open dropdown closes it.
  $$('details[open]').forEach(box => { if (!box.contains(event.target)) box.open = false; });

  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.getAttribute('data-action');

  if (action === 'toast') {                           // a link that only shows a short message
    if (button.tagName === 'A') event.preventDefault();
    showToast(button.getAttribute('data-msg'), 'info');
    $$('details').forEach(box => { box.open = false; });
  } else if (action === 'logout') {
    signOut();
    showMessageOnNextPage('You are signed out.', 'info');
    goTo('login.html');
  }
});

renderHeader();

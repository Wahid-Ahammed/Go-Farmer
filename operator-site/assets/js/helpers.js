/* ==========================================================
   helpers.js  |  small tools used by every page

   This file knows nothing about milk. It only
     1. finds things on the page,
     2. works with dates and numbers,
     3. shows numbers as text (Tk 540.00, 12.5 L),
     4. builds small screen pieces (message, badge, card),
     5. moves from one page to another.
   ========================================================== */


/* ---------- 1. Finding things on the page ---------- */
// $('#name')  gives the FIRST element that matches.
// $$('.row')  gives a LIST of ALL elements that match.
function $(selector, parent = document) {
  return parent.querySelector(selector);
}
function $$(selector, parent = document) {
  return Array.from(parent.querySelectorAll(selector));
}


/* ---------- 2. Dates and time ---------- */
// Every date is kept as text like "2026-12-03" (year-month-day).
// This form can be compared and sorted like normal text.
function padZero(number) {
  return String(number).padStart(2, '0');          // 7 -> "07"
}
function dateToText(date) {
  return `${date.getFullYear()}-${padZero(date.getMonth() + 1)}-${padZero(date.getDate())}`;
}
function todayText() {
  return dateToText(new Date());
}
function addDays(dateText, days) {                 // addDays("2026-12-03", -1) -> "2026-12-02"
  const date = new Date(dateText + 'T00:00:00');
  date.setDate(date.getDate() + days);
  return dateToText(date);
}
function timeNow() {                               // "06:35"
  const now = new Date();
  return `${padZero(now.getHours())}:${padZero(now.getMinutes())}`;
}


/* ---------- 3. Numbers ---------- */
function round1(number) { return Math.round(number * 10) / 10; }     // 1 decimal
function round2(number) { return Math.round(number * 100) / 100; }   // 2 decimals

// Adds up one value from every item of a list.
// Example: sumOf(deliveries, d => d.qty)  -> total liters
function sumOf(list, getValue) {
  return list.reduce((total, item) => total + getValue(item), 0);
}
function onlyDigits(text) {                        // "01712-345 678" -> "01712345678"
  return String(text || '').replace(/\D/g, '');
}


/* ---------- 4. Showing values as text ---------- */
function formatMoney(number) {                     // 1250 -> "Tk 1,250.00"
  return 'Tk ' + Number(number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatNumber(number) {                    // 12.5 -> "12.5"
  return Number(number).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
function formatLiters(number) {                    // 12.5 -> "12.5 L"
  return formatNumber(number) + ' L';
}
function formatFat(number) {                       // 4.2 -> "4.2 %"
  return Number(number).toFixed(1) + ' %';
}
function formatDate(dateText) {                    // "2026-12-03" -> "3 Dec 2026"
  return new Date(dateText + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Makes text safe before putting it inside HTML (stops "<script>" tricks).
function escapeHtml(text) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text == null ? '' : text).replace(/[&<>"']/g, character => replacements[character]);
}


/* ---------- 5. Small screen pieces ---------- */
// A coloured pill. kind = success (green), warning (yellow), danger (red), info (blue).
function badge(kind, text) {
  return `<span class="badge badge-${kind}">${escapeHtml(text)}</span>`;
}
function statusBadge(delivery) {
  return delivery.status === 'accepted' ? badge('success', 'Accepted') : badge('danger', 'Rejected');
}
function shiftBadge(shift) {
  return badge('info', shift === 'morning' ? 'Morning' : 'Evening');
}
function orderBadge(order) {
  if (order.status === 'paid') return badge('warning', 'Paid, pending');
  if (order.status === 'dispatched') return badge('info', 'Dispatched');
  return badge('success', 'Confirmed');
}

// A white card with a small label and a big number (the cards at the top of pages).
function statCard(label, value, highlight = false) {
  return `<div class="card stat${highlight ? ' soft' : ''}"><div class="label">${label}</div><div class="value">${value}</div></div>`;
}
// The message shown when a table or list has nothing to show.
function emptyBox(title, text) {
  return `<div class="empty"><b>${title}</b>${text}</div>`;
}

// Shows (or clears) the red error text under a form field.
// The field must be written like:  <div id="f-NAME"> ... <div id="err-NAME"></div> </div>
function showFieldError(name, message) {
  const field = $('#f-' + name);
  const errorBox = $('#err-' + name);
  if (field) field.classList.toggle('has-error', Boolean(message));
  if (errorBox) errorBox.textContent = message || '';
}

// A small message in the bottom-right corner that disappears by itself.
// kind: 'ok' (green), 'error' (red), 'info' (blue)
function showToast(message, kind = 'ok') {
  const box = document.getElementById('toasts');
  if (!box) return;
  const toast = document.createElement('div');
  toast.className = 'toast' + (kind === 'error' ? ' error' : kind === 'info' ? ' info' : '');
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(() => toast.remove(), kind === 'error' ? 6000 : 4000);
}


/* ---------- 6. Keyboard help for popups ----------
   Esc closes the popup. Tab / Shift+Tab stay inside it. Used by every popup. */
function handlePopupKeyboard(event, popup, closePopup) {
  if (popup.hidden) return;
  if (event.key === 'Escape') { closePopup(); return; }
  if (event.key === 'Tab') {
    const items = $$('select, textarea, button', popup).filter(item => !item.disabled);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}


/* ---------- 7. Moving to another page ---------- */
// Every page change goes through this one function.
function goTo(url, replacePage = false) {
  if (typeof window.__testNavigate === 'function') {    // only used by automated tests
    window.__testNavigate(url);
    return;
  }
  if (replacePage) window.location.replace(url);        // no "Back" step for this move
  else window.location.href = url;
}

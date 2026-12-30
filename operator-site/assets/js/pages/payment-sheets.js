/* ==========================================================
   payment-sheets.js  |  the Payment sheets page (payment-sheets.html)

   One row for each farmer of the chosen week (Saturday to Friday):
     gross - advance = net  (what the operator pays)
   "Mark as paid" is a dummy transaction. The sheet maths is in rules.js
   (buildSheets and paySheet). This file only shows the sheets and handles clicks.
   ========================================================== */

const weeks = weekOptions();      // this week and the 3 weeks before it
let chosenWeek = 1;               // start with the last FINISHED week
let sheetsInPopup = [];           // the sheets waiting for "Confirm payment"
let focusBeforePopup = null;

/* ---------- 1. Show the page ---------- */
function showWeekChoices() {
  $('#sheet-week').innerHTML = weeks.map((week, index) =>
    `<option value="${index}"${index === chosenWeek ? ' selected' : ''}>${index === 0 ? 'This week (not finished): ' : ''}${week.label}</option>`
  ).join('');
}
function showCards(sheets) {
  const paid = sheets.filter(s => s.status === 'paid');
  $('#sheet-cards').innerHTML =
    statCard('Farmers', sheets.length) +
    statCard('Net payable', formatMoney(sumOf(sheets, s => s.net)), true) +
    statCard('Sheets paid', paid.length) +
    statCard('Sheets unpaid', sheets.length - paid.length);
}
function showTable(sheets, week) {
  if (sheets.length === 0) {
    $('#sheet-table').innerHTML = emptyBox('No sheets for this week', 'There are no accepted deliveries in this week.');
    return;
  }
  const rows = sheets.map(sheet => {
    const farmer = findFarmer(sheet.farmerId);
    const isPaid = sheet.status === 'paid';
    const status = isPaid
      ? badge('success', 'Paid') + `<div class="muted">${formatDate(sheet.paidDate)} \u00B7 ${sheet.txnRef}</div>`
      : badge('warning', 'Pending');
    const button = isPaid ? '' :
      `<button class="btn btn-outline btn-sm" type="button" data-action="pay-one" data-id="${sheet.farmerId}"${week.inProgress ? ' disabled' : ''}>Mark as paid</button>`;
    return `<tr>
      <td>${escapeHtml(farmer ? farmer.name : sheet.farmerId)}<div class="muted">${sheet.farmerId}</div></td>
      <td class="num">${formatLiters(sheet.liters)}<div class="muted">avg fat ${formatNumber(sheet.avgFat)} %</div></td>
      <td class="num">${formatMoney(sheet.gross / sheet.liters)}<div class="muted">average of the week</div></td>
      <td class="num">${formatMoney(sheet.gross)}</td>
      <td class="num">${sheet.advance ? formatMoney(sheet.advance) : '\u2014'}</td>
      <td class="num"><strong>${formatMoney(sheet.net)}</strong></td>
      <td>${status}</td>
      <td>${button}</td>
    </tr>`;
  }).join('');
  $('#sheet-table').innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Farmer</th><th class="num">Milk</th><th class="num">Avg rate</th><th class="num">Gross</th><th class="num">Advance deducted</th><th class="num">Net amount</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>Totals</td><td class="num">${formatLiters(sumOf(sheets, s => s.liters))}</td><td></td>
      <td class="num">${formatMoney(sumOf(sheets, s => s.gross))}</td><td class="num">${formatMoney(sumOf(sheets, s => s.advance))}</td>
      <td class="num">${formatMoney(sumOf(sheets, s => s.net))}</td><td></td><td></td></tr></tfoot>
  </table></div>`;
}
function showPage() {
  const week = weeks[chosenWeek];
  const sheets = buildSheets(week);
  $('#sheet-sub').textContent = `Week ${week.label} (Saturday to Friday) \u00B7 ${CENTER_NAME}`;
  showCards(sheets);
  showTable(sheets, week);
  $('#sheet-note').textContent = week.inProgress ? 'This week is not finished. You can mark sheets as paid after Friday.' : '';
  $('#pay-all').disabled = week.inProgress || sheets.every(s => s.status === 'paid');
}

/* ---------- 2. Confirm popup ---------- */
function openPayPopup(sheets) {
  sheetsInPopup = sheets;
  const total = sumOf(sheets, s => s.net);
  if (sheets.length === 1) {
    const farmer = findFarmer(sheets[0].farmerId);
    $('#pay-summary').innerHTML = `<strong>${escapeHtml(farmer.name)}</strong> \u00B7 ${formatMoney(total)}`;
  } else {
    $('#pay-summary').innerHTML = `<strong>${sheets.length} sheets</strong> \u00B7 ${formatMoney(total)} in total`;
  }
  focusBeforePopup = document.activeElement;
  $('#pay-modal').hidden = false;
  $('#pay-confirm').focus();
}
function closePayPopup() {
  $('#pay-modal').hidden = true;
  sheetsInPopup = [];
  if (focusBeforePopup && focusBeforePopup.focus) focusBeforePopup.focus();
}
function confirmPayment() {
  const sheets = sheetsInPopup;
  const total = sumOf(sheets, s => s.net);
  sheets.forEach(paySheet);                                 // rules.js: dummy transaction for each sheet
  closePayPopup();
  showToast(`${sheets.length === 1 ? 'Sheet' : sheets.length + ' sheets'} marked as paid: ${formatMoney(total)}.`);
  showPage();
}

/* ---------- 3. Connect buttons ---------- */
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.getAttribute('data-action');
  const pending = buildSheets(weeks[chosenWeek]).filter(s => s.status === 'pending');

  if (action === 'pay-one') openPayPopup(pending.filter(s => s.farmerId === button.getAttribute('data-id')));
  else if (action === 'pay-all' && pending.length > 0) openPayPopup(pending);
  else if (action === 'close-pay') closePayPopup();
  else if (action === 'confirm-pay') confirmPayment();
});
$('#sheet-week').addEventListener('change', event => { chosenWeek = Number(event.target.value); showPage(); });
document.addEventListener('keydown', event => handlePopupKeyboard(event, $('#pay-modal'), closePayPopup));

// Start
showWeekChoices();
showPage();

/* ==========================================================
   record-delivery.js  |  the Record Delivery page

   The operator types the farmer, liters and fat %.
   The page shows the price at once (live price), then the operator either
     - ACCEPTS the milk  (saved with its price), or
     - REJECTS it        (saved with a reason, price 0).

   Steps in this file:
     1. Variables of this page
     2. Fill the page
     3. Live price
     4. Read and check the form
     5. Accept
     6. Reject popup
     7. Connect buttons to the functions above
   ========================================================== */

/* ---------- 1. Variables of this page ---------- */
let shift = new Date().getHours() < 12 ? 'morning' : 'evening';   // morning before 12:00
let rejectData = null;               // the typed values, kept while the Reject popup is open
let focusBeforePopup = null;         // so keyboard focus can go back after the popup closes


/* ---------- 2. Fill the page ---------- */
function fillFarmerList() {          // the suggestions of the farmer box
  $('#farmers-list').innerHTML = FARMERS
    .map(farmer => `<option value="${escapeHtml(farmerLabel(farmer))}"></option>`).join('');
}
function fillRateChart() {           // the table at the bottom of the page
  $('#rate-body').innerHTML = RATE_CHART.map(row => {
    const to = row.to > 10 ? '10.0' : formatNumber(row.to);
    return `<tr><td>${formatNumber(row.from)} % to ${to} %</td><td class="num">${formatMoney(row.rate)}</td></tr>`;
  }).join('');
}
function selectShift(name) {         // highlights the Morning / Evening button
  shift = name;
  ['morning', 'evening'].forEach(key => {
    const button = $('#shift-' + key);
    button.classList.toggle('active', key === name);
    button.setAttribute('aria-pressed', key === name);
  });
}
function showRecentEntries() {       // the last 5 deliveries of today
  const today = todayText();
  const list = newestFirst(appData.deliveries.filter(d => d.date === today)).slice(0, 5);
  if (list.length === 0) {
    $('#recent-body').innerHTML = `<tr><td colspan="6">${emptyBox('No entries today', 'Save a delivery and it will appear here.')}</td></tr>`;
    return;
  }
  $('#recent-body').innerHTML = list.map(d => {
    const farmer = findFarmer(d.farmerId);
    const amount = d.status === 'accepted' ? formatMoney(d.amount) : '\u2014';
    const reason = d.reason ? `<div class="muted">${escapeHtml(d.reason)}</div>` : '';
    return `<tr>
      <td>${escapeHtml(d.time)}</td>
      <td>${escapeHtml(farmer ? farmer.name : d.farmerId)}</td>
      <td class="num">${formatNumber(d.qty)}</td>
      <td class="num">${formatNumber(d.fat)}</td>
      <td class="num">${amount}</td>
      <td>${statusBadge(d)}${reason}</td>
    </tr>`;
  }).join('');
}


/* ---------- 3. Live price ----------
   Runs every time the operator types in the liters or fat box. */
function updateLivePrice() {
  const liters = parseFloat($('#rec-qty').value);
  const fat = parseFloat($('#rec-fat').value);
  $('#lp-msg').innerHTML = '';

  if (isNaN(liters) || isNaN(fat)) {                         // not typed yet
    $('#lp-rate').textContent = '\u2014';
    $('#lp-amount').textContent = 'Tk 0.00';
    $('#lp-formula').textContent = 'Enter quantity and fat %';
    return;
  }
  const price = calculatePrice(liters, fat);                 // rule from rules.js
  if (!price) {                                              // the fat % is not in the rate chart
    $('#lp-rate').textContent = '\u2014';
    $('#lp-amount').textContent = 'Tk 0.00';
    $('#lp-formula').textContent = `${formatNumber(liters)} L \u00D7 no rate`;
    $('#lp-msg').innerHTML = '<div class="alert danger">No rate found for this fat percentage. Ask the admin to update the rate chart.</div>';
    return;
  }
  $('#lp-rate').textContent = formatMoney(price.rate);
  $('#lp-amount').textContent = formatMoney(price.amount);
  $('#lp-formula').textContent = `${formatNumber(liters)} L \u00D7 ${formatMoney(price.rate)}`;
}


/* ---------- 4. Read and check the form ----------
   Returns { ok, farmer, qty, fat, date }.  ok is false when something is wrong,
   and the red error texts are already shown. */
function readForm() {
  let ok = true;
  ['farmer', 'qty', 'fat'].forEach(name => showFieldError(name, ''));
  function problem(name, message) { ok = false; showFieldError(name, message); }

  // Farmer: the typed text must match one farmer (ID, name, or "ID · name")
  const typed = $('#rec-farmer').value.trim().toLowerCase();
  const farmer = FARMERS.find(f =>
    typed && [farmerLabel(f).toLowerCase(), f.id.toLowerCase(), f.name.toLowerCase()].includes(typed));
  if (!farmer) problem('farmer', 'Choose a farmer from the list.');

  // Liters: a number inside the allowed limits
  const qty = parseFloat($('#rec-qty').value);
  if (isNaN(qty)) problem('qty', 'Enter the quantity in liters.');
  else if (qty < LIMITS.qtyMin || qty > LIMITS.qtyMax) problem('qty', `Quantity must be between ${LIMITS.qtyMin} and ${LIMITS.qtyMax} L.`);

  // Fat %: a number inside the allowed limits
  const fat = parseFloat($('#rec-fat').value);
  if (isNaN(fat)) problem('fat', 'Enter the fat percentage.');
  else if (fat < LIMITS.fatMin || fat > LIMITS.fatMax) problem('fat', `Fat must be between ${LIMITS.fatMin.toFixed(1)} and ${LIMITS.fatMax.toFixed(1)} %.`);

  // Date: not in the future
  const date = $('#rec-date').value || todayText();
  if (date > todayText()) { ok = false; showToast('The date cannot be in the future.', 'error'); }

  return { ok, farmer, qty: isNaN(qty) ? qty : round1(qty), fat: Math.round(fat * 10) / 10, date };
}
function nextDeliveryId() {
  return appData.deliveries.reduce((biggest, d) => Math.max(biggest, d.id), 0) + 1;
}
function clearFormAfterSave() {
  $('#rec-farmer').value = '';
  $('#rec-qty').value = '';
  $('#rec-fat').value = '';
  updateLivePrice();
  showRecentEntries();
  $('#rec-farmer').focus();          // ready for the next farmer
}


/* ---------- 5. Accept ---------- */
function acceptDelivery() {
  const form = readForm();
  if (!form.ok) return;

  const price = calculatePrice(form.qty, form.fat);
  if (!price) {
    showFieldError('fat', 'No rate found for this fat percentage. Ask the admin to update the rate chart.');
    return;
  }
  // The rate and amount are saved INSIDE the delivery, so a later rate change does not change old deliveries.
  appData.deliveries.push({
    id: nextDeliveryId(), farmerId: form.farmer.id, date: form.date, shift, time: timeNow(),
    qty: form.qty, fat: form.fat, rate: price.rate, amount: price.amount,
    status: 'accepted', reason: '', note: ''
  });
  saveData();
  showToast(`Delivery saved: ${form.farmer.name}, ${formatLiters(form.qty)}, ${formatMoney(price.amount)}`);
  clearFormAfterSave();
}


/* ---------- 6. Reject popup ---------- */
function openRejectPopup() {
  const form = readForm();                                   // the form must be filled first
  if (!form.ok) return;
  rejectData = form;
  $('#reject-summary').innerHTML = `<strong>${escapeHtml(form.farmer.name)}</strong> \u00B7 ${formatLiters(form.qty)} \u00B7 ${formatFat(form.fat)}`;
  $('#reject-reason').value = '';
  $('#reject-note').value = '';
  $('#reject-reason-error').textContent = '';
  $('#reject-reason-field').classList.remove('has-error');
  focusBeforePopup = document.activeElement;
  $('#reject-modal').hidden = false;                         // show the popup
  $('#reject-reason').focus();
}
function closeRejectPopup() {
  $('#reject-modal').hidden = true;
  rejectData = null;
  if (focusBeforePopup && focusBeforePopup.focus) focusBeforePopup.focus();
}
function confirmReject(event) {
  event.preventDefault();
  const reason = $('#reject-reason').value;
  if (!reason) {                                             // a reason is required
    $('#reject-reason-field').classList.add('has-error');
    $('#reject-reason-error').textContent = 'Choose a reason.';
    return;
  }
  // A rejected delivery has no rate and amount 0, and it never enters stock.
  appData.deliveries.push({
    id: nextDeliveryId(), farmerId: rejectData.farmer.id, date: rejectData.date, shift, time: timeNow(),
    qty: rejectData.qty, fat: rejectData.fat, rate: null, amount: 0,
    status: 'rejected', reason, note: $('#reject-note').value.trim()
  });
  saveData();
  const farmerName = rejectData.farmer.name;
  const liters = rejectData.qty;
  closeRejectPopup();
  showToast(`Milk rejected: ${farmerName}, ${formatLiters(liters)}. Reason: ${reason}`, 'error');
  clearFormAfterSave();
}
// Keyboard help for the popup (shared helper from helpers.js)
function handlePopupKeys(event) {
  handlePopupKeyboard(event, $('#reject-modal'), closeRejectPopup);
}


/* ---------- 7. Connect buttons ---------- */
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.getAttribute('data-action');
  if (action === 'shift') selectShift(button.getAttribute('data-v'));
  else if (action === 'open-reject') openRejectPopup();
  else if (action === 'close-modal') closeRejectPopup();
});
$('#rec-form').addEventListener('submit', event => { event.preventDefault(); acceptDelivery(); });
$('#reject-form').addEventListener('submit', confirmReject);
$('#rec-qty').addEventListener('input', updateLivePrice);
$('#rec-fat').addEventListener('input', updateLivePrice);
document.addEventListener('keydown', handlePopupKeys);

// Start
fillFarmerList();
fillRateChart();
$('#rec-date').max = todayText();
$('#rec-date').value = todayText();
selectShift(shift);
showRecentEntries();

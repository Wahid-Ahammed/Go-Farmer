/* ==========================================================
   deliveries.js  |  the Deliveries page

   Shows the deliveries of ONE day. The operator can
     - change the date,
     - filter by shift (All / Morning / Evening),
     - search a farmer by name or ID,
     - move between pages of the table,
     - print the list as a PDF.
   ========================================================== */

// What the operator has chosen so far
const filters = { date: todayText(), shift: 'all', search: '', page: 1, rowsPerPage: 10 };

/* ---------- 1. Pick the deliveries that match the filters ---------- */
function deliveriesOfTheDay() {
  return allDeliveries().filter(d => d.date === filters.date);
}
function filteredDeliveries() {
  const search = filters.search.trim().toLowerCase();
  const list = deliveriesOfTheDay().filter(d => {
    if (filters.shift !== 'all' && d.shift !== filters.shift) return false;
    if (!search) return true;
    const farmer = findFarmer(d.farmerId);
    return d.farmerId.toLowerCase().includes(search) || (farmer && farmer.name.toLowerCase().includes(search));
  });
  return newestFirst(list);
}

/* ---------- 2. Show the page ---------- */
function showSummaryCards() {
  const day = deliveriesOfTheDay();
  const accepted = sumOf(day.filter(d => d.status === 'accepted'), d => d.qty);
  const rejected = sumOf(day.filter(d => d.status === 'rejected'), d => d.qty);
  const amount   = sumOf(day.filter(d => d.status === 'accepted'), d => d.amount);
  $('#dev-summary').innerHTML =
    statCard('Total received', formatLiters(accepted + rejected)) +
    statCard('Accepted', formatLiters(accepted)) +
    statCard('Rejected', formatLiters(rejected)) +
    statCard('Total amount', formatMoney(amount));
}
function showTable() {
  const list = filteredDeliveries();
  if (list.length === 0) {
    $('#dev-table').innerHTML = emptyBox('No deliveries found', 'Try another date, shift or search.');
    $('#dev-pager').innerHTML = '';
    return;
  }

  // Which rows belong to the current page?
  const pageCount = Math.max(1, Math.ceil(list.length / filters.rowsPerPage));
  if (filters.page > pageCount) filters.page = pageCount;
  const start = (filters.page - 1) * filters.rowsPerPage;
  const rowsOfThisPage = list.slice(start, start + filters.rowsPerPage);

  const rows = rowsOfThisPage.map(d => {
    const farmer = findFarmer(d.farmerId);
    const accepted = d.status === 'accepted';
    const reason = d.reason ? `<div class="muted">${escapeHtml(d.reason)}</div>` : '';
    return `<tr>
      <td>${escapeHtml(d.time)}</td>
      <td>${shiftBadge(d.shift)}</td>
      <td>${escapeHtml(farmer ? farmer.name : d.farmerId)}<div class="muted">${escapeHtml(d.farmerId)}</div></td>
      <td class="num">${formatNumber(d.qty)}</td>
      <td class="num">${formatNumber(d.fat)}</td>
      <td class="num">${accepted ? formatMoney(d.rate) : '\u2014'}</td>
      <td class="num">${accepted ? formatMoney(d.amount) : '\u2014'}</td>
      <td>${statusBadge(d)}${reason}</td>
    </tr>`;
  }).join('');

  const acceptedList = list.filter(d => d.status === 'accepted');
  $('#dev-table').innerHTML = `<table>
    <thead><tr><th>Time</th><th>Shift</th><th>Farmer</th><th class="num">Liters</th><th class="num">Fat %</th><th class="num">Rate</th><th class="num">Amount</th><th>Status</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="3">Total (accepted)</td><td class="num">${formatNumber(sumOf(acceptedList, d => d.qty))}</td><td></td><td></td><td class="num">${formatMoney(sumOf(acceptedList, d => d.amount))}</td><td></td></tr></tfoot>
  </table>`;

  const lastShown = Math.min(start + filters.rowsPerPage, list.length);
  $('#dev-pager').innerHTML = `<span class="muted">Showing ${start + 1} to ${lastShown} of ${list.length}</span>
    <div class="row">
      <button class="btn btn-outline btn-sm" type="button" data-action="dev-prev"${filters.page <= 1 ? ' disabled' : ''}>Previous</button>
      <button class="btn btn-outline btn-sm" type="button" data-action="dev-next"${filters.page >= pageCount ? ' disabled' : ''}>Next</button>
    </div>`;
}
function showPage() {
  $$('[data-action="dev-tab"]').forEach(button => {           // highlight the chosen shift button
    const chosen = button.getAttribute('data-v') === filters.shift;
    button.classList.toggle('active', chosen);
    button.setAttribute('aria-pressed', chosen);
  });
  $('#print-date').textContent = formatDate(filters.date);      // the heading used when printing
  $('#print-shift').textContent = filters.shift === 'all' ? 'All shifts' : (filters.shift === 'morning' ? 'Morning' : 'Evening');
  showSummaryCards();
  showTable();
}

/* ---------- 3. Download PDF ----------
   Opens the browser print window. Choose "Save as PDF" there.
   The print style (in style.css) hides the menu, buttons and footer. */
function downloadPdf() {
  const normalRows = filters.rowsPerPage;
  filters.rowsPerPage = 100000;                                 // print every row, not only page 1
  filters.page = 1;
  showPage();
  const restore = () => { filters.rowsPerPage = normalRows; showPage(); window.removeEventListener('afterprint', restore); };
  window.addEventListener('afterprint', restore);
  setTimeout(() => {
    try { window.print(); }
    catch (error) { restore(); showToast('Printing is blocked here. Open the file in your browser to save the PDF.', 'error'); }
  }, 60);
}

/* ---------- 4. Connect buttons ---------- */
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.getAttribute('data-action');
  if (action === 'dev-tab')  { filters.shift = button.getAttribute('data-v'); filters.page = 1; showPage(); }
  else if (action === 'dev-prev') { filters.page--; showPage(); }
  else if (action === 'dev-next') { filters.page++; showPage(); }
  else if (action === 'dev-pdf')  downloadPdf();
});
$('#dev-search').addEventListener('input', event => { filters.search = event.target.value; filters.page = 1; showPage(); });
$('#dev-date').addEventListener('change', event => { filters.date = event.target.value || todayText(); filters.page = 1; showPage(); });

// Start
$('#dev-date').max = todayText();
$('#dev-date').value = filters.date;
showPage();

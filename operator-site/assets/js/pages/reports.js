/* ==========================================================
   reports.js  |  the Collection report page (reports.html)

   For the chosen week (Saturday to Friday) it shows, day by day:
   morning and evening liters, rejected liters, average fat and the amount.
   "Download PDF" opens the print window (choose "Save as PDF").
   ========================================================== */

const weeks = weekOptions();
let chosenWeek = 1;                  // the last finished week

/* ---------- 1. The numbers of one day ---------- */
function numbersOfDay(date) {
  const day = allDeliveries().filter(d => d.date === date);
  const accepted = day.filter(d => d.status === 'accepted');
  const acceptedLiters = sumOf(accepted, d => d.qty);
  return {
    date,
    morning: sumOf(accepted.filter(d => d.shift === 'morning'), d => d.qty),
    evening: sumOf(accepted.filter(d => d.shift === 'evening'), d => d.qty),
    accepted: acceptedLiters,
    rejected: sumOf(day.filter(d => d.status === 'rejected'), d => d.qty),
    fatTimesLiters: sumOf(accepted, d => d.qty * d.fat),      // used to find the average fat
    amount: sumOf(accepted, d => d.amount)
  };
}
// One row for each day of the week (days that have not happened yet are left out).
function daysOfWeek(week) {
  const days = [];
  for (let date = week.start; date <= week.end && date <= todayText(); date = addDays(date, 1)) {
    days.push(numbersOfDay(date));
  }
  return days;
}
function averageFat(days) {
  const liters = sumOf(days, d => d.accepted);
  return liters > 0 ? sumOf(days, d => d.fatTimesLiters) / liters : 0;   // average weighted by liters
}

/* ---------- 2. Show the page ---------- */
function showWeekChoices() {
  $('#report-week').innerHTML = weeks.map((week, index) =>
    `<option value="${index}"${index === chosenWeek ? ' selected' : ''}>${index === 0 ? 'This week (not finished): ' : ''}${week.label}</option>`
  ).join('');
}
function showReport() {
  const week = weeks[chosenWeek];
  const days = daysOfWeek(week);

  $('#print-period').textContent = week.label;
  $('#report-cards').innerHTML =
    statCard('Accepted milk', formatLiters(sumOf(days, d => d.accepted)), true) +
    statCard('Rejected milk', formatLiters(sumOf(days, d => d.rejected))) +
    statCard('Average fat', formatFat(averageFat(days))) +
    statCard('Total amount', formatMoney(sumOf(days, d => d.amount)));

  const rows = days.map(d => `<tr>
      <td>${formatDate(d.date)}</td>
      <td class="num">${formatLiters(d.morning)}</td>
      <td class="num">${formatLiters(d.evening)}</td>
      <td class="num">${formatLiters(d.accepted)}</td>
      <td class="num">${d.rejected ? formatLiters(d.rejected) : '\u2013'}</td>
      <td class="num">${formatFat(averageFat([d]))}</td>
      <td class="num">${formatMoney(d.amount)}</td>
    </tr>`).join('');
  $('#report-table').innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Date</th><th class="num">Morning</th><th class="num">Evening</th><th class="num">Accepted</th><th class="num">Rejected</th><th class="num">Avg fat</th><th class="num">Amount</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>Total</td>
      <td class="num">${formatLiters(sumOf(days, d => d.morning))}</td><td class="num">${formatLiters(sumOf(days, d => d.evening))}</td>
      <td class="num">${formatLiters(sumOf(days, d => d.accepted))}</td><td class="num">${formatLiters(sumOf(days, d => d.rejected))}</td>
      <td class="num">${formatFat(averageFat(days))}</td><td class="num">${formatMoney(sumOf(days, d => d.amount))}</td></tr></tfoot>
  </table></div>`;
}

/* ---------- 3. Download PDF (the browser print window; the print style hides the menu and buttons) ---------- */
function downloadPdf() {
  try { window.print(); }
  catch (error) { showToast('Printing is blocked here. Open the file in your browser to save the PDF.', 'error'); }
}

/* ---------- 4. Connect ---------- */
$('#report-week').addEventListener('change', event => { chosenWeek = Number(event.target.value); showReport(); });
document.addEventListener('click', event => {
  if (event.target.closest('[data-action="report-pdf"]')) downloadPdf();
});

// Start
showWeekChoices();
showReport();

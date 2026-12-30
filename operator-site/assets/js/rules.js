/* ==========================================================
   rules.js  |  the business rules of the milk collection center

   1. Limits for the numbers an operator may type
   2. The rate chart and the price calculation
   3. Stock calculations
   The Admin (Member 1) will manage the real rate chart in MySQL.
   Here it is a fixed demo list.
   ========================================================== */

/* ---------- 1. Limits ---------- */
const LIMITS = { qtyMin: 0.1, qtyMax: 1000, fatMin: 1.0, fatMax: 10.0 };

/* ---------- 2. Rate chart and price ---------- */
// Each row: milk with fat from "from" (included) up to "to" (NOT included) is paid "rate" Tk per liter.
const RATE_CHART = [
  { from: 3.0, to: 3.5,  rate: 42 },
  { from: 3.5, to: 4.0,  rate: 48 },
  { from: 4.0, to: 4.5,  rate: 54 },
  { from: 4.5, to: 10.1, rate: 60 }
];

// price = liters x rate, where the rate comes from the fat percentage.
// Returns { rate, amount }, or null when no row of the chart fits the fat percentage.
function calculatePrice(liters, fatPercent) {
  const fat = Math.round(fatPercent * 10) / 10;
  const row = RATE_CHART.find(r => fat >= r.from && fat < r.to);
  if (!row) return null;
  return { rate: row.rate, amount: round2(liters * row.rate) };
}

/* ---------- 3. Stock ---------- */
// Stock = milk that was ACCEPTED  minus  milk that was DISPATCHED to buyers.
// Rejected milk never enters stock.
function acceptedDeliveries() {
  return appData.deliveries.filter(d => d.status === 'accepted');
}
function dispatchedOrders() {
  return appData.orders.filter(o => o.status === 'dispatched' || o.status === 'received');
}
function stockNow() {
  const received = sumOf(acceptedDeliveries(), d => d.qty);
  const sent = sumOf(dispatchedOrders(), o => o.dispatchedQty);
  return round1(received - sent);
}
// Stock at the end of one day (used by the "Stock by day" table).
function stockAtEndOf(dateText) {
  const received = sumOf(acceptedDeliveries().filter(d => d.date <= dateText), d => d.qty);
  const sent = sumOf(dispatchedOrders().filter(o => o.dispatchedDate <= dateText), o => o.dispatchedQty);
  return round1(received - sent);
}
// Orders that a buyer has paid for but the operator has not sent yet.
function pendingOrders() {
  return appData.orders
    .filter(o => o.status === 'paid')
    .sort((a, b) => (a.pickup < b.pickup ? -1 : 1));      // earliest pickup first
}
function reservedForOrders() {
  return sumOf(pendingOrders(), o => o.qty);
}
// Sorts deliveries so the newest is first.
function newestFirst(deliveries) {
  return deliveries.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.time !== b.time) return a.time < b.time ? 1 : -1;
    return b.id - a.id;
  });
}
// Every delivery: the recent ones plus the older history.
// Stock (above) only counts the recent ones, because older milk was already sold.
// Payment sheets and reports need all of them.
function allDeliveries() {
  return appData.history.concat(appData.deliveries);
}

/* ---------- 4. Weeks (Saturday to Friday) ---------- */
// The Saturday that starts the week of a date.   (JavaScript: Sunday = 0 ... Saturday = 6)
function weekStartOf(dateText) {
  const dayNumber = new Date(dateText + 'T00:00:00').getDay();
  return addDays(dateText, -((dayNumber + 1) % 7));
}
// This week and the 3 weeks before it. Index 0 is the week that is not finished yet.
function weekOptions() {
  const thisWeekStart = weekStartOf(todayText());
  return [0, 1, 2, 3].map(weeksAgo => {
    const start = addDays(thisWeekStart, -7 * weeksAgo);
    const end = addDays(start, 6);
    return { start, end, inProgress: weeksAgo === 0, label: `${formatDate(start)} to ${formatDate(end)}` };
  });
}

/* ---------- 5. Payment sheets ----------
   A sheet is the weekly pay of ONE farmer:
     gross   = the amounts of the farmer's ACCEPTED deliveries of that week, added up
     advance = money already given to the farmer, taken off now (finished weeks only)
     net     = gross - advance        <- what the operator pays
   A sheet is calculated from the deliveries until it is paid. A paid sheet is
   saved in appData.sheets, so it never changes afterwards. */
function advanceStillOwed(farmerId, untilDate) {
  const open = appData.advances.filter(a => a.farmerId === farmerId && !a.recovered && a.date <= untilDate);
  return round2(sumOf(open, a => a.amount));
}
// All sheets of one week (farmers with no accepted milk that week have no sheet).
function buildSheets(week) {
  const sheets = [];
  FARMERS.forEach(farmer => {
    const saved = appData.sheets.find(s => s.farmerId === farmer.id && s.weekStart === week.start);
    if (saved) { sheets.push(saved); return; }

    const milk = allDeliveries().filter(d =>
      d.farmerId === farmer.id && d.status === 'accepted' && d.date >= week.start && d.date <= week.end);
    if (milk.length === 0) return;

    const liters = round1(sumOf(milk, d => d.qty));
    const gross = round2(sumOf(milk, d => d.amount));
    const avgFat = sumOf(milk, d => d.qty * d.fat) / sumOf(milk, d => d.qty);   // average weighted by liters
    const advance = week.inProgress ? 0 : Math.min(gross, advanceStillOwed(farmer.id, week.end));
    sheets.push({
      farmerId: farmer.id, weekStart: week.start, weekEnd: week.end,
      liters, avgFat, gross, advance, net: round2(gross - advance), status: 'pending'
    });
  });
  return sheets;
}
// Mark one sheet as paid (a dummy transaction).
function paySheet(sheet) {
  // 1. Take the advance off the farmer's open advances, oldest first.
  let toRecover = sheet.advance;
  appData.advances
    .filter(a => a.farmerId === sheet.farmerId && !a.recovered && a.date <= sheet.weekEnd)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .forEach(advance => {
      const taken = Math.min(advance.amount, toRecover);
      advance.amount = round2(advance.amount - taken);
      toRecover = round2(toRecover - taken);
      if (advance.amount <= 0) advance.recovered = true;
    });
  // 2. Keep the sheet as paid, with a dummy transaction number.
  const number = String(appData.sheets.length + 1).padStart(4, '0');
  appData.sheets.push(Object.assign({}, sheet, {
    status: 'paid', paidDate: todayText(), txnRef: `TXN-${todayText().replace(/-/g, '')}-${number}`
  }));
  saveData();
}

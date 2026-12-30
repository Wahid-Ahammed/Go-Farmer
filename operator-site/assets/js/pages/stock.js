/* ==========================================================
   stock.js  |  the Center stock page
   Stock = accepted milk minus milk sent to buyers (rules are in rules.js).
   ========================================================== */

const today = todayText();

// STEP 1: the four cards
function showStockCards() {
  const receivedToday = sumOf(acceptedDeliveries().filter(d => d.date === today), d => d.qty);
  const sentToday = sumOf(dispatchedOrders().filter(o => o.dispatchedDate === today), o => o.dispatchedQty);
  $('#stock-cards').innerHTML =
    statCard('Available now', formatLiters(stockNow()), true) +
    statCard('Received today', formatLiters(receivedToday)) +
    statCard('Dispatched today', formatLiters(sentToday)) +
    statCard('Reserved for orders', formatLiters(reservedForOrders()));
}

// STEP 2: a yellow warning when paid orders need more milk than we have
function showStockWarning() {
  const needed = reservedForOrders();
  const available = stockNow();
  $('#stock-warn').innerHTML = needed > available
    ? `<div class="alert">Pending orders need ${formatLiters(needed)} but only ${formatLiters(available)} is in stock. You can dispatch part of an order, or wait for more deliveries.</div>`
    : '';
}

// STEP 3: one table row for each of the last 7 days
function showStockByDay() {
  let rows = '';
  for (let daysAgo = 0; daysAgo < 7; daysAgo++) {
    const date = addDays(today, -daysAgo);
    const received = sumOf(acceptedDeliveries().filter(d => d.date === date), d => d.qty);
    const sent = sumOf(dispatchedOrders().filter(o => o.dispatchedDate === date), o => o.dispatchedQty);
    const remaining = stockAtEndOf(date);

    // Status: nothing left = Cleared; milk from today or yesterday = Fresh; older milk should go soon.
    let status;
    if (remaining <= 0) status = badge('success', 'Cleared');
    else if (daysAgo <= 1) status = badge('success', 'Fresh');
    else status = badge('warning', 'Dispatch soon');

    rows += `<tr>
      <td>${formatDate(date)}${daysAgo === 0 ? ' <span class="muted">(today)</span>' : ''}</td>
      <td class="num">${formatNumber(received)}</td>
      <td class="num">${formatNumber(sent)}</td>
      <td class="num">${formatNumber(Math.max(remaining, 0))}</td>
      <td>${status}</td>
    </tr>`;
  }
  $('#stock-body').innerHTML = rows;
}

// Start
showStockCards();
showStockWarning();
showStockByDay();

/* ==========================================================
   dashboard.js  |  fills dashboard.html
   The page file (dashboard.html) has the empty boxes.
   This file puts the numbers and lists into them.
   ========================================================== */

const today = todayText();

// STEP 1: the four cards at the top
function showStatCards() {
  const todays = appData.deliveries.filter(d => d.date === today);
  const collected = sumOf(todays.filter(d => d.status === 'accepted'), d => d.qty);
  const rejected  = sumOf(todays.filter(d => d.status === 'rejected'), d => d.qty);

  $('#dash-stats').innerHTML =
    statCard('Milk collected today', formatLiters(collected)) +
    statCard('Rejected today', formatLiters(rejected)) +
    statCard('Stock available', formatLiters(stockNow())) +
    statCard('Pending dispatch orders', pendingOrders().length);
}

// STEP 2: the 5 newest deliveries
function showLatestDeliveries() {
  const latest = newestFirst(appData.deliveries).slice(0, 5);
  if (latest.length === 0) {
    $('#dash-latest').innerHTML = emptyBox('No deliveries yet', 'Recorded deliveries will show here.');
    return;
  }
  const rows = latest.map(d => {
    const farmer = findFarmer(d.farmerId);
    return `<tr>
      <td>${escapeHtml(d.time)}</td>
      <td>${escapeHtml(farmer ? farmer.name : d.farmerId)}</td>
      <td class="num">${formatNumber(d.qty)}</td>
      <td class="num">${formatNumber(d.fat)}</td>
      <td>${statusBadge(d)}</td>
    </tr>`;
  }).join('');
  $('#dash-latest').innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Time</th><th>Farmer</th><th class="num">Liters</th><th class="num">Fat %</th><th>Status</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

// STEP 3: orders waiting to be sent. The button opens dispatch.html with that order selected.
function showPendingOrders() {
  const orders = pendingOrders().slice(0, 4);
  if (orders.length === 0) {
    $('#dash-orders').innerHTML = emptyBox('No pending orders', 'Paid orders will show here.');
    return;
  }
  $('#dash-orders').innerHTML = orders.map(o => `
    <div class="list-row">
      <div><strong>${escapeHtml(o.buyer)}</strong><span class="muted">${formatLiters(o.qty)} \u00B7 Pickup ${formatDate(o.pickup)}</span></div>
      <a class="btn btn-primary btn-sm" href="dispatch.html?order=${encodeURIComponent(o.id)}">Dispatch</a>
    </div>`).join('');
}

// STEP 4: start
$('#dash-sub').textContent = `${CENTER_NAME} \u00B7 ${formatDate(today)}`;
showStatCards();
showLatestDeliveries();
showPendingOrders();

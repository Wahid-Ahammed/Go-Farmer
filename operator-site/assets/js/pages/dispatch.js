/* ==========================================================
   dispatch.js  |  the Dispatch to buyers page

   Left: a table of orders (tabs: Pending / Dispatched / Confirmed / All).
   Right: a form to dispatch the selected order.
   Dispatching reduces the center stock (stock rules are in rules.js).
   ========================================================== */

let currentTab = 'pending';

// If the Dashboard sent us here with  dispatch.html?order=ORD-1003, that order starts selected.
const orderInAddress = /[?&]order=([^&]+)/.exec(window.location.search || '');
let selectedOrderId = orderInAddress ? decodeURIComponent(orderInAddress[1]) : null;

/* ---------- 1. The table of orders ---------- */
function ordersOfCurrentTab() {
  return appData.orders
    .filter(o => currentTab === 'all' || (currentTab === 'pending' ? o.status === 'paid' : o.status === currentTab))
    .sort((a, b) => (a.pickup < b.pickup ? -1 : 1));
}
function showOrderTable() {
  $$('[data-action="disp-tab"]').forEach(button => {           // highlight the chosen tab
    const chosen = button.getAttribute('data-v') === currentTab;
    button.classList.toggle('active', chosen);
    button.setAttribute('aria-pressed', chosen);
  });

  const orders = ordersOfCurrentTab();
  if (orders.length === 0) {
    $('#disp-body').innerHTML = `<tr><td colspan="6">${emptyBox('No orders here', 'Orders in this tab will show here.')}</td></tr>`;
    return;
  }
  $('#disp-body').innerHTML = orders.map(order => {
    const isSelected = order.id === selectedOrderId;

    // The button in the last column depends on the order status
    let actionButton = '';
    if (order.status === 'paid') {
      actionButton = `<button class="btn ${isSelected ? 'btn-primary' : 'btn-outline'} btn-sm" type="button" data-action="disp-select" data-id="${escapeHtml(order.id)}">${isSelected ? 'Selected' : 'Select'}</button>`;
    } else if (order.status === 'dispatched') {
      actionButton = `<button class="btn btn-neutral btn-sm" type="button" data-action="disp-demo-receive" data-id="${escapeHtml(order.id)}" title="Demo only: the buyer confirms this in the Buyer module (Member 4)">Demo: buyer confirms</button>`;
    }

    // A small grey line under the status
    let detail = '';
    if (order.status === 'received') {
      detail = `<div class="muted">Received ${formatLiters(order.receivedQty)}${order.quality ? ' \u00B7 ' + escapeHtml(order.quality) : ''}</div>`;
    } else if (order.status === 'dispatched') {
      detail = `<div class="muted">Sent ${formatLiters(order.dispatchedQty)} on ${formatDate(order.dispatchedDate)}</div>`;
    }

    return `<tr class="${isSelected ? 'selected' : ''}">
      <td class="nowrap">${escapeHtml(order.id)}</td>
      <td>${escapeHtml(order.buyer)}</td>
      <td class="num">${formatLiters(order.qty)}</td>
      <td>${formatDate(order.pickup)}</td>
      <td>${orderBadge(order)}${detail}</td>
      <td>${actionButton}</td>
    </tr>`;
  }).join('');
}

/* ---------- 2. The dispatch form (right side) ---------- */
function showDispatchPanel() {
  const order = appData.orders.find(o => o.id === selectedOrderId && o.status === 'paid');
  if (!order) {
    $('#dispatch-panel').innerHTML = `<h2 class="card-title" style="margin:0">Dispatch order</h2>${emptyBox('No order selected', 'Select a pending order from the table to dispatch it.')}`;
    return;
  }
  const stock = stockNow();
  const maxToSend = Math.min(order.qty, Math.max(stock, 0));    // never more than ordered or in stock

  let stockMessage = '';
  if (stock <= 0) stockMessage = '<div class="alert danger">No stock available right now. Record more deliveries first.</div>';
  else if (stock < order.qty) stockMessage = `<div class="alert">Stock is lower than the order. You can dispatch up to ${formatLiters(maxToSend)} now.</div>`;

  $('#dispatch-panel').innerHTML = `
    <h2 class="card-title" style="margin:0">Dispatch order ${escapeHtml(order.id)}</h2>
    <div class="summary"><strong>${escapeHtml(order.buyer)}</strong><div class="muted">Ordered ${formatLiters(order.qty)} \u00B7 Pickup ${formatDate(order.pickup)}</div></div>
    <div class="row between"><span>Stock available</span><strong>${formatLiters(stock)}</strong></div>
    ${stockMessage}
    <form class="stack" id="disp-form" novalidate>
      <div class="field" id="f-dqty">
        <label for="disp-qty">Quantity to dispatch (L) <span class="req" aria-hidden="true">*</span></label>
        <input id="disp-qty" type="number" step="0.1" min="0" inputmode="decimal" value="${maxToSend}">
        <div class="error" id="err-dqty" role="alert"></div>
      </div>
      <div class="field"><label for="disp-note">Vehicle or driver note (optional)</label><input id="disp-note" type="text" placeholder="e.g. Truck 2, driver name"></div>
      <button class="btn btn-primary btn-block" type="submit"${stock <= 0 ? ' disabled' : ''}>Confirm dispatch</button>
    </form>
    <p class="muted">The buyer will be asked to confirm the received quantity and quality.</p>`;
}

/* ---------- 3. Confirm dispatch ---------- */
function confirmDispatch(event) {
  event.preventDefault();
  const order = appData.orders.find(o => o.id === selectedOrderId);
  if (!order) return;

  // Check the quantity
  const qty = parseFloat($('#disp-qty').value);
  const stock = stockNow();
  let message = '';
  if (isNaN(qty) || qty <= 0) message = 'Enter the quantity to dispatch.';
  else if (qty > order.qty) message = `You cannot dispatch more than the ordered ${formatLiters(order.qty)}.`;
  else if (qty > stock) message = `Only ${formatLiters(stock)} is in stock.`;
  showFieldError('dqty', message);
  if (message) return;

  // Save: the order becomes "dispatched" and the stock goes down
  order.status = 'dispatched';
  order.dispatchedQty = round1(qty);
  order.dispatchedDate = todayText();
  order.note = $('#disp-note').value.trim();
  saveData();
  showToast(`Dispatched ${formatLiters(order.dispatchedQty)} to ${order.buyer} (${order.id}).`);
  selectedOrderId = null;
  showOrderTable();
  showDispatchPanel();
}

/* ---------- 4. Connect buttons ---------- */
document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.getAttribute('data-action');
  const orderId = button.getAttribute('data-id');

  if (action === 'disp-tab') {
    currentTab = button.getAttribute('data-v');
    showOrderTable();
  } else if (action === 'disp-select') {
    selectedOrderId = orderId;
    showOrderTable();
    showDispatchPanel();
  } else if (action === 'disp-demo-receive') {        // demo only: pretend the buyer confirmed the delivery
    const order = appData.orders.find(o => o.id === orderId);
    order.status = 'received';
    order.receivedQty = order.dispatchedQty;
    order.quality = 'Quality good (demo)';
    saveData();
    showToast(`Demo: the buyer confirmed receipt of ${orderId}.`, 'info');
    showOrderTable();
  }
});
document.addEventListener('submit', event => { if (event.target.id === 'disp-form') confirmDispatch(event); });

// Start
showOrderTable();
showDispatchPanel();

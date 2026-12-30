/* ==========================================================
   data.js  |  demo data and saving

   In the real project this information lives in MySQL.
   Here it is a JavaScript object called  appData  that is saved in
   the browser, so every page sees the same data.

   appData has these parts:
     appData.user        the signed-in operator (name, phone, email, password)
     appData.deliveries  the recent milk deliveries (these make up the stock)
     appData.history     older deliveries (used by payment sheets and reports)
     appData.orders      orders from bulk buyers
     appData.advances    money given to farmers in advance
     appData.sheets      payment sheets that were marked as paid
   ========================================================== */

/* ---------- 1. Fixed demo lists ---------- */
const CENTER_NAME = 'Collection Center 1';

const FARMERS = [
  { id: 'F-001', name: 'Abdul Karim' },  { id: 'F-002', name: 'Rahima Begum' },
  { id: 'F-003', name: 'Jamal Uddin' },  { id: 'F-004', name: 'Salma Khatun' },
  { id: 'F-005', name: 'Nasir Ahmed' },  { id: 'F-006', name: 'Fatema Akter' }
];
function findFarmer(id) {
  return FARMERS.find(f => f.id === id) || null;
}
function farmerLabel(farmer) {                      // "F-001 · Abdul Karim"
  return `${farmer.id} \u00B7 ${farmer.name}`;
}

// The demo operator account. The real site stores a hashed password in MySQL.
function createDemoUser() {
  return { name: 'Demo Operator', phone: '01712-111222', email: 'operator@gokhamar.coop', password: 'operator123' };
}


/* ---------- 2. Making the first set of demo data ---------- */
function createDemoData() {
  const today = todayText();
  const deliveries = [];
  let nextId = 1;

  // Typical liters and fat % used to make the older deliveries.
  const liters = [12.5, 8, 15, 6.5, 10, 9.5];
  const fats   = [3.8, 4.2, 3.4, 4.6, 3.9, 4.0];

  // Past 3 days: morning and evening deliveries from 4 farmers each.
  for (let daysAgo = 3; daysAgo >= 1; daysAgo--) {
    ['morning', 'evening'].forEach((shift, shiftNumber) => {
      for (let k = 0; k < 4; k++) {
        const farmerIndex = (k + shiftNumber + (3 - daysAgo)) % 6;
        const qty = liters[farmerIndex] + (shiftNumber ? 0.5 : 0);
        const fat = fats[(farmerIndex + 4 - daysAgo) % 6];
        const price = calculatePrice(qty, fat);
        deliveries.push({
          id: nextId++, farmerId: FARMERS[farmerIndex].id, date: addDays(today, -daysAgo), shift,
          time: (shift === 'morning' ? '06:' : '17:') + padZero(10 + k * 7),
          qty, fat, rate: price.rate, amount: price.amount, status: 'accepted', reason: '', note: ''
        });
      }
    });
  }

  // Today: two accepted deliveries and one rejected (fat too low).
  const price1 = calculatePrice(12.5, 3.8);
  const price2 = calculatePrice(8, 4.2);
  deliveries.push({ id: nextId++, farmerId: 'F-001', date: today, shift: 'morning', time: '06:20', qty: 12.5, fat: 3.8, rate: price1.rate, amount: price1.amount, status: 'accepted', reason: '', note: '' });
  deliveries.push({ id: nextId++, farmerId: 'F-002', date: today, shift: 'morning', time: '06:35', qty: 8,    fat: 4.2, rate: price2.rate, amount: price2.amount, status: 'accepted', reason: '', note: '' });
  deliveries.push({ id: nextId++, farmerId: 'F-003', date: today, shift: 'morning', time: '06:50', qty: 15,   fat: 2.8, rate: null,         amount: 0,             status: 'rejected', reason: 'Low fat percentage', note: '' });

  // Orders from bulk buyers. status: paid -> dispatched -> received
  const orders = [
    { id: 'ORD-1003', buyer: 'City Sweets Ltd.',       qty: 60, pickup: today,            status: 'paid' },
    { id: 'ORD-1002', buyer: 'Green Valley Milk Co.',  qty: 25, pickup: addDays(today, 2), status: 'paid' },
    { id: 'ORD-1001', buyer: 'Dairy Fresh Processors', qty: 40, pickup: addDays(today, 1), status: 'paid' },
    { id: 'ORD-0999', buyer: 'Green Valley Milk Co.',  qty: 50, pickup: addDays(today, -1), status: 'received',
      dispatchedQty: 50, dispatchedDate: addDays(today, -1), note: '', receivedQty: 49.5, quality: 'Quality good' },
    { id: 'ORD-0998', buyer: 'Dairy Fresh Processors', qty: 80, pickup: addDays(today, -2), status: 'dispatched',
      dispatchedQty: 80, dispatchedDate: addDays(today, -2), note: 'Truck 1' }
  ];

  return { user: createDemoUser(), deliveries, history: createDemoHistory(), orders, advances: createDemoAdvances(), sheets: [] };
}

// Older deliveries: all 6 farmers, morning and evening, from 3 weeks back until 4 days ago.
// Payment sheets and reports use them. Stock does not (that milk was already sold).
function createDemoHistory() {
  const today = todayText();
  const daysSinceSaturday = (new Date(today + 'T00:00:00').getDay() + 1) % 7;
  const firstDay = -(daysSinceSaturday + 21);                 // the Saturday 3 weeks back
  const liters = [12.5, 8, 15, 6.5, 10, 9.5];
  const fats   = [3.8, 4.2, 3.4, 4.6, 3.9, 4.0];
  const reasons = ['Low fat percentage', 'Sour or spoiled', 'Adulterated'];
  const history = [];
  let nextId = 100000;

  for (let offset = firstDay; offset <= -4; offset++) {
    const dayNumber = offset - firstDay;
    ['morning', 'evening'].forEach((shift, shiftNumber) => {
      FARMERS.forEach((farmer, f) => {
        const qty = round1(liters[(f + dayNumber) % 6] + (dayNumber % 4) * 0.5 - (shiftNumber ? 0.5 : 0));
        const rejected = (dayNumber + f + shiftNumber) % 11 === 0;          // now and then milk is rejected
        const fat = rejected ? 2.8 : fats[(f * 2 + dayNumber + shiftNumber) % 6];
        const price = rejected ? null : calculatePrice(qty, fat);
        history.push({
          id: nextId++, farmerId: farmer.id, date: addDays(today, offset), shift,
          time: (shift === 'morning' ? '06:' : '17:') + padZero(10 + f * 6),
          qty, fat, rate: price ? price.rate : null, amount: price ? price.amount : 0,
          status: rejected ? 'rejected' : 'accepted', reason: rejected ? reasons[(dayNumber + f) % 3] : '', note: ''
        });
      });
    });
  }
  return history;
}

// One advance: Rahima Begum received Tk 1,000 at the start of last week. It is taken off her next paid sheet.
function createDemoAdvances() {
  return [{ id: 1, farmerId: 'F-002', amount: 1000, date: addDays(weekStartOf(todayText()), -7), recovered: false }];
}


/* ---------- 3. Saving and loading ----------
   Main place: localStorage (the browser's small notebook for this website).
   Backup place: window.name. Some browsers keep every local file separate when a
   page is opened by double-clicking it, so the backup lets the pages still share data. */
const STORAGE_KEY = 'gk_operator_prototype_v1';

function readBackup() {
  try {
    if (String(window.name).startsWith('GKP:')) return JSON.parse(window.name.slice(4));
  } catch (error) { /* ignore */ }
  return {};
}
function writeBackup(backup) {
  try {
    if (!window.name || String(window.name).startsWith('GKP:')) window.name = 'GKP:' + JSON.stringify(backup);
  } catch (error) { /* ignore */ }
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) { /* storage is blocked */ }
  return readBackup().data || null;
}
function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appData)); } catch (error) { /* storage is blocked */ }
  const backup = readBackup();
  backup.data = appData;
  writeBackup(backup);
}
function resetData() {                                // back to the first demo data
  try { localStorage.removeItem(STORAGE_KEY); } catch (error) { /* ignore */ }
  appData = createDemoData();
  saveData();
}

/* ---------- 4. Start: use the saved data, or make new demo data ---------- */
let appData = loadData() || createDemoData();
if (!appData.user) appData.user = createDemoUser();
// Data saved by an older version of the prototype may miss the newer parts:
if (!appData.history) appData.history = createDemoHistory();
if (!appData.advances) appData.advances = createDemoAdvances();
if (!appData.sheets) appData.sheets = [];
saveData();

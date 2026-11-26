/**
 * LABISCO BED & WINDOWS FASHION – AUTOMATED ORDER & CURTAIN-JOB WORKFLOW (Milestone 7)
 * -----------------------------------------------------------------------------------
 * Google Form → "Orders" sheet (ID, price, deposit, balance) → instant e-mail alert
 *             → bedsheet stock reduced automatically + low-stock warning
 *             → status changes timed (KPI: time to confirm)
 *             → 7 am "jobs today" reminder  +  8 pm daily sales summary
 *
 * Set-up (once):
 *   1. sheets.google.com → new sheet "Labisco Orders" → Extensions → Apps Script → paste this file → Save.
 *   2. Change OWNER_EMAIL below.
 *   3. Run createOrderForm (accept permissions), then run setup.
 *   4. Fill in the "Stock" tab with how many of each design/size you have.
 *   ⚠ PRICES are SAMPLE figures – replace them with the owner's real prices (same as website config.js).
 */

const OWNER_EMAIL = 'labisco.wbf@gmail.com';     // ← owner's e-mail
const BUSINESS = 'Labisco Bed & Windows Fashion';

// ---------- prices (SAMPLE – confirm with the owner) ----------
const SIZES = ['4 × 6', '5 × 6', '6 × 6', '7 × 7'];
const SET_PRICES = {
  'Bedsheet set (bedsheet + 2 pillowcases)': { '4 × 6': 180, '5 × 6': 220, '6 × 6': 260, '7 × 7': 320 },
  'Duvet set (duvet + bedsheet + 2 pillowcases)': { '4 × 6': 380, '5 × 6': 450, '6 × 6': 520, '7 × 7': 620 }
};
const DESIGNS = ['Floral Rose', 'Golden Diamond', 'Coastal Stripe', 'Soft Rose', 'Pink Dots', 'Other (write in notes)'];
const CURTAIN = {
  FABRIC_WIDTH_M: 2.8, ALLOWANCE_M: 0.3, RAIL_PER_M: 90, INSTALL_PER_WINDOW: 80, DEPOSIT_PCT: 60,
  FABRICS: { 'Printed fabric': 60, 'Jacquard / patterned': 75, 'Blackout': 80, 'Velvet with sheer lining': 120 },
  STYLES: { 'Eyelet (rings)': { fullness: 1.8, sew: 60 }, 'Pinch pleat': { fullness: 2.2, sew: 90 }, 'Rod pocket': { fullness: 1.6, sew: 50 } }
};
const SUMMARY_HOUR = 20, MORNING_HOUR = 7, LOW_STOCK = 2;

// ---------- form questions (titles must match the Form exactly) ----------
const Q = {
  type: 'Order type', name: 'Customer name', phone: 'WhatsApp number',
  design: 'Bedsheet design', set: 'Set', size: 'Bed size', qty: 'Quantity',
  widths: 'Window widths in cm (separate with commas, e.g. 150, 120, 200)', drop: 'Curtain height / drop in cm',
  fabric: 'Curtain fabric', style: 'Curtain style', rails: 'Rods / rails needed?', install: 'Installation needed?',
  area: 'Area / Ghana Post GPS address', due: 'Delivery or installation date', pay: 'Payment method',
  deposit: 'Amount paid now (GH₵)', channel: 'Order channel', notes: 'Notes'
};
const STATUSES = ['New', 'Confirmed', 'Measured', 'Deposit paid', 'Sewing', 'Ready', 'Delivered', 'Installed', 'Missed', 'Cancelled'];
const HEADERS = ['Order ID', 'Date', 'Time', 'Customer', 'Phone', 'Order type', 'Items', 'Qty', 'Total', 'Paid', 'Balance',
  'Payment', 'Channel', 'Area', 'Due date', 'Status', 'Confirmed at', 'Minutes to confirm', 'Completed on', 'Notes'];
const col = name => HEADERS.indexOf(name) + 1;

/** Run once after createOrderForm: Orders + Stock tabs, drop-downs and triggers. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Orders') || ss.insertSheet('Orders');
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0B1D3F').setFontColor('#F2B91E');
    sh.setFrozenRows(1);
  }
  sh.getRange(2, col('Status'), 2000, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  let stock = ss.getSheetByName('Stock');
  if (!stock) {
    stock = ss.insertSheet('Stock');
    stock.appendRow(['Design', 'Set', 'Size', 'In stock', 'Reorder at']);
    stock.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#0B1D3F').setFontColor('#F2B91E');
    DESIGNS.filter(d => !d.startsWith('Other')).forEach(d => Object.keys(SET_PRICES).forEach(s => SIZES.forEach(z => stock.appendRow([d, s, z, 0, LOW_STOCK]))));
    stock.setFrozenRows(1);
  }
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onFormSubmitHandler').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('onEditHandler').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('dailySummary').timeBased().atHour(SUMMARY_HOUR).everyDays(1).create();
  ScriptApp.newTrigger('morningJobs').timeBased().atHour(MORNING_HOUR).everyDays(1).create();
  ss.toast('Labisco workflow is set up. Fill in the Stock tab.');
}

/** Price a bedsheet line */
function priceBedsheet(set, size, qty) {
  const p = (SET_PRICES[set] || {})[size] || 0;
  return { unit: p, total: p * qty };
}

/** Estimate curtains – same formula as the website estimator (curtains.js) */
function estimateCurtains(widthsCm, dropCm, fabric, style, rails, install) {
  const perM = CURTAIN.FABRICS[fabric] || 0, st = CURTAIN.STYLES[style] || { fullness: 2, sew: 70 };
  const r1 = x => Math.ceil(x * 10) / 10;
  let metres = 0, total = 0;
  widthsCm.forEach(w => {
    const wM = w / 100 + CURTAIN.ALLOWANCE_M, dM = dropCm / 100 + CURTAIN.ALLOWANCE_M, need = wM * st.fullness;
    const m = dM <= CURTAIN.FABRIC_WIDTH_M ? r1(need) : r1(Math.ceil(need / 1.4) * dM);
    const panels = wM <= 1.5 ? 1 : 2;
    metres += m;
    total += Math.round(m * perM) + panels * st.sew + (rails ? Math.round(r1(wM) * CURTAIN.RAIL_PER_M) : 0) + (install ? CURTAIN.INSTALL_PER_WINDOW : 0);
  });
  return { metres: r1(metres), total, deposit: Math.round(total * CURTAIN.DEPOSIT_PCT / 100) };
}

/** New form response → order row, stock update, alert e-mail */
function onFormSubmitHandler(e) {
  const nv = e.namedValues, get = q => (nv[q] && nv[q][0] ? String(nv[q][0]).trim() : '');
  const type = get(Q.type) || 'Bedsheet order';
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Orders');
  const id = 'LBW-' + String(sh.getLastRow()).padStart(4, '0');
  const now = new Date(), tz = Session.getScriptTimeZone();
  let items, qty, total, warn = '';

  if (type.startsWith('Curtain')) {
    const widths = get(Q.widths).split(/[,;\s]+/).map(Number).filter(n => n > 0);
    if (!widths.length) return;
    const drop = Number(get(Q.drop)) || 250;
    const est = estimateCurtains(widths, drop, get(Q.fabric), get(Q.style), get(Q.rails) !== 'No', get(Q.install) !== 'No');
    items = `${widths.length} window(s) ${widths.join('/')} × ${drop} cm · ${get(Q.fabric)} · ${get(Q.style)} · ${est.metres} m`;
    qty = widths.length; total = est.total;
    warn = `Estimate only. Suggested deposit (${CURTAIN.DEPOSIT_PCT}%): GH₵${est.deposit}. After measuring, correct the Total if needed and set Status to "Measured".`;
  } else {
    qty = Math.max(1, parseInt(get(Q.qty), 10) || 1);
    const p = priceBedsheet(get(Q.set), get(Q.size), qty);
    items = `${get(Q.design)} · ${get(Q.set).split(' (')[0]} · ${get(Q.size)}`;
    total = p.total;
    const left = reduceStock(get(Q.design), get(Q.set), get(Q.size), qty);
    if (left !== null && left <= LOW_STOCK) warn = `⚠ Low stock: only ${left} left of ${items}. Reorder soon.`;
    if (left !== null && left < 0) warn = `⚠ NOT IN STOCK: ${items} is now at ${left}. Tell the customer before taking payment.`;
  }
  const paid = Number(get(Q.deposit)) || 0;
  sh.appendRow([id, Utilities.formatDate(now, tz, 'yyyy-MM-dd'), Utilities.formatDate(now, tz, 'HH:mm'), get(Q.name), "'" + get(Q.phone),
    type.startsWith('Curtain') ? 'Curtain job' : 'Bedsheet', items, qty, total, paid, total - paid,
    get(Q.pay), get(Q.channel) || 'Online form', get(Q.area), normDate_(get(Q.due)), 'New', '', '', '', get(Q.notes)]);

  const phone = get(Q.phone).replace(/\D/g, '').replace(/^233/, '').replace(/^0/, '');
  const wa = 'https://wa.me/233' + phone + '?text=' + encodeURIComponent(type.startsWith('Curtain')
    ? `Hello ${get(Q.name)}, thank you for choosing Labisco. Your curtain request is ${id}. Estimated total GH₵${total}. When can we come to measure?`
    : `Hello ${get(Q.name)}, thank you for your Labisco order ${id}: ${items} × ${qty}. Total GH₵${total}. We will deliver on ${get(Q.due) || 'the agreed day'}.`);
  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: `${type.startsWith('Curtain') ? '🪟 Curtain job' : '🛏 New order'} ${id} – GH₵${total} – ${get(Q.name)}`,
    htmlBody: `<h2 style="color:#0B1D3F">${type} ${id}</h2>
      <p><b>${get(Q.name)}</b> · ${get(Q.phone)} · ${get(Q.area)}</p>
      <p>${items} × ${qty}<br><b>Total: GH₵${total}</b> · Paid: GH₵${paid} · Balance: GH₵${total - paid}</p>
      <p>Due: ${get(Q.due) || '—'} · Payment: ${get(Q.pay)} · Channel: ${get(Q.channel) || 'Online form'}</p>
      ${warn ? `<p style="color:#B3261E"><b>${warn}</b></p>` : ''}
      <p><a href="${wa}">Reply to the customer on WhatsApp</a>, then set Status to <b>Confirmed</b> in the Orders sheet.</p>`
  });
}

/** Form dates arrive in the Sheet's locale (e.g. 12/1/2026); store them as yyyy-MM-dd */
function normDate_(s) {
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s); return isNaN(d) ? s : Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

/** Reduce bedsheet stock; returns what is left, or null if the item is not on the Stock tab */
function reduceStock(design, set, size, qty) {
  const st = SpreadsheetApp.getActive().getSheetByName('Stock'); if (!st) return null;
  const v = st.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if (v[i][0] === design && v[i][1] === set && v[i][2] === size) {
      const left = (Number(v[i][3]) || 0) - qty; st.getRange(i + 1, 4).setValue(left); return left;
    }
  }
  return null;
}

/** Status / payment edits: time the confirmation, recalc balance, stamp completion date */
function onEditHandler(e) {
  const r = e.range, sh = r.getSheet(); if (sh.getName() !== 'Orders' || r.getRow() < 2) return;
  const row = r.getRow(), c = r.getColumn(), now = new Date();
  if (c === col('Paid') || c === col('Total')) {
    sh.getRange(row, col('Balance')).setValue((Number(sh.getRange(row, col('Total')).getValue()) || 0) - (Number(sh.getRange(row, col('Paid')).getValue()) || 0));
  }
  if (c !== col('Status')) return;
  const v = String(e.value);
  if (v === 'Confirmed' && !sh.getRange(row, col('Confirmed at')).getValue()) {
    sh.getRange(row, col('Confirmed at')).setValue(now);
    const placed = new Date(sh.getRange(row, col('Date')).getDisplayValue() + 'T' + sh.getRange(row, col('Time')).getDisplayValue() + ':00');
    if (!isNaN(placed)) sh.getRange(row, col('Minutes to confirm')).setValue(Math.round((now - placed) / 60000));
  }
  if (['Delivered', 'Installed'].includes(v)) sh.getRange(row, col('Completed on')).setValue(Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyy-MM-dd'));
}

function rows_() {
  const data = SpreadsheetApp.getActive().getSheetByName('Orders').getDataRange().getDisplayValues(); const h = data.shift();
  return data.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const isLive_ = r => !['Missed', 'Cancelled'].includes(r['Status']);
const isOpen_ = r => isLive_(r) && !['Delivered', 'Installed'].includes(r['Status']);
const money_ = n => 'GH₵' + Math.round(n).toLocaleString();

/** 7 am: what must happen today and tomorrow */
function morningJobs() {
  const tz = Session.getScriptTimeZone(), today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const tomorrow = Utilities.formatDate(new Date(Date.now() + 864e5), tz, 'yyyy-MM-dd');
  const open = rows_().filter(isOpen_);
  const line = r => `${r['Order ID']} · ${r['Customer']} · ${r['Items']} · ${r['Area']} · balance ${money_(Number(r['Balance']) || 0)}`;
  const due = open.filter(r => r['Due date'] === today), next = open.filter(r => r['Due date'] === tomorrow);
  const late = open.filter(r => r['Due date'] && r['Due date'] < today);
  if (!due.length && !next.length && !late.length) return;
  MailApp.sendEmail({ to: OWNER_EMAIL, subject: `☀ Labisco jobs – ${today}: ${due.length} today, ${late.length} overdue`,
    htmlBody: `<h2 style="color:#0B1D3F">Jobs for ${today}</h2><p><b>Due today</b><br>${due.map(line).join('<br>') || 'None'}</p>
      <p><b>Due tomorrow</b><br>${next.map(line).join('<br>') || 'None'}</p><p style="color:#B3261E"><b>Overdue</b><br>${late.map(line).join('<br>') || 'None'}</p>` });
}

/** 8 pm: sales, orders by type, pending, missed, balances, low stock */
function dailySummary() {
  const tz = Session.getScriptTimeZone(), today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const all = rows_(), day = all.filter(r => r['Date'] === today), live = day.filter(isLive_);
  const sum = (a, k) => a.reduce((t, r) => t + (Number(r[k]) || 0), 0);
  const conf = live.map(r => Number(r['Minutes to confirm'])).filter(n => n > 0);
  const owed = all.filter(r => isLive_(r) && Number(r['Balance']) > 0);
  const stock = SpreadsheetApp.getActive().getSheetByName('Stock');
  const low = stock ? stock.getDataRange().getValues().slice(1).filter(s => Number(s[3]) <= Number(s[4] || LOW_STOCK)).map(s => `${s[0]} · ${String(s[1]).split(' (')[0]} · ${s[2]}: ${s[3]}`) : [];
  MailApp.sendEmail({ to: OWNER_EMAIL, subject: `📊 Labisco daily summary – ${today} – ${money_(sum(live, 'Total'))}`,
    htmlBody: `<h2 style="color:#0B1D3F">Daily summary – ${today}</h2>
      <p><b>Orders:</b> ${live.length} (bedsheets ${live.filter(r => r['Order type'] === 'Bedsheet').length}, curtain jobs ${live.filter(r => r['Order type'] === 'Curtain job').length})
      · <b>Value:</b> ${money_(sum(live, 'Total'))} · <b>Money received today:</b> ${money_(sum(live, 'Paid'))}</p>
      <p><b>Average time to confirm:</b> ${conf.length ? Math.round(conf.reduce((a, b) => a + b, 0) / conf.length) + ' min' : '—'}
      · <b>Missed today:</b> ${day.filter(r => r['Status'] === 'Missed').length}</p>
      <p><b>Still waiting for a reply:</b><br>${day.filter(r => r['Status'] === 'New').map(r => r['Order ID'] + ' ' + r['Customer']).join('<br>') || 'None'}</p>
      <p><b>Customers who still owe (${owed.length}): ${money_(sum(owed, 'Balance'))}</b><br>${owed.slice(0, 15).map(r => `${r['Order ID']} ${r['Customer']}: ${money_(Number(r['Balance']))}`).join('<br>')}</p>
      <p style="color:#B3261E"><b>Low stock</b><br>${low.join('<br>') || 'None'}</p>` });
}

/** Builds the Google Form with sections and links it to this Sheet. Run once, then run setup. */
function createOrderForm() {
  const ss = SpreadsheetApp.getActive();
  const f = FormApp.create('Labisco – Order & Curtain Request');
  f.setDescription('Labisco Bed & Windows Fashion · Lashibi, off Community 19 Junction. Order bedsheets or request curtains. We reply on WhatsApp. Your details are used only for your order (Data Protection Act, 2012 – Act 843).');
  f.addTextItem().setTitle(Q.name).setRequired(true);
  f.addTextItem().setTitle(Q.phone).setRequired(true);
  const typeQ = f.addMultipleChoiceItem().setTitle(Q.type).setRequired(true);
  const pBed = f.addPageBreakItem().setTitle('Bedsheet order');
  f.addListItem().setTitle(Q.design).setChoiceValues(DESIGNS).setRequired(true);
  f.addListItem().setTitle(Q.set).setChoiceValues(Object.keys(SET_PRICES)).setRequired(true);
  f.addListItem().setTitle(Q.size).setChoiceValues(SIZES).setRequired(true);
  f.addTextItem().setTitle(Q.qty).setValidation(FormApp.createTextValidation().requireWholeNumber().build()).setRequired(true);
  const pCur = f.addPageBreakItem().setTitle('Curtain request');
  f.addTextItem().setTitle(Q.widths).setRequired(true);
  f.addTextItem().setTitle(Q.drop).setHelpText('From the rod down to the sill or floor').setValidation(FormApp.createTextValidation().requireNumber().build());
  f.addMultipleChoiceItem().setTitle(Q.fabric).setChoiceValues(Object.keys(CURTAIN.FABRICS)).setRequired(true);
  f.addMultipleChoiceItem().setTitle(Q.style).setChoiceValues(Object.keys(CURTAIN.STYLES)).setRequired(true);
  f.addMultipleChoiceItem().setTitle(Q.rails).setChoiceValues(['Yes', 'No']);
  f.addMultipleChoiceItem().setTitle(Q.install).setChoiceValues(['Yes', 'No']);
  const pEnd = f.addPageBreakItem().setTitle('Delivery and payment');
  f.addTextItem().setTitle(Q.area);
  f.addDateItem().setTitle(Q.due);
  f.addMultipleChoiceItem().setTitle(Q.pay).setChoiceValues(['Mobile Money', 'Cash', 'Bank transfer']);
  f.addTextItem().setTitle(Q.deposit).setHelpText('Staff only. Leave empty if nothing has been paid yet.');
  f.addMultipleChoiceItem().setTitle(Q.channel).setHelpText('Customers: leave as "Online form". Staff: choose how the order came in.')
    .setChoiceValues(['Online form', 'Website (WhatsApp)', 'WhatsApp', 'Phone call', 'Walk-in', 'Instagram / TikTok / Facebook']);
  f.addParagraphTextItem().setTitle(Q.notes);
  typeQ.setChoices([typeQ.createChoice('Bedsheet order', pBed), typeQ.createChoice('Curtain job', pCur)]);
  pCur.setGoToPage(pEnd);   // finishing the bedsheet page jumps past the curtain section
  f.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  Logger.log('Customer link: ' + f.getPublishedUrl());
  Logger.log('Edit link: ' + f.getEditUrl());
}

/** Tests without the form: Run → testBedsheet / testCurtain */
function testBedsheet() {
  const nv = {}, s = (q, v) => nv[q] = [String(v)];
  s(Q.type, 'Bedsheet order'); s(Q.name, 'Test Customer'); s(Q.phone, '0240000000'); s(Q.design, 'Floral Rose');
  s(Q.set, Object.keys(SET_PRICES)[0]); s(Q.size, '6 × 6'); s(Q.qty, 2); s(Q.area, 'Lashibi'); s(Q.pay, 'Mobile Money'); s(Q.channel, 'Online form');
  onFormSubmitHandler({ namedValues: nv });     // expected total: 2 × 260 = GH₵520
}
function testCurtain() {
  const nv = {}, s = (q, v) => nv[q] = [String(v)];
  s(Q.type, 'Curtain job'); s(Q.name, 'Test Curtain'); s(Q.phone, '0240000001'); s(Q.widths, '150'); s(Q.drop, 220);
  s(Q.fabric, 'Printed fabric'); s(Q.style, 'Eyelet (rings)'); s(Q.rails, 'Yes'); s(Q.install, 'Yes'); s(Q.channel, 'WhatsApp');
  onFormSubmitHandler({ namedValues: nv });     // expected total: GH₵560 (same as the website estimator)
}

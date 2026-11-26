/* Owner KPI dashboard (Milestone 9): reads the "Orders" Google Sheet published as CSV */
(function () {
  const C = window.LBW, esc = C.esc, $ = id => document.getElementById(id);
  const TARGET = { confirmMin: 15, missedWeek: 2, formShare: 30, onTime: 90 };   // KPI targets from Milestone 4
  let charts = [];

  function parseCSV(t) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    const h = rows.shift().map(s => s.trim());
    return rows.filter(r => r.some(x => x)).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])));
  }
  const day = off => { const d = new Date(Date.now() - off * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  // Example orders so the page works before the Sheet is connected
  function sample() {
    let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280, pick = a => a[Math.floor(rnd() * a.length)];
    const names = ['Akosua M.', 'Kofi A.', 'Ama D.', 'Yaw B.', 'Efua K.', 'Kwame O.', 'Abena S.', 'Esi T.', 'Nana A.', 'Adwoa F.'];
    const areas = ['Lashibi', 'Sakumono', 'Comm. 18', 'Comm. 19', 'Spintex', 'Nungua', 'Tema Comm. 25'];
    const ch = ['Website (WhatsApp)', 'Online form', 'WhatsApp', 'WhatsApp', 'Walk-in', 'Phone call'];
    const designs = C.DESIGNS.map(d => d.name), w = [5, 3, 2, 3, 2];
    const out = []; let n = 1;
    for (let d = 30; d >= 0; d--) {
      const k = 1 + Math.floor(rnd() * (d < 7 ? 5 : 4));
      for (let i = 0; i < k; i++) {
        const curtain = rnd() < 0.28, date = day(d);
        let items, total, qty;
        if (curtain) { qty = 1 + Math.floor(rnd() * 4); total = qty * (450 + Math.floor(rnd() * 500)); items = `${qty} window(s) · ${pick(['Blackout', 'Printed fabric', 'Jacquard / patterned', 'Velvet with sheer lining'])}`; }
        else { let r = rnd() * 15, j = 0; while (r > w[j]) { r -= w[j]; j++; } const set = rnd() < 0.7 ? 'sheet' : 'duvet', size = pick(['5x6', '6x6', '6x6', '7x7']);
          qty = 1 + (rnd() < 0.2); total = qty * C.price(set, size); items = `${designs[j]} · ${set === 'sheet' ? 'Bedsheet set' : 'Duvet set'} · ${size.replace('x', ' × ')}`; }
        const age = d;
        let status = curtain ? (age > 10 ? 'Installed' : age > 6 ? 'Ready' : age > 3 ? 'Sewing' : age > 0 ? 'Deposit paid' : 'New') : (age > 1 ? 'Delivered' : age > 0 ? 'Confirmed' : 'New');
        if (rnd() < 0.05) status = 'Missed';
        if (d === 0 && i === k - 1) status = 'New';
        const paid = status === 'New' || status === 'Missed' ? 0 : curtain ? (['Installed'].includes(status) ? (rnd() < 0.8 ? total : Math.round(total * 0.6)) : Math.round(total * 0.6)) : (rnd() < 0.9 ? total : 0);
        const due = curtain ? day(d - 10 - Math.floor(rnd() * 4)) : day(d - 1);
        const completed = ['Installed', 'Delivered'].includes(status) ? day(Math.max(0, d - (curtain ? 10 + Math.floor(rnd() * 6) : 1))) : '';
        out.push({ 'Order ID': 'LBW-' + String(n++).padStart(4, '0'), Date: date, Time: `${8 + Math.floor(rnd() * 10)}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`,
          Customer: pick(names), 'Order type': curtain ? 'Curtain job' : 'Bedsheet', Items: items, Qty: qty, Total: total, Paid: paid, Balance: total - paid,
          Channel: pick(ch), Area: pick(areas), 'Due date': due, Status: status, 'Minutes to confirm': status === 'New' || status === 'Missed' ? '' : 4 + Math.floor(rnd() * 26), 'Completed on': completed });
      }
    }
    return out;
  }

  const num = v => Number(String(v).replace(/[^\d.-]/g, '')) || 0;
  const inRange = (r, from, to) => r.Date >= day(from) && r.Date <= day(to);
  const ok = r => !['Missed', 'Cancelled'].includes(r.Status);
  const done = r => ['Delivered', 'Installed'].includes(r.Status);
  function kpi(l, v, s, cls, tgt, state) { return `<div class="kpi ${state || ''}"><span class="l">${l}</span><span class="v">${v}</span>${s ? `<span class="s ${cls || ''}">${s}</span>` : ''}${tgt ? `<span class="tgt">${tgt}</span>` : ''}</div>`; }

  function render(rows) {
    const wk = rows.filter(r => inRange(r, 6, 0)), lwk = rows.filter(r => inRange(r, 13, 7));
    const wkOk = wk.filter(ok), lwkOk = lwk.filter(ok), sales = a => a.reduce((t, r) => t + num(r.Total), 0);
    const today = rows.filter(r => r.Date === day(0) && ok(r));
    const pct = (a, b) => b ? Math.round((a - b) / b * 100) : 0, salesCh = pct(sales(wkOk), sales(lwkOk));
    const conf = wkOk.map(r => num(r['Minutes to confirm'])).filter(n => n > 0);
    const avgConf = conf.length ? Math.round(conf.reduce((a, b) => a + b, 0) / conf.length) : null;
    const missed = wk.filter(r => r.Status === 'Missed').length;
    const online = wkOk.length ? Math.round(wkOk.filter(r => /Online form|Website/.test(r.Channel)).length / wkOk.length * 100) : 0;
    const jobsDone = rows.filter(r => r['Order type'] === 'Curtain job' && done(r) && r['Completed on'] && r['Completed on'] >= day(29));
    const onTime = jobsDone.length ? Math.round(jobsDone.filter(r => !r['Due date'] || r['Completed on'] <= r['Due date']).length / jobsDone.length * 100) : null;
    const owe = rows.filter(r => ok(r) && num(r.Balance) > 0);
    const openJobs = rows.filter(r => r['Order type'] === 'Curtain job' && ok(r) && !done(r));
    const arrow = n => (n >= 0 ? '▲ ' : '▼ ') + Math.abs(n) + '% vs last week';
    $('kpis').innerHTML =
      kpi('Orders today', today.length, C.money(sales(today)) + ' value') +
      kpi('Sales this week', C.money(sales(wkOk)), arrow(salesCh), salesCh >= 0 ? 'up' : 'down') +
      kpi('Average time to reply', avgConf == null ? '—' : avgConf + ' min', '', '', 'Target: under ' + TARGET.confirmMin + ' min', avgConf != null && avgConf <= TARGET.confirmMin ? 'good' : 'bad') +
      kpi('Missed enquiries this week', missed, '', '', 'Target: ' + TARGET.missedWeek + ' or fewer', missed <= TARGET.missedWeek ? 'good' : 'bad') +
      kpi('Orders via website / form', online + '%', '', '', 'Target: ' + TARGET.formShare + '% or more', online >= TARGET.formShare ? 'good' : 'bad') +
      kpi('Curtain jobs on time (30 days)', onTime == null ? '—' : onTime + '%', jobsDone.length + ' jobs completed', '', 'Target: ' + TARGET.onTime + '% or more', onTime != null && onTime >= TARGET.onTime ? 'good' : 'bad') +
      kpi('Open curtain jobs', openJobs.length, openJobs.filter(r => r['Due date'] && r['Due date'] < day(0)).length + ' overdue', 'down') +
      kpi('Money still owed', C.money(owe.reduce((t, r) => t + num(r.Balance), 0)), owe.length + ' customers');

    charts.forEach(c => c.destroy()); charts = [];
    if (window.Chart) {
      const labels = [...Array(14)].map((_, i) => day(13 - i)), ink = '#18213A';
      const by = t => labels.map(d => sales(rows.filter(r => r.Date === d && ok(r) && r['Order type'] === t)));
      charts.push(new Chart($('cSales'), { type: 'bar', data: { labels: labels.map(d => d.slice(8) + '/' + d.slice(5, 7)), datasets: [
        { label: 'Bedsheets', data: by('Bedsheet'), backgroundColor: '#0B1D3F', borderRadius: 3 }, { label: 'Curtain jobs', data: by('Curtain job'), backgroundColor: '#F2B91E', borderRadius: 3 }] },
        options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: ink } } }, scales: { x: { stacked: true, ticks: { color: ink }, grid: { display: false } }, y: { stacked: true, ticks: { color: ink }, grid: { color: '#ECE7DC' } } } } }));
      const dz = {}; rows.filter(r => r['Order type'] === 'Bedsheet' && ok(r) && r.Date >= day(29)).forEach(r => { const k = String(r.Items).split(' · ')[0]; dz[k] = (dz[k] || 0) + num(r.Qty); });
      const top = Object.entries(dz).sort((a, b) => b[1] - a[1]).slice(0, 6);
      charts.push(new Chart($('cDesigns'), { type: 'bar', data: { labels: top.map(x => x[0]), datasets: [{ label: 'Sets sold', data: top.map(x => x[1]), backgroundColor: '#13295A', borderRadius: 4 }] },
        options: { indexAxis: 'y', maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: ink, precision: 0 }, grid: { color: '#ECE7DC' } }, y: { ticks: { color: ink }, grid: { display: false } } } } }));
    }
    const soon = rows.filter(r => ok(r) && !done(r) && r['Due date'] && r['Due date'] <= day(-7)).sort((a, b) => a['Due date'] < b['Due date'] ? -1 : 1).slice(0, 10);
    $('jobs').innerHTML = soon.length ? soon.map(r => `<tr><td class="${r['Due date'] < day(0) ? 'late' : ''}">${esc(r['Due date'])}${r['Due date'] < day(0) ? ' · late' : ''}</td><td><b>${esc(r['Order ID'])}</b><br><span class="hint">${esc(r['Order type'])}</span></td><td>${esc(r.Customer)}<br><span class="hint">${esc(r.Area)}</span></td><td>${esc(r.Status)}</td><td class="n">${C.money(num(r.Balance))}</td></tr>`).join('') : '<tr><td colspan="5" class="hint">Nothing due this week.</td></tr>';
    $('owe').innerHTML = owe.length ? owe.sort((a, b) => num(b.Balance) - num(a.Balance)).slice(0, 10).map(r => `<tr><td><b>${esc(r['Order ID'])}</b></td><td>${esc(r.Customer)}</td><td class="n">${C.money(num(r.Balance))}</td></tr>`).join('') : '<tr><td colspan="3" class="hint">Nobody owes money.</td></tr>';
    $('updated').textContent = 'Updated ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  async function load() {
    if (!C.SHEET_CSV_URL) { $('sampleNote').hidden = false; return render(sample()); }
    try {
      const r = await fetch(C.SHEET_CSV_URL + (C.SHEET_CSV_URL.includes('?') ? '&' : '?') + 't=' + Date.now());
      if (!r.ok) throw new Error(r.status);
      $('sampleNote').hidden = true; render(parseCSV(await r.text()));
    } catch (e) { $('sampleNote').hidden = false; $('sampleNote').innerHTML = '<b>Could not load the Google Sheet.</b> Check SHEET_CSV_URL in config.js. Showing sample data.'; render(sample()); }
  }
  $('reload').addEventListener('click', load);
  load(); setInterval(load, 5 * 60 * 1000);
})();

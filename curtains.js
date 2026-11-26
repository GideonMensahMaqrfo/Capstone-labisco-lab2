/* Curtain estimator: window sizes + fabric + style → metres, cost breakdown, deposit → WhatsApp booking */
(function () {
  const C = window.LBW, K = C.CURTAIN, esc = C.esc, $ = id => document.getElementById(id);
  const st = { fabric: 'printed', style: K.STYLES[0].id, wins: [{ w: 150, h: 220 }] };
  const r1 = x => Math.ceil(x * 10) / 10;               // round up to 0.1 m

  /** Estimate one window. width/height in cm. Returns metres of fabric and costs. */
  function estimateWindow(win, fabric, style, opts) {
    const wM = win.w / 100 + K.ALLOWANCE_M, dM = win.h / 100 + K.ALLOWANCE_M;
    const finishedWidth = wM * style.fullness;           // fabric width needed across the window
    let metres, tall = false;
    if (dM <= K.FABRIC_WIDTH_M) metres = r1(finishedWidth);            // wide-width fabric turned sideways: buy the width
    else { tall = true; metres = r1(Math.ceil(finishedWidth / 1.4) * dM); } // standard 1.4 m fabric: buy drops
    const panels = wM <= 1.5 ? 1 : 2;
    const fab = Math.round(metres * fabric.perM), sew = panels * style.sewPerPanel;
    const rail = opts.rails ? Math.round(r1(wM) * K.RAIL_PER_M) : 0, inst = opts.install ? K.INSTALL_PER_WINDOW : 0;
    return { metres, panels, fab, sew, rail, inst, total: fab + sew + rail + inst, tall };
  }
  function estimate(wins, fabricId, styleId, opts) {
    const fabric = K.FABRICS.find(f => f.id === fabricId), style = K.STYLES.find(s => s.id === styleId);
    const per = wins.filter(w => w.w > 0 && w.h > 0).map(w => estimateWindow(w, fabric, style, opts));
    const sum = k => per.reduce((t, p) => t + p[k], 0);
    const total = sum('total') + K.MEASURE_VISIT;
    const deposit = Math.round(total * K.DEPOSIT_PCT / 100);
    return { per, fabric, style, metres: r1(sum('metres')), fab: sum('fab'), sew: sum('sew'), rail: sum('rail'), inst: sum('inst'), total, deposit, balance: total - deposit };
  }
  window.LBW.estimateCurtains = estimate;   // used by tests

  function drawWins() {
    $('wins').innerHTML = st.wins.map((w, i) => `
      <div class="win"><span class="n">${i + 1}</span>
        <label class="f">Width (cm)<input class="in" type="number" inputmode="numeric" min="30" max="1200" data-i="${i}" data-k="w" value="${w.w || ''}"></label>
        <label class="f">Height / drop (cm)<input class="in" type="number" inputmode="numeric" min="30" max="600" data-i="${i}" data-k="h" value="${w.h || ''}"></label>
        ${st.wins.length > 1 ? `<button type="button" class="x rm" data-rm="${i}">Remove</button>` : '<span></span>'}</div>`).join('');
  }
  function drawOpts() {
    $('fabSeg').innerHTML = K.FABRICS.map(f => `<button type="button" data-fab="${f.id}" aria-pressed="${f.id === st.fabric}"><img src="curtain-${f.id}.jpg" alt="" width="150" height="150"><span>${esc(f.name)}<small>${C.money(f.perM)}/m</small></span></button>`).join('');
    $('styleSeg').innerHTML = K.STYLES.map(s => `<button type="button" data-style="${s.id}" aria-pressed="${s.id === st.style}">${esc(s.name)}</button>`).join('');
    $('fabNote').textContent = K.FABRICS.find(f => f.id === st.fabric).note;
  }
  function calc() {
    const o = estimate(st.wins, st.fabric, st.style, { rails: $('rails').checked, install: $('install').checked });
    $('perWin').innerHTML = o.per.length ? o.per.map((p, i) => `<div class="row"><span>Window ${i + 1}: ${p.metres} m · ${p.panels} panel${p.panels > 1 ? 's' : ''}${p.tall ? ' *' : ''}</span><span>${C.money(p.total)}</span></div>`).join('') +
      (o.per.some(p => p.tall) ? '<span class="hint">* Tall window: we confirm fabric on measuring.</span>' : '') : '<span class="hint">Enter the width and height of at least one window.</span>';
    $('eFab').textContent = `${o.metres} m · ${C.money(o.fab)}`; $('eSew').textContent = C.money(o.sew);
    $('eRail').textContent = C.money(o.rail); $('rRail').hidden = !o.rail;
    $('eInst').textContent = C.money(o.inst); $('rInst').hidden = !o.inst;
    $('eMeas').textContent = K.MEASURE_VISIT ? C.money(K.MEASURE_VISIT) : 'Free';
    $('eTot').textContent = C.money(o.total);
    $('eDep').innerHTML = `Deposit to start sewing (${K.DEPOSIT_PCT}%): <b>${C.money(o.deposit)}</b> · Balance on installation: <b>${C.money(o.balance)}</b>`;
    return o;
  }
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.k) { st.wins[+t.dataset.i][t.dataset.k] = Math.max(0, Number(t.value) || 0); calc(); } });
  document.addEventListener('change', e => { if (e.target.type === 'checkbox') calc(); });
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-fab]'); if (f) { st.fabric = f.dataset.fab; drawOpts(); calc(); return; }
    const s = e.target.closest('[data-style]'); if (s) { st.style = s.dataset.style; drawOpts(); calc(); return; }
    const r = e.target.closest('[data-rm]'); if (r) { st.wins.splice(+r.dataset.rm, 1); drawWins(); calc(); }
  });
  $('addWin').onclick = () => { if (st.wins.length < 12) { st.wins.push({ w: 0, h: 0 }); drawWins(); calc(); const ins = document.querySelectorAll('#wins input'); ins[ins.length - 2].focus(); } };
  $('book').onclick = () => {
    const o = calc(), v = id => $(id).value.trim();
    if (!o.per.length) { $('cerr').textContent = 'Enter the size of at least one window.'; return; }
    if (!v('cname') || !v('cphone')) { $('cerr').textContent = 'Please enter your name and WhatsApp number.'; $('cname').focus(); return; }
    $('cerr').textContent = '';
    const msg = ['Hello Labisco, I would like curtains. Please book a measuring visit.',
      `Fabric: ${o.fabric.name} · Style: ${o.style.name}`,
      ...st.wins.filter(w => w.w > 0 && w.h > 0).map((w, i) => `• Window ${i + 1}: ${w.w} cm wide × ${w.h} cm high`),
      `Rods/rails: ${$('rails').checked ? 'yes' : 'no'} · Installation: ${$('install').checked ? 'yes' : 'no'}`,
      `ONLINE ESTIMATE: ${C.money(o.total)} (deposit ${C.money(o.deposit)})`, '',
      `Name: ${v('cname')}`, `Phone: ${v('cphone')}`, v('carea') ? `Area: ${v('carea')}` : null,
      v('croom') ? `Room(s): ${v('croom')}` : null, v('cdate') ? `Preferred visit day: ${v('cdate')}` : null
    ].filter(x => x !== null).join('\n');
    location.href = C.wa(msg);
  };
  drawWins(); drawOpts(); calc();
})();

/* Bedsheet order builder: design + set + size + qty → order lines → WhatsApp message */
(function () {
  const C = window.LBW, esc = C.esc, $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const st = { design: C.DESIGNS.some(d => d.id === q.get('design')) ? q.get('design') : C.DESIGNS[0].id, set: C.SETS[0].id, size: C.SIZES[1].id, qty: 1 };
  const lines = [];

  function firstFreeSize() { const z = C.SIZES.find(z => !C.soldOut(st.design, z.id)); return z ? z.id : null; }
  function drawPick() {
    $('picker').innerHTML = C.DESIGNS.map(d => `<button type="button" class="pick" data-id="${d.id}" aria-pressed="${d.id === st.design}"><img src="${d.img}" alt="" width="150" height="150" loading="lazy"><span>${esc(d.name)}</span></button>`).join('');
    $('setSeg').innerHTML = C.SETS.map(s => `<button type="button" data-set="${s.id}" aria-pressed="${s.id === st.set}">${esc(s.name)} <small style="opacity:.75">· ${esc(s.note)}</small></button>`).join('');
    if (C.soldOut(st.design, st.size)) st.size = firstFreeSize();
    $('sizeSeg').innerHTML = C.SIZES.map(z => { const so = C.soldOut(st.design, z.id);
      return `<button type="button" data-size="${z.id}" aria-pressed="${z.id === st.size}" ${so ? 'disabled title="Sold out"' : ''}>${esc(z.name)}${so ? ' – sold out' : ''}</button>`; }).join('');
    $('qOut').textContent = st.qty;
    $('linePrice').textContent = st.size ? `${st.qty} × ${C.money(C.price(st.set, st.size))} = ${C.money(st.qty * C.price(st.set, st.size))}` : 'Sold out in all sizes';
    $('addBtn').disabled = !st.size;
  }
  const total = () => lines.reduce((t, l) => t + l.qty * l.price, 0);
  function drawSum() {
    $('lines').innerHTML = lines.length ? lines.map((l, i) => { const d = C.DESIGNS.find(x => x.id === l.design);
      return `<div class="lineitem"><img src="${d.img}" alt=""><div><b>${l.qty} × ${esc(d.name)}</b><small>${esc(l.setName)} · ${esc(l.sizeName)}</small><button class="x" type="button" data-rm="${i}">Remove</button></div><span>${C.money(l.qty * l.price)}</span></div>`; }).join('')
      : '<span class="hint">Nothing added yet. Choose a design and tap “Add to order”.</span>';
    $('tot').textContent = C.money(total());
  }
  window.LBW.addLine = (design, set, size, qty) => { Object.assign(st, { design, set, size, qty }); add(); return { lines, total: total() }; }; // used by tests

  function add() {
    if (!st.size) return;
    const s = C.SETS.find(x => x.id === st.set), z = C.SIZES.find(x => x.id === st.size);
    const same = lines.find(l => l.design === st.design && l.set === st.set && l.size === st.size);
    if (same) same.qty = Math.min(20, same.qty + st.qty);
    else lines.push({ design: st.design, set: st.set, size: st.size, qty: st.qty, price: s.prices[st.size], setName: s.name, sizeName: z.name });
    st.qty = 1; $('err').textContent = ''; drawSum(); drawPick();
  }
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-id]'); if (p && p.closest('#picker')) { st.design = p.dataset.id; drawPick(); return; }
    const s = e.target.closest('[data-set]'); if (s) { st.set = s.dataset.set; drawPick(); return; }
    const z = e.target.closest('[data-size]'); if (z && !z.disabled) { st.size = z.dataset.size; drawPick(); return; }
    const r = e.target.closest('[data-rm]'); if (r) { lines.splice(Number(r.dataset.rm), 1); drawSum(); }
  });
  $('qMinus').onclick = () => { st.qty = Math.max(1, st.qty - 1); drawPick(); };
  $('qPlus').onclick = () => { st.qty = Math.min(20, st.qty + 1); drawPick(); };
  $('addBtn').onclick = add;
  $('send').onclick = () => {
    const v = id => $(id).value.trim();
    if (!lines.length) { $('err').textContent = 'Add at least one bedsheet set first.'; return; }
    if (!v('oname') || !v('ophone')) { $('err').textContent = 'Please enter your name and WhatsApp number.'; $('oname').focus(); return; }
    $('err').textContent = '';
    const msg = ['Hello Labisco, I would like to order:',
      ...lines.map(l => `• ${l.qty} × ${C.DESIGNS.find(d => d.id === l.design).name} – ${l.setName}, ${l.sizeName} = ${C.money(l.qty * l.price)}`),
      `TOTAL: ${C.money(total())}`, '',
      `Name: ${v('oname')}`, `Phone: ${v('ophone')}`, `${v('omode')}${v('oarea') ? ' – ' + v('oarea') : ''}`,
      v('odate') ? `Preferred day: ${v('odate')}` : null, `Payment: ${v('opay')}`, `Heard about us: ${v('osrc')}`
    ].filter(x => x !== null).join('\n');
    location.href = C.wa(msg);
  };
  if (C.ORDER_FORM_URL) { $('formLink').href = C.ORDER_FORM_URL; $('formLink').hidden = false; }
  drawPick(); drawSum();
})();

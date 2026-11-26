/* Shared header, footer and helpers for every page */
(function () {
  const C = window.LBW;
  const intl = n => '233' + String(n).replace(/\D/g, '').replace(/^233/, '').replace(/^0/, '');
  C.wa = (text, n) => 'https://wa.me/' + intl(n || C.WHATSAPP[0]) + (text ? '?text=' + encodeURIComponent(text) : '');
  C.money = v => 'GH₵' + Number(v || 0).toLocaleString('en-GH', { maximumFractionDigits: 0 });
  C.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.fmtPhone = n => String(n).replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
  C.price = (setId, sizeId) => { const s = C.SETS.find(x => x.id === setId); return s ? (s.prices[sizeId] || 0) : 0; };
  C.fromPrice = setId => Math.min(...Object.values(C.SETS.find(x => x.id === setId).prices));
  C.soldOut = (designId, sizeId) => (C.SOLD_OUT || []).includes(designId + ':' + sizeId);

  const page = document.body.dataset.page;
  const cur = p => page === p ? ' aria-current="page"' : '';
  const h = document.getElementById('site-header');
  if (h) h.outerHTML = `
  <header class="top"><div class="wrap">
    <a class="brand" href="index.html"><img src="logo-t.png" alt="" width="46" height="39"><span><b>${C.BRAND}</b><small>Bed &amp; Windows Fashion</small></span></a>
    <button class="burger" type="button" aria-label="Open menu" aria-expanded="false">☰</button>
    <nav class="menu" aria-label="Main">
      <a href="index.html#bedsheets">Bedsheets</a><a href="curtains.html"${cur('curtains')}>Curtains</a><a href="index.html#how">How to order</a><a href="index.html#contact">Contact</a>
      <a class="btn btn-gold" href="order.html"${cur('order')}>Order now</a>
    </nav></div></header>`;
  const f = document.getElementById('site-footer');
  if (f) f.outerHTML = `
  <footer class="site"><div class="wrap">
    <div class="fbrand"><img src="logo-t.png" alt="" width="54" height="46"><div><b>${C.BRAND_FULL}</b><span>${C.SLOGAN}</span></div></div>
    <div><span class="fk">Call / WhatsApp</span>${C.WHATSAPP.map(C.fmtPhone).join(' · ')}</div>
    <div><span class="fk">Email</span><a href="mailto:${C.EMAIL}">${C.EMAIL}</a></div>
    <div><span class="fk">Visit us</span>${C.esc(C.LOCATION)}</div>
    <div class="fsmall">© ${new Date().getFullYear()} ${C.BRAND_FULL} · <a href="index.html#privacy">Privacy</a> · <a href="dashboard.html">Owner</a></div>
  </div></footer>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('.burger');
    if (b) { const n = document.querySelector('nav.menu'); b.setAttribute('aria-expanded', n.classList.toggle('open')); return; }
    if (e.target.closest('nav.menu a')) { const n = document.querySelector('nav.menu'); n && n.classList.remove('open'); }
  });
})();

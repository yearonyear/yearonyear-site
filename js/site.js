/* Year on Year: shared helpers for every page. Calm header, slow reveals, number formatting. */
(function () {
  var d = document, w = window;
  var reduce = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = new Intl.NumberFormat('en-IN'), R = '₹';
  function T(n, p) { try { if (w.yoyTrack) w.yoyTrack(n, p || {}); } catch (e) {} }
  function onView(el, fn, th) {
    if (!('IntersectionObserver' in w)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { fn(); io.disconnect(); } }); }, { threshold: th || .25 });
    io.observe(el);
  }
  function num(el) { return parseInt(((el && el.value) || '').replace(/[^0-9]/g, ''), 10) || 0; }
  function money(el, cb) {
    el.addEventListener('input', function () {
      var n = num(el), p = el.value.length - (el.selectionStart || 0);
      el.value = n ? fmt.format(n) : ''; var c = Math.max(0, el.value.length - p);
      try { el.setSelectionRange(c, c); } catch (_) {} cb();
    });
  }
  function rs(x) {
    x = Math.round(x); var a = Math.abs(x), s = x < 0 ? '-' : '';
    if (a >= 1e7) return s + R + (a / 1e7).toFixed(a >= 1e9 ? 0 : 2).replace(/\.00$/, '') + ' crore';
    if (a >= 1e5) return s + R + (a / 1e5).toFixed(a >= 1e6 ? 1 : 2).replace(/\.?0+$/, '') + ' lakh';
    return s + R + fmt.format(a);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function payBand(p) { return p < 25000 ? '<25k' : p < 50000 ? '25-50k' : p < 100000 ? '50k-1L' : p < 200000 ? '1-2L' : '2L+'; }
  function ageBand(a) { return a < 25 ? '<25' : a < 35 ? '25-34' : a < 45 ? '35-44' : a < 55 ? '45-54' : '55+'; }
  /* a number eases to its new value instead of jumping */
  function glide(el, to, show, ms) {
    if (!el) return; var from = el._v == null ? to : el._v; el._v = to;
    if (reduce || from === to || !isFinite(from)) { el.textContent = show(to); return; }
    var t0 = null; ms = ms || 700; cancelAnimationFrame(el._raf);
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = show(from + (to - from) * e); if (p < 1) el._raf = requestAnimationFrame(step); }
    el._raf = requestAnimationFrame(step);
  }
  var NS = 'http://www.w3.org/2000/svg';
  function mk(tag, at, parent) { var n = d.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); if (parent) parent.appendChild(n); return n; }
  w.Y = { reduce: reduce, fmt: fmt, R: R, T: T, onView: onView, num: num, money: money, rs: rs, esc: esc, payBand: payBand, ageBand: ageBand, glide: glide, mk: mk };


  /* money words: tap a dotted word to see what it means, in plain language */
  var DEF = {
    nifty: 'Nifty 50 is a list of India’s 50 biggest companies on the stock market. Its number shows how their shares are doing together. An index fund lets you own a small piece of all 50.',
    fd: 'A bank FD (fixed deposit): you leave money with a bank for a fixed time, and it pays you a fixed rate of interest.',
    prices: 'Prices rising, or inflation: most things cost a little more each year, so the same ₹100 buys a little less each year.',
    today: 'In today’s rupees: amounts in the future are shown as what they would buy today, so a big future number doesn’t fool you.',
    replay: 'A replay: we take India’s real years from 2000 to 2025, shuffle their order, and run your plan through them. We do it a thousand times to see good, middle and bad outcomes.',
    middle: 'Middle result: half the replays ended higher than this, and half ended lower.',
    bad: 'A bad stretch: only 1 in 10 replays ended lower than this.',
    rebalance: 'Half and half, rebalanced yearly: once a year, money is moved between the FD and shares so it is back to half in each.',
    dividends: 'Dividends: part of a company’s profit paid to the people who own its shares. Here they are put back in.',
    compound: 'Compounding: your money earns something, then those earnings earn too. That is why growth speeds up the longer you wait.',
    cover: 'Health cover: health insurance. It pays hospital bills for the year, up to this amount.',
    essentials: 'Essentials: what you must pay every month whatever happens, like rent, EMIs, food, school fees and bills.'
  };
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.term'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var open = b.getAttribute('aria-expanded') === 'true', box = b._def;
    if (open) { if (box) box.remove(); b._def = null; b.setAttribute('aria-expanded', 'false'); return; }
    var t = DEF[b.dataset.term]; if (!t) return;
    box = d.createElement('span'); box.className = 'tdef'; box.setAttribute('role', 'note'); box.textContent = t;
    b.insertAdjacentElement('afterend', box); b._def = box; b.setAttribute('aria-expanded', 'true');
    T('term_open', { t: b.dataset.term });
  });
  d.querySelectorAll('button.term').forEach(function (b) { b.type = 'button'; b.setAttribute('aria-expanded', 'false'); });
  var h = d.getElementById('hdr');
  if (h) addEventListener('scroll', function () { h.classList.toggle('scrolled', scrollY > 8); }, { passive: true });
  d.querySelectorAll('.reveal').forEach(function (el) {
    var sib = el.parentNode ? [].filter.call(el.parentNode.children, function (c) { return c.classList && c.classList.contains('reveal'); }) : [], i = sib.indexOf(el);
    if (i > 0 && !reduce) el.style.transitionDelay = Math.min(i * 90, 360) + 'ms';
    onView(el, function () { el.classList.add('in'); }, .12);
  });
  d.querySelectorAll('[data-count]').forEach(function (el) {
    var to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suffix || '';
    function paint(v) { el.innerHTML = (dec ? v.toFixed(dec) : fmt.format(Math.round(v))) + '<small>' + suf + '</small>'; }
    if (reduce) return; paint(0);
    onView(el, function () { var t0 = null; function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1800), e = 1 - Math.pow(1 - p, 3); paint(to * e); if (p < 1) requestAnimationFrame(step); } requestAnimationFrame(step); });
  });
})();

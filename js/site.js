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
  /* Draw charts at their real width on phones, so labels stay readable. */
  w.yoyFit = function (el, W, H) {
    if (!el) return [W, H];
    var cs = getComputedStyle(el), cw = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    if (!cw || cw >= W) return [W, H];
    var nw = Math.max(280, Math.round(cw));
    return [nw, Math.round(H * Math.max(0.78, nw / W))];
  };
  function num(el) { return parseInt(((el && el.value) || '').replace(/[^0-9]/g, ''), 10) || 0; }
  function money(el, cb) {
    el.addEventListener('input', function () {
      var n = Math.min(num(el), 99999999999), p = el.value.length - (el.selectionStart || 0);
      el.value = n ? fmt.format(n) : ''; var c = Math.max(0, el.value.length - p);
      try { el.setSelectionRange(c, c); } catch (_) {} cb();
    });
  }
  function rs(x) {
    x = Math.round(x); var a = Math.abs(x), s = x < 0 ? '\u2212' : '';
    if (!isFinite(x)) return '\u2014';
    /* round first, so \u20b999.97 lakh reads as \u20b91 crore, not \u20b9100 lakh */
    if (a >= 1e5 && a < 1e7 && Math.round(a / 1e4) >= 1000) a = 1e7;
    if (a >= 1e9) return s + R + fmt.format(Math.round(a / 1e7)) + ' crore';
    if (a >= 1e7) return s + R + (a / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' crore';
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
    replay: 'A replay: we run your plan through India’s real years from 2000 to 2025, joined in five-year stretches picked in a different order each time. We do it a thousand times to see good, middle and bad outcomes.',
    middle: 'Middle result: half the replays ended higher than this, and half ended lower.',
    bad: 'A bad stretch: only 1 in 10 replays ended lower than this.',
    rebalance: 'Half and half: once a year, money is moved between the FD and shares so it is back to half in each.',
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
  /* Show what is already on screen at once; fade the rest in a little before it scrolls into view. */
  var vh = w.innerHeight || 700, early = 'IntersectionObserver' in w ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); early.unobserve(e.target); } });
  }, { rootMargin: '0px 0px 8% 0px', threshold: 0 }) : null;
  d.querySelectorAll('.reveal').forEach(function (el) {
    if (!early || el.getBoundingClientRect().top < vh * .9) { el.style.transition = 'none'; el.classList.add('in'); void el.offsetWidth; requestAnimationFrame(function () { el.style.transition = ''; }); return; }
    var sib = el.parentNode ? [].filter.call(el.parentNode.children, function (c) { return c.classList && c.classList.contains('reveal'); }) : [], i = sib.indexOf(el);
    if (i > 0 && !reduce) el.style.transitionDelay = Math.min(i * 60, 180) + 'ms';
    early.observe(el);
  });
  /* Menu on every width: every page in one tap, with a line on what each is for.
     Built from the footer links so paths stay right. */
  var nav = d.querySelector('header nav'), fl = d.querySelector('footer .links');
  if (nav && fl && h) {
    var mb = d.createElement('button'), mm = d.createElement('div'), here = location.pathname.replace(/index\.html$/, '');
    mb.type = 'button'; mb.className = 'menub'; mb.setAttribute('aria-expanded', 'false'); mb.setAttribute('aria-controls', 'mmenu');
    mb.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg>Menu';
    mm.className = 'mmenu'; mm.id = 'mmenu';
    var SAYS = { grow: 'Why saving feels slow at first, and what helps', goals: 'A home, education, retirement or a loan', spend: 'Spending from savings after you stop working',
      'time-machine': 'What \u20b91 lakh became since a year you pick', ready: 'Could your savings take a sudden big bill?', safe: 'Practise spotting scam calls and messages',
      puzzles: 'Three quick money puzzles', play: 'Play a whole money life in two minutes', loan: 'Pay off the home loan early, or invest?', family: 'Would your family find everything?', 'financial-health': 'Six things that matter after 40, in a few minutes', gold: 'What today\u2019s gold rate is made of', calendar: 'All your money dates, with reminders', 'scam-alert': 'One new scam to know about, every day', about: 'The two founders', disclaimer: 'What this site is and isn\u2019t', privacy: 'What we receive, and what we do with it' };
    var got = {}, order = [];
    [].forEach.call(fl.querySelectorAll('a'), function (a) {
      var c = a.cloneNode(true), p = c.pathname.replace(/index\.html$/, ''), k = (p.match(/([a-z-]+)\/?$/) || [])[1];
      if (p === here) c.setAttribute('aria-current', 'page');
      c.innerHTML = '<b>' + c.innerHTML + '</b>' + (SAYS[k] ? '<span>' + SAYS[k] + '</span>' : '');
      c.setAttribute('data-track', 'menu_' + (k || 'home').replace(/-/g, '_'));
      got[k] = c; order.push(k);
    });
    /* the menu in groups, so each feature is easy to find; anything not listed goes in the last group */
    var GR = [['Every day', ['gold', 'scam-alert', 'calendar']], ['Check where you stand', ['financial-health', 'ready', 'family']],
      ['Plan ahead', ['goals', 'loan', 'spend', 'grow']], ['Learn and practise', ['time-machine', 'safe', 'puzzles', 'play']], ['About us', ['about', 'disclaimer', 'privacy']]];
    var used = {};
    GR.forEach(function (g, gi) {
      var box = d.createElement('div'); box.className = 'mg';
      var hd = d.createElement('p'); hd.className = 'mgh'; hd.textContent = g[0]; box.appendChild(hd);
      var ks = g[1].slice(); if (gi === GR.length - 1) order.forEach(function (k) { if (!used[k] && ks.indexOf(k) < 0 && !GR.some(function (x) { return x[1].indexOf(k) >= 0; })) ks.push(k); });
      ks.forEach(function (k) { if (got[k]) { box.appendChild(got[k]); used[k] = 1; } });
      if (box.children.length > 1) mm.appendChild(box);
    });
    nav.appendChild(mb); h.appendChild(mm);
    function shut() { mm.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }
    mb.addEventListener('click', function (e) { e.stopPropagation(); var o = !mm.classList.contains('open'); mm.classList.toggle('open', o); mb.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) T('menu_open', {}); });
    d.addEventListener('click', function (e) { if (!mm.contains(e.target)) shut(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  }
  (function () {
    var w = (location.search.match(/[?&]w=([a-z]+)/) || [])[1], ph = d.querySelector('.phead .wrap, .hero .wrap');
    var M = { grow: 'You said your savings never seem to grow. Nothing is wrong with you: money grows slowly at first, then faster. The short version below shows why, in a minute, and what helps.',
      goal: 'You have something you want to afford. Pick it below and put in rough numbers. You will see what it takes, and a steady way to get there.',
      debt: 'A heavy loan or card is one of the most common money worries. Put in what you owe and what you pay, and see how much sooner a little extra could clear it.',
      ready: 'Worrying about a sudden big bill is normal. Here you can see, calmly, what one would do to your savings, and how big a cushion would cover it.',
      spend: 'Wondering whether your savings will last once the salary stops is a very common worry. Put in what you have and what you spend each month, and see how plans like yours went through India\u2019s past years.' };
    if (!w || !M[w] || !ph) return;
    var p = d.createElement('p'); p.className = 'worry'; p.textContent = M[w];
    /* the worry line takes the place of the general lead, so the page opens on what they came for */
    var lead = ph.querySelector('.lead'); if (lead) { lead.parentNode.insertBefore(p, lead.nextSibling); lead.hidden = true; } else ph.appendChild(p);
  })();
  d.querySelectorAll('[data-count]').forEach(function (el) {
    var to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, suf = el.dataset.suffix || '';
    function paint(v) { el.innerHTML = (dec ? v.toFixed(dec) : fmt.format(Math.round(v))) + '<small>' + suf + '</small>'; }
    if (reduce) return; paint(0);
    onView(el, function () { var t0 = null; function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1800), e = 1 - Math.pow(1 - p, 3); paint(to * e); if (p < 1) requestAnimationFrame(step); } requestAnimationFrame(step); });
  });
  /* Long pages: a thin bar under the header says which part you are in and how far along you are.
     Goal-gradient research: people keep going when they can see the finish. Tap it to see all the parts. */
  var chs = [].slice.call(d.querySelectorAll('section.chap[id]')).filter(function (s) { return s.querySelector('.cnum'); }), sv = d.querySelector('.short');
  if (h && chs.length > 2) {
    if (sv && !sv.id) sv.id = 'parts';
    var cb = d.createElement('a'); cb.className = 'chbar'; cb.href = sv ? '#parts' : '#top'; cb.setAttribute('data-track', 'chbar');
    cb.innerHTML = '<span class="chn"></span><span class="cht"></span><i aria-hidden="true"><b></b></i>';
    h.appendChild(cb);
    var cn = cb.querySelector('.chn'), ct = cb.querySelector('.cht'), cf = cb.querySelector('b'), last = -2, endEl = chs[chs.length - 1];
    var tick = function () {
      var off = h.offsetHeight + cb.offsetHeight + 16, cur = -1;
      chs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= off) cur = i; });
      var e = endEl.getBoundingClientRect(), done = e.bottom < off;
      cb.classList.toggle('on', cur >= 0 && !done);
      if (cur < 0 || done) return;
      if (cur !== last) { last = cur; var t = chs[cur].querySelector('h2'); cn.textContent = (d.body.getAttribute('data-part') || 'Part') + ' ' + (cur + 1) + ' of ' + chs.length; ct.textContent = t ? t.textContent : ''; }
      var a = chs[0].getBoundingClientRect().top, span = e.bottom - a, f = span > 0 ? Math.min(1, Math.max(0, (off - a) / span)) : 0;
      cf.style.transform = 'scaleX(' + f.toFixed(3) + ')';
    };
    var qd = false; addEventListener('scroll', function () { if (!qd) { qd = true; requestAnimationFrame(function () { qd = false; tick(); }); } }, { passive: true });
    addEventListener('resize', tick); tick();
  }
  /* A link straight to a part (like /spend/#c3) can land in the wrong place, because charts above it
     finish drawing after the jump and push it down. Once the page has settled, go back to that part,
     unless the visitor has already started scrolling. */
  var hs = location.hash && /^#[\w-]+$/.test(location.hash) ? d.getElementById(location.hash.slice(1)) : null;
  if (hs) {
    var moved = false, mv = function () { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (k) { addEventListener(k, mv, { passive: true, once: true }); });
    /* jump straight there: the page scrolls smoothly by default, and a smooth scroll passes through the charts above,
       which then draw and push the part down again */
    var rt = d.documentElement, go = function () {
      if (moved) return;
      var sb = rt.style.scrollBehavior; rt.style.scrollBehavior = 'auto';
      try { hs.scrollIntoView(true); } catch (e) {}
      rt.style.scrollBehavior = sb;
      if (typeof tick === 'function') tick();
    };
    /* charts that draw as they come into view keep pushing it down for a moment, so stay on it for the first few seconds */
    addEventListener('load', function () {
      setTimeout(go, 350);
      if ('ResizeObserver' in w) { var ro = new ResizeObserver(go); ro.observe(d.body); setTimeout(function () { ro.disconnect(); }, 3000); }
    });
  }
})();

/* Year on Year: making your savings last. A fixed amount versus a share of what's left,
   replayed on India's real years 2000 to 2025 from js/data.js, after prices (CPI-IW), plus 2026 so far (D.part)
   in the year-by-year replay only. The part year takes its share of a year's spending (f) and its own returns.
   Ideas from Elm Wealth's "Riding the Wheel of Fortune" (White and Haghani, 2025), rebuilt with Indian data.
   Method: yearly steps. A year's spending (12 x monthly) comes out at the start of the year, the rest
   earns that year's return after prices, and the mix is put back to the same split each year. */
(function () {
  var Y = window.Y, D = window.YOY_DATA; if (!Y || !D) return;
  var d = document, rs = Y.rs, T = Y.T, esc = Y.esc, mk = Y.mk, reduce = Y.reduce, onView = Y.onView, fmt = Y.fmt;
  function $(id) { return d.getElementById(id); }
  var P = D.part, NY = D.eq.length + (P ? 1 : 0), Y0 = D.y0, LAST = Y0 + NY - 1;
  function real(k) { var r = D[k].map(function (x, i) { return (1 + x) / (1 + D.cpi[i]) - 1; }); if (P) r.push((1 + P[k]) / (1 + P.cpi) - 1); return r; }
  var S = { fd: real('fd'), gold: real('gold'), nifty: real('eq') };
  function frac(i) { return P && i === NY - 1 ? P.f : 1; }  /* 2026 so far covers only part of a year */
  function endLbl() { return P ? P.to : String(LAST); }
  var MIXES = [
    { k: 'fd', name: 'All in FDs', w: [1, 0, 0] },
    { k: 'mix', name: 'Half and half', w: [.5, 0, .5] },
    { k: 'spread', name: 'Spread out', w: [.4, .2, .4] },
    { k: 'shares', name: 'Mostly shares', w: [.2, .1, .7] }
  ];
  function subOf(w) {
    var p = []; if (w[0]) p.push('FD ' + Math.round(w[0] * 100) + '%'); if (w[1]) p.push('gold ' + Math.round(w[1] * 100) + '%'); if (w[2]) p.push('Nifty 50 ' + Math.round(w[2] * 100) + '%');
    return p.join(', ');
  }
  function same(a, b) { return Math.abs(a[0] - b[0]) < .001 && Math.abs(a[1] - b[1]) < .001 && Math.abs(a[2] - b[2]) < .001; }
  function nameOf(w) { for (var i = 0; i < MIXES.length; i++) if (same(MIXES[i].w, w)) return MIXES[i].name; return 'Your own mix'; }

  /* the visitor's numbers: kept in this page only */
  var U = { pot: 1e7, mon: 50000, w: [.5, 0, .5] };
  var SPAN = 15, STARTS = []; for (var s0 = Y0; s0 <= Y0 + 11; s0++) STARTS.push(s0);
  function share() { return U.mon * 12 / U.pot; }
  function pctS(x) { var v = x * 100; return (v < 10 ? v.toFixed(1).replace(/\.0$/, '') : String(Math.round(v))) + '%'; }
  function ret(w, i) { return w[0] * S.fd[i] + w[1] * S.gold[i] + w[2] * S.nifty[i]; }
  /* money taken out at the start of each year, the rest grows for the year, mix reset yearly.
     take[] is the yearly rate of spending; in the part year only f of it comes out. */
  function run(w, start, years, rule) {
    var W = U.pot, pot = [W], take = [], out = null, i0 = start - Y0, fix = U.mon * 12, sh = share();
    for (var i = i0; i < i0 + years && i < NY; i++) {
      var f = frac(i), t = rule === 'fix' ? fix : W * sh;
      if (t * f > W) t = W / f;
      if (rule === 'fix' && t < fix - 1 && out === null) out = Y0 + i;  /* first year it could not pay in full */
      take.push(t); W = (W - t * f) * (1 + ret(w, i)); if (W < 1) W = 0; pot.push(W);
    }
    return { pot: pot, take: take, out: out, end: W };
  }
  window.yoySpend = { run: run, U: U, S: S, NY: NY, P: P };
  function fit(el, W, H) { return window.yoyFit ? yoyFit(el, W, H) : [W, H]; }
  function month(x) { var m = x / 12; return rs(m >= 1e5 ? m : Math.round(m / 100) * 100); }
  function chips(box, list, on, fn) {
    box.innerHTML = list.map(function (v) { return '<button type="button" data-v="' + esc(v.v) + '" aria-pressed="' + (v.v === on) + '">' + esc(v.t) + '</button>'; }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      fn(b.dataset.v, b);
    });
  }
  function press(box, v) { box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === String(v)); }); }
  var hooks = [];
  function using() { return rs(U.pot) + ' saved, ' + rs(U.mon) + ' a month, ' + subOf(U.w) + '.'; }
  function refresh() {
    d.querySelectorAll('.sp-using span').forEach(function (el) { el.textContent = using(); });
    d.querySelectorAll('[data-sp="share"]').forEach(function (el) { el.textContent = pctS(share()); });
    d.querySelectorAll('[data-sp="mon"]').forEach(function (el) { el.textContent = rs(U.mon); });
    d.querySelectorAll('[data-sp="calc"]').forEach(function (el) { el.textContent = '(' + rs(U.mon) + ' × 12 ÷ ' + rs(U.pot) + ')'; });
    d.querySelectorAll('[data-sp="pot"]').forEach(function (el) { el.textContent = rs(U.pot); });
    hooks.forEach(function (f) { f(); });
  }

  /* ---------- 0. your numbers ---------- */
  (function () {
    var pIn = $('spPot'), mIn = $('spMon'), nIn = $('spNifty'), gIn = $('spGold'); if (!pIn) return;
    var tm = null, used = {};
    function said(k) { if (!used[k]) { used[k] = 1; T('spend_input', { field: k }); } }
    function check() {
      var p = Y.num(pIn), m = Y.num(mIn), err = '';
      if (p < 100000) err = 'Savings need to be at least ₹1 lakh.';
      else if (p > 1e9) err = 'Savings up to ₹100 crore work here.';
      else if (m < 1000) err = 'Monthly spending needs to be at least ₹1,000.';
      else if (m * 12 > p * .3) err = 'That is more than 30% of your savings in one year. Try ' + rs(Math.max(1000, Math.floor(p * .3 / 12 / 1000) * 1000)) + ' a month or less.';
      if (!err) { U.pot = p; U.mon = m; }
      $('spErr').textContent = err ? err + ' The scenes below still use ' + rs(U.pot) + ' and ' + rs(U.mon) + ' a month until this is fixed.' : '';
      $('spRate').innerHTML = err ? '' : 'That is ' + pctS(m * 12 / p) + ' of your savings in the first year. <a href="#c4">Scene 4</a> shows the share that would last to 95 at each age.';
      return !err;
    }
    function mix(src) {
      var n = +nIn.value, g = +gIn.value;
      if (n + g > 100) { if (src === nIn) { g = 100 - n; gIn.value = g; } else { n = 100 - g; nIn.value = n; } }
      var f = 100 - n - g; U.w = [f / 100, g / 100, n / 100];
      $('spNiftyV').textContent = n + '%'; $('spGoldV').textContent = g + '%'; $('spFdV').textContent = f + '%';
      $('spBarF').style.width = f + '%'; $('spBarG').style.width = g + '%'; $('spBarN').style.width = n + '%';
      press($('spMixQ'), MIXES.filter(function (q) { return same(q.w, U.w); }).map(function (q) { return q.k; })[0] || '');
      $('spMixNote').textContent = g >= 50 ? 'Gold rose unusually fast in many of these years, and that may not happen again.'
        : n >= 80 ? 'Shares had some very good years in this stretch, and some very bad ones. The next years may look different.' : '';
    }
    function later() { clearTimeout(tm); tm = setTimeout(refresh, 250); }
    var ct = null;
    function typed() { clearTimeout(ct); ct = setTimeout(function () { if (check()) refresh(); }, 800); }
    Y.money(pIn, function () { said('savings'); press($('spPotQ'), Y.num(pIn)); typed(); });
    Y.money(mIn, function () { said('monthly'); press($('spMonQ'), Y.num(mIn)); typed(); });
    [pIn, mIn].forEach(function (el) { el.addEventListener('blur', function () { clearTimeout(ct); if (check()) refresh(); }); });
    [nIn, gIn].forEach(function (el) { el.addEventListener('input', function () { said('mix'); mix(el); later(); }); });
    chips($('spPotQ'), [[25e5, '₹25 lakh'], [5e6, '₹50 lakh'], [1e7, '₹1 crore'], [2e7, '₹2 crore'], [5e7, '₹5 crore']].map(function (q) { return { v: String(q[0]), t: q[1] }; }), String(U.pot), function (v) {
      pIn.value = fmt.format(+v); press($('spPotQ'), v); said('savings'); if (check()) refresh();
    });
    chips($('spMonQ'), [[25000, '₹25,000'], [50000, '₹50,000'], [1e5, '₹1 lakh'], [2e5, '₹2 lakh']].map(function (q) { return { v: String(q[0]), t: q[1] }; }), String(U.mon), function (v) {
      mIn.value = fmt.format(+v); press($('spMonQ'), v); said('monthly'); if (check()) refresh();
    });
    chips($('spMixQ'), MIXES.map(function (q) { return { v: q.k, t: q.name }; }), 'mix', function (v) {
      var q = MIXES.filter(function (x) { return x.k === v; })[0]; nIn.value = Math.round(q.w[2] * 100); gIn.value = Math.round(q.w[1] * 100); mix(null); said('mix'); refresh();
    });
    check(); mix(null);
  })();

  /* ---------- 1. same plan, different luck ---------- */
  (function () {
    var wsvg = $('spWheel'); if (!wsvg) return;
    var runs = {}, seen = [], cur = null, rot = 0, spinning = false, top = 0;
    function calc() {
      runs = {}; top = 0;
      STARTS.forEach(function (y) { runs[y] = run(U.w, y, SPAN, 'fix'); runs[y].pot.forEach(function (v) { if (v > top) top = v; }); });
      top *= 1.06;
    }
    calc();
    var R = 100, g = mk('g', { 'class': 'sp-wg' }, wsvg), n = STARTS.length;
    STARTS.forEach(function (y, i) {
      var a0 = (i * 360 / n - 180 / n - 90) * Math.PI / 180, a1 = ((i + 1) * 360 / n - 180 / n - 90) * Math.PI / 180;
      mk('path', { d: 'M0 0 L' + (R * Math.cos(a0)).toFixed(2) + ' ' + (R * Math.sin(a0)).toFixed(2) + ' A' + R + ' ' + R + ' 0 0 1 ' + (R * Math.cos(a1)).toFixed(2) + ' ' + (R * Math.sin(a1)).toFixed(2) + ' Z', 'class': 'sp-seg' + (i % 2 ? ' b' : ''), 'data-y': y }, g);
      var t = mk('text', { x: 0, y: -R + 22, 'text-anchor': 'middle', transform: 'rotate(' + (i * 360 / n) + ')', 'class': 'sp-wt' }, g); t.textContent = y;
    });
    mk('circle', { r: 16, 'class': 'sp-hub' }, wsvg);
    mk('path', { d: 'M-9 -116 L9 -116 L0 -98 Z', 'class': 'sp-ptr' }, wsvg);
    chips($('spYears'), STARTS.map(function (y) { return { v: String(y), t: String(y) }; }), null, function (v) { land(+v, false); });
    $('spSpin').addEventListener('click', function () {
      if (spinning) return;
      var left = STARTS.filter(function (y) { return seen.indexOf(y) < 0; }), pool = left.length ? left : STARTS;
      land(pool[Math.floor(Math.random() * pool.length)], true);
    });
    /* the wheel eases to a stop once; it never keeps turning */
    function turn(from, to, ms) {
      if (!ms) { g.setAttribute('transform', 'rotate(' + to + ')'); return; }
      var t0 = null;
      function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 4);
        g.setAttribute('transform', 'rotate(' + (from + (to - from) * e).toFixed(2) + ')'); if (p < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    }
    function land(y, spin) {
      var i = STARTS.indexOf(y), want = -i * 360 / n, delta = ((want - rot) % 360 + 360) % 360;
      if (spin && !reduce) delta += 720;
      rot += delta;
      turn(rot - delta, rot, reduce ? 0 : spin ? 3200 : 900);
      press($('spYears'), y);
      spinning = true; $('spSpin').disabled = true;
      setTimeout(function () { spinning = false; $('spSpin').disabled = false; $('spSpin').textContent = 'Spin again'; show(y, true); }, reduce ? 0 : spin ? 3250 : 950);
      T(spin ? 'spend_spin' : 'spend_year', { year: y });
    }
    var svg = null, W, H, L = 8, Rm = 8, Tp = 12, Bm = 22, gl, lines = {}, base, baseT, endT;
    function X(k) { return L + k / SPAN * (W - L - Rm); }
    function Yv(v) { return Tp + (1 - v / top) * (H - Tp - Bm); }
    function pathOf(p) { return p.map(function (v, k) { return (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Yv(v).toFixed(1); }).join(' '); }
    function score(y) { var r = runs[y]; return r.out ? r.out - 3000 : r.end; }
    function endText(y) { var r = runs[y]; return r.out ? 'ran out in ' + r.out : rs(r.end) + ' left'; }
    function show(y, draw) {
      var box = $('spLuckOut'); box.hidden = false; cur = y;
      if (seen.indexOf(y) < 0) seen.push(y);
      var r = runs[y];
      $('spLuckBig').textContent = r.out ? 'Money ran out in ' + r.out : rs(r.end) + ' left';
      $('spLuckSub').textContent = 'Stopped working in ' + y + ' with ' + rs(U.pot) + ', taking ' + rs(U.mon) + ' a month. ' +
        (r.out ? 'The full amount lasted ' + (r.out - y) + (r.out - y === 1 ? ' year.' : ' years.') : 'This much was left after fifteen years, around age 75 if you stopped at 60, in today’s money.');
      var ch = $('spLuckChart');
      if (!svg) {
        var F = fit(ch, 560, 220); W = F[0]; H = F[1];
        svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' }); ch.appendChild(svg);
        base = mk('line', { x1: X(0), x2: X(SPAN), 'class': 'sp-base' }, svg);
        mk('line', { x1: X(0), x2: X(SPAN), y1: Yv(0), y2: Yv(0), 'class': 'sp-axis' }, svg);
        [0, 5, 10, 15].forEach(function (k) { var t = mk('text', { x: X(k), y: H - 5, 'class': 'sp-tick', 'text-anchor': k === 0 ? 'start' : k === SPAN ? 'end' : 'middle' }, svg); t.textContent = k ? 'Year ' + k : 'Start'; });
        baseT = mk('text', { x: X(SPAN), 'class': 'sp-tick', 'text-anchor': 'end' }, svg);
        gl = mk('g', {}, svg);
        endT = mk('text', { 'class': 'sp-endt', 'text-anchor': 'end' }, svg);
      }
      base.setAttribute('y1', Yv(U.pot)); base.setAttribute('y2', Yv(U.pot));
      baseT.setAttribute('y', Yv(U.pot) - 6); baseT.textContent = rs(U.pot) + ' at the start';
      Object.keys(lines).forEach(function (k) { lines[k].setAttribute('class', 'sp-ghost'); });
      if (!lines[y]) lines[y] = mk('path', { d: pathOf(r.pot) }, gl);
      var p = lines[y]; gl.appendChild(p); p.setAttribute('class', 'sp-now');
      var ev = r.pot[r.pot.length - 1], ek = r.pot.length - 1; endT.setAttribute('x', X(ek) - 2); endT.setAttribute('y', Math.min(Yv(ev) - 8, H - Bm - 6)); endT.textContent = r.out ? 'Nothing left' : rs(ev); svg.appendChild(endT);
      svg.setAttribute('aria-label', 'Line chart of the money left each year for fifteen years after stopping work in ' + y + ', starting from ' + rs(U.pot) + ', in today\'s money. ' + (r.out ? 'It ran out in ' + r.out + '.' : rs(ev) + ' was left at the end.'));
      if (draw && !reduce && p.getTotalLength) {
        var len = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.getBoundingClientRect(); p.style.transition = 'stroke-dashoffset 2.2s cubic-bezier(.22,.61,.36,1)'; p.style.strokeDashoffset = 0;
      }
      var say = '';
      if (seen.length === 1) say = 'Spin again, or tap another year. Same money, same mix, same spending: only the start year changes.';
      else {
        var best = seen[0], worst = seen[0];
        seen.forEach(function (s) { if (score(s) > score(best)) best = s; if (score(s) < score(worst)) worst = s; });
        say = 'You have tried ' + seen.length + ' of 12 start years. Best so far: <b>' + best + '</b> (' + esc(endText(best)) + '). Hardest: <b>' + worst + '</b> (' + esc(endText(worst)) + ').';
        if (seen.length >= 3) say += ' The plan was the same each time. Only the market years after the start changed.';
      }
      $('spLuckSay').innerHTML = say;
    }
    hooks.push(function () {
      calc();
      if (!svg) return;
      Object.keys(lines).forEach(function (k) { lines[k].parentNode.removeChild(lines[k]); }); lines = {};
      seen.forEach(function (y) { lines[y] = mk('path', { d: pathOf(runs[y].pot), 'class': 'sp-ghost' }, gl); });
      if (cur) show(cur, false);
    });
  })();

  /* ---------- 2. a fixed amount or a share ---------- */
  (function () {
    var box = $('spTwoChart'); if (!box) return;
    var year = 2008, svg = null, W, H, drawn = false;
    chips($('spTwoYear'), STARTS.map(function (y) { return { v: String(y), t: String(y) }; }), String(year), function (v) { year = +v; press($('spTwoYear'), v); draw(); T('spend_two', { year: year }); });
    function draw() {
      var yrs = LAST - year + 1, f = run(U.w, year, yrs, 'fix'), s = run(U.w, year, yrs, 'share'), FIX = U.mon * 12;
      $('spTwoSplit').textContent = 'Your mix: ' + subOf(U.w) + '. From ' + year + ' to ' + endLbl() + '.';
      var F = fit(box, 560, 220); W = F[0]; H = F[1];
      var L = 8, Rm = 8, Tp = 12, Bm = 22, top = 0;
      f.take.concat(s.take).forEach(function (v) { if (v > top) top = v; }); top *= 1.08;
      var slot = (W - L - Rm) / yrs, bw = Math.max(2, slot * .36);
      box.innerHTML = '';
      svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' }); box.appendChild(svg);
      mk('line', { x1: L, x2: W - Rm, y1: H - Bm, y2: H - Bm, 'class': 'sp-axis' }, svg);
      var gy = H - Bm - (FIX / top) * (H - Tp - Bm); mk('line', { x1: L, x2: W - Rm, y1: gy, y2: gy, 'class': 'sp-guide' }, svg);
      var gt = mk('text', { x: W - Rm, y: gy - 4, 'class': 'sp-tick', 'text-anchor': 'end' }, svg); gt.textContent = rs(U.mon) + ' a month';
      for (var k = 0; k < yrs; k++) {
        var x = L + k * slot + slot / 2, hf = (f.take[k] / top) * (H - Tp - Bm), hs = (s.take[k] / top) * (H - Tp - Bm);
        var a = mk('rect', { x: (x - bw - 1).toFixed(1), y: (H - Bm - hf).toFixed(1), width: bw.toFixed(1), height: Math.max(0, hf).toFixed(1), rx: 1.5, 'class': 'sp-bf' }, svg);
        var b = mk('rect', { x: (x + 1).toFixed(1), y: (H - Bm - hs).toFixed(1), width: bw.toFixed(1), height: Math.max(0, hs).toFixed(1), rx: 1.5, 'class': 'sp-bs' }, svg);
        if (!reduce && !drawn) { a.style.animationDelay = b.style.animationDelay = (k * 70) + 'ms'; a.classList.add('grow'); b.classList.add('grow'); }
        if (P && year + k === LAST) { a.classList.add('sp-part'); b.classList.add('sp-part'); }
        if (f.take[k] < 1) mk('circle', { cx: (x - bw / 2 - 1).toFixed(1), cy: H - Bm - 4, r: 2.2, 'class': 'sp-zero' }, svg);
      }
      drawn = true;
      [0, Math.floor((yrs - 1) / 2), yrs - 1].forEach(function (k, j) { var t = mk('text', { x: (L + k * slot + slot / 2).toFixed(1), y: H - 5, 'class': 'sp-tick', 'text-anchor': j === 0 ? 'start' : j === 2 ? 'end' : 'middle' }, svg); t.textContent = (year + k) + (P && year + k === LAST ? ' so far' : ''); });
      var low = Infinity, lowY = year; s.take.forEach(function (v, k) { if (v < low) { low = v; lowY = year + k; } });
      var hi = 0, hiY = year; s.take.forEach(function (v, k) { if (v > hi) { hi = v; hiY = year + k; } });
      var full = year - 1; f.take.every(function (v, k) { if (v >= FIX - 1) { full = year + k; return true; } return false; });
      var part = f.out && f.take[full - year + 1] > 1 ? f.take[full - year + 1] : 0;
      var M = esc(rs(U.mon));
      svg.setAttribute('aria-label', 'Bar chart of what you could spend each month, year by year from ' + year + ' to ' + endLbl() + '. Same amount every month: ' + (f.out ? rs(U.mon) + ' until ' + full + ', then it ran out.' : rs(U.mon) + ' every year.') + ' ' + pctS(share()) + ' of what\'s left: lowest ' + month(low) + ' a month in ' + lowY + ', highest ' + month(hi) + ' in ' + hiY + '.');
      var fx = f.out
        ? '<b>' + M + ' every month until ' + full + '.</b> ' + (part ? 'In ' + (full + 1) + ' only ' + month(part) + ' a month was left, then nothing.' : 'Then the money ran out.')
        : '<b>' + M + ' every month to ' + endLbl() + '.</b> ' + rs(f.end) + ' was left at the end.';
      var sh = (low < s.take[0] * .75 ? '<b>Never hit zero, but fell to ' + month(low) + ' a month by ' + lowY + '.</b>' : '<b>Never hit zero.</b> The leanest year was ' + lowY + ', at ' + month(low) + ' a month.') +
        (hiY === year ? ' It never rose above the starting ' + month(hi) + ' a month. ' : ' The best was ' + hiY + ', at ' + month(hi) + ' a month. ') + rs(s.end) + ' was left at the end.';
      $('spTwoOut').innerHTML = '<p class="sp-rf"><i></i><span><span class="sp-rn">Same amount every month</span>' + fx + '</span></p><p class="sp-rs"><i></i><span><span class="sp-rn">' + pctS(share()) + ' of what’s left</span>' + sh + '</span></p>';
    }
    onView(box, function () { draw(); hooks.push(draw); }, .15);
  })();

  /* ---------- 3. how much would a bad year hurt ---------- */
  (function () {
    var q = $('spHurt'); if (!q) return;
    var lim = 0;
    function statsOf(m) {
      var worst = 0, ends = [];
      STARTS.forEach(function (y) {
        var r = run(m.w, y, SPAN, 'share'); ends.push(r.end);
        for (var k = 1; k < r.take.length; k++) worst = Math.min(worst, r.take[k] / r.take[k - 1] - 1);
      });
      ends.sort(function (a, b) { return a - b; });
      return { m: m, cut: Math.round(-worst * 100), mid: (ends[5] + ends[6]) / 2 };
    }
    function paint() {
      var m0 = U.mon;
      $('spCutRs').textContent = 'On ' + rs(m0) + ' a month, a 10% cut is ' + rs(m0 * .1) + ' less, 25% is ' + rs(m0 * .25) + ' less and 40% is ' + rs(m0 * .4) + ' less.';
      if (!lim) return;
      var list = MIXES.slice();
      if (nameOf(U.w) === 'Your own mix') list.push({ k: 'you', name: 'Your own mix', w: U.w });
      var stats = list.map(statsOf), maxCut = 1, maxMid = 1;
      stats.forEach(function (s) { maxCut = Math.max(maxCut, s.cut, lim); maxMid = Math.max(maxMid, s.mid); });
      $('spMixes').innerHTML = stats.map(function (s) {
        var me = same(s.m.w, U.w);
        return '<div class="sp-mx' + (me ? ' me' : '') + '"><p class="sp-mn"><b>' + esc(s.m.name) + (me && s.m.k !== 'you' ? ' <small>your mix</small>' : '') + '</b><span>' + esc(subOf(s.m.w)) + '</span></p>' +
          '<div class="sp-mr"><span>Biggest yearly drop in spending</span><div class="sp-mt"><i class="c" style="width:' + (s.cut / maxCut * 100).toFixed(1) + '%"></i><em style="left:' + Math.min(100, lim / maxCut * 100).toFixed(1) + '%"></em></div><b>' + s.cut + '%</b></div>' +
          '<div class="sp-mr"><span>Typical money left after 15 years</span><div class="sp-mt"><i class="l" style="width:' + (s.mid / maxMid * 100).toFixed(1) + '%"></i></div><b>' + rs(s.mid) + '</b></div></div>';
      }).join('');
      var within = stats.filter(function (s) { return s.cut <= lim; }).length, n = stats.length;
      var sp = stats[2], hh = stats[1];
      $('spHurtSay').innerHTML = esc('In these past years, ' + (within === n ? 'every mix' : within === 0 ? 'none of the mixes' : within + ' of the ' + n + ' mixes') + ' had a biggest yearly drop no bigger than the ' + lim + '% you picked. The mixes with smaller drops mostly had less money left.') +
        '<span class="sp-note">' + (sp.cut < hh.cut && sp.mid > hh.mid ? 'Spread out had a smaller drop and more left than half and half here, partly because gold rose in 2008 and 2011, when shares fell hardest. That may not happen again. ' : '') + (stats[0].cut > 0 ? 'Even all in FDs, spending fell in some years, because FD interest was below rising prices while the same share still came out. ' : '') + 'The small line on each bar marks the cut you picked.</span>';
    }
    q.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      q.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      lim = +b.dataset.cut; var out = $('spHurtOut'), first = out.hidden; out.hidden = false;
      paint();
      if (first && !reduce) out.classList.add('sp-in');
      T('spend_hurt', { cut: lim });
    });
    paint(); hooks.push(paint);
  })();

  /* ---------- 4. the share grows with age ---------- */
  (function () {
    var a = $('spAge'); if (!a) return;
    var END = 95, LIFE = [[85, 5.3], [80, 7.0], [75, 9.3], [70, 11.9], [65, 14.9], [60, 18.3]], tm = null, sends = 0;
    var dots = $('spDots'), h = ''; for (var i = 50; i < END; i++) h += '<i data-a="' + i + '"></i>'; dots.innerHTML = h;
    function paint() {
      var age = +a.value, left = Math.max(1, END - age), sh = 1 / left, mine = share(), at = END - 1 / mine;
      $('spAgeV').textContent = age;
      Y.glide($('spAgeBig'), sh * 100, function (v) { return v.toFixed(1) + '% of your savings this year'; }, 600);
      var tie = at >= 50 && at <= 94 ? ' Your ' + pctS(mine) + ' a year matches an even split only from about age ' + Math.round(at) + '.'
        : at < 50 ? ' Your ' + pctS(mine) + ' a year is below the even split at every age here.' : '';
      $('spAgeSub').textContent = 'If you had ' + rs(U.pot) + ' at age ' + age + ', an even split is about ' + month(U.pot * sh) + ' a month, with ' + left + ' years still to plan for.' + tie;
      dots.querySelectorAll('i').forEach(function (el) { el.className = +el.dataset.a < age ? 'gone' : ''; });
      var e = null; for (var j = 0; j < LIFE.length; j++) if (age >= LIFE[j][0]) { e = LIFE[j]; break; }
      $('spAgeSay').textContent = e
        ? 'In India, people ' + (e[0] === 85 ? 'aged 85 and over' : 'who reach ' + e[0]) + ' live about ' + String(e[1]).replace('.0', '') + ' more years on average. Many live well past that, so planning to ' + END + ' makes running short less likely.'
        : 'People in India who reach 60 live about 18 more years on average, and many live well past that. So plan for longer than feels likely.';
    }
    a.addEventListener('input', function () {
      paint(); clearTimeout(tm);
      tm = setTimeout(function () { if (sends < 3) { sends++; T('spend_age', { age: +a.value }); } }, 1500);
    });
    paint(); hooks.push(paint);
  })();
  refresh();
})();

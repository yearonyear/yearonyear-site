/* Year on Year: making your savings last. A fixed amount versus a share of what's left,
   replayed on India's real years 2000 to 2025 from js/data.js, after prices (CPI-IW).
   Ideas from Elm Wealth's "Riding the Wheel of Fortune" (White and Haghani, 2025), rebuilt with Indian data. */
(function () {
  var Y = window.Y, D = window.YOY_DATA; if (!Y || !D) return;
  var d = document, rs = Y.rs, T = Y.T, esc = Y.esc, mk = Y.mk, reduce = Y.reduce, onView = Y.onView;
  function $(id) { return d.getElementById(id); }
  var NY = D.eq.length, Y0 = D.y0, LAST = Y0 + NY - 1;
  function real(k) { return D[k].map(function (x, i) { return (1 + x) / (1 + D.cpi[i]) - 1; }); }
  var S = { fd: real('fd'), gold: real('gold'), nifty: real('eq') };
  var MIXES = [
    { k: 'fd', name: 'All in FDs', sub: 'Bank FDs only', w: [1, 0, 0] },
    { k: 'mix', name: 'Half and half', sub: 'FD 50%, Nifty 50 50%', w: [.5, 0, .5] },
    { k: 'spread', name: 'Spread out', sub: 'FD 40%, gold 20%, Nifty 50 40%', w: [.4, .2, .4] },
    { k: 'shares', name: 'Mostly shares', sub: 'FD 20%, gold 10%, Nifty 50 70%', w: [.2, .1, .7] }
  ];
  function mixOf(k) { for (var i = 0; i < MIXES.length; i++) if (MIXES[i].k === k) return MIXES[i]; return MIXES[1]; }
  var POT = 1e7, FIX = 600000, SHARE = 0.06, SPAN = 15, STARTS = [];
  for (var s0 = Y0; s0 <= Y0 + 11; s0++) STARTS.push(s0);
  function ret(w, i) { return w[0] * S.fd[i] + w[1] * S.gold[i] + w[2] * S.nifty[i]; }
  /* money taken out at the start of each year, the rest grows for the year, mix reset yearly */
  function run(w, start, years, rule) {
    var W = POT, pot = [W], take = [], out = null, i0 = start - Y0;
    for (var i = i0; i < i0 + years && i < NY; i++) {
      var t = rule === 'fix' ? FIX : W * SHARE;
      if (t > W) t = W;
      if (W < 1 && out === null) out = Y0 + i;
      take.push(t); W = (W - t) * (1 + ret(w, i)); if (W < 1) W = 0; pot.push(W);
    }
    return { pot: pot, take: take, out: out, end: W };
  }
  function fit(el, W, H) { return window.yoyFit ? yoyFit(el, W, H) : [W, H]; }
  function month(x) { return rs(Math.round(x / 12 / 100) * 100); }
  function chips(box, list, on, fn) {
    box.innerHTML = list.map(function (v) { return '<button type="button" data-v="' + esc(v.v) + '" aria-pressed="' + (v.v === on) + '">' + esc(v.t) + '</button>'; }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      fn(b.dataset.v);
    });
  }
  function press(box, v) { box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === String(v)); }); }

  /* ---------- 1. same plan, different luck ---------- */
  (function () {
    var wsvg = $('spWheel'); if (!wsvg) return;
    var MIX = mixOf('mix').w, runs = {}, seen = [], cur = null, rot = 0, spinning = false;
    STARTS.forEach(function (y) { runs[y] = run(MIX, y, SPAN, 'fix'); });
    var top = 0; STARTS.forEach(function (y) { runs[y].pot.forEach(function (v) { if (v > top) top = v; }); });
    top *= 1.06;
    /* the wheel: twelve start years */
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
      setTimeout(function () { spinning = false; $('spSpin').disabled = false; $('spSpin').textContent = 'Spin again'; show(y); }, reduce ? 0 : spin ? 3250 : 950);
      T(spin ? 'spend_spin' : 'spend_year', { year: y });
    }
    var svg = null, W, H, L = 8, Rm = 8, Tp = 12, Bm = 22, gl, lines = {}, base, endT;
    function X(k) { return L + k / SPAN * (W - L - Rm); }
    function Yv(v) { return Tp + (1 - v / top) * (H - Tp - Bm); }
    function pathOf(p) { return p.map(function (v, k) { return (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Yv(v).toFixed(1); }).join(' '); }
    function show(y) {
      var box = $('spLuckOut'); box.hidden = false;
      if (seen.indexOf(y) < 0) seen.push(y);
      var r = runs[y];
      $('spLuckBig').textContent = r.out ? 'Money ran out in ' + r.out : rs(r.end) + ' left';
      $('spLuckSub').textContent = r.out
        ? 'Stopped working in ' + y + ', with half in FDs and half in the Nifty 50. After ' + (r.out - y) + ' years of ₹50,000 a month, nothing was left.'
        : 'Stopped working in ' + y + ', with half in FDs and half in the Nifty 50. After fifteen years of ₹50,000 a month, this much was left, in today’s money.';
      var ch = $('spLuckChart');
      if (!svg) {
        var F = fit(ch, 560, 220); W = F[0]; H = F[1];
        svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }); ch.appendChild(svg);
        base = mk('line', { x1: X(0), x2: X(SPAN), y1: Yv(POT), y2: Yv(POT), 'class': 'sp-base' }, svg);
        mk('line', { x1: X(0), x2: X(SPAN), y1: Yv(0), y2: Yv(0), 'class': 'sp-axis' }, svg);
        [0, 5, 10, 15].forEach(function (k) { var t = mk('text', { x: X(k), y: H - 5, 'class': 'sp-tick', 'text-anchor': k === 0 ? 'start' : k === SPAN ? 'end' : 'middle' }, svg); t.textContent = k ? 'Year ' + k : 'Start'; });
        var bl = mk('text', { x: X(SPAN), y: Yv(POT) - 6, 'class': 'sp-tick', 'text-anchor': 'end' }, svg); bl.textContent = '\u20b91 crore at the start';
        gl = mk('g', {}, svg);
        endT = mk('text', { 'class': 'sp-endt', 'text-anchor': 'end' }, svg);
      }
      Object.keys(lines).forEach(function (k) { lines[k].setAttribute('class', 'sp-ghost'); });
      if (!lines[y]) lines[y] = mk('path', { d: pathOf(r.pot) }, gl);
      var p = lines[y]; gl.appendChild(p); p.setAttribute('class', 'sp-now');
      var ev = r.pot[r.pot.length - 1], ek = r.pot.length - 1; endT.setAttribute('x', X(ek) - 2); endT.setAttribute('y', Math.min(Yv(ev) - 8, H - Bm - 6)); endT.textContent = r.out ? 'Nothing left' : rs(ev); svg.appendChild(endT);
      if (!reduce && p.getTotalLength) {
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
    function score(y) { var r = runs[y]; return r.out ? r.out - 3000 : r.end; }
    function endText(y) { var r = runs[y]; return r.out ? 'ran out in ' + r.out : rs(r.end) + ' left'; }
  })();

  /* ---------- 2. a fixed amount or a share ---------- */
  (function () {
    var box = $('spTwoChart'); if (!box) return;
    var year = 2008, mk2 = 'mix', svg = null, W, H, drawn = false;
    chips($('spTwoYear'), STARTS.map(function (y) { return { v: String(y), t: String(y) }; }), String(year), function (v) { year = +v; draw(); T('spend_two', { year: year, mix: mk2 }); });
    chips($('spTwoMix'), MIXES.map(function (m) { return { v: m.k, t: m.name }; }), mk2, function (v) { mk2 = v; draw(); T('spend_two', { year: year, mix: mk2 }); });
    function draw() {
      var m = mixOf(mk2), yrs = LAST - year + 1, f = run(m.w, year, yrs, 'fix'), s = run(m.w, year, yrs, 'share');
      $('spTwoSplit').textContent = m.name + ': ' + m.sub + '. ' + year + ' to ' + LAST + '.';
      var F = fit(box, 560, 220); W = F[0]; H = F[1];
      var L = 8, Rm = 8, Tp = 12, Bm = 22, top = 0;
      f.take.concat(s.take).forEach(function (v) { if (v > top) top = v; }); top *= 1.08;
      var slot = (W - L - Rm) / yrs, bw = Math.max(2, slot * .36);
      box.innerHTML = '';
      svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }); box.appendChild(svg);
      mk('line', { x1: L, x2: W - Rm, y1: H - Bm, y2: H - Bm, 'class': 'sp-axis' }, svg);
      var gy = H - Bm - (FIX / top) * (H - Tp - Bm); mk('line', { x1: L, x2: W - Rm, y1: gy, y2: gy, 'class': 'sp-guide' }, svg);
      var gt = mk('text', { x: W - Rm, y: gy - 4, 'class': 'sp-tick', 'text-anchor': 'end' }, svg); gt.textContent = '\u20b950,000 a month';
      for (var k = 0; k < yrs; k++) {
        var x = L + k * slot + slot / 2, hf = (f.take[k] / top) * (H - Tp - Bm), hs = (s.take[k] / top) * (H - Tp - Bm);
        var a = mk('rect', { x: (x - bw - 1).toFixed(1), y: (H - Bm - hf).toFixed(1), width: bw.toFixed(1), height: Math.max(0, hf).toFixed(1), rx: 1.5, 'class': 'sp-bf' }, svg);
        var b = mk('rect', { x: (x + 1).toFixed(1), y: (H - Bm - hs).toFixed(1), width: bw.toFixed(1), height: Math.max(0, hs).toFixed(1), rx: 1.5, 'class': 'sp-bs' }, svg);
        if (!reduce && !drawn) { a.style.animationDelay = b.style.animationDelay = (k * 70) + 'ms'; a.classList.add('grow'); b.classList.add('grow'); }
        if (f.take[k] < 1) mk('circle', { cx: (x - bw / 2 - 1).toFixed(1), cy: H - Bm - 4, r: 2.2, 'class': 'sp-zero' }, svg);
      }
      drawn = true;
      [0, Math.floor((yrs - 1) / 2), yrs - 1].forEach(function (k, j) { var t = mk('text', { x: (L + k * slot + slot / 2).toFixed(1), y: H - 5, 'class': 'sp-tick', 'text-anchor': j === 0 ? 'start' : j === 2 ? 'end' : 'middle' }, svg); t.textContent = year + k; });
      var low = Infinity, lowY = year; s.take.forEach(function (v, k) { if (v < low) { low = v; lowY = year + k; } });
      var hi = 0, hiY = year; s.take.forEach(function (v, k) { if (v > hi) { hi = v; hiY = year + k; } });
      var full = year - 1; f.take.forEach(function (v, k) { if (v >= FIX - 1) full = year + k; });
      var part = f.out && f.take[full - year + 1] > 1 ? f.take[full - year + 1] : 0;
      var fx = f.out
        ? '<b>₹50,000 every month until ' + full + '.</b> ' + (part ? 'In ' + (full + 1) + ' only ' + month(part) + ' a month was left, then nothing.' : 'Then the money ran out.')
        : '<b>₹50,000 every month to ' + LAST + '.</b> ' + rs(f.end) + ' was left at the end.';
      var sh = '<b>Never hit zero.</b> The leanest year was ' + lowY + ', at ' + month(low) + ' a month. The best was ' + hiY + ', at ' + month(hi) + '. ' + rs(s.end) + ' was left at the end.';
      $('spTwoOut').innerHTML = '<p class="sp-rf"><i></i><span><span class="sp-rn">Same amount every month</span>' + fx + '</span></p><p class="sp-rs"><i></i><span><span class="sp-rn">6% of what’s left</span>' + sh + '</span></p>';
    }
    onView(box, draw, .15);
  })();

  /* ---------- 3. how much would a bad year hurt ---------- */
  (function () {
    var q = $('spHurt'); if (!q) return;
    var stats = MIXES.map(function (m) {
      var worst = 0, ends = [];
      STARTS.forEach(function (y) {
        var r = run(m.w, y, SPAN, 'share'); ends.push(r.end);
        for (var k = 1; k < r.take.length; k++) worst = Math.min(worst, r.take[k] / r.take[k - 1] - 1);
      });
      ends.sort(function (a, b) { return a - b; });
      return { m: m, cut: Math.round(-worst * 100), mid: (ends[5] + ends[6]) / 2 };
    });
    var maxCut = 0, maxMid = 0; stats.forEach(function (s) { maxCut = Math.max(maxCut, s.cut); maxMid = Math.max(maxMid, s.mid); });
    q.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      q.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      var lim = +b.dataset.cut, out = $('spHurtOut'), first = out.hidden; out.hidden = false;
      $('spMixes').innerHTML = stats.map(function (s) {
        return '<div class="sp-mx"><p class="sp-mn"><b>' + esc(s.m.name) + '</b><span>' + esc(s.m.sub) + '</span></p>' +
          '<div class="sp-mr"><span>Biggest drop in monthly spending, one year to the next</span><div class="sp-mt"><i class="c" style="width:' + (s.cut / maxCut * 100).toFixed(1) + '%"></i><em style="left:' + Math.min(100, lim / maxCut * 100).toFixed(1) + '%"></em></div><b>' + s.cut + '%</b></div>' +
          '<div class="sp-mr"><span>Typical money left after 15 years</span><div class="sp-mt"><i class="l" style="width:' + (s.mid / maxMid * 100).toFixed(1) + '%"></i></div><b>' + rs(s.mid) + '</b></div>' +
          '</div>';
      }).join('');
      if (first && !reduce) out.classList.add('sp-in');
      var within = stats.filter(function (s) { return s.cut <= lim; }).length;
      $('spHurtSay').innerHTML = esc('In these past years, ' + (within === stats.length ? 'every mix' : within === 0 ? 'none of the mixes' : within + ' of the 4 mixes') + ' had a biggest drop smaller than the ' + lim + '% you picked. The mixes with smaller drops mostly had less money left.') +
        '<span class="sp-note">Spread out had a smaller drop and more left than half and half here, partly because gold rose in 2008 and 2011, when shares fell hardest. That may not happen again. The small line on each bar marks the cut you picked.</span>';
      T('spend_hurt', { cut: lim });
    });
  })();

  /* ---------- 4. the share grows with age ---------- */
  (function () {
    var a = $('spAge'); if (!a) return;
    var END = 95, LIFE = [[85, 5.3], [80, 7.0], [75, 9.3], [70, 11.9], [65, 14.9], [60, 18.3]], tm = null, sends = 0;
    var dots = $('spDots'), h = ''; for (var i = 50; i < END; i++) h += '<i data-a="' + i + '"></i>'; dots.innerHTML = h;
    function paint() {
      var age = +a.value, left = Math.max(1, END - age), share = 1 / left;
      $('spAgeV').textContent = age;
      Y.glide($('spAgeBig'), share * 100, function (v) { return v.toFixed(1) + '% of your savings this year'; }, 600);
      $('spAgeSub').textContent = 'If you had ₹1 crore at this age, that is about ' + month(POT * share) + ' a month, with ' + left + ' years still to plan for.' + (age < 78 ? ' The scenes above took 6% a year, which is the even share at about age 78.' : '');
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
    paint();
  })();
})();

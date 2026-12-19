/* Year on Year: Guess the line. Three rounds. The visitor draws how they think money moved in India from 2000,
   then the real line draws itself over the guess. Real years only (js/data.js), before tax.
   1. ₹100 kept at home: what it buys each year, after rising prices (CPI-IW).
   2. ₹2,000 a month in the Nifty 50 Total Return Index: ₹24,000 a year, counted as if added mid-year,
      the same way as the home page's opening chart.
   3. ₹1 lakh put in the Nifty 50 Total Return Index once, at the start of 2000.
   Point i is the start of year 2000+i, so point 26 is the end of 2025.
   Closeness: 100 minus twice the average gap between the guess and the real line, as a share of the chart's height. */
(function () {
  var D = window.YOY_DATA, box = document.getElementById('gl');
  if (!D || !box) return;
  var N = 26, i, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function T(k, p) { try { if (window.yoyTrack) yoyTrack(k, p || {}); } catch (e) {} }
  var cash = [100], sip = [0], put = [0], one = [100000];
  for (i = 0; i < N; i++) {
    cash.push(cash[i] / (1 + D.cpi[i]));
    sip.push(sip[i] * (1 + D.eq[i]) + 24000 * Math.sqrt(1 + D.eq[i])); put.push(24000 * (i + 1));
    one.push(one[i] * (1 + D.eq[i]));
  }
  function rs(v) {
    if (v >= 1e7) return '\u20b9' + (v / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' crore';
    if (v >= 1e5) return '\u20b9' + (v / 1e5).toFixed(1).replace(/\.0$/, '') + ' lakh';
    return '\u20b9' + Math.round(v).toLocaleString('en-IN');
  }
  var F = window.yoyFun || { burst: function () {}, count: function (el, to, f) { el.textContent = f(to); }, badge: function () {} };
  function title(c) { return c >= 90 ? 'Spot on' : c >= 80 ? 'Sharp eye' : c >= 65 ? 'Close' : c >= 45 ? 'Getting there' : 'Most people start here'; }
  var beat = (function () { var m = /[?&]beat=(\d{1,3})\b/.exec(location.search); var v = m ? +m[1] : NaN; return v >= 0 && v <= 100 ? v : null; })();
  var R = [
    { k: 'cash', q: '\u20b9100 kept at home in 2000. What could it buy each year after that?', unit: 'What it buys', max: 100, known: 5, real: cash,
      ticks: [0, 25, 50, 75, 100], fmt: function (v) { return '\u20b9' + Math.round(v); },
      say: function (g, r) { return 'By the end of 2025 it bought what <b>' + this.fmt(r) + '</b> bought in 2000. You drew ' + this.fmt(g) + '. Prices rose about 4.6 times, so cash quietly shrank.'; } },
    { k: 'sip', q: '\u20b92,000 a month into Nifty 50 shares from 2000. How did it grow?', unit: 'What it was worth', max: 6e6, known: 5, real: sip, ref: put, refL: 'What was put in',
      ticks: [0, 2e6, 4e6, 6e6], fmt: rs,
      say: function (g, r) { return 'It reached <b>' + rs(r) + '</b> from ' + rs(put[N]) + ' put in. You drew ' + rs(g) + '. Slow for years, then fast, with hard falls on the way.'; } },
    { k: 'one', q: '\u20b91 lakh put in Nifty 50 shares once, in 2000. Was the ride smooth?', unit: 'What it was worth', max: 3e6, known: 4, real: one,
      ticks: [0, 1e6, 2e6, 3e6], fmt: rs,
      say: function (g, r) { return 'It ended at <b>' + rs(r) + '</b>. You drew ' + rs(g) + '. In 2008 it fell by half. The money grew because it stayed through the falls.'; } }
  ];
  var W = 360, H = 250, L = 46, Rt = 12, Tp = 14, B = 30, PW = W - L - Rt, PH = H - Tp - B;
  function X(j) { return L + PW * j / N; }
  function Y(v, m) { return Tp + PH * (1 - Math.max(0, Math.min(1, v / m))); }
  function path(a, m, from, to) { var s = ''; for (var j = from; j <= to; j++) if (a[j] != null) s += (s ? 'L' : 'M') + X(j).toFixed(1) + ' ' + Y(a[j], m).toFixed(1); return s; }
  var NS = 'http://www.w3.org/2000/svg';
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }

  var stage = box.querySelector('.gl-stage'), qEl = box.querySelector('.gl-q'), num = box.querySelector('.gl-n'),
    show = box.querySelector('.gl-show'), next = box.querySelector('.gl-next'), say = box.querySelector('.gl-say'),
    score = box.querySelector('.gl-score'), hint = box.querySelector('.gl-hint'), key = box.querySelector('.gl-key'), dots = box.querySelectorAll('.gl-dots i'),
    end = document.getElementById('glEnd'), slider = box.querySelector('.gl-end input'), sliderL = box.querySelector('.gl-end label b');
  var r = 0, g, done, scores = [], guesses = [];

  function round(n) {
    r = n; var o = R[r]; done = false; g = [];
    for (var j = 0; j <= o.known; j++) g[j] = o.real[j];
    qEl.textContent = o.q; num.textContent = 'Round ' + (r + 1) + ' of 3';
    [].forEach.call(dots, function (d, k) { d.className = k < r ? 'was' : k === r ? 'now' : ''; });
    say.innerHTML = ''; key.hidden = true; score.textContent = ''; score.hidden = true; next.hidden = true; box.querySelector('.gl-end').hidden = false; show.hidden = false; show.disabled = true;
    hint.hidden = false; hint.textContent = 'Draw with your finger or mouse, from the dot to the right edge.';
    slider.max = o.max; slider.step = o.max / 200; slider.value = o.real[o.known]; sliderL.textContent = o.fmt(+slider.value);
    draw();
  }
  function draw() {
    var o = R[r]; stage.innerHTML = '';
    var s = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': o.unit + ', 2000 to 2025. Draw your guess.' }, stage);
    o.ticks.forEach(function (t) { el('line', { x1: L, x2: W - Rt, y1: Y(t, o.max), y2: Y(t, o.max), class: 'gl-grid' }, s); var tx = el('text', { x: L - 6, y: Y(t, o.max) + 4, class: 'gl-ax', 'text-anchor': 'end' }, s); tx.textContent = o.k === 'cash' ? '\u20b9' + t : (t ? (t / 1e5) + 'L' : '0'); });
    [[0, '2000'], [10, '2010'], [20, '2020'], [N, '2025']].forEach(function (t) { var tx = el('text', { x: X(t[0]), y: H - 10, class: 'gl-ax', 'text-anchor': t[0] === N ? 'end' : t[0] ? 'middle' : 'start' }, s); tx.textContent = t[1]; });
    el('rect', { x: X(o.known), y: Tp, width: X(N) - X(o.known), height: PH, class: 'gl-zone' }, s);
    if (o.ref) { el('path', { d: path(o.ref, o.max, 0, N), class: 'gl-ref' }, s); var rl = el('text', { x: X(N) - 4, y: Y(o.ref[N], o.max) - 6, class: 'gl-ax gl-refl', 'text-anchor': 'end' }, s); rl.textContent = o.refL; }
    el('path', { d: path(o.real, o.max, 0, o.known), class: 'gl-known' }, s);
    el('circle', { cx: X(o.known), cy: Y(o.real[o.known], o.max), r: 5, class: 'gl-dot' }, s);
    var gp = el('path', { d: path(g, o.max, o.known, N), class: 'gl-guess' }, s);
    if (done) {
      var rp = el('path', { d: path(o.real, o.max, o.known, N), class: 'gl-real' }, s);
      if (!still && rp.getTotalLength) { var len = rp.getTotalLength(); rp.style.strokeDasharray = len; rp.style.strokeDashoffset = len; rp.getBoundingClientRect(); rp.style.transition = 'stroke-dashoffset 2.4s cubic-bezier(.22,.61,.36,1)'; rp.style.strokeDashoffset = 0; }
      return;
    }
    var hit = el('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent', class: 'gl-hit' }, s), down = false, last = o.known;
    function at(e) { var b = s.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height; return { j: Math.round((x - L) / PW * N), v: o.max * (1 - (y - Tp) / PH) }; }
    function mark(p) {
      var j = Math.max(o.known + 1, Math.min(N, p.j)), v = Math.max(0, Math.min(o.max, p.v));
      var a = last, va = g[a] != null ? g[a] : g[o.known];
      if (j > a) for (var k = a + 1; k <= j; k++) g[k] = va + (v - va) * (k - a) / (j - a); else g[j] = v;
      last = Math.max(last, j);
      gp.setAttribute('d', path(g, o.max, o.known, N));
      if (g[N] != null) { show.disabled = false; hint.textContent = 'Happy with it? Tap Show me. Or draw again.'; slider.value = g[N]; sliderL.textContent = o.fmt(g[N]); }
    }
    hit.addEventListener('pointerdown', function (e) { down = true; try { hit.setPointerCapture(e.pointerId); } catch (x) {} var p = at(e); if (p.j <= o.known + 1) { for (var k = o.known + 1; k <= N; k++) g[k] = null; last = o.known; } mark(p); e.preventDefault(); });
    hit.addEventListener('pointermove', function (e) { if (down) { mark(at(e)); e.preventDefault(); } });
    ['pointerup', 'pointercancel'].forEach(function (t) { hit.addEventListener(t, function () { down = false; }); });
  }
  /* for anyone who would rather not draw: a slider sets where the line ends, joined by a smooth curve */
  slider.addEventListener('input', function () {
    if (done) return; var o = R[r], a = o.real[o.known], b = +slider.value;
    for (var k = o.known + 1; k <= N; k++) { var t = (k - o.known) / (N - o.known); g[k] = a + (b - a) * t * t; }
    sliderL.textContent = o.fmt(b); show.disabled = false; draw();
  });
  show.addEventListener('click', function () {
    var o = R[r], s = 0, c = 0;
    for (var k = o.known + 1; k <= N; k++) { s += Math.abs((g[k] == null ? g[o.known] : g[k]) - o.real[k]) / o.max; c++; }
    var close = Math.max(0, Math.min(100, Math.round(100 - 200 * s / c)));
    scores[r] = close; guesses[r] = g.slice(); done = true; draw();
    show.hidden = true; hint.hidden = true; box.querySelector('.gl-end').hidden = true;
    key.hidden = false; score.hidden = false; score.innerHTML = '<span class="gl-title">' + title(close) + '</span><b class="gl-pct">0%</b> close';
    F.count(score.querySelector('.gl-pct'), close, function (v) { return Math.round(v) + '%'; }, 1100);
    if (close >= 80) setTimeout(function () { F.burst(score, close >= 92); }, 700);
    mark2008();
    say.innerHTML = o.say(g[N], o.real[N]);
    next.hidden = false; next.textContent = r < 2 ? 'Next round' : 'See how you did';
    T('guess_round', { r: r + 1, close: close });
  });
  /* after the real line has drawn, mark its biggest one-year fall: the year that surprises people most */
  function mark2008() {
    var o = R[r], s = stage.querySelector('svg'), worst = 0, at = -1;
    for (var k = o.known + 1; k <= N; k++) { var ch = o.real[k] / o.real[k - 1] - 1; if (ch < worst) { worst = ch; at = k; } }
    if (!s || at < 0 || worst > -0.2) return;
    setTimeout(function () {
      var gx = el('g', { class: 'gl-mark' }, s), x0 = X(at), y0 = Y(o.real[at], o.max);
      el('circle', { cx: x0, cy: y0, r: 6, class: 'gl-mdot' }, gx);
      var t = el('text', { x: x0 + 8, y: y0 > H - B - 24 ? y0 - 10 : y0 + 18, class: 'gl-mtx' }, gx); t.textContent = (D.y0 + at - 1) + ': fell ' + Math.round(-worst * 100) + '%';
    }, still ? 0 : 2300);
  }
  next.addEventListener('click', function () { if (r < 2) { round(r + 1); box.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); } else finish(); });

  function finish() {
    var avg = Math.round((scores[0] + scores[1] + scores[2]) / 3);
    box.hidden = true; end.hidden = false;
    F.count(end.querySelector('.gl-avg'), avg, function (v) { return Math.round(v) + '%'; }, 1300);
    end.querySelector('.gl-ftitle').textContent = title(avg);
    var bt = end.querySelector('.gl-beat');
    if (beat !== null) { bt.hidden = false; bt.textContent = avg > beat ? 'You beat your friend\'s ' + beat + '%.' : avg === beat ? 'A tie with your friend at ' + beat + '%.' : 'Your friend wins this time, by ' + (beat - avg) + ' points.'; }
    setTimeout(function () { if (avg >= 75 || (beat !== null && avg > beat)) F.burst(end.querySelector('h2'), avg >= 88 || (beat !== null && avg > beat)); F.badge('guess'); }, 900);
    var minis = end.querySelector('.gl-minis'); minis.innerHTML = '';
    R.forEach(function (o, k) {
      var f = document.createElement('figure'); f.className = 'gl-mini'; minis.appendChild(f);
      var s = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, f);
      el('path', { d: path(o.real, o.max, 0, o.known), class: 'gl-known' }, s);
      el('path', { d: path(guesses[k], o.max, o.known, N), class: 'gl-guess' }, s);
      el('path', { d: path(o.real, o.max, o.known, N), class: 'gl-real' }, s);
      var c = document.createElement('figcaption'); c.innerHTML = ['Cash at home', '\u20b92,000 a month', '\u20b91 lakh once'][k] + ' <b>' + scores[k] + '%</b>'; f.appendChild(c);
    });
    T('guess_done', { close: avg });
    if (window.yoyShare) yoyShare.mount(document.getElementById('glShare'), {
      from: 'guess', path: '/guess/?beat=' + avg, title: 'Challenge someone to beat ' + avg + '%',
      why: 'They get the same three rounds, with your score to beat.',
      result: 'Include my score and picture',
      text: function (w) { return (w ? 'I was ' + avg + '% close. Can you beat me? ' : '') + 'Guess the line: draw how money moved in India since 2000, then see what really happened. Two minutes.'; },
      card: function () { return card(avg); }, cardAlt: 'my three guesses against the real lines, ' + avg + '% close'
    });
    end.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }
  /* the picture for sharing: the three guesses against the real lines. Only the fixed examples, nothing of the visitor's own. */
  function card(avg) {
    return new Promise(function (ok) {
      var c = document.createElement('canvas'); if (!c.getContext) return ok(null);
      c.width = 1080; c.height = 1350; var x = c.getContext('2d');
      x.fillStyle = '#faf7ee'; x.fillRect(0, 0, 1080, 1350);
      x.fillStyle = '#8f6f22'; x.font = '700 30px system-ui,sans-serif'; x.fillText('GUESS THE LINE', 80, 110);
      x.fillStyle = '#144c30'; x.font = '600 64px Georgia,serif'; x.fillText('I was ' + avg + '% close.', 80, 190);
      x.fillStyle = '#56645d'; x.font = '34px system-ui,sans-serif'; x.fillText('How money really moved in India since 2000', 80, 245);
      R.forEach(function (o, k) {
        var top = 300 + k * 300, l = 80, w = 920, h = 230;
        x.fillStyle = '#ffffff'; x.strokeStyle = '#e6dfca'; x.lineWidth = 2; x.beginPath(); if (x.roundRect) x.roundRect(l, top, w, h, 22); else x.rect(l, top, w, h); x.fill(); x.stroke();
        x.fillStyle = '#1d2a24'; x.font = '600 32px system-ui,sans-serif'; x.fillText(['Cash at home', '\u20b92,000 a month', '\u20b91 lakh once'][k], l + 30, top + 52);
        x.fillStyle = '#144c30'; x.textAlign = 'right'; x.fillText(scores[k] + '% close', l + w - 30, top + 52); x.textAlign = 'left';
        function line(a, from, to, col, dash, lw) { x.strokeStyle = col; x.lineWidth = lw; x.setLineDash(dash); x.beginPath(); for (var j = from; j <= to; j++) { var px = l + 30 + (w - 60) * j / N, py = top + 75 + 130 * (1 - Math.min(1, a[j] / o.max)); if (j === from) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke(); x.setLineDash([]); }
        line(o.real, 0, o.known, '#144c30', [], 6); line(guesses[k], o.known, N, '#b8892b', [14, 12], 6); line(o.real, o.known, N, '#144c30', [], 6);
      });
      x.fillStyle = '#56645d'; x.font = '28px system-ui,sans-serif'; x.fillText('Gold dashes: my guess.  Green: what happened. Past years, before tax.', 80, 1250);
      x.fillStyle = '#144c30'; x.font = '700 34px system-ui,sans-serif'; x.fillText('yearonyear.in/guess', 80, 1300);
      c.toBlob(function (b) { ok(b); }, 'image/png');
    });
  }
  end.querySelector('.gl-again').addEventListener('click', function () { end.hidden = true; box.hidden = false; scores = []; guesses = []; round(0); });
  if (beat !== null) { var bn = box.querySelector('.gl-chal'); bn.hidden = false; bn.innerHTML = 'A friend scored <b>' + beat + '%</b>. Can you beat it?'; }
  round(0);
})();

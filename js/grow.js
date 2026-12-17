/* Year on Year: how money grows. Compounding, saving more with each raise, staying put through a crash,
   and looking less often. All growth uses India's real years 2000 to 2025 from js/data.js. */
(function () {
  var Y = window.Y, D = window.YOY_DATA; if (!Y || !D) return;
  var d = document, rs = Y.rs, T = Y.T, esc = Y.esc, fmt = Y.fmt, R = Y.R, reduce = Y.reduce, glide = Y.glide, mk = Y.mk, onView = Y.onView;
  function $(id) { return d.getElementById(id); }
  var NY = D.eq.length, END = D.y0 + NY - 1;
  function prod(a, f) { var p = 1; for (var i = 0; i < a.length; i++) p *= 1 + f(i); return p; }
  var priceAll = prod(D.cpi, function (i) { return D.cpi[i]; });
  var EQ_NOM = Math.pow(prod(D.eq, function (i) { return D.eq[i]; }), 1 / NY) - 1;
  var CPI = Math.pow(priceAll, 1 / NY) - 1;
  var EQ_REAL = (1 + EQ_NOM) / (1 + CPI) - 1;
  var FD_REAL = Math.pow(prod(D.fd, function (i) { return D.fd[i]; }) / priceAll, 1 / NY) - 1;
  function pc(x, dp) { return (x * 100).toFixed(dp == null ? 1 : dp) + '%'; }
  /* value of saving m a month for n years at a yearly rate r, compounded monthly */
  function fvm(m, r, n) { var i = Math.pow(1 + r, 1 / 12) - 1; return i === 0 ? m * 12 * n : m * (Math.pow(1 + i, 12 * n) - 1) / i; }
  function tick(el, to, ms) { el._v = el._v == null ? 0 : el._v; glide(el, to, rs, ms || 1200); }
  d.querySelectorAll('[data-rate]').forEach(function (el) {
    var k = el.dataset.rate; el.textContent = k === 'eqreal' ? pc(EQ_REAL) : k === 'fdreal' ? pc(FD_REAL) : k === 'eq' ? pc(EQ_NOM) : pc(CPI);
  });

  /* ---------- 1. guess what time does ---------- */
  (function () {
    var box = $('gCompound'); if (!box) return;
    var M = 5000, g = $('gcGuess'), gv = $('gcGuessV'), btn = $('gcShow'), out = $('gcOut'), yr = $('gcYears'), yv = $('gcYearsV'), shown = false, sends = 0, tm = null;
    function paintGuess() { gv.textContent = rs(+g.value); }
    g.addEventListener('input', paintGuess); paintGuess();
    function draw(n, guess) {
      var put = M * 12 * n, fd = fvm(M, FD_REAL, n), eq = fvm(M, EQ_REAL, n), mx = Math.max(eq, guess || 0) * 1.08;
      var rows = [['Your own money', put, 'put'], ['In bank deposits', fd, 'fd'], ['In shares', eq, 'eq']];
      if (guess) rows.splice(1, 0, ['Your guess', guess, 'you']);
      var h = '<div class="gbars">' + rows.map(function (r) { return '<div class="gb ' + r[2] + '"><span>' + esc(r[0]) + '</span><div class="gt"><i style="width:' + (r[1] / mx * 100).toFixed(1) + '%"></i></div><b data-v="' + Math.round(r[1]) + '"></b></div>'; }).join('') + '</div>';
      var say = '';
      if (n >= 20) {
        var firstGrowth = fvm(M, EQ_REAL, 10) - M * 120, lastGrowth = eq - fvm(M, EQ_REAL, n - 10) - M * 120;
        say = 'In shares, the money grew by <b>' + rs(firstGrowth) + '</b> in the first ten years and by <b>' + rs(lastGrowth) + '</b> in the last ten. Growth starts slow and speeds up, which is why time matters more than the amount.';
      } else say = 'Slide to 20 or 30 years. Most of the growth comes in the later years.';
      out.innerHTML = h + '<p class="gsay">' + say + '</p>';
      out.querySelectorAll('b[data-v]').forEach(function (b) { b.textContent = rs(+b.dataset.v); });
    }
    btn.addEventListener('click', function () {
      shown = true; btn.hidden = true; g.disabled = true; box.classList.add('shown');
      var eq = fvm(M, EQ_REAL, 20), off = Math.abs(+g.value - eq) / eq;
      $('gcVerdict').textContent = off <= .1 ? 'Close. Most people guess much lower.' : +g.value < eq ? 'Most people guess low, like you did. The real number:' : 'You guessed high. The real number:';
      $('gcMore').hidden = false; out.classList.add('gfirst'); draw(20, +g.value); setTimeout(function () { out.classList.remove('gfirst'); }, 2400);
      T('grow_guess', { guess: +g.value, answer: Math.round(eq) });
    });
    yr.addEventListener('input', function () {
      var n = +yr.value; yv.textContent = n + ' years'; $('gcPut').textContent = rs(M * 12 * n); draw(n, null);
      clearTimeout(tm); tm = setTimeout(function () { if (sends < 3) { sends++; T('grow_years', { years: n }); } }, 2000);
    });
  })();

  /* ---------- 2. save a little more with each raise ---------- */
  (function () {
    var box = $('gStep'); if (!box) return;
    var m = $('gsMonthly'), mv = $('gsMonthlyV'), step = 10, out = $('gsOut'), tm = null, sends = 0, N = 20;
    if (window.yoyStep) yoyStep.mount($('gsStep'), { from: 'grow', kind: 'grow', amt: +m.value });
    function sim(m0, s) {
      /* nominal: saving rises by s each year; grows like shares did on average; result in today's rupees */
      var i = Math.pow(1 + EQ_NOM, 1 / 12) - 1, v = 0, amt = m0;
      for (var y = 0; y < N; y++) { for (var k = 0; k < 12; k++) v = v * (1 + i) + amt; amt *= 1 + s; }
      return { today: v / Math.pow(1 + CPI, N), last: m0 * Math.pow(1 + s, N - 1), lastToday: m0 * Math.pow(1 + s, N - 1) / Math.pow(1 + CPI, N - 1) };
    }
    function yearly(m0, s) {
      var i = Math.pow(1 + EQ_NOM, 1 / 12) - 1, v = 0, amt = m0, out = [0];
      for (var y = 0; y < N; y++) { for (var k = 0; k < 12; k++) v = v * (1 + i) + amt; amt *= 1 + s; out.push(v / Math.pow(1 + CPI, y + 1)); }
      return out;
    }
    var ch = $('gsChart'), svg = null, pa, pb, la, lb, gy;
    function chart(m0, s) {
      if (!ch) return; var F = svg ? [+svg.getAttribute('data-w'), +svg.getAttribute('data-h')] : (window.yoyFit ? yoyFit(ch, 460, 200) : [460, 200]), W = F[0], H = F[1], L = 6, Rm = 6, Tp = 14, Bm = 22, a = yearly(m0, 0), b = yearly(m0, s), mx = Math.max(b[N], a[N]) * 1.06;
      var X = function (k) { return L + k / N * (W - L - Rm); }, Yy = function (v) { return Tp + (1 - v / mx) * (H - Tp - Bm); };
      if (!svg) {
        svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'data-w': W, 'data-h': H });
        gy = mk('g', {}, svg);
        pb = mk('path', { fill: 'rgba(29,107,69,.16)', stroke: '#1d6b45', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, svg);
        pa = mk('path', { fill: 'rgba(200,150,46,.22)', stroke: '#c8962e', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, svg);
        (W < 400 ? [0, 10, 20] : [0, 5, 10, 15, 20]).forEach(function (k) { var t = mk('text', { x: X(k), y: H - 5, 'font-size': 11, fill: '#6b776f', 'text-anchor': k === 0 ? 'start' : k === 20 ? 'end' : 'middle' }, svg); t.textContent = k ? 'Year ' + k : 'Start'; });
        ch.appendChild(svg);
      }
      function area(v) { return 'M' + X(0) + ',' + Yy(0) + v.map(function (x, k) { return 'L' + X(k).toFixed(1) + ',' + Yy(x).toFixed(1); }).join('') + 'L' + X(N) + ',' + Yy(0) + 'Z'; }
      pb.setAttribute('d', area(b)); pa.setAttribute('d', area(a));
      svg.setAttribute('aria-label', 'Chart of what you build over 20 years in today\'s rupees. Saving the same ' + rs(m0) + ' every month ends at ' + rs(a[N]) + '. Raising it ' + Math.round(s * 100) + '% every year ends at ' + rs(b[N]) + '.');
    }
    function run(user) {
      var m0 = +m.value; mv.textContent = R + fmt.format(m0) + ' a month';
      if (window.yoyStep) yoyStep.set('grow', { amt: m0 });
      var a = sim(m0, 0), b = sim(m0, step / 100);
      tick($('gsFlat'), a.today); tick($('gsUp'), b.today); chart(m0, step / 100);
      $('gsUpL').textContent = step ? 'Raised ' + step + '% every year' : 'Raised 0% every year';
      $('gsSay').innerHTML = step ? 'By year 20 you\'d be putting aside <b>' + rs(b.last) + '</b> a month, about <b>' + rs(b.lastToday) + '</b> in today\'s money. A raise you never got used to spending doesn\'t feel like a sacrifice.' :
        'Keeping the same amount for 20 years means your saving quietly shrinks, because ' + R + fmt.format(m0) + ' buys less every year.';
      if (user) { clearTimeout(tm); tm = setTimeout(function () { if (sends < 3) { sends++; T('grow_step', { monthly: m0, step: step }); } }, 2000); }
    }
    m.addEventListener('input', function () { run(true); });
    box.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () { step = +b.dataset.step; box.querySelectorAll('[data-step]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); run(true); });
    });
    onView(box, function () { run(false); }, .2);
  })();

  /* ---------- 3. the hardest part is sitting still ---------- */
  (function () {
    var box = $('gStay'); if (!box) return;
    var sy = $('gyStart'), syv = $('gyStartV'), away = 1, chart = $('gyChart'), tm = null, sends = 0;
    function path(S, k) {
      var pot = 0, inq = true, out = [];
      for (var y = S; y <= END; y++) {
        var i = y - D.y0;
        if (k > 0 && y === 2009) inq = false;
        if (y === 2009 + k) inq = true;
        var r = inq ? D.eq[i] : D.fd[i];
        pot = pot * (1 + r) + 60000 * Math.sqrt(1 + r); out.push(pot);
      }
      return out;
    }
    function run(user) {
      var S = +sy.value; syv.textContent = S;
      var a = path(S, 0), b = path(S, away), put = 60000 * (END - S + 1);
      tick($('gyStayV'), a[a.length - 1]); tick($('gyLeaveV'), b[b.length - 1]);
      $('gyPut').textContent = rs(put);
      var missed = []; for (var y = 2009; y < 2009 + away; y++) missed.push(y + ' (' + (D.eq[y - D.y0] >= 0 ? '+' : '') + Math.round(D.eq[y - D.y0] * 100) + '%)');
      var gap = a[a.length - 1] - b[b.length - 1];
      $('gySay').innerHTML = gap > a[a.length - 1] * 0.03 ? 'Ravi missed ' + esc(missed.join(', ')) + '. That one decision left him <b>' + rs(gap) + '</b> behind Meena by the end of ' + END + ', though they saved exactly the same.' :
        'This time Ravi came out almost level, because he also happened to miss a bad year. Nobody knows in advance which years those will be, which is why most people do better not trying to time it.';
      drawChart(S, a, b);
      if (user) { clearTimeout(tm); tm = setTimeout(function () { if (sends < 3) { sends++; T('grow_stay', { start: S, away: away }); } }, 2000); }
    }
    function drawChart(S, a, b) {
      var F = window.yoyFit ? yoyFit($('gyChart'), 560, 220) : [560, 220], W = F[0], H = F[1], L = W < 400 ? 46 : 58, Rm = 12, Tp = 14, Bm = 28, n = a.length, top = Math.max.apply(null, a.concat(b)) * 1.08;
      var X = function (k) { return L + k / (n - 1) * (W - L - Rm); }, Yy = function (v) { return Tp + (1 - v / top) * (H - Tp - Bm); };
      var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Meena and Ravi\'s savings from ' + S + ' to ' + END + '. Meena ends with ' + rs(a[n - 1]) + ', Ravi with ' + rs(b[n - 1]) + '.' });
      [0, .5, 1].forEach(function (f) { mk('line', { x1: L, x2: W - Rm, y1: Yy(top * f), y2: Yy(top * f), stroke: '#ece6d4' }, svg); var t = mk('text', { x: L - 8, y: Yy(top * f) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#56645d' }, svg); t.textContent = W < 400 ? rs(top * f).replace(' lakh', 'L').replace(' crore', 'Cr') : rs(top * f); });
      var k08 = 2008 - S; if (k08 >= 0) { mk('rect', { x: X(k08) - 6, y: Tp, width: 12, height: H - Tp - Bm, fill: '#b4442f', 'fill-opacity': .08 }, svg); var c = mk('text', { x: X(k08) + 9, y: Tp + 10, 'font-size': 11, fill: '#b4442f' }, svg); c.textContent = '2008 crash'; }
      var t0 = mk('text', { x: L, y: H - 8, 'font-size': 11, fill: '#56645d' }, svg); t0.textContent = S;
      var t1 = mk('text', { x: W - Rm, y: H - 8, 'text-anchor': 'end', 'font-size': 11, fill: '#56645d' }, svg); t1.textContent = END;
      var pb = mk('path', { d: 'M' + b.map(function (v, k) { return X(k) + ',' + Yy(v); }).join('L'), fill: 'none', stroke: '#c08a24', 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, svg);
      var pa = mk('path', { d: 'M' + a.map(function (v, k) { return X(k) + ',' + Yy(v); }).join('L'), fill: 'none', stroke: '#144c30', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      var old = chart.querySelector('svg'); chart.appendChild(svg);
      if (old) { old.classList.add('gone'); setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, reduce ? 0 : 600); }
      if (!reduce && pa.getTotalLength) { var len = pa.getTotalLength() || 800; pa.style.strokeDasharray = len; pa.style.strokeDashoffset = len; requestAnimationFrame(function () { requestAnimationFrame(function () { pa.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.22,.61,.36,1)'; pa.style.strokeDashoffset = 0; }); }); }
    }
    sy.addEventListener('input', function () { run(true); });
    box.querySelectorAll('[data-away]').forEach(function (b) {
      b.addEventListener('click', function () { away = +b.dataset.away; box.querySelectorAll('[data-away]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); run(true); });
    });
    onView(box, function () { run(false); }, .2);
  })();

  /* ---------- 4. look less, feel calmer ---------- */
  (function () {
    var box = $('gLook'); if (!box) return;
    var chart = $('glChart'), view = 'year';
    var yearly = D.eq.map(function (r, i) { return { l: String(D.y0 + i), v: r }; });
    var tens = []; for (var s = 0; s + 10 <= NY; s++) { var g = 1; for (var i = s; i < s + 10; i++) g *= 1 + D.eq[i]; tens.push({ l: (D.y0 + s) + '-' + String(D.y0 + s + 9).slice(2), v: Math.pow(g, .1) - 1 }); }
    function draw() {
      var F = window.yoyFit ? yoyFit(chart, 560, 230) : [560, 230], data = view === 'year' ? yearly : tens, n = data.length, W = F[0], H = F[1], L = 40, Rm = 8, Tp = 12, Bm = 26;
      var hi = .8, lo = -.6, X = function (k) { return L + k * (W - L - Rm) / n; }, bw = (W - L - Rm) / n * .72, Yy = function (v) { return Tp + (hi - v) / (hi - lo) * (H - Tp - Bm); };
      var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': view === 'year' ? 'Nifty 50 return in each year from ' + D.y0 + ' to ' + END + '. Five years were negative.' : 'Nifty 50 average yearly return over every ten-year stretch from 2000. The stretches overlap. None was negative in these past years.' });
      [-.5, 0, .5].forEach(function (v) { mk('line', { x1: L, x2: W - Rm, y1: Yy(v), y2: Yy(v), stroke: v === 0 ? '#9aa69f' : '#ece6d4' }, svg); var t = mk('text', { x: L - 6, y: Yy(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#56645d' }, svg); t.textContent = Math.round(v * 100) + '%'; });
      data.forEach(function (p, k) {
        var y0 = Yy(Math.max(0, p.v)), h = Math.abs(Yy(p.v) - Yy(0)), r = mk('rect', { x: X(k) + 1, y: y0, width: bw, height: Math.max(1, h), rx: 2, fill: p.v < 0 ? '#b4442f' : '#2e7d52' }, svg);
        var tt = mk('title', {}, r); tt.textContent = p.l + ': ' + (p.v >= 0 ? '+' : '') + Math.round(p.v * 100) + '%';
        if (!reduce) { r.style.transformBox = 'fill-box'; r.style.transformOrigin = p.v < 0 ? 'top' : 'bottom'; r.style.transform = 'scaleY(0)'; r.style.transition = 'transform .9s cubic-bezier(.22,.61,.36,1) ' + (k * 30) + 'ms'; }
      });
      var a = mk('text', { x: L, y: H - 6, 'font-size': 11, fill: '#56645d' }, svg); a.textContent = data[0].l;
      var b = mk('text', { x: W - Rm, y: H - 6, 'text-anchor': 'end', 'font-size': 11, fill: '#56645d' }, svg); b.textContent = data[n - 1].l;
      var old = chart.querySelector('svg'); chart.appendChild(svg); if (old) old.parentNode.removeChild(old);
      if (!reduce) requestAnimationFrame(function () { requestAnimationFrame(function () { svg.querySelectorAll('rect').forEach(function (r) { r.style.transform = 'scaleY(1)'; }); }); });
      var negs = data.filter(function (p) { return p.v < 0; }).length;
      $('glSay').innerHTML = view === 'year' ? 'Looked at year by year, shares fell in <b>' + negs + ' of ' + n + '</b> years, once by 51%. Each red bar is a year that felt like a disaster.' :
        'Looked at ten years at a time, shares grew in <b>all ' + n + '</b> of these past stretches, which overlap, so they are not ' + n + ' separate decades. The worst, 2008 to 2017, still grew about ' + Math.round(Math.min.apply(null, tens.map(function (p) { return p.v; })) * 100) + '% a year, though a little less than prices rose that decade.';
    }
    box.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () { view = b.dataset.view; box.querySelectorAll('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); T('grow_look', { view: view }); });
    });
    onView(box, draw, .25);
  })();
})();

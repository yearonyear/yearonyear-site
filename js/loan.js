/* Year on Year: pay the home loan early, or invest the extra?
   Monthly steps. Same EMI throughout, worked out from what is left, the rate and the years left.
   Early: the extra goes to the loan each month until it is cleared, then EMI + extra is invested
   every month until the loan would have ended. Invest: EMI as usual, extra invested every month.
   Both compared on the day the loan would have ended. The return is a fixed rate the visitor picks. */
(function () {
  var Y = window.Y; if (!Y) return;
  var d = document, rs = Y.rs, T = Y.T, esc = Y.esc;
  function $(id) { return d.getElementById(id); }
  var RATES = [6, 8, 10, 12], inv = 10, used = {};
  var elP = $('lnP'), elR = $('lnR'), elN = $('lnN'), elX = $('lnX'), box = $('lnI');
  if (!elP || !box) return;

  function dec(el) { var v = parseFloat(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(v) ? v : 0; }
  function yrs(m) {
    var y = Math.floor(m / 12), mo = m % 12, s = [];
    if (y) s.push(y + (y === 1 ? ' year' : ' years'));
    if (mo) s.push(mo + (mo === 1 ? ' month' : ' months'));
    return s.join(' ') || 'under a month';
  }

  function run(P, a, n, X, r) {
    var N = Math.round(n * 12), i = a / 1200, j = r / 1200;
    var emi = i ? P * i * Math.pow(1 + i, N) / (Math.pow(1 + i, N) - 1) : P / N;
    var bA = P, wA = 0, intA = 0, payoff = N, bB = P, wB = 0, intB = 0, A = [-P], B = [-P];
    for (var m = 1; m <= N; m++) {
      if (bA > 0) {
        var ia = bA * i; intA += ia; bA = bA + ia - (emi + X);
        if (bA <= 0) { wA = -bA; bA = 0; payoff = m; }
      } else wA = wA * (1 + j) + emi + X;
      var ib = bB * i; intB += ib; bB = Math.max(0, bB + ib - emi);
      wB = wB * (1 + j) + X;
      if (m % 12 === 0 || m === N) { A.push(wA - bA); B.push(wB - bB); }
    }
    return { emi: emi, payoff: payoff, saved: intB - intA, wA: wA, wB: wB, A: A, B: B, N: N };
  }

  function draw(o, n) {
    var svg = $('lnSvg'); if (!svg) return;
    var W = 640, H = 300, L = 70, R = 14, Tp = 14, Bm = 30;
    var all = o.A.concat(o.B), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    var span = hi - lo || 1; lo -= span * .04; hi += span * .06;
    var K = o.A.length - 1;
    function X(k) { return L + k / K * (W - L - R); }
    function Yv(v) { return Tp + (1 - (v - lo) / (hi - lo)) * (H - Tp - Bm); }
    function path(p) { return p.map(function (v, k) { return (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Yv(v).toFixed(1); }).join(' '); }
    var g = '', t, steps = 4;
    for (t = 0; t <= steps; t++) {
      var v = lo + (hi - lo) * t / steps, y = Yv(v);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#e6e1d3"/>';
      g += '<text x="' + (L - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#6b746e">' + esc(rs(v)) + '</text>';
    }
    if (lo < 0 && hi > 0) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Yv(0).toFixed(1) + '" y2="' + Yv(0).toFixed(1) + '" stroke="#9aa39d" stroke-dasharray="3 3"/>';
    var every = K > 20 ? 5 : K > 10 ? 2 : 1;
    for (t = 0; t <= K; t += every) g += '<text x="' + X(t).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="#6b746e">' + (t ? 'Yr ' + t : 'Now') + '</text>';
    var pk = Math.min(K, o.payoff / 12);
    g += '<line x1="' + X(pk).toFixed(1) + '" x2="' + X(pk).toFixed(1) + '" y1="' + Tp + '" y2="' + (H - Bm) + '" stroke="#c9a24a" stroke-dasharray="2 4"/>';
    g += '<text x="' + (X(pk) + 6).toFixed(1) + '" y="' + (Tp + 12) + '" font-size="12" fill="#8a6d22">Loan cleared</text>';
    g += '<path d="' + path(o.B) + '" fill="none" stroke="#c9a24a" stroke-width="3" stroke-linejoin="round"/>';
    g += '<path d="' + path(o.A) + '" fill="none" stroke="#144c30" stroke-width="3" stroke-linejoin="round"/>';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = g;
  }

  function calc() {
    var P = Y.num ? Y.num(elP) : 0, a = dec(elR), n = dec(elN), X = Y.num ? Y.num(elX) : 0, err = $('lnErr');
    var bad = P < 10000 ? 'Put in the loan still to repay.' : (a <= 0 || a > 25) ? 'Put in a yearly rate between 1% and 25%.' : (n < 1 || n > 30) ? 'Put in between 1 and 30 years left.' : '';
    err.textContent = bad; if (bad) return;
    var o = run(P, a, n, X, inv), early = o.N - o.payoff;
    if (!X) {
      $('lnA1').textContent = 'No change'; $('lnA2').textContent = 'Add an extra amount to see the difference.';
      $('lnB1').textContent = '\u2014'; $('lnB2').textContent = '';
      $('lnV').textContent = 'Your EMI is about ' + rs(o.emi) + ' a month.';
      draw(o, n); return;
    }
    $('lnA1').textContent = early > 0 ? yrs(early) + ' sooner' : 'Cleared on time';
    $('lnA2').innerHTML = 'Loan cleared in ' + esc(yrs(o.payoff)) + '. Interest saved: <b>' + esc(rs(o.saved)) + '</b>.';
    $('lnB1').textContent = rs(o.wB);
    $('lnB2').innerHTML = 'Built up by the time the loan would end, if it earns ' + inv + '% every year. Paying early and then investing the whole EMI would give <b>' + esc(rs(o.wA)) + '</b>.';
    var gap = o.wB - o.wA, near = Math.abs(gap) < Math.max(25000, o.wA * .02);
    $('lnV').innerHTML = near ? 'At ' + inv + '% a year the two come out about the same. The rate to beat is your loan rate, <b>' + a + '%</b>, after tax.'
      : gap > 0 ? 'At ' + inv + '% a year, investing ends about <b>' + esc(rs(gap)) + '</b> ahead, but only if it beats <b>' + a + '%</b> after tax, on average, through the ups and downs.'
      : 'At ' + inv + '% a year, paying early ends about <b>' + esc(rs(-gap)) + '</b> ahead. Investing only wins if it beats <b>' + a + '%</b> after tax, on average.';
    draw(o, n);
  }

  box.innerHTML = RATES.map(function (v) { return '<button type="button" data-v="' + v + '" aria-pressed="' + (v === inv) + '">' + v + '%</button>'; }).join('');
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    inv = +b.dataset.v; box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    T('loan_input', { field: 'rate_' + inv }); calc();
  });
  var tm;
  function later(k) { return function () { if (!used[k]) { used[k] = 1; T('loan_input', { field: k }); } clearTimeout(tm); tm = setTimeout(calc, 300); }; }
  if (Y.money) { Y.money(elP, later('loan')); Y.money(elX, later('extra')); }
  elR.addEventListener('input', later('rate'));
  elN.addEventListener('input', later('years'));
  calc();
})();

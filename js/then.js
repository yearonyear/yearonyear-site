/* Year on Year: Then vs now. Seven prices from around 2000 and today. Tap your guess, then see it.
   Sources (checked 19 Dec 2026, official pages unless noted):
   gold, silver: RBI Handbook of Statistics 2025-26, Table 35 (Mumbai, financial-year averages).
   petrol: Delhi retail, 1 Apr 2002 (PIB, 8 Apr 2003, the earliest official table found) and 26 Oct 2026 (PPAC metro prices).
   pay: lowest central government basic pay, 5th Pay Commission ₹2,550 (1996-2005) and 7th Pay Commission ₹18,000 (from 2016), DoPPW OM 5 Jul 2017.
   tax: basic exemption FY 2000-01 (Budget 2000-01 memo) and income with no tax after the section 87A rebate, new regime, AY 2026-27 (Income Tax Department rates page).
   postcard: 25 paise in 2000 (Budget 2001-02 memo raised it to 50 paise) and 50 paise today (India Post tariff).
   data: TRAI. 2014: cost to the user per GB (Wireless Data report, Aug 2019). Apr-Jun 2026: operators' revenue per GB (TRAI PR 135/2026). */
(function () {
  var box = document.getElementById('tn'); if (!box) return;
  var F = window.yoyFun || { burst: function () {}, count: function (el, to, f) { el.textContent = f(to); }, badge: function () {} };
  function T(k, p) { try { if (window.yoyTrack) yoyTrack(k, p || {}); } catch (e) {} }
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rs(v) {
    if (v < 1) return Math.round(v * 100) + ' paise';
    if (v >= 1e5) return '\u20b9' + (v / 1e5).toFixed(v >= 1e6 ? 0 : 2).replace(/\.?0+$/, '') + ' lakh';
    return '\u20b9' + (v < 100 && v % 1 ? v.toFixed(2) : Math.round(v).toLocaleString('en-IN'));
  }
  var C = [
    { k: 'gold', s: 'Gold', what: '10 grams of gold', then: 4473.6, thenL: '2000-01, Mumbai average', now: 118420.9, nowL: '2025-26, Mumbai average',
      opts: [38000, 62000, 118420.9, 205000], say: 'Gold rose about 26 times. Not every year, though: its average price fell three years in a row from 2013-14.', src: 'RBI Handbook of Statistics' },
    { k: 'petrol', s: 'Petrol', what: '1 litre of petrol in Delhi', then: 26.54, thenL: 'April 2002', now: 102.12, nowL: 'October 2026',
      opts: [55, 78, 102.12, 135], say: 'Petrol rose about 4 times. That sounds like a lot, until you see gold.', src: 'PIB and PPAC' },
    { k: 'pay', s: 'Lowest government pay', what: 'The lowest central government basic pay, a month', then: 2550, thenL: '2000 (5th Pay Commission)', now: 18000, nowL: 'Since 2016 (7th Pay Commission)',
      opts: [9000, 18000, 32000, 45000], say: 'Pay rose about 7 times. Gold rose 26 times. Salaries and prices don\'t move together.', src: 'Department of Pension and Pensioners\' Welfare' },
    { k: 'tax', s: 'Tax-free income', what: 'Income you could earn in a year and pay no income tax', then: 50000, thenL: '2000-01', now: 1200000, nowL: 'Income for 2025-26, new tax regime',
      opts: [250000, 500000, 700000, 1200000], say: 'The tax-free limit rose 24 times. Most people guess far lower.', src: 'Union Budget 2000-01 and Income Tax Department' },
    { k: 'silver', s: 'Silver', what: '1 kg of silver', then: 7868.39, thenL: '2000-01, Mumbai average', now: 162672.25, nowL: '2025-26, Mumbai average',
      opts: [45000, 85000, 162672.25, 310000], say: 'Silver rose about 21 times, a little less than gold.', src: 'RBI Handbook of Statistics' },
    { k: 'post', s: 'Postcard', what: 'An India Post postcard', then: 0.25, thenL: '2000', now: 0.5, nowL: 'Today',
      opts: [0.5, 2, 5, 10], say: 'Only doubled, and it hasn\'t changed since 2001. The rare price that stood still.', src: 'Union Budget 2001-02 and India Post' },
    { k: 'data', s: 'Mobile data', what: '1 GB of mobile data', then: 268.97, thenL: '2014, what users paid', now: 7.13, nowL: 'Apr-Jun 2026, what operators earned per GB',
      opts: [7.13, 45, 120, 400], say: 'The one that fell: about 97% cheaper. Competition can push prices down too.', src: 'TRAI' }
  ];
  var i = 0, right = 0, picks = [];
  var q = box.querySelector('.tn-q'), thenEl = box.querySelector('.tn-then'), opts = box.querySelector('.tn-opts'), out = box.querySelector('.tn-out'),
    num = box.querySelector('.tn-n'), dots = box.querySelector('.tn-dots'), end = document.getElementById('tnEnd');
  var beat = (function () { var m = /[?&]beat=(\d)\b/.exec(location.search); return m && +m[1] <= C.length ? +m[1] : null; })();
  if (beat !== null) { var bn = box.querySelector('.tn-chal'); bn.hidden = false; bn.innerHTML = 'A friend got <b>' + beat + ' of ' + C.length + '</b>. Can you beat it?'; }
  dots.innerHTML = C.map(function () { return '<i></i>'; }).join('');
  function show() {
    var c = C[i]; num.textContent = (i + 1) + ' of ' + C.length;
    [].forEach.call(dots.children, function (d, k) { d.className = k < i ? (picks[k] ? 'ok' : 'no') : k === i ? 'now' : ''; });
    q.textContent = c.what;
    thenEl.innerHTML = '<span>' + c.thenL + '</span><b>' + rs(c.then) + '</b>';
    box.querySelector('.tn-ask').textContent = c.k === 'data' ? 'What does it cost now?' : 'What is it now?';
    opts.innerHTML = c.opts.map(function (v) { return '<button type="button" data-v="' + v + '">' + rs(v) + '</button>'; }).join('');
    opts.hidden = false; out.innerHTML = ''; out.hidden = true;
    [].forEach.call(opts.children, function (b) { b.addEventListener('click', function () { pick(+b.dataset.v, b); }); });
  }
  function pick(v, b) {
    var c = C[i], ok = v === c.now; picks[i] = ok; if (ok) right++;
    [].forEach.call(opts.children, function (x) { x.disabled = true; if (+x.dataset.v === c.now) x.className = 'is'; else if (x === b) x.className = 'no'; });
    T('then_pick', { k: c.k, right: ok ? 1 : 0 });
    var times = c.now / c.then, up = times >= 1, hi = Math.max(c.then, c.now);
    out.hidden = false;
    out.innerHTML = '<p class="tn-verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Right' : 'It\'s ' + rs(c.now)) + '</p>' +
      '<div class="tn-bars"><div class="tn-bar t"><i style="--h:' + Math.max(2, c.then / hi * 100) + '%"></i><span>' + rs(c.then) + '</span><em>' + c.thenL + '</em></div>' +
      '<div class="tn-bar n"><i style="--h:' + Math.max(2, c.now / hi * 100) + '%"></i><span class="tn-now">' + rs(c.now) + '</span><em>' + c.nowL + '</em></div>' +
      '<div class="tn-x"><b class="tn-xn">' + (up ? '0' : '') + '</b><span>' + (up ? 'times' : '') + '</span></div></div>' +
      '<p class="tn-say">' + c.say + '</p><p class="tn-src">Source: ' + c.src + '</p>' +
      '<button type="button" class="btn tn-next">' + (i < C.length - 1 ? 'Next' : 'See how you did') + '</button>';
    var xn = out.querySelector('.tn-xn');
    if (up) F.count(xn, times, function (t) { return t < 10 ? t.toFixed(1).replace(/\.0$/, '') : Math.round(t); }, 1200);
    else xn.textContent = Math.round((1 - times) * 100) + '% cheaper';
    setTimeout(function () { out.querySelector('.tn-bars').classList.add('go'); }, 40);
    if (ok) setTimeout(function () { F.burst(out.querySelector('.tn-verdict')); }, 300);
    var nx = out.querySelector('.tn-next'); nx.focus({ preventScroll: true });
    nx.addEventListener('click', function () { i++; if (i < C.length) { show(); box.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); } else finish(); });
  }
  function finish() {
    box.hidden = true; end.hidden = false;
    var title = right >= 6 ? 'Price expert' : right >= 4 ? 'Sharp memory' : right >= 2 ? 'Good start' : 'Most people are surprised too';
    end.querySelector('.tn-ftitle').textContent = title;
    F.count(end.querySelector('.tn-score'), right, function (v) { return Math.round(v); }, 900);
    var bt = end.querySelector('.tn-beat');
    if (beat !== null) { bt.hidden = false; bt.textContent = right > beat ? 'You beat your friend\'s ' + beat + '.' : right === beat ? 'A tie with your friend.' : 'Your friend wins this time.'; }
    var sorted = C.slice().sort(function (a, b) { return b.now / b.then - a.now / a.then; }), mx = sorted[0].now / sorted[0].then;
    end.querySelector('.tn-rank').innerHTML = sorted.map(function (c) {
      var t = c.now / c.then;
      return '<li><span>' + c.s + '</span><i style="--w:' + Math.max(1.5, t / mx * 100) + '%"></i><b>' + (t >= 1 ? (t < 10 ? t.toFixed(1).replace(/\.0$/, '') : Math.round(t)) + '\u00d7' : '\u2193' + Math.round((1 - t) * 100) + '%') + '</b></li>';
    }).join('');
    setTimeout(function () { end.querySelector('.tn-rank').classList.add('go'); }, 60);
    setTimeout(function () { if (right >= 4 || (beat !== null && right > beat)) F.burst(end.querySelector('h2'), right >= 6); F.badge('then'); }, 900);
    T('then_done', { right: right });
    if (window.yoyShare) yoyShare.mount(document.getElementById('tnShare'), {
      from: 'then', path: '/then-now/?beat=' + right, title: 'Challenge someone to beat ' + right + ' of ' + C.length,
      why: 'Parents and grandparents are usually great at this one.', result: 'Include my score',
      text: function (w) { return (w ? 'I got ' + right + ' of ' + C.length + '. Can you beat me? ' : '') + 'Then vs now: guess what gold, petrol, a postcard and more cost today compared with 2000. One minute.'; }
    });
    end.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }
  end.querySelector('.tn-again').addEventListener('click', function () { end.hidden = true; box.hidden = false; i = 0; right = 0; picks = []; show(); });
  show();
})();

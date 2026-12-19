/* Year on Year: goal picker, goal projections, debt planner and money time machine.
   Projections replay India's real years (js/data.js) in blocks of five, a thousand times, so a result
   shows a range of outcomes rather than one hopeful number. Everything is in today's rupees, before tax. */
(function () {
  var D = window.YOY_DATA; if (!D) return;
  var d = document, NY = D.eq.length;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = new Intl.NumberFormat('en-IN'), R = '₹';
  function $(id) { return d.getElementById(id); }
  function T(n, p) { try { if (window.yoyTrack) window.yoyTrack(n, p || {}); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(el) { return parseInt((el.value || '').replace(/[^0-9]/g, ''), 10) || 0; }
  function dec(el) { var v = parseFloat((el.value || '').replace(/[^0-9.]/g, '')); return isFinite(v) ? v : 0; }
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
    return s + R + fmt.format(Math.round(a / 100) * 100);
  }
  /* numbers glide to their new value instead of jumping */
  function glide(el, to, show, ms) {
    if (!el) return; var from = el._v == null ? to : el._v; el._v = to;
    if (reduce || from === to || !isFinite(from)) { el.textContent = show(to); return; }
    var t0 = null; ms = ms || 700; cancelAnimationFrame(el._raf);
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = show(from + (to - from) * e); if (p < 1) el._raf = requestAnimationFrame(step); }
    el._raf = requestAnimationFrame(step);
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pct(arr, q) { var s = arr.slice().sort(function (a, b) { return a - b; }); var i = Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1)))); return s[i]; }
  function annuity(r, n) { return r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r; }

  /* ---------- goals ---------- */
  var GOALS = {
    safety: { t: 'A cushion for bad months', kind: 'save', reply: 'A cushion for bad months. It turns a bad month into just a bad month, and it makes every other goal calmer.',
      what: 'Six months of essentials', cost: 210000, years: 2, saved: 50000, monthly: 8000, way: 'fd' },
    home: { t: 'A home of your own', kind: 'save', reply: 'A home of your own. Banks usually lend up to about 80% of the price, so the part you save is the down payment.',
      what: 'Down payment (20% of a ₹60 lakh home)', cost: 1200000, years: 6, saved: 100000, monthly: 12000, way: 'mix' },
    edu: { t: "Your child's education", kind: 'save', reply: "Your child's education. Time is on your side here, and that matters more than the amount.",
      what: 'College fees, in today\'s rupees', cost: 1500000, years: 14, saved: 0, monthly: 5000, way: 'eq' },
    debt: { t: 'Clearing a loan', kind: 'debt', reply: 'Clearing a loan. Every rupee of interest you stop paying is a rupee that starts working for you.' },
    retire: { t: 'A calm retirement', kind: 'retire', reply: 'A calm retirement. The earlier you look at this number, the smaller it feels.',
      spend: 40000, years: 25, saved: 300000, monthly: 10000, way: 'mix' },
    learn: { t: 'Something you want, in ten years', kind: 'save', reply: 'Just curious is a good way to start. Pick something you want, and see what time does to it.',
      what: 'Something you want', cost: 1000000, years: 10, saved: 0, monthly: 6000, way: 'mix' }
  };
  var ORDER = ['safety', 'home', 'edu', 'debt', 'retire', 'learn'];
  var SRC0 = '';
  var state = { goal: null, plan: null, debt: null, pz: null, sim: null, tm: null };
  window.YOY = window.YOY || {}; window.YOY.state = state;

  function pickGoal(g, from) {
    if (!GOALS[g]) return; state.goal = g; window.YOY.goal = g; d.documentElement.setAttribute('data-goal', GOALS[g].kind || g);
    d.querySelectorAll('[data-goal]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.goal === g ? 'true' : 'false'); });
    var rep = $('goalReply');
    if (rep) { rep.hidden = false; rep.classList.remove('show'); void rep.offsetWidth; $('goalReplyT').textContent = GOALS[g].reply; rep.classList.add('show'); }
    loadPlan(g);
    try { d.dispatchEvent(new CustomEvent('yoy:goal', { detail: g })); } catch (e) {}
    T('goal_pick', { goal: g, from: from || 'hero' });
    picture();
  }
  d.querySelectorAll('[data-goal]').forEach(function (b) {
    b.addEventListener('click', function () { pickGoal(b.dataset.goal, 'plan'); });
  });

  /* ---------- replays of India's past ---------- */
  var WAYS = [
    { k: 'fd', t: 'Bank deposits', s: '1 to 3 year FDs at big banks', w: 0 },
    { k: 'mix', t: 'Half and half', s: 'Half FDs, half shares, evened out once a year', w: 0.5 },
    { k: 'eq', t: 'Shares', s: "India's 50 biggest companies (Nifty 50 index)", w: 1 }
  ];
  var PATHS = 1000, BLOCK = 5, cache = {};
  function paths(n) {
    if (cache[n]) return cache[n];
    var r = mulberry(20261214 + n), out = [];
    for (var p = 0; p < PATHS; p++) {
      var idx = [];
      while (idx.length < n) { var s = Math.floor(r() * NY); for (var j = 0; j < BLOCK && idx.length < n; j++) idx.push((s + j) % NY); }
      out.push(idx);
    }
    return (cache[n] = out);
  }
  /* For each replay: what today's savings grow to (A) and what saving one rupee a month, kept in step
     with prices, grows to (B), both in today's rupees. The final amount is saved*A + monthly*B. */
  function replay(n, w, track) {
    var P = paths(n), A = [], B = [], yrs = track ? [] : null;
    for (var p = 0; p < P.length; p++) {
      var a = 1, b = 0, price = 1, row = track ? [] : null;
      for (var k = 0; k < n; k++) {
        var i = P[p][k], r = w * D.eq[i] + (1 - w) * D.fd[i];
        a *= 1 + r; b = b * (1 + r) + 12 * price * Math.sqrt(1 + r);
        price *= 1 + D.cpi[i];
        if (row) row.push([a / price, b / price]);
      }
      A.push(a / price); B.push(b / price); if (yrs) yrs.push(row);
    }
    return { A: A, B: B, yrs: yrs };
  }
  function project(cost, n, saved, monthly) {
    return WAYS.map(function (wy) {
      var rp = replay(n, wy.w, false), V = [], need = [], hit = 0;
      for (var p = 0; p < rp.A.length; p++) {
        var v = saved * rp.A[p] + monthly * rp.B[p]; V.push(v); if (v >= cost) hit++;
        need.push(Math.max(0, (cost - saved * rp.A[p]) / rp.B[p]));
      }
      return { k: wy.k, chance: Math.round(hit / rp.A.length * 100), mid: pct(V, 0.5), bad: pct(V, 0.1), good: pct(V, 0.9), need90: pct(need, 0.9) };
    });
  }
  window.YOY.project = project; window.YOY.replay = replay;

  /* ---------- money time machine ---------- */
  var tm = $('tm');
  if (tm) {
    var yr = $('tmYear'), yv = $('tmYearV'), guessBox = $('tmGuess'), bars = $('tmBars'), tmSay = $('tmSay'), guessed = null;
    var ITEMS = [{ k: 'cash', t: 'Cash in a locker' }, { k: 'fd', t: 'Bank FD, interest left in' }, { k: 'gold', t: 'Gold' }, { k: 'eq', t: 'Nifty 50 shares, dividends left in' }];
    function grow(y) {
      var s = y - D.y0, o = { cash: 1, fd: 1, gold: 1, eq: 1, cpi: 1 };
      for (var i = s; i < NY; i++) { o.fd *= 1 + D.fd[i]; o.gold *= 1 + D.gold[i]; o.eq *= 1 + D.eq[i]; o.cpi *= 1 + D.cpi[i]; }
      return o;
    }
    window.YOY.grow = grow;
    function paintTm(animate) {
      var y = +yr.value; yv.textContent = y;
      $('tmQ').textContent = 'You put away ' + R + '1 lakh at the start of ' + y + '. By the end of ' + (D.y0 + D.eq.length - 1) + ', which grew the most?';
      if (guessed === null) return;
      var g = grow(y), max = Math.max(g.fd, g.gold, g.eq, 1), win = ['fd', 'gold', 'eq'].sort(function (a, b) { return g[b] - g[a]; })[0];
      bars.hidden = false;
      if ($('tmRead')) $('tmRead').hidden = false;
      bars.innerHTML = ITEMS.map(function (it) {
        return '<div class="tb' + (it.k === win ? ' win' : '') + (it.k === guessed ? ' you' : '') + '"><span class="tl">' + esc(it.t) + (it.k === guessed ? ' <em>your guess</em>' : '') + '</span><div class="tt"><i data-w="' + (g[it.k] / max * 100).toFixed(1) + '"></i></div><b data-v="' + (g[it.k] * 100000) + '"></b></div>';
      }).join('');
      bars.querySelectorAll('i').forEach(function (i, n) { if (reduce || !animate) i.style.width = i.dataset.w + '%'; else { i.style.transitionDelay = (n * 140) + 'ms'; setTimeout(function () { i.style.width = i.dataset.w + '%'; }, 40); } });
      bars.querySelectorAll('b[data-v]').forEach(function (b) { b._v = 100000; glide(b, +b.dataset.v, rs, animate ? 1400 : 500); });
      var right = guessed === win, keep = 100000 / g.cpi;
      var worst = null; for (var i = y - D.y0; i < NY; i++) if (worst === null || D.eq[i] < D.eq[worst]) worst = i;
      var back = null, lv = 1 + D.eq[worst];
      for (var k = worst + 1; k < NY && back === null; k++) { lv *= 1 + D.eq[k]; if (lv >= 1) back = k; }
      var lastY = D.y0 + NY - 1, gap = back === null ? 0 : back - worst;
      var shareNote = D.eq[worst] < 0 ? 'The worst year for shares in this stretch was ' + (D.y0 + worst) + ', when they fell ' + Math.round(-D.eq[worst] * 100) + '%. ' +
        (worst === NY - 1 ? '' : back === null ? 'By the end of ' + lastY + ' they had not yet climbed back to where they started that year.' :
          'By the end of ' + (D.y0 + back) + (gap === 1 ? ', a year later,' : ', ' + (['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][gap] || gap) + ' years later,') + ' they were back above where they started ' + (D.y0 + worst) + '.') : 'Shares rose every single year in this stretch, which is unusual.';
      var fdReal = g.fd / g.cpi, fdNote = fdReal >= 1.005 ? ' After rising prices, the FD\'s money buys about <b>' + Math.round((fdReal - 1) * 100) + '% more</b> than ' + R + '1 lakh did in ' + y + ', with no big falls along the way.' :
        fdReal <= 0.995 ? ' After rising prices, the FD\'s money buys about <b>' + Math.round((1 - fdReal) * 100) + '% less</b> than ' + R + '1 lakh did in ' + y + '.' : ' After rising prices, the FD\'s money buys about what ' + R + '1 lakh did in ' + y + '.';
      tmSay.innerHTML = (animate ? (right ? '<b>You called it.</b> ' : '<b>Not quite.</b> ') : '') +
        'Prices rose ' + (g.cpi < 1.5 ? 'about <b>' + Math.round((g.cpi - 1) * 100) + '%</b>' : 'about <b>' + g.cpi.toFixed(1) + ' times</b>') + ' over these years, so the ' + R + '1 lakh in the locker now buys what about <b>' + rs(keep) + '</b> bought in ' + y + '. ' +
        (win === 'gold' ? 'Gold grew the most from this year. It can also go nowhere for years: it was lower at the end of 2017 than at the start of 2013. ' : win === 'eq' ? 'Shares grew the most from this year. ' : 'Deposits grew the most from this year. ') + shareNote + fdNote;
      state.tm = { y: y, win: win, right: right }; picture();
      if (animate && window.yoyFun) setTimeout(function () { if (right) yoyFun.burst(tmSay.querySelector('b') || tmSay); yoyFun.badge('tm'); }, 400);
      if (animate && window.yoyShare && $('tmShare') && !$('tmShare').dataset.on) { $('tmShare').dataset.on = 1;
        tmShareApi = yoyShare.mount($('tmShare'), { from: 'tm', path: '/time-machine/', title: 'Ask someone else to guess',
          why: 'Pick a year that means something to both of you, like a wedding or a first job, and see who guesses right.',
          result: 'Include the year I picked', text: function (r) { var y2 = +yr.value; return r ? '\u20b91 lakh put away at the start of ' + y2 + '. By 2025, did a bank FD, gold or Nifty 50 shares grow the most? Guess before you look.' : 'Pick a year you remember. \u20b91 lakh put away then: did a bank FD, gold or Nifty 50 shares grow the most? Guess before you look.'; } }); }
    }
    var tmShareApi = null;
    yr.addEventListener('input', function () { paintTm(false); if (tmShareApi) tmShareApi.refresh(); });
    yr.addEventListener('change', function () { if (guessed !== null) T('tm_year', { year: +yr.value }); });
    guessBox.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        guessBox.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var first = guessed === null; guessed = b.dataset.k; paintTm(true);
        T('tm_guess', { year: +yr.value, guess: guessed, right: state.tm && state.tm.right ? 1 : 0, first: first ? 1 : 0 });
      });
    });
    paintTm(false);
  }

  /* ---------- the planner ---------- */
  var plan = $('plan'); if (!plan) return;
  var form = $('planForm'), outW = $('planWays'), say = $('planSay'), chartBox = $('planChart'), way = 'mix', cur = null, tmr = null, sends = 0;

  function field(id, label, val, kind, hint) {
    var inp = kind === 'm' ? '<div class="money"><span>' + R + '</span><input class="nb" id="' + id + '" inputmode="numeric" value="' + fmt.format(val) + '" autocomplete="off"></div>'
      : '<input class="nb" id="' + id + '" inputmode="' + (kind === 'p' ? 'decimal' : 'numeric') + '" value="' + val + '" autocomplete="off">';
    return '<div class="pf"><label for="' + id + '">' + esc(label) + '</label>' + inp + (hint ? '<span class="hint" id="' + id + 'H">' + esc(hint) + '</span>' : '') + '</div>';
  }
  function slider(id, min, max, step, val) { return '<input type="range" class="pr" id="' + id + 'R" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" aria-label="Adjust">'; }
  function link(id, kind, fn) {
    var el = $(id), rg = $(id + 'R');
    if (kind === 'm') money(el, function () { if (rg) rg.value = num(el); fn(); }); else el.addEventListener('input', function () { el.value = el.value.replace(kind === 'p' ? /[^0-9.]/g : /[^0-9]/g, '').slice(0, 5); if (rg && +el.value > +rg.max) el.value = rg.max; if (rg) rg.value = kind === 'p' ? dec(el) : num(el); fn(); });
    if (rg) rg.addEventListener('input', function () { el.value = kind === 'm' ? fmt.format(+rg.value) : rg.value; fn(); });
    if (kind === 'y' && rg) el.addEventListener('change', function () { if (+el.value < +rg.min) { el.value = rg.min; rg.value = rg.min; fn(); } });
  }

  function loadPlan(g) {
    var G = GOALS[g]; plan.dataset.kind = G.kind;
    $('planGoal').textContent = G.t;
    if (G.kind === 'debt') return loadDebt();
    way = G.way || 'mix';
    var h = '';
    if (G.kind === 'retire') {
      h += field('pSpend', 'Monthly spending you want, in today\'s rupees', G.spend, 'm') + slider('pSpend', 10000, 300000, 5000, G.spend);
      h += field('pYears', 'Years until you stop working', G.years, 'y') + slider('pYears', 1, 40, 1, G.years);
    } else {
      h += field('pCost', G.what, G.cost, 'm') + slider('pCost', 50000, 10000000, 50000, G.cost);
      h += field('pYears', 'Years until you need it', G.years, 'y') + slider('pYears', 1, 30, 1, G.years);
    }
    h += field('pSaved', 'Already saved for it', G.saved, 'm');
    h += field('pMonthly', 'You can put aside each month', G.monthly, 'm') + slider('pMonthly', 0, 200000, 500, G.monthly);
    form.innerHTML = h;
    ['pSpend', 'pCost', 'pSaved', 'pMonthly'].forEach(function (id) { if ($(id)) link(id, 'm', run); });
    link('pYears', 'y', run);
    $('planWaysWrap').hidden = false; $('debtWrap').hidden = true;
    if (SRC0 && $('planSrc')) $('planSrc').textContent = SRC0;
    run(true);
  }
  function inputs() {
    var G = GOALS[state.goal || 'learn'], n = Math.max(1, Math.min(40, num($('pYears')) || 1)), cost;
    if (G.kind === 'retire') { var sp = num($('pSpend')); cost = sp * 12 * annuity(0.01, 25); }
    else cost = num($('pCost'));
    return { goal: state.goal || 'learn', kind: G.kind, cost: cost, n: n, saved: num($('pSaved')), monthly: num($('pMonthly')), spend: G.kind === 'retire' ? num($('pSpend')) : 0 };
  }
  function run(first) {
    var x = inputs();
    if (x.kind === 'retire' && x.spend > 0) { var hh = $('pSpendH') || null; $('planNeed').hidden = false;
      $('planNeed').innerHTML = 'To pay yourself <b>' + rs(x.spend) + '</b> a month for 25 years after you stop, you\'d need about <b>' + rs(x.cost) + '</b> in today\'s rupees, if that money then earns a little more than prices rise, as bank deposits did from 2000 to 2025.'; }
    else $('planNeed').hidden = true;
    if (!x.cost) { outW.innerHTML = ''; cur = null; chartBox.innerHTML = ''; say.textContent = x.kind === 'retire' ? 'Type the monthly spending you want.' : 'Type what it costs today.'; return; }
    var res = project(x.cost, x.n, x.saved, x.monthly); cur = { x: x, res: res };
    paintWays(res, first);
    clearTimeout(tmr); tmr = setTimeout(function () { drawChart(); if (!first && sends < 3) { sends++; T('plan_calc', { goal: x.goal, cost: x.cost, years: x.n, saved: x.saved, monthly: x.monthly }); } }, first ? 0 : 320);
    state.plan = { goal: x.goal, cost: x.cost, n: x.n, res: res }; picture(); if (x.monthly > 0) step(x.goal, x.monthly);
  }
  function paintWays(res, first) {
    if (!outW.children.length || first) {
      outW.innerHTML = WAYS.map(function (wy) {
        return '<button type="button" class="way" data-way="' + wy.k + '" aria-pressed="false"><span class="wt">' + esc(wy.t) + '</span><span class="ws">' + esc(wy.s) + '</span>' +
          '<span class="wc"><b class="wn" id="wc_' + wy.k + '">0</b><small> in 100</small></span><span class="wl">past replays reach your goal</span><span class="wbar" aria-hidden="true"><i id="wbar_' + wy.k + '"></i></span>' +
          '<span class="wm">Middle result <b id="wm_' + wy.k + '"></b></span><span class="wm">A bad stretch <b id="wb_' + wy.k + '"></b></span></button>';
      }).join('');
      outW.querySelectorAll('.way').forEach(function (b) { b.addEventListener('click', function () { way = b.dataset.way; markWay(); drawChart(); T('plan_way', { way: way, goal: state.goal || 'learn' }); }); });
    }
    res.forEach(function (r) {
      glide($('wc_' + r.k), r.chance, function (v) { return String(Math.round(v)); }, 900);
      var bar = $('wbar_' + r.k); if (bar) bar.style.width = Math.max(0, Math.min(100, r.chance)) + '%';
      $('wm_' + r.k).textContent = rs(r.mid); $('wb_' + r.k).textContent = rs(r.bad);
    });
    markWay(); say.innerHTML = insight(cur.x, res);
  }
  function markWay() { outW.querySelectorAll('.way').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.way === way ? 'true' : 'false'); }); }
  function insight(x, res) {
    var f = res[0], m = res[1], e = res[2], yrs = x.n + (x.n === 1 ? ' year' : ' years');
    if (x.n <= 3) return f.chance >= 90 ? 'For money you need within ' + yrs + ', bank deposits are the calm route, and here they got there in <b>' + f.chance + ' of 100</b> replays. Shares can fall hard in a single year: the Nifty 50 lost 51% in 2008.' :
      'For money you need within ' + yrs + ', bank deposits are the calm route, because shares can fall hard in a single year (51% in 2008). To get there with deposits in 9 of 10 replays, you\'d put aside about <b>' + rs(f.need90) + '</b> a month.';
    if (f.chance >= 90) return 'Even plain bank deposits got there in <b>' + f.chance + ' of 100</b> replays. When the steady route is enough, there\'s no need to take more risk.';
    if (m.need90 > x.monthly * 3 && e.chance < 25) return 'At this pace the goal is out of reach in most replays. Saving about <b>' + rs(Math.min(m.need90, e.need90)) + '</b> a month, giving it more years, or a smaller target would change that.';
    return 'With half and half, putting aside about <b>' + rs(m.need90) + '</b> a month got you there in 9 of 10 replays. Shares alone did it in ' + e.chance + ' of 100, but in a bad stretch they left you with ' + rs(e.bad) + ', and nobody gets to choose their years.';
  }
  /* fan chart: the middle 80% of replays, a few single replays, the middle path and your goal */
  var NS = 'http://www.w3.org/2000/svg';
  function mk(tag, at, parent) { var n = d.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); if (parent) parent.appendChild(n); return n; }
  function drawChart() {
    if (!cur) return; var x = cur.x, wy = WAYS.filter(function (w) { return w.k === way; })[0];
    var F = window.yoyFit ? yoyFit(chartBox, 560, 250) : [560, 250], rp = replay(x.n, wy.w, true), n = x.n, W = F[0], H = F[1], L = 64, Rm = 14, Tp = 16, Bm = 30;
    var ser = [], lo = [], mid = [], hi = [];
    for (var k = 0; k <= n; k++) {
      var vals = [];
      for (var p = 0; p < rp.yrs.length; p++) vals.push(k === 0 ? x.saved : x.saved * rp.yrs[p][k - 1][0] + x.monthly * rp.yrs[p][k - 1][1]);
      ser.push(vals); lo.push(pct(vals, 0.1)); mid.push(pct(vals, 0.5)); hi.push(pct(vals, 0.9));
    }
    var top = Math.max(x.cost * 1.15, hi[n] * 1.05, 1), X = function (k) { return L + k / n * (W - L - Rm); }, Y = function (v) { return Tp + (1 - Math.min(v, top) / top) * (H - Tp - Bm); };
    var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Range of outcomes for ' + wy.t + ' over ' + n + ' years. Middle result ' + rs(mid[n]) + ', goal ' + rs(x.cost) + '.' });
    [0, 0.5, 1].forEach(function (f) { var v = top * f; mk('line', { x1: L, x2: W - Rm, y1: Y(v), y2: Y(v), stroke: '#ece6d4' }, svg); var t = mk('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#56645d' }, svg); t.textContent = rs(v).replace(R, R); });
    var t0 = mk('text', { x: L, y: H - 8, 'font-size': 11, fill: '#56645d' }, svg); t0.textContent = 'Today';
    var t1 = mk('text', { x: W - Rm, y: H - 8, 'font-size': 11, fill: '#56645d', 'text-anchor': 'end' }, svg); t1.textContent = 'In ' + n + (n === 1 ? ' year' : ' years');
    var band = 'M' + hi.map(function (v, k) { return X(k) + ',' + Y(v); }).join('L') + 'L' + lo.map(function (v, k) { return X(k) + ',' + Y(v); }).reverse().join('L') + 'Z';
    mk('path', { d: band, fill: '#2e7d52', 'fill-opacity': 0.12, class: 'fanb' }, svg);
    var g = mk('g', { class: 'fans' }, svg);
    for (var s = 0; s < 14; s++) {
      var pi = Math.floor(s * rp.yrs.length / 14);
      mk('path', { d: 'M' + ser.map(function (v, k) { return X(k) + ',' + Y(v[pi]); }).join('L'), fill: 'none', stroke: '#2e7d52', 'stroke-opacity': 0.18, 'stroke-width': 1.2 }, g);
    }
    mk('line', { x1: L, x2: W - Rm, y1: Y(x.cost), y2: Y(x.cost), stroke: '#b8892b', 'stroke-width': 2, 'stroke-dasharray': '6 5' }, svg);
    var gl = mk('text', { x: W - Rm, y: Y(x.cost) - 7, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: '#8f6f22' }, svg); gl.textContent = 'Your goal ' + rs(x.cost);
    var mp = mk('path', { d: 'M' + mid.map(function (v, k) { return X(k) + ',' + Y(v); }).join('L'), fill: 'none', stroke: '#144c30', 'stroke-width': 3, 'stroke-linecap': 'round', class: 'fanm' }, svg);
    var old = chartBox.querySelector('svg');
    chartBox.appendChild(svg);
    if (old) { old.classList.add('gone'); setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, reduce ? 0 : 600); }
    if (!reduce) {
      var len = mp.getTotalLength ? mp.getTotalLength() : 600; mp.style.strokeDasharray = len; mp.style.strokeDashoffset = len;
      svg.classList.add('enter'); requestAnimationFrame(function () { requestAnimationFrame(function () { svg.classList.add('on'); mp.style.strokeDashoffset = 0; }); });
    }
    $('planLegend').textContent = 'The chart shows ' + wy.t.toLowerCase() + '. Tap another card to change it.';
  }

  /* ---------- debt planner ---------- */
  function loadDebt() {
    $('planWaysWrap').hidden = true; $('debtWrap').hidden = false; $('planNeed').hidden = true;
    if ($('planSrc')) { if (!SRC0) SRC0 = $('planSrc').textContent; $('planSrc').textContent = 'Interest is worked out month by month on what you still owe. Your card or loan may charge differently, so check your statement for the exact rate and any fees.'; }
    form.innerHTML = field('dOwe', 'You owe', 300000, 'm') +
      '<div class="pf"><label for="dRate">Interest a year (%)</label><input class="nb" id="dRate" inputmode="decimal" value="53.1" autocomplete="off"><span class="chips"><button type="button" data-r="53.1">Credit card</button><button type="button" data-r="14">Personal loan</button><button type="button" data-r="9">Home loan</button></span><span class="hint">A card charges about 3.75% a month, plus 18% GST on the interest. That is 53% a year as a simple rate, and about 68% once it builds up month on month.</span></div>' +
      field('dPay', 'You pay each month', 15000, 'm') + slider('dPay', 1000, 200000, 500, 15000) +
      field('dExtra', 'Extra you could add each month', 3000, 'm') + slider('dExtra', 0, 50000, 500, 3000);
    ['dOwe', 'dPay', 'dExtra'].forEach(function (id) { link(id, 'm', runDebt); });
    $('dRate').addEventListener('input', function () { var dv = $('dRate').value.replace(/[^0-9.]/g, '').slice(0, 5); if (parseFloat(dv) > 100) dv = '100'; $('dRate').value = dv; runDebt(); });
    form.querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', function () { $('dRate').value = b.dataset.r; runDebt(); }); });
    runDebt(true);
  }
  function months(B, r, M) { if (B <= 0) return 0; if (M <= 0) return Infinity; if (r <= 0) return Math.ceil(B / M); if (M <= B * r) return Infinity; return Math.ceil(-Math.log(1 - r * B / M) / Math.log(1 + r)); }
  function interest(B, r, M) { var n = months(B, r, M); if (!isFinite(n)) return Infinity; var b = B, paid = 0; for (var i = 0; i < n; i++) { var pay = Math.min(M, b * (1 + r)); paid += pay; b = b * (1 + r) - pay; } return paid - B; }
  var dt = null, dsends = 0, dGrow = true;
  function runDebt(first) {
    var B = num($('dOwe')), r = Math.min(100, dec($('dRate')) || 0) / 1200, M = num($('dPay')), E = num($('dExtra'));
    var mo = function (n) { n = Math.round(n); return n === 1 ? '1 month' : n + ' months'; }, ex = function (n) { return R + fmt.format(n); };
    var n1 = months(B, r, M), n2 = months(B, r, M + E), i1 = interest(B, r, M), i2 = interest(B, r, M + E), out = $('debtOut');
    var when = function (n) { var t = new Date(); t.setMonth(t.getMonth() + n); return t.toLocaleString('en-IN', { month: 'long', year: 'numeric' }); };
    if (!B) { out.innerHTML = '<p>Type what you owe.</p>'; return; }
    if (!M) { out.innerHTML = '<p>Type what you pay each month.</p>'; return; }
    if (!isFinite(n1)) {
      out.innerHTML = '<div class="dbig bad">Never, at this payment</div><p>The interest each month is about <b>' + rs(B * r) + '</b>, more than you pay, so the balance keeps growing. Paying <b>' + rs(Math.ceil(B * r * 1.3 / 500) * 500) + '</b> a month would start bringing it down.</p>';
    } else {
      out.innerHTML = '<div class="dgrid"><div><span>Paying ' + ex(M) + ' a month</span><b class="dbig" id="dN1"></b><small>debt-free by ' + esc(when(n1)) + '</small><small>Interest paid: ' + rs(i1) + '</small></div>' +
        (E > 0 && isFinite(n2) ? '<div class="better"><span>Adding ' + ex(E) + ' a month</span><b class="dbig" id="dN2"></b><small>debt-free by ' + esc(when(n2)) + '</small><small>Interest paid: ' + rs(i2) + '</small></div>' : '') + '</div>' +
        (E > 0 && isFinite(n2) && n1 - n2 > 0 ? '<div class="dtl' + (dGrow ? ' grow' : '') + '" aria-hidden="true"><div class="r"><span>Paying ' + ex(M) + '</span><div class="tk"><i style="--w:100%"></i></div><b>' + mo(n1) + '</b></div><div class="r ok"><span>With the extra</span><div class="tk"><i style="--w:' + Math.max(3, n2 / n1 * 100).toFixed(1) + '%"></i></div><b>' + mo(n2) + '</b></div></div>' : '') +
        (E > 0 && isFinite(n2) && n1 - n2 > 0 ? '<p class="dsave">The extra ' + ex(E) + ' a month (about ' + ex(E / 30 < 100 ? Math.max(5, Math.round(E / 30 / 5) * 5) : Math.round(E / 30 / 10) * 10) + ' a day) makes you debt-free <b>' + mo(n1 - n2) + ' sooner</b> and keeps <b>' + rs(i1 - i2) + '</b> of interest in your pocket.</p>' : '');
      if (out.querySelector('.dtl')) dGrow = false;
      glide($('dN1'), n1, mo, 800);
      if ($('dN2')) glide($('dN2'), n2, mo, 800);
    }
    state.debt = { B: B, n1: n1, n2: n2, saved: isFinite(i1) && isFinite(i2) ? i1 - i2 : 0, E: E }; picture(); step('debt', E > 0 ? E : Math.max(500, Math.round(M * 0.1 / 500) * 500));
    var rate = dec($('dRate')); clearTimeout(dt); dt = setTimeout(function () { if (!first && dsends < 3) { dsends++; T('debt_calc', { owe: B, rate: rate, pay: M, extra: E }); } }, 2500);
  }

  function picture() {}
  var LBL = { home: 'a home of my own', edu: "my child's education", retire: 'my retirement', learn: 'something I want' };
  var stp = window.yoyStep && $('planStep') ? yoyStep.mount($('planStep'), { from: 'goals', kind: 'goal', label: LBL.learn, amt: 5000, g: 'learn' }) : null;
  function step(g, amt) { if (!stp) return; yoyStep.set('goals', g === 'safety' ? { kind: 'cushion', amt: amt, g: g } : g === 'debt' ? { kind: 'loan', amt: amt, g: g } : { kind: 'goal', label: LBL[g] || LBL.learn, amt: amt, g: g }); }
  var q = ''; try { q = new URLSearchParams(location.search).get('g') || ''; } catch (e) {}
  if (GOALS[q]) pickGoal(q, 'link'); else { loadPlan('learn'); $('planGoal').textContent = 'Pick a goal, or try this one'; }
})();

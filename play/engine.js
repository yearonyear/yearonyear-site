/* Life in Rupees: a quick money game played with your own numbers. Year on Year LLP.
   Pure and deterministic: run(input, seed, decisions) always gives the same life.
   Every amount is in today's rupees. Investment returns replay India's full real years, 2000 to 2025, for learning only.
   2026 is not over, so it is not replayed: each step of the game is one whole year. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LifeGame = factory();
})(this, function () {
  'use strict';

  var INFL = 0.05;     // turns fixed rupee amounts (EMIs, loans, repayments, level premiums) into today's rupees
  var BANK = -0.02;    // a savings account earns a little less than prices rise
  var SAFE = 0.005;    // safe deposits after stopping work, if chosen
  var HOUSE = 0.01;    // homes: a little ahead of prices
  var CARD_M = 0.0375 * 1.18; // card interest 3.75% a month plus 18% tax on it, added to the balance each month
  var CARD = Math.pow(1 + CARD_M, 12) - 1; // about 68% a year in practice
  /* Real yearly returns after rising prices, 2000 to 2025: half in 1-3 year bank deposits, half in the
     Nifty 50 Total Return Index, rebalanced each year, measured against CPI-IW. Before tax and fees.
     Sources: NSE Nifty 50 TRI (calendar years); RBI Handbook of Statistics: term deposit rates, CPI-IW
     (financial years). Average about 5.6% a year, swinging about 13%. */
  var RET_YEAR0 = 2000;
  var RETS = [-0.0573, -0.0698, 0.0245, 0.358, 0.0463, 0.1715, 0.1619, 0.2426, -0.2796, 0.272, 0.0219, -0.1469, 0.0816, -0.0117, 0.1372, -0.0262, 0.0167, 0.1525, -0.0002, 0.0227, 0.0538, 0.0977, -0.0024, 0.0763, 0.0469, 0.0645];
  /* The same years, one place at a time, after rising prices (CPI-IW), before tax and fees.
     Savings account: about 3.5% interest, the RBI's rate for most of these years. Fixed deposits: 1-3 year rate at five major banks.
     Gold: change in the yearly average price in Mumbai. Nifty 50: Total Return Index, so dividends are counted.
     Source: js/data.js (NSE; RBI Handbook of Statistics). Mixed is RETS above. */
  var SERIES = {
    sav: [-0.0023, -0.0075, -0.0058, -0.0022, -0.0048, -0.0065, -0.0313, -0.0273, -0.0506, -0.0793, -0.0628, -0.0446, -0.0613, -0.0571, -0.0269, -0.0197, -0.0062, 0.0058, -0.0202, -0.0387, -0.0163, -0.0150, -0.0204, -0.0175, -0.0012, 0.0068],
    fd: [0.0507, 0.0453, 0.0375, 0.0134, 0.0060, 0.0127, -0.0044, 0.0115, -0.0059, -0.0359, -0.0356, 0.0027, -0.0103, -0.0082, 0.0248, 0.0288, 0.0310, 0.0386, 0.0089, -0.0085, 0.0037, 0.0002, -0.0052, 0.0010, 0.0314, 0.0406],
    gold: [-0.0185, -0.0184, 0.1186, 0.0339, 0.0333, 0.0778, 0.2534, 0.0166, 0.1828, 0.0874, 0.1050, 0.2349, 0.0636, -0.1184, -0.1170, -0.0833, 0.0735, -0.0401, 0.0079, 0.1022, 0.2510, -0.0625, 0.0398, 0.0914, 0.2073, 0.5189],
    nifty: [-0.1652, -0.1849, 0.0115, 0.7025, 0.0865, 0.3304, 0.3282, 0.4737, -0.5533, 0.5799, 0.0794, -0.2966, 0.1736, -0.0152, 0.2495, -0.0813, 0.0024, 0.2663, -0.0094, 0.0540, 0.1039, 0.1952, 0.0004, 0.1515, 0.0624, 0.0883],
    mix: RETS };
  /* the share of each place that is in shares, for the crash card */
  var ASSETS = ['sav', 'fd', 'gold', 'nifty'];
  var ASSET_NAME = { sav: 'savings account', fd: 'fixed deposits', gold: 'gold', nifty: 'Nifty 50 index fund' };
  var ASSET_SHORT = { sav: 'Savings', fd: 'FD', gold: 'Gold', nifty: 'Nifty 50' };
  var PLANS = ['sav', 'fd', 'gold', 'nifty', 'mix'];
  var PLAN_NAME = { sav: 'a savings account', fd: 'fixed deposits', gold: 'gold', nifty: 'a Nifty 50 index fund', mix: 'half fixed deposits, half a Nifty 50 index fund' };
  var PLAN_SHORT = { sav: 'Savings account', fd: 'Fixed deposits', gold: 'Gold', nifty: 'Nifty 50 index fund', mix: 'Half FD, half Nifty 50' };
  /* a plan is where the monthly saving goes: one place, or a split in tenths.
     A split is written s2f3g1n4 (savings 20%, FD 30%, gold 10%, Nifty 50 40%).
     Each year the split is set back to these shares (yearly rebalancing). */
  function split(p) {
    var w = { sav: 0, fd: 0, gold: 0, nifty: 0 };
    if (ASSETS.indexOf(p) >= 0) { w[p] = 10; return w; }
    if (p === 'mix') { w.fd = 5; w.nifty = 5; return w; }
    var m = /^s(\d+)f(\d+)g(\d+)n(\d+)$/.exec(p || ''); if (!m) return null;
    w.sav = +m[1]; w.fd = +m[2]; w.gold = +m[3]; w.nifty = +m[4];
    return w.sav + w.fd + w.gold + w.nifty === 10 ? w : null;
  }
  function codeOf(w) {
    for (var i = 0; i < ASSETS.length; i++) if (w[ASSETS[i]] === 10) return ASSETS[i];
    if (w.fd === 5 && w.nifty === 5) return 'mix';
    return 's' + w.sav + 'f' + w.fd + 'g' + w.gold + 'n' + w.nifty;
  }
  function planOf(p) { var w = split(p); return w ? codeOf(w) : 'mix'; }
  var SER = {};
  function seriesOf(p) { p = planOf(p); if (SERIES[p]) return SERIES[p]; if (SER[p]) return SER[p];
    var w = split(p); SER[p] = RETS.map(function (_, j) { var r = 0; ASSETS.forEach(function (k) { r += w[k] / 10 * SERIES[k][j]; }); return r; }); return SER[p]; }
  function sharesOf(p) { return split(planOf(p)).nifty / 10; }
  function partsOf(p) { var w = split(planOf(p)); return ASSETS.filter(function (k) { return w[k] > 0; }).map(function (k) { return { k: k, pct: w[k] * 10 }; }); }
  function andList(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function nameOf(p) { p = planOf(p); return PLAN_NAME[p] || 'a mix of ' + andList(partsOf(p).map(function (q) { return q.pct + '% ' + ASSET_NAME[q.k]; })); }
  function shortOf(p) { p = planOf(p); return PLAN_SHORT[p] || partsOf(p).map(function (q) { return ASSET_SHORT[q.k] + ' ' + q.pct + '%'; }).join(', '); }
  /* what a plan did over 2000 to 2025, after rising prices: yearly average, worst and best year */
  function pastOf(p) { var sr = seriesOf(p), g = 1, lo = 0, hi = 0; sr.forEach(function (r, j) { g *= 1 + r; if (r < sr[lo]) lo = j; if (r > sr[hi]) hi = j; });
    return { avg: Math.pow(g, 1 / sr.length) - 1, lo: sr[lo], loY: RET_YEAR0 + lo, hi: sr[hi], hiY: RET_YEAR0 + hi, neg: sr.filter(function (r) { return r < 0; }).length, n: sr.length }; }
  var END = 100, DECISIONS = 6;

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function roll(seed, key) { return mulberry(hash(seed + ':' + key))(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(x, to) { to = to || 1000; return Math.round(x / to) * to; }

  /* ---------- money formatting ---------- */
  function commas(n) { n = Math.round(Math.abs(n)); var s = String(n), last = s.slice(-3), rest = s.slice(0, -3); if (rest) last = ',' + last; return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + last; }
  function inr(n) { return (n < -0.5 ? '−' : '') + '₹' + commas(n); }
  function short(n) {
    var neg = n < -0.5, a = Math.abs(n), s;
    /* round first, so ₹99.7 lakh reads as ₹1 crore, not ₹100 lakh */
    if (a >= 1e5 && a < 1e7 && Math.round(a / 1e5) >= 100) a = 1e7;
    if (a >= 99500 && a < 1e5) a = 1e5;
    if (a >= 1e7) s = (a / 1e7).toFixed(a >= 1e8 ? 0 : 1).replace(/\.0$/, '') + ' crore';
    else if (a >= 1e5) s = (a / 1e5).toFixed(a >= 1e6 ? 0 : 1).replace(/\.0$/, '') + ' lakh';
    else return inr(rnd(n, a >= 10000 ? 1000 : 100));
    return (neg ? '−' : '') + '₹' + s;
  }

  /* ---------- inputs ---------- */
  var EXAMPLE = { age: 29, pay: 60000, save: 6000, savings: 150000, loan: 200000, emi: 7000, health: 500000, life: 0, stop: 60 };
  function num(v) { if (v == null || v === '') return null; v = +v; return isFinite(v) ? v : null; }
  function defaults(inp) {
    var p = Math.max(0, num(inp.pay) || 0), sv = Math.max(0, num(inp.save) || 0), emi = Math.max(0, num(inp.emi) || 0);
    var o = { age: clamp(Math.round(num(inp.age) || 28), 18, 60), pay: p, save: sv, emi: emi };
    o.loan = Math.max(0, num(inp.loan) || 0);
    if (o.loan > 0 && !emi) o.emi = emi = rnd(o.loan / 36, 100);
    o.savings = num(inp.savings) == null ? rnd(p * 2) : Math.max(0, num(inp.savings));
    o.health = num(inp.health) == null ? (p >= 25000 ? 500000 : 0) : Math.max(0, num(inp.health));
    o.life = num(inp.life) == null ? 0 : Math.max(0, num(inp.life));
    o.raise = num(inp.raise) == null ? 2 : clamp(num(inp.raise), 0, 10);
    o.spend = num(inp.spend) == null ? Math.max(0, p - sv - emi) : Math.max(0, num(inp.spend));
    o.stop = clamp(num(inp.stop) == null ? 60 : Math.round(num(inp.stop)), o.age + 3, 75);
    o.plan = planOf(inp.plan);
    o.plans = (inp.plans || []).filter(function (x) { return x && split(x.plan) && x.age > o.age; }).map(function (x) { return { age: Math.round(x.age), plan: planOf(x.plan) }; });
    return o;
  }
  function validate(inp) {
    var a = num(inp.age), p = num(inp.pay), s = num(inp.save);
    if (a == null || a < 18 || a > 60) return 'Please enter an age between 18 and 60.';
    if (p == null || p < 5000) return 'Please enter your monthly take-home pay (at least ₹5,000).';
    if (p > 5000000) return 'This game handles pay up to ₹50 lakh a month.';
    if (s == null || s < 0) return 'Please enter how much you save or invest a month. 0 is fine.';
    var st = num(inp.stop); if (st != null && (st < a + 3 || st > 75)) return 'Please pick a stop-work age at least 3 years away, and 75 at most.';
    var d = defaults(inp);
    if (d.save + d.emi > d.pay) return 'Your saving and EMIs add up to more than your pay. Please lower one of them.';
    if (d.pay - d.save - d.emi < Math.min(5000, d.pay * 0.2)) return 'That leaves almost nothing to live on. Please lower your saving a little.';
    return '';
  }

  /* ---------- state ---------- */
  function marketStart(seed) { return Math.floor(mulberry(hash('mkt' + seed))() * RETS.length); }
  // replays real years in order from a lucky or unlucky starting year, wrapping round after 2025
  function market(seed, plan) { var st = marketStart(seed), sr = seriesOf(plan), out = []; for (var i = 0; i <= END; i++) out.push(sr[(st + i) % sr.length]); return out; }
  /* the real year behind each game year, and what it gave in each place */
  function yearAt(seed, t) { return RET_YEAR0 + (marketStart(seed) + t) % RETS.length; }
  function retOf(plan, yr) { return seriesOf(plan)[yr - RET_YEAR0]; }
  /* one year's return for a place; in a crash year, the share part follows the crash instead of the real year */
  function retAt(plan, seed, i, ov) { var j = (marketStart(seed) + i) % RETS.length, w = split(plan);
    if (ov == null || !w.nifty) return seriesOf(plan)[j];
    var r = 0; ASSETS.forEach(function (k) { r += w[k] / 10 * (k === 'nifty' ? ov : SERIES[k][j]); }); return r; }
  function setPlan(s, plan) { var t = s.age - s.inp.age; plan = planOf(plan); s.plan = plan; for (var i = t; i <= END; i++) s.mkt[i] = retAt(plan, s.seed, i, s.shareOv[i]); }
  function marketYear(seed) { return RET_YEAR0 + marketStart(seed); }
  function init(inp, seed) {
    var s = { inp: inp, seed: seed, age: inp.age, pay: inp.pay, lastPay: inp.pay, spend: inp.spend, save: inp.save,
      bank: inp.savings, pot: 0, safe: false, plan: planOf(inp.plan), shareOv: {}, tot: { pin: 0, pout: 0, mkt: 0, bankAdd: 0, bankInt: 0 }, house: 0, rent: 0, card: 0, short: 0,
      loans: [], extras: [], income: [], premium: 0, health: inp.health, officeOnly: false,
      gap: {}, cut: {}, pause: 0, peace: 60, mkt: market(seed, inp.plan), lumps: [],
      log: [], hist: [], outcomes: {}, lost: 0, defaulted: false, runOut: null };
    if (inp.loan > 0 && inp.emi > 0) {
      var rate = Math.min(0.11, inp.emi * 12 / inp.loan * 0.7); // keep it a loan that ends
      s.loans.push({ name: 'Your loans today', bal: inp.loan, rate: rate, emi: inp.emi, k: 0 });
    }
    return s;
  }
  function working(s, age) { return (age == null ? s.age : age) < s.inp.stop; }
  function liquid(s) { return s.bank + s.pot - owed(s) - s.short; }
  function owed(s) { var d = s.card; s.loans.forEach(function (l) { d += l.bal / Math.pow(1 + INFL, l.k); }); return d; }
  function emiNow(s) { var t = 0; s.loans.forEach(function (l) { t += l.emi / Math.pow(1 + INFL, l.k); }); return t; }
  function net(s) { return s.bank + s.pot + s.house - owed(s) - s.short; }
  function calm(s, d) { s.peace = clamp(s.peace + d, 0, 100); }
  function note(s, age, text, c) { s.log.push({ age: age, text: text, c: c }); }
  function emiFor(p, rate, yrs) { var r = rate / 12, n = yrs * 12; return r < 1e-6 ? p / n : p * r / (1 - Math.pow(1 + r, -n)); }
  function addLoan(s, name, amt, rate, yrs) { if (amt <= 0) return 0; var e = emiFor(amt, rate, yrs); s.loans.push({ name: name, bal: amt, rate: rate, emi: e, k: 0 }); return e; }

  /* pay from savings, then investments, then the credit card */
  /* past the card limit (about three months of pay) the rest is a personal loan at 14% */
  function planCash(s, amt) { var b = Math.max(0, Math.min(amt, s.bank)), r = amt - b, p = Math.max(0, Math.min(r, s.pot)); r = Math.max(0, r - p);
    var lim = Math.max(0, s.lastPay * 3 - s.card), c = Math.min(r, lim); return { bank: b, pot: p, card: c, loan: r - c }; }
  function payCash(s, amt) { if (!(amt > 0)) return; var pl = planCash(s, amt); s.bank -= pl.bank; s.pot -= pl.pot; s.card += pl.card; addLoan(s, 'Personal loan', pl.loan, 0.14, 5); }
  /* "on a loan" means the whole amount is borrowed and savings stay put, like the education loan */
  function planLoan(s, amt) { return { bank: 0, loan: Math.max(0, amt) }; }
  function payLoan(s, amt, name, rate, yrs) { var pl = planLoan(s, amt); s.bank -= pl.bank; addLoan(s, name, pl.loan, rate, yrs); }

  function bad(t) { return { t: t, bad: true }; }
  function chipCash(s, amt) { var p = planCash(s, amt);
    if (p.loan > 0 && p.card > 0) return [bad('Savings fall short: ' + short(p.card) + ' on the card at 45% plus tax'), bad(short(p.loan) + ' more on a personal loan at 14%')];
    if (p.loan > 0) return [bad('Savings fall short: ' + short(p.loan) + ' on a personal loan at 14%')];
    if (p.card > 0) return [bad('Savings fall short: ' + short(p.card) + ' on the card at 45% plus tax')];
    if (p.pot > 0) return [short(amt) + (p.bank > 0 ? ', partly from investments' : ' from investments')];
    return [amt > 0 ? short(amt) + ' from savings' : 'Nothing to pay']; }
  function chipLoan(s, amt, rate, yrs) { var p = planLoan(s, amt); if (p.loan > 0) return [bad('EMI ' + inr(rnd(emiFor(p.loan, rate, yrs), 100)) + ' for ' + yrs + ' years')]; return [short(amt) + ' from savings']; }
  function pot(s) { return Math.max(0, s.bank + s.pot); }

  /* ---------- the cards ---------- */
  var CARDS = {}, ORDER = [];
  function card(c) { CARDS[c.id] = c; ORDER.push(c.id); }
  var GONE = 'You had already stopped working.';

  card({ id: 'layoff', cat: 'crisis', kick: 'Work', win: [18, 62], need: function (inp, a) { return a < inp.stop - 1; },
    text: function () { return 'Your company cuts jobs, and yours goes. The next job usually takes six months, with no pay until then.'; },
    opts: [
      { lb: 'Cut spending to the bone', chip: function () { return ['Spend half for 6 months']; },
        apply: function (s) { if (!working(s)) return GONE; s.gap[s.age] = 6; s.cut[s.age] = 0.5; calm(s, -12); return 'Six lean months. No eating out.'; } },
      { lb: 'Live normally on savings', chip: function (s) { return chipCash(s, s.spend * 6); },
        apply: function (s) { if (!working(s)) return GONE; s.gap[s.age] = 6; calm(s, -5); return 'Life carries on. Savings take the strain.'; } },
      { lb: 'Take a job at 20% less', chip: function (s) { return ['Pay ' + inr(rnd(s.pay * 0.8, 500)) + ' from now']; },
        apply: function (s) { if (!working(s)) return GONE; s.gap[s.age] = 1; s.pay *= 0.8; calm(s, -3); return 'Back at work fast, on smaller pay.'; } }
    ] });

  function surgery(s) { return clamp(rnd(s.lastPay * 5, 10000), 250000, 1500000); }
  card({ id: 'parent', cat: 'crisis', kick: 'Family', win: [20, 62],
    text: function (s) { return 'Your father needs heart surgery: ' + short(surgery(s)) + ' at a private hospital. Your health cover does not include parents.'; },
    opts: [
      { lb: 'Private, we pay', chip: function (s) { return chipCash(s, surgery(s)); },
        apply: function (s) { payCash(s, surgery(s)); calm(s, 4); return 'It goes well. He is home in a week.'; } },
      { lb: 'Private, on a loan', chip: function (s) { return chipLoan(s, surgery(s), 0.14, 3); },
        apply: function (s) { payLoan(s, surgery(s), 'Loan for the surgery', 0.14, 3); calm(s, 2); return 'It goes well. Three years of EMIs.'; } },
      { lb: 'Government hospital', chip: function (s) { return [short(surgery(s) * 0.25) + ', long waits']; },
        apply: function (s) { var c = surgery(s); payCash(s, c * 0.25); calm(s, -10);
          if (roll(s.seed, 'parentGov') < 0.3) s.lumps.push({ age: s.age + 1, amt: c * 0.6, text: 'Complications: a second operation, privately, ' + short(c * 0.6) + '.' });
          else note(s, s.age + 1, 'Your father recovered well.');
          return 'Long waits, good doctors, a quarter of the price.'; } }
    ] });

  function bill(s) { return clamp(rnd(s.lastPay * 4, 10000), 200000, 1200000); }
  function oop(s, b, share) { var c = s.health; return Math.max(0, b - c) + Math.min(b, c) * share; }
  card({ id: 'hospital', cat: 'crisis', kick: 'Health', win: [25, 80],
    text: function (s) { return 'You need an operation, about ' + short(bill(s)) + '. ' + (s.health > 0 ? 'Your health cover is ' + short(s.health) + '.' : 'You have no health cover.'); },
    opts: [
      { lb: 'The best hospital in town', chip: function (s) { return ['You pay about ' + short(oop(s, bill(s) * 1.3, 0.12))]; },
        apply: function (s) { payCash(s, oop(s, bill(s) * 1.3, 0.12)); calm(s, 3); return 'Excellent care. Cover paid only part.'; } },
      { lb: 'One that takes your cover', chip: function (s) { return ['You pay about ' + short(oop(s, bill(s), 0.05))]; },
        apply: function (s) { payCash(s, oop(s, bill(s), 0.05)); return 'A few forms, five days, home again.'; } },
      { lb: 'Wait and see', chip: function () { return [bad('It could get worse')]; },
        apply: function (s) { var b = bill(s); calm(s, -8);
          if (roll(s.seed, 'hospWait') < 0.5) { s.lumps.push({ age: s.age + 1, amt: oop(s, b * 1.6, 0.05), text: 'Waiting made it worse: a bigger operation, ' + short(oop(s, b * 1.6, 0.05)) + '.' }); if (working(s)) s.gap[s.age + 1] = 2; }
          else s.lumps.push({ age: s.age + 1, amt: oop(s, b, 0.05), text: 'You had the operation a year later. Same bill.' });
          return 'You put it off. It nags at you.'; } }
    ] });

  function tipAmt(s) { return Math.min(pot(s), clamp(rnd(s.lastPay * 2, 5000), 20000, 2000000)); }
  card({ id: 'tip', cat: 'tempt', kick: 'A WhatsApp tip', win: [18, 70],
    text: function () { return 'A trading group promises "5% a month, guaranteed". A colleague says they doubled their money.'; },
    opts: [
      { lb: 'Put in', input: { def: tipAmt, max: pot },
        chip: function (s, v) { return chipCash(s, v).concat(['5% a month is 80% a year']); },
        apply: function (s, v) { if (v > 0) { payCash(s, v); s.lost += v; note(s, s.age + 1, 'The trading app vanished. ' + short(v) + ' gone.'); calm(s, -12); } return 'Week one shows a profit. You feel clever.'; } },
      { lb: 'Try a little first', chip: function (s) { return [short(tipAmt(s) * 0.2) + ' at risk']; },
        apply: function (s) { var v = tipAmt(s) * 0.2; payCash(s, v); s.lost += v; note(s, s.age + 1, 'The trading app vanished with ' + short(v) + '.'); calm(s, -3); return 'Small enough not to hurt.'; } },
      { lb: 'Leave the group', chip: function () { return ['Nothing at risk']; },
        apply: function (s) { calm(s, -2); note(s, s.age + 1, 'The tip group vanished with members\' money.'); return 'Your colleague calls you scared.'; } }
    ] });

  function trip(s) { return clamp(rnd(s.lastPay * 2.5, 5000), 60000, 800000); }
  card({ id: 'trip', cat: 'tempt', kick: 'Friends', win: [18, 66],
    text: function (s) { return 'Friends plan a week abroad. Your share is ' + short(trip(s)) + ', or "no cost EMI" over 12 months.'; },
    opts: [
      { lb: 'Go, on the EMIs', chip: function (s) { return [inr(rnd(trip(s) * 1.04 / 12, 100)) + ' a month, fees included']; },
        apply: function (s) { addLoan(s, 'Holiday EMIs', trip(s) * 1.04, 0, 1); calm(s, 8); return 'Beaches and a hundred photos.'; } },
      { lb: 'Go, from savings', chip: function (s) { return chipCash(s, trip(s)); },
        apply: function (s) { payCash(s, trip(s)); calm(s, 8); return 'A great week, paid and done.'; } },
      { lb: 'Skip it', chip: function () { return ['Nothing spent']; },
        apply: function (s) { calm(s, -6); return 'The group chat is all photos.'; } }
    ] });

  function scheme(s) { return rnd(pot(s) * 0.3, 10000); }
  card({ id: 'scheme', cat: 'tempt', kick: 'Family', win: [45, 80],
    text: function () { return 'A cousin\'s finance company pays 2% a month. Relatives say it has paid on time for years.'; },
    opts: [
      { lb: 'Put in', input: { def: scheme, max: pot },
        chip: function (s, v) { return chipCash(s, v).concat(['2% a month is about 27% a year']); },
        apply: function (s, v) { if (!(v > 0)) return 'You put in nothing after all.'; payCash(s, v); var yrs = 2 + Math.floor(roll(s.seed, 'schemeYrs') * 3), back = roll(s.seed, 'schemeBack') < 0.4 ? 0.2 : 0;
          s.income.push({ from: s.age, to: s.age + yrs, amt: v * 0.02, fixed: true }); s.lost += v * (1 - back);
          if (back) s.lumps.push({ age: s.age + yrs, amt: -v * back / Math.pow(1 + INFL, yrs), text: '' });
          note(s, s.age + yrs, 'The cousin\'s company shut. ' + (back ? 'You got back ' + short(v * back) + ' of ' + short(v) + '.' : short(v) + ' gone.'));
          calm(s, 4); return 'The first payment arrives on time.'; } },
      { lb: 'A little, for family peace', chip: function (s) { return [short(scheme(s) * 0.15) + ' at risk']; },
        apply: function (s) { var v = scheme(s) * 0.15; payCash(s, v); s.income.push({ from: s.age, to: s.age + 2, amt: v * 0.02, fixed: true }); s.lost += v; note(s, s.age + 2, 'The cousin\'s company shut. Your small amount is gone.'); return 'Family is happy.'; } },
      { lb: 'Say no, politely', chip: function () { return ['Some relatives take offence']; },
        apply: function (s) { calm(s, -6); note(s, s.age + 3, 'The cousin\'s company shut. Relatives lost money.'); return 'An awkward family dinner.'; } }
    ] });

  function wedding(s) { return clamp(rnd(s.lastPay * 15, 10000), 500000, 8000000); }
  card({ id: 'wedding', cat: 'big', kick: 'Your wedding', win: [21, 35],
    text: function (s) { return 'Both families want a big hall, food for 600, clothes and gold: about ' + short(wedding(s)) + '.'; },
    opts: [
      { lb: 'The full wedding', chip: function (s) { return chipLoan(s, wedding(s), 0.13, 5); },
        apply: function (s) { payLoan(s, wedding(s), 'Wedding loan', 0.13, 5); calm(s, 6); return 'Three days nobody forgets.'; } },
      { lb: 'Smaller, 200 guests', chip: function (s) { return chipLoan(s, wedding(s) * 0.45, 0.13, 5); },
        apply: function (s) { payLoan(s, wedding(s) * 0.45, 'Wedding loan', 0.13, 5); calm(s, 3); return 'Close family, a lovely day.'; } },
      { lb: 'Court marriage and dinner', chip: function (s) { return [short(wedding(s) * 0.08) + ', relatives grumble']; },
        apply: function (s) { payCash(s, wedding(s) * 0.08); calm(s, -6); return 'Quiet and happy. The aunties are not.'; } },
      { lb: 'Our own budget', input: { def: function (s) { return wedding(s) * 0.3; }, max: function (s) { return wedding(s) * 2; } },
        chip: function (s, v) { return chipLoan(s, v, 0.13, 5); },
        apply: function (s, v) { payLoan(s, v, 'Wedding loan', 0.13, 5); calm(s, 2); return 'You set a number and keep to it.'; } }
    ] });

  function suv(s) { return clamp(rnd(s.lastPay * 14, 10000), 1000000, 4000000); }
  function hatch(s) { return clamp(rnd(s.lastPay * 7, 10000), 500000, 1200000); }
  function car(s, price, loan, running) { var down = loan ? price * 0.1 : price; payCash(s, down); if (loan) addLoan(s, 'Car loan', price - down, 0.09, 7); s.extras.push({ from: s.age, to: s.age + 10, amt: running }); }
  card({ id: 'car', cat: 'big', kick: 'A car', win: [18, 78],
    text: function () { return 'Your old ride is finished. The showroom says "just 10% down". Your neighbour has a new SUV.'; },
    opts: [
      { lb: 'A new SUV', chip: function (s) { var p = suv(s); return [bad('EMI ' + inr(rnd(emiFor(p * 0.9, 0.09, 7), 100)) + ' for 7 years'), 'Upkeep ' + inr(rnd(p * 0.08 / 12, 500)) + ' a month']; },
        apply: function (s) { var p = suv(s); car(s, p, true, p * 0.08 / 12); calm(s, 5); return 'A beautiful car, a big monthly bill.'; } },
      { lb: 'A new hatchback', chip: function (s) { var p = hatch(s); return ['EMI ' + inr(rnd(emiFor(p * 0.9, 0.09, 7), 100)) + ' for 7 years']; },
        apply: function (s) { var p = hatch(s); car(s, p, true, p * 0.08 / 12); calm(s, 2); return 'Small, sensible, easy to park.'; } },
      { lb: 'A used car, cash', chip: function (s) { return chipCash(s, hatch(s) * 0.55); },
        apply: function (s) { car(s, hatch(s) * 0.55, false, hatch(s) * 0.09 / 12); return 'A few scratches, no EMI.'; } }
    ] });

  function tenure(s) { return clamp(s.inp.stop - s.age, 5, 20); }
  function ltv(price) { return price * 0.8 > 7500000 ? 0.75 : 0.8; } // RBI: loans above 75 lakh, at most 75% of the price
  function flat(s) { // what a bank would lend on: EMIs up to 40% of pay, until you stop work
    var room = Math.max(0, s.lastPay * 0.4 - emiNow(s)), n = tenure(s) * 12, r = 0.085 / 12, maxLoan = room * (1 - Math.pow(1 + r, -n)) / r;
    return clamp(rnd(Math.min(s.lastPay * 12 * 6, maxLoan / (maxLoan > 7500000 ? 0.75 : 0.8)), 100000), 1500000, 30000000); }
  function rentOf(s) { return flat(s) * 0.025 / 12; }
  function buy(s, price, rent) {
    var lv = ltv(price), down = price * (1.07 - lv), from = Math.min(down, pot(s)); payCash(s, from);
    if (down > from) addLoan(s, 'Family loan for the down payment', down - from, 0, 5);
    addLoan(s, 'Home loan', price * lv, 0.085, tenure(s)); s.house += price; s.rent += rent;
  }
  function homeEmi(s, p) { return 'EMI ' + inr(rnd(emiFor(p * ltv(p), 0.085, tenure(s)), 500)) + ' for ' + tenure(s) + ' years'; }
  card({ id: 'home', cat: 'big', kick: 'A home', win: [26, 55],
    text: function (s) { return 'You love a 2BHK at ' + short(flat(s)) + '. The bank lends ' + Math.round(ltv(flat(s)) * 100) + '%, fees add 7%. Rent now is ' + inr(rnd(rentOf(s), 500)) + ' a month.'; },
    opts: [
      { lb: 'Buy it', chip: function (s) { var p = flat(s), d = p * (1.07 - ltv(p)), f = Math.min(d, pot(s)); return [d > f + 1000 ? bad(short(d - f) + ' of the down payment from family') : short(d) + ' down from savings', bad(homeEmi(s, p))]; },
        apply: function (s) { buy(s, flat(s), rentOf(s)); calm(s, 8); return 'Keys in hand. Your parents are thrilled.'; } },
      { lb: 'A smaller one, further out', chip: function (s) { return [homeEmi(s, flat(s) * 0.65)]; },
        apply: function (s) { buy(s, flat(s) * 0.65, rentOf(s)); calm(s, 3); return 'Smaller, further, yours.'; } },
      { lb: 'Keep renting', chip: function () { return ['No big loan']; },
        apply: function (s) { calm(s, -4); return 'Family keeps asking when you will settle.'; } }
    ] });

  function college(s) { return clamp(rnd(s.lastPay * 25, 10000), 600000, 6000000); }
  card({ id: 'college', cat: 'big', kick: 'Your child', win: [38, 60], need: function (inp, a) { return a < inp.stop; },
    text: function (s) { return 'Your child gets into a private college: ' + short(college(s)) + ' for four years. A good government one costs ' + short(college(s) * 0.15) + '.'; },
    opts: [
      { lb: 'Private, from savings', chip: function (s) { return chipCash(s, college(s)); },
        apply: function (s) { payCash(s, college(s)); calm(s, 6); return 'A proud first day on campus.'; } },
      { lb: 'Private, education loan', chip: function (s) { return [bad('EMI ' + inr(rnd(emiFor(college(s), 0.105, 7), 500)) + ' for 7 years')]; },
        apply: function (s) { addLoan(s, 'Education loan', college(s), 0.105, 7); calm(s, 5); return 'A proud first day, and a new EMI.'; } },
      { lb: 'Government college', chip: function () { return ['Your child is disappointed']; },
        apply: function (s) { payCash(s, college(s) * 0.15); calm(s, -5); return 'A hard talk, then a good college.'; } }
    ] });

  function sis(s) { return clamp(rnd(s.lastPay * 6, 10000), 300000, 2500000); }
  card({ id: 'sister', cat: 'big', kick: 'Family', win: [19, 46],
    text: function (s) { return 'Your sister is getting married. Your parents ask you to cover ' + short(sis(s)) + ', since you earn the most.'; },
    opts: [
      { lb: 'Cover all of it', chip: function (s) { return chipLoan(s, sis(s), 0.13, 4); },
        apply: function (s) { payLoan(s, sis(s), 'Loan for the wedding', 0.13, 4); calm(s, 6); return 'Your parents are deeply grateful.'; } },
      { lb: 'Give half', chip: function () { return ['Your parents are hurt']; },
        apply: function (s) { payCash(s, sis(s) * 0.5); calm(s, -6); return 'A cool few months at home.'; } },
      { lb: 'Give', input: { def: function (s) { return sis(s) * 0.25; }, max: function (s) { return sis(s) * 1.5; } },
        chip: function (s, v) { return chipCash(s, v); },
        apply: function (s, v) { payCash(s, v); calm(s, v >= sis(s) * 0.7 ? 3 : -4); return 'You give what you decided.'; } }
    ] });

  /* how shares came back after the made-up crash: fast, slowly, or weak for years */
  function crashRec(s) { var r = roll(s.seed, 'recover'); return r < 0.45 ? [0.50, 0.20] : r < 0.8 ? [0.30, 0.15] : [0.08, 0.06]; }
  function risky(p) { var w = split(planOf(p)); return w.nifty + w.gold > 0; }
  function exposed(s) { return !s.safe && sharesOf(s.plan) > 0; }
  function dropPct(s) { return Math.round(35 * sharesOf(s.plan)); }
  function crashHit(s) { var t = s.age - s.inp.age, rec = crashRec(s), k = s.safe ? 0 : sharesOf(s.plan), loss = s.pot * 0.35 * k;
    s.pot -= loss; s.tot.mkt -= loss; s.shareOv[t] = rec[0]; s.shareOv[t + 1] = rec[1];
    for (var i = t; i <= t + 1 && i <= END; i++) s.mkt[i] = retAt(s.plan, s.seed, i, s.shareOv[i]);
    note(s, s.age + 2, rec[0] > 0.4 ? 'Shares bounced back fast after the crash.' : rec[0] > 0.2 ? 'Shares recovered slowly after the crash.' : 'Shares stayed weak for years after the crash.'); }
  card({ id: 'crash', cat: 'market', kick: 'Markets', win: [18, 90],
    text: function (s) { var p = dropPct(s);
      if (!exposed(s)) return 'The stock market crashes 35%. Your money is in ' + (s.safe ? 'safe deposits' : nameOf(s.plan)) + ', so it does not fall. A friend says shares are cheap now.';
      return s.pot >= 20000 ? 'The stock market crashes 35%. Your investments drop ' + (p < 35 ? 'about ' : '') + p + '%, from ' + short(s.pot) + ' to ' + short(s.pot * (1 - p / 100)) + '. Friends are selling.' : 'The stock market crashes 35%. You have little invested yet, but friends are selling.'; },
    opts: [
      { lb: function (s) { return exposed(s) ? 'Sell everything' : 'Stay as you are'; },
        chip: function (s) { return exposed(s) ? ['Into savings, no investing for 3 years'] : ['Nothing changes']; },
        apply: function (s) { var ex = exposed(s); crashHit(s); if (!ex) { calm(s, 2); return 'You watch the news, a little relieved.'; } s.bank += s.pot; s.pot = 0; s.pause = 3; calm(s, 6); return 'You sleep better tonight.'; } },
      { lb: function (s) { return !exposed(s) ? (s.safe ? 'Put half back into shares' : 'Switch to half FD, half Nifty 50') : working(s) ? 'Hold, pause investing' : 'Hold, and wait'; },
        chip: function (s) { return !exposed(s) ? [s.safe ? 'Half your money in a Nifty 50 fund' : 'From now on, half your investing buys shares'] : working(s) ? ['Pause for 2 years'] : ['Nothing sold']; },
        apply: function (s) { var ex = exposed(s); crashHit(s);
          if (!ex) { if (s.safe) { s.safe = false; setPlan(s, 'mix'); calm(s, -4); return 'Half your money now rides the market.'; } setPlan(s, 'mix'); calm(s, -4); return 'You buy while others sell. It feels uneasy.'; }
          if (working(s)) { s.pause = 2; calm(s, -3); return 'You stop opening the app.'; } calm(s, -3); return 'You stop opening the app.'; } },
      { lb: function (s) { return exposed(s) ? 'Keep going, and add' : 'Add savings to your investments'; },
        input: { def: function (s) { return rnd(Math.max(0, Math.min(s.bank * 0.5, s.lastPay * 3)), 1000); }, max: function (s) { return Math.max(0, s.bank); }, none: { lb: 'Keep going', chip: 'No spare cash to add' } },
        chip: function (s, v) { return [short(v) + ' from savings']; },
        apply: function (s, v) { var ex = exposed(s); crashHit(s); v = Math.min(v || 0, Math.max(0, s.bank)); if (v < 1000) { calm(s, -4); return 'You hold your nerve and keep investing.'; } s.bank -= v; s.pot += v; calm(s, ex ? -6 : -2); return ex ? 'Everyone thinks you are mad.' : 'A little more put to work.'; } }
    ] });

  card({ id: 'job', cat: 'other', kick: 'Work', win: [21, 55], need: function (inp, a) { return a < inp.stop - 2; },
    text: function () { return 'A young company offers you 40% more pay. Your job now is steady.'; },
    opts: [
      { lb: 'Take it', chip: function (s) { return [bad('Pay ' + inr(rnd(s.pay * 1.4, 500)) + ', but it may fold')]; },
        apply: function (s) { if (!working(s)) return GONE; s.pay *= 1.4; if (roll(s.seed, 'jobFold') < 0.4) s.lumps.push({ age: s.age + 2, amt: 0, fn: 'fold', text: 'The new company shut. Four months unpaid, then a job at a little more than before.' }); else note(s, s.age + 2, 'The new company is thriving.'); calm(s, 2); return 'New office, bigger pay.'; } },
      { lb: 'Ask your boss to match', chip: function () { return ['Maybe 12% more']; },
        apply: function (s) { if (!working(s)) return GONE; if (roll(s.seed, 'jobAsk') < 0.65) { s.pay *= 1.12; return 'Your boss gives you 12% more.'; } calm(s, -4); return 'Your boss says no. Things go frosty.'; } },
      { lb: 'Stay put', chip: function () { return ['Steady and known']; },
        apply: function (s) { calm(s, 2); return 'Familiar work, kind people.'; } }
    ] });

  function course(s) { return clamp(rnd(s.lastPay * 3, 10000), 60000, 1200000); }
  function courseWin(s) { var w = roll(s.seed, 'course') < 0.6; s.lumps.push({ age: s.age + 1, amt: 0, fn: w ? 'up18' : 'up4', text: w ? 'The course paid off: a promotion, 18% more pay.' : 'The course helped a little: 4% more pay.' }); }
  card({ id: 'course', cat: 'other', kick: 'Work', win: [20, 50], need: function (inp, a) { return a < inp.stop - 3; },
    text: function (s) { return 'An evening course could get you promoted. It costs ' + short(course(s)) + ' and a year of tired evenings.'; },
    opts: [
      { lb: 'Do it, from savings', chip: function (s) { return chipCash(s, course(s)); }, apply: function (s) { payCash(s, course(s)); calm(s, -3); courseWin(s); return 'A hard year. You learn a lot.'; } },
      { lb: 'Do it, on a loan', chip: function (s) { return chipLoan(s, course(s), 0.11, 5); }, apply: function (s) { payLoan(s, course(s), 'Course loan', 0.11, 5); calm(s, -3); courseWin(s); return 'A hard year. You learn a lot.'; } },
      { lb: 'Not now', chip: function () { return ['Evenings stay free']; }, apply: function (s) { calm(s, 2); return 'You keep your evenings.'; } }
    ] });

  function prem(age) { return clamp(rnd(18000 + (age - 30) * 1000, 500), 12000, 75000); }
  card({ id: 'cover', cat: 'other', kick: 'Health cover', win: [21, 62], need: function (inp, a) { return a < inp.stop; },
    text: function (s) { return 'Office health cover lasts only while you work there. Your own ₹10 lakh family cover costs ' + inr(prem(s.age)) + ' a year, more as you age.'; },
    opts: [
      { lb: 'Buy ₹10 lakh', chip: function (s) { return [inr(prem(s.age)) + ' a year']; }, apply: function (s) { s.premium = 1; s.health = Math.max(s.health, 1000000); calm(s, 5); return 'One less worry.'; } },
      { lb: 'Buy ₹5 lakh', chip: function (s) { return [inr(rnd(prem(s.age) * 0.6, 100)) + ' a year']; }, apply: function (s) { s.premium = 0.6; s.health = Math.max(s.health, 500000); calm(s, 3); return 'Some cover, a lower price.'; } },
      { lb: 'Office cover is enough', chip: function () { return [bad('Gone when the job goes')]; }, apply: function (s) { if (s.health > 0 && working(s)) s.officeOnly = true; return 'You trust the office policy.'; } }
    ] });

  card({ id: 'bonus', cat: 'other', kick: 'Good news', win: [21, 62], need: function (inp, a) { return a < inp.stop; },
    text: function (s) { return 'A bonus of ' + short(s.pay * 2) + ' lands. Everyone at home has an idea for it.'; },
    opts: [
      { lb: 'Pay down loans', chip: function (s) { return s.loans.length || s.card > 0 ? ['Less interest from now'] : ['No loans, so it goes to your bank']; },
        apply: function (s) { if (!working(s)) return 'No bonus after work stops.'; var had = s.loans.length || s.card > 0; var b = s.pay * 2, c = Math.min(b, s.card); s.card -= c; b -= c;
          s.loans.slice().sort(function (x, y) { return y.rate - x.rate; }).forEach(function (l) { if (b <= 0) return; var f = Math.pow(1 + INFL, l.k), cut = Math.min(b * f, l.bal); l.bal -= cut; b -= cut / f; });
          s.loans = s.loans.filter(function (l) { return l.bal > 1; }); s.bank += b; calm(s, 3); return had ? 'Fewer EMIs to think about.' : 'No loans to clear, so it went to your bank.'; } },
      { lb: 'Invest it all', chip: function (s) { return [short(s.pay * 2) + ' invested']; }, apply: function (s) { if (!working(s)) return 'No bonus after work stops.'; s.pot += s.pay * 2; return 'Straight into investments.'; } },
      { lb: 'Phone and a family trip', chip: function () { return ['All spent']; }, apply: function (s) { calm(s, 7); return 'Everyone loves the trip.'; } }
    ] });

  function side(s) { return clamp(rnd(s.lastPay * 5, 10000), 150000, 2500000); }
  function sideGo(s, f) { var v = side(s) * f; payCash(s, v);
    if (roll(s.seed, 'side') < 0.35) { var m = s.lastPay * 0.15 * f; s.income.push({ from: s.age + 1, to: Math.max(s.inp.stop, s.age + 6), amt: m }); note(s, s.age + 2, 'The cloud kitchen works. It adds ' + inr(rnd(m, 500)) + ' a month.'); }
    else { s.lost += v; note(s, s.age + 2, 'The cloud kitchen closed. ' + short(v) + ' gone.'); } }
  card({ id: 'side', cat: 'other', kick: 'An idea', win: [23, 60],
    text: function (s) { return 'A friend wants to start a cloud kitchen with you. Your share is ' + short(side(s)) + '. Most close within a few years.'; },
    opts: [
      { lb: 'Go in fully', chip: function (s) { return chipCash(s, side(s)); }, apply: function (s) { sideGo(s, 1); calm(s, -4); return 'Weekends in a hot kitchen.'; } },
      { lb: 'Go in with half', chip: function (s) { return chipCash(s, side(s) * 0.5); }, apply: function (s) { sideGo(s, 0.5); calm(s, -2); return 'You are in, carefully.'; } },
      { lb: 'Not now', chip: function () { return ['Nothing at risk']; }, apply: function (s) { calm(s, -2); return 'Your friend is a little hurt.'; } }
    ] });

  function lend(s) { return clamp(rnd(s.lastPay * 3, 5000), 50000, 1500000); }
  function lendOut(s, v) { if (!(v > 0)) return; var r = roll(s.seed, 'friend'), back = r < 0.45 ? 1 : r < 0.75 ? 0.5 : 0; payCash(s, v); s.lost += v * (1 - back);
    if (back > 0) s.lumps.push({ age: s.age + (back === 1 ? 2 : 3), amt: -v * back / Math.pow(1 + INFL, back === 1 ? 2 : 3), text: back === 1 ? 'Your friend paid back all ' + short(v) + '.' : 'Your friend paid back half, ' + short(v * 0.5) + '.' });
    else note(s, s.age + 3, 'Your friend never repaid the ' + short(v) + '.'); }
  card({ id: 'friend', cat: 'other', kick: 'A favour', win: [18, 72],
    text: function (s) { return 'Your closest friend needs ' + short(lend(s)) + ' to save their shop. They promise it back in two years.'; },
    opts: [
      { lb: 'Lend all of it', chip: function (s) { return chipCash(s, lend(s)); }, apply: function (s) { lendOut(s, lend(s)); calm(s, 4); return 'Your friend hugs you at the door.'; } },
      { lb: 'Lend', input: { def: function (s) { return lend(s) * 0.4; }, max: function (s) { return lend(s) * 1.5; } }, chip: function (s, v) { return chipCash(s, v); }, apply: function (s, v) { lendOut(s, v); calm(s, 1); return 'Not all they asked, but it helps.'; } },
      { lb: 'Say no', chip: function () { return ['The friendship may cool']; }, apply: function (s) { calm(s, -10); return 'A quiet "I understand".'; } }
    ] });

  card({ id: 'retire', cat: 'other', kick: 'Life after work', win: [40, 80], need: function (inp, a) { return a >= inp.stop; },
    text: function (s) { return 'No more salary. ' + short(pot(s)) + ' now pays for every month ahead. How do you hold it?'; },
    opts: [
      { lb: function (s) { return risky(s.plan) ? 'Keep it invested' : 'Keep it as it is'; }, chip: function (s) { return risky(s.plan) ? ['Grows more, falls sometimes'] : ['Stays in ' + nameOf(s.plan)]; }, apply: function () { return 'You keep it where it was.'; } },
      { lb: 'All in safe deposits', chip: function () { return ['Steady, grows little']; }, apply: function (s) { s.safe = true; calm(s, 6); return 'Calm, steady, slow.'; } },
      { lb: 'A quarter to our child', chip: function (s) { return [short(pot(s) * 0.25) + ' towards their flat']; }, apply: function (s) { payCash(s, pot(s) * 0.25); calm(s, 9); return 'Your child gets their own front door.'; } }
    ] });

  function kid(s) { return Math.max(100000, rnd(pot(s) * 0.2, 10000)); }
  card({ id: 'kidflat', cat: 'other', kick: 'Your child', win: [48, 72], need: function (inp, a) { return a < inp.stop; },
    text: function (s) { return 'Your grown child asks for ' + short(kid(s)) + ' towards a flat. "I will never ask again."'; },
    opts: [
      { lb: 'Give all of it', chip: function (s) { return chipCash(s, kid(s)); }, apply: function (s) { payCash(s, kid(s)); calm(s, 8); return 'A very happy phone call.'; } },
      { lb: 'Give half', chip: function (s) { return chipCash(s, kid(s) / 2); }, apply: function (s) { payCash(s, kid(s) / 2); calm(s, 3); return 'They find the rest.'; } },
      { lb: 'Not now', chip: function () { return ['A hurt silence']; }, apply: function (s) { calm(s, -8); return 'They understand, mostly.'; } }
    ] });

  /* ---------- the six decisions: which cards, at which ages ---------- */
  function lastAge(inp) { return Math.min(85, Math.max(inp.stop + 4, inp.age + 12)); }
  function schedule(inp, seed) {
    var r = mulberry(hash('plan' + seed)), a0 = inp.age, a1 = lastAge(inp), ages = [];
    for (var k = 0; k < DECISIONS; k++) ages.push(a0 + Math.round(k * (a1 - a0) / (DECISIONS - 1)));
    var cats = ['crisis', 'tempt', 'big', 'market', 'other', 'other'];
    for (var i = cats.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = cats[i]; cats[i] = cats[j]; cats[j] = t; }
    var mi = cats.indexOf('market'); if (mi < 2) { var sw = 2 + Math.floor(r() * 4); cats[mi] = cats[sw]; cats[sw] = 'market'; }
    var used = {}, out = [];
    function ok(id, age, strict) { var c = CARDS[id]; return !used[id] && (!strict || (age >= c.win[0] && age <= c.win[1])) && (!c.need || c.need(inp, age)); }
    ages.forEach(function (age, idx) {
      var cat = cats[idx];
      var pool = ORDER.filter(function (id) { return CARDS[id].cat === cat && ok(id, age, true); });
      if (cat === 'other' && pool.indexOf('retire') >= 0 && r() < 0.6) pool = ['retire'];
      if (!pool.length) pool = ORDER.filter(function (id) { return CARDS[id].cat !== 'market' && ok(id, age, true); });
      if (!pool.length) pool = ORDER.filter(function (id) { return CARDS[id].cat !== 'market' && ok(id, age, false); });
      var id = pool[Math.floor(r() * pool.length)];
      used[id] = 1; out.push({ age: age, id: id, cat: cat });
    });
    return out;
  }

  /* ---------- one year of life ---------- */
  function year(s) {
    var age = s.age, t = age - s.inp.age, w = working(s), potIn = s.pot, bankIn = s.bank;
    s.lumps.forEach(function (L) {
      if (L.age !== age) return;
      if (L.fn === 'fold') { if (w) { s.gap[age] = (s.gap[age] || 0) + 4; s.pay = s.pay / 1.4 * 1.08; } }
      else if (L.fn === 'up18') { if (w) s.pay *= 1.18; }
      else if (L.fn === 'up4') { if (w) s.pay *= 1.04; }
      if (L.amt > 0) payCash(s, L.amt); else if (L.amt < 0) s.bank -= L.amt;
      if (L.text) note(s, age, L.text, L.c);
    });
    if (age === s.inp.stop) note(s, age, 'You stopped working at ' + age + '. From here, savings pay the bills first.');
    if (s.officeOnly && !w) { s.health = 0; s.officeOnly = false; }
    /* loans: pay each month what is due, never more, and count it in today's rupees */
    var emiY = 0;
    s.loans.forEach(function (l) { var f = Math.pow(1 + INFL, l.k);
      for (var m = 0; m < 12 && l.bal > 0; m++) { var due = l.bal * (1 + l.rate / 12), p = Math.min(l.emi, due); l.bal = due - p; emiY += p / f; }
      l.k++; });
    s.loans = s.loans.filter(function (l) { return l.bal > 1; });
    var bank0 = s.bank, pot0 = s.pot, card0 = s.card;
    var gap = w ? Math.min(12, s.gap[age] || 0) : 0, cut = s.cut[age] || 1;
    var income = w ? s.pay * (12 - gap) : 0;
    s.income.forEach(function (x) { if (age >= x.from && age < x.to) income += x.amt * 12 / (x.fixed ? Math.pow(1 + INFL, age - x.from) : 1); });
    var base = w ? s.spend : s.spend * 0.8, spendM = base - s.rent;
    s.extras.forEach(function (x) { if (age >= x.from && age < x.to) spendM += x.amt; });
    spendM = Math.max(base * 0.35, spendM);
    var spendY = spendM * (12 - gap) + spendM * gap * cut;
    /* a term plan's premium stays the same in rupees, so it shrinks in today's rupees */
    var otherY = (s.premium ? prem(age) * s.premium : 0) + (w && s.inp.life > 0 ? s.inp.life * 0.0012 / Math.pow(1 + INFL, t) : 0) + emiY;
    var invY = w && s.pause <= 0 ? s.save * (12 - gap) : 0;
    var flow = income - spendY - otherY;
    if (flow >= invY) { s.pot += invY; s.bank += flow - invY; s.tot.bankAdd += flow - invY; }
    else if (flow >= 0) s.pot += flow;
    else {
      var need = -flow, b = Math.min(need, Math.max(0, s.bank)); s.bank -= b; need -= b;
      var p = Math.min(need, s.pot); s.pot -= p; need -= p;
      if (need > 0) { if (w) { var cc = Math.min(need, Math.max(0, s.lastPay * 3 - s.card)); s.card += cc; addLoan(s, 'Personal loan', need - cc, 0.14, 5); } else { if (s.short <= 0) s.ranOut = age + clamp(1 - need / -flow, 0, 1); s.short += need; } }
    }
    /* card debt costs far more than savings earn, so clear it first: from the bank above a month's spending, then from investments */
    if (s.card > 0) { var c = Math.min(s.card, Math.max(0, s.bank - spendM)); s.card -= c; s.bank -= c; }
    if (s.card > 0) { var c2 = Math.min(s.card, s.pot); s.card -= c2; s.pot -= c2; }
    /* money already there grows all year; money added or taken out during the year, about half a year */
    function grow(now, start, g) { return Math.max(0, start * g + (now - start) * Math.sqrt(g)); }
    var dp = s.pot - potIn; if (dp > 0) s.tot.pin += dp; else s.tot.pout -= dp;
    var bPre = s.bank, pPre = s.pot;
    s.bank = grow(s.bank, bank0, 1 + BANK); s.tot.bankInt += s.bank - bPre;
    s.pot = grow(s.pot, pot0, 1 + (s.safe ? SAFE : s.mkt[t] || 0)); s.tot.mkt += s.pot - pPre; s.house *= 1 + HOUSE;
    s.card = grow(s.card, card0, (1 + CARD) / (1 + INFL));
    var cap = Math.max(s.lastPay, s.spend) * 24;
    var unsec = s.card; s.loans.forEach(function (l) { if (l.name === 'Personal loan') unsec += l.bal / Math.pow(1 + INFL, l.k); });
    if (unsec > cap) { /* lenders settle for about half, paid over 3 years, and the credit record takes the hit */
      s.card = 0; s.loans = s.loans.filter(function (l) { return l.name !== 'Personal loan'; }); addLoan(s, 'Settled debts', unsec * 0.5, 0, 3);
      if (!s.defaulted) note(s, age, 'Debts grew past what you could repay. Lenders settled for about half, and your credit record took a hit.'); s.defaulted = true; calm(s, -15); }
    if (s.card > 0) calm(s, -3);
    if (s.bank >= s.spend * 6) calm(s, 1); else if (s.bank < s.spend) calm(s, -1);
    s.peace += (60 - s.peace) * 0.04;
    if (w) { s.lastPay = s.pay; s.pay *= 1 + s.inp.raise / 100; s.spend *= 1 + s.inp.raise / 200; }
    if (s.pause > 0) s.pause--;
    s.age++;
    if (!working(s) && s.runOut == null && s.short > 0) s.runOut = Math.round(s.ranOut != null ? s.ranOut : s.age);
    s.hist.push({ age: s.age, money: liquid(s), net: net(s) });
  }

  /* ---------- a whole life, or up to an age (decisions at that age applied) ---------- */
  function run(inp, seed, decisions, until) {
    var s = init(inp, seed); decisions = decisions || [];
    s.hist.push({ age: s.age, money: liquid(s), net: net(s) });
    while (true) {
      (inp.plans || []).forEach(function (x) { if (x.age === s.age && planOf(x.plan) !== s.plan && !s.safe) setPlan(s, x.plan); });
      for (var i = 0; i < decisions.length; i++) {
        var d = decisions[i]; if (d.age !== s.age) continue;
        var c = CARDS[d.id], o = c && c.opts[d.opt]; if (!o) continue;
        var v = o.input ? clamp(+d.amt || 0, 0, Math.max(0, o.input.max(s))) : undefined;
        var nl = s.log.length, nm = s.lumps.length, k, p0 = s.pot, m0 = s.tot.mkt;
        s.outcomes[d.age] = o.apply(s, v);
        var moved = (s.pot - p0) - (s.tot.mkt - m0); if (moved > 0) s.tot.pin += moved; else s.tot.pout -= moved;
        /* remember which card each later event came from, so the right person can bring the news */
        for (k = nl; k < s.log.length; k++) s.log[k].c = d.id;
        for (k = nm; k < s.lumps.length; k++) s.lumps[k].c = d.id;
      }
      if ((until != null && s.age >= until) || s.age >= END) return s;
      year(s);
    }
  }
  function at(s, age) { for (var i = 0; i < s.hist.length; i++) if (s.hist[i].age === age) return s.hist[i]; return s.hist[s.hist.length - 1]; }
  function lastsTo(s) { return s.runOut == null ? END : s.runOut; }
  function inputMax(card, i, s) { var o = card.opts[i]; return o.input ? Math.max(0, o.input.max(s)) : 0; }
  function inputDef(card, i, s) { var o = card.opts[i]; if (!o.input) return 0; var m = Math.max(0, o.input.max(s)); return Math.min(m, rnd(clamp(o.input.def(s), 0, m), 1000)); }
  function chips(card, i, s, v) { return card.opts[i].chip(s, v); }

  /* ---------- the ending ---------- */
  function outcome(inp, seed, decisions) {
    var s = run(inp, seed, decisions), st = at(s, inp.stop);
    return { s: s, money: st.money, lastsTo: lastsTo(s), at80: at(s, Math.min(80, END)).net, hist: s.hist };
  }
  /* a typed choice with nothing to type shows its plain name */
  function lbOf(c, i, s) { var l = c.opts[i].lb; return typeof l === 'function' ? l(s) : l; }
  function optLb(c, i, amt, s) { var o = c.opts[i]; return o.input && o.input.none && !(amt >= 1000) ? o.input.none.lb : lbOf(c, i, s); }
  function matters(inp, seed, decisions) {
    var base = outcome(inp, seed, decisions).at80;
    return decisions.map(function (d) {
      var c = CARDS[d.id], best = null;
      var pre = run(inp, seed, decisions.filter(function (x) { return x.age < d.age; }), d.age);
      c.opts.forEach(function (o, i) {
        if (i === d.opt) return;
        var alt = decisions.map(function (x) { return x === d ? { age: x.age, id: x.id, opt: i, amt: o.input ? inputDef(c, i, pre) : undefined } : x; });
        var diff = base - outcome(inp, seed, alt).at80;
        if (!best || Math.abs(diff) > Math.abs(best.diff)) best = { diff: diff, alt: optLb(c, i, alt.filter(function (x) { return x.age === d.age; })[0].amt, pre) };
      });
      return { id: d.id, age: d.age, picked: optLb(c, d.opt, d.amt, pre), alt: best.alt, diff: best.diff };
    }).sort(function (a, b) { return Math.abs(b.diff) - Math.abs(a.diff); }).slice(0, 3);
  }
  function archetype(inp, o) {
    var s = o.s;
    if (s.lost > Math.max(inp.pay * 8, Math.abs(o.money) * 0.15)) return ['Promises cost the most', 'The biggest losses came from schemes and loans to people, not from markets.'];
    if (s.defaulted) return ['Interest did the damage', 'Card and loan interest cost more than any one choice.'];
    if (o.lastsTo < 78) return ['The money runs out early', 'Work goes fine, but on these years the money is gone by about ' + Math.max(inp.stop, o.lastsTo) + '.'];
    if (o.lastsTo >= END) return ['The money lasts', 'On these years, there is still money left at 100.'];
    if (s.house > 0) return ['Settled and steady', 'A home of your own, and money that mostly lasts.'];
    return ['A good life with a thin margin', 'It works, but one more bad year would hurt.'];
  }

  /* ---------- banded values for counting visits ---------- */
  function band(x, edges, labels) { for (var i = 0; i < edges.length; i++) if (x < edges[i]) return labels[i]; return labels[labels.length - 1]; }
  function bands(inp) {
    return {
      age_band: band(inp.age, [25, 35, 45, 55], ['18-24', '25-34', '35-44', '45-54', '55+']),
      pay_band: band(inp.pay, [25000, 50000, 100000, 200000], ['<25k', '25-50k', '50k-1L', '1-2L', '2L+']),
      save_ratio_band: band(inp.pay ? inp.save / inp.pay : 0, [0.05, 0.15, 0.3], ['<5%', '5-15%', '15-30%', '30%+']),
      has_loans: inp.emi > 0, health_cover: inp.health > 0, life_cover: inp.life > 0
    };
  }
  function netBand(x) { return band(x, [0, 1e6, 5e6, 1e7, 5e7], ['negative', '<10L', '10-50L', '50L-1Cr', '1-5Cr', '5Cr+']); }

  return { RETS: RETS, SERIES: SERIES, PLANS: PLANS, PLAN_NAME: PLAN_NAME, PLAN_SHORT: PLAN_SHORT, ASSETS: ASSETS, ASSET_NAME: ASSET_NAME, ASSET_SHORT: ASSET_SHORT, split: split, codeOf: codeOf, planOf: planOf, seriesOf: seriesOf, sharesOf: sharesOf, nameOf: nameOf, shortOf: shortOf, pastOf: pastOf, yearAt: yearAt, retOf: retOf, lbOf: lbOf, RET_YEAR0: RET_YEAR0, marketStart: marketStart, marketYear: marketYear, CARDS: CARDS, ORDER: ORDER, DECISIONS: DECISIONS, END: END, EXAMPLE: EXAMPLE,
    defaults: defaults, validate: validate, schedule: schedule, lastAge: lastAge, run: run, at: at, lastsTo: lastsTo,
    liquid: liquid, owed: owed, net: net, emiNow: emiNow, chips: chips, inputMax: inputMax, inputDef: inputDef,
    outcome: outcome, matters: matters, optLb: optLb, archetype: archetype, bands: bands, netBand: netBand,
    inr: inr, short: short, commas: commas, rnd: rnd, clamp: clamp };
});

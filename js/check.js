/* Year on Year: the money check. Up to 14 questions, one at a time, answered in ranges.
   Six tiles in three words (Strong, Getting there, Needs attention), strengths first, one dated next step,
   a calendar reminder and a one-page print. Answers stay in this browser (localStorage key yoyCheck). */
(function (w) {
  /* ---------- pure logic (also run by node for the arithmetic checks) ---------- */
  var TILES = ['cushion', 'debt', 'health', 'family', 'retire', 'papers'];
  var NAME = { cushion: 'Cushion', debt: 'Debt', health: 'Health cover', family: 'Family protection', retire: 'Retirement', papers: 'Papers' };
  var WORD = ['Needs attention', 'Getting there', 'Strong'];
  var PEOPLE = { self: 'You', spouse: 'Spouse', father: 'Father', mother: 'Mother' };
  var WHO = { self: 'you', spouse: 'your spouse', father: 'your father', mother: 'your mother' };
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  /* months of costs within reach: [low, high]; high null = open */
  var CUSH = { lt1: [0, 1], '1to2': [1, 2], '3to5': [3, 5], '6to11': [6, 11], '12p': [12, null] };
  var EMI = { none: [0, 0], lt20: [0, 20], '20to35': [20, 35], '35to50': [35, 50], gt50: [50, null] };
  var WORK = { stop: [0, 0], lt5: [0, 5], '5to10': [5, 10], '10to20': [10, 20], gt20: [20, null] };
  var WORKI = { stop: 0, lt5: 1, '5to10': 2, '10to20': 3, gt20: 4 };
  var LIFE = { none: [0, 0], lt5: [0, 5], '5to10': [5, 10], gt10: [10, null] };
  var LIFEI = { none: 0, lt5: 1, '5to10': 2, gt10: 3 };
  var SAV = { lt1: [0, 1], '1to5': [1, 5], '5to10': [5, 10], '10to20': [10, 20], '20to30': [20, 30], gt30: [30, null] };
  var NEED = { none: 30, some: 20, ns: 30 };
  /* SRS 2016-20, India, persons: l(x) survivors of 1,00,000 and e(x) years left */
  var SRS = { 40: [92075, 34.8], 45: [90459, 30.3], 50: [88228, 26.0], 55: [84844, 22.0], 60: [79348, 18.3], 65: [72193, 14.9], 70: [62123, 11.9], 85: [20364, 5.3] };
  var AGE = { u40: 40, a40: 45, a50: 55, a60: 65, a70: 70 };
  var AGEW = { u40: 'under 40', a40: '40 to 49', a50: '50 to 59', a60: '60 to 69', a70: '70 or more' };
  /* typical years of work left inside each band, only to place the picture */
  var WORKMID = { stop: 0, lt5: 3, '5to10': 7, '10to20': 15, gt20: 22 };

  function rng(r, unit) {
    if (r[1] === null) return 'more than ' + r[0] + unit;
    if (r[0] === r[1]) return r[0] === 0 ? 'none' : r[0] + unit;
    if (r[0] === 0) return 'under ' + r[1] + unit;
    return r[0] + ' to ' + r[1] + unit;
  }
  function reach85(age) { return Math.round(SRS[85][0] / SRS[age][0] * 100); }
  function lifeAt(age) { return Math.round(age + SRS[age][1]); }
  /* who is in the health picture: you, plus spouse and parents unless "doesn't apply" */
  function people(a) {
    var h = a.health || {}, out = [];
    ['self', 'spouse', 'father', 'mother'].forEach(function (k) { if (h[k] && h[k] !== 'na') out.push({ k: k, v: h[k] }); });
    return out;
  }
  function list(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }

  function score(a) {
    var r = {};
    /* Cushion */
    var c = CUSH[a.cush] || CUSH.lt1, cs = c[0] >= 6 ? 2 : c[0] >= 1 ? 1 : 0;
    r.cushion = { s: cs, why: cs === 2 ? (c[1] === null ? 'A year or more of costs is within reach.' : '6 to 11 months of costs is within reach.')
      : cs === 1 ? 'About ' + rng(c, ' months') + ' of costs is within reach. Our rough line is 6.'
      : 'Less than a month of costs is within reach.' };
    r.cushion.step = cs === 2 ? { t: 'Keep it safe: no bank, police or tax officer asks you to move savings on a call.', href: '/safe/', l: 'Spot a scam' }
      : { t: 'Work out the cushion that would cover a sudden hospital bill.', href: '/ready/', l: 'Surprise check' };
    /* Debt: the weakest of EMIs, card and everyday borrowing */
    var es = a.emi === 'gt50' ? 0 : (a.emi === 'none' || a.emi === 'lt20') ? 2 : 1;
    var ks = a.card === 'usually' ? 0 : a.card === 'some' ? 1 : 2;
    var gs = a.gold === 'more' ? 0 : a.gold === 'once' ? 1 : 2;
    var ds = Math.min(es, ks, gs), dwhy, dstep;
    if (ks === ds && ks < 2) {
      dwhy = (ks === 0 ? 'A card balance is carried most months.' : 'A card balance is carried some months.') + ' Card interest can be about 40% a year.';
      dstep = { t: 'Clear the card balance first, then pay the full amount each month.' };
    } else if (gs === ds && gs < 2) {
      dwhy = 'Gold was pledged or money borrowed for everyday costs ' + (gs === 0 ? 'more than once' : 'once') + ' last year.';
      dstep = { t: 'Build a small cushion, so the next bill doesn\u2019t need a gold loan.', href: '/ready/', l: 'Surprise check' };
    } else if (es === ds && es < 2) {
      dwhy = a.emi === 'ns' ? 'You weren\u2019t sure how much goes to EMIs.' : (a.emi === 'gt50' ? 'More than \u20b950' : '\u20b9' + EMI[a.emi][0] + ' to \u20b9' + EMI[a.emi][1]) + ' of every \u20b9100 you take home goes to EMIs.';
      dstep = a.emi === 'ns' ? { t: 'Add up this month\u2019s EMIs and compare them with what you take home.' }
        : { t: 'If a home loan is the big one, see whether paying it early or investing works out better.', href: '/loan/', l: 'Home loan or invest' };
    } else {
      dwhy = (a.emi === 'none' ? 'No EMIs' : 'EMIs take under \u20b920 of every \u20b9100') + ', and no costly borrowing.';
      dstep = { t: 'Before any new loan, check your EMIs would still stay under \u20b920 of every \u20b9100.', href: '/loan/', l: 'Home loan or invest' };
    }
    r.debt = { s: ds, why: dwhy, step: dstep };
    /* Health cover */
    var ps = people(a), no = [], ns = [];
    ps.forEach(function (p) { if (p.v === 'n') no.push(WHO[p.k]); if (p.v === 'ns') ns.push(WHO[p.k]); });
    var cont = a.health && a.health.self === 'y' ? a.cont : null, hs, hwhy, hstep;
    if (no.length) {
      hs = 0; hwhy = cap(list(no)) + (no.length === 1 && no[0] !== 'you' ? ' has' : ' have') + ' no health cover.';
      hstep = { t: 'Find out what health cover ' + list(no) + ' can get.', href: '/ready/', l: 'See a hospital bill' };
    } else if (ns.length) {
      hs = 1; hwhy = ns.length === 1 && ns[0] === 'you' ? 'Not sure about your own cover.' : 'Not sure about cover for ' + list(ns) + '.';
      hstep = { t: 'Find each policy paper and note who it covers, and until when.', href: '/ready/', l: 'See a hospital bill' };
    } else if (cont === 'job' || cont === 'ns') {
      hs = 1; hwhy = cont === 'job' ? 'Your own cover ends when you leave your job.' : 'Not sure your cover continues after you stop working.';
      hstep = { t: 'Ask whether your cover continues after you leave, and what cover of your own would take.', href: '/ready/', l: 'See a hospital bill' };
    } else {
      hs = 2; hwhy = ps.length > 1 ? 'Everyone you listed is covered, and your own cover continues.' : 'You are covered, and your cover continues.';
      hstep = { t: 'Once a year, check each policy is renewed and still fits one hospital bill.', href: '/ready/', l: 'See a hospital bill' };
    }
    r.health = { s: hs, why: hwhy, step: hstep };
    /* Family protection: life cover in years of income, against years still to earn */
    var fs, fwhy, fstep = { t: 'Find every life policy you hold, add up what each would pay, and put it on your family\u2019s list.', href: '/family/', l: 'Family papers' };
    if (a.dep !== 'yes') { fs = 2; fwhy = 'No one depends on your income, so nothing is needed here.'; fstep = { t: 'If someone comes to depend on your income, look at this again.' }; }
    else if (a.work === 'stop') { fs = 2; fwhy = 'You have stopped earning, so there is no salary to replace.'; fstep = { t: 'Make sure your family knows which savings and policies you hold.', href: '/family/', l: 'Family papers' }; }
    else if (a.life === 'none') { fs = 0; fwhy = 'Your family depends on your income, and there is no life cover.'; }
    else if (a.life === 'ns' || !a.life) { fs = 1; fwhy = 'You weren\u2019t sure how much life cover you have.'; }
    else {
      var gap = WORKI[a.work] - LIFEI[a.life];
      fs = gap <= 0 ? 2 : gap === 1 ? 1 : 0;
      fwhy = 'Cover of ' + rng(LIFE[a.life], ' years') + ' of income, with ' + rng(WORK[a.work], ' years') + ' of work left.';
      if (fs === 2) fstep = { t: 'Make sure your family knows which policies you hold.', href: '/family/', l: 'Family papers' };
    }
    r.family = { s: fs, why: fwhy, step: fstep };
    /* Retirement */
    var sv = SAV[a.sav], wk = WORK[a.work] || WORK.lt5, need = NEED[a.pen] || 30, rs, rwhy;
    if (a.pen === 'most') { rs = 2; rwhy = 'A pension should cover most of your costs.'; }
    else if (a.sav === 'ns' || !sv) { rs = 1; rwhy = 'You weren\u2019t sure how much you have saved for later.'; }
    else if (sv[0] >= need) { rs = 2; rwhy = 'Savings of ' + rng(sv, ' years') + ' of spending. Our rough line ' + (a.pen === 'some' ? 'with some pension' : 'with no pension') + ' is ' + need + '.'; }
    else {
      rs = (sv[1] !== null && sv[1] <= 5 && wk[0] < 10) ? 0 : 1;
      rwhy = 'Savings of ' + rng(sv, ' years') + ' of spending, with ' + (a.work === 'stop' ? 'work already stopped' : rng(wk, ' years') + ' of work left') + '. Our rough line ' + (a.pen === 'some' ? 'with some pension' : 'with no pension') + ' is ' + need + '.';
    }
    r.retire = { s: rs, why: rwhy, step: rs === 2 || wk[0] < 5 ? { t: 'See how much you could take out each year without running short.', href: '/spend/', l: 'Make savings last' }
      : { t: 'Pick a monthly amount and see what it could become by the time you stop.', href: '/goals/', l: 'Plan a goal' } };
    /* Papers */
    var pp = a.papers || {}, pv = { y: 2, p: 1, n: 0 }, tot = (pv[pp.nom] || 0) + (pv[pp.will] || 0) + (pv[pp.know] || 0), miss = [];
    if (pp.nom !== 'y') miss.push('a nominee on every account');
    if (pp.will !== 'y') miss.push('a written will');
    if (pp.know !== 'y') miss.push('family knowing where things are');
    var qs = tot === 6 ? 2 : tot >= 3 ? 1 : 0;
    r.papers = { s: qs, why: qs === 2 ? 'Nominees, a will, and a family that knows where things are.' : 'Not yet: ' + list(miss) + '.',
      step: qs === 2 ? { t: 'Check it again after a new account, a marriage, a birth or a death in the family.', href: '/family/', l: 'Family papers' }
        : { t: 'Do the five-minute papers list with your family, starting with ' + miss[0] + '.', href: '/family/', l: 'Family papers' } };
    r.papers.tot = tot;
    return r;
  }
  function order(r) { return TILES.slice().sort(function (x, y) { return (r[y].s - r[x].s) || (TILES.indexOf(x) - TILES.indexOf(y)); }); }
  function headline(r) {
    var n = [0, 0, 0]; TILES.forEach(function (k) { n[r[k].s]++; });
    if (n[2]) return 'You\u2019re strong on ' + n[2] + ' of 6.';
    if (n[1]) return 'You\u2019re on your way in ' + n[1] + ' of 6.';
    return 'Each area has one clear step. Start with one.';
  }
  function pickDefault(r) {
    for (var s = 0; s < 2; s++) for (var i = 0; i < TILES.length; i++) if (r[TILES[i]].s === s) return TILES[i];
    return 'papers';
  }
  /* dates, all in the phone's own time */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function addMonths(d, n) { var x = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); return x; }
  function nextSunday(d) { return addDays(d, (7 - d.getDay()) % 7 || 7); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function nice(d) { return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function stamp(d, t) { return iso(d).replace(/-/g, '') + (t ? 'T' + t.replace(':', '') + '00' : ''); }
  function plus30(t) { var p = t.split(':'), m = +p[0] * 60 + +p[1] + 30; if (m >= 1440) m = 1439; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  /* a Google Calendar link: a timed event, or an all-day one when t is empty */
  function gcal(title, details, d, t) {
    var dates = t ? stamp(d, t) + '/' + stamp(d, plus30(t)) : stamp(d) + '/' + stamp(addDays(d, 1));
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + dates + '&details=' + encodeURIComponent(details);
  }
  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  /* fold lines at 75 bytes, as calendar files require */
  function fold(line) {
    var out = '', n = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i), c = line.charCodeAt(i), b = c < 0x80 ? 1 : c < 0x800 ? 2 : (c >= 0xd800 && c < 0xdc00) ? 4 : (c >= 0xdc00 && c < 0xe000) ? 0 : 3;
      if (c >= 0xd800 && c < 0xdc00 && i + 1 < line.length) { ch += line.charAt(++i); }
      if (n + b > 75) { out += '\r\n '; n = 1; }
      out += ch; n += b;
    }
    return out;
  }
  function ics(title, details, d, t, now) {
    var z = now || new Date(), utc = z.getUTCFullYear() + pad(z.getUTCMonth() + 1) + pad(z.getUTCDate()) + 'T' + pad(z.getUTCHours()) + pad(z.getUTCMinutes()) + pad(z.getUTCSeconds()) + 'Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Year on Year//Money check//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:check-' + stamp(d, t || '') + '-' + z.getTime() + '@yearonyear.in', 'DTSTAMP:' + utc];
    if (t) { L.push('DTSTART:' + stamp(d, t)); L.push('DTEND:' + stamp(d, plus30(t))); }
    else { L.push('DTSTART;VALUE=DATE:' + stamp(d)); L.push('DTEND;VALUE=DATE:' + stamp(addDays(d, 1))); }
    L.push('SUMMARY:' + icsEsc(title), 'DESCRIPTION:' + icsEsc(details), 'URL:https://yearonyear.in/financial-health/',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(title), 'TRIGGER:' + (t ? '-PT30M' : 'PT9H'), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }
  var L = { TILES: TILES, NAME: NAME, WORD: WORD, CUSH: CUSH, EMI: EMI, WORK: WORK, LIFE: LIFE, SAV: SAV, SRS: SRS, AGE: AGE, WORKMID: WORKMID,
    score: score, order: order, headline: headline, pickDefault: pickDefault, reach85: reach85, lifeAt: lifeAt, rng: rng,
    iso: iso, parse: parse, addDays: addDays, addMonths: addMonths, nextSunday: nextSunday, nice: nice, gcal: gcal, ics: ics, fold: fold, plus30: plus30 };
  w.yoyCheckLogic = L;
  if (!w.document) return;

  /* ---------- page ---------- */
  var d = document, app = d.getElementById('ckApp'); if (!app) return;
  var Y = w.Y || {}, KEY = 'yoyCheck';
  var reduce = Y.reduce || (w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function T(n, p) { try { if (Y.T) Y.T(n, p || {}); else if (w.yoyTrack) w.yoyTrack(n, p || {}); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(id) { return d.getElementById(id); }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.a && s.date ? s : null; } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  var ICO = {
    cushion: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M9 4v4M15 4v4"/>',
    debt: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
    health: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
    family: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20c0-4 2.2-6 5-6s5 2 5 6M11 20c0-4 2.2-6 5-6s5 2 5 6"/>',
    retire: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    papers: '<path d="M7 3h7l4 4v14H7z"/><path d="M10 12h5M10 16h5"/>'
  };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + '</svg>'; }
  /* status shape: full disc, half disc, or an outline with a low fill */
  function shape(s) {
    var o = '<svg class="ck-sh ck-s' + s + '" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11" class="o"/>';
    if (s === 2) o += '<circle cx="14" cy="14" r="11" class="f"/>';
    if (s === 1) o += '<path d="M14 3A11 11 0 0 0 14 25Z" class="f"/>';
    if (s === 0) o += '<path d="M4.78 20A11 11 0 0 0 23.22 20Z" class="f"/>';
    return o + '</svg>';
  }
  [].forEach.call(app.querySelectorAll('[data-ico]'), function (el) { el.innerHTML = ico(el.getAttribute('data-ico')); });

  /* ---------- the questions ---------- */
  var Q = [
    { id: 'age', area: 'About you', q: 'How old are you?', o: [['u40', 'Under 40'], ['a40', '40 to 49'], ['a50', '50 to 59'], ['a60', '60 to 69'], ['a70', '70 or more']] },
    { id: 'work', area: 'About you', q: 'How many more years do you expect to earn?', o: [['stop', 'I have stopped working'], ['lt5', 'Under 5 years'], ['5to10', '5 to 10 years'], ['10to20', '10 to 20 years'], ['gt20', 'More than 20 years']] },
    { id: 'cush', area: 'cushion', q: 'If your income stopped today, how long could your household manage on money you can get within a week?', h: 'Don\u2019t count property, gold or borrowing.', o: [['lt1', 'Less than a month'], ['1to2', '1 to 2 months'], ['3to5', '3 to 5 months'], ['6to11', '6 to 11 months'], ['12p', 'A year or more']] },
    { id: 'emi', area: 'debt', q: 'Of every \u20b9100 your household takes home, how much goes to EMIs?', o: [['none', 'No EMIs'], ['lt20', 'Under \u20b920'], ['20to35', '\u20b920 to \u20b935'], ['35to50', '\u20b935 to \u20b950'], ['gt50', 'More than \u20b950'], ['ns', 'Not sure']] },
    { id: 'card', area: 'debt', q: 'Credit cards: what do you usually do?', o: [['nocard', 'I have no credit card'], ['full', 'Pay the full bill every month'], ['some', 'Carry a balance some months'], ['usually', 'Usually carry a balance, or pay the minimum']] },
    { id: 'gold', area: 'debt', q: 'In the last year, did you pledge gold or borrow to pay everyday costs?', h: 'Like food, rent, bills or school fees.', o: [['no', 'No'], ['once', 'Once'], ['more', 'More than once']] },
    { id: 'health', area: 'health', q: 'Who has health cover?', h: 'Count your own policy, one from work, or a government scheme.', rows: [
      ['self', 'You', [['y', 'Covered'], ['n', 'Not covered'], ['ns', 'Not sure']]],
      ['spouse', 'Spouse', [['y', 'Covered'], ['n', 'Not covered'], ['ns', 'Not sure'], ['na', 'Doesn\u2019t apply']]],
      ['father', 'Father', [['y', 'Covered'], ['n', 'Not covered'], ['ns', 'Not sure'], ['na', 'Doesn\u2019t apply']]],
      ['mother', 'Mother', [['y', 'Covered'], ['n', 'Not covered'], ['ns', 'Not sure'], ['na', 'Doesn\u2019t apply']]]] },
    { id: 'cont', area: 'health', q: 'Will your own health cover continue after you stop working?', show: function (a) { return a.health && a.health.self === 'y'; },
      o: [['own', 'Yes, it is my own, a government scheme, or it already continues'], ['job', 'No, it ends when I leave my job'], ['ns', 'Not sure']] },
    { id: 'earn', area: 'family', q: 'How many people in your home earn regularly?', o: [['0', 'No one now: we live on savings or a pension'], ['1', 'One'], ['2', 'Two'], ['3p', 'Three or more']] },
    { id: 'dep', area: 'family', q: 'Would anyone struggle if your income stopped?', h: 'A spouse, children or parents who depend on it.', o: [['yes', 'Yes'], ['no', 'No one depends on my income']] },
    { id: 'life', area: 'family', q: 'If you died, how much would your life cover pay, in years of your yearly income?', h: 'Add up every policy and any cover from work. \u20b950 lakh on an income of \u20b910 lakh a year is 5 years.',
      show: function (a) { return a.dep === 'yes' && a.work !== 'stop'; }, o: [['none', 'No life cover'], ['lt5', 'Under 5 years'], ['5to10', '5 to 10 years'], ['gt10', 'More than 10 years'], ['ns', 'Not sure']] },
    { id: 'pen', area: 'retire', q: 'When you stop working, will a pension come in?', o: [['none', 'No pension'], ['some', 'Some, but not enough for most costs'], ['most', 'Yes, enough for most of our costs'], ['ns', 'Not sure']] },
    { id: 'sav', area: 'retire', q: 'Your savings for later life, in years of your household\u2019s yearly spending?', h: 'PF, PPF, NPS, FDs, funds and shares. Not your home or jewellery. \u20b960 lakh saved, spending \u20b96 lakh a year, is 10 years.',
      o: [['lt1', 'Under 1 year'], ['1to5', '1 to 5 years'], ['5to10', '5 to 10 years'], ['10to20', '10 to 20 years'], ['20to30', '20 to 30 years'], ['gt30', 'More than 30 years'], ['ns', 'Not sure']] },
    { id: 'papers', area: 'papers', q: 'Which of these are done?', rows: [
      ['nom', 'A nominee on every bank account, fund and policy', [['y', 'Yes'], ['p', 'Some'], ['n', 'No']]],
      ['will', 'A written will', [['y', 'Yes'], ['n', 'Not yet']]],
      ['know', 'Your family knows where everything is', [['y', 'Yes'], ['p', 'Partly'], ['n', 'No']]]] }
  ];
  var A = {}, at = 0, prevA = null, busy = false;
  function live() { return Q.filter(function (q) { return !q.show || q.show(A); }); }
  function areaName(k) { return NAME[k] || k; }

  function showOnly(id) { ['ckStart', 'ckQ', 'ckThink', 'ckRes'].forEach(function (x) { $(x).hidden = x !== id; }); }
  function toTop() { var t = app.getBoundingClientRect().top + (w.pageYOffset || 0) - 90; if (Math.abs((w.pageYOffset || 0) - t) > 40) w.scrollTo(0, Math.max(0, t)); }

  function renderQ() {
    var qs = live(); if (at >= qs.length) { finish(); return; }
    var q = qs[at], box = $('ckQ'), was = prevA ? prevA[q.id] : null, h = '';
    h += '<div class="ck-prog"><p>Question ' + (at + 1) + ' of ' + qs.length + '</p><i aria-hidden="true"><b style="width:' + Math.round((at + 1) / qs.length * 100) + '%"></b></i></div>';
    h += '<p class="ck-area">' + (ICO[q.area] ? ico(q.area) : '') + esc(areaName(q.area)) + '</p>';
    h += '<h2 class="ck-qt" tabindex="-1" id="ckQt">' + esc(q.q) + '</h2>' + (q.h ? '<p class="ck-hint">' + esc(q.h) + '</p>' : '');
    if (q.rows) {
      var cur = A[q.id] || {};
      q.rows.forEach(function (r) {
        var pw = was && was[r[0]];
        h += '<div class="ck-row" role="group" aria-label="' + esc(r[1]) + '"><p class="ck-rl">' + esc(r[1]) + '</p><div class="ck-ro ck-n' + r[2].length + '">';
        r[2].forEach(function (o) { h += '<button type="button" class="ck-o" data-r="' + r[0] + '" data-v="' + o[0] + '" aria-pressed="' + (cur[r[0]] === o[0]) + '">' + esc(o[1]) + (pw === o[0] ? '<small>Last time</small>' : '') + '</button>'; });
        h += '</div></div>';
      });
      h += '<p class="ck-next"><button type="button" class="btn" id="ckNext"' + (q.rows.every(function (r) { return cur[r[0]]; }) ? '' : ' disabled') + '>Next</button></p>';
    } else {
      h += '<div class="ck-opts">';
      q.o.forEach(function (o) { h += '<button type="button" class="ck-o" data-v="' + o[0] + '" aria-pressed="' + (A[q.id] === o[0]) + '">' + esc(o[1]) + (was === o[0] ? '<small>Last time</small>' : '') + '</button>'; });
      h += '</div>';
    }
    h += '<p class="ck-back"><button type="button" class="ck-lk" id="ckBack">' + (at ? '\u2190 Back' : '\u2190 Back to start') + '</button></p>';
    box.innerHTML = h; showOnly('ckQ'); busy = false;
    var qt = $('ckQt'); if (qt && at) try { qt.focus({ preventScroll: true }); } catch (e) {}
  }
  $('ckQ').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b || busy) return;
    var q = live()[at];
    if (b.id === 'ckBack') { if (at) { at--; renderQ(); } else showOnly('ckStart'); toTop(); return; }
    if (b.id === 'ckNext') { at++; renderQ(); toTop(); return; }
    if (!b.classList.contains('ck-o')) return;
    if (q.rows) {
      var o = A[q.id] = A[q.id] || {}; o[b.getAttribute('data-r')] = b.getAttribute('data-v');
      [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('ckNext').disabled = !q.rows.every(function (r) { return o[r[0]]; });
      return;
    }
    A[q.id] = b.getAttribute('data-v');
    [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    busy = true;
    setTimeout(function () { at++; renderQ(); toTop(); }, reduce ? 0 : 260);
  });

  function begin(redo) {
    var s = load(); prevA = s ? s.a : null; A = {}; at = 0;
    T('check_start', { redo: s ? 1 : 0 }); renderQ(); toTop();
  }
  $('ckBegin').addEventListener('click', function () { begin(); });

  function finish() {
    var old = load(), now = new Date(), r = score(A);
    var st = {}; TILES.forEach(function (k) { st[k] = r[k].s; });
    var rec = { v: 1, date: iso(now), a: A, st: st, step: null };
    if (old) rec.prev = { date: old.date, st: old.st };
    save(rec);
    var n = [0, 0, 0]; TILES.forEach(function (k) { n[r[k].s]++; });
    T('check_done', { strong: n[2], attention: n[0], redo: old ? 1 : 0 });
    if (reduce) { result(rec); return; }
    var th = $('ckThink'), lines = ['Checking your cushion\u2026', 'Comparing with what a hospital stay costs\u2026', 'Looking at how long people your age live\u2026'];
    th.innerHTML = '<ul></ul>'; showOnly('ckThink'); toTop();
    var ul = th.firstChild;
    lines.forEach(function (t, i) { setTimeout(function () { var li = d.createElement('li'); li.textContent = t; ul.appendChild(li); }, i * 450); });
    setTimeout(function () { result(rec); }, lines.length * 450 + 350);
  }

  /* ---------- pictures for each tile ---------- */
  function cells(n, solid, hatch, cls) {
    var h = '<div class="' + cls + '" aria-hidden="true">';
    for (var i = 0; i < n; i++) h += '<i class="' + (i < solid ? 'on' : i < solid + hatch ? 'hx' : '') + '"></i>';
    return h + '</div>';
  }
  function picCushion(a, base) {
    var c = CUSH[a.cush], hi = c[1] === null ? 12 : Math.min(12, c[1]), lo = Math.min(12, c[0]);
    var h = '<div class="ck-months" aria-hidden="true">';
    for (var i = 0; i < 12; i++) { var m = addMonths(base, i + 1); h += '<span class="' + (i < lo ? 'on' : i < hi ? 'hx' : '') + '">' + MON[m.getMonth()] + '</span>'; }
    h += '</div>';
    var big = c[0] >= 12 ? 'A year or more' : c[0] === 0 ? 'Less than a month' : 'Till at least ' + MON[addMonths(base, c[0]).getMonth()] + ' ' + addMonths(base, c[0]).getFullYear();
    return '<p class="ck-big">' + big + '</p>' + h + '<p class="ck-cap">Each block is a month from now. The first row, 6 months, is our rough line.' + (c[1] !== null && c[1] > c[0] && c[0] < 12 ? ' Striped: the top of your range.' : '') + '</p>';
  }
  function picDebt(a) {
    var e = a.emi === 'ns' ? null : EMI[a.emi], big;
    var h = '';
    if (e) {
      big = a.emi === 'none' ? 'No EMIs' : a.emi === 'gt50' ? 'More than \u20b950 of every \u20b9100' : '\u20b9' + (e[0] ? e[0] + ' to \u20b9' : 'under \u20b9') + e[1] + ' of every \u20b9100';
      h += '<p class="ck-big">' + big + '</p><p class="ck-sub">goes to EMIs</p>' + cells(100, e[0], e[1] === null ? 0 : e[1] - e[0], 'ck-grid');
      h += '<p class="ck-cap">100 squares are your take-home. Shaded ones go to EMIs.</p>';
    } else h += '<p class="ck-big">EMIs: not sure</p>';
    var card = { nocard: [2, 'No credit card'], full: [2, 'Card paid in full'], some: [1, 'Card balance carried some months'], usually: [0, 'Card balance usually carried'] }[a.card];
    var gold = { no: [2, 'No gold loan or borrowing for daily costs'], once: [1, 'Borrowed for daily costs once'], more: [0, 'Borrowed for daily costs more than once'] }[a.gold];
    return h + '<ul class="ck-chips">' + [card, gold].map(function (x) { return '<li>' + shape(x[0]) + esc(x[1]) + '</li>'; }).join('') + '</ul>';
  }
  function shield(v) {
    var o = '<svg viewBox="0 0 40 46" aria-hidden="true" class="ck-shd ck-v' + v + '"><path class="o" d="M20 3l15 6v11c0 10-6.5 17.5-15 22C11.5 37.5 5 30 5 20V9z"/>';
    if (v === 'y') o += '<path class="f" d="M20 3l15 6v11c0 10-6.5 17.5-15 22C11.5 37.5 5 30 5 20V9z"/>';
    if (v === 'ns') o += '<path class="f" d="M20 3v39C11.5 37.5 5 30 5 20V9z"/>';
    return o + '</svg>';
  }
  function picHealth(a) {
    var W = { y: 'Covered', n: 'Not covered', ns: 'Not sure' }, ps = [{ k: 'self', v: a.health.self }];
    ['spouse', 'father', 'mother'].forEach(function (k) { if (a.health[k] && a.health[k] !== 'na') ps.push({ k: k, v: a.health[k] }); });
    var h = '<ul class="ck-fam">' + ps.map(function (p) { return '<li>' + shield(p.v) + '<b>' + PEOPLE[p.k] + '</b><span>' + W[p.v] + '</span></li>'; }).join('') + '</ul>';
    h += '<p class="ck-fact"><b>\u20b950,508</b> is what one stay in a private hospital cost a family out of pocket, on average, in 2025.</p>';
    if (['father', 'mother'].some(function (k) { return a.health[k] && a.health[k] !== 'na'; }) || a.age === 'a60' || a.age === 'a70')
      h += '<p class="ck-fact">After 60, about <b>8 in every 100</b> people have a hospital stay each year.</p>';
    return h;
  }
  function bar(label, r, max, cls) {
    var lo = Math.min(r[0], max), hi = r[1] === null ? max : Math.min(r[1], max);
    return '<div class="ck-bar ' + (cls || '') + '"><p>' + label + '</p><i aria-hidden="true"><b style="width:' + (lo / max * 100) + '%"></b><s style="width:' + ((hi - lo) / max * 100) + '%"></s></i></div>';
  }
  function picFamily(a) {
    var earn = { '0': 'No regular earner now', '1': 'One earner at home', '2': 'Two earners at home', '3p': 'Three or more earners' }[a.earn] || '';
    if (a.dep !== 'yes' || a.work === 'stop' || a.life === 'ns' || !a.life) return '<p class="ck-big ck-mid">' + esc(earn) + '</p>' + (a.dep === 'yes' && a.work !== 'stop' ? '<p class="ck-cap">Find your policy papers to see what they would pay.</p>' : '');
    var h = '<p class="ck-sub">' + esc(earn) + '. In years of your income:</p>';
    h += bar('Your life cover: <b>' + rng(LIFE[a.life], ' years') + '</b>', LIFE[a.life], 25);
    h += bar('Years you\u2019d still earn: <b>' + rng(WORK[a.work], ' years') + '</b>', WORK[a.work], 25, 'ck-b2');
    return h + '<p class="ck-cap">Same scale, 0 to 25 years. Striped: the top of a range.</p>';
  }
  function picRetire(a) {
    var age = AGE[a.age] || 45, stop = age + WORKMID[a.work], life = lifeAt(age), r85 = reach85(age), end = 95, span = end - age;
    function pos(x) { return Math.max(0, Math.min(100, (x - age) / span * 100)); }
    var sv = SAV[a.sav], h = '';
    h += '<div class="ck-tl" aria-hidden="true"><i class="ck-tw" style="left:0;width:' + pos(stop) + '%"></i>';
    if (a.pen === 'most') h += '<i class="ck-ts" style="left:' + pos(stop) + '%;width:' + (100 - pos(stop)) + '%"></i>';
    else if (sv) { h += '<i class="ck-ts" style="left:' + pos(stop) + '%;width:' + (pos(stop + sv[0]) - pos(stop)) + '%"></i>';
      h += '<i class="ck-th" style="left:' + pos(stop + sv[0]) + '%;width:' + (pos(sv[1] === null ? end : stop + sv[1]) - pos(stop + sv[0])) + '%"></i>'; }
    h += '<em style="left:' + pos(life) + '%"></em></div>';
    h += '<div class="ck-tla" aria-hidden="true"><span>' + age + '</span><span>' + end + '</span></div>';
    var lines = [a.work === 'stop' ? '<li><i class="k kw"></i>Stopped working</li>' : '<li><i class="k kw"></i>Working: till about ' + stop + '</li>'];
    if (a.pen === 'most') lines.push('<li><i class="k ks"></i>Pension covers most costs</li>');
    else if (sv) lines.push('<li><i class="k ks"></i>Savings: ' + rng(sv, ' years') + ' of spending' + (a.pen === 'some' ? ', plus some pension' : '') + '</li>');
    lines.push('<li><i class="k kl"></i>On average, people aged ' + age + ' live to about ' + life + '</li>');
    h += '<ul class="ck-key">' + lines.join('') + '</ul>';
    h += '<p class="ck-big">' + r85 + ' of every 100</p><p class="ck-sub">people aged ' + age + ' in India live past 85</p>' + cells(100, r85, 0, 'ck-grid');
    h += '<p class="ck-cap">If savings only keep pace with prices, each year of spending saved pays for one year. Of 100 couples where the husband is 60 and the wife 55, in 58 at least one is still alive 25 years later.</p>';
    return h;
  }
  function picPapers(a) {
    var p = a.papers, W = { y: 'Done', p: 'Partly', n: 'Not yet' }, S = { y: 2, p: 1, n: 0 };
    var rows = [['nom', 'Nominee on every account'], ['will', 'A written will'], ['know', 'Family knows where things are']];
    var tot = S[p.nom] + S[p.will] + S[p.know];
    return '<p class="ck-big">' + (tot / 2) + ' of 3 done</p>' + cells(6, tot, 0, 'ck-seg') + '<ul class="ck-chips">' + rows.map(function (r) { return '<li>' + shape(S[p[r[0]]]) + esc(r[1]) + ': ' + W[p[r[0]]] + '</li>'; }).join('') + '</ul>';
  }
  var PIC = { cushion: picCushion, debt: picDebt, health: picHealth, family: picFamily, retire: picRetire, papers: picPapers };
  var WHY = {
    cushion: 'Strong is 6 months or more; Getting there is 1 to 5 months; under a month needs attention. More is better, but no rule fixes the exact number. For people over 40 the big shock is often a hospital bill, not only a lost job.',
    debt: 'We look at three things and show the weakest. EMIs: under \u20b920 of every \u20b9100 is strong, over \u20b950 needs attention (the line RBI sets for microfinance loans). Card balances carried can cost about 40% a year. Borrowing for everyday costs is a sign of strain.',
    health: 'Strong means everyone you listed has cover and your own continues after work. Anyone with no cover needs attention. We don\u2019t judge the amount: no official rule says how much is enough.',
    family: 'A rough guide: life cover that would replace your income for the years you\u2019d still have earned. It ignores what you have saved and your own costs, so the real need may be less. With no one depending on your income, none is needed.',
    retire: 'A rough guide, not a precise number. With no pension, our line is about 30 years of spending saved; with some pension, 20. Our analysis of India\u2019s 2000-2025 data put the amount that lasted 25 to 30 years, in 9 of 10 replays, at about 22 to 36 years of spending, depending on where the money sat and on tax.',
    papers: 'Nominees, a will and a family that knows where things are. All three is strong; about half is getting there.'
  };

  function tileHTML(k, r, a, prev, base) {
    var t = r[k], h = '<article class="ck-tile ck-t' + t.s + '" id="ck-' + k + '"><header><span class="ck-ti">' + ico(k) + '</span><h3>' + NAME[k] + '</h3></header>';
    h += '<p class="ck-st">' + shape(t.s) + '<b>' + WORD[t.s] + '</b></p>';
    if (prev && prev[k] != null) h += '<p class="ck-was">Last time: ' + WORD[prev[k]] + ' \u2192 now: ' + WORD[t.s] + (t.s > prev[k] ? ' <span class="ck-up">Better</span>' : '') + '</p>';
    h += '<p class="ck-why">' + esc(t.why) + '</p><div class="ck-pic">' + PIC[k](a, base) + '</div>';
    h += '<div class="ck-do"><p class="ck-k">One next step</p><p>' + esc(t.step.t) + '</p>' + (t.step.href ? '<a href="' + t.step.href + '" data-track="check_go_' + k + '">' + esc(t.step.l) + ' \u2192</a>' : '') + '</div>';
    h += '<details class="ck-rule"><summary>How we decide</summary><p>' + esc(WHY[k]) + '</p></details></article>';
    return h;
  }

  var cur = null;
  function result(rec) {
    cur = rec;
    var r = score(rec.a), ord = order(r), base = parse(rec.date) || new Date(), prev = rec.prev ? rec.prev.st : null, h = '';
    var strong = ord.filter(function (k) { return r[k].s === 2; }).map(function (k) { return NAME[k]; });
    h += '<div class="ck-top"><p class="ck-when">Your check, ' + nice(base) + '</p><h2 class="ck-hl" tabindex="-1" id="ckHl">' + headline(r) + '</h2>';
    if (strong.length) h += '<p class="ck-hl2">Strong: ' + esc(list(strong)) + '.</p>';
    if (prev) { var up = TILES.filter(function (k) { return prev[k] != null && r[k].s > prev[k]; }).length;
      h += '<p class="ck-hl2">Better than last time (' + nice(parse(rec.prev.date) || base) + ') in ' + up + ' of 6.</p>'; }
    h += '</div><ul class="ck-glance">';
    ord.forEach(function (k) { h += '<li><a href="#ck-' + k + '" class="ck-t' + r[k].s + '">' + shape(r[k].s) + '<b>' + NAME[k] + '</b><span>' + WORD[r[k].s] + '</span></a></li>'; });
    h += '</ul>';
    /* one tool to try next, for the weakest area (or the calendar when all six are strong), then a way to pass the check-up on */
    var nk = pickDefault(r), allStrong = r[nk].s === 2, nx = allStrong ? { href: '/calendar/', l: 'Money calendar', t: 'Keep your FD, premium and tax dates in one place, with reminders on your phone.' } : r[nk].step;
    if (nx && nx.href) h += '<a class="ck-try" href="' + nx.href + '" data-track="check_next_' + (allStrong ? 'calendar' : nk) + '"><span class="ck-nk">' + (allStrong ? 'Try this next' : 'Try this next, for ' + NAME[nk].toLowerCase()) + '</span><b>' + esc(nx.l) + '</b><span class="ck-nt">' + esc(nx.t) + '</span><i aria-hidden="true">\u2192</i></a>';
    h += '<div id="ckShare"></div><p class="ck-soon">Saving across devices with Google sign-in is coming soon.</p>';
    /* my one next step */
    var pick = rec.step && rec.step.k ? rec.step.k : pickDefault(r), when = rec.step && parse(rec.step.d) ? rec.step.d : iso(nextSunday(new Date())), tm = rec.step && rec.step.t ? rec.step.t : '11:00';
    h += '<section class="ck-my" id="ckMy" aria-labelledby="ckMyH"><p class="eyebrow">My one next step</p><h3 id="ckMyH">Pick one, and a day to do it</h3>';
    h += '<div class="ck-picks" role="radiogroup" aria-label="Next step">';
    ord.slice().sort(function (x, y) { return r[x].s - r[y].s || TILES.indexOf(x) - TILES.indexOf(y); }).forEach(function (k) {
      h += '<label class="ck-pk"><input type="radio" name="ckPick" value="' + k + '"' + (k === pick ? ' checked' : '') + '><span><b>' + NAME[k] + '</b>' + esc(r[k].step.t) + '</span></label>';
    });
    h += '</div><div class="ck-when2"><label>Day<input type="date" id="ckDay" value="' + when + '" min="' + iso(new Date()) + '"></label><label>Time<input type="time" id="ckTime" value="' + tm + '"></label></div>';
    h += '<p class="ck-acts"><a class="btn" id="ckGcal" target="_blank" rel="noopener" href="#">Add to Google Calendar</a><button type="button" class="btn alt" id="ckIcs">Download reminder (.ics)</button></p>';
    h += '<p class="ck-saved" id="ckSaved" aria-live="polite"></p></section>';
    /* tiles */
    h += '<div class="ck-tiles">' + ord.map(function (k) { return tileHTML(k, r, rec.a, prev, base); }).join('') + '</div>';
    /* once a year */
    var yr = addMonths(base, 12);
    h += '<section class="ck-year"><h3>Do it again in a year</h3><p>Seeing what changed is the useful part. We\u2019ll show last time next to now.</p>';
    h += '<p class="ck-acts"><a class="btn alt" id="ckYG" target="_blank" rel="noopener" href="' + esc(gcal('Redo my financial health check-up', 'About five minutes, on the same phone: https://yearonyear.in/financial-health/', yr, '')) + '">Remind me on ' + nice(yr) + ' (Google)</a>';
    h += '<button type="button" class="btn alt" id="ckYI">Remind me (.ics)</button></p></section>';
    h += '<p class="ck-acts ck-end"><button type="button" class="btn" id="ckPrint">Print or save as PDF</button><button type="button" class="btn alt" id="ckAgain">Do the check again</button></p>';
    h += '<p class="ck-trust1">We never ask for bank details, OTPs, PAN or Aadhaar. We sell nothing.</p>';
    $('ckRes').innerHTML = h; showOnly('ckRes'); toTop();
    var hl = $('ckHl'); if (hl) try { hl.focus({ preventScroll: true }); } catch (e) {}
    if (!reduce) [].forEach.call($('ckRes').querySelectorAll('.ck-glance li'), function (li, i) { li.style.animationDelay = (i * 150) + 'ms'; li.classList.add('ck-in'); });
    wireStep(r); buildPrint(r, rec); share();
  }
  function share(n) {
    var el = $('ckShare'); if (!el) return;
    if (!window.yoyShare) { if ((n || 0) < 20) setTimeout(function () { share((n || 0) + 1); }, 150); return; }
    window.yoyShare.mount(el, { from: 'check', path: '/financial-health/', title: 'Send this to family',
      why: 'Parents, brothers, sisters and friends over 40 can see where they stand in five minutes.',
      text: function () { return 'I just did a five-minute financial health check-up. It looks at six things that matter after 40: cushion, debt, health cover, family protection, retirement and papers, and ends with one next step. Worth doing once a year.'; } });
  }

  function chosen() {
    var c = $('ckRes').querySelector('input[name=ckPick]:checked'), dv = parse($('ckDay').value), tv = /^\d{2}:\d{2}$/.test($('ckTime').value) ? $('ckTime').value : '11:00';
    var today = parse(iso(new Date()));
    if (!dv || dv < today) dv = nextSunday(today);
    return { k: c ? c.value : 'papers', d: dv, t: tv };
  }
  function stepText(r, c) {
    var s = r[c.k].step;
    return { title: 'Financial health check-up: ' + s.t, details: s.t + (s.href ? '\nHelp: https://yearonyear.in' + s.href : '') + '\nFrom your financial health check-up: https://yearonyear.in/financial-health/' };
  }
  function download(name, text) {
    try {
      var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' }), u = URL.createObjectURL(blob), a = d.createElement('a');
      a.href = u; a.download = name; d.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
    } catch (e) { location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text); }
  }
  var curR = null;
  function keep(mine) {
      var r = curR, c = chosen(), was = cur.step && cur.step.mine; cur.step = { k: c.k, d: iso(c.d), t: c.t, mine: !!(mine || was) }; save(cur);
      var st = stepText(r, c); $('ckGcal').href = gcal(st.title, st.details, c.d, c.t);
      $('ckSaved').textContent = 'Your step: ' + NAME[c.k] + ', ' + nice(c.d) + ' at ' + c.t + '.';
      var pn = $('ckPN'); if (pn) { pn.textContent = r[c.k].step.t; $('ckPD').textContent = nice(c.d) + ', ' + c.t; }
      return c;
  }
  $('ckRes').addEventListener('change', function (e) { if (curR && (e.target.name === 'ckPick' || e.target.id === 'ckDay' || e.target.id === 'ckTime')) { keep(1); if (e.target.name === 'ckPick') T('check_step_pick', { tile: e.target.value }); } });
  function wireStep(r) {
    curR = r; keep();
    $('ckGcal').addEventListener('click', function () { var c = keep(1); T('check_step_cal', { via: 'google', tile: c.k }); });
    $('ckIcs').addEventListener('click', function () { var c = keep(1), st = stepText(r, c); download('money-check-step.ics', ics(st.title, st.details, c.d, c.t)); T('check_step_cal', { via: 'ics', tile: c.k }); });
    $('ckYG').addEventListener('click', function () { T('check_redo_cal', { via: 'google' }); });
    $('ckYI').addEventListener('click', function () { var yr = addMonths(parse(cur.date) || new Date(), 12); download('health-check-up-again.ics', ics('Redo my financial health check-up', 'About five minutes, on the same phone: https://yearonyear.in/financial-health/', yr, '')); T('check_redo_cal', { via: 'ics' }); });
    $('ckPrint').addEventListener('click', function () { keep(); T('check_print', {}); setTimeout(function () { w.print(); }, 50); });
    $('ckAgain').addEventListener('click', function () { T('check_again', {}); begin(true); });
  }

  /* one clean page for print: a direct child of body, shown only in print */
  function buildPrint(r, rec) {
    var p = $('ckPrint1'); if (!p) { p = d.createElement('div'); p.id = 'ckPrint1'; p.className = 'ck-print'; d.body.appendChild(p); }
    var base = parse(rec.date) || new Date(), c = rec.step || { k: pickDefault(r), d: iso(nextSunday(new Date())), t: '11:00' };
    var h = '<div class="ck-ph"><img src="/assets/logo-mark.svg" alt="" width="34" height="34"><div><h1>My financial health check-up</h1><p>' + nice(base) + ' \u00b7 yearonyear.in/check</p></div></div>';
    h += '<p class="ck-phl">' + headline(r) + '</p><div class="ck-pg">';
    order(r).forEach(function (k) { h += '<div class="ck-pt"><p class="ck-pn">' + NAME[k] + '</p><p class="ck-pw">' + shape(r[k].s) + WORD[r[k].s] + '</p><p class="ck-pr">' + esc(r[k].why) + '</p></div>'; });
    h += '</div><div class="ck-pbx"><p class="ck-pk1">My one next step</p><p class="ck-pst" id="ckPN">' + esc(r[c.k].step.t) + '</p><p>When: <b id="ckPD">' + nice(parse(c.d) || base) + ', ' + esc(c.t) + '</b></p><p>Done on: ____________________</p></div>';
    h += '<p class="ck-pa">Check again on: <b>' + nice(addMonths(base, 12)) + '</b></p>';
    h += '<p class="ck-pf">Shapes: full = Strong, half = Getting there, low = Needs attention. A self-check to learn from; it does not recommend any product. We never ask for bank details, OTPs, PAN or Aadhaar. We sell nothing.</p>';
    p.innerHTML = h; d.body.classList.add('ck-hasres');
  }

  /* returning visitor */
  var s0 = load();
  if (s0) {
    var r0 = score(s0.a), lb = $('ckLast');
    lb.innerHTML = '<p class="ck-k">Your last check, ' + nice(parse(s0.date) || new Date()) + '</p><p class="ck-lh">' + headline(r0) + '</p>' +
      (s0.step && s0.step.mine && r0[s0.step.k] ? '<p class="ck-ls">Your step: ' + esc(r0[s0.step.k].step.t) + ' (' + nice(parse(s0.step.d) || new Date()) + ')</p>' : '') +
      '<p class="ck-acts"><button type="button" class="btn alt" id="ckSee">See my last result</button></p>';
    lb.hidden = false; $('ckBegin').textContent = 'Do it again';
    $('ckSee').addEventListener('click', function () { T('check_last', {}); result(s0); });
  }
})(typeof window !== 'undefined' ? window : this);

/* Year on Year: Gold today. Driven by the rate the person types (24K or 22K, per 10 g or per gram, before GST).
   There is no daily price feed. /data/gold.json holds only rates the government sets (duty, GST, hallmark fee),
   changed by hand, plus RBI's yearly prices and the worked example's rate.
   Split of a 24K rate R before GST: import duty = R x 15/115 (10% basic customs duty + 5% AIDC on a value that
   tracks the market; customs really charges it on a fixed tariff value, so this is approximate).
   World price in rupees (with any Indian premium or discount) = R - duty. GST 3% on top.
   22K is 91.6% of 24K (IBJA's 916 rate is 0.916 of its 999 rate). Jewellery bill: gold + making + hallmark, then GST on all.
   The pure sums sit in G and are checked with node (module.exports at the end). */
(function (root) {
  var PUR = { 24: 1, 22: 0.916, 18: 0.75 }, LO = 40000, HI = 600000;
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DEF = { bcdPct: 10, aidcPct: 5, gstPct: 3, hallmarkRs: 75, dutyChangedOn: '2026-05-13', dutyBeforePct: 6,
    example: { date: '2026-12-24', rate24Per10g: 125369 } };

  function ok(x) { return typeof x === 'number' && isFinite(x); }
  function valid(d) {
    return !!d && ok(d.bcdPct) && d.bcdPct >= 0 && d.bcdPct <= 50 && ok(d.aidcPct) && d.aidcPct >= 0 && d.aidcPct <= 50 &&
      ok(d.gstPct) && d.gstPct >= 0 && d.gstPct <= 30 && ok(d.hallmarkRs) && d.hallmarkRs >= 0 &&
      !!d.example && ok(d.example.rate24Per10g) && d.example.rate24Per10g >= LO && /^\d{4}-\d{2}-\d{2}$/.test(d.example.date || '');
  }
  /* a typed rate -> 24K rupees per 10 g. k: 24 or 22; unit: 10 (per 10 g) or 1 (per gram) */
  function to24(v, k, unit) { return v * (unit === 1 ? 10 : 1) / PUR[k]; }
  /* '' if a 24K rate per 10 g looks like gold, else 'low' or 'high' */
  function check(r24) { return !(r24 > 0) || r24 < LO ? 'low' : r24 > HI ? 'high' : ''; }
  function split(r, d) {
    var dp = d.bcdPct + d.aidcPct, den = 100 + dp, bcd = r * d.bcdPct / den, aidc = r * d.aidcPct / den, duty = bcd + aidc;
    var gst = r * d.gstPct / 100;
    return { rate: r, world: r - duty, bcd: bcd, aidc: aidc, duty: duty, gst: gst, withGst: r + gst, dutyPct: dp };
  }
  function karat(r24, k, gstPct) { var p = r24 * PUR[k]; return { pre: p, withGst: p * (1 + gstPct / 100) }; }
  /* of every 100 rupees paid with GST: world price, duty, GST. Whole numbers that add to 100 (largest remainder). */
  function per100(s) {
    var raw = [s.world / s.withGst * 100, s.duty / s.withGst * 100, s.gst / s.withGst * 100];
    var out = raw.map(Math.floor), left = 100 - out[0] - out[1] - out[2];
    var order = [0, 1, 2].sort(function (i, j) { return (raw[j] - out[j]) - (raw[i] - out[i]); });
    for (var i = 0; i < left; i++) out[order[i % 3]]++;
    return { world: out[0], duty: out[1], gst: out[2] };
  }
  /* o: grams, rate10 (rate per 10 g before GST, for this purity), mode 'pct' or 'pg',
     making (% of gold value, or rupees per gram), pieces, hallmark (rupees per piece), gstPct */
  function bill(o) {
    var metal = o.grams / 10 * o.rate10;
    var making = o.mode === 'pg' ? o.making * o.grams : metal * o.making / 100;
    var hall = o.hallmark * (o.pieces || 1), base = metal + making + hall, gst = base * o.gstPct / 100;
    return { metal: metal, making: making, hall: hall, base: base, gst: gst, total: base + gst };
  }
  function compare(a, b) { var diff = a - b; return { diff: diff, pct: diff / b * 100 }; }
  function longDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? (+m[3]) + ' ' + MON[+m[2] - 1] + ' ' + m[1] : ''; }

  var G = { PUR: PUR, DEF: DEF, valid: valid, to24: to24, check: check, split: split, karat: karat, per100: per100,
    bill: bill, compare: compare, longDate: longDate };
  if (typeof module !== 'undefined' && module.exports) { module.exports = G; return; }
  var Y = root.Y, d = root.document; if (!Y || !d) return;
  var rsF = function (x) { return Y.R + Y.fmt.format(Math.round(x)); }, esc = Y.esc, T = Y.T;
  function $(id) { return d.getElementById(id); }
  if (!$('gdWf')) return;

  var HIST = [4473.60, 4579.12, 5332.36, 5718.95, 6145.38, 6900.56, 9240.32, 9995.62, 12889.74, 15756.09, 19227.08,
    25722.42, 30163.93, 29190.39, 27414.55, 26534.26, 29665.28, 29300.08, 31193.41, 37017.91, 48723.22, 47999.25,
    52730.77, 60623.95, 75841.87, 118420.90].map(function (v, i) { var y = 2000 + i; return [y + '-' + String(y + 1).slice(2), v]; });
  var f2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var D = DEF, hist = HIST, S, R24, mine = false, rd = '', used = {};
  var st = { rk: 24, ru: 10, k: 22, mode: 'pct', qu: 10 };
  var elR = $('gdR'), elW = $('gdW'), elM = $('gdMkV'), elQ = $('gdQ');
  function today() { var t = new Date(); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function dec(el) { var v = parseFloat(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(v) ? v : 0; }
  /* rupee box that keeps paise (a per-gram rate can be 12,536.90): Indian commas on the whole rupees, up to 2 decimals */
  function rupee(el, cb) {
    el.addEventListener('input', function () {
      var raw = el.value.replace(/[^0-9.]/g, ''), p = el.value.length - (el.selectionStart || 0), i = raw.indexOf('.');
      var whole = (i < 0 ? raw : raw.slice(0, i)).replace(/^0+(?=\d)/, '').slice(0, 9), frac = i < 0 ? null : raw.slice(i + 1).replace(/\./g, '').slice(0, 2);
      el.value = (whole ? Y.fmt.format(+whole) : frac != null ? '0' : '') + (frac != null ? '.' + frac : '');
      var c = Math.max(0, el.value.length - p); try { el.setSelectionRange(c, c); } catch (_) {} cb();
    });
  }
  function once(k, name, p) { if (!used[k]) { used[k] = 1; T(name, p); } }
  function press(box, v) { [].forEach.call(box.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); }); }
  var LV = null;
  function exWhen() { return longDate(D.example.date); }
  function exN(cap) { return LV ? (cap ? 'Today\u2019s estimate' : 'today\u2019s estimate') : (cap ? 'Example rate' : 'the example rate'); }

  function save() {
    try { localStorage.setItem('yoy_gold', JSON.stringify({ r: elR.value, rk: st.rk, ru: st.ru, rd: rd,
      g: elW.value, k: st.k, mode: st.mode, mk: elM.value, q: elQ.value, qu: st.qu })); } catch (e) {}
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem('yoy_gold') || 'null'); if (!s) return;
      /* a rate typed on an earlier day is out of date: start from today's estimate instead, keep the bill settings */
      var same = typeof s.rd === 'string' && s.rd === today();
      if (same && s.r) { elR.value = s.r; rd = s.rd; } if (s.rk === 24 || s.rk === 22) st.rk = s.rk; if (s.ru === 1 || s.ru === 10) st.ru = s.ru;
      if (s.g) elW.value = s.g; if (PUR[s.k]) st.k = +s.k; if (s.mode === 'pg' || s.mode === 'pct') st.mode = s.mode;
      if (s.mk) elM.value = s.mk; if (same && s.q) elQ.value = s.q; if (s.qu === 1 || s.qu === 10) st.qu = s.qu; } catch (e) {}
  }

  /* ---- the typed rate ---- */
  function rate() {
    var v = dec(elR), r = v ? to24(v, st.rk, st.ru) : 0, bad = v ? check(r) : '', err = $('gdRErr'), msg = '';
    if (bad) {
      var per = st.ru === 1 ? '1 gram' : '10 grams';
      msg = bad === 'low' && st.ru === 10 && v * 10 / PUR[st.rk] >= LO ? 'This looks like a rate for 1 gram. Tap \u201cper gram\u201d.'
        : bad === 'high' && st.ru === 1 && v / PUR[st.rk] <= HI ? 'This looks like a rate for 10 grams. Tap \u201cper 10 g\u201d.'
        : 'That looks too ' + bad + ' for ' + per + ' of ' + st.rk + 'K gold. Check the number.';
      once('e' + bad, 'gold_rate_error', { kind: bad });
    }
    err.textContent = msg;
    mine = !!v && !bad; R24 = mine ? r : D.example.rate24Per10g;
    if (mine) once('r' + st.rk + '_' + st.ru, 'gold_rate', { k: String(st.rk), unit: st.ru === 1 ? 'gram' : '10g' });
    var lab = $('gdRL'); lab.firstChild.nodeValue = 'Your jeweller\u2019s ' + st.rk + 'K rate, ' + (st.ru === 1 ? 'per gram' : 'per 10 g') + ', before GST';
    var t = $('gdRSt'), old = mine && rd && rd !== today();
    t.innerHTML = !mine ? (LV ? 'Until you type a rate, this page uses <b>today\u2019s estimate</b>: ' + esc(rsF(D.example.rate24Per10g)) + ' for 10 g of 24K. That is the world price (US$' + esc(Y.fmt.format(LV.usdPerOz)) + ' an ounce) at \u20b9' + esc(LV.usdInr.toFixed(2)) + ' to the dollar, plus ' + (D.bcdPct + D.aidcPct) + '% import duty. Shops\u2019 rates differ a little.' : 'Until you type a rate, this page uses an <b>example rate</b>: ' + esc(rsF(D.example.rate24Per10g)) + ' for 10 g of 24K, on ' + esc(exWhen()) + '.')
      : old ? 'You typed this rate on ' + esc(longDate(rd)) + '. Rates change every day, so type today\u2019s to update it.'
      : st.rk === 22 ? 'For the sums below, your 22K rate is turned into 24K: ' + esc(rsF(R24)) + ' for 10 g.' : '';
    S = split(R24, D);
  }
  function tag() { return mine ? 'Your rate' : LV ? 'Today\u2019s estimate, ' + exWhen() : 'Example rate, ' + exWhen(); }

  function top() {
    $('gdTag').textContent = tag();
    var k24 = karat(R24, 24, D.gstPct), k22 = karat(R24, 22, D.gstPct), k18 = karat(R24, 18, D.gstPct);
    Y.glide($('gd24'), k24.pre, rsF); Y.glide($('gd24g'), k24.withGst, rsF); Y.glide($('gd24pg'), k24.pre / 10, rsF);
    Y.glide($('gd22'), k22.pre, rsF); Y.glide($('gd22g'), k22.withGst, rsF); Y.glide($('gd22pg'), k22.pre / 10, rsF);
    $('gd18').textContent = '18K at the same rate: about ' + rsF(k18.pre) + ' before GST.';
    [].forEach.call(d.querySelectorAll('.gd-gp'), function (el) { el.textContent = D.gstPct + '%'; });
  }

  function waterfall() {
    var rows = [['World price in rupees, with any Indian premium or discount', S.world, 'w'],
      ['Basic customs duty ' + D.bcdPct + '%', S.bcd, 'd'], ['AIDC ' + D.aidcPct + '%', S.aidc, 'd'],
      [(mine ? 'Your rate' : exN(true)) + ', before GST', S.rate, 'u'], ['GST ' + D.gstPct + '%', S.gst, 'g']];
    var top = S.withGst, cum = 0, h = '';
    rows.forEach(function (r) {
      var sub = r[2] === 'u', from = sub ? 0 : cum; if (!sub) cum += r[1];
      h += '<div class="gd-wr gd-' + r[2] + '"><span class="gd-wl">' + esc(r[0]) + '</span><b>' + (r[2] === 'w' || sub ? '' : '+ ') + esc(rsF(r[1])) + '</b>' +
        '<span class="gd-wt"><i style="left:' + (from / top * 100).toFixed(2) + '%;width:' + Math.max(0.6, r[1] / top * 100).toFixed(2) + '%"></i></span></div>';
    });
    h += '<div class="gd-wr gd-tot"><span class="gd-wl">24K, 10 g, with GST</span><b>' + esc(rsF(S.withGst)) + '</b><span class="gd-wt"><i style="left:0;width:100%"></i></span></div>';
    $('gdWf').innerHTML = h;
    $('gdWf').setAttribute('aria-label', tag() + '. ' + rows.map(function (r) { return r[0] + ' ' + rsF(r[1]); }).join(', ') + ', total with GST ' + rsF(S.withGst));
    $('gdApx').textContent = 'Duty is taken here as ' + S.dutyPct + ' of every \u20b9' + (100 + S.dutyPct) + ' of the rate before GST. That is close, not exact: customs charges duty on a value the government fixes about twice a month, not on the day\u2019s price.';
    var p = per100(S), g = '', i;
    for (i = 0; i < 100; i++) g += '<i class="' + (i < p.world ? 'gd-cw' : i < p.world + p.duty ? 'gd-cd' : 'gd-cg') + '"></i>';
    $('gdGrid').innerHTML = g;
    $('gdKey').innerHTML = '<li><i class="gd-cw"></i><b>\u20b9' + p.world + '</b> world price in rupees</li><li><i class="gd-cd"></i><b>\u20b9' + p.duty + '</b> import duty</li><li><i class="gd-cg"></i><b>\u20b9' + p.gst + '</b> GST</li>';
    $('gdM1').textContent = '\u20b9' + p.world;
    $('gdHm').textContent = Y.fmt.format(D.hallmarkRs);
    var up = ok(D.dutyBeforePct) && D.dutyBeforePct !== S.dutyPct && D.dutyChangedOn;
    $('gdDn').textContent = S.dutyPct + '%';
    $('gdDt').innerHTML = 'Import duty on gold is <b>' + S.dutyPct + '%</b>' + (up ? ', not ' + D.dutyBeforePct + '%.' : '.');
    $('gdDd').textContent = (up ? 'It changed from ' + D.dutyBeforePct + '% on ' + longDate(D.dutyChangedOn) + '. Many pages still say ' + D.dutyBeforePct + '%. ' : '') +
      'That is ' + D.bcdPct + '% basic customs duty and ' + D.aidcPct + '% AIDC. On ' + (mine ? 'your rate' : exN(false)) + ' it comes to about ' + rsF(S.duty) + ' for 10 g.';
  }

  /* ---- the bill check ---- */
  function calc() {
    var w = dec(elW), mk = dec(elM), q = dec(elQ) * (st.qu === 1 ? 10 : 1), err = $('gdErr');
    var bad = !(w > 0 && w <= 2000) ? 'Put in a weight between 0.1 and 2,000 grams.' :
      st.mode === 'pct' && mk > 60 ? 'Making charge above 60% looks too high. Check the number.' : '';
    err.textContent = bad;
    if (bad) { $('gdBill').innerHTML = ''; $('gdSb').innerHTML = ''; $('gdCmp').textContent = ''; $('gdRateL').textContent = ''; return; }
    var ref = karat(R24, st.k, D.gstPct).pre, use = q > 0 ? q : ref;
    var o = bill({ grams: w, rate10: use, mode: st.mode, making: mk, pieces: 1, hallmark: D.hallmarkRs, gstPct: D.gstPct });
    $('gdRateL').textContent = st.k + 'K, ' + Y.fmt.format(w) + ' g, at ' + (q > 0 ? 'the jeweller\u2019s rate, ' : mine ? 'your rate, ' : exN(false) + ' of ' + exWhen() + ', ') + rsF(use) + ' per 10 g';
    var parts = [['Gold value', o.metal, 'w'], ['Making charge', o.making, 'm'], ['Hallmark, 1 piece', o.hall, 'h'], ['GST ' + D.gstPct + '% on all of the above', o.gst, 'g']];
    $('gdSb').innerHTML = parts.map(function (p) { return '<i class="gd-s' + p[2] + '" style="width:' + (p[1] / o.total * 100).toFixed(2) + '%"></i>'; }).join('');
    $('gdBill').innerHTML = parts.map(function (p) { return '<tr><th scope="row"><i class="gd-s' + p[2] + '"></i>' + esc(p[0]) + '</th><td>' + esc(rsF(p[1])) + '</td></tr>'; }).join('') +
      '<tr class="gd-bt"><th scope="row">Total to pay</th><td>' + esc(rsF(o.total)) + '</td></tr>';
    var c = $('gdCmp');
    if (q > 0 && mine) {
      var r = compare(q, ref), near = Math.abs(r.pct) < 1, piece = Math.abs(r.diff) * w / 10 * (1 + (st.mode === 'pct' ? mk / 100 : 0)) * (1 + D.gstPct / 100);
      c.innerHTML = near ? 'The jeweller\u2019s rate is about the same as the ' + st.k + 'K rate from the top, <b>' + esc(rsF(ref)) + '</b> per 10 g.'
        : 'The jeweller\u2019s rate is <b>' + esc(rsF(Math.abs(r.diff))) + ' per 10 g ' + (r.diff > 0 ? 'above' : 'below') + '</b> the ' + st.k + 'K rate from the top, ' + esc(rsF(ref)) +
          ' (about ' + Math.abs(r.pct).toFixed(1) + '%). On this piece that is about ' + esc(rsF(piece)) + ' with making and GST.';
      c.innerHTML += ' <span>Rates differ a little from shop to shop and city to city.</span>';
      var vs = near ? 'near' : r.diff > 0 ? 'above' : 'below';
      once('q' + vs, 'gold_quote', { vs: vs, k: String(st.k) });
    } else if (q > 0) c.innerHTML = '<span>Type the rate from the newspaper or a rate website at the top, and we\u2019ll compare it with the jeweller\u2019s.</span>';
    else c.textContent = '';
  }
  function unit() { $('gdMkU').textContent = st.mode === 'pct' ? '%' : 'per gram'; $('gdMkR').hidden = st.mode === 'pct'; elM.placeholder = st.mode === 'pct' ? '' : 'as on your bill'; }

  /* ---- year by year ---- */
  function years() {
    var svg = $('gdSvg'), box = $('gdYr'); if (!svg) return;
    var sz = root.yoyFit ? root.yoyFit(box, 640, 300) : [640, 300], W = sz[0], H = sz[1];
    var L = 76, Rm = 10, Tp = 30, Bm = 30, n = hist.length, last = hist[n - 1], first = hist[0];
    var hi = Math.max(mine ? R24 : 0, last[1]) * 1.12, bw = (W - L - Rm) / n, g = '', t;
    function Yv(v) { return Tp + (1 - v / hi) * (H - Tp - Bm); }
    [0, 50000, 100000, 150000, 200000, 300000, 400000, 500000, 600000].forEach(function (v) {
      if (v > hi || (hi > 250000 && v % 100000)) return; var y = Yv(v).toFixed(1);
      g += '<line x1="' + L + '" x2="' + (W - Rm) + '" y1="' + y + '" y2="' + y + '" stroke="#e6e1d3"/><text x="' + (L - 8) + '" y="' + (+y + 5) + '" text-anchor="end" font-size="14" fill="#3d4a43">' + (v ? Y.rs(v) : '0') + '</text>';
    });
    hist.forEach(function (r, i) {
      var x = L + i * bw + bw * 0.15, y = Yv(r[1]);
      g += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * 0.7).toFixed(1) + '" height="' + (Yv(0) - y).toFixed(1) + '" rx="2" fill="' + (i === n - 1 ? '#144c30' : '#5f8f74') + '"><title>' + esc(r[0] + ': ' + rsF(r[1])) + '</title></rect>';
    });
    for (t = 0; t < n; t += 10) if (!t || W - Rm - (L + t * bw) > 110) g += '<text x="' + (L + t * bw + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + (t ? 'middle' : 'start') + '" font-size="14" fill="#3d4a43">' + esc(hist[t][0]) + '</text>';
    g += '<text x="' + (W - Rm) + '" y="' + (H - 8) + '" text-anchor="end" font-size="14" fill="#3d4a43">' + esc(last[0]) + '</text>';
    if (mine) {
      var ye = Yv(R24).toFixed(1);
      g += '<line x1="' + L + '" x2="' + (W - Rm) + '" y1="' + ye + '" y2="' + ye + '" stroke="#b8892b" stroke-width="2.5" stroke-dasharray="7 5"/>';
      g += '<text x="' + (L + 6) + '" y="' + (+ye - 8) + '" font-size="14" font-weight="600" fill="#6e5414">' + esc('Your rate: ' + Y.rs(R24)) + '</text>';
    }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = g;
    svg.setAttribute('aria-label', 'Bar chart of the yearly average price of gold in Mumbai from ' + first[0] + ' to ' + last[0] + (mine ? ', with your rate as a dashed line.' : '.'));
    $('gdKl').hidden = !mine;
    $('gdYl').innerHTML = 'Average in ' + esc(last[0]) + ': <b>' + esc(rsF(last[1])) + '</b>. In ' + esc(first[0]) + ': <b>' + esc(rsF(first[1])) + '</b>.';
    var ch = compare(R24, last[1]), near = Math.abs(ch.pct) < 0.5;
    $('gdVs').innerHTML = 'Compared with the ' + esc(last[0]) + ' average (' + esc(rsF(last[1])) + '): ' + (mine ? 'your 24K rate' : exN(false) + ' of ' + esc(exWhen())) +
      (near ? ' is about the same.' : ' is <b>' + esc(rsF(Math.abs(ch.diff))) + ' ' + (ch.diff > 0 ? 'higher' : 'lower') + '</b>, about ' + Math.abs(ch.pct).toFixed(0) + '%.');
    $('gdTab').innerHTML = '<tr><th>Year</th><th class="n">&#8377; per 10 g</th></tr>' + hist.slice().reverse().map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="n">' + esc(f2.format(r[1])) + '</td></tr>'; }).join('');
  }

  function all() { rate(); top(); waterfall(); calc(); years(); save(); }
  function wire() {
    load(); press($('gdRk'), st.rk); press($('gdRu'), st.ru); press($('gdPur'), st.k); press($('gdMk'), st.mode); press($('gdQu'), st.qu); unit();
    $('gdRk').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || +b.dataset.v === st.rk) return; st.rk = +b.dataset.v; press(this, st.rk); if (dec(elR)) rd = today(); all(); });
    $('gdRu').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || +b.dataset.v === st.ru) return; st.ru = +b.dataset.v; press(this, st.ru); if (dec(elR)) rd = today(); all(); });
    $('gdPur').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.k = +b.dataset.v; press(this, st.k); T('gold_calc', { field: 'k' + st.k }); calc(); save(); });
    $('gdMk').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.dataset.v === st.mode) return; st.mode = b.dataset.v; press(this, st.mode);
      elM.value = st.mode === 'pct' ? '10' : ''; unit(); T('gold_calc', { field: 'making_' + st.mode }); calc(); save();
    });
    $('gdQu').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.qu = +b.dataset.v; press(this, st.qu); calc(); save(); });
    var tm, tr;
    function later(k) { return function () { once(k, 'gold_calc', { field: k }); clearTimeout(tm); tm = setTimeout(function () { calc(); save(); }, 300); }; }
    elW.addEventListener('input', later('weight')); elM.addEventListener('input', later('making'));
    rupee(elQ, later('quote'));
    rupee(elR, function () { rd = dec(elR) ? today() : ''; clearTimeout(tr); tr = setTimeout(all, 300); });
    var rt; root.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(years, 200); });
  }

  function siteUrl(path) { var s = document.querySelector('script[src*="/js/gold.js"]'); var b = s ? s.src.replace(/js\/gold\.js.*$/, '') : '/'; return b + path; }
  wire(); all();
  if (!root.fetch) return;
  root.fetch(siteUrl('data/gold.json'), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(null, function () { return null; }).then(function (j) {
      if (valid(j)) {
        D = j;
        var h = j.history && j.history.rbiYearly;
        if (h && h.length > 5 && h.every(function (r) { return r && typeof r[0] === 'string' && ok(r[1]); })) hist = h;
        all();
      }
      return root.fetch('/api/gold').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (g) {
        if (!g || !g.ok || !ok(g.rate24Per10g) || g.rate24Per10g < LO) return;
        LV = g; D.example = { date: today(), rate24Per10g: g.rate24Per10g }; T('gold_live', { ok: 1 }); all();
      }, function () { T('gold_live', { ok: 0 }); });
    });
})(typeof window !== 'undefined' ? window : this);

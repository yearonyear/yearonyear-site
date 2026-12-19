/* Year on Year: the home page pictures. Data: js/data.js (NSE Indices, RBI).
   1. What ₹1 lakh put away in 2000 became, as cash, a bank FD, gold or Nifty 50 shares.
      "On paper" shows the rupees a passbook or statement would show. "What it buys" takes out
      price rises (CPI-IW), so it shows the same money in 2000's buying power.
   2. A ₹100 note that shrinks as prices rise, 2000 to 2025. */
(function () {
  var Y = window.Y, D = window.YOY_DATA; if (!Y || !D) return;
  var mk = Y.mk, rs = Y.rs, reduce = Y.reduce, NY = D.eq.length, END = D.y0 + NY - 1;
  var S = [{ k: 'eq', t: 'Nifty 50 shares', c: '#1d6b45', w: 3.2 }, { k: 'gold', t: 'Gold', c: '#c8962e', w: 2.6 }, { k: 'fd', t: 'Bank FD', c: '#2f6f9f', w: 2.6 }, { k: 'cash', t: 'Cash at home', c: '#c0492f', w: 2.4 }];
  /* nominal values, and the price level, at each year end */
  var N = {}, P = [1]; S.forEach(function (s) { N[s.k] = [100000]; });
  var g = { eq: 1, gold: 1, fd: 1, cash: 1 }, p = 1;
  for (var i = 0; i < NY; i++) {
    g.eq *= 1 + D.eq[i]; g.gold *= 1 + D.gold[i]; g.fd *= 1 + D.fd[i]; p *= 1 + D.cpi[i]; P.push(p);
    S.forEach(function (s) { N[s.k].push(100000 * g[s.k]); });
  }
  var PX = P[NY];
  document.querySelectorAll('[data-rate=cpiX]').forEach(function (el) { el.textContent = PX.toFixed(1); });

  /* ---------- 1. the chart ---------- */
  var fig = document.getElementById('hFig'), box = document.getElementById('hChart');
  if (fig && box) (function () {
    var F = window.yoyFit ? yoyFit(box, 460, 300) : [460, 300], W = F[0], H = F[1], L = 40, Rm = W < 400 ? 100 : 118, Tp = 16, Bm = 28, pw = W - L - Rm, ph = H - Tp - Bm;
    var X = function (k) { return L + k / NY * pw; };
    var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    var grid = mk('g', {}, svg), lines = mk('g', {}, svg), labs = mk('g', {}, svg), hov = mk('g', { opacity: 0 }, svg);
    var a = mk('text', { x: L, y: H - 6, 'font-size': 11, fill: '#6b776f' }, svg); a.textContent = D.y0;
    var b = mk('text', { x: L + pw, y: H - 6, 'font-size': 11, fill: '#6b776f', 'text-anchor': 'end' }, svg); b.textContent = END;
    var paths = {}, lab = {};
    S.forEach(function (s) {
      paths[s.k] = mk('path', { fill: 'none', stroke: s.c, 'stroke-width': s.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, lines);
      var gl = mk('g', {}, labs);
      var t1 = mk('text', { x: L + pw + 10, 'font-size': 13, 'font-weight': 700, fill: s.c }, gl);
      var t2 = mk('text', { x: L + pw + 10, 'font-size': 11, fill: '#56645d' }, gl); t2.textContent = s.t;
      lab[s.k] = { v: t1, n: t2 };
    });
    var vline = mk('line', { y1: Tp, y2: Tp + ph, stroke: '#1d2a24', 'stroke-opacity': .25, 'stroke-dasharray': '2 4' }, hov);
    var dots = {}; S.forEach(function (s) { dots[s.k] = mk('circle', { r: 4.5, fill: '#fff', stroke: s.c, 'stroke-width': 2.4 }, hov); });
    box.appendChild(svg);
    var read = document.createElement('p'); read.className = 'hread'; box.appendChild(read);

    var t = 0, cur = null;                       /* t: 0 = on paper, 1 = what it buys */
    function val(k, i) { return N[k][i] / Math.pow(P[i], t); }
    function top() { return 3000000 * Math.pow(700000 / 3000000, t); }
    function step(tp) { return tp > 1800000 ? 1000000 : tp > 900000 ? 500000 : 200000; }
    function Yy(v) { return Tp + (1 - v / top()) * ph; }
    function draw() {
      while (grid.firstChild) grid.removeChild(grid.firstChild);
      var tp = top(), st = step(tp);
      for (var v = 0; v <= tp + 1; v += st) {
        var y = Yy(v);
        mk('line', { x1: L, x2: L + pw, y1: y, y2: y, stroke: v === 0 ? '#d9cfb3' : '#efe8d6' }, grid);
        var tx = mk('text', { x: L - 6, y: y + 4, 'font-size': 10.5, fill: '#8a948e', 'text-anchor': 'end' }, grid);
        tx.textContent = v === 0 ? '0' : '₹' + (v / 100000) + 'L';
      }
      var ends = [];
      S.forEach(function (s) {
        var d = ''; for (var i = 0; i <= NY; i++) d += (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Yy(val(s.k, i)).toFixed(1);
        paths[s.k].setAttribute('d', d);
        lab[s.k].v.textContent = rs(val(s.k, NY));
        ends.push({ k: s.k, y: Yy(val(s.k, NY)) });
      });
      ends.sort(function (x, y) { return x.y - y.y; });
      if (ends[0].y < Tp + 6) ends[0].y = Tp + 6;
      for (var j = 1; j < ends.length; j++) { if (ends[j].y - ends[j - 1].y < 30) ends[j].y = ends[j - 1].y + 30; }
      var over = ends[ends.length - 1].y + 16 - (H - 4); if (over > 0) ends.forEach(function (e) { e.y -= over; });
      ends.forEach(function (e) { lab[e.k].v.setAttribute('y', e.y); lab[e.k].n.setAttribute('y', e.y + 13); });
      if (cur != null) hover(cur);
    }
    function hover(i) {
      cur = i; var x = X(i); vline.setAttribute('x1', x); vline.setAttribute('x2', x);
      S.forEach(function (s) { dots[s.k].setAttribute('cx', x); dots[s.k].setAttribute('cy', Yy(val(s.k, i))); });
      read.innerHTML = '<b>' + (i === 0 ? 'Start of ' + D.y0 : 'End of ' + (D.y0 + i - 1)) + '</b>' + S.map(function (s) { return '<span style="color:' + s.c + '">' + s.t.replace('Nifty 50 ', '').replace(' at home', '') + ' ' + rs(val(s.k, i)) + '</span>'; }).join('');
    }
    svg.addEventListener('pointermove', function (e) {
      var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      var i = Math.max(0, Math.min(NY, Math.round((x - L) / pw * NY))); hov.setAttribute('opacity', 1); hover(i);
    });
    svg.addEventListener('pointerleave', function () { hov.setAttribute('opacity', 0); cur = null; read.innerHTML = 'Each line starts at \u20b91 lakh in 2000.'; });
    read.innerHTML = 'Each line starts at \u20b91 lakh in 2000.';

    var say = document.getElementById('hSay'), capT = document.getElementById('hCapT'), btns = fig.querySelectorAll('.seg2 button');
    function words() {
      var fd = N.fd[NY];
      if (t < .5) {
        capT.textContent = 'What it shows at the end of ' + END + ':';
        say.innerHTML = 'On paper, a bank FD turned it into <b>' + rs(fd) + '</b> and Nifty 50 shares into <b>' + rs(N.eq[NY]) + '</b>. Now tap <b>What it buys</b>.';
      } else {
        capT.textContent = 'What it buys at the end of ' + END + ':';
        say.innerHTML = 'Prices rose ' + PX.toFixed(1) + ' times. So the FD’s ' + rs(fd) + ' buys what <b>' + rs(fd / PX) + '</b> bought in ' + D.y0 + ', and cash at home lost about ' + Math.round((1 - 1 / PX) * 100) + '% of what it could buy.';
      }
    }
    svg.setAttribute('aria-label', '₹1 lakh put away in ' + D.y0 + ', value at the end of ' + END + '. On paper: shares ' + rs(N.eq[NY]) + ', gold ' + rs(N.gold[NY]) + ', bank FD ' + rs(N.fd[NY]) + ', cash ' + rs(N.cash[NY]) + '. In ' + D.y0 + ' buying power: shares ' + rs(N.eq[NY] / PX) + ', gold ' + rs(N.gold[NY] / PX) + ', bank FD ' + rs(N.fd[NY] / PX) + ', cash ' + rs(N.cash[NY] / PX) + '.');
    function go(m) {
      btns.forEach(function (bt) { bt.setAttribute('aria-pressed', String(+bt.dataset.m === m)); });
      fig.classList.remove('nudge');
      var from = t, to = m; if (from === to) return;
      if (reduce) { t = to; draw(); words(); return; }
      var t0 = null; cancelAnimationFrame(go.r); clearTimeout(go.w);
      go.r = requestAnimationFrame(function f(ts) { if (!t0) t0 = ts; var q = Math.min(1, (ts - t0) / 1600), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        t = from + (to - from) * e; draw(); if (q < 1) go.r = requestAnimationFrame(f); else { t = to; draw(); words(); } });
      go.w = setTimeout(words, 800);
    }
    btns.forEach(function (bt) { bt.addEventListener('click', function () { go(+bt.dataset.m); Y.T('home_mode', { m: bt.dataset.m === '1' ? 'buys' : 'paper' }); }); });
    draw(); words();
    /* guess first, then the lines draw: guessing before seeing makes the answer stick */
    var gbox = document.getElementById('hGuess'), res = document.getElementById('hRes'), shown = false;
    fig.classList.add('guessing');
    function reveal(pick) {
      if (shown) return; shown = true; fig.classList.remove('guessing'); if (gbox) gbox.hidden = true;
      if (pick && res) {
        var rank = S.slice().sort(function (x, y) { return N[y.k][NY] - N[x.k][NY]; }), best = rank[0], second = rank[1];
        var lc = function (k) { return { cash: 'cash at home', fd: 'a bank FD', gold: 'gold', eq: 'Nifty 50 shares' }[k]; };
        res.innerHTML = pick === best.k ? 'Good guess. ' + best.t + ' grew the most, to <b>' + rs(N[best.k][NY]) + '</b>, with ' + lc(second.k) + ' close behind at ' + rs(N[second.k][NY]) + '.'
          : 'You picked ' + lc(pick) + ', which reached <b>' + rs(N[pick][NY]) + '</b>. ' + best.t + ' grew the most, to <b>' + rs(N[best.k][NY]) + '</b>. A wrong guess is fine: it is how this sticks.';
        res.hidden = false;
      }
      draw0();
    }
    if (gbox) {
      gbox.querySelectorAll('[data-k]').forEach(function (bt) { bt.addEventListener('click', function () { reveal(bt.dataset.k); }); });
      gbox.querySelector('.gskip').addEventListener('click', function () { reveal(null); });
    }
    if (reduce) return;
    var len = 1400;
    S.forEach(function (s, n) { var pth = paths[s.k]; pth.style.strokeDasharray = len; pth.style.strokeDashoffset = len; pth.style.transition = 'stroke-dashoffset 2.4s cubic-bezier(.22,.61,.36,1) ' + (n * 200) + 'ms'; });
    labs.style.opacity = 0; labs.style.transition = 'opacity .9s ease 2.1s';
    function draw0() {
      if (reduce) return;
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        S.forEach(function (s) { paths[s.k].style.strokeDashoffset = 0; }); labs.style.opacity = 1;
        setTimeout(function () { S.forEach(function (s) { paths[s.k].style.strokeDasharray = 'none'; paths[s.k].style.transition = 'none'; }); if (t === 0) fig.classList.add('nudge'); }, 3200);
      }); });
    }
  })();

  /* ---------- 2. the ₹100 note ---------- */
  /* ---------- 3. the opening: "Not one year. Year on year." ----------
     A gold line grows from left to right while the number above it counts up, year by year.
     ₹2,000 a month: ₹24,000 a year, each year's amount counted as if added mid-year (half that year's return).
     ₹1 lakh once: put away at the start of 2000. Both kept in the Nifty 50 Total Return Index, before tax.
     The dashed line is what was put in, so the gap between the two lines is what growth added. */
  var art = document.getElementById('yoyArt');
  if (art) (function () {
    var SIP = [0], PUT = [0], ONE = N.eq, ONEPUT = [], i, run = 0, mode = 'sip';
    for (i = 0; i < NY; i++) { SIP.push(SIP[i] * (1 + D.eq[i]) + 24000 * Math.sqrt(1 + D.eq[i])); PUT.push(24000 * (i + 1)); }
    for (i = 0; i <= NY; i++) ONEPUT.push(100000);
    var now = document.getElementById('yoyNow'), yr = document.getElementById('yoyYr'), lead = document.getElementById('yoyA');
    var TXT = { sip: '₹2,000 a month (about ₹66 a day) from 2000 became', once: '₹1 lakh put away once in 2000 became' };
    function say(m, val, put, k, end) {
      if (now) now.textContent = rs(val);
      if (!yr) return;
      if (m === 'sip') yr.textContent = end ? 'by the end of ' + END + '. You put in ' + rs(put) + ' of your own.' : 'in ' + k + '. Put in so far: ' + rs(put) + '.';
      else yr.textContent = end ? 'by the end of ' + END + ', from one ₹1 lakh.' : 'in ' + k + '.';
    }
    function draw(anim) {
      var my = ++run, W = art.clientWidth, H = art.clientHeight;
      if (H < 50) { art.style.height = (W < 600 ? 200 : 280) + 'px'; H = art.clientHeight; }
      if (W < 50 || H < 50) { if ((draw.n = (draw.n || 0) + 1) < 20) setTimeout(function () { if (my === run) draw(false); }, 400); return; }
      var v = mode === 'sip' ? SIP : ONE, put = mode === 'sip' ? PUT : ONEPUT;
      if (lead) lead.textContent = TXT[mode];
      art.textContent = '';
      var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' });
      var pad = Math.max(16, W * .04), bw = (W - 2 * pad) / NY, base = H * .88, mx = 0;
      for (i = 0; i < NY; i++) mx = Math.max(mx, Math.abs(D.eq[i]));
      var up = (H * .15) / mx, bars = mk('g', {}, svg);
      for (i = 0; i < NY; i++) {
        var r = D.eq[i], h = Math.max(2, Math.abs(r) * up), x = pad + i * bw + bw * .2;
        mk('rect', { x: x.toFixed(1), y: (r >= 0 ? base - h : base).toFixed(1), width: (bw * .6).toFixed(1), height: h.toFixed(1), rx: Math.min(3, bw * .1).toFixed(1), fill: r >= 0 ? '#dfe9e2' : '#f1d9cf' }, bars);
      }
      mk('line', { x1: pad, x2: W - pad, y1: base, y2: base, stroke: '#e3d9c6', 'stroke-width': 1 }, svg);
      var top = v[NY], X = function (k) { return pad + k * bw; }, Yv = function (q) { return H * .74 - q / top * H * .68; };
      var d = '', dp = '', area = '';
      for (i = 0; i <= NY; i++) { d += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Yv(v[i]).toFixed(1); dp += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Yv(put[i]).toFixed(1); }
      area = d; for (i = NY; i >= 0; i--) area += 'L' + X(i).toFixed(1) + ' ' + Yv(Math.min(put[i], v[i])).toFixed(1); area += 'Z';
      var cid = 'yc' + my, clip = mk('clipPath', { id: cid }, mk('defs', {}, svg)), cr = mk('rect', { x: 0, y: 0, width: anim ? 0 : W, height: H }, clip);
      var gg = mk('g', { 'clip-path': 'url(#' + cid + ')' }, svg);
      mk('path', { d: area, fill: '#e9c977', opacity: .22 }, gg);
      mk('path', { d: dp, fill: 'none', stroke: '#9a8f78', 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: .8 }, gg);
      mk('path', { d: d, fill: 'none', stroke: '#b8892b', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gg);
      var dot = mk('circle', { cx: X(NY), cy: Yv(v[NY]), r: 5.5, fill: '#b8892b' }, svg);
      art.appendChild(svg);
      if (!anim) { dot.style.opacity = 1; say(mode, v[NY], put[NY], END, true); return; }
      bars.style.opacity = 0; dot.style.opacity = 0; dot.style.transition = 'opacity .8s ease';
      bars.getBoundingClientRect(); bars.style.transition = 'opacity 1.6s ease'; bars.style.opacity = 1;
      var t0 = null, ms = 5600, wait = 500;
      say(mode, v[0] || put[1] / 2, put[0], D.y0, false);
      requestAnimationFrame(function f(ts) {
        if (my !== run) return;
        if (!t0) t0 = ts;
        var q = Math.max(0, Math.min(1, (ts - t0 - wait) / ms)), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, xk = e * NY;
        cr.setAttribute('width', (X(xk) + 3).toFixed(1));
        var k = Math.min(NY - 1, Math.floor(xk)), fr = xk - k, a = v[k], b2 = v[k + 1];
        var val = a > 0 ? a * Math.pow(b2 / a, fr) : b2 * fr, pv = put[k] + (put[k + 1] - put[k]) * fr;
        if (q < 1) { say(mode, val, pv, D.y0 + k, false); requestAnimationFrame(f); }
        else { dot.style.opacity = 1; say(mode, v[NY], put[NY], END, true); }
      });
    }
    document.querySelectorAll('.yoy-m button').forEach(function (bt) {
      bt.addEventListener('click', function () {
        if (bt.dataset.m === mode) return; mode = bt.dataset.m;
        document.querySelectorAll('.yoy-m button').forEach(function (o) { o.setAttribute('aria-pressed', o === bt ? 'true' : 'false'); });
        draw(!reduce);
      });
    });
    if (reduce) draw(false); else Y.onView(art, function () { draw(true); }, .1);
    var t, w0 = innerWidth;
    addEventListener('resize', function () { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(function () { draw(false); }, 250); });
  })();

  var vis = document.getElementById('noteVis'), note = document.getElementById('rNote'), nv = document.getElementById('nVal'), ny = document.getElementById('nYear'), buys = document.getElementById('nBuys');
  if (vis && note) {
    if (buys) buys.textContent = '₹' + Math.round(100 / PX);
    var show = function (v, yr) { note.style.transform = 'scale(' + Math.sqrt(1 / v).toFixed(4) + ')'; nv.textContent = Math.round(100 / v); ny.textContent = yr; };
    if (reduce) { show(PX, END); vis.classList.add('done'); return; }
    show(1, D.y0);
    Y.onView(vis, function () {
      var t0 = null, ms = 4200;
      requestAnimationFrame(function f(ts) { if (!t0) t0 = ts; var q = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - q, 2), x = e * NY, i = Math.min(NY - 1, Math.floor(x)), fr = x - i;
        var v = P[i] * Math.pow(P[i + 1] / P[i], fr);
        show(v, D.y0 + Math.min(NY - 1, Math.floor(x)));
        if (q < 1) requestAnimationFrame(f); else { show(PX, END); vis.classList.add('done'); } });
    }, .45);
  }
})();
/* 100 dots: n of them filled, filled one by one when the card comes into view */
(function () {
  var d = document, boxes = d.querySelectorAll('.dots100'); if (!boxes.length) return;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  boxes.forEach(function (b) {
    var n = +b.dataset.on || 0, h = '';
    for (var i = 0; i < 100; i++) h += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    b.innerHTML = h;
    if (reduce || !('IntersectionObserver' in window)) { b.classList.add('lit'); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { b.classList.add('lit'); io.disconnect(); } }); }, { threshold: .4 });
    io.observe(b);
  });
})();

/* Year on Year: the home page picture. What ₹1 lakh put away in 2000 is worth today, in today's rupees,
   kept as cash, in a bank FD, in gold or in Nifty 50 shares. Drawn once, slowly. Data: js/data.js. */
(function () {
  var Y = window.Y, D = window.YOY_DATA, box = document.getElementById('hChart'); if (!Y || !D || !box) return;
  var mk = Y.mk, rs = Y.rs, reduce = Y.reduce, NY = D.eq.length;
  var S = [{ k: 'eq', t: 'Nifty 50 shares', c: '#144c30' }, { k: 'gold', t: 'Gold', c: '#b8892b' }, { k: 'fd', t: 'Bank FD', c: '#5c8f74' }, { k: 'cash', t: 'Cash at home', c: '#b4442f' }];
  var ser = {}; S.forEach(function (s) { ser[s.k] = [100000]; });
  var g = { eq: 1, gold: 1, fd: 1, cash: 1 }, p = 1;
  for (var i = 0; i < NY; i++) {
    g.eq *= 1 + D.eq[i]; g.gold *= 1 + D.gold[i]; g.fd *= 1 + D.fd[i]; p *= 1 + D.cpi[i];
    S.forEach(function (s) { ser[s.k].push(100000 * g[s.k] / p); });
  }
  var W = 440, H = 300, L = 14, Rm = 112, Tp = 18, Bm = 30, top = 700000;
  var X = function (k) { return L + k / NY * (W - L - Rm); }, Yy = function (v) { return Tp + (1 - v / top) * (H - Tp - Bm); };
  var svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': '₹1 lakh put away in 2000, worth today in today\'s rupees: shares ' + rs(ser.eq[NY]) + ', gold ' + rs(ser.gold[NY]) + ', bank FD ' + rs(ser.fd[NY]) + ', cash at home ' + rs(ser.cash[NY]) + '.' });
  mk('line', { x1: L, x2: W - Rm, y1: Yy(100000), y2: Yy(100000), stroke: '#d9cfb3', 'stroke-dasharray': '3 5' }, svg);
  var st = mk('text', { x: L, y: Yy(100000) - 8, 'font-size': 11, fill: '#56645d' }, svg); st.textContent = '₹1 lakh in 2000';
  var a = mk('text', { x: L, y: H - 8, 'font-size': 11, fill: '#56645d' }, svg); a.textContent = D.y0;
  var b = mk('text', { x: W - Rm, y: H - 8, 'font-size': 11, fill: '#56645d', 'text-anchor': 'end' }, svg); b.textContent = D.y0 + NY - 1;
  var ends = S.map(function (s) { return { s: s, y: Yy(ser[s.k][NY]) }; }).sort(function (x, y) { return x.y - y.y; });
  for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 30) ends[k].y = ends[k - 1].y + 30;
  var paths = [], labels = [];
  S.forEach(function (s, n) {
    var pth = mk('path', { d: 'M' + ser[s.k].map(function (v, k) { return X(k) + ',' + Yy(v); }).join('L'), fill: 'none', stroke: s.c, 'stroke-width': s.k === 'eq' ? 3 : 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    var e = ends.filter(function (x) { return x.s === s; })[0], gL = mk('g', { class: 'hlab' }, svg);
    var t1 = mk('text', { x: W - Rm + 10, y: e.y - 1, 'font-size': 12, 'font-weight': 700, fill: s.c }, gL); t1.textContent = rs(ser[s.k][NY]);
    var t2 = mk('text', { x: W - Rm + 10, y: e.y + 13, 'font-size': 11, fill: '#56645d' }, gL); t2.textContent = s.t;
    paths.push(pth); labels.push(gL);
  });
  box.appendChild(svg);
  if (reduce) return;
  paths.forEach(function (pth, n) { var len = pth.getTotalLength ? pth.getTotalLength() || 900 : 900; pth.style.strokeDasharray = len; pth.style.strokeDashoffset = len; pth.style.transition = 'stroke-dashoffset 2.6s cubic-bezier(.22,.61,.36,1) ' + (n * 220) + 'ms'; });
  labels.forEach(function (gL, n) { gL.style.opacity = 0; gL.style.transition = 'opacity .9s ease ' + (2200 + n * 220) + 'ms'; });
  Y.onView(box, function () { requestAnimationFrame(function () { requestAnimationFrame(function () { paths.forEach(function (p) { p.style.strokeDashoffset = 0; }); labels.forEach(function (l) { l.style.opacity = 1; }); }); }); }, .2);
})();

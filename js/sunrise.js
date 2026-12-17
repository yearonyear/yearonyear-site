/* Year on Year: a morning sunrise behind the home page opening.
   It starts just before dawn: a cool lilac sky, misty hills and thin clouds. The sun comes up from behind
   the hills deep orange, turns golden as it climbs, the sky warms to morning, the mist thins, the clouds
   catch the light and soft beams slowly open out. It plays once (about fifteen seconds) and then stays
   still. People who ask their device for less motion see the finished morning straight away.
   Only opacity and transform are animated, so it stays light on phones. */
(function () {
  var sec = document.querySelector('.yoy-top'), seg = sec && sec.querySelector('.yoy-m');
  if (!sec || !seg || !document.createElementNS) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var box = document.createElement('div'); box.className = 'sunrise'; box.setAttribute('aria-hidden', 'true');
  sec.insertBefore(box, sec.firstChild);
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function grad(defs, kind, id, list, a) {
    var g = el(kind, a || (kind === 'linearGradient' ? { x1: 0, y1: 0, x2: 0, y2: 1 } : {}), defs); g.id = id;
    list.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }, g); });
    return 'url(#' + id + ')';
  }
  function rect(W, hz, fill, p) { return el('rect', { x: 0, y: 0, width: W, height: hz + 2, fill: fill }, p); }
  // A smooth ridge line across the width. Same shape every time for the same width.
  function ridge(W, H, base, amp, k) {
    var pts = [], n = 18, i;
    for (i = 0; i <= n; i++) {
      var t = i / n;
      pts.push([W * t, base - amp * (.55 + .25 * Math.sin(t * 9.1 + k) + .2 * Math.sin(t * 23.7 + k * 2.3))]);
    }
    var d = 'M0 ' + pts[0][1].toFixed(1);
    for (i = 0; i < n; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ' Q' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
    }
    return d + ' L' + W + ' ' + pts[n][1].toFixed(1) + ' L' + W + ' ' + H + ' L0 ' + H + 'Z';
  }
  var played = false;
  function build() {
    var W = sec.clientWidth, top = sec.getBoundingClientRect().top;
    var hz = Math.round(seg.getBoundingClientRect().top - top - (W < 640 ? 20 : 28));
    if (W < 50 || hz < 120) return;
    var H = hz + 150, R = Math.max(34, Math.min(62, W * .045)), cx = W / 2, i;
    box.style.height = H + 'px'; box.textContent = '';
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', focusable: 'false' }, box);
    var defs = el('defs', {}, svg);

    // Sky: three skies laid over each other and crossfaded: before dawn, sunrise, morning.
    var skyDawn = rect(W, hz, grad(defs, 'linearGradient', 'srS1', [[0, '#b7c3dc', .5], [.5, '#d9c9dd', .55], [.85, '#efc6b4', .7], [1, '#f4c3a0', .8]]), svg);
    var skyRise = rect(W, hz, grad(defs, 'linearGradient', 'srS2', [[0, '#ece3e6', .3], [.5, '#f7dcc4', .55], [.85, '#f8c592', .75], [1, '#f6b27a', .85]]), svg);
    var skyDay = rect(W, hz, grad(defs, 'linearGradient', 'srS3', [[0, '#fbf9f4', 0], [.45, '#fcf1dc', .45], [.85, '#f9e2b4', .6], [1, '#f7d89c', .7]]), svg);

    // Glow along the horizon around where the sun comes up: orange first, then pale gold.
    var gx = W * .75, gy = Math.min(hz * .7, 160);
    var glowO = el('ellipse', { cx: cx, cy: hz, rx: gx, ry: gy, fill: grad(defs, 'radialGradient', 'srG1', [[0, '#f59a55', .55], [.45, '#f7b27c', .25], [1, '#f8c79e', 0]]) }, svg);
    var glowY = el('ellipse', { cx: cx, cy: hz, rx: gx, ry: gy, fill: grad(defs, 'radialGradient', 'srG2', [[0, '#fbd27e', .55], [.45, '#fbe0a6', .22], [1, '#fbe9c2', 0]]) }, svg);

    // Thin clouds, cool grey-lilac at first, lit gold from below as the sun climbs.
    var cg = el('g', {}, svg), cl = [], cc = [];
    var cCool = grad(defs, 'radialGradient', 'srC1', [[0, '#d6c6d8', .7], [1, '#d6c6d8', 0]]);
    var cLit = grad(defs, 'radialGradient', 'srC2', [[0, '#fff2d8', .8], [.6, '#fde6bd', .35], [1, '#fde6bd', 0]]);
    [[-.3, .24, .22, 7], [.3, .34, .24, 8], [.38, .14, .16, 5]].forEach(function (c) {
      var x = cx + c[0] * W, y = hz * c[1], rx = Math.min(W * c[2], 420), ry = c[3];
      cc.push(el('ellipse', { cx: x, cy: y, rx: rx, ry: ry, fill: cCool }, cg));
      cl.push(el('ellipse', { cx: x, cy: y + 1, rx: rx, ry: ry, fill: cLit }, cg));
    });

    // The sun, its halo and the beams sit together. The beams are clipped to above the horizon.
    var clip = el('clipPath', { id: 'srClip' }, defs); el('rect', { x: 0, y: 0, width: W, height: hz + 6 }, clip);
    var up = el('g', { 'clip-path': 'url(#srClip)' }, svg);
    var g = el('g', {}, up);
    var c0 = el('g', { transform: 'translate(' + cx + ' ' + hz + ')' }, g);
    var L = Math.max(W, 900) * .8, rays = [];
    var rayFill = grad(defs, 'linearGradient', 'srR', [[0, '#f7cf7f', .3], [.5, '#f7cf7f', .09], [1, '#f7cf7f', 0]], { gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: -L });
    var widths = [.022, .034, .016, .04, .026, .018, .036, .03, .02, .038, .024, .017, .032, .028];
    for (i = 0; i < widths.length; i++) {
      var ang = -82 + 164 * (i + .5) / widths.length + 3 * Math.sin(i * 1.7), w = widths[i], len = L * (.72 + .28 * Math.abs(Math.sin(i * 2.3)));
      var rg = el('g', { opacity: (.6 + .4 * Math.abs(Math.cos(i * 1.3))).toFixed(2) }, c0);
      var p = el('polygon', { points: '0,0 ' + (-len * Math.sin(w)).toFixed(1) + ',' + (-len * Math.cos(w)).toFixed(1) + ' ' + (len * Math.sin(w)).toFixed(1) + ',' + (-len * Math.cos(w)).toFixed(1), fill: rayFill }, rg);
      rays.push([p, ang]);
    }
    var halo = el('circle', { r: R * 4.6, fill: grad(defs, 'radialGradient', 'srH', [[0, '#fcd88c', .6], [.3, '#fce2ac', .25], [1, '#fce9c4', 0]]) }, c0);
    var sunEarly = el('circle', { r: R, fill: grad(defs, 'radialGradient', 'srE', [[0, '#ffc98a', 1], [.7, '#f99a57', 1], [1, '#f2793f', 1]]) }, c0);
    var sunLate = el('circle', { r: R, fill: grad(defs, 'radialGradient', 'srL', [[0, '#fff7e2', 1], [.55, '#fde7b4', 1], [1, '#f5c56a', 1]]) }, c0);

    // Hills in three layers, paler the further away, each fading into the page below.
    var far = ridge(W, H, hz - 2, 44, 1.2), mid = ridge(W, H, hz + 8, 26, 4.1), near = ridge(W, H, hz + 18, 16, 7.3);
    function fade(id, col, a) { return grad(defs, 'linearGradient', id, [[0, col, a], [.3, col, a * .75], [.75, '#fbf9f4', 0]]); }
    el('path', { d: far, fill: fade('srF', '#dcd8e6', .8) }, svg);
    el('path', { d: mid, fill: fade('srM', '#dde2d6', .8) }, svg);
    el('path', { d: near, fill: fade('srN', '#dbe4cf', .8) }, svg);
    // The same hills in the darker colours of first light, faded out as the morning comes.
    var dusk = el('g', {}, svg);
    el('path', { d: far, fill: fade('srF2', '#b9b2cc', .6) }, dusk);
    el('path', { d: mid, fill: fade('srM2', '#b1b8bf', .6) }, dusk);
    el('path', { d: near, fill: fade('srN2', '#a9b7ab', .6) }, dusk);
    // Low mist on the hills that thins as it warms.
    var mist = el('rect', { x: 0, y: hz - 40, width: W, height: 110, fill: grad(defs, 'linearGradient', 'srMist', [[0, '#fdfbf6', 0], [.45, '#fdfbf6', .7], [1, '#fdfbf6', 0]]) }, svg);

    var rise = R * (W < 640 ? 1.5 : 1.05), from = 'translateY(' + (R * 1.15) + 'px)', to = 'translateY(' + -rise + 'px)';
    function still() {
      g.setAttribute('transform', 'translate(0 ' + -rise + ')');
      cc.concat([skyDawn, skyRise, glowO, sunEarly, dusk]).forEach(function (e) { e.setAttribute('opacity', 0); });
      mist.setAttribute('opacity', .3);
      rays.forEach(function (r) { r[0].setAttribute('transform', 'rotate(' + r[1].toFixed(2) + ')'); });
    }
    if (reduce || played || !g.animate) { still(); return; }
    played = true;
    var slow = 'cubic-bezier(.3,.1,.3,1)';
    function an(e, k, dur, delay, easing) { e.animate(k, { duration: dur, delay: delay, easing: easing || slow, fill: 'both' }); }
    // Sky: dawn, into sunrise colours, into a light morning.
    an(skyDawn, [{ opacity: 1 }, { opacity: 0 }], 6000, 800);
    an(skyRise, [{ opacity: 0 }, { opacity: 1, offset: .4 }, { opacity: 1, offset: .55 }, { opacity: 0 }], 11000, 600);
    an(skyDay, [{ opacity: 0 }, { opacity: 1 }], 7000, 5500);
    an(glowO, [{ opacity: 0 }, { opacity: 1, offset: .45 }, { opacity: 0 }], 10000, 500);
    an(glowY, [{ opacity: 0 }, { opacity: 1 }], 7000, 5000);
    // The sun climbs slowly from behind the hills, deep orange at first, golden by the end.
    an(g, [{ transform: from }, { transform: to }], 12000, 300, 'cubic-bezier(.2,.25,.35,1)');
    an(sunEarly, [{ opacity: 1 }, { opacity: 1, offset: .3 }, { opacity: 0 }], 10000, 700);
    an(sunLate, [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], 10000, 700);
    an(halo, [{ transform: 'scale(.4)', opacity: .5 }, { transform: 'scale(1)', opacity: 1 }], 11000, 1500);
    // The hills lighten and the mist thins.
    an(dusk, [{ opacity: 1 }, { opacity: 0 }], 9000, 2000);
    an(mist, [{ opacity: 1 }, { opacity: .3 }], 10000, 3000);
    // Clouds drift a little and catch the light.
    an(cg, [{ transform: 'translateX(-14px)' }, { transform: 'translateX(14px)' }], 24000, 0, 'linear');
    cl.forEach(function (c, k) { an(c, [{ opacity: 0 }, { opacity: 1 }], 6000, 3500 + k * 700); an(cc[k], [{ opacity: 1 }, { opacity: 0 }], 6000, 3500 + k * 700); });
    // Beams open out from straight above the sun and lengthen, the middle ones first, then settle.
    rays.forEach(function (r) {
      var d = Math.abs(r[1]) / 90;
      an(r[0], [
        { transform: 'rotate(0deg) scale(.1)', opacity: 0 },
        { transform: 'rotate(' + (r[1] * .3).toFixed(2) + 'deg) scale(.5)', opacity: .7, offset: .3 },
        { transform: 'rotate(' + r[1].toFixed(2) + 'deg) scale(1)', opacity: 1 }
      ], 9000, 5000 + d * 1200, 'cubic-bezier(.33,0,.2,1)');
    });
    // Preview aid: #sr=6000 holds the scene at 6 seconds, to check a moment by eye.
    var m = /[#&]sr=(\d+)/.exec(location.hash);
    if (m && box.getAnimations) box.getAnimations({ subtree: true }).forEach(function (a) { a.pause(); a.currentTime = +m[1]; });
  }
  var started = false;
  function go() { if (started) return; started = true; build(); }
  function ready() { if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 900); } else go(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  var t, w0 = innerWidth;
  addEventListener('resize', function () { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(build, 250); });
})();

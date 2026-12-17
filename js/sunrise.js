/* Year on Year: a morning sunrise behind the home page opening.
   The sky warms, the sun rises from behind a low horizon under the opening line, then soft beams appear.
   It plays once when the page opens and then stays still. People who ask their device for less motion
   see the finished morning straight away. Nothing here repeats. */
(function () {
  var sec = document.querySelector('.yoy-top'), seg = sec && sec.querySelector('.yoy-m');
  if (!sec || !seg || !document.createElementNS) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var box = document.createElement('div'); box.className = 'sunrise'; box.setAttribute('aria-hidden', 'true');
  sec.insertBefore(box, sec.firstChild);
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function stops(g, list) { list.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }, g); }); }
  var played = false;
  function build() {
    var W = sec.clientWidth, top = sec.getBoundingClientRect().top;
    var hz = Math.round(seg.getBoundingClientRect().top - top - (W < 640 ? 22 : 30));
    if (W < 50 || hz < 120) return;
    var H = hz + 140, R = Math.max(46, Math.min(86, W * .06)), cx = W / 2;
    box.style.height = H + 'px'; box.textContent = '';
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', focusable: 'false' }, box);
    var defs = el('defs', {}, svg);
    var sky = el('linearGradient', { id: 'srSky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    stops(sky, [[0, '#fbf9f4', 0], [.5, '#fbeed3', .5], [1, '#f8dca4', .65]]);
    var dawn = el('linearGradient', { id: 'srDawn', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    stops(dawn, [[0, '#eeeaf1', 0], [1, '#e7e1ee', .7]]);
    var sun = el('radialGradient', { id: 'srSun' }, defs);
    stops(sun, [[0, '#fffaf0', 1], [.6, '#fde7b0', 1], [1, '#f6cf7c', 1]]);
    var halo = el('radialGradient', { id: 'srHalo' }, defs);
    stops(halo, [[0, '#fbd98f', .55], [.35, '#fbe2a8', .22], [1, '#fbe9c2', 0]]);
    var ray = el('linearGradient', { id: 'srRay', gradientUnits: 'userSpaceOnUse', x1: cx, y1: hz, x2: cx, y2: hz - W * .55 }, defs);
    stops(ray, [[0, '#f4c96f', .2], [.7, '#f4c96f', .05], [1, '#f4c96f', 0]]);
    var land = el('linearGradient', { id: 'srLand', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    stops(land, [[0, '#e6ead8', .55], [.6, '#f3f1e4', .25], [1, '#fbf9f4', 0]]);
    var clip = el('clipPath', { id: 'srClip' }, defs); el('rect', { x: 0, y: 0, width: W, height: hz }, clip);
    var skyR = el('rect', { x: 0, y: 0, width: W, height: hz + 1, fill: 'url(#srSky)' }, svg);
    var dawnR = el('rect', { x: 0, y: 0, width: W, height: hz + 1, fill: 'url(#srDawn)' }, svg);
    var up = el('g', { 'clip-path': 'url(#srClip)' }, svg);
    var g = el('g', {}, up);
    var beams = el('g', {}, g), n = 15, L = Math.max(W, 900) * .75, i, a, w = .03;
    for (i = 0; i < n; i++) {
      a = Math.PI * (i + .5) / n;
      var x1 = cx + Math.cos(a - w) * L, y1 = hz - Math.sin(a - w) * L, x2 = cx + Math.cos(a + w) * L, y2 = hz - Math.sin(a + w) * L;
      el('polygon', { points: cx + ',' + hz + ' ' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' ' + x2.toFixed(1) + ',' + y2.toFixed(1), fill: 'url(#srRay)' }, beams);
    }
    el('circle', { cx: cx, cy: hz, r: R * 4.2, fill: 'url(#srHalo)' }, g);
    el('circle', { cx: cx, cy: hz, r: R, fill: 'url(#srSun)' }, g);
    // low hills on the horizon, and the ground fading back into the page
    var hill = 'M0 ' + (hz + 4);
    for (i = 0; i <= 12; i++) { var x = W * i / 12; hill += ' Q' + (x - W / 24).toFixed(1) + ' ' + (hz - (i % 2 ? 14 : 6) - (Math.abs(i - 6) < 3 ? 0 : 8)) + ' ' + x.toFixed(1) + ' ' + (hz - 2); }
    hill += ' L' + W + ' ' + H + ' L0 ' + H + 'Z';
    el('path', { d: hill, fill: 'url(#srLand)' }, svg);
    el('line', { x1: 0, x2: W, y1: hz, y2: hz, stroke: '#ead9b6', 'stroke-width': 1, opacity: .6 }, svg);
    var rise = R * .5, from = 'translateY(' + (R * 1.25 + rise) + 'px)', to = 'translateY(' + -rise + 'px)';
    if (reduce || played || !g.animate) {
      g.setAttribute('transform', 'translate(0 ' + -rise + ')'); dawnR.setAttribute('opacity', 0); return;
    }
    played = true;
    var ease = 'cubic-bezier(.22,.61,.36,1)';
    g.animate([{ transform: from }, { transform: to }], { duration: 5200, delay: 200, easing: ease, fill: 'both' });
    beams.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 2600, delay: 3000, easing: 'ease-out', fill: 'both' });
    skyR.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 5200, delay: 200, easing: ease, fill: 'both' });
    dawnR.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 4600, delay: 400, easing: ease, fill: 'both' });
  }
  var started = false;
  function go() { if (started) return; started = true; build(); }
  function ready() { if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 900); } else go(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  var t, w0 = innerWidth;
  addEventListener('resize', function () { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(build, 250); });
})();

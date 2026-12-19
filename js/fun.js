/* Year on Year: small moments of fun, shared by the games.
   burst(el, big): a short shower of gold and green flecks from an element, for a good answer. Off for reduced motion.
   count(el, to, fmt, ms): a number that counts up.
   badge(key): one of six badges, kept only in this browser (localStorage). A calm note says which one is next.
   No sound, no faces. Nothing leaves the browser. */
(function () {
  var w = window, d = document, still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COL = ['#b8892b', '#e3c47e', '#1f6b45', '#144c30', '#f4e3b5'];
  function burst(el, big) {
    if (still || !el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + Math.min(r.height / 2, 40);
    var c = d.createElement('canvas'), dpr = Math.min(2, w.devicePixelRatio || 1), W = w.innerWidth, H = w.innerHeight;
    c.width = W * dpr; c.height = H * dpr; c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    d.body.appendChild(c); var x = c.getContext('2d'); x.scale(dpr, dpr);
    var n = big ? 70 : 34, P = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.5, s = (big ? 5 : 3.6) + Math.random() * (big ? 6 : 4);
      P.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 2 + Math.random() * 3.5, c: COL[i % COL.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .3, sq: Math.random() < .5 });
    }
    var t0 = null, dur = big ? 1900 : 1400;
    function f(t) {
      if (!t0) t0 = t; var k = (t - t0) / dur; x.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.vy += .16; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        x.globalAlpha = Math.max(0, 1 - k * k); x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
        if (p.sq) x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { x.beginPath(); x.arc(0, 0, p.r * .8, 0, 7); x.fill(); }
        x.restore();
      });
      if (k < 1) requestAnimationFrame(f); else c.remove();
    }
    requestAnimationFrame(f);
  }
  function count(el, to, fmt, ms) {
    fmt = fmt || function (v) { return Math.round(v); };
    if (still || !el) { if (el) el.textContent = fmt(to); return; }
    var t0 = null; ms = ms || 900;
    function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  var B = [
    { k: 'then', t: 'Price detective', href: '/then-now/', go: 'Then vs now' },
    { k: 'myths', t: 'Myth buster', href: '/myths/', go: 'Myth or fact' },
    { k: 'guess', t: 'Line reader', href: '/guess/', go: 'Guess the line' },
    { k: 'tm', t: 'Time traveller', href: '/time-machine/', go: 'the money time machine' },
    { k: 'puzzles', t: 'Puzzle solver', href: '/puzzles/', go: 'three money puzzles' },
    { k: 'safe', t: 'Scam spotter', href: '/safe/', go: 'the scam check' }
  ];
  function have() { try { return JSON.parse(localStorage.getItem('yoyBadges') || '{}') || {}; } catch (e) { return {}; } }
  function badge(key) {
    var h = have(); if (h[key]) return; h[key] = 1;
    try { localStorage.setItem('yoyBadges', JSON.stringify(h)); } catch (e) { return; }
    var b = B.filter(function (x) { return x.k === key; })[0]; if (!b) return;
    var got = B.filter(function (x) { return h[x.k]; }).length, next = B.filter(function (x) { return !h[x.k]; })[0];
    try { if (w.yoyTrack) yoyTrack('badge', { k: key, n: got }); } catch (e) {}
    css();
    var t = d.createElement('div'); t.className = 'yfun-toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span class="yb" aria-hidden="true">' + B.map(function (x) { return '<i class="' + (h[x.k] ? 'on' : '') + '"></i>'; }).join('') + '</span>' +
      '<span class="yt"><b>Badge: ' + b.t + '</b> ' + got + ' of ' + B.length + (next ? '. Next: <a href="' + next.href + '">' + next.go + '</a>' : '. You have them all.') + '</span>' +
      '<button type="button" aria-label="Close">&times;</button>';
    d.body.appendChild(t);
    setTimeout(function () { t.classList.add('in'); }, 60);
    function bye() { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 500); }
    t.querySelector('button').addEventListener('click', bye); setTimeout(bye, 9000);
  }
  function css() {
    if (d.getElementById('yfunCss')) return; var s = d.createElement('style'); s.id = 'yfunCss';
    s.textContent = '.yfun-toast{position:fixed;left:50%;bottom:18px;z-index:9998;display:flex;align-items:center;gap:12px;max-width:min(560px,calc(100% - 24px));padding:12px 14px 12px 16px;border-radius:14px;background:#144c30;color:#fff;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 14px 34px rgba(0,0,0,.22);transform:translate(-50%,140%);transition:transform .6s cubic-bezier(.22,.61,.36,1)}' +
      '.yfun-toast.in{transform:translate(-50%,0)}.yfun-toast a{color:#e3c47e;font-weight:600}.yfun-toast .yt{flex:1}' +
      '.yfun-toast .yb{display:flex;gap:4px;flex:none}.yfun-toast .yb i{width:12px;height:12px;border-radius:50%;border:2px solid #e3c47e}.yfun-toast .yb i.on{background:#e3c47e}' +
      '.yfun-toast button{flex:none;background:none;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 4px;opacity:.8}' +
      '@media (prefers-reduced-motion:reduce){.yfun-toast{transition:none}}';
    d.head.appendChild(s);
  }
  w.yoyFun = { burst: burst, count: count, badge: badge };
})();

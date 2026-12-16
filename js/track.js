/* Year on Year: anonymous visitor counts. No cookies, nothing stored in your browser.
   Sends page views, which sections were seen, how far people scroll, and clicks on
   puzzles, the simulator and the game, including the numbers people type there (no name or contact details). */
(function () {
  var w = window, d = document, n = navigator;
  function noop() {}
  var off = n.globalPrivacyControl === true || n.doNotTrack === '1' || w.doNotTrack === '1';
  var host = location.hostname;
  var live = /(^|\.)yearonyear\.in$/.test(host) || /\.netlify\.app$/.test(host) || /\.pages\.dev$/.test(host);
  if (off || !live) { w.yoyTrack = noop; return; }

  var sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  var t0 = Date.now(), q = [], maxDepth = 0, sentDepth = {};
  function secs() { return Math.round((Date.now() - t0) / 1000); }
  function band(s) { return s < 10 ? '0-10s' : s < 30 ? '10-30s' : s < 60 ? '30-60s' : s < 180 ? '1-3m' : s < 600 ? '3-10m' : '10m+'; }
  function refHost() {
    try { var r = d.referrer ? new URL(d.referrer).hostname : ''; return r === host ? '' : r.replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function utm() {
    var o = {}; try { var p = new URLSearchParams(location.search);
      ['source', 'medium', 'campaign'].forEach(function (k) { var v = p.get('utm_' + k); if (v) o[k] = v.slice(0, 40); }); } catch (e) {}
    return o;
  }
  var dev = innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop';
  function send(useBeacon) {
    if (!q.length) return;
    var body = JSON.stringify({ v: 1, sid: sid, path: location.pathname, ref: refHost(), utm: utm(), dev: dev, lang: (n.language || '').slice(0, 12), events: q.splice(0, 100) });
    try {
      if (useBeacon && n.sendBeacon) { n.sendBeacon('/api/collect', new Blob([body], { type: 'text/plain' })); return; }
      fetch('/api/collect', { method: 'POST', body: body, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(noop);
    } catch (e) {}
  }
  w.yoyTrack = function (name, props) {
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(name)) return;
    q.push({ n: name, p: props || {}, s: secs() });
    if (q.length >= 40) send(false);
  };
  w.yoyTrack('pageview', {});

  // sections seen (at least 40% on screen)
  if ('IntersectionObserver' in w) {
    var seen = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var id = e.target.id; if (e.isIntersecting && !seen[id]) { seen[id] = 1; w.yoyTrack('section', { id: id }); } });
    }, { threshold: 0.4 });
    function watch() { d.querySelectorAll('section[id], [data-section]').forEach(function (el) { if (el.id) io.observe(el); }); }
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', watch); else watch();
  }
  // scroll depth
  addEventListener('scroll', function () {
    var h = d.documentElement.scrollHeight - innerHeight; if (h <= 0) return;
    var p = Math.min(100, Math.round(scrollY / h * 100)); if (p > maxDepth) maxDepth = p;
    [25, 50, 75, 100].forEach(function (m) { if (maxDepth >= m && !sentDepth[m]) { sentDepth[m] = 1; w.yoyTrack('scroll', { pct: m }); } });
  }, { passive: true });
  // clicks on anything marked data-track, and links that leave the site
  d.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-track], a[href]') : null; if (!el) return;
    if (el.hasAttribute('data-track')) { w.yoyTrack('click', { id: el.getAttribute('data-track').slice(0, 40) }); return; }
    try { var u = new URL(el.href, location.href); if (u.hostname && u.hostname !== host && /^https?:/.test(u.protocol)) w.yoyTrack('outbound', { host: u.hostname.replace(/^www\./, '') }); } catch (er) {}
  }, true);
  setInterval(function () { send(false); }, 20000);
  var left = false;
  function leave() { if (!left) { left = true; w.yoyTrack('leave', { secs: band(secs()), depth: maxDepth }); } send(true); }
  addEventListener('pagehide', leave);
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') leave(); });
})();

/* Year on Year: "your one small step". A visitor can turn what a tool showed into one
   if-then plan (when X, I will put Y towards Z), keep it in this browser, and find it on
   the home page next time, with a simple monthly tick.
   It is an offer, never a push: one quiet line that opens the builder only when tapped,
   on one tool per visit, gone for 30 days after "No thanks", and not offered on other
   tools once a step is kept. */
(function () {
  var w = window, d = document, KEY = 'yoyStep', QUIET = 'yoyStepQuiet', SEEN = 'yoyStepSeen', DAYS30 = 30 * 864e5;
  var reduce = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var TRIG = [['pay', 'my salary comes in'], ['first', "it's the 1st of the month"], ['raise', 'I get my next raise']];
  var KIND = {
    save: ['move', 'from spending to savings'],
    cushion: ['put', 'into my safety cushion'],
    loan: ['pay', 'extra on my loan'],
    goal: ['put', 'towards '],
    grow: ['set aside', 'for the long run']
  };
  var HOME = { ready: '/ready/', grow: '/grow/#c3', play: '/play/', goals: '/goals/' };
  var FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var fmt; try { fmt = new Intl.NumberFormat('en-IN'); } catch (e) { fmt = { format: String }; }
  function rs(n) { return '₹' + fmt.format(Math.round(n)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function T(n, p) { try { if (w.yoyTrack) w.yoyTrack(n, p || {}); } catch (e) {} }
  function num(v) { v = String(v == null ? '' : v).replace(/[^0-9]/g, ''); return v === '' ? 0 : Math.min(9999999, +v); }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.amt > 0 && KIND[s.kind] ? s : null; } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function quiet() { try { var t = +localStorage.getItem(QUIET) || 0; return t && Date.now() - t < DAYS30; } catch (e) { return false; } }
  function seenOn() { try { return sessionStorage.getItem(SEEN) || ''; } catch (e) { return ''; } }
  function markSeen(f) { try { sessionStorage.setItem(SEEN, f); } catch (e) {} }
  function drop() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function ym(t) { return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2); }
  function perDay(a) { var x = a / 30; return x < 100 ? Math.max(5, Math.round(x / 5) * 5) : Math.round(x / 10) * 10; }
  function trigText(k) { for (var i = 0; i < TRIG.length; i++) if (TRIG[i][0] === k) return TRIG[i][1]; return TRIG[0][1]; }
  function tail(s) { var k = KIND[s.kind]; return k[1] + (s.kind === 'goal' ? (s.label || 'my goal') : ''); }
  function sentence(s) {
    return 'When ' + trigText(s.trig) + ', I will ' + KIND[s.kind][0] + ' ' + rs(s.amt) + ' ' + tail(s) + (s.trig === 'raise' ? ' every month from then on' : '') + '.';
  }

  var CSS = '.ystep{margin:22px 0 0;padding:20px 22px;border:1px solid #e6dfca;border-left:4px solid #b8892b;border-radius:14px;background:#fffdf7;color:#1d2a24;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.6;text-align:left}' +
    '.ystep .ys-k{margin:0 0 6px;font-size:.78rem;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:#8f6f22}' +
    '.ystep .ys-s{margin:0;font-family:Fraunces,Georgia,serif;font-size:1.18rem;color:#144c30;line-height:1.55}' +
    '.ystep select,.ystep input{font:inherit;font-size:1rem;color:#144c30;background:#fff;border:1px solid #d9cfae;border-radius:8px;padding:3px 6px;margin:2px 2px;max-width:100%}' +
    '.ystep input{width:6.6em;text-align:right}.ystep select:focus-visible,.ystep input:focus-visible,.ystep button:focus-visible{outline:2px solid #b8892b;outline-offset:2px}' +
    '.ystep .ys-n{white-space:nowrap}.ystep .ys-d{margin:8px 0 0;color:#1f6b45;font-weight:600}.ystep .ys-w{margin:6px 0 0;font-size:.92rem;color:#56645d}' +
    '.ystep .ys-a{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:14px 0 0}' +
    '.ystep button.ys-b{padding:10px 20px;border-radius:10px;border:2px solid #144c30;background:#144c30;color:#fff;font:inherit;font-weight:600;cursor:pointer;transition:background .45s,transform .45s}' +
    '.ystep button.ys-b:hover{background:#1f6b45}.ystep .ys-ok{margin:0;font-size:.95rem;color:#1f6b45}.ystep .ys-ok b{color:#144c30}' +
    '.ystep.kept{border-left-color:#2e7d52;animation:ysIn .9s cubic-bezier(.22,.61,.36,1)}@keyframes ysIn{from{background:#eef7ef}to{background:#fffdf7}}' +
    '.mystep{margin:0 0 22px;padding:18px 20px;border:1px solid rgba(227,196,126,.45);border-radius:16px;background:rgba(255,255,255,.08);color:#fff;max-width:560px;text-align:left}' +
    '.mystep .ms-k{margin:0 0 4px!important;font-size:.8rem!important;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:#e3c47e!important}' +
    '.mystep .ms-s{margin:0 0 12px!important;font-family:Fraunces,Georgia,serif;font-size:1.12rem!important;color:#fff!important;line-height:1.5}' +
    '.mystep .ms-m{display:flex;gap:10px;margin:0 0 12px;padding:0;list-style:none}' +
    '.mystep .ms-m li{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.72rem;color:rgba(255,255,255,.75)}' +
    '.mystep .ms-m i{width:16px;height:16px;border-radius:50%;border:2px solid rgba(227,196,126,.6);display:block;transition:background .8s cubic-bezier(.22,.61,.36,1),transform .8s cubic-bezier(.22,.61,.36,1)}' +
    '.mystep .ms-m li.on i{background:#e3c47e;border-color:#e3c47e}.mystep .ms-m li.now span{color:#fff;font-weight:700}.mystep .ms-m li.pop i{transform:scale(1.25)}' +
    '.mystep .ms-a{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}' +
    '.mystep button.ms-d{padding:9px 18px;border-radius:10px;border:0;background:#e3c47e;color:#0d3521;font:inherit;font-weight:700;cursor:pointer}' +
    '.mystep button.ms-d[disabled]{background:rgba(227,196,126,.25);color:#fff;cursor:default}' +
    '.mystep a,.mystep button.ms-x{background:none;border:0;padding:0;font:inherit;font-size:.92rem;color:#e3c47e;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '.mystep .ms-n{margin:10px 0 0!important;font-size:.95rem!important;color:rgba(255,255,255,.88)!important}' +
    '.yoffer{margin:22px 0 0;padding:14px 0 0;border-top:1px solid #e6dfca;color:#3d4a44;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:.97rem;line-height:1.6;text-align:left}' +
    '.yoffer p{margin:0}.yoffer .yo-a{display:flex;flex-wrap:wrap;gap:6px 18px;margin:6px 0 0}' +
    '.yoffer button{background:none;border:0;padding:4px 0;font:inherit;color:#144c30;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '.yoffer button.yo-n{color:#6b7a72;font-weight:400}.yoffer button:focus-visible{outline:2px solid #b8892b;outline-offset:2px}' +
    '.ystep .ys-x{background:none;border:0;padding:0;font:inherit;font-size:.92rem;color:#6b7a72;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '@media (prefers-reduced-motion:reduce){.ystep,.ystep.kept,.ystep button,.mystep .ms-m i{animation:none!important;transition:none!important}}';
  function css() { if (d.getElementById('ystepCss')) return; var st = d.createElement('style'); st.id = 'ystepCss'; st.textContent = CSS; d.head.appendChild(st); }

  /* ---------- the step builder on each tool ---------- */
  var M = {};
  function mount(el, o) {
    if (!el) return null; css();
    var s = { from: o.from, kind: o.kind || 'save', label: o.label || '', amt: Math.max(500, Math.round((o.amt || 1000) / 100) * 100), trig: 'pay', g: o.g || '' };
    var m = { el: el, s: s, edited: false, open: false }; M[o.from] = m;
    var have = load(), seen = seenOn(), ask = /(^|[#&])step\b/.test(location.hash);
    /* who sees what: a kept step only comes back on its own tool (to change it);
       otherwise one quiet offer, on the first tool of the visit, unless they said no */
    if (!ask && (have ? have.from !== o.from : (quiet() || (seen && seen !== o.from)))) { el.hidden = true; el.innerHTML = ''; return m; }
    if (ask) { build(m); setTimeout(function () { try { el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); } catch (e) {} }, 400); return m; }
    /* count it as offered only once it has actually been on screen */
    if (w.IntersectionObserver) { var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { markSeen(o.from); io.disconnect(); } }, { threshold: 0.6 }); setTimeout(function () { io.observe(el); }, 0); }
    else markSeen(o.from);
    el.className = 'yoffer'; el.hidden = false;
    el.innerHTML = have ? '<p>You kept a step from here earlier. It is on the home page.</p><div class="yo-a"><button type="button" class="yo-y">Change my step</button></div>' :
      '<p>If it helps, you can turn this into one small monthly habit.</p>' +
      '<div class="yo-a"><button type="button" class="yo-y">Try it</button><button type="button" class="yo-n">No thanks</button></div>';
    el.querySelector('.yo-y').addEventListener('click', function () { build(m); T('step_open', { from: s.from, had: !!have }); var f = el.querySelector('input'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } });
    var no = el.querySelector('.yo-n');
    if (no) no.addEventListener('click', function () { try { localStorage.setItem(QUIET, String(Date.now())); } catch (e) {} T('step_no', { from: s.from }); el.innerHTML = '<p>No problem. We won’t bring it up again for a while.</p>'; });
    return m;
  }
  function build(m) {
    var s = m.s, el = m.el, have = load(); m.open = true;
    if (have && have.from === s.from) { s.kind = have.kind; s.label = have.label || s.label; s.amt = have.amt; s.trig = have.trig; s.g = have.g || s.g; m.edited = true; }
    el.className = 'ystep'; el.hidden = false;
    el.innerHTML = '<p class="ys-k">Your one small step</p>' +
      '<p class="ys-s">When <select aria-label="When">' + TRIG.map(function (t) { return '<option value="' + t[0] + '">' + esc(t[1]) + '</option>'; }).join('') + '</select>, I will <span class="ys-v"></span> <span class="ys-n">₹<input inputmode="numeric" autocomplete="off" aria-label="Amount in rupees"></span> <span class="ys-t"></span>.</p>' +
      '<p class="ys-d" aria-live="polite"></p>' +
      '<div class="ys-a"><button type="button" class="ys-b">Keep this step</button><button type="button" class="ys-x">Close</button><p class="ys-ok" aria-live="polite"></p></div>';
    var sel = el.querySelector('select'), inp = el.querySelector('input');
    sel.addEventListener('change', function () { s.trig = sel.value; paint(m); });
    inp.addEventListener('input', function () { m.edited = true; s.amt = num(inp.value); paint(m, true); });
    inp.addEventListener('blur', function () { inp.value = fmt.format(s.amt); });
    el.querySelector('.ys-b').addEventListener('click', function () { keep(m); });
    el.querySelector('.ys-x').addEventListener('click', function () { m.open = false; el.hidden = true; el.innerHTML = ''; });
    sel.value = s.trig; paint(m);
  }
  function paint(m, typing) {
    var s = m.s, el = m.el, k = KIND[s.kind];
    el.querySelector('.ys-v').textContent = k[0];
    el.querySelector('.ys-t').textContent = tail(s) + (s.trig === 'raise' ? ' every month from then on' : '');
    if (!typing) el.querySelector('input').value = fmt.format(s.amt);
    var dl = el.querySelector('.ys-d');
    dl.textContent = !s.amt ? 'Type an amount that feels easy. Small is fine.' :
      s.trig === 'raise' ? 'Taking it from a raise means your take-home never goes down, so you hardly notice it.' :
      'That’s about ' + rs(perDay(s.amt)) + ' a day.';
    var have = load(), btn = el.querySelector('.ys-b');
    btn.textContent = have && !same(have, s) ? 'Keep this step instead' : 'Keep this step';
    btn.disabled = !s.amt;
    if (!have || !same(have, s)) { el.querySelector('.ys-ok').textContent = ''; el.classList.remove('kept'); }
  }
  function same(a, b) { return a.kind === b.kind && a.amt === b.amt && a.trig === b.trig && (a.label || '') === (b.label || ''); }
  function keep(m) {
    var s = m.s; if (!s.amt) return;
    var old = load(), rec = { from: s.from, kind: s.kind, label: s.label, amt: s.amt, trig: s.trig, g: s.g, t: Date.now(), done: old && same(old, s) ? old.done || [] : [] };
    var ok = save(rec), msg = m.el.querySelector('.ys-ok');
    if (ok) { msg.innerHTML = '<b>Kept.</b> It’s saved in this browser, and you’ll find it on the <a href="/">home page</a> next time.'; m.el.classList.add('kept'); m.el.querySelector('.ys-b').textContent = 'Kept'; }
    else msg.textContent = 'This browser would not keep it. Try writing it down, or set a phone reminder for payday.';
    T('step_keep', { from: s.from, kind: s.kind, trig: s.trig, amt: s.amt, goal: s.g || '' });
  }
  /* tools call this as their numbers change; a value the visitor typed wins */
  function set(from, o) {
    var m = M[from]; if (!m) return;
    if (!m.open) { /* keep the numbers current for when they open it */
      if (o.kind && KIND[o.kind]) m.s.kind = o.kind; if (o.label != null) m.s.label = o.label; if (o.g != null) m.s.g = o.g;
      if (o.amt != null && !m.edited) m.s.amt = Math.max(500, Math.round(o.amt / 100) * 100); return; }
    if (o.kind && KIND[o.kind]) m.s.kind = o.kind;
    if (o.label != null) m.s.label = o.label;
    if (o.g != null) m.s.g = o.g;
    if (o.amt != null && !m.edited) m.s.amt = Math.max(500, Math.round(o.amt / 100) * 100);
    paint(m);
  }

  /* ---------- the home page: welcome back ---------- */
  function home(el) {
    var s = load(); if (!el || !s) return; css();
    var now = new Date(), cur = ym(now), months = [];
    for (var i = 5; i >= 0; i--) { var t = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push([ym(t), MON[t.getMonth()]]); }
    var back = HOME[s.from] || '/'; if (s.from === 'goals' && s.g) back = '/goals/?g=' + encodeURIComponent(s.g);
    back = back.replace(/#.*$/, '') + '#step';
    el.className = 'mystep'; el.hidden = false;
    el.innerHTML = '<p class="ms-k">Welcome back. The step you kept</p><p class="ms-s">' + esc(sentence(s)) + '</p>' +
      '<ul class="ms-m" aria-label="Months you ticked">' + months.map(function (x) { return '<li data-m="' + x[0] + '"><i></i><span>' + x[1] + '</span></li>'; }).join('') + '</ul>' +
      '<div class="ms-a"><button type="button" class="ms-d"></button><a href="' + back + '">Change it</a><button type="button" class="ms-x">Remove</button></div><p class="ms-n" aria-live="polite"></p>';
    function draw(pop) {
      var done = s.done || [];
      [].forEach.call(el.querySelectorAll('.ms-m li'), function (li) { var k = li.getAttribute('data-m'); li.classList.toggle('on', done.indexOf(k) >= 0); li.classList.toggle('now', k === cur); li.classList.toggle('pop', !!pop && !reduce && k === cur); });
      var b = el.querySelector('.ms-d'), did = done.indexOf(cur) >= 0;
      b.textContent = did ? 'Done for ' + FULL[now.getMonth()] : 'I did it this month'; b.disabled = did;
      var run = 0; for (var j = months.length - 1; j >= 0; j--) { if (done.indexOf(months[j][0]) >= 0) run++; else if (months[j][0] !== cur) break; }
      el.querySelector('.ms-n').textContent = !did ? (done.length ? 'Missed a month? That’s normal. The next one counts just the same.' : '') :
        run > 1 ? run + ' months ticked in a row.' : 'Ticked for ' + FULL[now.getMonth()] + '.';
      if (pop) setTimeout(function () { var p = el.querySelector('.ms-m li.pop'); if (p) p.classList.remove('pop'); }, 900);
    }
    el.querySelector('.ms-d').addEventListener('click', function () {
      s.done = (s.done || []).filter(function (k) { return k !== cur; }).concat([cur]).slice(-24); save(s); draw(true);
      T('step_done', { kind: s.kind, amt: s.amt, months: s.done.length });
    });
    el.querySelector('.ms-x').addEventListener('click', function () { drop(); T('step_remove', { kind: s.kind }); el.hidden = true; el.innerHTML = ''; });
    T('step_back', { kind: s.kind, months: (s.done || []).length });
    draw(false);
  }

  w.yoyStep = { mount: mount, set: set, home: home, load: load };
  function auto() { var h = d.getElementById('myStep'); if (h) home(h); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', auto); else auto();
})();

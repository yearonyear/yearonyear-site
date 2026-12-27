/* Year on Year: scam alert of the day. One short alert from /data/scams.json each day.
   The day is counted in India time (IST, UTC+5:30), so everyone sees the same alert on the
   same date, and the list cycles: day 0 is 1 Jan 2026, and alert = days since then mod count.
   Also shows the last 7 days and lets people browse by kind. Nothing typed, nothing stored. */
(function (w) {
  var DAY = 86400000, IST = 19800000, EPOCH = 20454; /* 20454 = 1 Jan 2026 as an IST day number */
  function istDay(ms) { return Math.floor((ms + IST) / DAY); }
  function pick(day, n) { return n ? (((day - EPOCH) % n) + n) % n : -1; }
  function weekday(day) { return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(day * DAY).getUTCDay()]; }
  function shareText(a) {
    return 'Scam alert: ' + a.title + '\n\nHow it starts: ' + a.start + '\nThe trick: ' + a.trick +
      '\nWhat to do: ' + a['do'].join(' ') + '\n\nLost money? Call 1930 or report at cybercrime.gov.in.\n' +
      'A new alert every day: https://yearonyear.in/scam-alert/';
  }
  var core = { istDay: istDay, pick: pick, weekday: weekday, shareText: shareText, EPOCH: EPOCH };
  if (typeof module === 'object' && module.exports) { module.exports = core; return; }

  var Y = w.Y, d = document; if (!Y) return;
  var esc = Y.esc, T = Y.T;
  var box = d.getElementById('saToday'), past = d.getElementById('saPast'), chips = d.getElementById('saCats'), list = d.getElementById('saList');
  if (!box) return;

  var ico = {
    calls: '<path d="M6.6 3h3l1.5 4.2-2 1.4a11 11 0 0 0 6.3 6.3l1.4-2L21 14.4v3A2.6 2.6 0 0 1 18.4 20 15.4 15.4 0 0 1 4 5.6 2.6 2.6 0 0 1 6.6 3z"/>',
    sms: '<path d="M4 5h16v11H9l-5 4z"/>',
    apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    investment: '<path d="M3 19h18M5 15l4-4 3 3 6-7"/><path d="M15 7h3v3"/>',
    pension: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    bank: '<path d="M3 9l9-5 9 5zM5 10v7M9.7 10v7M14.3 10v7M19 10v7M3 20h18"/>',
    family: '<circle cx="8" cy="7" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M13 20a4 4 0 0 1 8 0"/>',
    jobs: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4.5h6V7M3 12.5h18"/>'
  };
  var CATS = [['calls', 'Calls'], ['sms', 'SMS and WhatsApp'], ['apps', 'Apps and links'], ['investment', 'Investment'],
    ['pension', 'Pension and tax'], ['bank', 'Bank and UPI'], ['family', 'Family emergency'], ['jobs', 'Jobs and loans']];
  var NAME = {}; CATS.forEach(function (c) { NAME[c[0]] = c[1]; });
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + (ico[k] || '') + '</svg>'; }
  function tag(k) { return '<span class="sa-tag">' + svg(k) + esc(NAME[k] || k) + '</span>'; }
  function body(a) {
    return '<div class="sa-row sa-r1"><p class="sa-k"><i aria-hidden="true"></i>How it starts</p><p>' + esc(a.start) + '</p></div>' +
      '<div class="sa-row sa-r2"><p class="sa-k"><i aria-hidden="true"></i>The trick</p><p>' + esc(a.trick) + '</p></div>' +
      '<div class="sa-row sa-r3"><p class="sa-k"><i aria-hidden="true"></i>What to do</p><ul>' +
      a['do'].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<p class="sa-src">Based on: <a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.src) + '</a></p>';
  }
  function btns(a, big) {
    return '<div class="sa-btns' + (big ? '' : ' sa-sm') + '"><a class="sa-wa" target="_blank" rel="noopener" data-id="' + esc(a.id) + '" href="https://wa.me/?text=' +
      encodeURIComponent(shareText(a)) + '">Share on WhatsApp</a><button type="button" class="sa-cp" data-id="' + esc(a.id) + '">Copy</button></div>' +
      '<p class="sa-ok" aria-live="polite"></p>';
  }
  function fold(a, label, from) {
    return '<details class="sa-fold" data-from="' + from + '" data-id="' + esc(a.id) + '"><summary>' + (label ? '<span class="sa-when">' + esc(label) + '</span>' : '') +
      '<b>' + esc(a.title) + '</b></summary><div class="sa-in">' + body(a) + btns(a, false) + '</div></details>';
  }

  var A = [], byId = {};
  function show() {
    var today = istDay(Date.now()), n = A.length, a = A[pick(today, n)];
    box.innerHTML = '<div class="sa-top"><p class="sa-day">Today\u2019s alert</p>' + tag(a.cat) + '</div><h2>' + esc(a.title) + '</h2>' + body(a) + btns(a, true);
    box.setAttribute('data-cat', a.cat);
    if (past) {
      var h = '';
      for (var k = 1; k <= 7; k++) h += fold(A[pick(today - k, n)], k === 1 ? 'Yesterday' : (k === 7 ? 'Last ' : '') + weekday(today - k), 'past');
      past.innerHTML = h;
    }
    if (chips) {
      chips.innerHTML = CATS.map(function (c) {
        var m = A.filter(function (x) { return x.cat === c[0]; }).length;
        return m ? '<button type="button" aria-pressed="false" data-c="' + c[0] + '">' + svg(c[0]) + esc(c[1]) + ' <span class="sa-n">' + m + '</span></button>' : '';
      }).join('');
    }
    T('scam_alert_view', { id: a.id, cat: a.cat });
  }
  function cat(k) {
    [].forEach.call(chips.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === k ? 'true' : 'false'); });
    list.innerHTML = '<p class="sa-lh">' + esc(NAME[k]) + '</p>' + A.filter(function (x) { return x.cat === k; }).map(function (x) { return fold(x, '', 'cat'); }).join('');
    T('scam_alert_cat', { cat: k });
  }
  function copy(btn) {
    var a = byId[btn.getAttribute('data-id')], ok = btn.parentNode.nextElementSibling, t = shareText(a);
    function done() { if (ok) ok.textContent = 'Copied. Paste it in any chat.'; T('scam_alert_copy', { id: a.id }); }
    function fail() {
      var ta = d.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select(); var good = false; try { good = d.execCommand('copy'); } catch (e) {}
      d.body.removeChild(ta); if (good) done(); else if (ok) ok.textContent = 'Could not copy here. Use the WhatsApp button instead.';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fail); else fail();
  }

  d.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('.sa-wa, .sa-cp, #saCats button') : null;
    if (!el) return;
    if (el.classList.contains('sa-cp')) copy(el);
    else if (el.classList.contains('sa-wa')) T('scam_alert_share', { via: 'whatsapp', id: el.getAttribute('data-id') });
    else cat(el.getAttribute('data-c'));
  });
  d.addEventListener('toggle', function (e) {
    var t = e.target; if (t.classList && t.classList.contains('sa-fold') && t.open) T('scam_alert_open', { from: t.getAttribute('data-from'), id: t.getAttribute('data-id') });
  }, true);

  function fail() { box.innerHTML = '<p class="sa-err">Today\u2019s alert didn\u2019t load. Please refresh the page. If you have lost money to a fraud, call <a href="tel:1930">1930</a> now.</p>'; }
  function siteUrl(path) { var s = document.querySelector('script[src*="/js/scam-alert.js"]'); var b = s ? s.src.replace(/js\/scam-alert\.js.*$/, '') : '/'; return b + path; }
  var x = new XMLHttpRequest();
  x.open('GET', siteUrl('data/scams.json'));
  x.onload = function () {
    try { A = JSON.parse(x.responseText).alerts || []; } catch (e) { A = []; }
    if (x.status !== 200 || !A.length) { fail(); return; }
    A.forEach(function (a) { byId[a.id] = a; }); show();
  };
  x.onerror = fail; x.send();
})(typeof window !== 'undefined' ? window : this);

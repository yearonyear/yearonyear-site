/* Year on Year home: the "Every day" cards. Fills in today's gold estimate, today's scam alert title,
   and, for someone who has been here before, their next money date and their last check-up. */
(function () {
  var d = document; if (!d.getElementById('tdGold')) return;
  function set(id, t) { var el = d.getElementById(id); if (el && t) el.textContent = t; }
  var inr = new Intl.NumberFormat('en-IN');
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function nice(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? (+m[3]) + ' ' + MON[+m[2] - 1] + ' ' + m[1] : ''; }
  function today() { var t = new Date(); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }

  /* gold */
  if (window.fetch) fetch('/api/gold').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (g) {
    if (!g || !g.ok || !(g.rate24Per10g > 40000)) return;
    set('tdGold', '\u20b9' + inr.format(g.rate24Per10g) + ' for 10 g of 24K');
    set('tdGoldS', 'Today\u2019s estimate, before GST. See what it is made of, and check a bill.');
  }, function () {});

  /* scam alert: same pick as the scam alert page (IST day, cycling from 1 Jan 2026) */
  var x = new XMLHttpRequest(); x.open('GET', '/data/scams.json');
  x.onload = function () {
    try { var A = JSON.parse(x.responseText).alerts || []; if (!A.length) return;
      var day = Math.floor((Date.now() + 19800000) / 86400000), i = (((day - 20454) % A.length) + A.length) % A.length;
      if (A[i] && A[i].title) set('tdScam', A[i].title); } catch (e) {}
  };
  x.send();

  /* returning visitors: next money date and last check-up, from this browser */
  var NAME = { fd: 'FD maturity', ins: 'Insurance premium', emi: 'Loan EMI', card: 'Credit card due date', rent: 'Rent', fees: 'School or college fees', sip: 'SIP or RD instalment', ptax: 'Property tax' };
  var STEP = { m: 1, q: 3, y: 12 };
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function occ(it, k) {
    var st = STEP[it.rep] || 0, p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(it.start || ''); if (!p) return null; if (!st) return it.start;
    var t = (+p[1]) * 12 + (+p[2] - 1) + k * st, y = Math.floor(t / 12), m = t - y * 12 + 1;
    return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + Math.min(+p[3], dim(y, m))).slice(-2);
  }
  try {
    var cal = JSON.parse(localStorage.getItem('yoyCalendar') || 'null'), now = today(), best = null;
    (cal && cal.items || []).forEach(function (it) {
      var k = it.k || 0, s = occ(it, k), n = 0;
      while (s && s < now && STEP[it.rep] && n++ < 600) s = occ(it, ++k);
      if (s && (!best || s < best.s)) best = { s: s, it: it };
    });
    if (best) {
      var days = Math.round((Date.parse(best.s) - Date.parse(now)) / 864e5);
      set('tdCal', (best.it.title || best.it.note || NAME[best.it.type] || 'Your next money date'));
      set('tdCalS', days < 0 ? 'Was due on ' + nice(best.s) + '. Open your calendar.' : days === 0 ? 'Due today.' : nice(best.s) + ', in ' + days + (days === 1 ? ' day.' : ' days.'));
    }
  } catch (e) {}
  try {
    var c = JSON.parse(localStorage.getItem('yoyCheck') || 'null');
    if (c && c.date && c.st) {
      var strong = 0; for (var k in c.st) if (c.st[k] === 2) strong++;
      set('tdChk', 'Your last check-up: strong on ' + strong + ' of 6');
      set('tdChkS', 'Done on ' + nice(c.date) + '. See it again, or do it afresh.');
    }
  } catch (e) {}
})();

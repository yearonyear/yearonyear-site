/* Year on Year: money calendar. The visitor's own money dates, kept in this browser only
   (localStorage key yoyCalendar). Reminders go to the phone's own calendar: a Google Calendar
   link per date, or one .ics file with alarms 3 days and 1 day before.
   Dates are plain 'YYYY-MM-DD' strings, so no time zone can shift them.
   A repeating date keeps its first day: the 31st falls on the last day of shorter months and comes
   back to the 31st after; 29 Feb falls on 28 Feb in other years. Occurrence k = start + k steps. */
(function (root) {
  /* ---------- pure date helpers (tested with node) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function parse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > dim(y, mo)) return null;
    return { y: y, m: mo, d: d };
  }
  function str(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function leap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function dim(y, m) { return m === 2 ? (leap(y) ? 29 : 28) : (m === 4 || m === 6 || m === 9 || m === 11) ? 30 : 31; }
  /* add n months to s, landing on day 'day' (or the month's last day if it is shorter) */
  function addMonths(s, n, day) {
    var p = parse(s); if (!p) return null;
    var t = p.y * 12 + (p.m - 1) + n, y = Math.floor(t / 12), m = t - y * 12 + 1;
    return str(y, m, Math.min(day || p.d, dim(y, m)));
  }
  var STEP = { none: 0, m: 1, q: 3, y: 12 };
  function occ(it, k) {
    var st = STEP[it.rep] || 0; if (!st) return it.start;
    return addMonths(it.start, k * st, parse(it.start).d);
  }
  function due(it) { return occ(it, it.k || 0); }
  function serial(s) { var p = parse(s); return Date.UTC(p.y, p.m - 1, p.d) / 864e5; }
  function between(a, b) { return Math.round(serial(b) - serial(a)); }
  function addDays(s, n) { var t = new Date((serial(s) + n) * 864e5); return str(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  /* every date of an item from its current due date up to 'to' (inclusive), from 'from' on */
  function occsIn(it, from, to) {
    var out = [], k = it.k || 0, st = STEP[it.rep] || 0, s, i = 0;
    for (; i < 600; i++) {
      s = occ(it, k + i); if (s > to) break;
      if (s >= from) out.push(s);
      if (!st) break;
    }
    return out;
  }
  /* the next date on or after 'today' that falls on one of the month/day pairs given */
  function nextOf(today, md) {
    var p = parse(today), best = null, y, i, s;
    for (y = p.y; y <= p.y + 1; y++) for (i = 0; i < md.length; i++) {
      s = str(y, md[i][0], Math.min(md[i][1], dim(y, md[i][0])));
      if (s >= today && (!best || s < best)) best = s;
    }
    return best;
  }
  function nextDay(today, day) {
    var p = parse(today), s = str(p.y, p.m, Math.min(day, dim(p.y, p.m)));
    return s >= today ? s : addMonths(str(p.y, p.m, 1), 1, day);
  }

  /* ---------- calendar file text (RFC 5545) ---------- */
  function icsText(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function u8(c) { var n = c.codePointAt(0); return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4; }
  /* lines may be at most 75 bytes; a longer one continues on the next line after CRLF and a space */
  function fold(line) {
    var out = [], cur = '', len = 0, lim = 75, chars = Array.from(line), i, c, b;
    for (i = 0; i < chars.length; i++) {
      c = chars[i]; b = u8(c);
      if (len + b > lim) { out.push(cur); cur = ' '; len = 1; lim = 75; }
      cur += c; len += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function compact(s) { return s.replace(/-/g, ''); }
  /* repeat rule. Days after the 28th use the month's last day when the month is shorter,
     to match how this page rolls them (31 Jan, 28 Feb, 31 Mar...). */
  function rrule(it) {
    var st = STEP[it.rep] || 0; if (!st) return '';
    var p = parse(it.start), r = it.rep === 'y' ? 'FREQ=YEARLY' : 'FREQ=MONTHLY' + (st > 1 ? ';INTERVAL=' + st : '');
    if (p.d > 28 && (it.rep !== 'y' || p.m === 2)) {
      var days = []; for (var d = 28; d <= p.d; d++) days.push(d);
      r += (it.rep === 'y' ? ';BYMONTH=' + p.m : '') + ';BYMONTHDAY=' + days.join(',') + ';BYSETPOS=-1';
    }
    return r;
  }
  function stamp(now) { return now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
  function ics(items, now, label) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Year on Year//Money calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'], ds = stamp(now || new Date());
    items.forEach(function (it) {
      var d = due(it), rr = rrule(it), name = label(it), info = details(it);
      L.push('BEGIN:VEVENT', 'UID:' + it.id + '@yearonyear.in', 'DTSTAMP:' + ds,
        'DTSTART;VALUE=DATE:' + compact(d), 'DTEND;VALUE=DATE:' + compact(addDays(d, 1)),
        'SUMMARY:' + icsText(name), 'DESCRIPTION:' + icsText(info), 'TRANSP:TRANSPARENT');
      if (rr) L.push('RRULE:' + rr);
      /* all-day dates start at midnight, so these ring at 9 am, 3 days and 1 day before */
      [['-P2DT15H', 'In 3 days: '], ['-PT15H', 'Tomorrow: ']].forEach(function (a) {
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(a[1] + name), 'TRIGGER:' + a[0], 'END:VALARM');
      });
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }
  var fmtIN = typeof Intl !== 'undefined' ? new Intl.NumberFormat('en-IN') : null;
  function details(it) {
    var s = [];
    if (it.note) s.push(it.note);
    if (it.amt) s.push('Amount: \u20b9' + (fmtIN ? fmtIN.format(it.amt) : it.amt));
    if (it.tip) s.push(it.tip);
    s.push('Added from yearonyear.in/calendar');
    return s.join('\n');
  }
  function gcal(it, label) {
    var d = due(it), rr = rrule(it);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(label(it)) +
      '&dates=' + compact(d) + '/' + compact(addDays(d, 1)) + '&details=' + encodeURIComponent(details(it)) +
      (rr ? '&recur=' + encodeURIComponent('RRULE:' + rr) : '');
  }

  var core = { pad: pad, parse: parse, str: str, leap: leap, dim: dim, addMonths: addMonths, occ: occ, due: due, between: between,
    addDays: addDays, occsIn: occsIn, nextOf: nextOf, nextDay: nextDay, icsText: icsText, fold: fold, rrule: rrule, ics: ics, gcal: gcal, details: details };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }
  root.YCal = core;
})(this);

/* ---------- the page ---------- */
(function () {
  if (typeof document === 'undefined') return;
  var d = document, C = window.YCal, Y = window.Y || {}, box = d.getElementById('mcApp');
  if (!box || !C) return;
  var KEY = 'yoyCalendar', esc = Y.esc || function (s) { return String(s); };
  function T(n, p) { try { if (Y.T) Y.T(n, p); } catch (e) {} }
  function $(id) { return d.getElementById(id); }

  var TYPES = [
    ['fd', 'FD maturity', 'none'], ['ins', 'Insurance premium', 'y'], ['emi', 'Loan EMI', 'm'],
    ['card', 'Credit card due date', 'm'], ['rent', 'Rent', 'm'], ['fees', 'School or college fees', 'none'],
    ['sip', 'SIP or RD instalment', 'm'], ['ptax', 'Property tax', 'y'], ['other', 'Other', 'none']];
  var NAME = {}; TYPES.forEach(function (t) { NAME[t[0]] = t[1]; });
  var REPS = [['none', 'Just once'], ['m', 'Every month'], ['q', 'Every 3 months'], ['y', 'Every year']];
  var REPW = { m: 'Repeats every month', q: 'Repeats every 3 months', y: 'Repeats every year' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function todayS() { var t = new Date(); return C.str(t.getFullYear(), t.getMonth() + 1, t.getDate()); }
  function nice(s, wd) {
    var p = C.parse(s), w = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
    return (wd ? WD[w] + ', ' : '') + p.d + ' ' + MON[p.m - 1] + ' ' + p.y;
  }
  function label(it) { return it.title || NAME[it.type] || 'Money date'; }
  function rupees(n) { return '\u20b9' + (Y.fmt ? Y.fmt.format(n) : n); }

  /* ---------- storage ---------- */
  var items = [], canSave = true;
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); items = raw && raw.items instanceof Array ? raw.items : []; }
  catch (e) { items = []; }
  items = items.filter(function (it) { if (it && !/^(none|m|q|y)$/.test(it.rep)) it.rep = 'none'; return it && it.id && C.parse(it.start) && C.due(it); });
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, items: items })); }
    catch (e) { canSave = false; }
    var w = $('mcWarn'); if (w) w.hidden = canSave;
  }
  function uid() { return 'mc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function sorted() { return items.slice().sort(function (a, b) { var x = C.due(a), y = C.due(b); return x < y ? -1 : x > y ? 1 : 0; }); }

  /* ---------- undo ---------- */
  var undoTo = null, toastT;
  function toast(msg, prev) {
    var el = $('mcToast'); undoTo = prev || null;
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (prev ? '<button type="button" class="mc-btn mc-ghost" data-a="undo">Undo</button>' : '');
    el.hidden = false; clearTimeout(toastT);
    toastT = setTimeout(function () { el.hidden = true; undoTo = null; }, 8000);
  }

  /* ---------- the add / edit form ---------- */
  var form = $('mcForm'), fType = $('mcType'), fRep = $('mcRep'), fDate = $('mcDate'), fNote = $('mcNote'), fAmt = $('mcAmt'), fErr = $('mcErr');
  var pick = { type: '', rep: 'none' }, editing = null, repTouched = false;
  function chips(el, list, cur) {
    el.innerHTML = list.map(function (t) { return '<button type="button" class="mc-chip" data-v="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '">' + esc(t[1]) + '</button>'; }).join('');
  }
  function press(el, v) { [].forEach.call(el.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); }); }
  chips(fType, TYPES.map(function (t) { return [t[0], t[1]]; }), '');
  chips(fRep, REPS, 'none');
  fType.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    pick.type = b.dataset.v; press(fType, pick.type);
    if (!repTouched) { TYPES.forEach(function (t) { if (t[0] === pick.type) pick.rep = t[2]; }); press(fRep, pick.rep); }
    fErr.textContent = '';
  });
  fRep.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    pick.rep = b.dataset.v; repTouched = true; press(fRep, pick.rep);
  });
  if (Y.money) Y.money(fAmt, function () {});
  function resetForm() {
    editing = null; repTouched = false; pick = { type: '', rep: 'none' };
    press(fType, ''); press(fRep, 'none'); fDate.value = ''; fNote.value = ''; fAmt.value = ''; fErr.textContent = '';
    $('mcSave').textContent = 'Save this date'; $('mcCancel').hidden = true; $('mcFormH').textContent = 'Add a date';
  }
  function fill(it, title) {
    resetForm();
    if (it) {
      editing = it.id; pick.type = it.type; pick.rep = it.rep; repTouched = true;
      fDate.value = C.due(it); fNote.value = it.note || ''; fAmt.value = it.amt ? (Y.fmt ? Y.fmt.format(it.amt) : it.amt) : '';
      $('mcSave').textContent = 'Save changes'; $('mcCancel').hidden = false; $('mcFormH').textContent = 'Change this date';
    }
    if (title) fNote.value = title;
    press(fType, pick.type); press(fRep, pick.rep);
    form.scrollIntoView({ behavior: Y.reduce ? 'auto' : 'smooth', block: 'start' });
  }
  $('mcCancel').addEventListener('click', resetForm);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ds = fDate.value, p = C.parse(ds), note = fNote.value.replace(/\s+/g, ' ').trim().slice(0, 40), amt = Y.num ? Y.num(fAmt) : 0;
    var bad = !pick.type ? 'Pick what the date is for.' : !p || p.y < 2000 || p.y > 2100 ? 'Pick the date it is due.'
      : /\d{6,}/.test(note.replace(/[\s-]/g, '')) ? 'Please leave out account, card or policy numbers. A short name like "SBI FD 2" is enough.' : '';
    fErr.textContent = bad; if (bad) return;
    var old = editing ? items.filter(function (x) { return x.id === editing; })[0] : null;
    if (old) {
      var before = JSON.parse(JSON.stringify(items));
      old.type = pick.type; old.rep = pick.rep; old.start = ds; old.k = 0; old.note = note; old.amt = amt;
      if (old.src && old.type !== 'other') { delete old.src; delete old.title; delete old.tip; }
      save(); T('calendar_edit', { type: pick.type, rep: pick.rep }); resetForm(); draw(); toast('Changed.', before);
    } else {
      items.push({ id: uid(), type: pick.type, rep: pick.rep, start: ds, k: 0, note: note, amt: amt });
      save(); T('calendar_add', { type: pick.type, rep: pick.rep, n: Math.min(items.length, 20) });
      resetForm(); draw(); toast('Saved. Due ' + nice(ds, true) + '.');
      var l = $('mcListH'); if (l) l.scrollIntoView({ behavior: Y.reduce ? 'auto' : 'smooth', block: 'start' });
    }
  });

  /* ---------- dates many people forget (each checked against its official source) ---------- */
  function common(today) {
    var p = C.parse(today), inNov = p.m === 11, inOct = p.m === 10;
    return [
      { k: 'itr', title: 'Income tax return due', rep: 'y', start: C.nextOf(today, [[7, 31]]),
        why: 'If you have no business or professional income. With business or professional income and no audit: 31 August.' },
      { k: 'adv', title: 'Advance tax instalment', rep: 'q', start: C.nextOf(today, [[3, 15], [6, 15], [9, 15], [12, 15]]),
        why: 'Only if tax left after TDS is \u20b910,000 or more in the year. Not needed by residents aged 60 or more with no business income.' },
      { k: 'lc', title: 'Pensioners: life certificate', rep: 'y', start: C.nextOf(today, [[11, 1]]),
        why: 'Central Government pensioners give it in November, by 30 November.' + (inNov ? ' This year\u2019s window is open now.' : ''), note: 'Window: 1 to 30 November' },
      { k: 'lc80', title: 'Pensioners 80 or more: life certificate', rep: 'y', start: C.nextOf(today, [[10, 1]]),
        why: 'Aged 80 or more: from 1 October.' + (inOct || inNov ? ' This year\u2019s window is open now, until 30 November.' : ''), note: 'Window: 1 October to 30 November' },
      { k: 'f121', title: 'New tax year: Form 121 to your bank, if needed', rep: 'y', start: C.nextOf(today, [[4, 1]]),
        why: 'Under the new Income-tax Act, Form 121 replaced Forms 15G and 15H. Give it for each tax year, before interest is paid.' },
      { k: 'ppf', title: 'PPF: deposit by the 5th', rep: 'm', start: C.nextDay(today, 5),
        why: 'PPF interest for a month is on the lowest balance from the 5th to the month end. Money in by the 5th earns that month.' },
      { k: 'hins', title: 'Health insurance renewal', own: 'ins', why: 'Your own renewal date.' },
      { k: 'vins', title: 'Vehicle insurance renewal', own: 'ins', why: 'Your own renewal date.' }];
  }
  function drawCommon() {
    var el = $('mcCommon'), today = todayS(), has = {};
    items.forEach(function (it) { if (it.src) has[it.src] = 1; });
    el.innerHTML = common(today).map(function (c) {
      var done = has[c.k];
      return '<li class="mc-cm' + (done ? ' mc-on' : '') + '"><div><p class="mc-ct">' + esc(c.title) + '</p>' +
        (c.start ? '<p class="mc-cd">Next: <b>' + esc(nice(c.start, true)) + '</b>' + (REPW[c.rep] ? ' \u00b7 ' + REPW[c.rep].toLowerCase() : '') + '</p>' : '') +
        '<p class="mc-cw">' + esc(c.why) + '</p></div>' +
        (done ? '<span class="mc-added"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>Added</span>'
          : '<button type="button" class="mc-btn mc-ghost" data-c="' + c.k + '">' + (c.own ? 'Add my date' : 'Add') + '</button>') + '</li>';
    }).join('');
  }
  $('mcCommon').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-c]'); if (!b) return;
    var c = common(todayS()).filter(function (x) { return x.k === b.dataset.c; })[0]; if (!c) return;
    T('calendar_common', { item: c.k });
    if (c.own) { fill(null, c.title); pick.type = c.own; pick.rep = 'y'; repTouched = true; press(fType, 'ins'); press(fRep, 'y'); fDate.focus(); return; }
    items.push({ id: uid(), type: 'other', title: c.title, rep: c.rep, start: c.start, k: 0, note: c.note || '', amt: 0, src: c.k, tip: c.why.replace(/ This year.*$/, '') });
    save(); draw(); toast('Added. Next: ' + nice(c.start, true) + '.');
  });

  /* ---------- coming up ---------- */
  var span = 90;
  $('mcSpan').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    span = +b.dataset.v; press($('mcSpan'), b.dataset.v); T('calendar_span', { days: span || 'all' }); drawList();
  });
  function left(n) {
    var m = Math.abs(n), c = m > 999 ? ' class="mc-long"' : '';
    if (n === 0) return '<b class="mc-tdy">Today</b>';
    if (n < 0) return '<b' + c + '>' + m + '</b><span>' + (n === -1 ? 'day late' : 'days late') + '</span>';
    return '<b' + c + '>' + n + '</b><span>' + (n === 1 ? 'day left' : 'days left') + '</span>';
  }
  function row(it, today) {
    var s = C.due(it), n = C.between(today, s), sub = [];
    if (it.note) sub.push(esc(it.note));
    if (it.amt) sub.push(esc(rupees(it.amt)));
    return '<li class="mc-it' + (n < 0 ? ' mc-late' : n <= 3 ? ' mc-soon' : '') + '" data-id="' + esc(it.id) + '">' +
      '<div class="mc-dl">' + (n < 0 ? '<i class="mc-flag" aria-hidden="true">!</i>' : '') + left(n) + '</div>' +
      '<div class="mc-tx"><p class="mc-t">' + esc(label(it)) + '</p>' + (sub.length ? '<p class="mc-n">' + sub.join(' \u00b7 ') + '</p>' : '') +
      '<p class="mc-d">' + esc(nice(s, true)) + (REPW[it.rep] ? ' \u00b7 ' + REPW[it.rep] : '') + '</p></div>' +
      '<div class="mc-ac"><button type="button" class="mc-btn" data-a="done">' + (it.rep !== 'none' ? 'Done for this time' : 'Done') + '</button>' +
      '<a class="mc-btn mc-ghost" data-a="gcal" href="' + esc(C.gcal(it, label)) + '" target="_blank" rel="noopener">Add to Google Calendar</a>' +
      '<button type="button" class="mc-btn mc-ghost" data-a="edit">Change</button>' +
      '<button type="button" class="mc-btn mc-ghost" data-a="del">Delete</button></div></li>';
  }
  function drawList() {
    var el = $('mcList'), today = todayS(), end = span ? C.addDays(today, span) : '9999-12-31', groups = [], last = '', later = 0;
    sorted().forEach(function (it) {
      var s = C.due(it); if (s > end) { later++; return; }
      var g = s < today ? 'late' : s.slice(0, 7);
      if (g !== last) { groups.push({ g: g, rows: [] }); last = g; }
      groups[groups.length - 1].rows.push(row(it, today));
    });
    if (!items.length) { el.innerHTML = '<p class="mc-empty">Nothing here yet. Add your first date above, or tap one of the common dates below.</p>'; }
    else el.innerHTML = groups.map(function (g) {
      var h = g.g === 'late' ? 'Past the date' : MONL[+g.g.slice(5) - 1] + ' ' + g.g.slice(0, 4);
      return '<h3 class="mc-mh">' + h + '</h3><ul class="mc-ul">' + g.rows.join('') + '</ul>';
    }).join('') + (later ? '<p class="mc-later">' + later + (later === 1 ? ' more date' : ' more dates') + ' after this. <button type="button" class="mc-link" data-a="all">Show all</button></p>' : '');
    if (items.length && !groups.length) el.insertAdjacentHTML('afterbegin', '<p class="mc-empty">Nothing due in the next ' + span + ' days.</p>');
    $('mcIcsBox').hidden = !items.length;
  }
  $('mcList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.dataset.a;
    if (a === 'all') { span = 0; press($('mcSpan'), '0'); drawList(); return; }
    var li = b.closest('li'), id = li && li.dataset.id, it = items.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    var before = JSON.parse(JSON.stringify(items));
    if (a === 'gcal') { T('calendar_gcal', { type: it.src || it.type }); return; }
    if (a === 'edit') { fill(it); return; }
    if (a === 'del') { items = items.filter(function (x) { return x !== it; }); save(); draw(); T('calendar_delete', { type: it.src || it.type }); toast('Deleted.', before); return; }
    if (a === 'done') {
      T('calendar_done', { type: it.src || it.type, rep: it.rep });
      if (it.rep === 'none') { items = items.filter(function (x) { return x !== it; }); save(); draw(); toast('Marked done.', before); }
      else { it.k = (it.k || 0) + 1; save(); draw(); toast('Done. Next: ' + nice(C.due(it), true) + '.', before); }
    }
  });
  $('mcToast').addEventListener('click', function (e) {
    if (!e.target.closest('[data-a=undo]') || !undoTo) return;
    items = undoTo; undoTo = null; save(); draw(); $('mcToast').hidden = true; T('calendar_undo', {});
  });

  /* ---------- next up ---------- */
  function drawNext() {
    var el = $('mcNext'), today = todayS(), s = sorted(), it = s[0];
    if (!it) { el.innerHTML = '<p class="mc-nk">Your next money date</p><p class="mc-nbig mc-dim">\u2014</p><p class="mc-ns">Add a date below and it shows here, with the days left.</p>'; return; }
    var n = C.between(today, C.due(it));
    el.innerHTML = '<p class="mc-nk">Your next money date</p><p class="mc-nbig' + (n < 0 ? ' mc-lateT' : '') + '">' +
      (n === 0 ? 'Today' : n < 0 ? (-n) + (n === -1 ? ' day late' : ' days late') : n + (n === 1 ? ' day' : ' days')) + '</p>' +
      '<p class="mc-ns"><b>' + esc(label(it)) + '</b>' + (it.note ? ' \u00b7 ' + esc(it.note) : '') + '<br>' + esc(nice(C.due(it), true)) + '</p>' +
      (s.length > 1 ? '<p class="mc-nm">' + (s.length - 1) + (s.length === 2 ? ' more date saved' : ' more dates saved') + '</p>' : '');
  }

  /* ---------- month view ---------- */
  var vy, vm, sel = '';
  (function () { var p = C.parse(todayS()); vy = p.y; vm = p.m; })();
  function inRange(from, to) {
    var map = {};
    items.forEach(function (it) { C.occsIn(it, from, to).forEach(function (s) { (map[s] = map[s] || []).push(it); }); });
    return map;
  }
  function drawMonth() {
    var first = C.str(vy, vm, 1), lastD = C.dim(vy, vm), last = C.str(vy, vm, lastD), map = inRange(first, last), today = todayS();
    var lead = new Date(Date.UTC(vy, vm - 1, 1)).getUTCDay(), h = '', i, s, n;
    $('mcMonT').textContent = MONL[vm - 1] + ' ' + vy;
    h += WD.map(function (w) { return '<span class="mc-wd" aria-hidden="true">' + w.charAt(0) + '</span>'; }).join('');
    for (i = 0; i < lead; i++) h += '<span class="mc-pad"></span>';
    for (i = 1; i <= lastD; i++) {
      s = C.str(vy, vm, i); n = (map[s] || []).length;
      h += '<button type="button" class="mc-day' + (n ? ' mc-has' : '') + (s === today ? ' mc-now' : '') + (s === sel ? ' mc-sel' : '') + '" data-d="' + s + '" aria-label="' +
        i + ' ' + MONL[vm - 1] + (s === today ? ', today' : '') + (n ? ', ' + n + (n === 1 ? ' date' : ' dates') : '') + '"' + (s === sel ? ' aria-pressed="true"' : '') + '><b>' + i + '</b>' +
        (n ? '<i>' + (n > 1 ? n : '') + '</i>' : '') + '</button>';
    }
    $('mcGrid').innerHTML = h;
    var cnt = 0; for (s in map) cnt += map[s].length;
    $('mcMonN').textContent = cnt ? cnt + (cnt === 1 ? ' date this month' : ' dates this month') : 'No dates this month';
    drawDay(map);
  }
  function drawDay(map) {
    var el = $('mcDay');
    if (!sel || sel.slice(0, 7) !== C.str(vy, vm, 1).slice(0, 7)) { el.innerHTML = ''; return; }
    var list = (map || inRange(sel, sel))[sel] || [];
    el.innerHTML = '<p class="mc-dh">' + esc(nice(sel, true)) + '</p>' + (list.length ? '<ul>' + list.map(function (it) {
      return '<li><b>' + esc(label(it)) + '</b>' + (it.note ? ' \u00b7 ' + esc(it.note) : '') + (it.amt ? ' \u00b7 ' + esc(rupees(it.amt)) : '') + '</li>';
    }).join('') + '</ul>' : '<p class="mc-dn">Nothing on this day.</p>');
  }
  $('mcGrid').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-d]'); if (!b) return;
    sel = sel === b.dataset.d ? '' : b.dataset.d; drawMonth(); if (sel) T('calendar_day', {});
  });
  function shift(n) { var t = vy * 12 + vm - 1 + n; vy = Math.floor(t / 12); vm = t - vy * 12 + 1; drawMonth(); }
  $('mcPrev').addEventListener('click', function () { shift(-1); });
  $('mcNextM').addEventListener('click', function () { shift(1); T('calendar_month', {}); });

  /* ---------- the year ahead ---------- */
  function drawYear() {
    var p = C.parse(todayS()), from = C.str(p.y, p.m, 1), to = C.addDays(C.addMonths(from, 12, 1), -1), map = inRange(from, to), cnt = [], i, s, top = 0, h = '';
    for (i = 0; i < 12; i++) cnt.push(0);
    for (s in map) { var q = C.parse(s), j = (q.y - p.y) * 12 + q.m - p.m; if (j >= 0 && j < 12) cnt[j] += map[s].length; }
    cnt.forEach(function (c) { if (c > top) top = c; });
    for (i = 0; i < 12; i++) {
      var t = p.y * 12 + p.m - 1 + i, yy = Math.floor(t / 12), mm = t - yy * 12, c = cnt[i];
      h += '<li aria-label="' + MONL[mm] + ' ' + yy + ': ' + c + (c === 1 ? ' date' : ' dates') + '"><b>' + (c || '') + '</b><span class="mc-bw"><i style="height:' + (top ? Math.max(c ? 8 : 2, c / top * 100) : 2).toFixed(0) + '%"' + (c === top && c ? ' class="mc-max"' : '') + '></i></span><span class="mc-bm" aria-hidden="true">' + MON[mm].charAt(0) + '<span class="mc-bx">' + MON[mm].slice(1) + '</span></span></li>';
    }
    $('mcYear').innerHTML = h;
    var busy = []; cnt.forEach(function (c, k) { if (c === top && c) { var t2 = p.m - 1 + k; busy.push(MONL[t2 % 12]); } });
    var each = top + (top === 1 ? ' date' : ' dates') + (busy.length > 1 ? ' each' : '');
    $('mcYearN').textContent = !top ? 'Add dates to see which months are busy.'
      : busy.length > 3 ? busy.length + ' months have ' + each + ', the most in any month.'
      : 'Busiest: ' + (busy.length > 1 ? busy.slice(0, -1).join(', ') + ' and ' + busy[busy.length - 1] : busy[0]) + ', with ' + each + '.';
  }

  /* ---------- calendar file ---------- */
  $('mcIcs').addEventListener('click', function () {
    if (!items.length) return;
    var txt = C.ics(sorted(), new Date(), label), url;
    try {
      url = URL.createObjectURL(new Blob([txt], { type: 'text/calendar;charset=utf-8' }));
      var a = d.createElement('a'); a.href = url; a.download = 'money-dates.ics'; d.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (e) { toast('This browser could not make the file. Use the Google Calendar button on each date.'); }
    T('calendar_ics', { n: Math.min(items.length, 20) });
  });

  function draw() { drawNext(); drawList(); drawCommon(); drawMonth(); drawYear(); }
  save(); draw();
})();

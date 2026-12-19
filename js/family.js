/* Year on Year: would your family find everything? A tick list kept in this browser only,
   with a progress ring, and a blank list to print and fill by hand. */
(function () {
  var d = document, KEY = 'yoyFamily', list = d.getElementById('fmList'); if (!list) return;
  var boxes = [].slice.call(list.querySelectorAll('input[type=checkbox]')), arc = d.getElementById('fmArc');
  var C = 2 * Math.PI * 50, done = {};
  function T(n, p) { try { if (window.yoyTrack) window.yoyTrack(n, p || {}); } catch (e) {} }
  try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { done = {}; }
  function show() {
    var n = boxes.filter(function (b) { return b.checked; }).length;
    d.getElementById('fmN').textContent = n;
    if (arc) { arc.style.strokeDasharray = C; arc.style.strokeDashoffset = C * (1 - n / boxes.length); }
    d.getElementById('fmDone').hidden = n !== boxes.length;
  }
  boxes.forEach(function (b) {
    b.checked = !!done[b.dataset.k];
    b.addEventListener('change', function () {
      done[b.dataset.k] = b.checked ? 1 : 0;
      try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {}
      if (b.checked) T('family_tick', { item: b.dataset.k });
      show();
    });
  });
  show();
  var pb = d.getElementById('fmPrintBtn');
  if (pb) pb.addEventListener('click', function () {
    d.body.classList.add('fm-printing');
    setTimeout(function () { window.print(); }, 50);
  });
  window.addEventListener('afterprint', function () { d.body.classList.remove('fm-printing'); });
})();

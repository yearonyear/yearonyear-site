/* Year on Year: Myth or fact. Ten quick cards. Tap Myth or Fact, the card turns over with the answer.
   Sources (checked 19 Dec 2026): DICGC FAQ; SEBI investor caution page; HDFC Bank credit card MITC (1 Aug 2024);
   Income Tax Department rates page (AY 2026-27); I4C advisory on "digital arrest" (reported Oct 2024);
   RBI Handbook of Statistics (CPI-IW, gold); DoPPW OM 5 Jul 2017; NSE Nifty 50 Total Return Index. */
(function () {
  var box = document.getElementById('my'); if (!box) return;
  var D = window.YOY_DATA;
  var F = window.yoyFun || { burst: function () {}, count: function (el, to, f) { el.textContent = f(to); }, badge: function () {} };
  function T(k, p) { try { if (window.yoyTrack) yoyTrack(k, p || {}); } catch (e) {} }
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cash = 100; if (D) for (var j = 0; j < D.cpi.length; j++) cash /= 1 + D.cpi[j];
  var Q = [
    { s: 'Money in a bank is insured, however much you keep there.', a: 'm', why: 'Insurance covers up to \u20b95 lakh per person in each bank, interest included. Above that, it isn\'t covered.', src: 'DICGC' },
    { s: 'A scheme that guarantees high returns is a warning sign.', a: 'f', why: 'Markets can\'t promise returns. SEBI tells investors to be highly suspicious of any guaranteed high return.', src: 'SEBI' },
    { s: 'Pay the minimum due on your credit card, and you pay no interest.', a: 'm', why: 'Interest then runs on the whole bill. At some big banks it is 3.75% a month, about 45% a year.', src: 'HDFC Bank card terms' },
    { s: 'You can earn \u20b912 lakh in a year and pay no income tax.', a: 'f', why: 'True for income in 2025-26 under the new tax regime, thanks to a rebate. In 2000-01 the tax-free limit was \u20b950,000.', src: 'Income Tax Department' },
    { s: 'Police can place you under "digital arrest" on a video call.', a: 'm', why: 'There is no such thing. No agency arrests anyone on a video call. It\'s a scam: hang up and call 1930.', src: 'I4C, Ministry of Home Affairs' },
    { s: 'Cash kept safely at home keeps its value.', a: 'm', why: '\u20b9100 kept at home since 2000 now buys what about \u20b9' + Math.round(cash) + ' bought then. Prices rose, the note didn\'t.', src: 'RBI, CPI-IW' },
    { s: 'Saving \u20b9100 a day adds up to more than \u20b935,000 a year.', a: 'f', why: '\u20b9100 \u00d7 365 = \u20b936,500. Small daily amounts are bigger than they feel.', src: 'Simple arithmetic' },
    { s: 'Gold prices never fall.', a: 'm', why: 'The average gold price fell three years in a row, from 2013-14 to 2015-16.', src: 'RBI Handbook of Statistics' },
    { s: 'The lowest central government basic pay is about 7 times what it was in 2000.', a: 'f', why: '\u20b92,550 a month then, \u20b918,000 since 2016. Gold rose about 26 times over a similar stretch.', src: 'DoPPW' },
    { s: 'Indian shares have never lost half their value in a single year.', a: 'm', why: 'In 2008 the Nifty 50 fell 51%, dividends included. It took about two years to get back.', src: 'NSE' }
  ];
  var i = 0, right = 0, streak = 0, best = 0, res = [];
  var card = box.querySelector('.my-card'), st = box.querySelector('.my-s'), back = box.querySelector('.my-back'),
    btns = box.querySelector('.my-btns'), num = box.querySelector('.my-n'), stk = box.querySelector('.my-streak'), dots = box.querySelector('.my-dots'), end = document.getElementById('myEnd');
  var beat = (function () { var m = /[?&]beat=(\d{1,2})\b/.exec(location.search); return m && +m[1] <= Q.length ? +m[1] : null; })();
  if (beat !== null) { var bn = box.querySelector('.my-chal'); bn.hidden = false; bn.innerHTML = 'A friend got <b>' + beat + ' of ' + Q.length + '</b>. Can you beat it?'; }
  dots.innerHTML = Q.map(function () { return '<i></i>'; }).join('');
  function paintDots() { [].forEach.call(dots.children, function (d, k) { d.className = k < res.length ? (res[k] ? 'ok' : 'no') : k === i ? 'now' : ''; }); }
  function show() {
    var q = Q[i]; num.textContent = (i + 1) + ' of ' + Q.length; paintDots();
    card.classList.remove('flip'); st.textContent = q.s; back.innerHTML = ''; btns.hidden = false;
    stk.textContent = streak >= 2 ? streak + ' in a row' : ''; stk.hidden = streak < 2;
  }
  function answer(a) {
    var q = Q[i], ok = a === q.a; res.push(ok); if (ok) { right++; streak++; best = Math.max(best, streak); } else streak = 0;
    T('myth_pick', { n: i + 1, right: ok ? 1 : 0 });
    btns.hidden = true;
    back.innerHTML = '<p class="my-v ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Right! ' : 'Not quite. ') + '<b>' + (q.a === 'm' ? 'Myth' : 'Fact') + '</b></p>' +
      '<p class="my-why">' + q.why + '</p><p class="my-src">Source: ' + q.src + '</p>' +
      '<button type="button" class="btn my-next">' + (i < Q.length - 1 ? 'Next card' : 'See your score') + '</button>';
    card.classList.add('flip'); paintDots();
    stk.textContent = streak >= 2 ? streak + ' in a row' : ''; stk.hidden = streak < 2;
    if (ok && (streak >= 3 || !still)) setTimeout(function () { F.burst(back.querySelector('.my-v'), streak >= 5); }, still ? 0 : 450);
    var nx = back.querySelector('.my-next'); setTimeout(function () { nx.focus({ preventScroll: true }); }, 500);
    nx.addEventListener('click', function () { i++; if (i < Q.length) show(); else finish(); });
  }
  box.querySelector('.my-m').addEventListener('click', function () { answer('m'); });
  box.querySelector('.my-f').addEventListener('click', function () { answer('f'); });
  function finish() {
    box.hidden = true; end.hidden = false;
    end.querySelector('.my-ftitle').textContent = right >= 9 ? 'Myth buster' : right >= 7 ? 'Hard to fool' : right >= 5 ? 'Getting sharp' : 'Now you know the tricks';
    F.count(end.querySelector('.my-score'), right, function (v) { return Math.round(v); }, 900);
    end.querySelector('.my-best').textContent = best >= 2 ? 'Best streak: ' + best + ' in a row' : '';
    var bt = end.querySelector('.my-beat');
    if (beat !== null) { bt.hidden = false; bt.textContent = right > beat ? 'You beat your friend\'s ' + beat + '.' : right === beat ? 'A tie with your friend.' : 'Your friend wins this time.'; }
    end.querySelector('.my-miss').innerHTML = Q.map(function (q, k) { return res[k] ? '' : '<li><b>' + (q.a === 'm' ? 'Myth' : 'Fact') + ':</b> ' + q.s + '</li>'; }).join('') || '<li>You got every one.</li>';
    setTimeout(function () { if (right >= 7 || (beat !== null && right > beat)) F.burst(end.querySelector('h2'), right >= 9); F.badge('myths'); }, 900);
    T('myth_done', { right: right, best: best });
    if (window.yoyShare) yoyShare.mount(document.getElementById('myShare'), {
      from: 'myths', path: '/myths/?beat=' + right, title: 'Challenge someone to beat ' + right + ' of ' + Q.length,
      why: 'Ten money myths that fool most people. Good for the family group.', result: 'Include my score',
      text: function (w) { return (w ? 'I got ' + right + ' of 10. Can you beat me? ' : '') + 'Myth or fact: ten money beliefs most people get wrong. One minute.'; }
    });
    end.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }
  end.querySelector('.my-again').addEventListener('click', function () { end.hidden = true; box.hidden = false; i = 0; right = 0; streak = 0; best = 0; res = []; show(); });
  show();
})();

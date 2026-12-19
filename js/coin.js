/* Year on Year: the coin-flip test.
   Based on Haghani and Dewey (2016), "Rational Decision-Making under Uncertainty: Observed Betting Patterns on a Biased Coin"
   (SSRN 2856963, arXiv 1701.01427): $25 to start, a coin that lands heads 60% of the time, 30 minutes, payout capped at $250.
   61 players, mostly finance and economics students and young finance professionals. 28% went bust, 21% reached the cap,
   average payout $91. The bet that grows money fastest is 20% of what you have on heads every flip (2 x 0.6 - 1).
   Here: ₹25,000 to start (the study's dollars x 1,000), 100 flips, stop at ₹2.5 lakh. Bets below ₹100 aren't allowed,
   so under ₹100 counts as bust. Practice money only: nothing is paid. */
(function () {
  var box = document.getElementById('cf'); if (!box) return;
  var START = 25000, CAP = 250000, FLIPS = 100, MIN = 100, P = 0.6;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function T(k, p) { try { if (window.yoyTrack) yoyTrack(k, p || {}); } catch (e) {} }
  function rs(v) { v = Math.max(0, v); return v >= 1e5 ? '\u20b9' + (v / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' lakh' : '\u20b9' + Math.round(v).toLocaleString('en-IN'); }
  function $(s) { return box.querySelector(s); }
  var balEl = $('.cf-bal b'), leftEl = $('.cf-left b'), coin = $('.cf-coin'), msg = $('.cf-msg'), pct = $('.cf-pct'), amt = $('.cf-amt'),
    chips = $('.cf-chips'), hB = $('.cf-h'), tB = $('.cf-t'), chart = $('.cf-chart'), end = document.getElementById('cfEnd');
  var bal, n, flips, path, bets, busy, beat = (function () { var m = /[?&]beat=(\d{1,6})\b/.exec(location.search); return m ? Math.min(CAP, +m[1]) : null; })();
  if (beat !== null) { var bn = $('.cf-chal'); bn.hidden = false; bn.innerHTML = 'A friend ended with <b>' + rs(beat) + '</b>. Can you beat it?'; }

  /* ---- the live money line ---- */
  var NS = 'http://www.w3.org/2000/svg', W = 360, H = 120;
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function line(a, max) { return a.map(function (v, i) { return (i ? 'L' : 'M') + (W * i / FLIPS).toFixed(1) + ' ' + (H - 4 - (H - 8) * Math.min(1, v / max)).toFixed(1); }).join(''); }
  function drawLive() {
    chart.innerHTML = '';
    var s = el('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', preserveAspectRatio: 'none' }, chart);
    /* the scale follows your money, so small moves still show; the dashed line is where you started */
    var mx = Math.min(CAP, Math.max(START * 1.6, Math.max.apply(null, path) * 1.15)), y0 = H - 4 - (H - 8) * START / mx;
    el('line', { x1: 0, x2: W, y1: y0, y2: y0, class: 'cf-start' }, s);
    if (mx >= CAP) el('line', { x1: 0, x2: W, y1: 4, y2: 4, class: 'cf-cap' }, s);
    el('path', { d: line(path, mx), class: 'cf-you' }, s);
  }
  function paint() {
    balEl.textContent = rs(bal); leftEl.textContent = FLIPS - n;
    var b = bet(); amt.textContent = rs(b);
    hB.disabled = tB.disabled = busy || b < MIN;
    drawLive();
  }
  function bet() { return Math.floor(bal * (+pct.value) / 100 / 100) * 100; }
  pct.addEventListener('input', function () { [].forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', c.dataset.p === pct.value ? 'true' : 'false'); }); paint(); });
  [].forEach.call(chips.children, function (c) { c.addEventListener('click', function () { pct.value = c.dataset.p; pct.dispatchEvent(new Event('input')); }); });

  function flip(side) {
    var b = bet(); if (busy || b < MIN || n >= FLIPS) return;
    busy = true; hB.disabled = tB.disabled = true;
    var heads = Math.random() < P; flips.push(heads); bets.push({ b: b / bal, side: side });
    var win = (side === 'h') === heads;
    coin.className = 'cf-coin spin ' + (heads ? 'to-h' : 'to-t');
    setTimeout(function () {
      bal += win ? b : -b; n++; path.push(Math.min(bal, CAP));
      coin.className = 'cf-coin ' + (heads ? 'is-h' : 'is-t');
      msg.innerHTML = (heads ? 'Heads. ' : 'Tails. ') + (win ? '<b class="up">+' + rs(b) + '</b>' : '<b class="dn">\u2212' + rs(b) + '</b>');
      busy = false;
      if (bal >= CAP) { bal = CAP; return done('cap'); }
      if (bal < MIN) return done('bust');
      if (n >= FLIPS) return done('end');
      paint();
    }, still ? 60 : 650);
  }
  hB.addEventListener('click', function () { flip('h'); });
  tB.addEventListener('click', function () { flip('t'); });
  $('.cf-quit').addEventListener('click', function () { if (!busy && n > 0) done('stop'); });

  /* ---- the same coin, bet another way ---- */
  function replay(f, seq) {
    var b = START, a = [b];
    for (var i = 0; i < seq.length; i++) { if (b < MIN || b >= CAP) { a.push(Math.min(b, CAP)); continue; } var s = Math.floor(b * f / 100) * 100; b += seq[i] ? s : -s; if (b >= CAP) b = CAP; a.push(b); }
    return a;
  }
  /* 2,000 practice players for each bet size, 100 flips each, run in the browser just now */
  function crowd(f) {
    var below = 0, cap = 0, bust = 0, R = 2000;
    for (var r = 0; r < R; r++) {
      var b = START;
      for (var i = 0; i < FLIPS; i++) { if (b < MIN) break; var s = Math.floor(b * f / 100) * 100; b += Math.random() < P ? s : -s; if (b >= CAP) { b = CAP; break; } }
      if (b < START) below++; if (b >= CAP) cap++; if (b < MIN) bust++;
    }
    return { below: below / R * 100, cap: cap / R * 100, bust: bust / R * 100 };
  }

  function done(why) {
    var fin = Math.max(0, Math.min(bal, CAP));
    var seq = flips.slice(), m = Math.max(1, seq.length);
    var k = replay(0.2, seq), allin = replay(1, seq);
    var tails = bets.filter(function (x) { return x.side === 't'; }).length, avgBet = bets.length ? bets.reduce(function (s, x) { return s + x.b; }, 0) / bets.length : 0;
    var everything = bets.some(function (x) { return x.b > 0.99; });
    T('coin_done', { why: why, fin: Math.round(fin / 1000), flips: n, tails: tails, avgbet: Math.round(avgBet * 100) });
    box.hidden = true; end.hidden = false;
    var head = why === 'cap' ? 'You reached the ₹2.5 lakh cap.' : why === 'bust' ? 'You went bust.' : 'You ended with ' + rs(fin) + '.';
    end.querySelector('.cf-head').textContent = head;
    end.querySelector('.cf-sub').textContent = why === 'cap' ? 'Only 21% of the 2016 players got here.' : why === 'bust' ? 'So did 28% of the 2016 players, with the coin in their favour.' :
      fin >= START ? 'The 2016 players averaged the equal of ₹91,000.' : 'You lost money on a coin that favoured you. Most people don\'t expect that.';
    var bt = end.querySelector('.cf-beat');
    if (beat !== null) { bt.hidden = false; bt.textContent = fin > beat ? 'You beat your friend\'s ' + rs(beat) + '.' : fin === beat ? 'A tie with your friend.' : 'Your friend\'s ' + rs(beat) + ' wins this time.'; }
    /* you vs the 20% rule on the same flips */
    var cmp = end.querySelector('.cf-cmp'); cmp.innerHTML = '';
    var s = el('svg', { viewBox: '0 0 ' + W + ' 150', role: 'img', 'aria-label': 'Your money and the 20% rule on the same flips. You ended with ' + rs(fin) + ', the 20% rule with ' + rs(k[k.length - 1]) + '.' }, cmp);
    /* only the flips you actually played; the scale follows the highest of the three lines */
    var top = Math.min(CAP, Math.max(START * 1.6, Math.max.apply(null, path.concat(k, allin)) * 1.1));
    function ln(a, cls) { return el('path', { d: a.map(function (v, i) { return (i ? 'L' : 'M') + (W * i / m).toFixed(1) + ' ' + (146 - 140 * Math.min(1, v / top)).toFixed(1); }).join(''), class: cls }, s); }
    el('line', { x1: 0, x2: W, y1: 146 - 140 * START / top, y2: 146 - 140 * START / top, class: 'cf-start' }, s);
    ln(allin, 'cf-allin'); var kp = ln(k, 'cf-kelly'); ln(path, 'cf-you');
    if (!still && kp.getTotalLength) { var L = kp.getTotalLength(); kp.style.strokeDasharray = L; kp.style.strokeDashoffset = L; kp.getBoundingClientRect(); kp.style.transition = 'stroke-dashoffset 2.2s cubic-bezier(.22,.61,.36,1)'; kp.style.strokeDashoffset = 0; }
    end.querySelector('.cf-kv').textContent = rs(k[k.length - 1]);
    end.querySelector('.cf-yv').textContent = rs(fin);
    end.querySelector('.cf-av').textContent = rs(allin[allin.length - 1]);
    end.querySelector('.cf-n').textContent = n + (n === 1 ? ' flip' : ' flips');
    var you = [];
    if (tails) you.push('You bet on tails ' + tails + (tails === 1 ? ' time' : ' times') + '. In 2016, 67% of players did too. Every tails bet was a bet against the odds.');
    if (everything) you.push('You bet everything at least once. About 3 in 10 players in 2016 did, and one tails ends the game.');
    if (avgBet > 0.3) you.push('Your average bet was ' + Math.round(avgBet * 100) + '% of your money. That is more than the coin\'s edge can carry.');
    else if (bets.length && avgBet < 0.1) you.push('Your average bet was ' + Math.round(avgBet * 100) + '% of your money. Safe, but slow: the edge was there to use.');
    end.querySelector('.cf-you-l').innerHTML = you.map(function (t) { return '<li>' + t + '</li>'; }).join('') || '<li>You kept your bets close to the edge. That\'s what professionals do.</li>';
    /* bet size and what happens */
    var rows = [5, 10, 20, 30, 40, 60, 100], tb = end.querySelector('.cf-size');
    tb.innerHTML = rows.map(function (f) {
      var c = crowd(f / 100);
      return '<li class="' + (f === 20 ? 'best' : '') + '"><span>' + (f === 100 ? 'Everything' : f + '%') + '</span>' +
        '<div class="cf-bars"><i class="lo" style="--w:' + c.below.toFixed(1) + '%"></i><i class="hi" style="--w:' + c.cap.toFixed(1) + '%"></i></div>' +
        '<b>' + Math.round(c.below) + '%</b><b class="g">' + Math.round(c.cap) + '%</b></li>';
    }).join('');
    setTimeout(function () { tb.classList.add('go'); }, 80);
    if (window.yoyFun && (why === 'cap' || (beat !== null && fin > beat))) setTimeout(function () { yoyFun.burst(end.querySelector('.cf-head'), true); }, 500);
    if (window.yoyShare) yoyShare.mount(document.getElementById('cfShare'), {
      from: 'coin', path: '/coin/?beat=' + Math.round(fin), title: 'Who do you know who would go bust?',
      why: 'In 2016, 28% of finance students and young professionals did. Send it with your result to beat.',
      result: 'Include my result',
      text: function (w) { return (w ? 'I turned ₹25,000 into ' + rs(fin) + ' on a coin that lands heads 60% of the time. Can you beat it? ' : '') + 'The coin-flip test: in 2016, 28% of finance students went bust on it.'; }
    });
    end.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }
  function reset() { bal = START; n = 0; flips = []; path = [START]; bets = []; busy = false; msg.textContent = 'Pick how much to bet, then heads or tails.'; coin.className = 'cf-coin is-h'; paint(); }
  end.querySelector('.cf-again').addEventListener('click', function () { end.hidden = true; box.hidden = false; reset(); box.scrollIntoView({ block: 'start' }); });
  reset();
})();

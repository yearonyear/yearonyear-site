/* Year on Year: spot the trap. Five made-up messages; tap Safe or Trap and learn the one sign in each. */
(function () {
  var Y = window.Y; if (!Y) return;
  var box = document.getElementById('trap'); if (!box) return;
  var T = Y.T, esc = Y.esc, reduce = Y.reduce;
  var M = [
    { id: 'power', kind: 'SMS', from: 'VM-EBILLS', text: 'Dear consumer, your electricity will be disconnected TONIGHT at 9:30 pm as last month’s bill is not updated. Call our officer now: 98XXX XXXXX', trap: true,
      tell: 'A rush, a threat and a personal mobile number. A real power company doesn’t cut you off with an SMS like this. Check your bill on its official app or website, never through a number in the message.' },
    { id: 'alert', kind: 'SMS', from: 'AX-YRBANK', text: '₹2,450 spent on your card ending 4417 at a grocery store on 12 Dec. Not you? Call the number on the back of your card.', trap: false,
      tell: 'It asks you for nothing, and it sends you to the number printed on your own card, not one inside the message. That’s how real alerts read.' },
    { id: 'otpcall', kind: 'Phone call', from: 'Unknown number', text: '“Sir, I’m calling from your bank’s card team. Your card will be blocked today. Please read me the 6-digit OTP we just sent, so I can stop it.”', trap: true,
      tell: 'Banks never ask for your OTP, PIN, CVV or password. The RBI says so plainly. An OTP works like your signature on a payment: whoever has it can spend your money.' },
    { id: 'otpself', kind: 'SMS', from: 'AD-YRBANK', note: 'You have just opened your bank app and tapped Log in. A second later this arrives:', text: '482913 is your OTP to log in to the YourBank app. Never share it with anyone, including bank staff.', trap: false,
      tell: 'You started it, it came at once, and you type it into your own app. That is exactly what an OTP is for. The danger starts only when someone else asks you for it.' },
    { id: 'upi', kind: 'UPI app', from: 'Request from “Refund Desk”', text: 'Receive ₹5,000 cashback. Enter your UPI PIN to receive the money.', trap: true,
      tell: 'You never need your UPI PIN to receive money. A PIN only ever sends money out. This request would have taken ₹5,000 from you.' }
  ];
  var i = 0, score = 0, picks = [];
  function marks() { return '<div class="tmarks" aria-hidden="true">' + M.map(function (m, k) { var c = k < picks.length ? (picks[k] ? ' ok' : ' no') : k === i ? ' now' : ''; return '<i class="' + c + '"></i>'; }).join('') + '</div>'; }
  function show() {
    var m = M[i];
    box.innerHTML = marks() + '<p class="tn">Message ' + (i + 1) + ' of ' + M.length + '</p>' +
      (m.note ? '<p class="tnote">' + esc(m.note) + '</p>' : '') +
      '<div class="tmsg' + (reduce ? '' : ' in') + '"><span class="tk">' + esc(m.kind) + ' &middot; ' + esc(m.from) + '</span><p>' + esc(m.text) + '</p></div>' +
      '<div class="tbtn"><button type="button" class="btn sm ok" data-v="0">Looks safe</button><button type="button" class="btn sm bad" data-v="1">It’s a trap</button></div><div class="tout"></div>';
    [].forEach.call(box.querySelectorAll('.tbtn button'), function (b) { b.addEventListener('click', function () { answer(b.getAttribute('data-v') === '1'); }); });
  }
  function answer(saidTrap) {
    var m = M[i], right = saidTrap === m.trap; if (picks.length > i) return;
    picks.push(right); if (right) score++;
    [].forEach.call(box.querySelectorAll('.tbtn button'), function (b) { b.disabled = true; if ((b.getAttribute('data-v') === '1') === saidTrap) b.classList.add('pick'); });
    var head = right ? (m.trap ? 'Well spotted. It’s a trap.' : 'Right, this one is real.') :
      (m.trap ? 'This one fools a lot of people. It’s a trap.' : 'Being careful is good. This one is actually real.');
    box.querySelector('.tout').innerHTML = '<div class="lesson ' + (m.trap ? 'tr' : 'sf') + '"><b>' + esc(head) + '</b><p>' + esc(m.tell) + '</p></div>' +
      '<button type="button" class="btn sm tnext">' + (i < M.length - 1 ? 'Next message' : 'See how you did') + '</button>';
    box.querySelector('.tmarks').outerHTML = marks();
    T('safe_answer', { id: m.id, n: i + 1, said: saidTrap ? 'trap' : 'safe', right: right ? 1 : 0 });
    var nx = box.querySelector('.tnext'); nx.addEventListener('click', function () { i++; if (i < M.length) show(); else end(); var t = box.getBoundingClientRect().top; if (t < 70 && box.scrollIntoView) box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    nx.focus({ preventScroll: true });
  }
  function end() {
    var said = score === M.length ? 'All five. You’d be hard to fool.' : score >= 3 ? score + ' of 5. You’re careful, and now you know the rest too.' : score + ' of 5. Now you know the signs, and that’s what counts.';
    box.innerHTML = marks() + '<h2 class="tend">' + esc(said) + '</h2>' +
      '<p class="tsub">Three habits that stop almost every one of these:</p><ol class="thab">' +
      '<li><b>Slow down.</b> A message that rushes or scares you is your signal to stop.</li>' +
      '<li><b>Keep your OTP, PIN and CVV to yourself.</b> Your bank will never ask for them.</li>' +
      '<li><b>Look it up yourself.</b> Use the number on your card or the official app, never one inside a message.</li></ol>' +
      '<div class="lesson"><b>If money does go:</b> call <a href="tel:1930">1930</a> straight away, or report it at cybercrime.gov.in. The sooner you report, the better the chance of stopping it.</div>' +
      '<div class="tbtn"><button type="button" class="btn sm alt tagain">Try again</button></div><div class="tshare"></div>';
    T('safe_end', { score: score });
    var sc = score;
    if (window.yoyShare) yoyShare.mount(box.querySelector('.tshare'), { from: 'safe', path: '/safe/', title: 'Send it to someone you look out for',
      why: 'Scam messages often reach parents and grandparents first. One minute here could save them a lot.',
      result: 'Include my score', text: function (r) { return 'Can you tell which money messages are scams? Five real-looking messages, one minute.' + (r ? ' I got ' + sc + ' of 5.' : ''); } });
    box.querySelector('.tagain').addEventListener('click', function () { i = 0; score = 0; picks = []; show(); });
  }
  show();
})();

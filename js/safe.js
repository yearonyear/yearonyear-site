/* Year on Year: scam simulator. Seven practice scenes on a pretend phone, built from tricks
   that India's cybercrime centre (I4C), the RBI, PIB and banks have warned about. Every name,
   number and link here is made up (".example" links cannot open), and every screen says PRACTICE. */
(function () {
  var Y = window.Y; if (!Y) return;
  var box = document.getElementById('trap'); if (!box) return;
  var T = Y.T, esc = Y.esc, reduce = Y.reduce;
  var START = 300000;
  function rs(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }

  /* A step: msgs (shown one by one), then choices. A choice either goes to another step,
     or ends the scene: r = 'good' | 'bad' | 'meh', loss = rupees gone, say = what happened. */
  var CHALLAN_LOST = 'The file was an app. It read your SMS, including OTPs, and three payments went out overnight.';
  var VOICE_LOST = 'Later you call them on their own number. They were at home all evening. The voice was copied by a computer.';
  var VOICE_OK = 'They picked up at home, puzzled. The voice was a copy.';
  var ARREST_OK = 'The helpline confirmed it was a scam. No agency arrests anyone on a video call.';
  var S = [
    { id: 'challan', app: 'wa', head: '+91 9X••• ••213', sub: 'Not in your contacts', trap: true,
      steps: {
        a: { msgs: [
              { t: 'Traffic e-Challan notice. Your vehicle MH••••12 has an unpaid fine of ₹500 for signal jumping. Pay today to avoid a court case and licence suspension.' },
              { file: 'eChallan_Pay.apk', size: '4.1 MB' },
              { t: 'Open the file to see the photo and pay.' }],
             ch: [
              { t: 'Open the file to see the photo', r: 'bad', loss: 38400, say: CHALLAN_LOST },
              { t: 'Ask which signal, and when', go: 'b' },
              { t: 'Look up my vehicle on the e-Challan site', r: 'good', say: 'No fine on your vehicle. The message was fake.' }] },
        b: { msgs: [{ me: 'Which signal? When was this?' }, { t: 'Sir all details are inside the file. Please install fast, the court list closes at 6 pm today.' }],
             ch: [
              { t: 'Fine, install it', r: 'bad', loss: 38400, say: CHALLAN_LOST },
              { t: 'Block the number and check the official site', r: 'good', say: 'No fine on your vehicle. The message was fake.' }] }
      },
      sign: 'A real fine never comes as an app file. A file ending in .apk installs an app, and a fake one can read your messages and OTPs. Check fines only on the official e-Challan site, typed in yourself.',
      src: 'PIB Fact Check warning on fake traffic challan messages, July 2026.' },

    { id: 'bankcall', app: 'call', head: 'YourBank', sub: '1600 ••• •••', trap: false,
      steps: {
        a: { msgs: [
              { t: 'This is an automated call from YourBank. A payment of ₹2,450 was made on your card ending 4417 at a grocery store, today at 7:12 pm.' },
              { t: 'If this was you, press 1. If it was not you, press 2 and we will block the card. We will never ask for your PIN, OTP or CVV.' }],
             ch: [
              { t: 'Press 1. It was me', r: 'good', say: 'Thank you, the call ended. Nothing else was asked.' },
              { t: 'Hang up and call the number on my card', r: 'good', say: 'The bank confirmed the alert was theirs. Careful and right.' },
              { t: 'It’s a scam. Hang up and ignore it', r: 'meh', say: 'This one was real. Ignoring it is safe, but if the payment had not been yours, the card would still be open.' }] }
      },
      sign: 'It asked you for nothing secret, and it came from a 1600 number. The RBI has told banks to use the 1600 series for service calls and 140 for sales calls. Even so, nobody on a call should ever get your OTP or PIN.',
      src: 'RBI circular to banks on the 1600xx number series, 17 January 2025.' },

    { id: 'jumped', app: 'sms', head: 'AX-YRBANK', sub: 'Bank alerts', trap: true,
      steps: {
        a: { msgs: [
              { t: 'Rs 2,000.00 credited to A/c XX4417 on 14-12 by UPI from refund.help@pay. Avl Bal Rs {BAL}.' },
              { sys: 'Two minutes later, a call from an unknown number:' },
              { t: '“Hello? Sorry ji, I sent ₹2,000 to the wrong number. It was for my mother’s medicines. I have sent you a request, please just approve it and return it. Please, it is urgent.”' }],
             ch: [
              { t: 'Open the request and approve it', go: 'b' },
              { t: 'Say: ask your bank to reverse it', r: 'good', say: 'The caller kept pleading, then hung up. Nobody contacted your bank. It was a setup.' },
              { t: 'Send ₹2,000 back to that number myself', r: 'meh', say: 'You lost nothing this time, but the ₹2,000 may itself be stolen money, and passing it on can get your own account frozen. Let the bank reverse it.' }] },
        b: { msgs: [{ upi: { from: 'refund.help@pay', amt: 20000, note: 'Return of amount' } }],
             ch: [
              { t: 'Enter my UPI PIN to return it', r: 'bad', loss: 20000, say: 'You paid ₹20,000, not ₹2,000. The small credit was bait.' },
              { t: 'Decline. They can go through their bank', r: 'good', say: 'Good call. Look at the request again: it was for ₹20,000, ten times what you were sent.' }] }
      },
      sign: 'A small amount arrives, then a sad call, then a much bigger request. Money sent by mistake is reversed by the bank, not by you. Your UPI PIN only ever sends money out.',
      src: 'SBI warning on the “jumped deposit” scam, October 2026; NPCI UPI safety rules.' },

    { id: 'otp', app: 'sms', head: 'AD-YRBANK', sub: 'Bank alerts', trap: false,
      steps: {
        a: { msgs: [
              { sys: 'You have just opened your bank’s app and tapped Log in. A second later:' },
              { t: '482913 is your OTP to log in to the YourBank app. Never share it with anyone, including bank staff.' }],
             ch: [
              { t: 'Type it into my bank app', r: 'good', say: 'You are logged in.' },
              { t: 'Don’t use it. It might be a scam', r: 'meh', say: 'This one was real. You started the login and it came at once, so it was meant for you.' }] }
      },
      sign: 'You started it, it came at once, and it goes into your own app. That is what an OTP is for. The danger starts the moment someone else asks you for it.',
      src: 'RBI: banks never ask for your password, PIN, OTP or CVV.' },

    { id: 'stocks', app: 'wa', head: 'Nifty Wealth Club VIP', sub: '238 members', trap: true,
      steps: {
        a: { msgs: [
              { from: 'Admin', t: 'Good morning members. Yesterday’s pick gave 18% in two days. Our institutional account gets IPO shares before the public.' },
              { from: '+91 8X••• ••470', t: 'Thank you sir! Made ₹42,000 this week 🙏' },
              { from: '+91 7X••• ••905', t: 'Withdrew to my bank today, very smooth' },
              { from: 'Admin', t: 'New members, start with any amount in our app. Guaranteed returns, our team does the trading. Link: nwc-trade.example' }],
             ch: [
              { t: 'Try a small amount: ₹10,000', go: 'b' },
              { t: 'Leave the group and report it', r: 'good', say: 'Smart. Most of those happy “members” were the scammers’ own numbers.' }] },
        b: { msgs: [
              { sys: 'Three days later, in their app:' },
              { app: { name: 'NWC Trade', bal: 16800, put: 10000 } },
              { from: 'Admin', t: 'Congratulations on 68%! Tomorrow a big IPO allotment. Add ₹50,000 now to get your share.' }],
             ch: [
              { t: 'Add ₹50,000. It’s clearly working', go: 'c' },
              { t: 'First, withdraw my ₹16,800', go: 'd' }] },
        c: { msgs: [
              { app: { name: 'NWC Trade', bal: 132000, put: 60000 } },
              { sys: 'You tap Withdraw:' },
              { t: 'Withdrawal on hold. Pay 15% tax on your profit (₹10,800) to release your funds.' }],
             ch: [
              { t: 'Pay the ₹10,800 tax', r: 'bad', loss: 70800, say: 'After the “tax” came a “verification fee”. Then the app stopped opening. The profits were never real.' },
              { t: 'Refuse and report it to 1930', r: 'bad', loss: 60000, say: 'Good that you stopped there, but the ₹60,000 you put in is gone. The profits on screen were never real.' }] },
        d: { msgs: [
              { sys: 'You tap Withdraw:' },
              { t: 'Withdrawal on hold. Pay 20% tax on your profit (₹1,360) first to release your funds.' }],
             ch: [
              { t: 'Pay the ₹1,360', r: 'bad', loss: 11360, say: 'Then came a “verification fee”, and the app stopped opening. The profits were never real.' },
              { t: 'Refuse and report it to 1930', r: 'bad', loss: 10000, say: 'You stopped early, but the ₹10,000 is gone. The profits on screen were never real.' }] }
      },
      sign: '“Guaranteed returns”, an app from a private link, profits that grow on screen, then a fee before you can withdraw. A real platform never asks you to pay to get your own money out.',
      src: 'I4C (Ministry of Home Affairs) advisory on WhatsApp and Telegram investment scams, July 2026.' },

    { id: 'arrest', app: 'video', head: 'Central Crime Bureau', sub: 'Officer on duty', trap: true,
      steps: {
        a: { msgs: [
              { t: '“This is Inspector Rao, Central Crime Bureau. A parcel booked in your name with fake passports and drugs was seized at the airport. There is a warrant against you.”' },
              { t: '“You are under digital arrest. Do not disconnect, and do not tell your family. Anyone you tell will also be charged.”' }],
             ch: [
              { t: 'Stay on the call and explain', go: 'b' },
              { t: 'Disconnect and call 1930', r: 'good', say: ARREST_OK }] },
        b: { msgs: [
              { me: 'I never sent any parcel. Please check, I have done nothing.' },
              { t: '“Then prove your money is clean. Move ₹1,00,000 to the government verification account we send you. It comes back in 24 hours after checks. Stay on camera.”' }],
             ch: [
              { t: 'Move the money to clear my name', r: 'bad', loss: 100000, say: 'Nothing came back. The “verification account” belonged to the scammers.' },
              { t: 'Disconnect and call 1930', r: 'good', say: ARREST_OK }] }
      },
      sign: 'Fear, a uniform, secrecy and a video call you must not leave. The government’s cybercrime centre says people making such video calls are not police, CBI, customs or judges. Real agencies never ask you to move money to “verify” it.',
      src: 'I4C (Ministry of Home Affairs) advisory on “digital arrest” scams.' },

    { id: 'voice', app: 'call', head: 'Unknown number', sub: '+91 6X••• ••382', trap: true,
      steps: {
        a: { msgs: [
              { t: 'A young relative’s voice, exactly, crying: “It’s me! I had an accident on the bike, someone is badly hurt and the police are here. I need ₹40,000 right now. Please don’t tell Mummy-Papa.”' }],
             ch: [
              { t: 'Send it. They sound terrified', r: 'bad', loss: 40000, say: VOICE_LOST },
              { t: 'Ask something only they would know', go: 'b' },
              { t: 'Hang up and call them on their saved number', r: 'good', say: VOICE_OK }] },
        b: { msgs: [
              { me: 'What did we eat at Nani’s house last Diwali?' },
              { t: '“Please, there’s no time for this! Just send it, I’ll explain later!”' }],
             ch: [
              { t: 'Send it anyway', r: 'bad', loss: 40000, say: VOICE_LOST },
              { t: 'Hang up and call them on their saved number', r: 'good', say: VOICE_OK }] }
      },
      sign: 'A computer can now copy a voice from a short clip online. Hang up and call back on the number you already have. Some families agree a code word for real emergencies.',
      src: 'Business Standard on AI voice-cloning scams in India, January 2026.' }
  ];

  var i = 0, right = 0, bal = START, res = [], timer = null;
  function marks() { return '<div class="tmarks" aria-hidden="true">' + S.map(function (s, k) { var c = k < res.length ? (res[k] === 'good' ? ' ok' : ' no') : k === i ? ' now' : ''; return '<i class="' + c + '"></i>'; }).join('') + '</div>'; }
  function balHtml() { return '<div class="sbal"><span>Your savings in this practice</span><b>' + rs(bal) + '</b></div>'; }
  var LABEL = { wa: 'Chat app', sms: 'Messages', video: 'Video call', call: 'Phone call' };

  function bubble(m) {
    if (m.sys) return '<p class="b sys">' + esc(m.sys) + '</p>';
    if (m.me) return '<div class="b me">' + esc(m.me) + '</div>';
    if (m.file) return '<div class="b them file"><span class="fi" aria-hidden="true">APK</span><span><b>' + esc(m.file) + '</b><small>' + esc(m.size) + ' · Android app</small></span></div>';
    if (m.upi) return '<div class="upi"><small>Payment request</small><b>' + rs(m.upi.amt) + '</b><span>From ' + esc(m.upi.from) + '</span><span>Note: ' + esc(m.upi.note) + '</span><em>Enter UPI PIN to pay</em></div>';
    if (m.app) { var g = m.app.bal - m.app.put; return '<div class="fapp"><small>' + esc(m.app.name) + ' · Portfolio</small><b>' + rs(m.app.bal) + '</b><span class="up">▲ ' + rs(g) + ' (' + Math.round(g / m.app.put * 100) + '%)</span><span>You put in ' + rs(m.app.put) + '</span></div>'; }
    var who = m.from ? '<small>' + esc(m.from) + '</small>' : '';
    return '<div class="b them">' + who + esc(m.t.replace('{BAL}', (bal + 2000).toLocaleString('en-IN'))).replace(/([a-z0-9-]+\.example)/g, '<u>$1</u>') + '</div>';
  }

  function show() {
    var s = S[i];
    box.innerHTML = marks() + '<p class="tn">Scene ' + (i + 1) + ' of ' + S.length + '</p>' + balHtml() +
      '<div class="sph sph-' + s.app + '"><div class="sph-top"><span>10:41</span><span class="pr">PRACTICE · not real</span></div>' +
      '<div class="sph-head"><b>' + esc(s.head) + '</b><small>' + esc(s.sub) + ' · ' + LABEL[s.app] + '</small></div>' +
      '<div class="sph-body"></div></div><div class="tch" aria-live="polite"></div><div class="tout" aria-live="polite"></div>';
    step('a');
  }
  function step(k) {
    var st = S[i].steps[k], body = box.querySelector('.sph-body'), ch = box.querySelector('.tch'), n = 0;
    ch.innerHTML = '';
    function next() {
      if (n >= st.msgs.length) return choices();
      var m = st.msgs[n++], d = document.createElement('div'); d.className = 'bw' + (reduce ? '' : ' in'); d.innerHTML = bubble(m); body.appendChild(d);
      body.scrollTop = body.scrollHeight;
      if (reduce || !window.setTimeout) next(); else timer = setTimeout(next, m.me ? 700 : 1500);
    }
    function choices() {
      ch.innerHTML = '<p class="tq">What do you do?</p>' + st.ch.map(function (c, j) { return '<button type="button" class="btn sm tc" data-j="' + j + '">' + esc(c.t) + '</button>'; }).join('');
      [].forEach.call(ch.querySelectorAll('.tc'), function (b) { b.addEventListener('click', function () { pick(k, st.ch[+b.getAttribute('data-j')]); }); });
    }
    next();
  }
  function pick(k, c) {
    clearTimeout(timer);
    T('safe_step', { id: S[i].id, step: k, go: c.go || c.r });
    if (c.go) return step(c.go);
    finishScene(c);
  }
  function finishScene(c) {
    var s = S[i]; res.push(c.r); if (c.r === 'good') right++;
    var lost = Math.min(c.loss || 0, bal); bal -= lost;
    box.querySelector('.tch').innerHTML = '';
    var head = c.r === 'good' ? (s.trap ? 'You saw through it.' : 'Right, this one was real.') : c.r === 'meh' ? (s.trap ? 'Safe this time, but not quite right.' : 'This one was real.') : 'This is how it gets people.';
    box.querySelector('.tout').innerHTML = '<div class="lesson ' + (c.r === 'good' ? 'sf' : 'tr') + '"><b>' + esc(head) + '</b><p>' + esc(c.say) + (lost ? ' <span class="lost">−' + rs(lost) + '</span>' : '') + '</p>' +
      '<p><b>' + (s.trap ? 'The sign' : 'How to tell') + ':</b> ' + esc(s.sign) + '</p><p class="src">Source: ' + esc(s.src) + '</p></div>' +
      '<button type="button" class="btn sm tnext">' + (i < S.length - 1 ? 'Next scene' : 'See how you did') + '</button>';
    var b = box.querySelector('.sbal b'); if (b) { b.textContent = rs(bal); if (lost && !reduce) { b.classList.remove('drop'); void b.offsetWidth; b.classList.add('drop'); } }
    box.querySelector('.tmarks').outerHTML = marks();
    T('safe_answer', { id: s.id, n: i + 1, said: c.r, right: c.r === 'good' ? 1 : 0, lost: lost });
    var nx = box.querySelector('.tnext');
    nx.addEventListener('click', function () { i++; if (i < S.length) show(); else end(); var t = box.getBoundingClientRect().top; if (t < 70 && box.scrollIntoView) box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    nx.focus({ preventScroll: true });
  }
  function end() {
    var n = S.length, said = right === n ? 'All seven. You’d be very hard to fool.' : right >= 5 ? right + ' of ' + n + '. Sharp. Now you know the rest too.' : right + ' of ' + n + '. These fool careful people every day. Now you know the signs.';
    box.innerHTML = marks() + '<h2 class="tend">' + esc(said) + '</h2>' +
      '<p class="tkept">You kept <b>' + rs(bal) + '</b> of your practice ' + rs(START) + '.</p>' +
      '<p class="tsub">Three habits that stop almost every one of these:</p><ol class="thab">' +
      '<li><b>Fear or hurry means stop.</b> Every scam here rushed you or scared you.</li>' +
      '<li><b>Call back on a number you already have.</b> The one on your card, the official site, your saved contact.</li>' +
      '<li><b>Your OTP and UPI PIN are yours alone.</b> A PIN only ever sends money out.</li></ol>' +
      '<div class="lesson"><b>If money does go:</b> call <a href="tel:1930">1930</a> straight away, or report it at cybercrime.gov.in. The sooner you report, the better the chance of stopping it. Suspicious calls and messages can also be reported on the government’s Sanchar Saathi site, under Chakshu.</div>' +
      '<div class="tbtn"><button type="button" class="btn sm alt tagain">Play again</button></div><div class="tshare"></div>';
    T('safe_end', { score: right, kept: bal });
    var sc = right;
    if (window.yoyShare) yoyShare.mount(box.querySelector('.tshare'), { from: 'safe', path: '/safe/', title: 'Send it to someone you look out for',
      why: 'Scam calls often reach parents and grandparents first. Two minutes here could save them a lot.',
      result: 'Include my score', text: function (r) { return 'A practice phone with seven real scam tricks from India: fake challans, “digital arrest”, stock tip groups, cloned voices. Can you get through it?' + (r ? ' I saw through ' + sc + ' of 7.' : ''); } });
    box.querySelector('.tagain').addEventListener('click', function () { i = 0; right = 0; bal = START; res = []; show(); });
  }
  show();
})();

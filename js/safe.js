/* Year on Year: scam simulator. Ten practice scenes on a pretend phone, built from tricks
   that India's cybercrime centre (I4C), the RBI, PIB and banks have warned about. Every name,
   number and link here is made up (".example" links cannot open), and every screen says PRACTICE. */
(function () {
  var Y = window.Y; if (!Y) return;
  var box = document.getElementById('trap'); if (!box) return;
  var T = Y.T, esc = Y.esc, reduce = Y.reduce;
  var START = 300000;
  function rs(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }

  /* A scene starts with a phone screen (app, head, sub). A step shows msgs one by one, then choices;
     a step may switch the screen with scr. A choice goes to another step, or ends the scene:
     r = 'good' | 'bad' | 'meh', loss = rupees gone, say = what happened, h = heading override. */
  var CHALLAN_LOST = 'The file was an app. It read your SMS, including OTPs, and three payments went out overnight.';
  var CHALLAN_OK = 'No fine on your vehicle. The message was fake.';
  var VOICE_LOST = 'Later you call them on their own number. They were at home all evening. The voice was copied by a computer.';
  var VOICE_OK = 'They picked up at home, puzzled. The voice was a copy.';
  var ARREST_OK = 'The helpline confirmed it was a scam. No agency questions or arrests anyone on a video call.';
  var STOCK_GONE = 'The profit on screen was never real, and nothing can be withdrawn.';
  var HACK_LOST = 'Later you ring Didi’s phone. Someone had taken over her chat account that morning and sent the same message to everyone in her contacts.';
  var HACK_OK = 'Didi picked up at home, surprised. Someone had taken over her chat account that morning and was messaging all her contacts.';
  var POWER_OK = 'Your bill was already paid and nothing was due. The message was fake.';
  var TASK_GONE = 'The wallet was only a web page showing whatever they typed. Nothing could be withdrawn.';
  var S = [
    { id: 'challan', app: 'wa', head: '+91 9X••• ••213', sub: 'Not in your contacts',
      steps: {
        a: { msgs: [
              { t: 'Traffic e-Challan notice. Your vehicle MH••••12 has an unpaid fine of ₹500 for signal jumping. Pay today to avoid a court case and licence suspension.' },
              { file: 'eChallan_Pay.apk', size: '4.1 MB' },
              { t: 'Open the file to see the photo and pay.' }],
             ch: [
              { t: 'Open the file to see the photo', r: 'bad', loss: 38400, say: CHALLAN_LOST },
              { t: 'Ask which signal, and when', go: 'b' },
              { t: 'Look up my vehicle on the e-Challan site', r: 'good', say: CHALLAN_OK }] },
        b: { msgs: [{ me: 'Which signal? When was this?' }, { t: 'Sir all details are inside the file. Please install fast, the court list closes at 6 pm today.' }],
             ch: [
              { t: 'Fine, install it', r: 'bad', loss: 38400, say: CHALLAN_LOST },
              { t: 'Block the number and look it up myself', r: 'good', say: CHALLAN_OK }] }
      },
      sign: 'A real fine never comes as an app file. A file ending in .apk installs an app, and a fake one can read your messages and OTPs. Check fines only on the official e-Challan site, typed in yourself.',
      src: 'PIB Fact Check warning on fake traffic challan messages, July 2026.' },

    { id: 'bankcall', app: 'call', head: 'YourBank', sub: '1600 ••• •••', real: true,
      steps: {
        a: { msgs: [
              { sys: 'This evening you bought groceries with your card. Now your phone rings:' },
              { t: 'This is an automated call from YourBank. A payment of ₹2,450 was made on your card ending 4417 at a grocery store, today at 7:12 pm.' },
              { t: 'If this was you, press 1. If it was not you, press 2 and we will block the card. We will never ask for your PIN, OTP or CVV.' }],
             ch: [
              { t: 'Press 1. It was me', r: 'good', say: 'The call ended. Nothing else was asked.' },
              { t: 'Hang up and call the number on my card', r: 'good', say: 'The bank confirmed the alert was theirs. Careful and right.' },
              { t: 'It’s a scam. Hang up and ignore it', r: 'meh', say: 'Ignoring it is safe, but it’s worth knowing what a real alert looks like, so you can trust the next one.' }] }
      },
      sign: 'It matched something you really did, asked for nothing secret, and came from a 1600 number. The RBI has told banks to use the 1600 series for service calls and 140 for sales calls. Even so, nobody on a call should ever get your OTP or PIN.',
      src: 'RBI circular to banks on the 1600xx number series, 17 January 2025.' },

    { id: 'jumped', app: 'sms', head: 'AX-YRBANK', sub: 'Bank alerts',
      steps: {
        a: { msgs: [
              { t: 'Rs 2,000.00 credited to A/c XX4417 on {DATE} by UPI from refund.help@paydemo. Avl Bal Rs {BAL}.' },
              { sys: 'Two minutes later, a call from an unknown number:' },
              { t: '“Hello? Sorry ji, I sent ₹2,000 to the wrong number. It was for my mother’s medicines. I have sent you a request, please just approve it and return it. Please, it is urgent.”' }],
             ch: [
              { t: 'Open my UPI app and check my balance first', go: 'b' },
              { t: 'Tell them to ask their bank to reverse it', r: 'good', say: 'The caller kept pleading, then hung up. Nobody contacted your bank. It was a setup.' },
              { t: 'Send ₹2,000 back to that number myself', r: 'meh', say: 'You lost nothing this time, but the ₹2,000 may itself be stolen money, and passing it on can get your own account frozen. Let the bank reverse it.' }] },
        b: { msgs: [{ sys: 'You open your UPI app. A request is waiting on the screen:' }, { upi: { from: 'refund.help@paydemo', amt: 20000, note: 'Return of amount' } }],
             ch: [
              { t: 'Enter my UPI PIN', r: 'bad', loss: 20000, say: 'You paid ₹20,000, not ₹2,000. The waiting request was the trap, and the small credit was bait.' },
              { t: 'Decline it. They can go through their bank', r: 'good', say: 'Good call. Look at the request again: ₹20,000, ten times what you were sent.' }] }
      },
      sign: 'A small amount arrives, then a sad call, then a much bigger request waiting in your UPI app. Money sent by mistake is reversed by the bank, not by you. You never need your UPI PIN to receive money, so read every screen before you enter it.',
      src: 'SBI warning on the “jumped deposit” scam, October 2026; NPCI UPI safety rules.' },

    { id: 'otp', app: 'sms', head: 'AD-YRBANK', sub: 'Bank alerts',
      steps: {
        a: { msgs: [
              { sys: 'You are logging in to your bank’s app. A second after you tap Log in:' },
              { t: '482913 is your OTP to log in to the YourBank app. Never share it with anyone, including bank staff.' }],
             ch: [
              { t: 'Type it into my bank app', go: 'b' },
              { t: 'Don’t use it. It might be a scam', r: 'meh', say: 'You started the login and it came at once, so it was meant for you.' }] },
        b: { scr: { app: 'call', head: 'YourBank Security', sub: '+91 8X••• ••611' },
             msgs: [
              { sys: 'You are in. Thirty seconds later, a call:' },
              { t: '“Good evening, YourBank security team. We saw a login just now from a new phone. To secure your account I am sending a code. Please read it to me so I can block the other device.”' },
              { t: 'AD-YRBANK: 771054 is your OTP to add a new payee. Never share it with anyone.' }],
             ch: [
              { t: 'Read the code so they can block it', r: 'bad', loss: 45000, say: 'That code added the caller as a payee. ₹45,000 went out within minutes.' },
              { t: 'Hang up and call the number on my card', r: 'good', h: 'You saw through it.', say: 'The bank had made no such call. The login was yours; the caller was not.' }] }
      },
      sign: 'The first OTP was real: you started it and typed it into your own app. The call was the trap. The moment someone else asks for a code, it’s a scam, and the SMS itself said what the code was really for.',
      src: 'RBI: banks never ask for your password, PIN, OTP or CVV.' },

    { id: 'power', app: 'sms', head: '+91 8X••• ••094', sub: 'Not in your contacts',
      steps: {
        a: { msgs: [
              { t: 'Dear Consumer, your electricity connection will be disconnected tonight at 9:30 pm because your previous month bill was not updated. Please contact our electricity officer immediately on 9X•••••271.' }],
             ch: [
              { t: 'Call the officer’s number', go: 'b' },
              { t: 'Check my bill in the electricity company’s own app', r: 'good', say: POWER_OK }] },
        b: { scr: { app: 'call', head: 'Electricity Officer', sub: '+91 9X••• ••271' },
             msgs: [
              { t: '“Sir, your last payment is not showing in our system. Pay a ₹10 update fee and it will be fixed. I am sending a link for our support app, install it and I will guide you step by step.”' },
              { sys: 'While you are still on the call, a message arrives:' },
              { t: 'Install BillHelp Support: billhelp-support.example' }],
             ch: [
              { t: 'Install it and pay the ₹10', r: 'bad', loss: 62000, say: 'The app let them see your screen. While you typed your card details for ₹10, they watched, and ₹62,000 went out that night.' },
              { t: 'Hang up and call the number on my bill', r: 'good', say: POWER_OK }] }
      },
      sign: 'A real disconnection notice gives you days to pay, not “tonight”, and no power company asks you to install an app or pay a small fee to a person on the phone. Check only in your electricity company’s own app or on the number printed on your bill. The same trick comes as a “KYC update” from a “bank”: the RBI says to check such requests only with your bank, on its own number.',
      src: 'PIB Fact Check on fake electricity disconnection messages, February 2023; RBI caution on frauds in the name of KYC updates, February 2024.' },

    { id: 'stocks', app: 'wa', head: 'Alpha Wealth Club VIP', sub: '238 members',
      steps: {
        a: { msgs: [
              { from: 'Admin', t: 'Good morning members. Yesterday’s pick gave 18% in two days. Our institutional account gets IPO shares before the public.' },
              { from: '+91 8X••• ••470', t: 'Thank you sir! Made ₹42,000 this week 🙏' },
              { from: '+91 7X••• ••905', t: 'Withdrew to my bank today, very smooth' },
              { from: 'Admin', t: 'New members can start with any amount in our app. Our SEBI-registered team does the trading, members average 4 to 5% a week. Link: awc-trade.example' }],
             ch: [
              { t: 'Try a small amount: ₹10,000', go: 'b' },
              { t: 'Ask for their registration number first', go: 'e' },
              { t: 'Leave the group and report it', r: 'good', say: 'Smart. Most of those happy “members” were the scammers’ own numbers.' }] },
        e: { msgs: [{ me: 'What is your SEBI registration number?' }, { from: 'Admin', t: 'INH0000•••••. Sir we are fully legal, see certificate. Seats are limited today only.' }],
             ch: [
              { t: 'Good enough. Try ₹10,000', go: 'b' },
              { t: 'Look the number up on SEBI’s own site', r: 'good', say: 'The number belonged to a different, real adviser, who has no app and no group. The scammers had borrowed it.' }] },
        b: { msgs: [
              { sys: 'Three days later, in their app:' },
              { app: { name: 'AWC Trade', bal: 16800, put: 10000 } },
              { from: 'Admin', t: 'Congratulations on 68%! Tomorrow a big IPO allotment. Add ₹50,000 now to get your share.' }],
             ch: [
              { t: 'Add ₹50,000. It’s clearly working', go: 'c' },
              { t: 'First, withdraw my ₹16,800', go: 'd' }] },
        c: { msgs: [
              { app: { name: 'AWC Trade', bal: 132000, put: 60000 } },
              { sys: 'You tap Withdraw:' },
              { t: 'Withdrawal on hold. Pay 15% tax on your profit (₹10,800) to release your funds.' }],
             ch: [
              { t: 'Pay the ₹10,800 tax', r: 'bad', loss: 70800, say: 'After the “tax” came a “verification fee”. Then the app stopped opening. ' + STOCK_GONE },
              { t: 'Refuse and report it to 1930', r: 'bad', loss: 60000, h: 'You stopped, but the money was already gone.', say: 'Reporting fast was right, and it gives the best chance of tracing the money. But the ₹60,000 you put in is stuck. ' + STOCK_GONE }] },
        d: { msgs: [
              { sys: 'You tap Withdraw:' },
              { t: 'Withdrawal on hold. Pay 20% tax on your profit (₹1,360) first to release your funds.' }],
             ch: [
              { t: 'Pay the ₹1,360', r: 'bad', loss: 11360, say: 'Then came a “verification fee”, and the app stopped opening. ' + STOCK_GONE },
              { t: 'Refuse and report it to 1930', r: 'bad', loss: 10000, h: 'You stopped, but the money was already gone.', say: 'Reporting fast was right, and it gives the best chance of tracing the money. But your ₹10,000 is stuck. ' + STOCK_GONE }] }
      },
      sign: 'Big steady returns, a registration you can’t check, an app from a private link, profits that grow on screen, then a fee before you can withdraw. A real platform never asks you to pay to get your own money out. Any adviser’s registration can be checked on SEBI’s own website.',
      src: 'I4C (Ministry of Home Affairs) advisory on WhatsApp and Telegram investment scams, July 2026.' },

    { id: 'hacked', app: 'wa', head: 'Sunita Didi', sub: 'Saved contact',
      steps: {
        a: { msgs: [
              { t: 'Hi, are you free? Need a small help, urgent' },
              { t: 'I am at the hospital with Papa and my UPI is not working. Can you send ₹18,000 to the hospital desk? I will return it tonight.' },
              { t: 'Pay to cityhosp.desk@paydemo. Please hurry, they won’t start until it’s paid 🙏' }],
             ch: [
              { t: 'Send it. It’s Didi', r: 'bad', loss: 18000, say: HACK_LOST },
              { t: 'Reply: call me, I’ll pay right away', go: 'b' },
              { t: 'Call Didi on her phone number', r: 'good', say: HACK_OK }] },
        b: { msgs: [{ me: 'Call me na, I’ll pay right away' }, { t: 'Can’t talk, doctor is with us and the network is bad. Please just send, I’ll explain everything later' }],
             ch: [
              { t: 'She seems really stressed. Send it', r: 'bad', loss: 18000, say: HACK_LOST },
              { t: 'Ring her phone, not this chat', r: 'good', say: HACK_OK }] }
      },
      sign: 'A message can come from a name you have saved and still not be from that person. Scammers take over chat accounts by tricking the owner into sharing a six-digit code. A normal phone call to the person settles it in a minute. Turning on two-step verification in your own chat app makes your account much harder to take.',
      src: 'I4C (Ministry of Home Affairs) advisory on criminals taking over WhatsApp accounts to cheat people.' },

    { id: 'arrest', app: 'call', head: 'FastShip Courier', sub: '+91 2X••• ••740',
      steps: {
        a: { msgs: [
              { t: 'Automated message: Your parcel booked to Taiwan has been held by customs for illegal items. To speak to our officer, press 9. Otherwise legal action will start in 2 hours.' }],
             ch: [
              { t: 'Press 9. I haven’t sent any parcel', go: 'b' },
              { t: 'Hang up. I haven’t sent any parcel', r: 'good', say: 'Nothing more happened. There was never a parcel.' }] },
        b: { scr: { app: 'video', head: 'Special Investigation Desk', sub: 'Officer on duty' },
             msgs: [
              { sys: 'You are put through. Then a video call, from someone in uniform:' },
              { t: '“The parcel in your name has fake passports and drugs. Your Aadhaar is linked to a money-laundering case. From now you are under investigation and must stay on camera.”' },
              { t: '“Do not disconnect, and do not tell your family. Anyone you tell will also be charged.”' }],
             ch: [
              { t: 'Stay on the call and explain', go: 'c' },
              { t: 'Disconnect and call 1930', r: 'good', say: ARREST_OK }] },
        c: { msgs: [
              { me: 'I never sent any parcel. Please check, I have done nothing.' },
              { t: '“Then prove your money is clean. Move ₹1,00,000 to the government verification account we send you. It comes back in 24 hours after checks. Stay on camera.”' }],
             ch: [
              { t: 'Move the money to clear my name', r: 'bad', loss: 100000, say: 'Nothing came back. The “verification account” belonged to the scammers.' },
              { t: 'Disconnect and call 1930', r: 'good', say: ARREST_OK }] }
      },
      sign: 'This is the scam the news calls “digital arrest”: fear, a uniform, secrecy and a video call you must not leave. The government’s cybercrime centre says people making such video calls are not police, CBI, customs or judges. Real agencies never ask you to move money to “verify” it.',
      src: 'I4C (Ministry of Home Affairs) advisory on “digital arrest” scams.' },

    { id: 'tasks', app: 'wa', head: '+91 7X••• ••518', sub: 'Not in your contacts',
      steps: {
        a: { msgs: [
              { t: 'Hello! I am Priya from a digital marketing agency. We are hiring part-time, work from home. Just like videos and rate shops on maps. Earn ₹1,500 to ₹5,000 a day. Interested?' }],
             ch: [
              { t: 'Sure, what do I have to do?', go: 'b' },
              { t: 'Ignore it and block the number', r: 'good', say: 'Nothing more came. A real job doesn’t pay you to like videos.' }] },
        b: { msgs: [
              { t: 'Like these 3 videos and send screenshots. You get ₹150.' },
              { sys: 'You do it. A minute later your bank texts you: ₹150 has come into your account by UPI. Then:' },
              { t: 'Good work! 👏 Now our prepaid task: put in ₹5,000 and get ₹6,500 back in 30 minutes. Use our wallet: taskpay.example' }],
             ch: [
              { t: 'Try the ₹5,000 task', go: 'c' },
              { t: 'Stop here and block them', r: 'good', say: 'The ₹150 was bait to win your trust. The money was meant to come from the next step.' }] },
        c: { msgs: [
              { app: { name: 'TaskPay', kind: 'Wallet', bal: 6500, put: 5000 } },
              { t: 'Next set of tasks needs ₹30,000 to unlock. Your full balance pays out after the set is complete.' }],
             ch: [
              { t: 'Put in ₹30,000 to unlock it', r: 'bad', loss: 35000, say: 'The next set needed ₹80,000. Then the group went quiet. ' + TASK_GONE },
              { t: 'Withdraw my ₹6,500 first', r: 'bad', loss: 5000, h: 'You stopped, but the ₹5,000 was already gone.', say: 'The withdrawal “needs the set completed”. ' + TASK_GONE + ' Calling 1930 quickly gives the best chance of tracing it.' }] }
      },
      sign: 'Easy money for likes or ratings, a small payment to win your trust, then “prepaid tasks” that need bigger and bigger deposits, with a balance you can see but never withdraw. A real job pays you. It never asks you to pay in first.',
      src: 'Ministry of Home Affairs on task-based part-time job frauds, December 2023.' },

    { id: 'voice', app: 'call', head: 'Unknown number', sub: '+91 6X••• ••382',
      steps: {
        a: { msgs: [
              { sys: 'The voice sounds just like a young relative of yours, crying:' },
              { t: '“It’s me! I had an accident on the bike, someone is badly hurt and the police are here. I need ₹40,000 right now. Please don’t tell Mummy-Papa.”' }],
             ch: [
              { t: 'Send it. They sound terrified', r: 'bad', loss: 40000, say: VOICE_LOST },
              { t: 'Ask something only they would know', go: 'b' },
              { t: 'Hang up and call them on their saved number', r: 'good', say: VOICE_OK }] },
        b: { msgs: [
              { me: 'What did we eat at Nani’s house last Diwali?' },
              { t: '“Nani’s kheer, what else! Please, there’s no time, just send it, I’ll explain later!”' }],
             ch: [
              { t: 'They knew. Send it', r: 'bad', loss: 40000, say: VOICE_LOST + ' Kheer at Diwali was a lucky guess.' },
              { t: 'Hang up and call them on their saved number', r: 'good', say: VOICE_OK }] }
      },
      sign: 'A computer can now copy a voice from a short clip online, and a lucky guess can pass a quiz. Hang up and call back on the number you already have. Some families agree a code word for real emergencies.',
      src: 'Business Standard on AI voice-cloning scams in India, January 2026.' }
  ];

  var i = 0, right = 0, bal = START, res = [], timer = null;
  function marks() { return '<div class="tmarks" aria-hidden="true">' + S.map(function (s, k) { var r = res[k], c = k < res.length ? (r === 'good' ? ' ok' : r === 'meh' ? ' mh' : ' no') : k === i ? ' now' : ''; return '<i class="' + c + '"></i>'; }).join('') + '</div>'; }
  function balHtml() { return '<div class="sbal"><span>Your savings in this practice</span><b>' + rs(bal) + '</b></div>'; }
  var LABEL = { wa: 'Chat app', sms: 'Messages', video: 'Video call', call: 'Phone call' };
  var today = (function () { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '-' + ('0' + (d.getMonth() + 1)).slice(-2); })();

  function bubble(m) {
    if (m.sys) return '<p class="b sys">' + esc(m.sys) + '</p>';
    if (m.me) return '<div class="b me">' + esc(m.me) + '</div>';
    if (m.file) return '<div class="b them file"><span class="fi" aria-hidden="true">APK</span><span><b>' + esc(m.file) + '</b><small>' + esc(m.size) + '</small></span></div>';
    if (m.upi) return '<div class="upi"><i class="wm">PRACTICE</i><small>Payment request</small><b>' + rs(m.upi.amt) + '</b><span>From ' + esc(m.upi.from) + '</span><span>Note: ' + esc(m.upi.note) + '</span><em>Enter UPI PIN to pay</em></div>';
    if (m.app) { var g = m.app.bal - m.app.put; return '<div class="fapp"><i class="wm">PRACTICE</i><small>' + esc(m.app.name) + ' · ' + (m.app.kind || 'Portfolio') + '</small><b>' + rs(m.app.bal) + '</b><span class="up">▲ ' + rs(g) + ' (' + Math.round(g / m.app.put * 100) + '%)</span><span>You put in ' + rs(m.app.put) + '</span></div>'; }
    var who = m.from ? '<small>' + esc(m.from) + '</small>' : '';
    var t = m.t.replace('{BAL}', (bal + 2000).toLocaleString('en-IN')).replace('{DATE}', today);
    return '<div class="b them">' + who + esc(t).replace(/([a-z0-9-]+\.example)/g, '<u>$1</u>') + '</div>';
  }
  function screen(o) {
    var ph = box.querySelector('.sph'); ph.className = 'sph sph-' + o.app;
    ph.querySelector('.sph-head').innerHTML = '<b>' + esc(o.head) + '</b><small>' + esc(o.sub) + ' · ' + LABEL[o.app] + '</small>';
  }

  function show() {
    box.innerHTML = marks() + '<p class="tn">Scene ' + (i + 1) + ' of ' + S.length + '</p>' + balHtml() +
      '<div class="sph"><div class="sph-top"><span>10:41</span><span class="pr">PRACTICE · not real</span></div>' +
      '<div class="sph-head"></div><div class="sph-body"></div></div><div class="tch" aria-live="polite"></div><div class="tout" aria-live="polite"></div>';
    screen(S[i]); step('a');
  }
  function step(k) {
    var st = S[i].steps[k], body = box.querySelector('.sph-body'), ch = box.querySelector('.tch'), n = 0;
    ch.innerHTML = '';
    if (st.scr) { screen(st.scr); body.innerHTML = ''; }
    function next() {
      if (n >= st.msgs.length) return choices();
      var m = st.msgs[n++], d = document.createElement('div'); d.className = 'bw' + (reduce ? '' : ' in'); d.innerHTML = bubble(m); body.appendChild(d);
      body.scrollTop = body.scrollHeight;
      if (reduce) next(); else timer = setTimeout(next, m.me ? 700 : m.sys ? 1000 : 1600);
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
    var head = c.h || (c.r === 'good' ? (s.real ? 'Right, this one was real.' : 'You saw through it.') : c.r === 'meh' ? (s.real || s.id === 'otp' ? 'This one was real.' : 'Safe this time, but not quite right.') : 'This is how it gets people.');
    box.querySelector('.tout').innerHTML = '<div class="lesson ' + (c.r === 'good' ? 'sf' : c.r === 'meh' ? 'mh' : 'tr') + '"><b>' + esc(head) + '</b><p>' + esc(c.say) + (lost ? ' <span class="lost">−' + rs(lost) + '</span>' : '') + '</p>' +
      '<p><b>' + (s.real ? 'How to tell' : 'The sign') + ':</b> ' + esc(s.sign) + '</p><p class="src">Source: ' + esc(s.src) + '</p></div>' +
      '<button type="button" class="btn sm tnext">' + (i < S.length - 1 ? 'Next scene' : 'See how you did') + '</button>';
    var b = box.querySelector('.sbal b'); if (b) { b.textContent = rs(bal); if (lost && !reduce) { b.classList.remove('drop'); void b.offsetWidth; b.classList.add('drop'); } }
    box.querySelector('.tmarks').outerHTML = marks();
    T('safe_answer', { id: s.id, n: i + 1, said: c.r, right: c.r === 'good' ? 1 : 0, lost: lost });
    if (c.r === 'good' && window.yoyFun) setTimeout(function () { yoyFun.burst(box.querySelector('.lesson b')); }, 200);
    var nx = box.querySelector('.tnext');
    nx.addEventListener('click', function () { i++; if (i < S.length) show(); else end(); var t = box.getBoundingClientRect().top; if (t < 70 && box.scrollIntoView) box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); });
    nx.focus({ preventScroll: true });
  }
  function end() {
    var n = S.length, said = right === n ? 'All ten right. You’d be very hard to fool.' : right >= 7 ? right + ' of ' + n + ' right. Sharp. Now you know the rest too.' : right + ' of ' + n + ' right. These fool careful people every day. Now you know the signs.';
    box.innerHTML = marks() + '<h2 class="tend">' + esc(said) + '</h2>' +
      '<p class="tkept">You kept <b>' + rs(bal) + '</b> of your practice ' + rs(START) + '.</p>' +
      '<p class="tsub">Three habits that stop almost every one of these:</p><ol class="thab">' +
      '<li><b>Fear, hurry or easy money means stop.</b> Every scam here rushed you, scared you or promised too much.</li>' +
      '<li><b>Call back on a number you already have.</b> The one on your card, the official site, your saved contact.</li>' +
      '<li><b>Your OTP and UPI PIN are yours alone.</b> You never need a PIN to receive money.</li></ol>' +
      '<div class="lesson"><b>If money does go:</b> call <a href="tel:1930">1930</a> straight away, or report it at cybercrime.gov.in. The sooner you report, the better the chance of stopping it. Suspicious calls and messages can also be reported on the government’s Sanchar Saathi site, under Chakshu.</div>' +
      '<div class="tbtn"><a class="btn sm" href="../ready/index.html" data-track="safe_to_ready">Next: could your savings take a sudden bill?</a> <button type="button" class="btn sm alt tagain">Play again</button></div><div class="tshare"></div>';
    T('safe_end', { score: right, kept: bal });
    if (window.yoyFun) setTimeout(function () { if (right >= 7) yoyFun.burst(box.querySelector('.tend'), right >= 9); yoyFun.badge('safe'); }, 500);
    var sc = right;
    if (window.yoyShare) yoyShare.mount(box.querySelector('.tshare'), { from: 'safe', path: '/safe/', title: 'Send it to someone you look out for',
      why: 'Scam calls often reach parents and grandparents first. A few minutes here could save them a lot.',
      result: 'Include my score', text: function (r) { return 'A practice phone with ten calls and messages. Some are scams catching people in India right now (fake challans, “digital arrest”, stock tip groups, part-time job tasks, cloned voices), some are real. Free, no sign-up, a few minutes. Can you tell which is which?' + (r ? ' I got ' + sc + ' of ' + S.length + ' right.' : ''); } });
    box.querySelector('.tagain').addEventListener('click', function () { i = 0; right = 0; bal = START; res = []; show(); });
  }
  show();
})();

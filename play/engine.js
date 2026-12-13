/* Postings: a money game for forces families. Year on Year LLP.
   All amounts are in today's rupees and made-up, for learning only.
   Pure game logic, no page code, so it can be tested on its own. */
(function (root) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Real (after-inflation) yearly rates. Made-up, for learning only.
  var INFL = 0.06;            // used to shrink fixed loan payments in real terms
  var CASH = -0.025;          // bank savings: 3.5% interest, 6% price rise
  var FD = 0.005;             // bank deposits after retirement
  var PF = 0.011;             // provident fund: 7.1% minus 6%
  var HOUSE = -0.005;         // flat value, after the price rise
  var PAYG = 0.015;           // pay rise above prices, promotions included
  var RETS = [-0.16, -0.08, -0.02, 0.03, 0.06, 0.08, 0.10, 0.13, 0.17, 0.21];
  var START = 23, RETIRE = 54, END = 70, CRASH = 33;
  var LIFE = [0, 9000, 22000];            // extra monthly spend: simple, comfortable, big
  var LIFEFAM = [-0.3, 0.3, 0.7];          // yearly effect on family mood
  var LIFENAME = ['Simple', 'Comfortable', 'Big'];

  function round(x, to) { to = to || 1000; return Math.round(x / to) * to; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function emiFor(p, rate, years) {
    var r = rate / 12, n = years * 12;
    return p * r / (1 - Math.pow(1 + r, -n));
  }

  function newGame(seed) {
    var r = rng(seed), rets = {};
    for (var a = START; a <= END; a++) rets[a] = RETS[Math.floor(r() * RETS.length)];
    rets[CRASH] = 0.24; rets[CRASH + 1] = 0.14;   // the recovery after the fall
    var s = {
      seed: seed, age: START, chapter: 0,
      cash: 60000, safety: 0, safetyMonths: 0, fd: 0, pot: 0, potIn: 0, potGrowth: 0,
      pf: 0, house: 0, loans: [], fixed: [],
      family: 60, pay: 65000, spouse: 0, spouseFrom: 0, spouseTo: 0,
      base: 28000, life: 1, auto: 25, extras: [], school: 0, schoolTo: 0, rent: 0,
      pension: 0, commuted: 0, second: 0, secondFrom: 0, secondTo: 0,
      flags: {}, intBy: {}, hist: [], moments: [], interest: 0, lifeSpent: 0, retired: false,
      shadowMixed: 0, soldAmt: 0, soldShadow: 0, soldCash: 0, protect: null,
      rets: rets,
      luck: { cousin: r(), biz: r(), tipMonths: 3 + Math.floor(r() * 6) },
      seen: {}, lastCrisis: -99
    };
    snap(s);
    return s;
  }

  function bank(s) { return s.cash + s.safety + s.fd; }
  function debt(s) { return s.loans.reduce(function (t, l) { return t + l.bal; }, 0); }
  function emis(s) { return s.loans.reduce(function (t, l) { return t + (l.bal > 0 ? (l.rev ? l.bal * 0.03 : l.emi) : 0); }, 0); }
  function net(s) { return bank(s) + s.pot + s.house + s.pf - debt(s); }
  function monthlySpend(s) {
    var x = s.base + LIFE[s.life] + s.rent + s.school / 12;
    s.extras.forEach(function (e) { if (s.age >= e.from && s.age < e.to) x += e.amt; });
    s.fixed.forEach(function (f) { if (s.age >= f.from && s.age < f.to) x += f.amt; });
    return x;
  }
  function income(s) {
    var x = 0;
    if (!s.retired) x += s.pay;
    else x += s.pension - s.commuted + (s.age >= RETIRE + 15 ? s.commuted : 0);
    if (s.spouse && s.age >= s.spouseFrom && s.age < s.spouseTo) x += s.spouse;
    if (s.second && s.age >= s.secondFrom && s.age < s.secondTo) x += s.second;
    return x;
  }
  function snap(s) {
    s.hist.push({ age: s.age, net: Math.round(net(s)), bank: Math.round(bank(s)), pot: Math.round(s.pot), debt: Math.round(debt(s)), family: Math.round(s.family) });
  }
  function fam(s, d) { s.family = clamp(s.family + d, 0, 100); }

  function addLoan(s, name, amt, rate, years) {
    if (amt <= 0) return;
    s.loans.push({ name: name, bal: amt, rate: rate, emi: emiFor(amt, rate, years), orig: amt });
  }
  // Take money out: bank first, then the safety fund, then investments, then a loan.
  function spend(s, amt, loanRate, loanName) {
    var parts = { cash: 0, safety: 0, pot: 0, loan: 0 };
    var t = Math.min(Math.max(s.cash, 0), amt); s.cash -= t; amt -= t; parts.cash = t;
    t = Math.min(s.safety, amt); s.safety -= t; amt -= t; parts.safety = t;
    t = Math.min(s.fd, amt); s.fd -= t; amt -= t; parts.cash += t;
    t = Math.min(s.pot, amt); s.pot -= t; amt -= t; parts.pot = t;
    if (amt > 0) { addLoan(s, loanName || 'Personal loan', amt, loanRate || 0.16, 4); parts.loan = amt; }
    return parts;
  }
  function plan(s, amt) { // preview of spend() without changing anything
    var c = Math.max(s.cash, 0) + s.fd, out = { cash: 0, safety: 0, pot: 0, loan: 0 };
    out.cash = Math.min(c, amt); amt -= out.cash;
    out.safety = Math.min(s.safety, amt); amt -= out.safety;
    out.pot = Math.min(s.pot, amt); amt -= out.pot;
    out.loan = Math.max(0, amt);
    return out;
  }

  // One year passes.
  function year(s) {
    var a = s.age, m = monthlySpend(s), inc = income(s);
    var out = 0, interest = 0;
    s.loans.forEach(function (l) {
      if (l.bal <= 0 || l.rev) return;
      var i = l.bal * l.rate, p = Math.min(l.emi * 12, l.bal + i);
      l.bal = (l.bal + i - p) / (1 + INFL); l.emi = l.emi / (1 + INFL);
      if (l.bal < 500) l.bal = 0;
      out += p; interest += i; s.intBy[l.name] = (s.intBy[l.name] || 0) + i;
    });
    s.loans = s.loans.filter(function (l) { return l.bal > 0; });
    s.interest += interest;
    s.fixed.forEach(function (f) { f.amt = f.amt / (1 + INFL); });
    if (!s.retired) s.pf = s.pf * (1 + PF) + s.pay * 0.1 * 12;
    else s.pf = s.pf * (1 + PF);
    s.lifeSpent += LIFE[s.life] * 12;
    var surplus = inc * 12 - m * 12 - out;
    // card debt: pay what you can from what's left, interest runs on the rest
    var cd0 = s.loans.filter(function (l) { return l.rev; })[0];
    if (cd0) {
      var ci = cd0.bal * 0.24, cp = Math.max(0, Math.min(surplus, cd0.bal + ci));
      cd0.bal = (cd0.bal + ci - cp) / (1 + INFL); surplus -= cp; s.interest += ci; s.intBy[cd0.name] = (s.intBy[cd0.name] || 0) + ci;
      if (cd0.bal < 500) { cd0.bal = 0; s.loans = s.loans.filter(function (l) { return l.bal > 0; }); }
    }
    if (surplus > 0) {
      var target = s.safetyMonths * m;
      var need = Math.max(0, target - s.safety), t = Math.min(need, surplus);
      s.safety += t; surplus -= t;
      var toPot = s.cash < 0 ? 0 : surplus * s.auto / 100;
      s.pot += toPot; s.potIn += toPot; s.cash += surplus - toPot;
    } else {
      s.cash += surplus;
    }
    var g = s.pot * s.rets[a]; s.pot += g; s.potGrowth += g;
    if (s.soldAmt) s.soldShadow *= 1 + s.rets[a];
    if (s.soldAmt) s.soldCash *= 1 + CASH;
    if (s.cash > 0) s.cash *= 1 + CASH;
    s.safety *= 1 + CASH; s.fd *= 1 + FD; s.house *= 1 + HOUSE;
    if (s.flags.mixed && a < 45) s.shadowMixed = (s.shadowMixed + 48000) * (1 + s.rets[a]);
    else if (s.flags.mixed) s.shadowMixed *= 1 + s.rets[a];
    if (s.cash < 0) {
      // cover a shortfall from savings first, borrow only for the rest
      var short = -s.cash; s.cash = 0;
      var t2 = Math.min(s.safety, short); s.safety -= t2; short -= t2;
      t2 = Math.min(s.fd, short); s.fd -= t2; short -= t2;
      t2 = Math.min(s.pot, short); s.pot -= t2; short -= t2;
      s.cash = -short;
    }
    if (s.cash < 0) {
      var owe = -s.cash; s.cash = 0;
      var cd = s.loans.filter(function (l) { return l.rev; })[0];
      if (cd) cd.bal += owe;
      else s.loans.push({ name: 'Card and personal loans', bal: owe, rate: 0.24, emi: 0, rev: true, orig: owe });
      s.flags.cardDebt = true;
      cd = s.loans.filter(function (l) { return l.rev; })[0];
      if (cd.bal > 12 * Math.max(income(s), 30000) && s.life > 0) { s.life = 0; s.flags.forcedCut = s.age; fam(s, -4); }
      // lenders stop lending: the family has to go without instead
      var cap = 24 * Math.max(income(s), 30000);
      if (cd.bal > cap) { cd.bal = cap; s.flags.hardship = (s.flags.hardship || 0) + 1; fam(s, -6); }
    }
    // spare bank money goes to card debt first (and, once retired, investments too)
    var cdx = s.loans.filter(function (l) { return l.rev; })[0];
    if (cdx) {
      var spare = Math.max(0, s.cash), u = Math.min(spare, cdx.bal); s.cash -= u; cdx.bal -= u;
      u = Math.min(s.fd, cdx.bal); s.fd -= u; cdx.bal -= u;
      if (s.retired) { u = Math.min(s.pot, cdx.bal); s.pot -= u; cdx.bal -= u; }
      if (cdx.bal < 500) s.loans = s.loans.filter(function (l) { return !l.rev; });
    }
    fam(s, LIFEFAM[s.life] + (60 - s.family) * 0.03);
    if (!s.retired) s.pay *= 1 + PAYG;
    s.age++;
    if (s.age === 35) s.protect = { savings: Math.round(bank(s) + s.pot - debt(s)), term: !!s.flags.term, mixed: !!s.flags.mixed };
    snap(s);
  }

  // ---------- cards ----------
  function L(x) { return fmtL(x); }
  function fmtL(x) {
    x = Math.round(x);
    var neg = x < 0; x = Math.abs(x);
    var str;
    if (x >= 1e7) str = (x / 1e7).toFixed(x >= 1e8 ? 1 : 2).replace(/\.?0+$/, '') + ' crore';
    else if (x >= 1e5) str = (x / 1e5).toFixed(x >= 1e6 ? 1 : 2).replace(/\.?0+$/, '') + ' lakh';
    else str = x.toLocaleString('en-IN');
    return (neg ? '−' : '') + '₹' + str;
  }
  function payParts(p) {
    var c = [];
    if (p.cash) c.push(L(p.cash) + ' from the bank');
    if (p.safety) c.push(L(p.safety) + ' from the safety fund');
    if (p.pot) c.push(L(p.pot) + ' from investments');
    if (p.loan) c.push(L(p.loan) + ' as a loan');
    return c;
  }
  function moment(s, key, text, amt, tone) { s.moments.push({ key: key, age: s.age, text: text, amt: amt, tone: tone }); }

  var CHAPTERS = [
    { from: 23, title: 'First posting', place: 'A fighter base in Punjab', blurb: 'You are 23, single, and newly commissioned.' },
    { from: 28, title: 'Married, then the mountains', place: 'A high-altitude station', blurb: 'You are 28. Two families are planning a wedding.' },
    { from: 33, title: 'Two children and a bad year', place: 'A training command in the south', blurb: 'You are 33. Your second child has just been born.' },
    { from: 38, title: 'Staff years', place: 'Air Headquarters, New Delhi', blurb: 'You are 38. Long days, school runs, ageing parents.' },
    { from: 44, title: 'Senior years', place: 'Commanding a unit in the east', blurb: 'You are 44. Retirement is about ten years away.' },
    { from: 53, title: 'Hanging up the uniform', place: 'Your last posting', blurb: 'You are 53. Retirement comes next year.' },
    { from: 54, title: 'Second innings', place: 'The city you chose to settle in', blurb: 'You are 54 and retired. The rest of the day is yours.' }
  ];

  var CARDS = [
    { id: 'salary', age: 23, title: 'Your first salary',
      text: function (s) { return 'Your first full salary has landed: ' + L(s.pay) + ' after deductions. The mess bill is paid. The rest is yours to decide.'; },
      options: [
        { label: 'Live it up. You earned it.', chips: function () { return ['Lifestyle: Big', 'Investing: nothing yet']; },
          go: function (s) { s.life = 2; s.auto = 0; return 'New phone, weekends in Chandigarh, the works.'; } },
        { label: 'Enjoy some, invest a quarter of what\'s left', chips: function () { return ['Lifestyle: Comfortable', 'Investing: 25% of leftover']; },
          go: function (s) { s.life = 1; s.auto = 25; return 'A sensible start. You still go to Chandigarh, just not every weekend.'; } },
        { label: 'Keep it simple, invest half of what\'s left', chips: function () { return ['Lifestyle: Simple', 'Investing: 50% of leftover', 'Family mood −']; },
          go: function (s) { s.life = 0; s.auto = 50; fam(s, -2); return 'Your coursemates start calling you the CFO. You don\'t mind much.'; } }
      ],
      why: 'What you spend in your first year tends to become what feels normal. Raising it later is easy. Cutting it back is hard. You can change your plan any time from the Monthly plan button.' },

    { id: 'car', age: 24, title: 'The car question',
      text: function () { return 'Three of your coursemates have bought new SUVs on loan. The dealer near the base offers you one: ₹12 lakh, nothing down.'; },
      options: [
        { label: 'Buy the SUV on a loan', chips: function () { return ['Loan ₹12 lakh at 10%', 'EMI ' + L(round(emiFor(1200000, 0.10, 5), 100)) + '/month for 5 years', 'Family mood +']; },
          go: function (s) { addLoan(s, 'Car loan', 1200000, 0.10, 5); fam(s, 4); s.flags.suv = true; return 'It is a lovely car. The EMI arrives on the 5th of every month.'; } },
        { label: 'Buy a used hatchback for ₹3.5 lakh', chips: function (s) { return payParts(plan(s, 350000)); },
          go: function (s) { var p = spend(s, 350000, 0.11, 'Car loan'); fam(s, 1); return 'Not glamorous, but it starts every morning.' + (p.loan ? ' You borrowed ' + L(p.loan) + ' to cover the gap.' : ''); } },
        { label: 'Keep the bike for now', chips: function () { return ['No cost', 'Family mood −']; },
          go: function (s) { fam(s, -2); return 'Rainy evenings are a nuisance. Your bank balance doesn\'t complain.'; } }
      ],
      why: 'A car loses value every year while the loan charges interest every month. A big EMI also cuts how much a bank will lend you later, for a house for example.' },

    { id: 'cover', age: 25, title: 'Life cover',
      text: function () { return 'Your old flight instructor says: "Sort out life cover while you\'re young. It only gets dearer." Two agents call the same week.'; },
      options: [
        { label: 'Pure life cover of ₹1 crore, ₹12,000 a year', chips: function () { return ['₹1,000/month till 60', 'Pays ₹1 crore if you die', 'Pays nothing otherwise']; },
          go: function (s) { s.flags.term = true; s.fixed.push({ amt: 1000, from: 25, to: 60 }); return 'Done in a week. You hope the policy is never used.'; } },
        { label: 'A plan that also pays money back, ₹60,000 a year', chips: function () { return ['₹5,000/month for 20 years', 'Cover ₹10 lakh', 'Money back at 45']; },
          go: function (s) { s.flags.mixed = true; s.fixed.push({ amt: 5000, from: 25, to: 45 }); return 'The agent is delighted. The money-back part sounds reassuring.'; } },
        { label: 'Later. Service insurance is enough for now.', chips: function () { return ['No cost']; },
          go: function (s) { s.flags.noCover = true; return 'You make a mental note to revisit it. Mental notes have a way of fading.'; } }
      ],
      why: 'Life cover is there so your family is fine if you aren\'t. When a plan mixes cover with savings, look at the two parts separately: how much cover you really get, and what the savings part really earns.' },

    { id: 'wedding', age: 28, title: 'The wedding',
      text: function () { return 'You\'re getting married in December. Both families have opinions about how big it should be.'; },
      options: [
        { label: 'A big wedding: ₹15 lakh', chips: function (s) { return payParts(plan(s, 1500000)).concat(['Family mood ++']); },
          go: function (s) { var p = spend(s, 1500000, 0.13, 'Wedding loan'); fam(s, 7); s.base += 17000; return 'Three days, two venues and a band from Jalandhar. People will talk about it for years.' + (p.loan ? ' So will the loan statement.' : ''); } },
        { label: 'A mid-size wedding: ₹6 lakh', chips: function (s) { return payParts(plan(s, 600000)).concat(['Family mood +']); },
          go: function (s) { spend(s, 600000, 0.13, 'Wedding loan'); fam(s, 3); s.base += 17000; return 'A warm, crowded day. Nobody remembers the menu, everybody remembers the dancing.'; } },
        { label: 'A small ceremony and a family lunch: ₹2 lakh', chips: function (s) { return payParts(plan(s, 200000)).concat(['Some relatives sulk']); },
          go: function (s) { spend(s, 200000, 0.13, 'Wedding loan'); fam(s, -2); s.base += 17000; return 'An aunt is still upset. Your spouse is quietly relieved.'; } }
      ],
      why: 'Most of a wedding\'s cost is spent in one week. A loan for it keeps charging for years. From now on the house costs ₹17,000 more a month, as it would for any couple.' },

    { id: 'posting', age: 29, title: 'A hard posting',
      text: function () { return 'You\'re posted to a high-altitude station for three years. Families can\'t come along.'; },
      options: [
        { label: 'Separated family quarters in a city', chips: function () { return ['₹6,000/month extra for 3 years', 'Family mood −']; },
          go: function (s) { s.extras.push({ amt: 6000, from: 29, to: 32 }); fam(s, -2); return 'Your spouse has neighbours in the same boat. Video calls every night at nine.'; } },
        { label: 'Your spouse moves in with your parents', chips: function () { return ['No extra cost', 'Family mood −−']; },
          go: function (s) { fam(s, -7); return 'It saves money. It also tests everyone\'s patience.'; } },
        { label: 'Rent a flat near your spouse\'s family', chips: function () { return ['₹14,000/month extra for 3 years', 'Family mood +']; },
          go: function (s) { s.extras.push({ amt: 14000, from: 29, to: 32 }); fam(s, 2); return 'Your spouse is near people who make life easier. The rent is steep.'; } }
      ],
      why: 'Postings change your costs as much as your pay. A plan that only works at one station breaks at the next one.' },

    { id: 'safety', age: 31, title: 'How long could we manage?',
      text: function (s) { return 'Your spouse asks on a video call: "If something went wrong tomorrow, how long could we manage?" Your house runs on about ' + L(round(monthlySpend(s) + emis(s), 1000)) + ' a month.'; },
      options: [
        { label: 'Build six months of expenses, kept apart', chips: function (s) { return ['Target ' + L(round(6 * monthlySpend(s), 10000)), 'Filled from leftover pay first']; },
          go: function (s) { s.safetyMonths = 6; var t = Math.min(Math.max(s.cash, 0), 6 * monthlySpend(s)); s.cash -= t; s.safety += t; return 'A separate account, not linked to your debit card. It feels boring. That\'s the point.'; } },
        { label: 'Three months is enough', chips: function (s) { return ['Target ' + L(round(3 * monthlySpend(s), 10000))]; },
          go: function (s) { s.safetyMonths = 3; var t = Math.min(Math.max(s.cash, 0), 3 * monthlySpend(s)); s.cash -= t; s.safety += t; return 'A middle path. You move some money and set a reminder.'; } },
        { label: 'The salary never stops. We\'re fine.', chips: function () { return ['Nothing set aside']; },
          go: function (s) { s.safetyMonths = 0; s.flags.noSafety = true; return 'True enough. The salary does keep coming.'; } }
      ],
      why: 'Your pay may not stop, but bills can jump: a parent\'s surgery, a sudden move, a car that dies. A fund you can reach in a day means you don\'t have to borrow at a high rate or sell investments in a bad month.' },

    { id: 'crash', age: 33, title: 'Markets fall hard',
      cond: function (s) { return s.pot > 20000; },
      enter: function (s) { s.crashBefore = s.pot; s.pot *= 0.7; s.potGrowth -= s.crashBefore * 0.3; },
      text: function (s) { return 'It\'s a terrible year in the markets. Your investments have dropped from ' + L(s.crashBefore) + ' to ' + L(s.pot) + '. Your course WhatsApp group is in a panic.'; },
      options: [
        { label: 'Sell everything and keep it in the bank', chips: function () { return ['Stops the fall', 'Stops any recovery too', 'Monthly investing paused']; },
          go: function (s) { s.soldAmt = s.pot; s.soldShadow = s.pot; s.soldCash = s.pot; s.cash += s.pot; s.pot = 0; s.auto = 0; s.flags.sold = true; return 'The relief lasts about a week. Then you start checking the markets every morning.'; } },
        { label: 'Do nothing. Keep the monthly plan running.', chips: function () { return ['Ride it out', 'Keep buying each month']; },
          go: function (s) { s.flags.held = true; return 'You mute the WhatsApp group for a month. It helps more than you expected.'; } },
        { label: 'Move some bank money into investments', chips: function (s) { var x = round(Math.max(0, s.cash) * 0.5, 10000); return x > 0 ? ['Moves ' + L(x) + ' at lower prices'] : ['Your bank balance is too low for this']; },
          go: function (s) { var x = round(Math.max(0, s.cash) * 0.5, 10000); s.cash -= x; s.pot += x; s.potIn += x; s.flags.boughtDip = x > 0; return x > 0 ? 'It feels like stepping onto a moving bus. You do it anyway.' : 'There was nothing spare to move, so you hold.'; } }
      ],
      why: 'A fall only becomes a loss when you sell. Nobody can say when a fall will end, which is why money you need within a few years shouldn\'t sit in the market at all.' },

    { id: 'crash0', age: 33, title: 'Markets fall hard',
      cond: function (s) { return s.pot <= 20000; },
      text: function () { return 'It\'s a terrible year in the markets. Your coursemates who invest are down 30% and very gloomy. You have almost nothing invested, so it doesn\'t touch you.'; },
      options: [
        { label: 'Start investing a quarter of what\'s left each month', chips: function () { return ['Investing: 25% of leftover']; },
          go: function (s) { s.auto = Math.max(s.auto, 25); return 'You start small, at a time when everything is cheap.'; } },
        { label: 'Stay out. This proves it\'s risky.', chips: function () { return ['Investing: nothing']; },
          go: function (s) { s.auto = 0; s.flags.stayedOut = true; return 'It does look risky this year.'; } }
      ],
      why: 'A fall only becomes a loss when you sell. Nobody can say when a fall will end, which is why money you need within a few years shouldn\'t sit in the market at all.' },

    { id: 'cousin', age: 34, title: 'Family asks for help',
      text: function () { return 'Your cousin wants to open a mobile phone shop in your home town and asks you for ₹3 lakh.'; },
      options: [
        { label: 'Lend the full ₹3 lakh', chips: function (s) { return payParts(plan(s, 300000)).concat(['Family mood +']); },
          go: function (s) { spend(s, 300000, 0.16); s.flags.cousinLoan = true; fam(s, 3); return 'He promises to return it within two years.'; } },
        { label: 'Give ₹1 lakh as a gift, not a loan', chips: function (s) { return payParts(plan(s, 100000)).concat(['Family mood +']); },
          go: function (s) { spend(s, 100000, 0.16); s.flags.cousinGift = true; fam(s, 2); return '"Not a loan," you tell him. "Don\'t worry about paying it back."'; } },
        { label: 'Say no, kindly', chips: function () { return ['No cost', 'Family mood −']; },
          go: function (s) { fam(s, -4); return 'An awkward call. Your mother hears about it by evening.'; } }
      ],
      why: 'Lend only what you could afford never to see again. An unpaid loan can cost you the money and the relationship. A gift costs only the money.' },

    { id: 'tip', age: 36, title: 'A tip from a coursemate',
      text: function () { return 'A coursemate messages you: "My firm pays 3% a month, guaranteed. ₹5 lakh minimum. Spots are filling up fast."'; },
      options: [
        { label: 'Put in ₹5 lakh', chips: function (s) { return payParts(plan(s, 500000)); },
          go: function (s) { spend(s, 500000, 0.16); s.flags.tip = 500000; return 'The first payment arrives on time. So does the second.'; } },
        { label: 'Try ₹50,000 first', chips: function (s) { return payParts(plan(s, 50000)); },
          go: function (s) { spend(s, 50000, 0.16); s.flags.tip = 50000; return 'The first three months pay out on time. It starts to feel real.'; } },
        { label: 'Ask for the firm\'s SEBI registration first', chips: function () { return ['No cost', 'Takes ten minutes']; },
          go: function (s) { s.flags.checked = true; return 'He sends a nice brochure but no registration number. SEBI\'s website shows nothing. You pass.'; } }
      ],
      why: '3% a month is about 43% a year. Anyone promising that, guaranteed, is either taking wild risks with your money or paying old investors with new investors\' money.' },

    { id: 'tipEnd', age: 38, info: true, title: 'News from the course group',
      cond: function (s) { return s.flags.tip || s.flags.checked; },
      text: function (s) {
        if (!s.flags.tip) return 'The firm your coursemate pushed has shut down. Its office is locked and the phones are off. Eleven people from your course lost money. You weren\'t one of them.';
        var got = s.flags.tip * 0.03 * s.luck.tipMonths;
        return 'The firm has shut down. Its office is locked and the phones are off. Of your ' + L(s.flags.tip) + ', you received ' + L(got) + ' before the payments stopped. The rest is gone.';
      },
      apply: function (s) {
        if (!s.flags.tip) { moment(s, 'checked', 'At 36 you checked the "3% a month" firm before investing, and kept your ₹5 lakh.', 500000, 'good'); return; }
        var got = s.flags.tip * 0.03 * s.luck.tipMonths; s.cash += got;
        s.flags.tipLoss = s.flags.tip - got;
        moment(s, 'tip', 'At 36 you put ' + L(s.flags.tip) + ' into a "guaranteed 3% a month" firm and lost ' + L(s.flags.tipLoss) + '.', -s.flags.tipLoss, 'bad');
      } },

    { id: 'father', age: 39, title: 'Your father\'s surgery',
      text: function () { return 'Your father needs heart surgery. The private hospital in your home town estimates ₹6 lakh.'; },
      options: [
        { label: 'We\'ll pay for it ourselves', chips: function (s) { return payParts(plan(s, 600000)); },
          go: function (s) { var p = spend(s, 600000, 0.16); s.flags.fatherLoan = p.loan; s.flags.fatherSafety = p.safety; fam(s, 3);
            return p.loan ? 'The surgery goes well. The loan for it will take four years to clear.' : 'The surgery goes well, and you paid without borrowing a rupee.'; } },
        { label: 'Split it with your siblings', chips: function (s) { return payParts(plan(s, 300000)).concat(['Some tense phone calls']); },
          go: function (s) { var p = spend(s, 300000, 0.16); s.flags.fatherLoan = p.loan; s.flags.fatherSafety = p.safety; fam(s, -2); return 'It gets done. Who paid what will come up at a few family dinners.'; } },
        { label: 'A government hospital, with a long wait', chips: function (s) { return payParts(plan(s, 60000)).concat(['Family mood −−']); },
          go: function (s) { spend(s, 60000, 0.16); fam(s, -7); return 'The surgery happens four months later. Your father is fine, but it was a hard wait for everyone.'; } }
      ],
      why: 'This is what a safety fund is for: money you can reach in a day, kept apart from investments, so an emergency doesn\'t turn into a loan at 16%.' },

    { id: 'spouse', age: 40, title: 'Back to work?',
      text: function () { return 'Both children are in school now. Your spouse is thinking about going back to work.'; },
      options: [
        { label: 'Go back to work now', chips: function () { return ['+₹30,000/month until 54', 'Busy weekends: family mood −']; },
          go: function (s) { s.spouse = 30000; s.spouseFrom = 40; s.spouseTo = 54; fam(s, -3); return 'Two careers and frequent postings. The weekends fill up fast.'; } },
        { label: 'Take a one-year course first: ₹1.5 lakh', chips: function (s) { return payParts(plan(s, 150000)).concat(['+₹45,000/month from 42']); },
          go: function (s) { spend(s, 150000, 0.16); s.spouse = 45000; s.spouseFrom = 42; s.spouseTo = 58; fam(s, -1); return 'A year of evening classes, then a better job than before.'; } },
        { label: 'Stay home with the children', chips: function () { return ['No extra income', 'Family mood +']; },
          go: function (s) { fam(s, 4); return 'Someone is always home for the school play and the fever at 2 a.m.'; } }
      ],
      why: 'A second income does more than add money. It means the family isn\'t relying on one salary, one job and one person\'s health.' },

    { id: 'school', age: 41, title: 'Choosing a school',
      text: function () { return 'Your elder child is starting middle school. Friends keep mentioning a well-known boarding school.'; },
      options: [
        { label: 'The boarding school: ₹5 lakh a year', chips: function () { return ['₹5 lakh a year until you are 52', 'You miss them: family mood −']; },
          go: function (s) { s.school = 500000; s.schoolTo = 52; fam(s, -2); return 'Great facilities. Weekly phone calls on Sunday evening.'; } },
        { label: 'A private day school wherever you\'re posted', chips: function () { return ['₹1.8 lakh a year until you are 52']; },
          go: function (s) { s.school = 180000; s.schoolTo = 52; fam(s, 1); return 'A new school every few years, but home every evening.'; } },
        { label: 'The central government school at each station', chips: function () { return ['About ₹30,000 a year']; },
          go: function (s) { s.school = 30000; s.schoolTo = 52; return 'Same syllabus at every posting. Your children make friends everywhere.'; } }
      ],
      why: 'School fees are an eleven-year commitment, not a one-year one. Multiply before you choose.' },

    { id: 'cousinBack', age: 44, info: true, title: 'Your cousin calls',
      cond: function (s) { return s.flags.cousinLoan; },
      text: function (s) { return s.luck.cousin < 0.35 ? 'Your cousin\'s shop did well. He returns all ₹3 lakh, with a box of sweets for the children.' : 'Your cousin\'s shop had a hard few years. He returns ₹1 lakh of the ₹3 lakh and asks for more time. You both know the rest isn\'t coming.'; },
      apply: function (s) { var back = s.luck.cousin < 0.35 ? 300000 : 100000; s.cash += back; if (back < 300000) { fam(s, -2); moment(s, 'cousin', 'At 34 you lent your cousin ₹3 lakh. ₹2 lakh never came back.', -200000, 'bad'); } else fam(s, 3); } },

    { id: 'moneyBack', age: 45, info: true, title: 'Your money-back plan pays out',
      cond: function (s) { return s.flags.mixed; },
      text: function () { return 'The plan you bought at 25 has finished. It pays you ₹9 lakh in today\'s money. Your agent calls to suggest another one.'; },
      apply: function (s) {
        s.cash += 900000;
        var other = Math.round(s.shadowMixed);
        s.flags.mixedGap = other - 900000;
        moment(s, 'mixed', 'Your money-back plan paid ₹9 lakh. Pure cover plus investing the difference would have grown to about ' + L(other) + ', with ten times the cover.', -(other - 900000), 'bad');
      } },

    { id: 'house', age: 45, title: 'Where will you live after the uniform?',
      text: function () { return 'You\'ll retire in nine years. After that, there\'s no service housing.'; },
      options: [
        { label: 'Buy a ₹90 lakh flat now, with a ₹70 lakh loan', chips: function (s) { return ['₹20 lakh down payment', 'EMI ' + L(round(emiFor(7000000, 0.09, 15), 100)) + '/month for 15 years', 'No rent later']; },
          go: function (s) { spend(s, 2000000, 0.13, 'Top-up loan'); addLoan(s, 'Home loan', 7000000, 0.09, 15); s.house = 9000000; fam(s, 5); s.flags.house = 'big'; return 'Three bedrooms, a balcony, and a 15-year loan.'; } },
        { label: 'Buy a ₹55 lakh flat, with a ₹40 lakh loan', chips: function () { return ['₹15 lakh down payment', 'EMI ' + L(round(emiFor(4000000, 0.09, 15), 100)) + '/month for 15 years', 'No rent later']; },
          go: function (s) { spend(s, 1500000, 0.13, 'Top-up loan'); addLoan(s, 'Home loan', 4000000, 0.09, 15); s.house = 5500000; fam(s, 3); s.flags.house = 'small'; return 'Two bedrooms in a decent area. Smaller, and paid off sooner in your head.'; } },
        { label: 'Don\'t buy. Rent after you retire.', chips: function () { return ['No loan', 'Rent about ₹35,000/month from 54']; },
          go: function (s) { s.rentLater = 35000; s.flags.house = 'rent'; return 'You keep your money free and decide later where you want to live.'; } }
      ],
      why: 'A house is a home and an asset, but you can\'t spend it. Rent is money gone, but it leaves you free to move. Either works if you plan for it.' },

    { id: 'arrears', age: 47, title: 'Arrears arrive',
      text: function () { return 'Pay commission arrears land in your account: ₹8 lakh in one go.'; },
      options: [
        { label: 'A family holiday abroad and a new car', chips: function () { return ['Spend ₹8 lakh', 'Family mood ++']; },
          go: function (s) { s.cash += 800000; spend(s, 800000); fam(s, 8); return 'Two weeks in Bali, and the children finally stop asking about the new car.'; } },
        { label: 'Pay off loans, highest interest first', chips: function (s) { return debt(s) > 0 ? ['Clears up to ₹8 lakh of loans'] : ['You have no loans, so it goes to investments']; },
          go: function (s) { var x = 800000; s.loans.sort(function (a, b) { return b.rate - a.rate; }); s.loans.forEach(function (l) { var t = Math.min(l.bal, x); var f = t / l.bal; l.bal -= t; l.emi *= (1 - f); x -= t; }); s.loans = s.loans.filter(function (l) { return l.bal > 500; }); if (x > 0) { s.pot += x; s.potIn += x; } return 'Fewer EMIs every month. It feels like a pay rise.'; } },
        { label: 'Add it all to investments', chips: function () { return ['₹8 lakh more invested']; },
          go: function (s) { s.pot += 800000; s.potIn += 800000; return 'Nobody at home notices. Your future self will.'; } }
      ],
      why: 'Windfalls feel like free money, so they are easy to spend. Using even part of one well can change your retirement years.' },

    { id: 'commute', age: 53, title: 'Commuting your pension',
      enter: function (s) { s.pensionFull = round(s.pay * 0.5, 1000); },
      text: function (s) { return 'Your pension will be about ' + L(s.pensionFull) + ' a month. You can commute up to half of it: take a lump sum now, and that part of the pension stops for 15 years, then comes back.'; },
      options: [
        { label: 'Commute 50%', chips: function (s) { var c = s.pensionFull * 0.5; return ['Lump sum about ' + L(round(c * 12 * 8.2, 10000)), 'Pension ' + L(s.pensionFull - c) + '/month until 69']; },
          go: function (s) { s.commutePct = 0.5; return 'A big cheque, and a smaller pension for 15 years.'; } },
        { label: 'Commute 25%', chips: function (s) { var c = s.pensionFull * 0.25; return ['Lump sum about ' + L(round(c * 12 * 8.2, 10000)), 'Pension ' + L(s.pensionFull - c) + '/month until 69']; },
          go: function (s) { s.commutePct = 0.25; return 'A middle path: some money now, most of the pension kept.'; } },
        { label: 'Don\'t commute', chips: function (s) { return ['Full pension of ' + L(s.pensionFull) + '/month']; },
          go: function (s) { s.commutePct = 0; return 'No lump sum, and no gap to wait out.'; } }
      ],
      why: 'It\'s a trade between money now and monthly income for 15 years. What decides it is what the lump sum is for. If you can\'t say, that tells you something.' },

    { id: 'lump', age: 54, title: 'Your retirement money',
      enter: function (s) {
        s.retired = true; s.pension = s.pensionFull; s.commuted = s.pensionFull * s.commutePct;
        var cm = round(s.commuted * 12 * 8.2, 10000), gr = Math.min(2500000, round(s.pay * 16.5 * 0.6, 10000)), le = round(s.pay * 10 * 0.7, 10000), pf = round(s.pf, 10000);
        s.lumpParts = { cm: cm, gr: gr, le: le, pf: pf }; s.lumpTotal = cm + gr + le + pf;
        s.cash += s.lumpTotal; s.pf = 0; s.pay = 0; s.school = 0;
        if (s.rentLater) s.rent = s.rentLater;
        s.base -= 6000;
      },
      text: function (s) { var p = s.lumpParts; return 'Your retirement money has landed: ' + L(s.lumpTotal) + '. That\'s provident fund ' + L(p.pf) + ', gratuity ' + L(p.gr) + ', leave encashment ' + L(p.le) + (p.cm ? ', and commutation ' + L(p.cm) : '') + '. A retired Colonel you trust runs a "veterans\' fund" paying 18% a year, guaranteed. Half your course has joined.'; },
      options: [
        { label: 'Put most of it in the veterans\' fund at 18%', chips: function (s) { return ['Puts in ' + L(round(s.lumpTotal * 0.7, 10000)), '"Guaranteed" 18% a year']; },
          go: function (s) { var x = round(s.lumpTotal * 0.7, 10000); s.cash -= x; s.flags.scam = x; return 'The first quarterly payment arrives on time. Everyone at the reunion is happy.'; } },
        { label: 'Keep two years of spending in the bank, invest the rest', chips: function (s) { return ['Bank: ' + L(round(monthlySpend(s) * 24, 10000)), 'Rest invested']; },
          go: function (s) { var keep = monthlySpend(s) * 24; var x = Math.max(0, s.cash - keep); s.cash -= x; s.pot += x; s.potIn += x; s.safetyMonths = Math.max(s.safetyMonths, 12); s.flags.split = true; return 'Two years of bills are safe in the bank. The rest has time to grow.'; } },
        { label: 'Everything in bank deposits', chips: function () { return ['About 6.5% a year', 'Prices rise about 6%']; },
          go: function (s) { s.fd += s.cash; s.cash = 0; s.flags.allFd = true; return 'Safe and simple. Each year it buys a little less than you hoped.'; } }
      ],
      why: 'Your retirement money has to last 25 or 30 years. Money for the next two years is best kept safe. Money for year 15 can ride out bad years. And "guaranteed" plus a high number is the oldest warning sign there is.' },

    { id: 'second', age: 54, title: 'What next?',
      text: function () { return 'Retirement started on Monday. By Thursday you are reorganising the kitchen cupboards.'; },
      options: [
        { label: 'A corporate security job: ₹1 lakh a month', chips: function () { return ['+₹1 lakh/month until 60', 'Long hours: family mood −']; },
          go: function (s) { s.second = 100000; s.secondFrom = 54; s.secondTo = 60; fam(s, -5); return 'A smart office, a long commute, and a boss twenty years younger.'; } },
        { label: 'Start a small consulting firm: ₹10 lakh to set up', chips: function (s) { return payParts(plan(s, 1000000)).concat(['Might pay well, might not']); },
          go: function (s) { spend(s, 1000000, 0.14); s.flags.biz = true; if (s.luck.biz < 0.5) { s.second = 80000; s.secondFrom = 55; s.secondTo = 66; } else { s.second = 25000; s.secondFrom = 55; s.secondTo = 57; } fam(s, -2); return 'Your own letterhead, your own hours, your own risk.'; } },
        { label: 'Teach part time: ₹30,000 a month', chips: function () { return ['+₹30,000/month until 65', 'Family mood +']; },
          go: function (s) { s.second = 30000; s.secondFrom = 54; s.secondTo = 65; fam(s, 4); return 'Young people who actually listen. Home by four.'; } }
      ],
      why: 'A second career gives you more than money. It means the lump sum doesn\'t have to do all the work.' },

    { id: 'scamEnd', age: 56, info: true, title: 'The veterans\' fund',
      cond: function (s) { return s.flags.scam; },
      text: function (s) { return 'The veterans\' fund has stopped paying. The Colonel isn\'t answering his phone. Police say over 200 retired officers are affected. Of your ' + L(s.flags.scam) + ', you received ' + L(s.flags.scam * 0.09) + ' before it stopped.'; },
      apply: function (s) { var got = s.flags.scam * 0.09; s.cash += got; s.flags.scamLoss = s.flags.scam - got; fam(s, -10); moment(s, 'scam', 'At 54 you put ' + L(s.flags.scam) + ' of your retirement money into a "guaranteed 18%" fund and lost ' + L(s.flags.scamLoss) + '.', -s.flags.scamLoss, 'bad'); } },

    { id: 'bizEnd', age: 57, info: true, title: 'Your consulting firm',
      cond: function (s) { return s.flags.biz; },
      text: function (s) { return s.luck.biz < 0.5 ? 'Three years in, your firm has steady clients. Former colleagues send work your way.' : 'Two years in, the firm hasn\'t found enough clients. You close it down. It was worth trying, and it cost what you put in.'; },
      apply: function (s) { if (s.luck.biz >= 0.5) fam(s, -2); else fam(s, 3); } },

    // crises: shown when things go wrong, at most once every five years
    { id: 'debtCrisis', crisis: true,
      cond: function (s) { var cd = s.loans.filter(function (l) { return l.rev; })[0]; return cd && cd.bal > 50000; },
      title: 'The card bills have caught up',
      text: function (s) { var cd = s.loans.filter(function (l) { return l.rev; })[0]; return 'Your spending has run ahead of your income. You now owe ' + L(cd.bal) + ' on cards and personal loans, at 24% a year.'; },
      options: [
        { label: 'Switch to a simple lifestyle until it\'s cleared', chips: function () { return ['Lifestyle: Simple', 'Family mood −']; },
          go: function (s) { s.life = 0; fam(s, -3); return 'Fewer dinners out. The debt starts shrinking within months.'; } },
        { label: 'Clear it from savings and investments', chips: function (s) { var have = Math.max(0, s.cash) + s.safety + s.fd + s.pot; return have > 0 ? ['Uses up to ' + L(Math.min(have, s.loans.filter(function (l) { return l.rev; })[0].bal)) + ' of savings'] : ['You have no savings to use']; },
          go: function (s) { var cd = s.loans.filter(function (l) { return l.rev; })[0], need = cd.bal, t;
            t = Math.min(Math.max(0, s.cash), need); s.cash -= t; need -= t; t = Math.min(s.fd, need); s.fd -= t; need -= t;
            t = Math.min(s.safety, need); s.safety -= t; need -= t; t = Math.min(s.pot, need); s.pot -= t; need -= t;
            var used = cd.bal - need; cd.bal = need; s.loans = s.loans.filter(function (l) { return l.bal > 500; });
            return used > 0 ? (need > 0 ? 'You clear ' + L(used) + ' of it. The rest will take longer.' : 'The debt is gone. So is part of your cushion, which you can rebuild.') : 'There was nothing to use. The debt stays.'; } },
        { label: 'Keep paying it off slowly', chips: function () { return ['24% interest keeps running']; },
          go: function () { return 'The statements keep coming. So does the interest.'; } }
      ],
      why: 'Card debt at 24% grows faster than almost any investment. Clearing it is usually the best "return" you can get.' },

    { id: 'familyCrisis', crisis: true,
      cond: function (s) { return s.family < 25; },
      title: 'Home feels tense',
      text: function () { return 'Money worries and long hours are showing at home. Your spouse says the children barely see you.'; },
      options: [
        { label: 'Take two weeks\' leave and a family trip: ₹1.5 lakh', chips: function (s) { return payParts(plan(s, 150000)).concat(['Family mood +++']); },
          go: function (s) { spend(s, 150000, 0.16); fam(s, 16); return 'A houseboat in Kerala. Nobody checks a phone for three days.'; } },
        { label: 'Make Sundays family days, no exceptions', chips: function () { return ['No cost', 'Family mood ++']; },
          go: function (s) { fam(s, 9); return 'It takes a few weeks to stick. Then it becomes the best day of the week.'; } },
        { label: 'Push through. It will settle.', chips: function () { return ['No cost', 'Family mood −']; },
          go: function (s) { fam(s, -3); return 'It doesn\'t settle on its own. It rarely does.'; } }
      ],
      why: 'Money is a tool for the life you want. A plan your family resents won\'t last, however good it looks on paper.' }
  ];

  // ---------- flow ----------
  function chapterAt(age) { var c = 0; for (var i = 0; i < CHAPTERS.length; i++) if (age >= CHAPTERS[i].from) c = i; return c; }

  // Advance years until a card is due. Returns the card, or null at the end.
  function next(s) {
    for (;;) {
      var crisis = CARDS.filter(function (c) { return c.crisis && !s.seen[c.id + s.age] && s.age - s.lastCrisis >= 5 && c.cond(s); })[0];
      if (crisis) { s.seen[crisis.id + s.age] = true; s.lastCrisis = s.age; return crisis; }
      var due = CARDS.filter(function (c) { return !c.crisis && c.age === s.age && !s.seen[c.id] && (!c.cond || c.cond(s)); })[0];
      if (due) { s.seen[due.id] = true; if (due.enter) due.enter(s); return due; }
      if (s.age >= END) return null;
      if (s.retired === false && s.age >= RETIRE) { s.retired = true; }
      year(s);
    }
  }
  function choose(s, card, i) {
    var before = { bank: bank(s), pot: s.pot, debt: debt(s), family: s.family };
    var res = card.info ? (card.apply(s), '') : card.options[i].go(s);
    if (!card.info) s.moments.push({ key: 'choice', card: card.id, age: s.age, pick: i });
    return { text: res, delta: { bank: bank(s) - before.bank, pot: s.pot - before.pot, debt: debt(s) - before.debt, family: s.family - before.family } };
  }

  function ending(s) {
    var n = net(s), m = monthlySpend(s), inc = income(s), out = [];
    var potGrowth = s.potGrowth;
    if (s.flags.sold) {
      var gap = s.soldShadow - s.soldCash;
      out.push({ text: 'At 33 you sold your investments in the fall. Had you held, that ' + L(s.soldAmt) + ' would have grown to about ' + L(s.soldShadow) + ' by 70, instead of ' + L(s.soldCash) + ' in the bank.', amt: -gap, tone: 'bad' });
    }
    if (s.flags.boughtDip) out.push({ text: 'At 33 you added money while markets were down, and kept your monthly plan going.', amt: Math.max(0, potGrowth * 0.1), tone: 'good' });
    if (s.lifeSpent > 0 && s.life >= 1) out.push({ text: 'Your lifestyle choices cost about ' + L(s.lifeSpent) + ' over the years, compared with living simply. Whether that was worth it is your call.', amt: -s.lifeSpent * 0.5, tone: 'mid' });
    if (s.interest > 300000) {
      var top1 = Object.keys(s.intBy).sort(function (a, b) { return s.intBy[b] - s.intBy[a]; })[0];
      var home = top1 === 'Home loan';
      out.push({ text: 'You paid about ' + L(s.interest) + ' in loan interest over your life, most of it on ' + (top1 === 'Card and personal loans' ? 'card and personal loans at 24%' : 'the ' + top1.toLowerCase()) + '.' + (home ? ' A home loan buys you a home, so that is a fair trade if you planned for it.' : ''), amt: home ? -s.interest * 0.4 : -s.interest, tone: home ? 'mid' : 'bad' });
    }
    if (potGrowth > 300000) out.push({ text: 'Your regular investing grew by about ' + L(potGrowth) + ' on top of what you put in. That growth is the reward for sitting through the bad years.', amt: potGrowth, tone: 'good' });
    if (s.flags.fatherSafety > 0 && !s.flags.fatherLoan) out.push({ text: 'At 39 your safety fund paid for your father\'s surgery, so you didn\'t need a loan.', amt: 600000, tone: 'good' });
    if (s.flags.fatherLoan > 0) out.push({ text: 'At 39 you borrowed ' + L(s.flags.fatherLoan) + ' for your father\'s surgery, because there was no safety fund to draw on.', amt: -s.flags.fatherLoan, tone: 'bad' });
    s.moments.forEach(function (mo) { if (mo.key !== 'choice') out.push(mo); });
    out.sort(function (a, b) { return Math.abs(b.amt) - Math.abs(a.amt); });
    var top = out.slice(0, 3);

    var losses = (s.flags.tipLoss || 0) + (s.flags.scamLoss || 0);
    var t;
    if (losses > 1000000) t = { name: 'Trusting, and it cost you', line: 'A promise of easy money took a big bite out of what you had built. You are far from alone: fraud aimed at veterans is common, and it usually arrives through people we trust.' };
    else if (s.interest > 10000000) t = { name: 'Borrowed time', line: 'Loans paid for a lot of your life, and the interest came to more than a flat would cost. Most of it traces back to a few early choices: the car, the wedding, and spending that ran ahead of pay.' };
    else if (n > 25000000 && s.family >= 55) t = { name: 'The steady hand', line: 'You kept your spending sensible, stayed calm when things went wrong and protected the basics. Your family felt looked after along the way.' };
    else if (n > 25000000) t = { name: 'Rich on paper, tired at home', line: 'Your money did very well. Your family paid a price in time and attention. That trade is worth a conversation at home.' };
    else if (s.family >= 70 && n < 8000000) t = { name: 'A full house, a thin cushion', line: 'Your family had a good life and good memories. Retirement money is tighter than it could be, so the later years need care.' };
    else if (n < 3000000) t = { name: 'Running close to the edge', line: 'The money got stretched thin. Most of it traces back to a few big choices, which is good news: those are fixable in real life.' };
    else t = { name: 'Finding your balance', line: 'Some choices paid off, some cost you. That is what most real careers look like.' };

    var protect = s.protect || { savings: 0, term: false, mixed: false };
    return { net: n, house: s.house, monthlyIn: inc, monthlyOut: m + emis(s), family: s.family, title: t, top: top, protect: protect, hist: s.hist, flags: s.flags };
  }

  var API = { newGame: newGame, next: next, choose: choose, ending: ending, CHAPTERS: CHAPTERS, chapterAt: chapterAt,
    bank: bank, debt: debt, net: net, monthlySpend: monthlySpend, income: income, emis: emis, fmtL: fmtL, LIFE: LIFE, LIFENAME: LIFENAME, START: START, END: END, RETIRE: RETIRE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Postings = API;
})(this);

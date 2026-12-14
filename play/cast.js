/* The people in "Life in Rupees". Year on Year LLP.
   Simple, calm portraits drawn in SVG, plus who says what on each card.
   Nothing here changes the money maths: that all stays in engine.js. */
(function (root) {
  'use strict';
  var uid = 0;
  var HAIR = '#2a211d';

  /* ---------- hair, worn as layers behind and in front of the face ---------- */
  var BACK = {
    long: 'M19.2 29C16.8 41 17.6 52 21.5 57.5L42.5 57.5C46.4 52 47.2 41 44.8 29Z',
    bob: 'M19.4 27.5C18 35.5 18.6 40.5 21 42.6L43 42.6C45.4 40.5 46 35.5 44.6 27.5Z',
    pony: 'M42 20C48.5 22 50 31 47.5 40.5C46.8 43 45 44 44 42.5C45.8 36 45.6 28 41 23Z'
  };
  var FRONT = {
    short: 'M20.4 28.4C19.2 17.6 25 12.8 32.4 12.8C40 12.8 45.3 17.4 43.7 28.4C42.7 24 40.6 21 36.4 19.8C31 21.8 25.4 21.2 22.6 22.8C21.6 24.4 20.9 26.2 20.4 28.4Z',
    swoop: 'M20.4 28.4C19 17 25.4 12.4 33.6 12.6C41 12.8 45.4 17.8 43.7 28.4C42.8 23.4 41 20.6 37.8 19.6C33 17.8 26 20.8 22.6 22.6C21.6 24.4 20.9 26.2 20.4 28.4Z',
    cap: 'M20.4 30C19.2 17.6 25 13.2 32 13.2C39 13.2 44.8 17.6 43.6 30C42.4 24.2 38.6 20 32 19.8C25.4 20 21.6 24.2 20.4 30Z',
    sides: 'M20.2 31.5C19.4 27 19.8 23.4 21.6 21.4C21.6 25 22.2 28.2 23 31ZM43.8 31.5C44.6 27 44.2 23.4 42.4 21.4C42.4 25 41.8 28.2 41 31ZM25 17.4C28.8 15.4 35.4 15.4 39 17.4C36 16.8 28 16.8 25 17.4Z'
  };
  var CURLS = [[22, 22, 4.2], [26, 17, 4.6], [32, 15, 4.8], [38, 17, 4.6], [42, 22, 4.2], [20.6, 28, 3.2], [43.4, 28, 3.2]];

  function hairShade(base, age) {
    if (age == null || age < 42) return base;
    if (age < 54) return '#5b534d';
    if (age < 67) return '#8f8a84';
    return '#d4d0c8';
  }

  /* ---------- the face ---------- */
  function face(p, o) {
    o = o || {};
    var mood = o.mood || p.mood || 'calm', age = o.age, id = 'yf' + (++uid);
    var hair = hairShade(p.hair || HAIR, p.ages ? age : null);
    var glasses = p.glasses || (p.ages && age >= 52);
    var lines = p.lines || (p.ages && age >= 56);
    var s = '<svg class="pf" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><clipPath id="' + id + '"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#' + id + ')">';
    s += '<rect width="64" height="64" fill="' + p.bg + '"/>';
    if (p.icon) return s + ICONS[p.icon] + '</g></svg>';
    s += '<g transform="translate(32 37) scale(1.08) translate(-32 -37)">';
    if (BACK[p.hairStyle]) s += '<path d="' + BACK[p.hairStyle] + '" fill="' + hair + '"/>';
    if (p.hairStyle === 'bun') s += '<circle cx="32" cy="12.2" r="5.4" fill="' + hair + '"/>';
    /* body and clothes */
    s += '<path d="M7 66C7 52 18 45.2 32 45.2S57 52 57 66Z" fill="' + p.cloth + '"/>';
    if (p.coat) s += '<path d="M23 46.6L31 66H20.5L16.5 50ZM41 46.6L33 66H43.5L47.5 50Z" fill="#dcdcd4"/><path d="M26 47C24.4 54 27.6 58 31 57" fill="none" stroke="#56645d" stroke-width="1.4" stroke-linecap="round"/><circle cx="31.6" cy="57.2" r="1.7" fill="#56645d"/>';
    if (p.blazer) s += '<path d="M22.5 47L30.8 60L29 66H17.5L16 51ZM41.5 47L33.2 60L35 66H46.5L48 51Z" fill="' + p.blazer + '"/>';
    if (p.collar) s += '<path d="M26.6 45.6L32 50.8L29 45.2ZM37.4 45.6L32 50.8L35 45.2Z" fill="' + p.collar + '"/>';
    if (p.tie) s += '<path d="M31 50.2H33L34.2 59L32 61.4L29.8 59Z" fill="' + p.tie + '"/>';
    if (p.placket) s += '<path d="M32 47.4V58" stroke="' + p.placket + '" stroke-width="1.2"/><circle cx="32" cy="51" r=".8" fill="' + p.placket + '"/><circle cx="32" cy="54.4" r=".8" fill="' + p.placket + '"/>';
    if (p.pallu) s += '<path d="M39 46C35 52.5 27 58.5 22 66H30.5C35 58.5 41.5 52.8 46.5 48.8Z" fill="' + p.pallu + '"/><path d="M39 46C35 52.5 27 58.5 22 66" fill="none" stroke="#e3c47e" stroke-width="1.3"/>';
    if (p.apron) s += '<path d="M25 49H39V66H25Z" fill="' + p.apron + '"/><path d="M25 49L28 45.6M39 49L36 45.6" stroke="' + p.apron + '" stroke-width="1.3"/>';
    /* neck, ears, head */
    s += '<path d="M27.6 37.5H36.4V46C33.9 48 30.1 48 27.6 46Z" fill="' + p.shade + '"/>';
    s += '<circle cx="20.7" cy="30.2" r="2.6" fill="' + p.shade + '"/><circle cx="43.3" cy="30.2" r="2.6" fill="' + p.shade + '"/>';
    s += '<ellipse cx="32" cy="28.6" rx="' + (p.wide ? 12.4 : 11.5) + '" ry="13" fill="' + p.skin + '"/>';
    if (p.beard) s += '<path d="M21.4 30.6C21.8 40.8 27 44.4 32 44.4S42.2 40.8 42.6 30.6C41 35.6 37.6 37.8 32 37.8S23 35.6 21.4 30.6Z" fill="' + hair + '"/>';
    if (p.stubble) s += '<path d="M22.4 32C23.4 40 27.6 42.8 32 42.8S40.6 40 41.6 32C40 36 36.6 37.6 32 37.6S24 36 22.4 32Z" fill="' + hair + '" opacity=".22"/>';
    if (p.hairStyle === 'curly') CURLS.forEach(function (c) { s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + hair + '"/>'; });
    else if (FRONT[p.front || p.hairStyle]) s += '<path d="' + FRONT[p.front || p.hairStyle] + '" fill="' + hair + '"/>';
    else if (BACK[p.hairStyle] || p.hairStyle === 'bun') s += '<path d="' + FRONT.cap + '" fill="' + hair + '"/>';
    /* eyes, brows, nose, mouth */
    var brow = mood === 'sad' || mood === 'worried' ? 'M25 26.2L29.4 24.8M34.6 24.8L39 26.2' : mood === 'happy' ? 'M25 25.4Q27.2 24.2 29.4 25M34.6 25Q36.8 24.2 39 25.4' : 'M25 25.6L29.4 25.2M34.6 25.2L39 25.6';
    s += '<path d="' + brow + '" stroke="' + hairShade(p.brow || HAIR, p.ages ? age : null) + '" stroke-width="1.3" stroke-linecap="round" fill="none"/>';
    if (mood === 'happy') s += '<path d="M25.7 29.6Q27.3 27.8 28.9 29.6M35.1 29.6Q36.7 27.8 38.3 29.6" stroke="#2a211d" stroke-width="1.5" stroke-linecap="round" fill="none"/>';
    else s += '<ellipse cx="27.3" cy="29.3" rx="1.35" ry="1.6" fill="#2a211d"/><ellipse cx="36.7" cy="29.3" rx="1.35" ry="1.6" fill="#2a211d"/>';
    if (lines) s += '<path d="M22.6 29.4L21.6 30.4M41.4 29.4L42.4 30.4" stroke="' + p.shade + '" stroke-width=".9" stroke-linecap="round" fill="none"/>';
    s += '<path d="M32 30.4Q30.8 33.4 32.8 33.6" stroke="' + p.shade + '" stroke-width="1.1" stroke-linecap="round" fill="none"/>';
    if (p.mustache) s += '<path d="M28 34.4C30 33 34 33 36 34.4C34.6 35.4 29.4 35.4 28 34.4Z" fill="' + hair + '"/>';
    var mouth = mood === 'happy' ? 'M28.4 35.2Q32 38.6 35.6 35.2' : mood === 'sad' ? 'M28.8 37Q32 34.6 35.2 37' : mood === 'worried' ? 'M29.2 36.4Q32 35.2 34.8 36.4' : 'M29 35.6Q32 36.8 35 35.6';
    s += '<path d="' + mouth + '" stroke="#7a3b2e" stroke-width="1.6" stroke-linecap="round" fill="none"/>';
    if (mood === 'happy') s += '<circle cx="24.6" cy="33.4" r="2" fill="#e07a5f" opacity=".22"/><circle cx="39.4" cy="33.4" r="2" fill="#e07a5f" opacity=".22"/>';
    if (glasses) s += '<g fill="none" stroke="#3a3a36" stroke-width="1.1"><circle cx="27.3" cy="29.3" r="3.5"/><circle cx="36.7" cy="29.3" r="3.5"/><path d="M30.8 29.1H33.2"/></g>';
    if (p.bindi) s += '<circle cx="32" cy="23.6" r=".95" fill="#b4442f"/>';
    return s + '</g></g></svg>';
  }

  /* ---------- things, for the cards that are not a person ---------- */
  var ICONS = {
    news: '<rect x="17" y="18" width="30" height="28" rx="3" fill="#fff"/><path d="M21 24H35M21 28.5H31" stroke="#56645d" stroke-width="2" stroke-linecap="round"/><path d="M21 36L26 34L30 39L35 33L43 42" fill="none" stroke="#b4442f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    car: '<path d="M15 38L19.5 28.5C20.4 26.6 22 25.6 24 25.6H40C42 25.6 43.6 26.6 44.5 28.5L49 38V44H15Z" fill="#fff"/><path d="M21 34L23.6 29H40.4L43 34Z" fill="#cfe3d5"/><circle cx="22.5" cy="44" r="4.2" fill="#1d2a24"/><circle cx="41.5" cy="44" r="4.2" fill="#1d2a24"/>',
    home: '<path d="M16 32L32 18.5L48 32" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 30V46H44V30L32 21Z" fill="#fff"/><rect x="28.6" y="36" width="6.8" height="10" rx="1" fill="#b8892b"/><rect x="22.6" y="32" width="5" height="5" rx="1" fill="#cfe3d5"/><rect x="36.4" y="32" width="5" height="5" rx="1" fill="#cfe3d5"/>',
    letter: '<rect x="16" y="22" width="32" height="22" rx="3" fill="#fff"/><path d="M17 23.5L32 34.5L47 23.5" fill="none" stroke="#b8892b" stroke-width="2.2" stroke-linejoin="round"/>',
    shield: '<path d="M32 16L46 21V31C46 40 40 46.5 32 49C24 46.5 18 40 18 31V21Z" fill="#fff"/><path d="M26 32.5L30.4 37L38.4 28.4" fill="none" stroke="#2e7d52" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  /* ---------- the people ---------- */
  var LOOKS = [
    { label: 'Short hair', skin: '#c98f65', shade: '#b07750', hairStyle: 'short', cloth: '#1f6b45', collar: '#e9f1ec', bg: '#e6efe9' },
    { label: 'Hair tied back', skin: '#b97a53', shade: '#9f6644', hairStyle: 'bun', cloth: '#3f6f8f', collar: '#dce8f0', bg: '#e3ecf2' },
    { label: 'Beard', skin: '#a86f4c', shade: '#8f5c3d', hairStyle: 'short', beard: 1, cloth: '#7a5236', collar: '#efe3d6', bg: '#f1e8dd' },
    { label: 'Long hair', skin: '#d9a77c', shade: '#c08d63', hairStyle: 'long', cloth: '#a8493a', bg: '#f4e4de' }
  ];
  var P = {
    maa: { name: 'Maa', role: 'Your mother', skin: '#c48a60', shade: '#a8724d', hairStyle: 'bun', hair: '#77716b', brow: '#5b534d', cloth: '#8f3f5a', pallu: '#a94e6d', bindi: 1, lines: 1, bg: '#f3e3e7' },
    papa: { name: 'Papa', role: 'Your father', skin: '#b47a52', shade: '#9a6443', hairStyle: 'sides', hair: '#9a958f', brow: '#77716b', mustache: 1, glasses: 1, lines: 1, cloth: '#ddd2b6', placket: '#a99b78', bg: '#efe9d8' },
    meera: { name: 'Meera', role: 'Your sister', skin: '#cf9468', shade: '#b57b53', hairStyle: 'long', cloth: '#c2577a', bindi: 1, bg: '#f6e2ea' },
    ravi: { name: 'Ravi', role: 'Your closest friend', skin: '#a46b47', shade: '#8a5637', hairStyle: 'short', stubble: 1, cloth: '#5e7f9c', collar: '#dfe8f0', bg: '#e1eaf1' },
    vikram: { name: 'Vikram', role: 'A colleague', skin: '#c58b62', shade: '#aa7350', hairStyle: 'swoop', cloth: '#eef1f4', collar: '#ffffff', tie: '#3a5a8c', bg: '#e6ebf3' },
    sunil: { name: 'Sunil', role: 'Your cousin', skin: '#b07650', shade: '#956140', hairStyle: 'short', mustache: 1, wide: 1, cloth: '#d9b45a', collar: '#f3e6bd', bg: '#f5edd5' },
    farah: { name: 'Farah', role: 'Your manager', skin: '#d3a07a', shade: '#b98660', hairStyle: 'bob', cloth: '#f2efe8', blazer: '#2f3d4f', bg: '#e5e9ee' },
    iyer: { name: 'Dr Iyer', role: 'Your doctor', skin: '#9c6444', shade: '#83513a', hairStyle: 'short', hair: '#5b534d', glasses: 1, cloth: '#f4f4ef', coat: 1, bg: '#e3f0ec' },
    anu: { name: 'Anu', role: 'Your child', skin: '#c48a60', shade: '#a8724d', hairStyle: 'pony', cloth: '#e3a33b', bg: '#f7ecd6' },
    zoya: { name: 'Zoya', role: 'A college friend', skin: '#d29a70', shade: '#b88158', hairStyle: 'curly', cloth: '#2a9d8f', bg: '#def1ee' },
    kabir: { name: 'Kabir', role: 'A friend who cooks', skin: '#ad7149', shade: '#935c3a', hairStyle: 'short', beard: 1, cloth: '#c06a2b', apron: '#efe6d2', bg: '#f5e6d8' },
    news: { name: 'The news', role: 'Markets', icon: 'news', bg: '#f7e4de' },
    car: { name: 'The showroom', role: 'A new car', icon: 'car', bg: '#dde9e2' },
    home: { name: 'A flat', role: 'For sale', icon: 'home', bg: '#e6efe9' },
    offer: { name: 'A job offer', role: 'A young company', icon: 'letter', bg: '#f3ecd9' },
    cover: { name: 'Health cover', role: 'Your own policy', icon: 'shield', bg: '#e3f1e8' }
  };

  /* who brings each card, what they say, and how they look after each choice */
  var SCENES = {
    layoff: { who: 'farah', mood: 'sad', say: 'I\'m so sorry. The company is cutting jobs, and yours is one of them.', after: ['sad', 'sad', 'calm'] },
    parent: { who: 'maa', mood: 'worried', say: 'The doctor saw Papa today. He needs heart surgery, soon.', after: ['happy', 'happy', 'worried'] },
    hospital: { who: 'iyer', mood: 'calm', say: 'The tests are clear. You need an operation, and sooner is better.', after: ['calm', 'happy', 'worried'] },
    tip: { who: 'vikram', mood: 'happy', say: 'Join this group! I doubled my money in three months.', after: ['happy', 'happy', 'sad'], group: 'Sure Profit Club' },
    trip: { who: 'zoya', mood: 'happy', say: 'We\'re finally doing it: one week abroad, all of us. You\'re in, right?', after: ['happy', 'happy', 'sad'] },
    scheme: { who: 'sunil', mood: 'happy', say: 'Why keep money in a bank? Our company pays 2% every month, never missed once.', after: ['happy', 'happy', 'sad'] },
    wedding: { who: 'maa', mood: 'happy', say: 'Both families are so excited. Everyone is asking about the hall.', after: ['happy', 'happy', 'worried', 'happy'] },
    car: { who: 'car', say: 'Drive home today. Just 10% down, easy EMIs.' },
    home: { who: 'home', say: 'A sunny 2BHK, ready to move in. We\'ll arrange the bank loan on the spot.' },
    college: { who: 'anu', mood: 'happy', say: 'I got in! It\'s the college I wanted. Can we manage it?', after: ['happy', 'happy', 'sad'] },
    sister: { who: 'meera', mood: 'happy', say: 'It\'s fixed, December! Maa and Papa wanted me to ask you first.', after: ['happy', 'sad', 'calm'] },
    crash: { who: 'news', say: 'Markets fall 35% in a few weeks. Experts say it could get worse.' },
    job: { who: 'offer', say: 'We\'d love to have you. 40% more pay, starting next month.' },
    course: { who: 'farah', mood: 'calm', say: 'There\'s an evening course that could put you up for promotion.', after: ['happy', 'happy', 'calm'] },
    cover: { who: 'cover', say: 'Office cover ends the day the job ends. Your own policy stays with you.' },
    bonus: { who: 'farah', mood: 'happy', say: 'A great year. Your bonus is in this month\'s pay.', after: ['happy', 'happy', 'happy'] },
    side: { who: 'kabir', mood: 'happy', say: 'A cloud kitchen, you and me. Orders are booming in our area.', after: ['happy', 'happy', 'sad'] },
    friend: { who: 'ravi', mood: 'worried', say: 'I hate asking. The shop\'s in trouble, and the bank won\'t help.', after: ['happy', 'calm', 'sad'] },
    retire: { who: 'you', mood: 'calm', say: 'The last day at work. From now on, savings pay for every month.', after: ['calm', 'happy', 'happy'] },
    kidflat: { who: 'anu', mood: 'happy', say: 'I found a flat I love. Could you help with the down payment?', after: ['happy', 'calm', 'sad'] }
  };

  /* the engine says "your friend"; in the story they have names */
  var NAMES = [
    [/^Your closest friend/, 'Ravi'], [/^Your friend/, 'Ravi'], [/^Your father/, 'Papa'], [/^Your sister/, 'Meera'],
    [/^A cousin's finance company/, 'Sunil\'s finance company'], [/^The cousin's company/, 'Sunil\'s company'],
    [/^A friend wants to start a cloud kitchen with you/, 'Kabir wants to start a cloud kitchen with you'], [/^The cloud kitchen/, 'Kabir\'s cloud kitchen'],
    [/^Your grown child/, 'Anu'], [/^Your child gets/, 'Anu gets'], [/A colleague says they doubled their money\./, 'Vikram swears it doubled the money he put in.'], [/^Your colleague calls you scared\./, 'Vikram calls you scared.'],
    [/^Friends plan/, 'Zoya and the college gang plan']
  ];
  function named(t) { t = String(t || ''); NAMES.forEach(function (n) { t = t.replace(n[0], n[1]); }); return t; }

  var SAD = /gone|vanished|never|shut|worse|closed|hit|weak|unpaid|lost/i, GLAD = /paid back|works|thriving|recovered|bounced|paid off|promotion|well|helped/i;
  function moodOf(text) { return SAD.test(text) ? 'sad' : GLAD.test(text) ? 'happy' : 'calm'; }

  var look = 0;
  function person(key) { return key === 'you' ? Object.assign({ name: 'You', role: '', ages: 1 }, LOOKS[look]) : P[key]; }

  root.YoyCast = {
    LOOKS: LOOKS,
    setLook: function (i) { look = Math.max(0, Math.min(LOOKS.length - 1, i | 0)); },
    getLook: function () { return look; },
    look: function (i) { return face(Object.assign({ ages: 1 }, LOOKS[i])); },
    scene: function (id) { return SCENES[id] || { who: 'you', say: '' }; },
    person: person,
    face: function (key, o) { var p = person(key) || P.news; return face(p, o); },
    after: function (id, i) { var sc = SCENES[id]; return sc && sc.after ? sc.after[i] || sc.mood || 'calm' : 'calm'; },
    moodOf: moodOf,
    named: named
  };
  if (typeof module === 'object' && module.exports) module.exports = root.YoyCast;
})(typeof window !== 'undefined' ? window : this);

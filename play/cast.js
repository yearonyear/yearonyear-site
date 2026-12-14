/* Life in Rupees: plain event icons. Year on Year LLP.
   No people, no names, no faces. Nothing here changes the money maths. */
(function (root) {
  'use strict';
  var P = {
    case: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
    caseX: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M10 12l4 4M14 12l-4 4"/>',
    cross: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v4M12 14.5v.01"/>',
    pct: '<circle cx="12" cy="12" r="9"/><path d="M8.5 15.5l7-7"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/>',
    plane: '<path d="M3 14l18-7-6 13-3-5z"/><path d="M12 15l3-3"/>',
    rings: '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M10 6l2-3 2 3"/>',
    car: '<path d="M4 16v-4l2-5h12l2 5v4z"/><path d="M4 12h16"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5"/>',
    down: '<path d="M3 5v15h18"/><path d="M6 8l4 4 3-3 6 7"/><path d="M15 16h4v-4"/>',
    up: '<path d="M3 5v15h18"/><path d="M6 16l4-4 3 3 6-7"/><path d="M15 8h4v4"/>',
    book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-2-4-6-4-5-1 1 1 3 1 5 1 2 0 4 0 5-1 1-3-3-3-5 1"/>',
    shop: '<path d="M4 9l2-5h12l2 5"/><path d="M4 9c0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0"/><path d="M5 11v9h14v-9M10 20v-5h4v5"/>',
    hand: '<path d="M3 14h4l5 3h5a2 2 0 0 0 0-4h-4"/><path d="M7 14l3-3h5"/><circle cx="16" cy="6" r="2.5"/>',
    sun: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0"/><path d="M12 6v2M5 10l1.5 1.5M19 10l-1.5 1.5"/>',
    key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M9 8h6M9 11h6M9 8c4 0 4 6 0 6l5 3"/>',
    dot: '<circle cx="12" cy="12" r="3"/>',
    sky0: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    sky1: '<circle cx="9" cy="9" r="3"/><path d="M9 3v1.5M3 9h1.5M4.8 4.8l1 1M13.2 4.8l-1 1"/><path d="M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 19z"/>',
    sky2: '<path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 18z"/>',
    sky3: '<path d="M7 15h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.6A3.2 3.2 0 0 0 7 15z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>'
  };
  var CARD = {
    layoff: ['caseX', 'bad'], job: ['case', 'ok'], course: ['book', 'ok'], bonus: ['gift', 'good'],
    parent: ['cross', 'bad'], hospital: ['cross', 'bad'], cover: ['shield', 'ok'],
    tip: ['chat', 'bad'], scheme: ['pct', 'bad'], crash: ['down', 'bad'],
    trip: ['plane', 'ok'], wedding: ['rings', 'ok'], sister: ['rings', 'ok'],
    car: ['car', 'ok'], home: ['home', 'ok'], college: ['cap', 'ok'], kidflat: ['key', 'ok'],
    side: ['shop', 'ok'], friend: ['hand', 'ok'], retire: ['sun', 'ok']
  };
  var NAME = {
    layoff: 'Losing your job', job: 'A job offer', course: 'An evening course', bonus: 'A bonus',
    parent: "Your father's surgery", hospital: 'Your operation', cover: 'Buying health cover',
    tip: 'A WhatsApp tip', scheme: "A cousin's finance company", crash: 'A market fall',
    trip: 'A trip with friends', wedding: 'Your wedding', sister: "Your sister's wedding",
    car: 'A car', home: 'A home', college: 'College fees', kidflat: "Your child's flat",
    side: 'A cloud kitchen', friend: "A friend's shop", retire: 'Life after work'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (P[k] || P.dot) + '</svg>'; }
  var api = {
    /* the icon for a card id, or for a line kind: paid, up, pay */
    icon: function (k) { var c = CARD[k]; return svg(c ? c[0] : k === 'paid' ? 'check' : k === 'up' ? 'up' : k === 'pay' ? 'coin' : 'dot'); },
    tone: function (k) { var c = CARD[k]; return c ? c[1] : 'ok'; },
    /* how settled life feels, as weather: 0 settled, 1 mostly fine, 2 uneasy, 3 shaken */
    name: function (k) { return NAME[k] || ''; },
    band: function (p) { return p >= 70 ? 0 : p >= 50 ? 1 : p >= 30 ? 2 : 3; },
    sky: function (p) { var b = api.band(p); return { b: b, svg: svg('sky' + b), word: ['Settled', 'Mostly fine', 'Uneasy', 'Shaken'][b] }; }
  };
  root.YoyCast = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);

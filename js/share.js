/* Year on Year: pass it on. One calm share box at the moment a game or puzzle ends.
   Plain links only (WhatsApp, the phone's own share menu, copy link): no third-party widgets.
   The visitor sees the exact message before it goes. Their own amounts never go in it. */
(function () {
  var w = window, d = document, n = navigator;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function T(k, p) { try { if (w.yoyTrack) w.yoyTrack(k, p || {}); } catch (e) {} }
  function link(path, via) { return 'https://yearonyear.in' + path + (path.indexOf('?') < 0 ? '?' : '&') + 'utm_source=' + via; }

  var CSS = '.yshare{margin:22px 0 0;padding:18px 20px;border:1px solid #e6dfca;border-radius:14px;background:#fffdf7;color:#1d2a24;text-align:left;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.55}' +
    '.yshare h3{margin:0 0 4px;font-family:Fraunces,Georgia,serif;font-size:1.12rem;color:#144c30;font-weight:600}' +
    '.yshare .sh-why{margin:0 0 12px;font-size:.95rem;color:#4a5852}' +
    '.yshare .sh-msg{margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#eef3ee;font-size:.93rem;color:#22332b;white-space:pre-line}' +
    '.yshare .sh-opt{display:flex;align-items:center;gap:8px;margin:0 0 12px;font-size:.9rem;color:#4a5852;cursor:pointer}' +
    '.yshare .sh-opt input{width:18px;height:18px;accent-color:#144c30;margin:0}' +
    '.yshare .sh-b{display:flex;flex-wrap:wrap;gap:10px;align-items:center}' +
    '.yshare .sh-b a,.yshare .sh-b button{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:10px;font:inherit;font-size:.95rem;font-weight:600;cursor:pointer;text-decoration:none;border:2px solid #144c30;background:#fff;color:#144c30;line-height:1.2}' +
    '.yshare .sh-b a.wa{background:#144c30;color:#fff}.yshare .sh-b a.wa:hover{background:#1f6b45;border-color:#1f6b45}' +
    '.yshare .sh-b svg{width:18px;height:18px;flex:none}' +
    '.yshare .sh-b a:focus-visible,.yshare .sh-b button:focus-visible,.yshare .sh-opt input:focus-visible{outline:2px solid #b8892b;outline-offset:2px}' +
    '.yshare .sh-ok{margin:8px 0 0;min-height:1.2em;font-size:.9rem;color:#1f6b45}' +
    '.yshare .sh-pic{margin:0 0 12px}.yshare .sh-pic img{display:block;width:100%;max-width:300px;border-radius:12px;border:1px solid #e6dfca}';
  function css() { if (d.getElementById('yshareCss')) return; var s = d.createElement('style'); s.id = 'yshareCss'; s.textContent = CSS; d.head.appendChild(s); }

  var WA = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';

  /* o: { from, path, title, why, text(withResult) -> string, result: label for the toggle (optional), card: () -> Promise<Blob|null> (optional) } */
  function mount(el, o) {
    if (!el) return null; css();
    var withRes = !!o.result, pic = null;
    el.className = 'yshare'; el.hidden = false;
    el.innerHTML = '<h3>' + esc(o.title) + '</h3><p class="sh-why">' + esc(o.why) + '</p>' +
      '<div class="sh-pic" hidden></div>' +
      '<p class="sh-msg" aria-label="The message you would send"></p>' +
      (o.result ? '<label class="sh-opt"><input type="checkbox" checked> ' + esc(o.result) + '</label>' : '') +
      '<div class="sh-b"><a class="wa" target="_blank" rel="noopener">' + WA + 'Send on WhatsApp</a>' +
      (n.share ? '<button type="button" class="more">More ways to share</button>' : '') +
      '<button type="button" class="cp">Copy link</button></div><p class="sh-ok" aria-live="polite"></p>';
    var msg = el.querySelector('.sh-msg'), wa = el.querySelector('.wa'), ok = el.querySelector('.sh-ok');
    function text(via) { return o.text(withRes) + '\n' + link(o.path, via); }
    function paint() { var pp = el.querySelector('.sh-pic'); if (pic) pp.hidden = !withRes; msg.textContent = text('share').replace(/[?&]utm_source=share$/, ''); wa.href = 'https://wa.me/?text=' + encodeURIComponent(text('wa')); }
    var box = el.querySelector('.sh-opt input');
    if (box) box.addEventListener('change', function () { withRes = box.checked; paint(); });
    wa.addEventListener('click', function () { T('share', { from: o.from, via: 'whatsapp', result: withRes ? 1 : 0 }); });
    var more = el.querySelector('.more');
    if (more) more.addEventListener('click', function () {
      var data = { title: 'Year on Year', text: o.text(withRes), url: link(o.path, 'sheet') };
      var go = function (files) {
        if (files && n.canShare && n.canShare({ files: files })) data.files = files;
        n.share(data).then(function () { T('share', { from: o.from, via: 'sheet', pic: data.files ? 1 : 0, result: withRes ? 1 : 0 }); }).catch(function () {});
      };
      /* the picture is made in advance, because phones only open the share menu straight after a tap */
      go(pic && withRes ? [new File([pic], 'year-on-year.png', { type: 'image/png' })] : null);
    });
    el.querySelector('.cp').addEventListener('click', function () {
      var t = link(o.path, 'copy'), done = function () { ok.textContent = 'Link copied. Paste it anywhere.'; T('share', { from: o.from, via: 'copy' }); };
      if (n.clipboard && n.clipboard.writeText) n.clipboard.writeText(t).then(done, function () { ok.textContent = t; });
      else { ok.textContent = t; }
    });
    paint(); var api = { refresh: paint };
    if (o.card) try {
      o.card().then(function (b) {
        if (!b) return; pic = b;
        var p = el.querySelector('.sh-pic'), url = URL.createObjectURL(b);
        p.innerHTML = '<img alt="Picture that goes with the message: ' + esc(o.cardAlt || '') + '" src="' + url + '">'; p.hidden = !withRes;
      }).catch(function () {});
    } catch (e) {}
    return api;
  }
  w.yoyShare = { mount: mount };
})();

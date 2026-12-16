/* Year on Year: the share box under "One thing to keep" on tool pages. The message is fixed text:
   it never carries the visitor's own amounts. */
(function () {
  function go() {
    if (!window.yoyShare) return;
    [].forEach.call(document.querySelectorAll('.keepshare[data-from]'), function (el) {
      var t = el.getAttribute('data-text');
      yoyShare.mount(el, { from: el.getAttribute('data-from'), path: el.getAttribute('data-path'),
        title: el.getAttribute('data-title'), why: el.getAttribute('data-why'), text: function () { return t; } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

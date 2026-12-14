/* Bluethroat Labs, small UI behaviours. Everything here is an enhancement: the markup works without it.
   1. Phone menu: the hamburger is a native <details data-bt-menu> (opens without JS). This adds the live
      behaviour: Escape closes and returns focus, a link pick or an outside tap closes, widening past
      1024 closes, and the button label follows the state.
   2. Announcement strip: [data-bt-strip-close] removes the strip until the next page load (as live).
   3. Code blocks: [data-bt-copy] copies the nearest .bt-code <pre> and shows "Copied" for 1.5s.
   4. Docs: <details data-bt-docs-nav> stays open on desktop and starts closed on phones.
   Usage: <script src="assets/js/menu.js" defer></script> */
(function () {
  'use strict';
  var LG = window.matchMedia ? matchMedia('(min-width: 1024px)') : { matches: true, addEventListener: function () {} };

  function menus() { return document.querySelectorAll('details[data-bt-menu]'); }
  function label(d) {
    var s = d.querySelector('summary');
    if (s) s.setAttribute('aria-label', d.open ? 'Close menu' : 'Open menu');
  }
  function close(d, refocus) {
    if (!d.open) return;
    d.open = false;
    if (refocus) { var s = d.querySelector('summary'); if (s) s.focus(); }
  }

  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d.matches && d.matches('details[data-bt-menu]')) label(d);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    menus().forEach(function (d) { if (d.open) { e.preventDefault(); close(d, true); } });
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    menus().forEach(function (d) {
      if (!d.open) return;
      if (!d.contains(t)) close(d);
      else if (t.closest('.bt-menu a')) close(d);
    });

    var x = t.closest && t.closest('[data-bt-strip-close]');
    if (x) {
      var strip = x.closest('.bt-strip');
      if (strip) strip.remove();
    }

    var copy = t.closest && t.closest('[data-bt-copy]');
    if (copy) {
      var block = copy.closest('.bt-code');
      var pre = block && block.querySelector('pre');
      if (!pre || !navigator.clipboard) return;
      var text = copy.querySelector('[data-bt-copy-label]') || copy;
      navigator.clipboard.writeText(pre.innerText).then(function () {
        var was = text.textContent;
        text.textContent = 'Copied';
        setTimeout(function () { text.textContent = was; }, 1500);
      });
    }
  });

  function docsNav() {
    document.querySelectorAll('details[data-bt-docs-nav]').forEach(function (d) { d.open = LG.matches; });
  }
  LG.addEventListener('change', function (e) {
    if (e.matches) menus().forEach(function (d) { close(d); });
    docsNav();
  });

  function ready() { menus().forEach(label); docsNav(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();

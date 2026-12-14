/* Bluethroat Labs, theme switch.
   Load it in <head> (not deferred) so the class is set before first paint.
   Same contract as the live site (next-themes): localStorage key "theme", default "dark" even for
   OS-light users ("system" is honoured only if stored), class "dark" / "light" on <html>,
   color-scheme set to match, and no transitions during the switch.
   Any element with [data-bt-theme-toggle] toggles. Without JS the page stays dark and the toggle hides. */
(function () {
  'use strict';
  var KEY = 'theme';
  var root = document.documentElement;

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function resolve(t) {
    if (t === 'light' || t === 'dark') return t;
    if (t === 'system' && window.matchMedia) return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    return 'dark';
  }
  function apply(t) {
    root.classList.remove('light', 'dark');
    root.classList.add(t);
    root.style.colorScheme = t;
  }
  function freezeTransitions() {
    var s = document.createElement('style');
    s.textContent = '*,*::before,*::after{transition:none!important}';
    document.head.appendChild(s);
    void getComputedStyle(document.body || root).opacity;
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.remove(); }); });
  }
  function set(t) {
    freezeTransitions();
    apply(resolve(t));
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode: still switches */ }
  }
  function toggle() { set(root.classList.contains('light') ? 'dark' : 'light'); }

  root.classList.add('js');
  apply(resolve(stored()));

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bt-theme-toggle]');
    if (b) { e.preventDefault(); toggle(); }
  });

  window.BtTheme = { toggle: toggle, set: set, get: function () { return root.classList.contains('light') ? 'light' : 'dark'; } };
})();

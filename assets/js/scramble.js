/* Bluethroat Labs, nav letter scramble (optional). Recreates the live SanskritHoverText:
   - every character sits in a 1ch cell (so the word is n × 1ch wide; the CSS does the same without JS);
   - on mouseenter a white box walks the word, one letter every 125ms, and snaps (no tween);
   - the active letter turns to the ground colour and swaps to a random Devanagari vowel every 62.5ms
     (the first sample still shows the real letter);
   - after the last letter it stops: it plays once per hover. mouseleave stops it at once and restores.
   Mark any link with data-scramble. Only runs with a mouse and without reduced motion.
   Usage: <script src="assets/js/scramble.js" defer></script>; for late content call BtScramble.init(root). */
(function () {
  'use strict';
  var VOWELS = 'अ आ इ ई उ ऊ ए ऐ ओ औ अं अः ऋ ॠ ऌ'.split(' ');
  var STEP = 125;              // ms per letter
  var SWAP = STEP / 2;         // ms per glyph swap
  var mqHover = window.matchMedia ? matchMedia('(hover: hover)') : { matches: true };
  var mqCalm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function build(el) {
    if (el.__btScramble) return;
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    var chars = Array.from(text);
    el.textContent = '';
    var sr = document.createElement('span');
    sr.className = 'bt-sr';
    sr.textContent = text;
    var wrap = document.createElement('span');
    wrap.className = 'bt-scr';
    wrap.setAttribute('aria-hidden', 'true');
    var cells = chars.map(function (ch) {
      var c = document.createElement('span');
      c.className = 'bt-scr__c';
      var box = document.createElement('span');
      box.className = 'bt-scr__box';
      var g = document.createElement('span');
      g.className = 'bt-scr__g';
      g.textContent = ch;
      c.appendChild(box);
      c.appendChild(g);
      wrap.appendChild(c);
      return { el: c, g: g, ch: ch, timer: 0 };
    });
    el.appendChild(sr);
    el.appendChild(wrap);

    var walk = 0, current = -1;
    function off(i) {
      var c = cells[i];
      if (!c) return;
      clearInterval(c.timer);
      c.el.classList.remove('is-on');
      c.g.textContent = c.ch;
    }
    function on(i) {
      var c = cells[i];
      c.el.classList.add('is-on');
      c.timer = setInterval(function () {
        c.g.textContent = VOWELS[Math.floor(Math.random() * VOWELS.length)];
      }, SWAP);
    }
    function stop() {
      clearInterval(walk);
      if (current > -1) off(current);
      current = -1;
    }
    function start() {
      if (!mqHover.matches || mqCalm.matches) return;
      stop();
      current = 0;
      on(0);
      walk = setInterval(function () {
        off(current);
        current += 1;
        if (current < cells.length) on(current);
        else { clearInterval(walk); current = -1; }
      }, STEP);
    }
    el.addEventListener('mouseenter', start);
    el.addEventListener('mouseleave', stop);
    el.__btScramble = { start: start, stop: stop };
  }

  function init(root) {
    (root || document).querySelectorAll('[data-scramble]').forEach(build);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
  window.BtScramble = { init: init };
})();

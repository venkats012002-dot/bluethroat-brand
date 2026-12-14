/* Bluethroat Labs, design-system guide behaviour (guide/index.html).
   Runs from disk (file://): no fetch, no frameworks. Load it deferred, before ../assets/js/scramble.js, so the
   component snippets are captured before the scramble rewrites nav links.
    1. Snippets and demo tools      6. Viewer (deck slides)
    2. Copy                         7. Logo shards, colour roles
    3. Router (#/, #/chapter, #/chapter/section)
    4. Contents, pager, scroll spy  8. Checklist (localStorage, wrapped in try/catch)
    5. Scaled previews              9. Search, tabs, prompts, demo links */
(function () {
  'use strict';
  var doc = document;
  var LG = window.matchMedia ? matchMedia('(min-width: 1024px)') : { matches: true, addEventListener: function () {} };
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  var home = $('#g-home'), docs = $('#g-docs'), content = $('#g-content');
  var chapters = $$('.g-chapter', content).map(function (el) {
    return { slug: el.id.replace(/^ch-/, ''), title: el.getAttribute('data-title'), group: el.getAttribute('data-group'), el: el };
  });
  var bySlug = {};
  chapters.forEach(function (c) { bySlug[c.slug] = c; });

  /* ------------------------------------------------------------------ 1. Snippets and demo tools */
  function dedent(html) {
    var lines = html.replace(/\t/g, '  ').split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    var min = Infinity;
    lines.forEach(function (l) { if (l.trim()) min = Math.min(min, l.match(/^ */)[0].length); });
    return lines.map(function (l) { return l.slice(min === Infinity ? 0 : min); }).join('\n');
  }
  $$('.g-demo').forEach(function (demo) {
    var inner = $('.g-demo__inner', demo);
    if (inner) demo.__snippet = dedent(inner.innerHTML).replace(/\.\.\/assets\//g, '../../assets/');
    var tools = $('[data-g-demo-tools]', demo);
    if (tools) {
      tools.innerHTML =
        '<div class="g-seg" role="group" aria-label="Preview theme">' +
        '<button type="button" data-g-theme="dark" aria-pressed="true">Dark</button>' +
        '<button type="button" data-g-theme="light" aria-pressed="false">Light</button></div>' +
        '<button class="bt-code__copy g-copy" type="button" data-g-copy-demo><svg class="bt-i" aria-hidden="true"><use href="#i-copy"/></svg><span data-g-label>Copy HTML</span></button>';
    }
  });
  function pageTheme() { return doc.documentElement.classList.contains('light') ? 'light' : 'dark'; }
  function syncSegs() {
    $$('.g-demo').forEach(function (demo) {
      var stage = $('.g-demo__stage', demo);
      var t = (stage && stage.getAttribute('data-theme')) || pageTheme();
      $$('[data-g-theme]', demo).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-g-theme') === t)); });
    });
  }
  syncSegs();

  /* ------------------------------------------------------------------ 2. Copy */
  function feedback(btn, ok) {
    if (!btn) return;
    var label = btn.querySelector('[data-g-label]') || btn.querySelector('.g-swatch__hex') || btn;
    if (btn.__gTimer) clearTimeout(btn.__gTimer);
    else btn.__gWas = label.textContent;
    label.textContent = ok ? 'Copied' : 'Press ⌘C';
    btn.classList.add('is-done');
    btn.__gTimer = setTimeout(function () { label.textContent = btn.__gWas; btn.classList.remove('is-done'); btn.__gTimer = 0; }, 1500);
  }
  function copyText(text, btn) {
    function fallback() {
      var ta = doc.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      feedback(btn, ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { feedback(btn, true); }, fallback);
    } else fallback();
  }
  function svgFor(id) {
    var sym = doc.getElementById(id);
    if (!sym) return '';
    var vb = sym.getAttribute('viewBox');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" fill="currentColor" role="img" aria-label="Bluethroat Labs">' + sym.innerHTML + '</svg>';
  }
  doc.addEventListener('click', function (e) {
    var t = e.target;
    var b = t.closest && t.closest('[data-g-copy], [data-g-copy-from], [data-g-copy-pre], [data-g-copy-demo], [data-g-copy-svg], [data-g-copy-prompt]');
    if (!b) return;
    var text = '';
    if (b.hasAttribute('data-g-copy')) text = b.getAttribute('data-g-copy');
    else if (b.hasAttribute('data-g-copy-from')) { var line = b.closest('.g-line'); text = line ? $('.g-line__text', line).textContent : ''; }
    else if (b.hasAttribute('data-g-copy-pre')) { var code = b.closest('.bt-code'); text = code ? $('pre', code).innerText : ''; }
    else if (b.hasAttribute('data-g-copy-demo')) { var demo = b.closest('.g-demo'); text = demo ? demo.__snippet : ''; }
    else if (b.hasAttribute('data-g-copy-svg')) text = svgFor(b.getAttribute('data-g-copy-svg'));
    else if (b.hasAttribute('data-g-copy-prompt')) { var pr = b.closest('.g-prompt'); text = pr ? $('p', pr).textContent : ''; }
    text = (text || '').replace(/[ \t]+\n/g, '\n').trim();
    if (!b.hasAttribute('data-g-copy-pre') && !b.hasAttribute('data-g-copy-demo') && !b.hasAttribute('data-g-copy-svg')) text = text.replace(/\s+/g, ' ');
    if (text) copyText(text, b);
  });

  /* Theme switch on a single demo stage; the page toggle (theme.js) runs first, then we resync. */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-g-theme]');
    if (b) {
      var stage = $('.g-demo__stage', b.closest('.g-demo'));
      if (stage) stage.setAttribute('data-theme', b.getAttribute('data-g-theme'));
      syncSegs();
      return;
    }
    if (e.target.closest && e.target.closest('[data-bt-theme-toggle]')) {
      setTimeout(function () { syncSegs(); reloadThemed(); }, 0);
    }
  });

  /* Links inside demos and hover samples are for looking at, not leaving the guide. */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.g-demo__stage a, .g-hover a, .g-scramble a');
    if (a) e.preventDefault();
  }, true);

  /* ------------------------------------------------------------------ 5. Scaled previews */
  var ro = window.ResizeObserver ? new ResizeObserver(function (entries) {
    entries.forEach(function (en) {
      var el = en.target;
      if (el.classList.contains('g-prev')) scalePrev(el);
      else if (el.classList.contains('g-demo__stage')) fitStage(el);
    });
  }) : null;
  function num(el, k, d) { var v = parseFloat(el.getAttribute('data-' + k)); return isNaN(v) ? d : v; }
  function scalePrev(p) {
    var f = $('iframe', p);
    var w = num(p, 'w', num(p, 'vw', 1440));
    var s = p.clientWidth / w;
    if (!f || !s) return;
    f.style.transform = 'scale(' + s + ') translate(' + (-num(p, 'x', 0)) + 'px,' + (-num(p, 'y', 0)) + 'px)';
  }
  function setupPrev(p) {
    if (p.__g) return;
    p.__g = true;
    var f = $('iframe', p);
    var vw = num(p, 'vw', 1440), vh = num(p, 'vh', 900);
    p.style.aspectRatio = num(p, 'w', vw) + ' / ' + num(p, 'h', vh);
    if (f) { f.style.width = vw + 'px'; f.style.height = vh + 'px'; }
    if (ro) ro.observe(p);
    scalePrev(p);
  }
  $$('.g-prev').forEach(setupPrev);
  function activate(scope) {
    $$('.g-prev[data-src]', scope).forEach(function (p) {
      var f = $('iframe', p);
      if (f && !f.getAttribute('src')) f.setAttribute('src', p.getAttribute('data-src'));
      scalePrev(p);
    });
    $$('.g-demo__stage[data-min]', scope).forEach(function (st) {
      if (!st.__g) { st.__g = true; if (ro) ro.observe(st); }
      fitStage(st);
    });
  }
  function reloadThemed() {
    $$('.g-prev[data-themed] iframe[src]').forEach(function (f) { f.setAttribute('src', f.getAttribute('src')); });
  }
  /* Wide components (nav, cards, footer) are drawn at their desktop width and zoomed to fit the column. */
  function fitStage(st) {
    var min = num(st, 'min', 0), inner = st.firstElementChild, w = st.clientWidth;
    if (!inner || !w) return;
    if (LG.matches && w < min) { inner.style.width = min + 'px'; inner.style.zoom = String(w / min); }
    else { inner.style.width = ''; inner.style.zoom = ''; }
  }

  /* ------------------------------------------------------------------ 3. Router */
  var titleEl = $('#g-title'), crumbGroup = $('#g-crumb-group'), crumbPage = $('#g-crumb-page');
  var tocList = $('#g-toc'), pager = $('#g-pager');
  var current = null, homeY = 0, active = null;
  var ALIAS = { 'one-pager': 'posters', poster: 'posters', advisory: 'reports' };

  function parse() {
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    var page = decodeURIComponent(parts[0] || ''), sub = decodeURIComponent(parts.slice(1).join('/'));
    if (page === 'overview') page = '';
    if (ALIAS[page]) page = ALIAS[page];
    return { page: page, sub: sub };
  }
  function scrollToEl(el) {
    if (!el) return;
    var panel = el.closest('[role="tabpanel"][hidden]');
    if (panel) { var t = doc.querySelector('[data-g-tab="' + panel.id + '"]'); if (t) t.click(); }
    requestAnimationFrame(function () { el.scrollIntoView({ block: 'start' }); });
  }
  function render() {
    var r = parse();
    var ch = bySlug[r.page];
    if (!ch) showHome(r.page ? '' : r.sub);
    else showChapter(ch, r.sub);
  }
  function showHome(sub) {
    var from = current;
    home.hidden = false; docs.hidden = true;
    doc.title = 'Design System | Bluethroat Labs';
    current = 'home'; active = null;
    activate(home);
    if (sub) scrollToEl(doc.getElementById('overview-' + sub));
    else if (from && from !== 'home') window.scrollTo({ top: homeY, behavior: 'instant' });
  }
  function showChapter(ch, sub) {
    if (current === 'home') homeY = window.scrollY;
    var changed = current !== ch.slug;
    home.hidden = true; docs.hidden = false;
    if (changed) {
      chapters.forEach(function (c) { c.el.hidden = c !== ch; });
      titleEl.textContent = ch.title;
      crumbGroup.textContent = ch.group;
      crumbPage.textContent = ch.title;
      doc.title = ch.title + ' · Design System | Bluethroat Labs';
      $$('#g-list .bt-docs__item').forEach(function (a) {
        if (a.getAttribute('href') === '#/' + ch.slug) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      $$('[data-g-nav]').forEach(function (a) {
        if (a.getAttribute('data-g-nav') === ch.slug) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      buildToc(ch); buildPager(ch);
      activate(ch.el);
      if (!LG.matches) $$('details[data-bt-docs-nav]').forEach(function (d) { d.open = false; });
      active = ch;
    }
    current = ch.slug;
    if (sub) scrollToEl(doc.getElementById(ch.slug + '-' + sub));
    else if (changed) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      try { titleEl.focus({ preventScroll: true }); } catch (e) { /* old browsers */ }
    }
    spy();
  }

  /* ------------------------------------------------------------------ 4. Contents, pager, scroll spy */
  function secLabel(sec) {
    var h = $('.g-h2', sec);
    if (!h) return '';
    var c = h.cloneNode(true);
    $$('.bt-anchor', c).forEach(function (a) { a.remove(); });
    return c.textContent.trim();
  }
  function buildToc(ch) {
    tocList.innerHTML = '';
    $$('.g-sec', ch.el).forEach(function (sec) {
      var label = secLabel(sec);
      if (!label) return;
      var li = doc.createElement('li'), a = doc.createElement('a');
      a.href = '#/' + ch.slug + '/' + sec.id.slice(ch.slug.length + 1);
      a.textContent = label;
      a.setAttribute('data-g-sec', sec.id);
      li.appendChild(a); tocList.appendChild(li);
    });
  }
  function pagerCard(href, label, title, next) {
    return '<a class="bt-pager__card' + (next ? ' bt-pager__card--next' : '') + '" href="' + href + '">' +
      '<span class="bt-pager__label">' + (next ? '' : '<svg class="bt-i" aria-hidden="true"><use href="#i-arrow-left"/></svg>') + label +
      (next ? '<svg class="bt-i" aria-hidden="true"><use href="#i-arrow-right"/></svg>' : '') + '</span>' +
      '<span class="bt-pager__title">' + title + '</span></a>';
  }
  function buildPager(ch) {
    var i = chapters.indexOf(ch), prev = chapters[i - 1], next = chapters[i + 1];
    pager.innerHTML = (prev ? pagerCard('#/' + prev.slug, 'Previous', prev.title) : pagerCard('#/', 'Previous', 'Overview')) +
      (next ? pagerCard('#/' + next.slug, 'Next', next.title, true) : pagerCard('#/', 'Next', 'Overview', true));
  }
  var spyQueued = false;
  function spy() {
    if (!active) return;
    var links = $$('a[data-g-sec]', tocList), cur = null;
    links.forEach(function (a) {
      var s = doc.getElementById(a.getAttribute('data-g-sec'));
      if (s && s.getBoundingClientRect().top < 170) cur = a;
    });
    if (!cur && links.length) cur = links[0];
    links.forEach(function (a) { if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', function () {
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(function () { spyQueued = false; spy(); });
  }, { passive: true });

  /* ------------------------------------------------------------------ 6. Viewer (deck slides) */
  $$('.g-viewer').forEach(function (v) {
    var p = $('.g-prev', v), y0 = num(v, 'y0', 0), step = num(v, 'step', 0), n = num(v, 'count', 1), i = 0;
    var list = doc.querySelector('[data-g-viewer="' + v.id + '"]');
    var items = list ? $$('[data-g-slide]', list) : [];
    var nowEl = $('[data-g-now]', v), nameEl = $('[data-g-name]', v);
    var prevB = $('[data-g-step="-1"]', v), nextB = $('[data-g-step="1"]', v);
    function nameOf(k) { var it = items[k], nm = it && $('.g-layout__name', it); return nm ? nm.firstChild.textContent.trim() : ''; }
    function go(k, reveal) {
      i = Math.max(0, Math.min(n - 1, k));
      p.setAttribute('data-y', String(y0 + step * i));
      scalePrev(p);
      nowEl.textContent = pad(i + 1); nameEl.textContent = nameOf(i);
      prevB.disabled = i === 0; nextB.disabled = i === n - 1;
      items.forEach(function (it, j) { if (j === i) it.setAttribute('aria-current', 'true'); else it.removeAttribute('aria-current'); });
      if (reveal) {
        var r = v.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight) v.scrollIntoView({ block: 'nearest' });
      }
    }
    v.addEventListener('click', function (e) { var b = e.target.closest('[data-g-step]'); if (b) go(i + Number(b.getAttribute('data-g-step'))); });
    v.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    });
    items.forEach(function (it, j) { it.addEventListener('click', function () { go(j, true); }); });
    go(0);
  });

  /* ------------------------------------------------------------------ 7. Logo shards, colour roles */
  var shards = $('#g-shards'), pinned = '';
  function showShard(s) { if (!shards) return; if (s) shards.setAttribute('data-on', s); else shards.removeAttribute('data-on'); }
  $$('.g-shardkeys [data-shard]').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = b.getAttribute('data-shard');
      pinned = pinned === s ? '' : s;
      $$('.g-shardkeys [data-shard]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-shard') === pinned)); });
      showShard(pinned);
    });
  });
  $$('[data-shard]').forEach(function (el) {
    el.addEventListener('mouseenter', function () { showShard(el.getAttribute('data-shard')); });
    el.addEventListener('mouseleave', function () { showShard(pinned); });
  });

  var ROLES = [
    ['Ground', '--bt-ground', 0], ['Panel', '--bt-panel', 0], ['Raised', '--bt-raised', 0], ['Code, table head', '--bt-head', 0],
    ['Inline code, icon hover', '--bt-fill', 0], ['Rules', '--bt-rule', 0], ['Headline ink', '--bt-ink', 1],
    ['Display on imagery', '--bt-ink-display', 0], ['Card titles', '--bt-ink-title', 1], ['Body copy', '--bt-ink-body', 1],
    ['Intros, meta', '--bt-ink-intro', 1], ['Card body', '--bt-ink-card', 1], ['Chips', '--bt-ink-chip', 1],
    ['Faint counters', '--bt-ink-faint', 1], ['Nav links at rest', '--bt-nav-rest', 1]
  ];
  function niceValue(v) {
    v = (v || '').trim();
    var m = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\/\s*([\d.]+)\s*\)$/i);
    if (m) {
      var hex = '#' + [m[1], m[2], m[3]].map(function (x) { return pad16(+x); }).join('');
      return hex.toUpperCase() + ' at ' + Math.round(parseFloat(m[4]) * 100) + '%';
    }
    return v.toUpperCase();
  }
  function pad16(x) { var h = x.toString(16); return h.length < 2 ? '0' + h : h; }
  $$('[data-g-roles]').forEach(function (box) {
    var cs = getComputedStyle(box);
    box.innerHTML = ROLES.map(function (r) {
      return '<div class="g-role"><span class="g-role__sw" style="background:var(' + r[1] + ')"></span>' +
        '<span class="g-role__name"' + (r[2] ? ' style="color:var(' + r[1] + ')"' : '') + '>' + r[0] + '<code>' + r[1] + '</code></span>' +
        '<span class="g-role__hex">' + niceValue(cs.getPropertyValue(r[1])) + '</span></div>';
    }).join('');
  });

  /* ------------------------------------------------------------------ 8. Checklist */
  var KEY = 'bt-guide-checklist';
  function loadChecks() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveChecks(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: ticks last this visit */ } }
  var checks = loadChecks();
  var boxes = $$('[data-g-check]');
  function groupOf(c) { return c.closest('[data-g-group]') || $('[data-g-group]', c.closest('.g-sec')); }
  function tally(group) {
    var bs = group ? $$('[data-g-check]', group) : [];
    return { n: bs.filter(function (b) { return b.checked; }).length, all: bs.length };
  }
  function paintChecks() {
    boxes.forEach(function (b) {
      b.checked = !!checks[b.getAttribute('data-g-check')];
      var item = b.closest('.g-check__item');
      if (item) item.classList.toggle('is-on', b.checked);
    });
    $$('[data-g-count]').forEach(function (c) { var t = tally(groupOf(c)); c.textContent = t.n + ' / ' + t.all; });
    /* The bar counts what you'd run today: every format + the format picked in the tabs. */
    var every = tally($('#checklist-every [data-g-group]'));
    var panel = $$('#ch-checklist [role="tabpanel"]').filter(function (x) { return !x.hidden; })[0];
    var fmt = tally(panel), tab = panel && doc.querySelector('[data-g-tab="' + panel.id + '"]');
    var done = every.n + fmt.n, all = every.all + fmt.all;
    var d = $('#g-check-done'), al = $('#g-check-all'), bar = $('#g-check-bar'), nm = $('#g-check-fmt');
    if (d) d.textContent = done;
    if (al) al.textContent = all;
    if (nm && tab) nm.textContent = tab.textContent;
    if (bar) bar.style.width = (all ? done / all * 100 : 0) + '%';
  }
  boxes.forEach(function (b) {
    b.addEventListener('change', function () {
      var k = b.getAttribute('data-g-check');
      if (b.checked) checks[k] = 1; else delete checks[k];
      saveChecks(checks); paintChecks();
    });
  });
  var reset = $('#g-check-reset');
  if (reset) reset.addEventListener('click', function () { checks = {}; saveChecks(checks); paintChecks(); });
  paintChecks();

  /* ------------------------------------------------------------------ 9. Search, tabs, prompts */
  var search = $('#g-search'), empty = $('#g-list-empty');
  if (search) {
    var items = $$('#g-list > li');
    var filter = function () {
      var q = search.value.trim().toLowerCase(), shown = 0, lastGroup = null, groupHas = false;
      items.forEach(function (li) {
        if (li === empty) return;
        if (li.classList.contains('g-list__group')) {
          if (lastGroup) lastGroup.hidden = !groupHas;
          lastGroup = li; groupHas = false; return;
        }
        var a = $('a', li), hay = (a.textContent + ' ' + (a.getAttribute('data-k') || '')).toLowerCase();
        var ok = !q || q.split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
        li.hidden = !ok;
        if (ok) { shown++; groupHas = true; }
      });
      if (lastGroup) lastGroup.hidden = !groupHas;
      if (empty) empty.hidden = shown > 0;
    };
    search.addEventListener('input', filter);
    search.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var first = $$('#g-list > li:not([hidden]) a.bt-docs__item')[0];
      if (first) { e.preventDefault(); location.hash = first.getAttribute('href'); }
    });
  }

  $$('[data-g-tab]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var set = tab.closest('[role="tablist"]');
      $$('[data-g-tab]', set).forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        var panel = doc.getElementById(t.getAttribute('data-g-tab'));
        if (panel) panel.hidden = !on;
      });
      paintChecks();
    });
  });

  $$('[data-g-prompts]').forEach(function (box) {
    $$('p', box).forEach(function (p) {
      var row = doc.createElement('div');
      row.className = 'g-prompt';
      p.parentNode.insertBefore(row, p);
      row.appendChild(p);
      row.insertAdjacentHTML('beforeend', '<button class="bt-code__copy g-copy" type="button" data-g-copy-prompt><svg class="bt-i" aria-hidden="true"><use href="#i-copy"/></svg><span data-g-label>Copy</span></button>');
    });
  });

  LG.addEventListener('change', function () { $$('.g-demo__stage[data-min]').forEach(fitStage); });
  window.addEventListener('hashchange', render);
  render();
})();

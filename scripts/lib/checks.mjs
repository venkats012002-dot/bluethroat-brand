// Checks run by export.mjs on a loaded page: font fallback, failed assets, overflow (frames, columns, boxes,
// horizontal scroll), console errors, and PDF / PNG facts. Each returns plain data; Report prints it.

import { pngSize } from './chrome.mjs';

const BRAND_FONT = /geist\s*mono|geistmono|instrument\s*serif|instrumentserif/i;
const isBrandFont = f => BRAND_FONT.test(f.familyName || '') || BRAND_FONT.test(f.postScriptName || '');
const DEVANAGARI = /[ऀ-ॿ꣠-ꣿ᳐-᳿]/;
const INVISIBLE = /[­͏᠎​-‏‪-‮⁠-⁤﻿]/;
const hex = ch => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');

// ------------------------------------------------------------------ report
export class Report {
  constructor(title) { this.title = title; this.items = []; this.notes = []; }
  add(level, check, msg, details = []) { this.items.push({ level, check, msg, details }); return this; }
  pass(c, m, d) { return this.add('PASS', c, m, d); }
  warn(c, m, d) { return this.add('WARN', c, m, d); }
  fail(c, m, d) { return this.add('FAIL', c, m, d); }
  info(c, m, d) { return this.add('INFO', c, m, d); }
  get failures() { return this.items.filter(i => i.level === 'FAIL').length; }
  get warnings() { return this.items.filter(i => i.level === 'WARN').length; }
  print(log = console.log, { maxDetails = 8 } = {}) {
    log(`\nCheck: ${this.title}`);
    const w = Math.max(8, ...this.items.map(i => i.check.length));
    for (const i of this.items) {
      log(`  ${i.level}  ${i.check.padEnd(w)}  ${i.msg}`);
      const d = i.details.slice(0, maxDetails);
      for (const line of d) log(`        ${' '.repeat(w)}  ${line}`);
      if (i.details.length > maxDetails) log(`        ${' '.repeat(w)}  … and ${i.details.length - maxDetails} more`);
    }
    const f = this.failures, wn = this.warnings;
    log(`  Result: ${f ? 'FAIL' : 'PASS'} (${f} failure${f === 1 ? '' : 's'}, ${wn} warning${wn === 1 ? '' : 's'})`);
  }
}

// ------------------------------------------------------------------ in-page helpers (installed as window.__bt)
function installHelpers() {
  const SKIP = '.bg, .ghost, [aria-hidden="true"], script, style, noscript, template, title, head, svg, .bt-sr';
  const alpha = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return c && c !== 'transparent' ? 1 : 0; const p = m[1].split(/[ ,\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const px = (cs, k) => parseFloat(cs[k]) || 0;
  function label(el) {
    const s = el.closest('.slide');
    if (s) return 'slide ' + String([...document.querySelectorAll('.slide')].indexOf(s) + 1).padStart(2, '0');
    const p = el.closest('.page');
    if (p) return 'page ' + String([...document.querySelectorAll('.page')].indexOf(p) + 1).padStart(2, '0');
    return '';
  }
  function short(el) {
    const parts = [];
    for (let e = el, k = 0; e && e.nodeType === 1 && e !== document.body && k < 3; e = e.parentElement, k++) {
      if (e.classList.contains('slide') || e.classList.contains('page')) break;
      const cls = [...e.classList].filter(c => !/^(js|dark|light)$/.test(c)).slice(0, 2);
      parts.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cls.length ? '.' + cls.join('.') : ''));
    }
    return parts.join(' > ') || el.tagName.toLowerCase();
  }
  const where = el => [label(el), short(el)].filter(Boolean).join(' ');
  const snippet = (el, n = 48) => { const t = (el.textContent || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  function textRect(node) {
    const r = document.createRange(); r.selectNodeContents(node);
    let u = null;
    for (const x of r.getClientRects()) {
      if (x.width < 0.5 || x.height < 0.5) continue;
      u = u ? { left: Math.min(u.left, x.left), top: Math.min(u.top, x.top), right: Math.max(u.right, x.right), bottom: Math.max(u.bottom, x.bottom) } : { left: x.left, top: x.top, right: x.right, bottom: x.bottom };
    }
    return u;
  }
  function contentBox(el) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return {
      left: r.left + px(cs, 'borderLeftWidth') + px(cs, 'paddingLeft'), right: r.right - px(cs, 'borderRightWidth') - px(cs, 'paddingRight'),
      top: r.top + px(cs, 'borderTopWidth') + px(cs, 'paddingTop'), bottom: r.bottom - px(cs, 'borderBottomWidth') - px(cs, 'paddingBottom'),
      outer: { left: r.left, right: r.right, top: r.top, bottom: r.bottom },
    };
  }
  function visualBox(cs) {
    const border = ['Top', 'Right', 'Bottom', 'Left'].some(s => px(cs, `border${s}Width`) > 0 && cs[`border${s}Style`] !== 'none' && alpha(cs[`border${s}Color`]) > 0);
    return border || alpha(cs.backgroundColor) > 0 || (cs.backgroundImage && cs.backgroundImage !== 'none');
  }
  const clips = cs => cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
  const hidden = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;   // display:none, closed <details>, content-visibility
    for (let e = el.parentElement, child = el; e; child = e, e = e.parentElement) if (e.tagName === 'DETAILS' && !e.open && child.tagName !== 'SUMMARY') return true;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility !== 'visible' || cs.opacity === '0' || (cs.clip && cs.clip !== 'auto') || (cs.clipPath && cs.clipPath !== 'none' && e.getBoundingClientRect().width <= 2)) return true; } return false; };
  function absBetween(el, root) { for (let e = el; e && e !== root; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'absolute' || p === 'fixed') return true; } return false; }

  /** Text that runs out of the innermost box (border / background / clip) around it. */
  function textOverflow(root, stops = []) {
    const out = [], seen = new Set(), stopSet = new Set(stops);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) {
      const t = tw.currentNode;
      if (!t.data.trim()) continue;
      const el = t.parentElement;
      if (!el || el.closest(SKIP) || hidden(el)) continue;
      const tr = textRect(t); if (!tr) continue;
      const fsz = parseFloat(getComputedStyle(el).fontSize) || 16;
      for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
        if (stopSet.has(a)) break;
        const cs = getComputedStyle(a);
        if (cs.display === 'inline' || cs.display === 'contents') continue;
        const box = visualBox(cs), clip = clips(cs);
        if (!box && !clip) continue;
        const cb = contentBox(a), ob = cb.outer;
        const tolY = Math.max(2, fsz * 0.3), tol = s => (s === 'top' || s === 'bottom' ? tolY : 1);
        const inner = { left: cb.left - tr.left, right: tr.right - cb.right, top: cb.top - tr.top, bottom: tr.bottom - cb.bottom };
        const outer = { left: ob.left - tr.left, right: tr.right - ob.right, top: ob.top - tr.top, bottom: tr.bottom - ob.bottom };
        const badIn = Object.entries(inner).filter(([k, v]) => v > tol(k));
        const badOut = Object.entries(outer).filter(([k, v]) => v > tol(k));
        if (badIn.length && !seen.has(a)) {   // a = the innermost box with a border, a background or a clip
          seen.add(a);
          const ellipsis = getComputedStyle(el).textOverflow === 'ellipsis' || cs.textOverflow === 'ellipsis';
          const level = badOut.length || ellipsis ? 'fail' : 'warn';
          const scrolls = /auto|scroll/.test(cs.overflowX + cs.overflowY);
          const how = ellipsis ? 'is cut off with … in' : badOut.length ? (scrolls ? 'needs a sideways scroll in' : clip ? 'is clipped by' : 'runs past the edge of') : 'runs into the padding of';
          out.push({ level, where: where(a), text: snippet(el), how, by: (badOut.length ? badOut : badIn).map(([k, v]) => `${Math.round(v)}px ${k}`).join(', ') });
        }
        break;
      }
    }
    return out;
  }

  /** Content of `c` measured against its content box: text, images, svg, and boxes that draw something. */
  function extent(c) {
    let bottom = -Infinity, right = -Infinity, worst = null;
    const consider = (r, el) => { if (r.bottom > bottom) { bottom = r.bottom; worst = el; } if (r.right > right) right = r.right; };
    for (const el of c.querySelectorAll('*')) {
      if (el.closest('.bg, .ghost, script, style, noscript, template, .bt-sr')) continue;
      if (el.parentElement && el.parentElement.closest('svg')) continue;      // parts of an icon: the <svg> box counts
      if (absBetween(el, c)) continue;                                         // placed on purpose (rasters, footers)
      const r = el.getBoundingClientRect();
      if (r.width < 0.5 || r.height < 0.5) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility !== 'visible') continue;
      if (/^(IMG|SVG|VIDEO|CANVAS|PICTURE)$/i.test(el.tagName) || visualBox(cs)) consider(r, el);
      for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) { const tr = textRect(n); if (tr) consider(tr, el); }
    }
    return { bottom, right, worst };
  }

  /** Decks and documents: each sheet's frame / column against its rules. */
  function sheets({ sheetSel, frameSel, colSel, failAt }) {
    const list = [...document.querySelectorAll(sheetSel)];
    return list.map((s, i) => {
      const out = { n: i + 1, boxes: [], text: [] };
      const frames = frameSel ? [...s.querySelectorAll(frameSel)].filter(f => f.closest(sheetSel) === s) : [s];
      const stops = [s];
      for (const f of frames) {
        stops.push(f);
        const cols = colSel ? [...f.querySelectorAll(colSel)] : [];
        for (const c of (cols.length ? cols : [f])) {
          stops.push(c);
          const cb = contentBox(c), e = extent(c);
          const limit = failAt === 'content' ? cb.bottom : cb.outer.bottom;
          const limitR = failAt === 'content' ? cb.right : cb.outer.right;
          out.boxes.push({
            box: short(c), used: e.bottom === -Infinity ? 0 : e.bottom - cb.top, avail: cb.bottom - cb.top,
            overBottom: e.bottom - limit, overRight: e.right - limitR,
            intoPadding: failAt === 'content' ? 0 : Math.max(e.bottom - cb.bottom, e.right - cb.right),
            worst: e.worst ? where(e.worst) + (snippet(e.worst) ? ` "${snippet(e.worst, 32)}"` : '') : '',
          });
        }
      }
      const headline = s.querySelector('.headline');
      if (headline) out.headline = headline.getBoundingClientRect().height;
      out.text = textOverflow(s, stops);
      return out;
    });
  }

  /** Fixed canvases: text outside the canvas, text across the rule frame, text out of its box. */
  function canvas({ w, h }) {
    const root = document.querySelector('[data-size]') || document.body;
    const outside = [], crossing = [];
    const rule = sel => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
    const t = rule('.bt-rule--top, .s-r--t, .rule.t'), b = rule('.bt-rule--bottom, .s-r--b, .rule.b');
    const l = rule('.bt-rule--left, .s-r--l, .rule.l'), r = rule('.bt-rule--right, .s-r--r, .rule.r');
    const frame = t && b && l && r ? { top: t.bottom, bottom: b.top, left: l.right, right: r.left } : null;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) {
      const n = tw.currentNode; if (!n.data.trim()) continue;
      const el = n.parentElement; if (!el || el.closest('script, style, title, [aria-hidden="true"], .bt-sr') || hidden(el)) continue;
      const tr = textRect(n); if (!tr) continue;
      if (tr.left < -0.5 || tr.top < -0.5 || tr.right > w + 0.5 || tr.bottom > h + 0.5) outside.push(`${where(el)} "${snippet(el, 32)}"`);
      else if (frame) {
        // Furniture in the margin strip (footer name, page number) is fine; text that straddles a rule is not.
        const across = (lo, hi, at) => lo < at - 0.5 && hi > at + 0.5;
        const inX = tr.right > frame.left && tr.left < frame.right, inY = tr.bottom > frame.top && tr.top < frame.bottom;
        if ((inX && (across(tr.top, tr.bottom, frame.top) || across(tr.top, tr.bottom, frame.bottom))) || (inY && (across(tr.left, tr.right, frame.left) || across(tr.left, tr.right, frame.right))))
          crossing.push(`${where(el)} "${snippet(el, 32)}"`);
      }
    }
    return { outside: [...new Set(outside)], crossing: [...new Set(crossing)], text: textOverflow(root, [root, document.body]) };
  }

  /** Web: does the page scroll sideways, and what sticks out? */
  function horizontal() {
    const d = document.documentElement, cw = d.clientWidth;
    const sw = Math.max(d.scrollWidth, document.body ? document.body.scrollWidth : 0);
    const out = { cw, sw, offenders: [] };
    if (sw <= cw + 1) return out;
    const clippedBy = el => { for (let e = el.parentElement; e && e !== document.body && e !== d; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflowX !== 'visible') return true; } return false; };
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right <= cw + 1 || r.width === 0 || clippedBy(el) || (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true }))) continue;
      const pr = el.parentElement.getBoundingClientRect();
      if (el.parentElement !== document.body && pr.right > cw + 1) continue;   // report the outermost only
      out.offenders.push(`${where(el)} reaches ${Math.round(r.right + scrollX)}px` + (snippet(el) ? ` "${snippet(el, 32)}"` : ''));
      if (out.offenders.length >= 6) break;
    }
    return out;
  }

  /** Info for a node that used a non-brand font: its text and font settings, for probing character by character. */
  function nodeInfo(el, pseudo) {
    const cs = getComputedStyle(el, pseudo || null);
    let text = '';
    if (pseudo) { const c = cs.content || ''; const m = /^"(.*)"$/.exec(c); text = m ? m[1] : ''; }
    else text = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('');
    const font = { fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, fontStretch: cs.fontStretch, fontSize: cs.fontSize,
      fontVariant: cs.fontVariant, fontFeatureSettings: cs.fontFeatureSettings, fontVariationSettings: cs.fontVariationSettings, textTransform: cs.textTransform };
    const lang = (el.closest('[lang]') || document.documentElement).getAttribute('lang') || '';
    return { where: where(el) + (pseudo || ''), text, font, lang, family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() };
  }
  function makeProbes(list) {
    let box = document.getElementById('__bt_probe');
    if (box) box.remove();
    box = document.createElement('div');
    box.id = '__bt_probe';
    box.setAttribute('style', 'position:absolute;left:-20000px;top:0;white-space:pre;visibility:visible;contain:layout');
    for (const p of list) {
      const s = document.createElement('span');
      Object.assign(s.style, p.font);
      if (p.lang) s.setAttribute('lang', p.lang);
      s.textContent = p.ch;
      box.appendChild(s);
    }
    document.body.appendChild(box);
    return list.length;
  }

  window.__bt = { textOverflow, sheets, canvas, horizontal, nodeInfo, makeProbes, where, snippet };
}

export async function installHelpers_(page) { await page.eval(installHelpers); }

// ------------------------------------------------------------------ font fallback (CSS.getPlatformFontsForNode)
const SKIP_NODES = new Set(['HEAD', 'SCRIPT', 'STYLE', 'TITLE', 'NOSCRIPT', 'TEMPLATE', 'META', 'LINK', '#comment']);

/** Every text-bearing node rendered in a font other than Geist Mono / Instrument Serif, and which characters did it. */
export async function fontFallback(page) {
  await page.send('DOM.enable');
  await page.send('CSS.enable');
  const { root } = await page.send('DOM.getDocument', { depth: -1, pierce: true });
  const cands = [];
  (function walk(n, parent) {
    if (SKIP_NODES.has(n.nodeName)) return;
    if (n.nodeType === 1 && (n.children || []).some(c => c.nodeType === 3 && c.nodeValue.trim())) cands.push({ nodeId: n.nodeId });
    for (const p of n.pseudoElements || []) cands.push({ nodeId: p.nodeId, pseudo: p.pseudoType, parentId: n.nodeId });
    for (const c of n.children || []) walk(c, n);
    if (n.contentDocument) walk(n.contentDocument, n);
    for (const s of n.shadowRoots || []) walk(s, n);
  })(root);

  const results = await Promise.all(cands.map(c => page.send('CSS.getPlatformFontsForNode', { nodeId: c.nodeId }).then(r => r.fonts).catch(() => null)));
  const flagged = [];
  cands.forEach((c, i) => {
    const fonts = results[i];
    if (!fonts || !fonts.length) return;
    const bad = fonts.filter(f => !isBrandFont(f));
    if (bad.length) flagged.push({ ...c, bad });
  });
  if (!flagged.length) return { checked: cands.length, issues: [] };

  // Resolve each flagged node to its text and font settings.
  const infos = [];
  for (const f of flagged.slice(0, 400)) {
    try {
      const target = f.pseudo ? f.parentId : f.nodeId;
      const { object } = await page.send('DOM.resolveNode', { nodeId: target });
      const r = await page.send('Runtime.callFunctionOn', {
        objectId: object.objectId, returnByValue: true,
        functionDeclaration: `function (pseudo) { return window.__bt.nodeInfo(this, pseudo); }`,
        arguments: [{ value: f.pseudo ? '::' + f.pseudo : null }],
      });
      await page.send('Runtime.releaseObject', { objectId: object.objectId }).catch(() => {});
      infos.push({ ...f, info: r.result.value });
    } catch { infos.push({ ...f, info: null }); }
  }

  // Probe each (font settings, character) once to see which characters fall back.
  const probes = [], probeKey = new Map();
  for (const it of infos) {
    if (!it.info) continue;
    for (const ch of new Set([...it.info.text].filter(c => c.trim()))) {
      const key = JSON.stringify([it.info.font, it.info.lang, ch]);
      if (!probeKey.has(key)) { probeKey.set(key, probes.length); probes.push({ font: it.info.font, lang: it.info.lang, ch }); }
    }
  }
  const probeFonts = [];
  if (probes.length) {
    await page.eval(list => window.__bt.makeProbes(list), probes.slice(0, 3000));
    const { root: r2 } = await page.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await page.send('DOM.querySelectorAll', { nodeId: r2.nodeId, selector: '#__bt_probe > span' });
    const got = await Promise.all(nodeIds.map(id => page.send('CSS.getPlatformFontsForNode', { nodeId: id }).then(r => r.fonts).catch(() => [])));
    got.forEach((f, i) => { probeFonts[i] = f.filter(x => !isBrandFont(x)).map(x => x.familyName || x.postScriptName); });
    await page.eval(() => { document.getElementById('__bt_probe')?.remove(); });
  }

  // Group: character + fallback font + requested family.
  const groups = new Map();
  const pseudoParents = new Set(infos.filter(i => i.pseudo).map(i => i.parentId));
  for (const it of infos) {
    const fam = it.info?.family || '?';
    const chars = it.info ? [...new Set([...it.info.text].filter(c => c.trim()))] : [];
    let attributed = false;
    for (const ch of chars) {
      const idx = probeKey.get(JSON.stringify([it.info.font, it.info.lang, ch]));
      const fb = idx !== undefined ? probeFonts[idx] : null;
      if (!fb || !fb.length) continue;
      attributed = true;
      const k = `${ch}|${fb.join('/')}|${fam}`;
      if (!groups.has(k)) groups.set(k, { ch, fallback: fb.join(', '), family: fam, places: [] });
      groups.get(k).places.push(it.info.where);
    }
    if (!attributed && !it.pseudo && pseudoParents.has(it.nodeId)) continue;   // the fallback is in its ::before / ::after, listed there
    if (!attributed) {
      const fb = it.bad.map(b => b.familyName || b.postScriptName).join(', ');
      const k = `?|${fb}|${fam}|${it.info?.where}`;
      if (!groups.has(k)) groups.set(k, { ch: null, fallback: fb, family: fam, places: [] });
      groups.get(k).places.push((it.info?.where || 'a node') + (it.info?.text ? ` "${it.info.text.trim().slice(0, 32)}"` : ''));
    }
  }
  const issues = [...groups.values()].map(g => ({
    ...g,
    level: g.ch && DEVANAGARI.test(g.ch) ? 'WARN' : g.ch && INVISIBLE.test(g.ch) ? 'WARN' : 'FAIL',
    label: g.ch ? `"${g.ch}" ${hex(g.ch)}` : 'some characters',
  }));
  return { checked: cands.length, issues };
}

/** Add font-fallback results to a report (merging results from several widths / themes). */
export function reportFallback(report, results) {
  const merged = new Map();
  for (const r of results) for (const i of r.issues) {
    const k = `${i.label}|${i.fallback}|${i.family}`;
    if (!merged.has(k)) merged.set(k, { ...i, places: new Set() });
    for (const p of i.places) merged.get(k).places.add(p);
  }
  const all = [...merged.values()];
  const fails = all.filter(i => i.level === 'FAIL'), warns = all.filter(i => i.level === 'WARN');
  const line = i => { const p = [...i.places]; return `${i.label} in ${i.family} falls back to ${i.fallback}: ${p.length} place${p.length === 1 ? '' : 's'}, e.g. ${p.slice(0, 2).join('; ')}`; };
  if (fails.length) report.fail('fallback', 'characters the brand fonts lack render in a system font (they print as Menlo etc. in a PDF)',
    [...fails.map(line), 'Fix: use a character the fonts have, draw it with CSS or an inline icon, or (arrows in Instrument Serif) set it in Geist Mono, which has them.']);
  if (warns.length) report.warn('fallback', 'Devanagari or invisible characters use a system font (fine for texture; check it is intended)', warns.map(line));
  if (!fails.length && !warns.length) report.pass('fallback', 'every character renders in Geist Mono or Instrument Serif');
}

// ------------------------------------------------------------------ assets and console
export function reportAssets(report, states, pages) {
  const cwd = process.cwd() + '/';
  const nice = u => { let p = u; try { p = decodeURIComponent(u.replace(/^file:\/\//, '')); } catch { /* keep */ } return p.startsWith(cwd) ? p.slice(cwd.length) : p; };
  const found = new Map();   // path → { kind, error }
  const add = (u, kind, error = '') => { const k = nice(u); const cur = found.get(k); if (!cur || (!cur.error && error)) found.set(k, { kind, error }); };
  for (const s of states) { s.brokenImages?.forEach(u => add(u, 'image')); s.failedFonts?.forEach(f => add(f, 'font')); }
  for (const p of pages) for (const f of p.failed) {
    const u = nice(f.url);
    const kind = /Font/i.test(f.type) || /\.(woff2?|ttf|otf)(\?|#|$)/i.test(u) ? 'font' : /Image/i.test(f.type) || /\.(png|jpe?g|gif|webp|avif|svg)(\?|#|$)/i.test(u) ? 'image' : (f.type || 'file').toLowerCase();
    add(f.url, kind, f.error);
  }
  const details = [...found].map(([p, v]) => `${v.kind}: ${p}${v.error ? ` (${v.error})` : ''}`);
  if (details.length) report.fail('assets', 'some files did not load', [...details, 'Fix: check the paths (new.mjs puts assets in ./assets/), or copy the missing file from the skill\'s assets/.']);
  else report.pass('assets', 'every image, font, stylesheet and script loaded');
}

export function reportConsole(report, pages, extra = []) {
  const errs = [...new Set([...pages.flatMap(p => p.consoleErrors.map(e => e.text + (e.url ? ` (${e.url.replace(/^file:\/\//, '').split('/').pop()})` : ''))), ...extra])];
  if (errs.length) report.fail('console', `${errs.length} error${errs.length === 1 ? '' : 's'} in the page`, errs);
  else report.pass('console', 'no errors');
}

// ------------------------------------------------------------------ PDF facts (parsed directly, no poppler needed)
export function pdfInfo(buf) {
  const s = buf.toString('latin1');
  const pages = (s.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
  const boxes = [...s.matchAll(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/g)]
    .map(m => ({ w: +(m[3] - m[1]).toFixed(2), h: +(m[4] - m[2]).toFixed(2) }));
  const fonts = new Set();
  for (const m of s.matchAll(/\/(?:BaseFont|FontName)\s*\/([^\s\/\[\]<>()]+)/g)) fonts.add(m[1].replace(/^[A-Z]{6}\+/, '').replace(/#20/g, ' '));
  return { pages, sizes: [...new Map(boxes.map(b => [`${b.w}x${b.h}`, b])).values()], fonts: [...fonts], bytes: buf.length };
}
const NAMED = [['A4', 595.28, 841.89], ['A3', 841.89, 1190.55], ['A5', 419.53, 595.28], ['Letter', 612, 792], ['Legal', 612, 1008], ['Tabloid', 792, 1224]];
export function pageName(w, h) {
  for (const [n, a, b] of NAMED) { if (Math.abs(w - a) < 1.5 && Math.abs(h - b) < 1.5) return n; if (Math.abs(w - b) < 1.5 && Math.abs(h - a) < 1.5) return n + ' landscape'; }
  return '';
}
export function reportPdf(report, info, { expectPages, expectSize, what = 'pages' } = {}) {
  const sz = info.sizes.map(b => `${b.w} × ${b.h} pt${pageName(b.w, b.h) ? ' (' + pageName(b.w, b.h) + ')' : ''}`).join(', ');
  const problems = [];
  if (expectPages && info.pages !== expectPages) problems.push(`the PDF has ${info.pages} page${info.pages === 1 ? '' : 's'}, expected ${expectPages} (one per ${what === 'pages' ? 'sheet' : what === '.page sections' ? '.page section' : what.replace(/s$/, '')}); something spills onto an extra page`);
  if (expectSize && info.sizes.some(b => Math.abs(b.w - expectSize.w) > 1 || Math.abs(b.h - expectSize.h) > 1)) problems.push(`page size ${sz}, expected ${expectSize.w.toFixed(2)} × ${expectSize.h.toFixed(2)} pt`);
  if (info.sizes.length > 1) problems.push(`mixed page sizes: ${sz}`);
  if (problems.length) report.fail('pdf', problems.join('; '));
  else report.pass('pdf', `${info.pages} page${info.pages === 1 ? '' : 's'}, ${sz}`);
  const foreign = info.fonts.filter(f => !BRAND_FONT.test(f));
  if (foreign.length) report.fail('pdf fonts', `embeds ${foreign.join(', ')} besides the brand fonts`, ['A system font in the PDF means a character fell back (see "fallback") or a font did not load.']);
  else if (info.fonts.length) report.pass('pdf fonts', info.fonts.join(', '));
}

export function reportPng(report, files, expect) {
  const wrong = [];
  for (const f of files) { const s = pngSize(f.buf); if (expect && (s.width !== expect.width || s.height !== expect.height)) wrong.push(`${f.name}: ${s.width}×${s.height}, expected ${expect.width}×${expect.height}`); }
  if (wrong.length) report.fail('png', 'wrong size', wrong);
  else if (files.length) { const s = pngSize(files[0].buf); report.pass('png', `${files.length} file${files.length === 1 ? '' : 's'}${expect ? `, ${s.width}×${s.height}` : ''}`); }
}

export { installHelpers };

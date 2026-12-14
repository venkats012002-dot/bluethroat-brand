#!/usr/bin/env node
// Make one self-contained HTML file for team reviews: CSS inlined (with @import resolved), fonts and images as
// data URIs, scripts inlined. Repeated images are stored once. Open it from anywhere: no other files needed.
//
//   node scripts/bundle.mjs deck.html                     → deck.single.html beside it
//   node scripts/bundle.mjs page.html --out review.html
//   node scripts/bundle.mjs page.html --jpeg 85           large grey PNGs without transparency → JPEG (smaller)
//
// How repeated images are stored once: the first <img> keeps the full data URI (so it shows even without
// JavaScript); later copies carry data-bt-ref and a tiny inline script copies the first one's src into them.
// Images used only from CSS share one custom property (--bt-img-N) instead. Fonts are inlined once per @font-face.
// Inlined scripts have "</script" and "<!--" escaped; deferred scripts move to the end of <body> to keep their order.
// --jpeg uses the browser's canvas encoder (no npm packages), so it needs Chrome like export.mjs does.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { scanHtml, attr, cssRefs, parseSrcset, resolveRef, isLocalUrl, mimeOf, isFont, isImage, inFontFace, applyEdits, exists, fmtBytes } from './lib/refs.mjs';

const die = (m, c = 1) => { console.error(m); process.exit(c); };
const argv = process.argv.slice(2);
let input = null, out = null, jpeg = null;
for (let i = 0; i < argv.length; i++) {
  let a = argv[i], v;
  if (a.startsWith('--') && a.includes('=')) [a, v] = [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)];
  const val = () => v ?? argv[++i];
  if (a === '-h' || a === '--help') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport ')[0].replace(/^#!.*\n/, '').replace(/^\/\/ ?/gm, '')); process.exit(0); }
  else if (a === '--out' || a === '-o') out = val();
  else if (a === '--jpeg') { jpeg = Number(val()); if (jpeg > 0 && jpeg <= 1) jpeg *= 100; if (!(jpeg >= 1 && jpeg <= 100)) die('--jpeg takes a quality from 1 to 100 (85 is a good review setting)'); }
  else if (a.startsWith('--')) die(`Unknown option ${a} (see --help)`);
  else if (!input) input = a;
  else die('Give one HTML file.');
}
if (!input) die('Usage: node scripts/bundle.mjs <in.html> [--out <file>] [--jpeg <quality>]');
const inFile = path.resolve(input);
if (!exists(inFile)) die(`Not found: ${input}`);
const outFile = path.resolve(out || inFile.replace(/\.html?$/i, '') + '.single.html');
if (outFile === inFile) die('--out must not overwrite the source file.');

// ------------------------------------------------------------------ bookkeeping
const files = new Map();        // abs → Buffer (every local file read)
const read = abs => { if (!files.has(abs)) files.set(abs, fs.readFileSync(abs)); return files.get(abs); };
const warnings = [];
const uses = [];                // image / font uses: { id, abs, hash, ctx }
const blobs = new Map();        // hash → { mime, abs, buf, b64? }
const tok = id => `\u0000BT${id}\u0000`;

function useAsset(abs, ctx) {
  const buf = read(abs);
  const hash = crypto.createHash('sha1').update(buf).digest('hex');
  if (!blobs.has(hash)) blobs.set(hash, { mime: mimeOf(abs), abs, buf });
  const id = uses.length;
  uses.push({ id, abs, hash, ctx });
  return tok(id);
}
const rel = abs => path.relative(path.dirname(inFile), abs) || abs;

// ------------------------------------------------------------------ CSS
const hoisted = [];             // remote @imports, moved to the top so they stay valid
function inlineCss(css, fromFile, stack = []) {
  const edits = [];
  for (const r of cssRefs(css)) {
    if (r.ctx === 'css-import') {
      const abs = resolveRef(r.url, fromFile);
      if (!abs) continue;
      if (!exists(abs)) { warnings.push(`missing stylesheet ${r.url} (in ${rel(fromFile)})`); continue; }
      if (stack.includes(abs)) { edits.push({ start: r.whole[0], end: r.whole[1], text: '' }); continue; }
      let body = inlineCss(read(abs).toString('utf8'), abs, [...stack, abs]);
      if (r.media) body = `@media ${r.media} {\n${body}\n}`;
      edits.push({ start: r.whole[0], end: r.whole[1], text: `/* ${path.basename(abs)} */\n${body}\n` });
    } else {
      const abs = resolveRef(r.url, fromFile);
      if (!abs) continue;
      if (!exists(abs)) { warnings.push(`missing file ${r.url} (in ${rel(fromFile)})`); continue; }
      const ctx = isFont(abs) || inFontFace(css, r.start) ? 'font' : 'css';
      edits.push({ start: r.whole[0], end: r.whole[1], text: useAsset(abs, ctx) });
    }
  }
  let outCss = applyEdits(css, edits);
  // Remote @imports can't be inlined; keep them, but at the top of the combined sheet where they stay valid.
  outCss = outCss.replace(/@import\s+(?:url\([^)]*\)|["'][^"']*["'])[^;]*;/gi, m => { hoisted.push(m); return ''; });
  return outCss;
}
const escStyle = css => css.replace(/<\/(style)/gi, '<\\/$1');
const escScript = js => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\x21--');

// ------------------------------------------------------------------ HTML
const html = read(inFile).toString('utf8');
const edits = [];
const deferred = [];
let bodyClose = -1;
{ const m = /<\/body\s*>/i.exec(html); bodyClose = m ? m.index : -1; }

scanHtml(html, {
  onTag: t => {
    const rel_ = (attr(t, 'rel')?.value || '').toLowerCase();
    if (t.tag === 'link') {
      const href = attr(t, 'href');
      if (!href || !isLocalUrl(href.value)) return;
      const abs = resolveRef(href.value, inFile);
      if (/stylesheet/.test(rel_)) {
        if (!exists(abs)) { warnings.push(`missing stylesheet ${href.value}`); return; }
        const media = attr(t, 'media')?.value;
        const css = inlineCss(read(abs).toString('utf8'), abs, [abs]);
        edits.push({ start: t.start, end: t.end, text: `<style${media ? ` media="${media}"` : ''}>/* ${href.value} */\n${escStyle(css)}</style>` });
      } else if (/preload|prefetch|modulepreload/.test(rel_)) {
        edits.push({ start: t.start, end: t.end, text: '' });
      } else if (exists(abs) && (isImage(abs) || /icon/.test(rel_))) {
        edits.push({ start: href.vStart, end: href.vEnd, text: useAsset(abs, 'once') });
      } else if (!exists(abs)) warnings.push(`missing file ${href.value} (link rel=${rel_})`);
      return;
    }
    for (const a of t.attrs) {
      if (a.value === null || a.vStart < 0) continue;
      if (a.name === 'style') {
        const css = inlineCss(a.value, inFile);
        if (css !== a.value) edits.push({ start: a.vStart, end: a.vEnd, text: css });
      } else if (a.name === 'srcset' || a.name === 'imagesrcset') {
        for (const s of parseSrcset(a.value, a.vStart)) {
          const abs = resolveRef(s.url, inFile);
          if (abs && exists(abs)) edits.push({ start: s.start, end: s.end, text: useAsset(abs, 'once') });
          else if (abs) warnings.push(`missing image ${s.url}`);
        }
      } else if ((a.name === 'src' && /^(img|input)$/.test(t.tag)) || (a.name === 'poster' && t.tag === 'video') || ((a.name === 'href' || a.name === 'xlink:href') && /^(image|feimage)$/.test(t.tag))) {
        const abs = resolveRef(a.value, inFile);
        if (!abs) continue;
        if (!exists(abs)) { warnings.push(`missing image ${a.value}`); continue; }
        const dedupable = t.tag === 'img' && a.name === 'src';
        // An <img src>: the token covers the whole attribute, so a data-bt-* attribute can join it.
        if (dedupable) edits.push({ start: a.start, end: a.end, text: useAsset(abs, 'img') });
        else edits.push({ start: a.vStart, end: a.vEnd, text: useAsset(abs, 'once') });
      } else if (a.name === 'href' && t.tag === 'use' && isLocalUrl(a.value)) {
        warnings.push(`<use href="${a.value}"> points into another file; copy that symbol into this page to make it self-contained`);
      } else if (a.name === 'src' && /^(video|audio|source|iframe|embed|track)$/.test(t.tag) && isLocalUrl(a.value)) {
        warnings.push(`<${t.tag} src="${a.value}"> is not inlined (media and frames stay external)`);
      }
    }
  },
  onRaw: r => {
    if (r.tag === 'style') {
      const css = html.slice(r.start, r.end);
      const next = inlineCss(css, inFile);
      if (next !== css) edits.push({ start: r.start, end: r.end, text: escStyle(next) });
      return;
    }
    const src = attr(r.open, 'src');
    if (!src || !isLocalUrl(src.value)) return;
    const abs = resolveRef(src.value, inFile);
    if (!exists(abs)) { warnings.push(`missing script ${src.value}`); return; }
    const type = attr(r.open, 'type')?.value;
    const isModule = type === 'module';
    const keep = r.open.attrs.filter(a => a.name === 'type' || a.name === 'id' || a.name.startsWith('data-'))
      .map(a => a.value === null ? ` ${a.name}` : ` ${a.name}="${a.value}"`).join('');
    const tag = `<script${keep}>/* ${src.value} */\n${escScript(read(abs).toString('utf8'))}\n</script>`;
    const lazy = !isModule && (attr(r.open, 'defer') || attr(r.open, 'async'));
    if (lazy && bodyClose >= 0) { deferred.push(tag); edits.push({ start: r.open.start, end: r.closeEnd, text: '' }); }
    else edits.push({ start: r.open.start, end: r.closeEnd, text: tag });
  },
});

let doc = applyEdits(html, edits);

// ------------------------------------------------------------------ optional JPEG pass (through the browser)
const jpegNotes = [];
if (jpeg) {
  const { launch } = await import('./lib/chrome.mjs');
  const cands = [...blobs.entries()].filter(([, b]) => b.mime === 'image/png' && b.buf.length >= 64 * 1024);
  if (cands.length) {
    let browser;
    try { browser = await launch(); } catch (e) { die(`--jpeg needs Chrome: ${e.message}`, 2); }
    try {
      const page = await browser.newPage({ width: 400, height: 300 });
      for (const [, b] of cands) {
        const r = await page.eval(async (url, q) => {
          const img = new Image(); img.src = url; await img.decode();
          const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
          const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] !== 255) return { skip: 'has transparency' };
            if (Math.abs(d[i] - d[i + 1]) > 3 || Math.abs(d[i + 1] - d[i + 2]) > 3) return { skip: 'has colour' };
          }
          return { url: c.toDataURL('image/jpeg', q / 100) };
        }, `data:image/png;base64,${b.buf.toString('base64')}`, jpeg);
        const name = path.relative(path.dirname(inFile), b.abs);
        if (r.skip) { jpegNotes.push(`${name}: kept PNG (${r.skip})`); continue; }
        const jb = Buffer.from(r.url.slice(r.url.indexOf(',') + 1), 'base64');
        if (jb.length < b.buf.length * 0.9) { jpegNotes.push(`${name}: ${fmtBytes(b.buf.length)} → ${fmtBytes(jb.length)} JPEG`); b.mime = 'image/jpeg'; b.jpegFrom = b.buf.length; b.buf = jb; }
        else jpegNotes.push(`${name}: kept PNG (JPEG not smaller)`);
      }
    } finally { await browser.close(); }
  }
}

// ------------------------------------------------------------------ resolve tokens: each image's data once
const dataUri = b => b.uri || (b.uri = `data:${b.mime};base64,${b.buf.toString('base64')}`);
const PLACEHOLDER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const order = [...doc.matchAll(/\u0000BT(\d+)\u0000/g)].map(m => uses[+m[1]]);
const shared = new Map();      // hash → { n, imgFirst: id|null, css: bool }
let n = 0;
for (const u of order) {
  if (u.ctx !== 'img' && u.ctx !== 'css') continue;
  const count = order.filter(x => x.hash === u.hash && (x.ctx === 'img' || x.ctx === 'css')).length;
  if (count < 2) continue;
  if (!shared.has(u.hash)) shared.set(u.hash, { n: ++n, imgFirst: null, css: false });
  const s = shared.get(u.hash);
  if (u.ctx === 'img' && s.imgFirst === null) s.imgFirst = u.id;
  if (u.ctx === 'css') s.css = true;
}
const rootVars = [], runtimeVars = [];
for (const [hash, s] of shared) {
  if (!s.css) continue;
  if (s.imgFirst === null) rootVars.push(`--bt-img-${s.n}:url(${dataUri(blobs.get(hash))})`);
  else runtimeVars.push(s.n);
}
let refCount = 0;
doc = doc.replace(/\u0000BT(\d+)\u0000/g, (_, id) => {
  const u = uses[+id], b = blobs.get(u.hash), s = shared.get(u.hash);
  // Data URIs are base64, with no quotes, spaces or parens, so url(data:…) needs no quotes (safe inside style="").
  if (u.ctx === 'font' || u.ctx === 'once') return u.ctx === 'font' ? `url(${dataUri(b)})` : dataUri(b);
  if (!s) return u.ctx === 'img' ? `src="${dataUri(b)}"` : `url(${dataUri(b)})`;
  if (u.ctx === 'css') return `var(--bt-img-${s.n})`;
  if (u.id === s.imgFirst) return `src="${dataUri(b)}" data-bt-img="${s.n}"`;
  refCount++;
  return `src="${PLACEHOLDER}" data-bt-ref="${s.n}"`;
});
let head = '';
if (hoisted.length) head += `<style>${[...new Set(hoisted)].join('\n')}</style>\n`;
if (rootVars.length) head += `<style>/* images used more than once, stored once */\n:root{${rootVars.join(';\n')}}</style>\n`;
let tail = '';
if (refCount || runtimeVars.length) {
  tail += `<script>/* bundle.mjs: repeated images share the first copy's data */(function(){var d=document,m={};`
    + `d.querySelectorAll('img[data-bt-img]').forEach(function(i){m[i.getAttribute('data-bt-img')]=i.getAttribute('src')});`
    + `d.querySelectorAll('img[data-bt-ref]').forEach(function(i){var s=m[i.getAttribute('data-bt-ref')];if(s)i.setAttribute('src',s)});`
    + (runtimeVars.length ? `[${runtimeVars.join(',')}].forEach(function(k){if(m[k])d.documentElement.style.setProperty('--bt-img-'+k,'url("'+m[k]+'")')});` : '')
    + `})();</script>\n`;
}
tail += deferred.join('\n') + (deferred.length ? '\n' : '');
if (head) {
  const hm = /<head[^>]*>/i.exec(doc);
  doc = hm ? doc.slice(0, hm.index + hm[0].length) + '\n' + head + doc.slice(hm.index + hm[0].length) : head + doc;
}
if (tail) {
  const bi = doc.search(/<\/body\s*>/i);
  doc = bi >= 0 ? doc.slice(0, bi) + tail + doc.slice(bi) : doc + tail;
}
const stamp = `<!-- One self-contained review copy of ${path.basename(inFile)}, made by scripts/bundle.mjs. Edit the source, not this file. -->\n`;
const dt = /^\s*<!doctype[^>]*>\s*/i.exec(doc);
doc = dt ? dt[0] + stamp + doc.slice(dt[0].length) : stamp + doc;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, doc);

// ------------------------------------------------------------------ report
const srcBytes = [...files.values()].reduce((a, b) => a + b.length, 0);
const b64 = len => Math.ceil(len / 3) * 4;
let naive = Buffer.byteLength(doc);
for (const [hash] of shared) naive += (order.filter(u => u.hash === hash && (u.ctx === 'img' || u.ctx === 'css')).length - 1) * b64(blobs.get(hash).buf.length);
const show = p => { const r = path.relative(process.cwd(), p); return r && !r.startsWith('..') ? r : p; };
console.log(`${show(outFile)}`);
console.log(`  before  ${fmtBytes(srcBytes)} in ${files.size} files (the page + what it loads)`);
console.log(`  after   ${fmtBytes(Buffer.byteLength(doc))} in 1 file`);
if (shared.size) console.log(`  de-dup  ${shared.size} image${shared.size === 1 ? '' : 's'} used more than once, stored once (${refCount} repeat${refCount === 1 ? '' : 's'}); inlining every copy would be ${fmtBytes(naive)}`);
for (const j of jpegNotes) console.log(`  jpeg    ${j}`);
for (const w of [...new Set(warnings)]) console.log(`  warning ${w}`);
if (hoisted.length) console.log(`  warning remote @import kept (needs a network connection): ${[...new Set(hoisted)].join(' ')}`);
process.exit(warnings.some(w => w.startsWith('missing')) ? 1 : 0);

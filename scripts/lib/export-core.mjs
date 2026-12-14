// What export.mjs, export-deck.mjs and export-png.mjs share: detect the kind of page, render it, check it.
//
//   deck      .slide elements               → one PDF of all slides + one PNG per slide
//   document  .page elements, or an @page   → one PDF + one PNG per page (reports, advisories, the poster)
//             in in / mm / pt / A4 / letter
//   fixed     data-size="WxH", an @page in  → one PNG at the exact size (or 2× with scale 2); PDF on request
//             px, or a body with fixed size     (social graphics, flowcharts)
//   web       anything else                 → full-page PNGs at each width, in each theme

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { sleep, pngSize } from './chrome.mjs';
import * as C from './checks.mjs';

export const KIND_ALIASES = { deck: 'deck', slides: 'deck', doc: 'document', document: 'document', report: 'document', advisory: 'document', poster: 'document', 'one-pager': 'document',
  fixed: 'fixed', social: 'fixed', flowchart: 'fixed', web: 'web', page: 'web' };
const KIND_LABEL = { deck: 'deck', document: 'document (report / poster)', fixed: 'fixed-size canvas (social / flowchart)', web: 'web page' };

const toUrl = f => /^(https?|file):/i.test(f) ? f : pathToFileURL(path.resolve(f)).href;
const baseOf = f => (/^(https?|file):/i.test(f) ? path.basename(new URL(f).pathname) : path.basename(f)).replace(/\.html?$/i, '') || 'page';
const show = p => { const r = path.relative(process.cwd(), p); return r && !r.startsWith('..') ? r : p; };
const pt = px => px * 0.75;
const fmt = (n, d = 1) => Number(n.toFixed(d)).toString();

// ------------------------------------------------------------------ detection
function detectInPage() {
  const U = { px: 1, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, pt: 96 / 72, pc: 16, q: 96 / 101.6 };
  const NAMED = { a3: [297, 420, 'mm'], a4: [210, 297, 'mm'], a5: [148, 210, 'mm'], b4: [250, 353, 'mm'], b5: [176, 250, 'mm'], letter: [8.5, 11, 'in'], legal: [8.5, 14, 'in'], ledger: [11, 17, 'in'] };
  let raw = null; const bodyStyles = []; let blocked = 0;
  const walk = rules => {
    for (const r of rules) {
      if (r instanceof CSSPageRule) { const v = r.style.getPropertyValue('size'); if (v && !r.selectorText) raw = v.trim(); }
      else if (r instanceof CSSImportRule) { try { if (r.styleSheet) walk(r.styleSheet.cssRules); } catch { blocked++; } }
      else if (r instanceof CSSMediaRule) { walk(r.cssRules); }
      else if (r instanceof CSSStyleRule) { try { if (document.body && document.body.matches(r.selectorText)) bodyStyles.push(r.style); } catch { /* bad selector */ } }
    }
  };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  let pageSize = null;
  if (raw && raw !== 'auto') {
    const toks = raw.toLowerCase().split(/\s+/);
    const named = toks.find(t => NAMED[t]);
    if (named) {
      const [a, b, u] = NAMED[named]; let w = a * U[u], h = b * U[u];
      if (toks.includes('landscape')) [w, h] = [h, w];
      pageSize = { w, h, raw, physical: true };
    } else {
      const lens = toks.map(t => /^([\d.]+)(px|in|cm|mm|pt|pc|q)$/.exec(t)).filter(Boolean);
      if (lens.length) {
        const w = lens[0][1] * U[lens[0][2]], h = (lens[1] || lens[0])[1] * U[(lens[1] || lens[0])[2]];
        pageSize = { w, h, raw, physical: lens.some(m => m[2] !== 'px') };
        if (toks.includes('landscape') && h > w) pageSize = { ...pageSize, w: h, h: w };
      }
    }
  }
  let bodyFixed = null;
  for (const s of bodyStyles) {
    const w = /^([\d.]+)px$/.exec(s.getPropertyValue('width')), h = /^([\d.]+)px$/.exec(s.getPropertyValue('height'));
    if (w && h) bodyFixed = { w: +w[1], h: +h[1] };
  }
  const ds = document.querySelector('[data-size]')?.getAttribute('data-size');
  const dm = /^(\d+)x(\d+)$/.exec(ds || '');
  return {
    slides: document.querySelectorAll('.slide').length,
    pages: document.querySelectorAll('.page').length,
    posters: document.querySelectorAll('.poster').length,
    pageSize, bodyFixed, dataSize: dm ? { w: +dm[1], h: +dm[2] } : null, blocked,
    themeJs: !!window.BtTheme, title: document.title,
  };
}

export async function detect(page) {
  const d = await page.eval(detectInPage);
  let kind = 'web';
  if (d.slides) kind = 'deck';
  else if (d.pages || (d.pageSize && d.pageSize.physical)) kind = 'document';
  else if (d.dataSize || d.pageSize || d.bodyFixed) kind = 'fixed';
  return { ...d, kind };
}

// ------------------------------------------------------------------ main entry
/**
 * Export one file. o: { outDir, outFile, pdf, png, scale, theme ('dark'|'light'|'both'|null), widths, check, kind, size: 'WxH', wait, log }
 * pdf / png: true / false, or undefined for the kind's default. Returns { report, outputs, kind }.
 */
export async function exportFile(browser, file, o = {}) {
  const log = o.log || console.log;
  const url = toUrl(file);
  if (url.startsWith('file:') && !fs.existsSync(fileURLToPath(url))) throw new Error(`not found: ${file}`);
  const base = o.baseName || baseOf(file);
  const page = await browser.newPage({ width: 1280, height: 800 });
  try {
    await page.goto(url);
    await page.waitForAssets({ timeout: 8000 });
    const d = await detect(page);
    const kind = o.kind ? KIND_ALIASES[o.kind] : d.kind;
    if (!kind) throw new Error(`unknown kind "${o.kind}" (deck, document, fixed, web)`);
    const outDir = path.resolve(o.outDir || defaultOutDir(file));
    const ctx = { page, url, base, outDir, o, d, log, outputs: [] };
    const report = new C.Report(`${base} (${KIND_LABEL[kind]})`);
    ctx.report = report;
    log(`${show(typeof file === 'string' && !/^(https?|file):/.test(file) ? path.resolve(file) : file)} → ${KIND_LABEL[kind]}`);
    if (kind === 'deck') await doDeck(ctx);
    else if (kind === 'document') await doDocument(ctx);
    else if (kind === 'fixed') await doFixed(ctx);
    else await doWeb(ctx);
    return { report, outputs: ctx.outputs, kind };
  } finally {
    await page.close();
  }
}

export function defaultOutDir(file) {
  if (/^(https?):/i.test(file)) return path.resolve('export');
  const abs = /^file:/i.test(file) ? fileURLToPath(file) : path.resolve(file);
  const skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  if (abs.startsWith(skill + path.sep)) return path.resolve('export');     // never write into the skill
  return path.join(path.dirname(abs), 'export');
}

function write(ctx, name, buf, note = '') {
  fs.mkdirSync(path.dirname(name), { recursive: true });
  fs.writeFileSync(name, buf);
  ctx.outputs.push(name);
  ctx.log(`  ${show(name)}${note ? '  ' + note : ''}`);
}
const want = (o, which, def) => (o.pdf === undefined && o.png === undefined) ? def : !!o[which];
const themesFor = (o, web) => o.theme === 'both' ? ['dark', 'light'] : o.theme ? [o.theme] : web ? ['dark', 'light'] : [null];
const sfx = (theme, explicit) => theme && explicit ? `-${theme}` : '';

// ------------------------------------------------------------------ deck
async function doDeck(ctx) {
  const { page, o, report } = ctx;
  const scale = o.scale || 1;
  const pdfs = [], states = [], pages = [], fallbacks = [];
  for (const theme of themesFor(o, false)) {
    await page.setTheme(theme, { reload: false });
    await page.media('print');
    await page.viewport({ width: 1600, height: 900, scale });
    await page.goto(ctx.url);
    let geo = await slideRects(page);
    if (!geo.length) throw new Error('no .slide elements found');
    if (Math.round(geo[0].w) !== 1600 || Math.round(geo[0].h) !== 900) {             // a deck at another size
      await page.viewport({ width: geo[0].w, height: geo[0].h, scale });
      await page.goto(ctx.url);
      geo = await slideRects(page);
    }
    states.push(await page.waitForAssets());
    const tag = sfx(theme, !!o.theme);
    if (want(o, 'png', true)) {
      for (let i = 0; i < geo.length; i++) {
        const g = geo[i];
        const buf = await page.screenshot({ clip: { x: g.x, y: g.y, width: g.w, height: g.h } });
        write(ctx, path.join(ctx.outDir, `${ctx.base}${tag}-${String(i + 1).padStart(2, '0')}.png`), buf, i === 0 ? `${pngSize(buf).width}×${pngSize(buf).height}, ${geo.length} slides` : '');
      }
    }
    if (want(o, 'pdf', true)) {
      const buf = await page.pdf();
      write(ctx, path.join(ctx.outDir, `${ctx.base}${tag}.pdf`), buf, `${C.pdfInfo(buf).pages} pages`);
      pdfs.push({ buf, slides: geo.length, w: geo[0].w, h: geo[0].h });
    }
    if (o.check !== false) {
      await C.installHelpers_(page);
      const sheets = await page.eval(a => window.__bt.sheets(a), { sheetSel: '.slide', frameSel: '.frame', colSel: null, failAt: 'rule' });
      reportSheets(report, sheets, { unit: 'px', label: 'slide', failAt: 'rule' });
      fallbacks.push(await C.fontFallback(page));
      pages.push({ consoleErrors: [...page.consoleErrors], failed: [...page.failed] });
    }
  }
  if (o.check === false) return;
  C.reportFallback(report, fallbacks);
  C.reportAssets(report, states, pages);
  C.reportConsole(report, pages);
  for (const p of pdfs) C.reportPdf(report, C.pdfInfo(p.buf), { expectPages: p.slides, expectSize: { w: pt(p.w), h: pt(p.h) }, what: 'slides' });
}
const slideRects = page => page.eval(() => [...document.querySelectorAll('.slide')].map(s => { const r = s.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }));

// ------------------------------------------------------------------ document (report, advisory, poster)
async function doDocument(ctx) {
  const { page, o, report, d } = ctx;
  const scale = o.scale || 2;
  const pdfs = [], states = [], pages = [], fallbacks = [];
  for (const theme of themesFor(o, false)) {
    await page.setTheme(theme, { reload: false });
    await page.media('print');
    const size = d.pageSize;                     // @page size in px (A4 = 793.7 × 1122.5)
    const w0 = size ? size.w : 794, h0 = size ? size.h : 1123;
    await page.viewport({ width: Math.ceil(w0), height: Math.ceil(h0), scale });
    await page.goto(ctx.url);
    states.push(await page.waitForAssets());
    const sheetSel = d.pages ? '.page' : d.posters ? '.poster' : null;
    let geo = sheetSel ? await page.eval(sel => [...document.querySelectorAll(sel)].map(s => { const r = s.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }), sheetSel) : [];
    const pw = size ? size.w : geo[0]?.w, ph = size ? size.h : geo[0]?.h;
    if (!geo.length) {
      geo = [{ x: 0, y: 0, w: pw, h: ph }];
      const full = await page.contentSize();
      if (full.height > ph * 1.01) report.info('pages', `no .page elements; the content is ${Math.ceil(full.height / ph)} sheets long, the PNG shows the first (see the PDF)`);
    }
    const tag = sfx(theme, !!o.theme);
    if (want(o, 'png', true)) {
      for (let i = 0; i < geo.length; i++) {
        const g = geo[i];
        const buf = await page.screenshot({ clip: { x: g.x, y: g.y, width: g.w, height: g.h } });
        const name = geo.length === 1 && !d.pages ? `${ctx.base}${tag}.png` : `${ctx.base}${tag}-${String(i + 1).padStart(2, '0')}.png`;
        write(ctx, path.join(ctx.outDir, name), buf, i === 0 ? `${pngSize(buf).width}×${pngSize(buf).height} (${scale}×), ${geo.length} page${geo.length === 1 ? '' : 's'}` : '');
      }
    }
    if (want(o, 'pdf', true)) {
      const buf = await page.pdf();
      write(ctx, path.join(ctx.outDir, `${ctx.base}${tag}.pdf`), buf, `${C.pdfInfo(buf).pages} page${C.pdfInfo(buf).pages === 1 ? '' : 's'}`);
      pdfs.push({ buf, sheets: geo.length, w: pw, h: ph });
    }
    if (o.check !== false) {
      await C.installHelpers_(page);
      if (sheetSel) {
        const sheets = await page.eval(a => window.__bt.sheets(a), { sheetSel, frameSel: d.pages ? '.frame' : '.stack, .frame', colSel: d.pages ? '.col' : null, failAt: 'content' });
        reportSheets(report, sheets, { unit: 'pt', label: d.pages ? 'page' : 'sheet', failAt: 'content', poster: !d.pages });
      }
      fallbacks.push(await C.fontFallback(page));
      pages.push({ consoleErrors: [...page.consoleErrors], failed: [...page.failed] });
    }
  }
  if (o.check === false) return;
  C.reportFallback(report, fallbacks);
  C.reportAssets(report, states, pages);
  C.reportConsole(report, pages);
  for (const p of pdfs) C.reportPdf(report, C.pdfInfo(p.buf), { expectPages: d.pages || (d.posters ? d.posters : undefined), expectSize: { w: pt(p.w), h: pt(p.h) }, what: d.pages ? '.page sections' : 'sheets' });
}

/** Overflow + fill for decks and documents. */
function reportSheets(report, sheets, { unit, label, failAt, poster = false }) {
  const conv = v => unit === 'pt' ? pt(v) : v;
  const fails = [], warns = [], fill = [], text = [], textWarn = [];
  for (const s of sheets) {
    const id = `${label} ${String(s.n).padStart(2, '0')}`;
    for (const b of s.boxes) {
      const over = Math.max(b.overBottom, b.overRight);
      const where = b.overBottom >= b.overRight ? 'bottom' : 'right';
      const edge = failAt === 'rule' || poster ? `the ${where} rule` : `the ${where} of the ${b.box.split(' > ').pop()} (the page budget)`;
      if (over > 0.5) fails.push(`${id}: content runs ${fmt(conv(over))}${unit} past ${edge}${b.worst ? ' — ' + b.worst : ''}`);
      else if (b.intoPadding > 0.5) warns.push(`${id}: content runs ${fmt(conv(b.intoPadding))}${unit} into the frame margin (inside the rule)${b.worst ? ' — ' + b.worst : ''}`);
      if (b.avail > 0) fill.push(`${String(s.n).padStart(2, '0')} ${fmt(conv(b.used), 0)}/${fmt(conv(b.avail), 0)}`);
    }
    if (s.headline !== undefined) fill.push(`${String(s.n).padStart(2, '0')} headline zone ${fmt(conv(s.headline), 0)}${unit} (keep it ≥ 56pt)`);
    if (s.headline !== undefined && conv(s.headline) < 56) warns.push(`${id}: headline zone is ${fmt(conv(s.headline), 0)}pt, under 56pt: cut copy in the bands`);
    for (const t of s.text) (t.level === 'fail' ? text : textWarn).push(`${id}: "${t.text}" ${t.how} ${t.where.replace(/^(slide|page) \d+ ?/, '')} (${t.by})`);
  }
  const budget = failAt === 'rule' || poster ? 'rules' : 'page budget';
  const fixFrame = failAt === 'rule' ? 'Fix: cut copy or split the slide; don\'t shrink type.'
    : poster ? 'Fix: cut copy (card bodies under about 120 characters, references/posters.md §3), or fix the band heights; don\'t shrink type.'
    : 'Fix: move the last block to the next page (references/reports.md §9); don\'t shrink type.';
  if (fails.length) report.fail('frame', poster ? 'content runs past the rules' : `content past the ${budget} is clipped`, [...fails, fixFrame]);
  else report.pass('frame', `nothing runs past the ${budget} on ${sheets.length} ${label}${sheets.length === 1 ? '' : 's'}`);
  if (warns.length) report.warn('margin', 'close to the rules', warns);
  const fix = 'Fix: shorten the line, let it wrap (no &nbsp; / nowrap), or move to a wider layout.';
  if (text.length) report.fail('boxes', 'text runs past the edge of its card, cell or box (or is cut off)', [...text, fix]);
  if (textWarn.length) report.warn('padding', 'text runs into the padding of its card or cell (closer to the rule than the layout allows)', [...textWarn, fix]);
  if (!text.length && !textWarn.length) report.pass('boxes', 'all text stays inside its card or cell');
  if (fill.length) report.info('fill', `used / available ${unit} per ${label}${unit === 'pt' ? ' (text column)' : ' (inside the frame)'}`, chunk(fill, label === 'slide' ? 6 : 4));
}
const chunk = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n).join(' · ')); return out; };

// ------------------------------------------------------------------ fixed size (social, flowchart)
export function fixedSize(d, override) {
  if (override) { const m = /^(\d+)x(\d+)$/.exec(override); if (!m) throw new Error('--size must look like 1200x630'); return { w: +m[1], h: +m[2] }; }
  if (d.dataSize) return d.dataSize;
  if (d.pageSize && !d.pageSize.physical) return { w: Math.round(d.pageSize.w), h: Math.round(d.pageSize.h) };
  if (d.bodyFixed) return d.bodyFixed;
  return null;
}

async function doFixed(ctx) {
  const { page, o, report, d } = ctx;
  const size = fixedSize(d, o.size);
  if (!size) throw new Error('no fixed size found (data-size="WxH", @page size in px, or a body width/height); pass --size WxH');
  const scale = o.scale || 1;
  const states = [], pages = [], fallbacks = [], pngs = [];
  for (const theme of themesFor(o, false)) {
    await page.setTheme(theme, { reload: false });
    await page.media('');
    await page.viewport({ width: size.w, height: size.h, scale });
    await page.goto(ctx.url);
    states.push(await page.waitForAssets({ settle: o.wait ?? 150 }));
    const tag = sfx(theme, !!o.theme);
    const name = o.outFile && !/\.pdf$/i.test(o.outFile) ? path.resolve(o.outFile)
      : path.join(ctx.outDir, `${ctx.base}${tag}${scale !== 1 ? `@${scale}x` : ''}.png`);
    if (want(o, 'png', true)) {
      const buf = await page.screenshot({ clip: { x: 0, y: 0, width: size.w, height: size.h } });
      write(ctx, name, buf, `${pngSize(buf).width}×${pngSize(buf).height}`);
      pngs.push({ name: path.basename(name), buf });
    }
    if (want(o, 'pdf', false)) {
      const pdfName = o.outFile && /\.pdf$/i.test(o.outFile) ? path.resolve(o.outFile) : path.join(ctx.outDir, `${ctx.base}${tag}.pdf`);
      const buf = await page.pdf();
      write(ctx, pdfName, buf, `page ${size.w}×${size.h}px`);
      if (o.check !== false) C.reportPdf(report, C.pdfInfo(buf), { expectPages: 1, expectSize: { w: pt(size.w), h: pt(size.h) } });
    }
    if (o.check !== false) {
      await C.installHelpers_(page);
      const c = await page.eval(a => window.__bt.canvas(a), size);
      if (c.outside.length) report.fail('canvas', `text outside the ${size.w}×${size.h} canvas`, c.outside);
      else report.pass('canvas', `all text inside the ${size.w}×${size.h} canvas`);
      if (c.crossing.length) report.warn('frame', 'text crosses the rule frame', c.crossing);
      const line = t => `"${t.text}" ${t.how} ${t.where} (${t.by})`;
      const tf = c.text.filter(t => t.level === 'fail'), tw = c.text.filter(t => t.level !== 'fail');
      if (tf.length) report.fail('boxes', 'text runs past the edge of its box (or is cut off)', tf.map(line));
      if (tw.length) report.warn('padding', 'text runs into the padding of its box', tw.map(line));
      if (!c.text.length) report.pass('boxes', 'all text stays inside its box');
      fallbacks.push(await C.fontFallback(page));
      pages.push({ consoleErrors: [...page.consoleErrors], failed: [...page.failed] });
    }
  }
  if (o.check === false) return;
  C.reportFallback(report, fallbacks);
  C.reportAssets(report, states, pages);
  C.reportConsole(report, pages);
  C.reportPng(report, pngs, { width: Math.round(size.w * scale), height: Math.round(size.h * scale) });
}

// ------------------------------------------------------------------ web page
async function doWeb(ctx) {
  const { page, o, report } = ctx;
  const scale = o.scale || 1;
  const widths = o.widths?.length ? o.widths : [1440, 1024, 768, 390];
  const themes = themesFor(o, true);
  const states = [], pages = [], fallbacks = [], hscroll = [], text = new Map();
  if (want(o, 'png', true) || o.check !== false) {
    for (const theme of themes) {
      await page.setTheme(theme, { reload: false });
      await page.media('');
      for (const w of widths) {
        await page.viewport({ width: w, height: w <= 480 ? 844 : 900, scale });
        await page.goto(ctx.url);
        await page.waitForAssets();
        await page.eval(async () => {                       // wake lazy images and scroll-triggered reveals
          const H = document.documentElement.scrollHeight;
          for (let y = 0; y < H; y += innerHeight * 0.8) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 25)); }
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        states.push(await page.waitForAssets({ settle: o.wait ?? 100 }));
        const label = `${w}${theme ? ' ' + theme : ''}`;
        if (want(o, 'png', true)) {
          const buf = await page.screenshot({ fullPage: true });
          write(ctx, path.join(ctx.outDir, `${ctx.base}-${w}${theme ? '-' + theme : ''}${scale !== 1 ? `@${scale}x` : ''}.png`), buf, `${pngSize(buf).width}×${pngSize(buf).height}`);
        }
        if (o.check !== false) {
          await C.installHelpers_(page);
          const h = await page.eval(() => window.__bt.horizontal());
          if (h.sw > h.cw + 1) hscroll.push(`${label}: page is ${h.sw}px wide in a ${h.cw}px window`, ...h.offenders.map(x => '  ' + x));
          for (const t of await page.eval(() => window.__bt.textOverflow(document.body, [document.body]))) {
            const k = `${t.where}|${t.how}`;
            if (!text.has(k)) text.set(k, { ...t, at: [] });
            text.get(k).at.push(label);
          }
          fallbacks.push(await C.fontFallback(page));
          pages.push({ consoleErrors: page.consoleErrors.map(e => ({ ...e, text: `${label}: ${e.text}` })), failed: [...page.failed] });
        }
      }
    }
  }
  if (want(o, 'pdf', false)) {
    await page.setTheme(themes[0], { reload: false });
    await page.viewport({ width: 1440, height: 900, scale: 1 });
    await page.goto(ctx.url);
    await page.waitForAssets();
    write(ctx, path.join(ctx.outDir, `${ctx.base}.pdf`), await page.pdf());
  }
  if (o.check === false) return;
  if (hscroll.length) report.fail('h-scroll', 'the page scrolls sideways', [...hscroll, 'Fix: find the element above and let it wrap or shrink at that width.']);
  else report.pass('h-scroll', `no sideways scroll at ${widths.join(', ')}`);
  const tl = [...text.values()];
  if (tl.length) report.warn('boxes', 'text runs out of its box or into its padding (check these by eye)', tl.map(t => `"${t.text}" ${t.how} ${t.where} (${t.by}) at ${compactWidths(t.at)}`));
  else report.pass('boxes', 'all text stays inside its box');
  C.reportFallback(report, fallbacks);
  C.reportAssets(report, states, pages);
  C.reportConsole(report, pages);
}
function compactWidths(list) {
  const u = [...new Set(list)];
  return u.length > 3 ? `${u.length} width/theme combinations` : u.join(', ');
}

#!/usr/bin/env node
// Scaffold a ready-to-edit Bluethroat project from a template: the template HTML, its own CSS / JS, and only the
// assets it uses (followed through CSS @import and url(), HTML src / href and JS), mirrored under <dest>/assets/
// with every path rewritten, so <dest>/<name>.html opens and renders straight from disk.
//
//   node scripts/new.mjs deck ~/work/acme-briefing
//   node scripts/new.mjs page ~/work/bluemask --name index
//   node scripts/new.mjs og-title ~/work/social --name reveries-42-og
//   node scripts/new.mjs --list
//
// Options: --name <file>  the HTML file name (default: the template's own name)
//          --force        overwrite files that already exist in <dest>
// Plain Node 20+, no npm packages.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { htmlRefs, cssRefs, jsRefs, resolveRef, relUrl, splitUrl, applyEdits, exists, fmtBytes } from './lib/refs.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = p => path.join(SKILL, 'templates', p);

const KINDS = {
  page:        { file: T('web/page.html'),        guide: 'references/web.md',        what: 'landing page' },
  product:     { file: T('web/product.html'),     guide: 'references/web.md',        what: 'single-tool product page' },
  article:     { file: T('web/article.html'),     guide: 'references/web.md',        what: 'Reveries article / docs page' },
  deck:        { file: T('deck/deck.html'),       guide: 'references/decks.md',      what: 'slide deck, 1600×900' },
  report:      { file: T('report/report.html'),   guide: 'references/reports.md',    what: 'multi-finding A4 report' },
  advisory:    { file: T('report/advisory.html'), guide: 'references/reports.md',    what: 'single-finding A4 advisory' },
  'one-pager': { file: T('poster/one-pager.html'), guide: 'references/posters.md', what: '11×14in poster' },
  flowchart:   { file: T('flowchart/flowchart.html'), guide: 'references/flowcharts.md', what: 'flowchart, 1920×1080' },
};
for (const s of ['og-default', 'og-title', 'x-header', 'linkedin-banner', 'post-square', 'post-portrait', 'gform-header', 'reveries-cover'])
  KINDS[s] = { file: T(`social/${s}.html`), guide: 'references/social.md', what: 'social graphic' };

const die = (msg, code = 1) => { console.error(msg); process.exit(code); };
const show = p => p.startsWith(process.cwd() + path.sep) ? path.relative(process.cwd(), p) : p.replace(process.env.HOME || '\0', '~');

function usage() {
  const rows = Object.entries(KINDS).map(([k, v]) => `  ${k.padEnd(16)}${v.what}${exists(v.file) ? '' : '  (template not in this copy yet)'}`);
  return `Usage: node scripts/new.mjs <kind> <dest-dir> [--name <file>] [--force]\n\nKinds:\n${rows.join('\n')}`;
}

// ------------------------------------------------------------------ arguments
const argv = process.argv.slice(2);
const opts = { name: null, force: false };
const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-h' || a === '--help' || a === '--list') { console.log(usage()); process.exit(0); }
  else if (a === '--name') opts.name = argv[++i];
  else if (a.startsWith('--name=')) opts.name = a.slice(7);
  else if (a === '--force') opts.force = true;
  else if (a.startsWith('--')) die(`Unknown option ${a}\n\n${usage()}`);
  else pos.push(a);
}
const [kind, destArg] = pos;
if (!kind || !destArg) die(usage());
const spec = KINDS[kind];
if (!spec) die(`Unknown kind "${kind}".\n\n${usage()}`);
if (!exists(spec.file)) {
  die(kind === 'advisory'
    ? `The advisory template (${show(spec.file)}) isn't in this copy of the skill yet.\n`
      + `For now: node scripts/new.mjs report ${destArg}${opts.name ? ' --name ' + opts.name : ''}\n`
      + `then follow references/reports.md §1 (single-finding advisory) to cut the sample down to one finding.`
    : `Template missing: ${show(spec.file)}`);
}

const dest = path.resolve(destArg);
if (dest === SKILL || dest.startsWith(SKILL + path.sep)) {
  if (!opts.force) die(`${show(dest)} is inside the skill folder. Work outside it so the templates stay clean for the next person\n(pass --force if you really mean it).`);
}
let name = opts.name || path.basename(spec.file, '.html');
name = name.replace(/\.html?$/i, '');
if (!name || /[\/\\]/.test(name)) die('--name must be a plain file name, like "acme-briefing".');

// ------------------------------------------------------------------ plan: where each skill file goes
const tplDir = path.dirname(spec.file);
const assetsDir = path.join(SKILL, 'assets');
const htmlDest = path.join(dest, name + '.html');

/** Map a source path in the skill to its place in <dest> (null = leave the reference alone). */
function destFor(src) {
  if (src === spec.file) return htmlDest;
  if (src === assetsDir) return path.join(dest, 'assets');
  if (src.startsWith(assetsDir + path.sep)) return path.join(dest, 'assets', path.relative(assetsDir, src));
  if (src.startsWith(tplDir + path.sep)) return path.join(dest, path.relative(tplDir, src));
  if (src.startsWith(path.join(SKILL, 'templates') + path.sep)) return path.join(dest, path.relative(path.join(SKILL, 'templates'), src));
  return null;
}

const copies = new Map();     // src → { dest, text?: rewritten text, ctx }
const missing = [];           // live references that point nowhere
const outside = [];           // live references outside the skill (left as they are)
const mentioned = new Set();  // paths named only in comments

function visit(src, ctx) {
  if (copies.has(src)) return;
  const d = destFor(src);
  if (!d) { outside.push(src); return; }
  copies.set(src, { dest: d, ctx });
  const ext = path.extname(src).toLowerCase();
  if (ext === '.html' || ext === '.htm') processText(src, htmlRefs(fs.readFileSync(src, 'utf8')));
  else if (ext === '.css') processText(src, cssRefs(fs.readFileSync(src, 'utf8')));
  else if (ext === '.js' || ext === '.mjs') {
    // JS: copy files it names (resolved from the script and from the page); paths inside JS are not rewritten.
    for (const r of jsRefs(fs.readFileSync(src, 'utf8'))) {
      for (const base of [src, spec.file]) {
        const abs = resolveRef(r.url, base);
        if (abs && abs.startsWith(SKILL + path.sep) && exists(abs)) { visit(abs, 'js'); break; }
      }
    }
  }
}

function processText(src, refs) {
  const entry = copies.get(src);
  const text = fs.readFileSync(src, 'utf8');
  const edits = [];
  for (const r of refs) {
    if (r.ctx === 'anchor') continue;                  // links to other pages stay as they are
    const abs = resolveRef(r.url, src);
    if (!abs) continue;
    const live = !r.inComment;
    if (live) {
      if (!abs.startsWith(SKILL + path.sep)) { if (!exists(abs)) missing.push(`${r.url} (in ${show(src)})`); else outside.push(abs); continue; }
      if (!exists(abs)) {
        if (!(fs.existsSync(abs) && fs.statSync(abs).isDirectory())) missing.push(`${r.url} (in ${path.relative(SKILL, src)})`);
        continue;
      }
      visit(abs, r.ctx);
    } else if (!exists(abs) && !(fs.existsSync(abs) && fs.statSync(abs).isDirectory())) continue;
    const target = destFor(abs);
    if (!target) continue;
    if (!live) mentioned.add(path.relative(SKILL, abs));
    let rel = relUrl(entry.dest, target);
    if (/\/$/.test(splitUrl(r.url).pathPart) && !rel.endsWith('/')) rel += '/';
    const newUrl = rel + splitUrl(r.url).suffix;
    if (newUrl !== r.url) edits.push({ start: r.start, end: r.end, text: newUrl });
  }
  entry.text = applyEdits(text, edits);
}

visit(spec.file, 'html');

// ------------------------------------------------------------------ write
if (exists(htmlDest) && !opts.force) die(`${show(htmlDest)} already exists. Pick another --name, another folder, or pass --force.`);
fs.mkdirSync(dest, { recursive: true });
const rows = [];
let total = 0;
for (const [src, c] of copies) {
  const data = c.text !== undefined ? Buffer.from(c.text) : fs.readFileSync(src);
  let note = '';
  if (exists(c.dest) && c.dest !== htmlDest) {
    const cur = fs.readFileSync(c.dest);
    if (cur.equals(data)) note = 'already there';
    else if (!opts.force) { note = 'kept yours (differs from the template; --force replaces it)'; rows.push({ src, c, size: cur.length, note }); total += cur.length; continue; }
    else note = 'replaced';
  }
  fs.mkdirSync(path.dirname(c.dest), { recursive: true });
  if (note !== 'already there') fs.writeFileSync(c.dest, data);
  rows.push({ src, c, size: data.length, note });
  total += data.length;
}

// ------------------------------------------------------------------ report
const order = r => (r.c.dest === htmlDest ? 0 : r.c.dest.startsWith(path.join(dest, 'assets') + path.sep) ? 2 : 1);
rows.sort((a, b) => order(a) - order(b) || a.c.dest.localeCompare(b.c.dest));
console.log(`New ${kind} (${spec.what}) → ${show(dest)}/`);
const w = Math.max(...rows.map(r => path.relative(dest, r.c.dest).length));
for (const r of rows) {
  const rel = path.relative(dest, r.c.dest);
  const from = r.c.dest === htmlDest || order(r) === 1 ? `from ${path.relative(SKILL, r.src)}` : '';
  console.log(`  ${rel.padEnd(w)}  ${fmtBytes(r.size).padStart(7)}  ${[from, r.note].filter(Boolean).join(', ')}`);
}
console.log(`  ${rows.length} files, ${fmtBytes(total)}. Paths rewritten from ../../assets/ to assets/.`);
if (missing.length) console.log(`\n  Not found (placeholders to fill, or a broken path in the template):\n    ${[...new Set(missing)].join('\n    ')}`);
if (outside.length) console.log(`\n  Left as they are (outside the skill):\n    ${[...new Set(outside)].map(show).join('\n    ')}`);
const extra = [...mentioned].filter(m => !rows.some(r => path.relative(SKILL, r.src) === m) && !m.endsWith('/'));
if (extra.length) console.log(`\n  Named in comments but not copied (copy from ${show(assetsDir)}/ to assets/ if you use them):\n    ${extra.join('\n    ')}`);

const S = show(path.join(SKILL, 'scripts'));
const H = show(htmlDest);
const isWeb = ['page', 'product', 'article'].includes(kind);
console.log(`
Next:
  1. Edit ${H}: fill every <!-- EDIT: … --> point. Guide: ${show(path.join(SKILL, spec.guide.split(' ')[0]))}${spec.guide.includes(' ') ? ' ' + spec.guide.split(' ').slice(1).join(' ') : ''}
  2. Export and check:  node ${S}/export.mjs ${H}${isWeb ? '                # 1440/1024/768/390 × dark + light' : ''}
  3. Review copy:       node ${S}/bundle.mjs ${H}                # one self-contained file for the team`);

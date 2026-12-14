#!/usr/bin/env node
// One exporter for every Bluethroat format, with checks. It works out the kind from the file:
//   deck      (.slide elements)            → <name>.pdf + <name>-01.png … one per slide
//   document  (.page elements / A4 @page)  → <name>.pdf + <name>-01.png … one per page (2× by default)
//   fixed     (data-size / @page in px)    → <name>.png at the exact size (<name>@2x.png with --scale 2)
//   web page  (anything else)              → <name>-1440-dark.png … full page, each width × each theme
//
//   node scripts/export.mjs deck.html
//   node scripts/export.mjs page.html --widths 1440,390 --theme light
//   node scripts/export.mjs og-title.html --scale 2 --out ~/Desktop/social
//   node scripts/export.mjs report.html --pdf                    PDF only
//
// Options:  --out <dir>        where to write (default: ./export next to the file)
//           --pdf / --png      only these outputs (default: what suits the kind)
//           --scale <n>        pixel ratio for PNGs (default 1; documents 2)
//           --theme dark|light|both   web default: both. Sets localStorage.theme, as theme.js reads it
//           --widths a,b,c     web widths (default 1440,1024,768,390)
//           --no-check         skip the checks (they run by default; --check is accepted)
//           --kind deck|document|fixed|web   override the detection;  --size WxH  for fixed pieces without one
// Exit code: 0 all checks pass (warnings allowed), 1 a check failed, 2 the export itself failed.
// Browser: $CHROME or a local Chrome / Chromium; CDP_PORT pins the debugging port (default: a free one).

import { launch, state } from './lib/chrome.mjs';
import { exportFile } from './lib/export-core.mjs';
import fs from 'node:fs';

function help() {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport ')[0].replace(/^#!.*\n/, '').replace(/^\/\/ ?/gm, ''));
}

const argv = process.argv.slice(2);
const o = { check: true };
const files = [];
for (let i = 0; i < argv.length; i++) {
  let a = argv[i], v;
  if (a.startsWith('--') && a.includes('=')) [a, v] = [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)];
  const val = () => { if (v !== undefined) return v; if (i + 1 >= argv.length) { console.error(`${a} needs a value`); process.exit(2); } return argv[++i]; };
  switch (a) {
    case '-h': case '--help': help(); process.exit(0); break;
    case '--out': case '--out-dir': o.outDir = val(); break;
    case '--pdf': o.pdf = true; break;
    case '--png': o.png = true; break;
    case '--scale': o.scale = Number(val()); break;
    case '--theme': o.theme = val(); break;
    case '--widths': o.widths = val().split(',').map(Number).filter(n => n > 0); break;
    case '--check': o.check = true; break;
    case '--no-check': o.check = false; break;
    case '--kind': o.kind = val(); break;
    case '--size': o.size = val(); break;
    case '--wait': o.wait = Number(val()); break;
    default:
      if (a.startsWith('--')) { console.error(`Unknown option ${a} (see --help)`); process.exit(2); }
      files.push(a);
  }
}
if (!files.length) { help(); process.exit(2); }
if (o.scale !== undefined && !(o.scale > 0 && o.scale <= 4)) { console.error('--scale must be between 0 and 4'); process.exit(2); }
if (o.theme && !['dark', 'light', 'both'].includes(o.theme)) { console.error('--theme must be dark, light or both'); process.exit(2); }
if (o.pdf && !o.png) o.png = false;
if (o.png && !o.pdf) o.pdf = false;

let failures = 0, errors = 0;
let browser;
try { browser = await launch(); } catch (e) { console.error(e.message); process.exit(2); }
try {
  for (const f of files) {
    try {
      const { report } = await exportFile(browser, f, o);
      if (o.check) { report.print(); failures += report.failures; }
    } catch (e) {
      if (state.interrupted) break;
      errors++;
      console.error(`Export failed for ${f}: ${e.message}`);
    }
    if (files.length > 1) console.log('');
  }
} finally {
  await browser.close();
}
process.exit(state.interrupted ? 130 : errors ? 2 : failures ? 1 : 0);

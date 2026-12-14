#!/usr/bin/env node
// Export fixed-size Bluethroat templates (social, flowchart) to PNG at their exact pixel size, then check them.
// A thin wrapper around export.mjs (same engine and checks), kept so the commands in the guides keep working.
//
//   node scripts/export-png.mjs og-default.html                       -> og-default.png beside it
//   node scripts/export-png.mjs flowchart.html out.png --scale 2      -> 3840x2160
//   node scripts/export-png.mjs social/ --out-dir ~/Desktop/social    -> every fixed-size page in the folder
//   node scripts/export-png.mjs post.html --pdf                       -> post.pdf (uses @page)
//
// Options:  --scale N      device pixel ratio (1 = exact size, 2 = retina). Default 1. Adds @2x to the name.
//           --out-dir DIR  where to write (default: next to each .html)
//           --size WxH     only if the file has no data-size="WxH" and no @page size in px
//           --pdf          write a PDF instead of a PNG
//           --wait MS      extra settle time after fonts, images and connectors are ready (default 150)
//           --no-check     skip the checks (text outside the canvas or its box, font fallback, missing files)
// Chrome:   $CHROME if set, else Google Chrome / Chromium / Brave / Edge / the Playwright cache.
//           CDP_PORT pins the debugging port (default: a free one). Exit code 1 when a check fails.

import fs from 'node:fs';
import path from 'node:path';
import { launch, state } from './lib/chrome.mjs';
import { exportFile } from './lib/export-core.mjs';

const die = msg => { console.error('export-png: ' + msg); process.exit(2); };
const o = { inputs: [], out: null, outDir: null, scale: 1, size: null, pdf: false, wait: 150, check: true };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const next = () => { if (i + 1 >= argv.length) die(`${a} needs a value`); return argv[++i]; };
  if (a === '-h' || a === '--help') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport ')[0].replace(/^#!.*\n/, '').replace(/^\/\/ ?/gm, '')); process.exit(0); }
  else if (a === '--scale') o.scale = Number(next());
  else if (a === '--out-dir') o.outDir = next();
  else if (a === '--size') o.size = next();
  else if (a === '--wait') o.wait = Number(next());
  else if (a === '--pdf') o.pdf = true;
  else if (a === '--no-check') o.check = false;
  else if (a.startsWith('--')) die(`unknown option ${a} (see --help)`);
  else if (/\.(png|pdf)$/i.test(a)) o.out = a;
  else o.inputs.push(a);
}
if (!o.inputs.length) die('give at least one .html file or folder (see --help)');
if (!(o.scale > 0 && o.scale <= 4)) die('--scale must be between 0 and 4');

// A folder means every fixed-size page in it: data-size="WxH" on the canvas, or an @page size in px.
const FIXED = /data-size="\d+x\d+"|@page\s*{[^}]*size:\s*\d+px\s+\d+px/;
const files = [];
for (const p of o.inputs) {
  if (!fs.existsSync(p)) die(`not found: ${p}`);
  if (fs.statSync(p).isDirectory()) {
    for (const f of fs.readdirSync(p).sort()) {
      const full = path.join(p, f);
      if (/\.html?$/i.test(f) && !/\.single\.html$/i.test(f) && FIXED.test(fs.readFileSync(full, 'utf8'))) files.push(full);
    }
  } else files.push(p);
}
if (!files.length) die('no fixed-size pages found (they carry data-size="WxH" or an @page size in px)');
if (o.out && files.length > 1) die('an output file name works with one input; use --out-dir for several');

let browser;
try { browser = await launch(); } catch (e) { console.error(e.message); process.exit(2); }
let code = 0;
try {
  for (const f of files) {
    try {
      const { report } = await exportFile(browser, f, {
        kind: 'fixed', outDir: o.outDir || path.dirname(path.resolve(f)), outFile: o.out, scale: o.scale, size: o.size,
        pdf: o.pdf, png: !o.pdf, wait: o.wait, check: o.check,
      });
      if (o.check) {
        if (report.failures || report.warnings) report.print();
        else console.log(`  checks pass (${report.items.filter(i => i.level === 'PASS').map(i => i.check).join(', ')})`);
        if (report.failures) code = 1;
      }
    } catch (e) { if (state.interrupted) { code = 130; break; } code = 2; console.error(`  failed: ${path.basename(f)}: ${e.message}`); }
  }
} finally {
  await browser.close();
}
process.exit(code);

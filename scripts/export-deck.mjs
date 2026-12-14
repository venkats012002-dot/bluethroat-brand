#!/usr/bin/env node
// Export a Bluethroat deck to one PDF and one PNG per slide, then check it. A thin wrapper around
// export.mjs (same engine and checks), kept so the commands in references/decks.md keep working.
//
//   node scripts/export-deck.mjs my-deck.html out/
//   node scripts/export-deck.mjs my-deck.html out/ --scale=2      PNGs at 3200×1800 (sharper in Keynote / Slides)
//   node scripts/export-deck.mjs my-deck.html out/ --no-png       PDF only   (--no-pdf: PNGs only)
//   node scripts/export-deck.mjs my-deck.html out/ --no-check     skip the checks
//
// Output: out/<name>.pdf (1600×900 px pages = 1200 × 675.12 pt) and out/<name>-01.png, -02.png …
// Checks: font fallback, missing fonts / images, content past the rules, text out of its card, console errors,
// PDF page count and size. Exit code 1 when a check fails (the files are still written).
// Chrome: CHROME=/path/to/chrome, else the usual places. CDP_PORT pins the debugging port; default a free one.

import { launch, state } from './lib/chrome.mjs';
import { exportFile } from './lib/export-core.mjs';

const argv = process.argv.slice(2);
const flags = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const pos = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] === '--scale'));
if (argv.includes('--scale')) flags.scale = argv[argv.indexOf('--scale') + 1];
const [input, outArg = 'out'] = pos;
if (!input || flags.help) {
  console.log('Usage: node scripts/export-deck.mjs <deck.html> [out-dir] [--scale=1|2] [--no-pdf] [--no-png] [--no-check]');
  process.exit(input ? 0 : 1);
}
const o = {
  kind: 'deck', outDir: outArg, scale: Math.max(1, Math.min(4, Number(flags.scale) || 1)),
  pdf: !flags['no-pdf'], png: !flags['no-png'], check: !flags['no-check'],
};
let browser;
try { browser = await launch(); } catch (e) { console.error(e.message); process.exit(2); }
let code = 0;
try {
  const { report } = await exportFile(browser, input, o);
  if (o.check) { report.print(); if (report.failures) code = 1; }
} catch (e) {
  if (!state.interrupted) console.error('Export failed: ' + e.message);
  code = state.interrupted ? 130 : 2;
} finally {
  await browser.close();
}
process.exit(code);

# Pre-ship checklist

Run this before anything leaves your machine, then the checklist of its format. Each format guide keeps the detail; this page holds only what every format shares.

| Format | Its own checklist |
|---|---|
| Web page | `web.md` §11 (and §9, what people get wrong) |
| Deck | `decks.md` §11 |
| Report or advisory | `reports.md` §15 |
| Poster or one-pager | `posters.md` §8 |
| Social graphic | `social.md` §8 |
| Diagram | `flowcharts.md` §8 |
| Imagery | `imagery.md` §10 |

## Every format

- [ ] **Built from a copy.** Started with `node scripts/new.mjs <kind> <dest-dir>`; nothing edited inside the skill folder.
- [ ] **Exported and checked.** `node scripts/export.mjs <file>.html` (plus `--pdf` / `--png` as needed) ran without a failed check: no font fallback, no overflow, the right page or pixel size. You looked at the output yourself (`references/tooling.md`).
- [ ] **Colours.** Only the greys in `tokens.css`, plus white. No blue, teal, gradients or glows (the product hero's built-in fade is the one exception). Severity colours only on findings, always with the word beside them.
- [ ] **Type.** Instrument Serif only on display lines, Geist Mono for everything else, no italics for emphasis. No arrows in serif lines. In a PDF, `pdffonts` lists only GeistMono and InstrumentSerif.
- [ ] **Shape.** Square corners (circles only for avatars). Rules 1px, #2E2E2E on dark and #A9A9A9 on light; neighbouring cells share one line, with no doubled or missing lines at joins.
- [ ] **Logo and icons.** One of the four official logo forms, right colour for the ground, at least 16px tall, clear space of half the bird. UI glyphs lucide outline; the four social marks as drawn, and the `-white` file in an `<img>` on dark.
- [ ] **Copy.** Real names only; no tool numbers or versions for Bluethroat tools, no eyebrow kickers, no line after a label, no hype, no emoji. Sentence case in the source; CTAs in Title Case.
- [ ] **Facts.** Every number, quote, person, handle and link is in `voice.md` §3, the brief, or confirmed by its owner. Every `<!-- FACT: … -->` sample checked or removed. Nothing invented: no client code, line numbers, commits, test results, dates or URLs (`voice.md` §4).
- [ ] **Disclosure.** No named private protocol on a confidential finding, no bounty amounts, nothing pending, disputed or duplicate.
- [ ] **Imagery.** Curated or `raster.py` rasters only, opacity the only treatment, no deities or shrines, no body text on a raster.
- [ ] **No leftovers.** These all return nothing:
  - `grep -nE "Example Protocol|EX-0[0-9]" file.html` (sample content; grep the phrase, since a real client may be called "Example");
  - `grep -n "TO.CONFIRM" file.html` (placeholders);
  - `grep -niE "lorem|TODO" file.html`.
  `EDIT:` comments may stay in the source, but none may still sit next to template text.
- [ ] **Handed over right.** A PDF or PNG for sending; for a team review, one self-contained HTML file from `node scripts/bundle.mjs <file>.html`.

## Sizes at a glance

| Format | Expect |
|---|---|
| Web | no sideways scroll at 390; 1440, 1024, 768 and 390, dark and light |
| Deck | 1600 × 900 per slide; PDF pages **1200 × 675.12 pt** (±0.5), one per slide |
| Report, advisory | PDF pages **594.96 × 841.92 pts (A4)** (±0.5) |
| Poster | 1 page, **792 × 1008 pts** |
| Social | the template's exact pixel size (2× where noted) |
| Diagram | 1920 × 1080 |

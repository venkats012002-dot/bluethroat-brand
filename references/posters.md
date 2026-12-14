# Posters and one-pagers

Read this when someone asks for a poster, a one-pager, an event handout or a research summary for a wall. Reports and advisories are in `reports.md`.

Template: `templates/poster/one-pager.html` + `one-pager.css`, an 11 × 14in poster (792 × 1008pt), dark #0A0A0A, rebuilt from the designer's "TEE" study poster on its 1100 × 1400 grid (1 unit = 0.01in = 0.72pt). Start a working copy outside the skill, never in place:

```bash
node scripts/new.mjs one-pager ~/work/summit-poster
```

## Contents
1. The sheet
2. Type
3. Fitting copy
4. Logos and co-branding
5. QR code
6. Facts on a poster
7. Export and checks
8. Checklist
9. Deviations from the designer's file

---

## 1. The sheet

- **Frame:** four full-bleed rules, 0.75pt #2E2E2E, 0.57in (41pt) in. 0.75pt is exactly one CSS pixel, so all four print at the same weight (unlike a 1pt rule, see `reports.md` §3). Bands span the full width between the rules and touch; cards inside them run flush and are split by 0.5pt hairlines.
- **Stack, top to bottom:**
  1. headline (Instrument Serif 40pt, capitals by CSS, about 38 characters a line);
  2. intro + co-brand cell (lockup × event logo);
  3. `01 / Executive summary` + three stats;
  4. `02 / Research dataset` (logo row + summary cell);
  5. `03 / …` key points (five numbered cards);
  6. `04 / …` case studies (three cards with "Outcome:");
  7. `05 / …` root-cause chain + conclusion;
  8. footer (lockup | links | QR).
- **Labels** "NN / TITLE" are the designer's: Mono 8pt caps #A9A9A9, the number in #FAFAFA. They belong on posters only; anywhere else they read as eyebrow kickers.
- No imagery on the poster: the stack of ruled bands is the picture.

## 2. Type

| Role | Spec |
|---|---|
| Headline | Instrument Serif 40pt / 1.05, uppercase by CSS, #FAFAFA, centred |
| Intro | Geist Mono 14pt |
| Body | Geist Mono 10pt, #CACACA |
| Card title | Geist Mono 10pt 600, #E6E6E6 |
| Card body | 8.5pt (8pt in the five-card row), #8F8F8F |
| Numerals | Instrument Serif 18pt; stats Serif 24pt on #1F1F1F tiles |
| Conclusion | Geist Mono 13pt 600 |

Arrows (→) only in mono text; Instrument Serif has none.

## 3. Fitting copy

- The headline zone takes the spare height (at least 56pt), so the stack always reaches the bottom rule.
- If the footer crosses the bottom rule, cut copy, never type size: card bodies under about 120 characters, case outcomes under about 75, the headline under about 38 characters a line.
- The export's overflow check flags a crossed rule; look at the PDF too.

## 4. Logos and co-branding

- Partner and ecosystem logos are placeholders (`.ph`) in the template. Use **white logos on transparent ground**, from the partner's official files (ask them; never trace or redraw). Partner colour stays inside their own logo only.
- Co-brand cell: the vector lockup, a thin ×, the partner's or event's logo, about 92 × 34pt.
- The partner row and case studies follow the disclosure rules (`reports.md` §13): name a project only if its finding is public, fixed and cleared.

## 5. QR code

Never reuse a generator PNG with a watermark. Make a clean SVG:

```bash
qrencode -t SVG -l M -m 4 --foreground=0A0A0A --background=FAFAFA -o qr.svg "https://…"
```

Then `<img class="qr" src="qr.svg">` in place of `.qr-ph`: dark modules on the light square, quiet zone kept, 118pt (1.64in) flush in the footer's top-right corner. Use only a URL you were given (no guessed paths), and test-scan the print from a metre away.

## 6. Facts on a poster

The sample copy is the designer's TEE study poster. Its numbers (3 ecosystems, 5 failure classes, 0 required breaking TEE crypto) and its case-study outcomes are **verify before use**: they are not on the live site. The template marks them `<!-- FACT: … -->`. Check them against `voice.md` §3 ("Facts you can use"), and never invent a stat to fill a tile: drop to two stats instead.

## 7. Export and checks

```bash
node scripts/export.mjs poster.html --pdf      # one page, 792 x 1008pt
node scripts/export.mjs poster.html            # the PDF plus a PNG to look at
```

Or Chrome → Print → Save as PDF, margins None, background graphics on (the page size comes from the CSS). Then:
- `pdfinfo poster.pdf`: 1 page, `792 x 1008 pts`.
- `pdffonts poster.pdf`: only GeistMono and InstrumentSerif, all embedded.
- Look at the PDF at 100%: nothing crosses the bottom rule, no card text clipped, logos white.

Options are in `references/tooling.md`; for a review copy of the HTML, `node scripts/bundle.mjs poster.html`.

## 8. Checklist

- [ ] Every EDIT filled; every FACT checked or removed; no placeholder logos (`.ph`) or QR placeholder left.
- [ ] Headline about 38 characters a line or less; no arrows in it.
- [ ] Stack reaches the bottom rule and nothing crosses it; type not shrunk.
- [ ] Partner logos white, official, cleared; disclosure rules kept.
- [ ] QR is a clean SVG to a real URL and scans.
- [ ] `pdfinfo` 1 page, 792 × 1008pt; `pdffonts` brand fonts only.

## 9. Deviations from the designer's file

Flag these when you share a poster; each can be reverted in the CSS.
- Type is larger for print (Figma body 7.2pt, card bodies 5.8pt).
- The lockups are vector, logos and QR are placeholders, and three long sample lines are trimmed to fit.

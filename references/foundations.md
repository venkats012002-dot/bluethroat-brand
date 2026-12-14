# Foundations: logo, colour, type, layout, iconography, motion

Read this before making anything new. The format guides (`web.md`, `decks.md`, `reports.md`, `flowcharts.md`, `social.md`, `imagery.md`) only add format-specific geometry on top of these rules.

**Contents**
1. The idea
2. Logo
3. Colour
4. Type
5. Layout language
6. Iconography
7. Motion
8. Accessibility

---

## 1. The idea

Bluethroat Labs is a research-led security firm for blockchain protocols. The brand should feel like a **research instrument kept in a stone archive**:
- **precise and quiet** in the UI: monochrome, ruled lines, square cells, a monospaced voice;
- **old and carved** in the imagery: Indian temple architecture and stone reliefs, re-rendered as a vertical-line raster with Devanagari letters drifting through the shadows.

The name: a bluethroat is a small songbird. The team took the meaning from *Neelkanth*, "the blue-throated one", but chose **heritage, not religion**:
- the brand draws on architecture, carving and everyday scenes;
- it never uses deities, shrines or religious symbols.

This is an internal rule. Don't print it as public copy.

Despite the name, the UI uses **no blue**.

## 2. Logo

**The mark.** A bluethroat in flight, cut from **five flat shards**: wing, tail, body, head and beak.
- The shards have clean thin gaps between them (about 1.5% of the mark's height) and tiny softened corners.
- It faces right and climbs.
- It is one flat colour, with no outline, gradient or effect.

**The lockup.** The bird plus "Bluethroat Labs", set in Instrument Serif and outlined.
- In the 198×32 master, the bird is 32 tall.
- The gap from bird to word is 0.33× the bird height.
- The wordmark cap-to-baseline height is 0.68× the bird height, centred on the bird.

**Official forms.** These four, and only these:

| File (`assets/logo/`) | Use |
|---|---|
| `bluethroat-labs-lockup-white.svg/.png` | Default. On #0A0A0A, on dark panels, on raster imagery |
| `bluethroat-labs-lockup-black.svg/.png` | Only on light grounds (#FAFAFA, #F2F2F2, white paper) |
| `bluethroat-labs-bird-white.svg/.png` | Where space is tight: favicon, phone nav, footer cell, slide corner, avatar |
| `bluethroat-labs-bird-black.svg/.png` | The same, on light grounds |
| `favicon.svg` | The white bird on a #0A0A0A square (sharp corners), with the bird at 70% of the tile |

**Inline use.** In HTML, paste the SVG paths and set `fill="currentColor"`, so the logo follows the theme's foreground.

**Sizes in use.** Copy these rather than inventing new ones.

| Place | Form, size |
|---|---|
| Web nav (≥1024) | lockup 198×32 in a 247px cell, padding 20/24 |
| Web nav (phone) | bird 24×24 |
| Web footer | bird 32, in a 68–72px cell |
| Deck title slide header row | lockup 32 tall (1600×900 deck) |
| Deck footer | lockup 20 tall |
| Report page footer | black lockup 16pt tall, centred |
| OG image | lockup centred, about 64–80 tall at 1200×630 |

**Clear space.** No rule was ever written down.
- The working rule is at least **0.5× the bird height** on every side.
- The nav's 24px around a 32px lockup (0.75×) is typical.

**Minimum size.** Lockup 16px tall on screen and 12pt in print. Bird 16px.

**Never:**
- recolour it (no blue, no severity colours, no partner colours);
- outline, shadow, glow, rotate or stretch it;
- re-set the wordmark in live text;
- stack it (no stacked lockup exists), or use the wordmark alone;
- place it on busy light imagery;
- put it inside a circle or rounded tile;
- make it clickable decoration on maps.

**New marks** for tools or sub-brands are "cut like the bird": flat shards, thin gaps, soft corners, one colour, on a 32-unit grid. That's the designer's job, so ask them.

**Tool emblems** (48×48 line drawings, on the live tools page) sit beside a tool's name. They never stand in for the Bluethroat Labs logo.

## 3. Colour

**Monochrome.** Greys on a near-black ground. **White is the only accent.** No brand colour, no gradients, no glows.

All tokens are in `assets/css/tokens.css`. Use the variables; don't retype hex values.

### 3.1 The grey ramp and its roles

| Role | Dark (default) | Light |
|---|---|---|
| Ground (`--bt-ground`) | #0A0A0A "Primary Dark" | #FAFAFA "Primary Light" |
| Panel: header bars, hero box, footer strip (`--bt-panel`) | #191919 | #F2F2F2 |
| Raised: open row (`--bt-raised`) | #121212 | #F6F6F6 |
| Code / table head (`--bt-head`) | #1F1F1F | #EBEBEB |
| Inline code, icon hover (`--bt-fill`) | #292929 | #E6E6E6 |
| **Rules**, every 1px line (`--bt-rule`) | **#2E2E2E** | **#A9A9A9** |
| Headline ink (`--bt-ink`) | #FAFAFA | #0A0A0A |
| Display on imagery (`--bt-ink-display`) | #F2F2F2 | #F2F2F2 (stays light; imagery stays dark) |
| Card titles (`--bt-ink-title`) | #E6E6E6 | #292929 |
| Body and article copy (`--bt-ink-body`) | #CACACA | #454545 |
| Section intros, meta (`--bt-ink-intro`) | #A9A9A9 | #454545 |
| Card body, roles (`--bt-ink-card`) | #8F8F8F | #666666 |
| Chips (`--bt-ink-chip`) | #7D7D7D on #191919 | #2E2E2E |
| Faint counters (`--bt-ink-faint`) | #454545 | #666666 |
| Nav links at rest | foreground at 70% | foreground at 70% |

The full ramp (the Figma variables):
#0A0A0A, #191919, #1F1F1F, #292929, #2E2E2E, #454545, #666666, #7D7D7D, #8F8F8F, #A9A9A9, #CACACA, #E6E6E6, #EBEBEB, #F2F2F2, #FAFAFA.

Don't introduce greys outside this ramp. #121212 and #F6F6F6 are the only additions, and they come from production.

**Light mode is not a mirror.** Rules become #A9A9A9; body greys map to #454545 and #666666. Hero and page-header imagery **stay dark** in light mode, with #F2F2F2 serif on top.

### 3.2 Severity (findings only)

| Level | Hex | Token |
|---|---|---|
| Critical | #650000 | `--bt-sev-critical` |
| High | #C00000 | `--bt-sev-high` |
| Medium | #FF9D00 | `--bt-sev-medium` |
| Low | #FFDE21 | `--bt-sev-low` |
| Informational | #7D7D7D (grey) | `--bt-sev-info` |

How they appear:
- **solid**: 16px legend squares, 16px row stripes (8px on phones), a 6pt cover stripe in reports;
- **as a band**: the finding-card header at 30% alpha on dark or 80% on light, with #FAFAFA bold uppercase text on top.

Severity colour is **never text, never decoration, never a logo colour.** Always put the word next to the colour.

The deck's old #DE0000 and the report builder's older hues are retired. Informational-as-grey is a new decision the designer should confirm.

**Partner logos** keep their own colours only where the partner requires it; prefer their white or mono versions. Next to findings, use mono logos, so a red partner logo never reads as "critical".

## 4. Type

Two families, both OFL, both in `assets/fonts/`:
- **Instrument Serif 400** (plus its italic, for asides only): **display only**. Hero lines, page and banner titles, slide titles, big counts, finding-card titles, pull lines, CTA statements.
- **Geist Mono 100–900** (use 400–700): **everything else**. UI, nav, buttons, body copy, captions, tables, code, and the headings in articles, docs and reports.

The line between them is strict. A Geist Mono h1 in an article is correct; a serif paragraph is wrong. Bai Jamjuree is loaded by the site but unused, so never use it.

**Web scale** (live site, 1440):

| Role | Spec |
|---|---|
| Hero display | Instrument Serif 120/150 (80 at ≥640, 60 on phones), #F2F2F2 |
| Page header title | Instrument Serif 96/96 (60 phones) |
| Serif sub-display / pull line | Instrument Serif 32/48, 28/45.5 |
| Section label (header bar) | Geist Mono 24/32 600 UPPERCASE (20/28 below 768) |
| Card title | Geist Mono 24/32 600 |
| Article / docs h1 | Geist Mono 32 600; h2 24/32 700 (−0.05em); h3 20/28 700; h4 18/28 700 |
| Post title | Geist Mono 20/27.5 600 |
| Section intro | Geist Mono 18/28 500 |
| Body / prose | Geist Mono 16/26 400 |
| Card body | Geist Mono 16/24 400 |
| Button label | Geist Mono 16/24 600 (block-cell CTA 20/28 600) |
| Nav link | Geist Mono 18/28 500 |
| Meta, table, chips | 16/24 500 · 14/20 · 12/16 500 |
| Severity band label | Geist Mono 14/20 700 UPPERCASE, 0.025em |

Deck and report scales are in `decks.md` and `reports.md`.

**Rules:**
- Instrument Serif is always weight 400. Geist Mono weights: 400 body, 500 meta / intros / nav, 600 labels / titles / buttons, 700 prose headings and severity.
- **Italics:** Instrument Serif Italic (`assets/fonts/instrument-serif-italic.ttf`) is only for the designer's serif asides and inline serif links in decks. Geist Mono has no italic. Never use italics for emphasis in body copy; use weight 600 or the run-in label pattern ("Impact: …").
- UPPERCASE is reserved for section labels, severity bands, table heads, breadcrumbs and tags. Everything else is sentence case. Display lines may be title-cased with `text-transform: capitalize` (hero, slide titles), as the designer does.
- Tracking: 0 for web body. Mono headings and labels in decks and reports use −2%.
- **Arrows** (→ ← ↔ ↗) and ≤ ≥ exist in Geist Mono only. Instrument Serif has no arrow glyphs, so an arrow in a serif line falls back to a system font. Keep them in mono text.
- **Devanagari** letters (अ आ इ ई उ ऊ ए ऐ ओ औ अं अः ऋ ॠ ऌ) are texture, not text. They live inside the raster images, the nav scramble and the 404 rain. Never set real copy in them.

## 5. Layout language

- **Square everything.** Radius is 0. The only circles are avatars.
- **Ruled cells.** Content sits in cells bounded by 1px rules (#2E2E2E dark, #A9A9A9 light). Neighbouring cells share one line; never double it.
- **The crop-mark frame.** In decks, reports, posters and flowcharts, four full-bleed hairlines run edge to edge, inset from the page edge, so the corners read as crop marks.
  - The page number sits in the top-right corner square, in Instrument Serif.
  - The lockup sits in the bottom strip.
  - This is the signature of every page-sized format.
- **The section-header bar.** A #191919 cell with the UPPERCASE mono label, then a strip of carved-stone raster filling the rest of the row. One bar per section is the only section label; no eyebrow kickers above headlines.
- **Breathing room.** 48px cell padding, 72px between sections on web. Balance matters: too much gap is as wrong as too little.
- **Reading content runs in one column.** Don't split cards or prose into side-by-side columns for reading.
- **Imagery sits behind or beside type, never under body copy.** Text on imagery is serif display in #F2F2F2 only. Body copy over imagery goes in a solid #191919 box.

## 6. Iconography

- **UI, slide and diagram glyphs: lucide, outline** (24 grid, stroke 2, round caps): arrow-up-right, chevrons, plus / minus, search, copy, sun / moon, x, info. At large sizes (40–60px) keep stroke 2, so they read as thin. The ones the templates use are in `assets/icons/lucide.svg` (ISC licence noted there); copy a `<symbol>` into the page's own sprite.
- **Social marks: the only exceptions.** Telegram, X and LinkedIn are the site's own filled glyphs; Mail is the site's own two-stroke envelope. Use them as drawn, only for those channels, in `assets/icons/`:
  - `<name>.svg` uses `currentColor`: inline it (or use the sprite symbol) so it follows the text colour;
  - `<name>-white.svg` (#FAFAFA) and `<name>-black.svg` (#0A0A0A) are for `<img>`, which can't pass a colour in. A `currentColor` file in an `<img>` renders black, invisible on a dark ground.
- **Pictograms:** raster-treated objects (bug, cubes, handbook, quote) in `assets/images/pictograms/`, for card headers.
- **Flaticon glyphs** appear in the old Figma decks. Don't add more; use lucide.
- **No arrows on buttons.** The ↗ on the announcement strip is the one exception.

## 7. Motion

- Hovers are **instant inversions**: the fill flips to the opposite pole with no transition. Only small colour changes on links and arrows ease, at 150ms `cubic-bezier(.4,0,.2,1)`.
- Hover styles only where a mouse exists (`@media (hover:hover)`). Phones show only states you can use.
- The house transition is the **scan**: a vertical-line raster wipe. Things play **once**, not on loop.
- Entrances, if any, are subtle: translateY 10px, about 0.45s, `cubic-bezier(.2,.7,.2,1)`.
- No morphs, swirls, loaders or decorative animation.
- Performance work must never change the look.

## 8. Accessibility

- Contrast:
  - #CACACA, #A9A9A9 and #8F8F8F on #0A0A0A all pass AA for body sizes.
  - #7D7D7D passes only at large or bold sizes.
  - #454545 on #0A0A0A is for non-essential counters only.
- Severity bands put #FAFAFA on 30% colour. On light mode's 80% yellow or orange this is weak, so always show the severity word in a bold weight, or add a #0A0A0A label chip.
- Give focus a visible 2px outline in the foreground colour, offset inside the cell. The live site is weak here, so don't copy it.
- Respect `prefers-reduced-motion`: skip the scramble and the scan.

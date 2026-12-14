# Decks

How to make a Bluethroat Labs slide deck that matches the designer's Figma deck ("Citrea Security Briefing"), with its known defects fixed. Read this whole file before building a deck.

**Files**
- `templates/deck/deck.html`: one example of every layout, in a working order, then the three talk layouts at the end. Copy slides from here.
- `templates/deck/deck.css`: the slide system. Imports `assets/css/tokens.css`. Don't restyle per deck.
- `scripts/new.mjs` scaffolds a working copy; `scripts/export.mjs` writes the PDF and one PNG per slide and checks them; `scripts/bundle.mjs` makes a single-file review copy. All three are described in `references/tooling.md`.

## Contents
1. [Quick start and recipes](#1-quick-start-and-recipes)
2. [Frame geometry](#2-frame-geometry)
3. [Type scale](#3-type-scale)
4. [Colour](#4-colour)
5. [Layouts](#5-layouts)
6. [Imagery](#6-imagery)
7. [Severity](#7-severity)
8. [Icons and logos](#8-icons-and-logos)
9. [Writing slides](#9-writing-slides)
10. [Export](#10-export)
11. [Pre-send checklist](#11-pre-send-checklist)

## 1. Quick start and recipes
1. **Scaffold a working copy outside the skill**, never inside it:
   ```bash
   node scripts/new.mjs deck ~/work/acme-briefing
   ```
   It copies `deck.html`, `deck.css` and only the assets they use, with every path rewritten, so the copy opens from disk. The skill's template stays clean for the next person.
2. Set the deck name **once**: `<main class="deck" style='--deck-name: "Acme Security Briefing"'>`. It fills the cover header ("– Acme Security Briefing") and the footer of every slide.
3. Pick a recipe below. Keep its slides, delete the rest, duplicate as needed. Each slide is one `<section class="slide l-…">` with a `LAYOUT:` comment. Change only the text, the icons and the image `src`.
4. Page numbers are CSS counters. They renumber themselves when you reorder. The cover has no number, so the first content slide is "02".
5. Check every `<!-- FACT: … -->` comment: sample numbers, quotes and people that look real. Keep one only if `voice.md` §3 lists it as public, or the founder confirms it.
6. Export and look (§10), then run the checklist in §11.

Dark only: there is no light theme for decks. Slides are fixed at 1600×900 px; never make them responsive.

**Recipes**

| Recipe | When | Slides, in order |
|---|---|---|
| **Client briefing** | A security briefing or pitch for one protocol team, screen-shared or sent as a PDF | cover (`--deck-name` = "<Client> Security Briefing") → agenda → divider + content slides (two-column, three-cards, rows, mapping) → proof (four-cards with the client callout, stats) → engagement (timeline, phases) → findings → quote → team → CTA → appendices (inventory, bento, findings table) |
| **Conference talk** | A meetup or conference talk, projected in a room | **cover-talk** (the talk title is the headline; the header row shows the event name; `--deck-name` = the talk title, so every footer carries it) → **speaker** → 4–8 content slides, one idea each (rows, two-column, three-cards, quote, stats with public numbers only) → **contact** (the last slide, left up during questions). No agenda, no appendices, no client callout |
| **Internal update** | A team update, a planning or retro deck | cover (`--deck-name` = "<Topic> · <Month Year>") → agenda → timeline or phases → two-column (what changed / what's next) → findings table if relevant. No team, quote or CTA slides; no rasters beyond the cover |

**Talk notes.**
- The talk cover's headline holds about 17 characters a line at 170px. A longer title takes `class="hero-title long"` (128px, about 22 a line). Two lines, no more; a line that runs past the box is cut off, so check the export.
- The header row shows the event: type it inside the span, `<span class="cover-name">Example Security Meetup 2026</span>` (the dash is added). An empty span shows `--deck-name`.
- The speaker slide is the team layout plus a handles line. Use only what the speaker has confirmed (`voice.md` §3 marks which founder details are public).
- The contact slide prints real, public handles in two columns of ruled cells; a handle of up to about 38 characters fits on one line, so `linkedin.com/company/bluethroat-labs` needs no manual break. Keep an even number of cells.
- In a projected room, say less per slide rather than shrinking anything: prefer layouts with large type (rows at 24px, quote at 56px, stats, divider), keep bullets to three, and never go below the 16px body size. Don't scale the system up either.

## 2. Frame geometry
All values are px on the 1600×900 slide. They are the Figma 800×450 values ×2.

| Part | Spec |
|---|---|
| Slide | 1600×900, ground `#0A0A0A` |
| Rules | Four full-bleed 1px `#2E2E2E` lines: verticals at x 48 and x 1551, horizontals at y 48 and y 851. They run edge to edge, so the corners read as crop marks. Drawn by `.slide::before/::after`, above everything. |
| Content frame `.frame` | The live area between the rules: x 49–1551, y 49–851 (1502×802). Rasters clip here; nothing bleeds past a rule. |
| Text column | Frame padding 47 → x 96–1504 (**1408** wide), y 96–804. |
| Header block | Title top y 96 (72px, box 94). Subtitle 16 below. Optional eyebrow ("Appendix A") 16 above the title. |
| Body start | 56 below the header block: y ≈ 294 with title + subtitle, 246 with a title only, 342 with eyebrow + title + subtitle. |
| Footer strip | y 852–900, outside the rules. Lockup 124×20 at x 68, y 866. Deck name 16px 600 `#A9A9A9`, right edge at x 1528. |
| Page number | Top-right corner square (x 1552–1600, y 0–48), centred. Instrument Serif 24px `#FAFAFA`, two digits. |
| Cover header row | 1504×64 at (48, 48), bottom border 1px. Lockup 198×32 at x 72, then "– Deck name" 20px 600 `#A9A9A9`, 16 after it. Cover only. |
| Card grids | Cards touch and share 1px hairlines. Over 1408: 2 cols 704, 3 cols 469, 4 cols 352. |
| Corners | Square everywhere. The only circles are the timeline ring dots. |

## 3. Type scale
Instrument Serif is for display only. Everything else is Geist Mono. Mono headings, labels and body take −2% tracking; serif takes 0.

| Role | Type (size / line-height) | Colour | Class |
|---|---|---|---|
| Cover headline | Serif 170 / 1.3 | `#F2F2F2` | `.hero-title` |
| Divider, CTA, name | Serif 108 / 1.3 | `#F2F2F2` | `.divider-title` `.cta-title` `.team-name` |
| Slide title | Serif 72 / 1.3, capitalised by CSS | `#F2F2F2` | `.title` |
| Stat numeral | Serif 112 / 1 on a `#1F1F1F` tile | `#FAFAFA` | `.stat-num` |
| Quote | Serif 56 / 1.3 | `#F2F2F2` | `.quote-text` |
| Finding title | Serif 40 / 1.2 | `#F2F2F2` | `.finding-title` |
| Pull line | Serif 40 / 1.6 | `#8F8F8F` | `.pull` |
| Italic aside | Serif italic 20 / 1.7 | `#8F8F8F` | `.aside` |
| Role line | Mono 600 48 / 1.5 | `#E6E6E6` | `.team-role` |
| Credentials | Mono 600 32 / 1.5 | `#E6E6E6` | `.team-creds` |
| CTA label | Mono 700 28 / 1.5 | `#1F1F1F` on `#E6E6E6` | `.cta-btn` |
| Card title L, row text, tagline | Mono 600 24 / 1.5 | `#E6E6E6` (row cause 500 `#A9A9A9`) | `.card-title` `.row-text` `.tagline` |
| Subtitle, eyebrow, callout lead | Mono 600 20 / 1.6, tracking 0 | `#A9A9A9` | `.sub` `.eyebrow` `.lead` |
| Card title S | Mono 600 20 / 1.5 | `#E6E6E6` | `.card-title.s` |
| Body, bullets | Mono 500 16 / 1.7 | `#8F8F8F` | `.text` `.bullets` (`.airy` = spaced list) |
| Tag, table head | Mono 500 16, caps | `#8F8F8F` on `#1F1F1F` | `.tag` `.th` `.phase-tag` |
| Chip | Mono 600 16 / 1.6 | `#FAFAFA` on `#1F1F1F` | `.chip` |
| Timeline label, footer name | Mono 600 16 / 1.6 | `#A9A9A9` | `.stop` |
| Severity band | Mono 700 18, caps, +0.025em | `#FAFAFA` | `.sev-band` |

Body type at 16px is the designer's scale. Don't go smaller. If text doesn't fit, cut words.

## 4. Colour
Greys only. White is the one accent. All values come from `tokens.css`.
- Ground `#0A0A0A`. Raised fills: `#191919` (rows, tagline box, tally), `#1F1F1F` (chips, tags, tiles, table heads).
- Rules and card borders `#2E2E2E`. A container that groups cards: `#666666`.
- Ink: `#FAFAFA` numbers and chips, `#F2F2F2` serif display, `#E6E6E6` titles, `#A9A9A9` subtitles, `#8F8F8F` body, `#7D7D7D` row icons.
- Colour appears only as **severity** (§7) and in partner logos, which we show in white.

## 5. Layouts
Each layout is in `deck.html` with a `LAYOUT:` comment. Skeletons below show the structure; copy the full slide from the template. Every content slide ends with the same footer:
```html
<footer class="foot"><svg class="foot-logo" viewBox="0 0 198 32" aria-hidden="true"><use href="#bt-lockup"/></svg></footer>
```
Content slides open with `<section class="slide l-NAME"><div class="frame">`, then `<h2 class="title">…</h2><p class="sub">…</p><div class="body">…</div>`.

| Layout (class) | Use it for | Body skeleton |
|---|---|---|
| **cover** (`.cover`, T1) | First slide, always. The brand line, the tagline, the deck name. | `.cover-head` (lockup + `.cover-name`), `.hero` > `img.hero-raster` + `h1.hero-title` (two `<span>` lines: the first sits left, the second steps right) + `p.tagline` |
| **agenda** (`l-agenda`) | Second slide when the deck has 3+ parts. | `ol.index` > `li.index-row` > `span.index-num` + `.index-text` (`h3.card-title` + `p.text`). 3–6 rows. |
| **section-divider** (`l-divider`) | Opening a part of a long deck. | `img.ghost` + `span.divider-num` + `h2.divider-title` + `p.divider-sub`. No `.title`/`.body`. |
| **two-column** (`l-two-column`, T11) | Problem vs solution, before vs after. | `.grid.cols-2` > `.th` ×2, then `.td` ×2, each with `ul.bullets.airy`. |
| **three-cards** (`l-three-cards`, T3) | Three parallel ideas, each with an icon. | `.grid.cols-3` > `article.card` > `svg.icon` + `h3.card-title` + `p.text` |
| **cards-timeline** (`l-cards-timeline`, T4) | An approach in three parts plus the process behind it. | `.grid.cols-3` of cards (`h3.card-title.caps`, `ul.bullets`, optional `p.aside`), then `.timeline` > `.stop` ("Label<br>two<i class="dot"></i>") ×4–7 |
| **rows** (`l-rows`, T5) | Cause → consequence; 2–4 single-line statements. Title only. | `img.ghost.mirror` (optional), `.rows` > `.row` > `span.row-tile` (icon) + `p.row-text` ("cause → `<b>`consequence`</b>`"), then `p.pull` |
| **mapping** (`l-mapping`, T2) | Where we've worked → where the client is. | `.map` > `.map-grid` > `.map-card` ×4 (`span.chip`, `span.map-arrows` with `#i-arrow-down` + `#i-arrow-up`, `span.chip`), then `p.map-caption` |
| **four-cards** (`l-four-cards`, T6) | Proof points; credentials; four parallel facts. Optional client callout below. | `.grid.cols-4` > `article.card.has-tile` > `span.tile` (icon or white logo) + optional `span.sev-band.beside.sev-*` + `h3.card-title.s` + `p.text`; then `.callout.sev-*` > `span.stripe` + `.client-mark` + `p.lead` + `p.text` |
| **stats** (`l-stats`) | 3–4 real numbers. | `.grid.cols-4` (or `cols-3`) > `.card.stat` > `span.stat-num` + `h3.card-title` + `p.text`; then `p.pull` |
| **timeline** (`l-timeline`) | A schedule: weeks, phases, a disclosure timeline. | `.tl` > `.tl-stop` > `p.tl-when` + `i.dot` + `h3.card-title.s` + `p.text`. 3–6 stops. |
| **phases** (`l-phases`, T7) | A phased plan with timing. | `.phases` > `.phase` > `.phase-head` (`span.phase-tag` + `span.phase-title` + `span.phase-tag`) + `ul.bullets` |
| **findings** (`l-findings`) | Results by severity; up to three findings. | `.tally` (`span.sev-*` > `i.sev-sq` + "N Level") then `.grid.cols-3` > `article.card.finding.sev-*` > `span.sev-band` + `.finding-body` (`p.finding-id`, `h3.finding-title`, `p.text`, `.tags` > `span.tag.s`) |
| **quote** (`l-quote`) | One real, approved quote. | `img.quote-mark` + `blockquote.quote-text` + `.quote-by` (`span.quote-name` + `span.quote-role`). No title. |
| **team** (`l-team`, T12) | Founder or speaker. | `img.bg.wheel.mirror.o60` + `h2.team-name` + `p.team-role` + `.team-creds` (two `<p>`). For several people use **four-cards** with name as card title, role as text. |
| **cta** (`l-cta`, T8) | Last slide before the appendix. | `img.bg.fill.o60` + `h2.cta-title` + `span.cta-btn` |
| **cover-talk** (`.cover`) | First slide of a talk, in place of the cover. | As the cover, with the event name typed in `span.cover-name` and the talk title in `h1.hero-title` (add `.long` for titles over about 17 characters a line); `p.tagline` = speaker · role |
| **speaker** (`l-team l-speaker`) | Second slide of a talk. | The team skeleton, plus `p.team-links` inside `.team-creds`: `span` > social-mark `svg` + handle |
| **contact** (`l-contact`) | Last slide of a talk; a briefing's alternative to the CTA. | `h2.title` + `p.sub` + `.body` > `.contacts` > `a.contact` ×2/4/6 > `span.contact-tile` (icon or social mark) + `span.contact-text` (`span.contact-name` + `span.contact-handle`) |
| **appendix-inventory** (`l-inventory`, T9) | Scope lists in four columns. | `p.eyebrow` ("Appendix A") + `h2.title`; `.grid.cols-4` > `article.card.has-tile` > `span.tile` + `h3.card-title.s.caps` + `ul.bullets.airy` |
| **appendix-bento** (`l-bento`, T10) | Five short text cards, 3 + 2, ragged right as designed. | `.bento` > `.grid` (`style="--cols: 495px 476px 404px"`) + `.grid` (`--cols: 417px 411px`), each > `article.card` (`h3.card-title.s` + `p.text`) |
| **appendix-findings-table** (`l-findings-table`) | Every finding, up to nine rows. | `.ftable` > `.tr.head` (6 cells, first empty) + `.tr.sev-*` > `i.stripe` + ID + severity word + title + area + status |

Order that works for a briefing: cover → agenda → dividers and content → proof (four-cards, stats) → engagement (timeline, phases) → findings → quote → team → CTA → appendices. The founder slide may also follow the agenda in a pitch. Talks and internal updates: see the recipes in §1.

Layout rules:
- **One idea per slide.** If a card needs more than four sentences, it is two slides.
- Cards in one row carry the same amount of text. Grids stretch to the tallest card.
- Keep the body above y 804. The export script warns when anything spills past the bottom rule.
- Appendix eyebrows run A, B, C… in order (the Figma file repeated "Appendix B").
- No new layouts by restyling. Combine these parts instead.

## 6. Imagery
Use only the curated rasters in `assets/images/`, by relative path (in a scaffolded copy, `assets/images/…`; see `imagery.md` for which raster suits which slot).

| Where | Image | How |
|---|---|---|
| Cover | `wheel-frieze-wide.png` | `.hero-raster`: mirrored (wheel on the right), 70%. Already set. |
| Team | `wheel-frieze-wide.png` | `img.bg.wheel.mirror.o60` |
| CTA | `courtyard-dark.png` (default); `temple-river.png`, `corridor-dark.png`, `procession-relief.png` also work | `img.bg.fill.o60` |
| Content ghost | `temple-facade-cutout.png` (add `.mirror`) or `pillar-cutout.png` | `img.ghost`, flush bottom-right; the cutouts are pre-faded to the Figma 20% look, so add no opacity |
| Quote mark | `pictograms/quote-dark.png` | `img.quote-mark` |

- Full-frame rasters at 60–70% belong on the cover, team and CTA slides only. A content slide gets at most one ghost, and only where the right side is empty (rows, divider).
- Type sits directly on the raster. No scrims, colour overlays, gradients or glows; legibility comes from the dark image.
- **Never** use the crowned-face sculpture (Figma image 4789, the site's "fold-1-dark-a") or any deity, shrine or religious symbol. Architecture and reliefs only.
- Need another image? Pick from `assets/images/`. Don't pull rasters from the web or from Figma.

## 7. Severity
| Level | Hex | Solid (stripe, legend square) | Band |
|---|---|---|---|
| Critical | `#650000` | `.sev-critical` | 30% under `#FAFAFA` bold caps |
| High | `#C00000` | `.sev-high` | 30% |
| Medium | `#FF9D00` | `.sev-medium` | 30% |
| Low | `#FFDE21` | `.sev-low` | 30% |
| Informational | `#7D7D7D` grey | `.sev-info` | 30% |

- Put the class on the element (`.card.finding.sev-high`, `.tr.sev-low`, `.callout.sev-critical`); the band, stripe and square pick up `--sev`.
- Severity colour means severity and nothing else: never text colour, never decoration, never a highlight for something important. The Figma deck's `#DE0000` border and red wash are retired; use a band or a stripe.
- Always say the level in words too (band text, table column).
- Subtitle line for findings slides: "Severity reflects Bluethroat Labs’ technical assessment." Where a bounty program rated it differently: "Bluethroat-assessed High".
- Disclosure: use generic IDs (EX-01) in templates. Never name a private protocol next to a confidential finding. Never show bounty amounts or pending, disputed, duplicate or rejected reports. A client's own findings go only in that client's deck.
- Keep the findings tally and the appendix table in step.

## 8. Icons and logos
- **Two kinds of glyph, and only two.**
  - **UI and slide glyphs are lucide, outline** (24 grid, round caps), from the sprite at the top of `deck.html`: `<svg class="icon"><use href="#i-layers"/></svg>`. Sizes: `.icon` 96 (card icons), `.m` 48 (row tiles), `.s` 32 (tiles), `.xs` 22 (small arrows). Stroke weights are set to match the designer's glyphs; don't change them.
  - **The four social marks are the filled exceptions**: Telegram, X and LinkedIn are the site's own filled glyphs, and Mail is the site's own two-stroke envelope. They're in the sprite as `i-telegram`, `i-x-logo`, `i-linkedin`, `i-mail`; each symbol carries its own fill or stroke, so use them without `.icon`: `<svg aria-hidden="true"><use href="#i-telegram"/></svg>` and size the svg. Use them only for those channels (contact slide, speaker handles), as drawn.
- To add a lucide icon: copy the symbol from `assets/icons/lucide.svg` (the common ones, ISC licence noted there) into the sprite, or paste a lucide SVG's inner elements into `<symbol id="i-NAME" viewBox="0 0 24 24">…</symbol>`. No Flaticon, no emoji, no other filled icons.
- As separate files, the social marks are `assets/icons/<name>.svg` (`currentColor`: inline them so they follow the text colour) plus `<name>-white.svg` and `<name>-black.svg` for `<img>` use. A `currentColor` SVG loaded through `<img>` renders black, invisible on the dark slide, so in an `<img>` use the `-white` file.
- The lockup comes from `#bt-lockup` (paths from `assets/logo/bluethroat-labs-lockup-white.svg`, `fill="currentColor"`). Never retype, recolour, stretch or rebuild it. The bird alone is `assets/logo/bluethroat-labs-bird-white.svg`.
- Partner and client logos: white SVG only, inside a `.tile` (max 44×32) or in place of `.client-mark` (about 28px tall). No partner brand colours.

## 9. Writing slides
The voice is a researcher's: plain, exact, sure of itself. The full rules are in `voice.md`; the slide-specific ones are here.
- **"We"** for the company. Never "I" in a company deck (the Figma deck slipped: "I've walked this road before").
- **Short declaratives, in pairs or threes.** "No reverts. No logs." "Different base layer. Same failure modes."
- **Quantified claims, current and true.** "46 confirmed vulnerabilities across TEE, consensus and wallet code." Use only numbers from `voice.md` §3 or the brief, and check every one before sending. No number is better than an invented one.
- **Name things precisely.** "under-constrained witnesses", "verifier-key update", "operator reimbursement". No vague "security solutions".
- **End on an aphorism** where it earns it: "The tool that watches the watchers." "False confidence is worse than no monitoring."
- **No hype.** No "cutting-edge", "world-class", "revolutionary", "seamless", no exclamation marks.
- **Sentence case in the source.** CSS capitalises slide titles, the cover and the CTA, as the designer does. It capitalises every word, so "of", "the" and "to" come out as "Of", "The", "To": write titles without them where you can ("Real findings, real protocols", not "Proof of capability"), or wrap a word in `<span class="as-typed">` (also for names like zkSync and dStack).
- **No eyebrow kickers** (mono caps "X • Y" above a title). The only eyebrow is "Appendix A/B/C".
- Real names only: no invented tools, clients or statistics. No tool numbers or version strings.
- Typography: `→` in cause → consequence rows (mono text, so the glyph is Geist Mono's), `·` between list items in one line, spaced en dash " – " only in the cover header, curly apostrophes (’). **No arrows in serif lines** (titles, cover, pull lines, quotes): Instrument Serif has no arrow glyph, so it falls back to a system font.
- Fit: title one line (about 45 characters); subtitle one line; card body 2–4 short sentences; bullets under about 50 characters; rows under about 80.

## 10. Export
**Script (recommended).** Node and a local Google Chrome (or Chromium):
```sh
node scripts/export.mjs acme-briefing.html              # PDF + one 1600×900 PNG per slide
node scripts/export.mjs acme-briefing.html --pdf        # PDF only
node scripts/export.mjs acme-briefing.html --png        # PNGs only
node scripts/bundle.mjs acme-briefing.html              # one self-contained HTML file for a team review
```
It runs a throwaway headless Chrome (it never touches your browser), waits for fonts and images, writes the files, and checks them: font fallback (a missing glyph shows up as a system font), overflow past the rules, and the page size. Scale, output folder and the rest are in `references/tooling.md`.

**Chrome by hand.** Open the HTML in Chrome → Print → Destination "Save as PDF", Margins "None", "Background graphics" on. The page size comes from the CSS (1600×900 px, 16.67×9.375 in). One slide per page.

**PDF** is what you send: exact, text stays selectable and searchable, and it presents full screen in Preview or Acrobat.

**Google Slides / Keynote / PowerPoint**, when a client or event needs their format:
- Export PNGs with `--scale=2`.
- Google Slides: File → Page setup → Widescreen 16:9. For each slide, Slide → Change background → Choose image → the PNG. The image fills the slide exactly.
- Keynote: new presentation, Wide (16:9). For each slide, Format → Background → Image Fill → the PNG (or drag the PNG in and fit it to the slide).
- PowerPoint: Design → Slide Size → Widescreen; Format Background → Picture fill.
- Trade-off: image slides are pixel-exact but the text can't be edited, searched or read by screen readers. Make changes in the HTML and re-export; don't patch slides in the other app. Add speaker notes there if needed.

## 11. Pre-send checklist
- [ ] `--deck-name` is set; the cover header and every footer read right.
- [ ] Every slide after the cover has a number, in order (re-check after moving slides).
- [ ] Titles sit on one line, no orphaned last word; capitalised names look right (`.as-typed` where needed).
- [ ] Nothing runs past the bottom rule (the export script warns); no text overlaps a raster's bright area.
- [ ] Voice: "we", short, no hype, no eyebrows, no versions or tool numbers, real names.
- [ ] Every number is true today; every quote is verbatim and approved.
- [ ] Severity: words plus colour, colour only for severity, tally matches the table, disclosure rules kept.
- [ ] Imagery: curated files only, raster slides limited to cover/team/CTA, at most one ghost per content slide, no face or deity images.
- [ ] Appendices lettered A, B, C in order.
- [ ] Every `FACT:` sample checked against `voice.md` §3 or removed; no number, quote or credential that isn't public or confirmed.
- [ ] No arrows in serif lines; `pdffonts` lists only GeistMono and InstrumentSerif (the export checks this).
- [ ] Talk decks: the cover headline fits its two lines; the header row shows the event; the contact slide's handles are real.
- [ ] PDF has one page per slide: `pdfinfo` shows the slide count and a **1200 × 675.12 pt** page (accept ±0.5; Chrome rounds 900px to 675.12pt). Flip through it once before sending.

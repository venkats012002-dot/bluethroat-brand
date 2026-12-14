---
name: bluethroat-brand
description: Make anything on-brand for Bluethroat Labs, the security research firm behind bluethroatlabs.com. It covers web pages (landing, product or tool pages, Reveries articles, docs), slide decks and pitch or briefing slides, security reports, audit write-ups and advisories as A4 PDFs, one-pagers and posters, flowcharts and architecture diagrams, social graphics (OG images, X and LinkedIn banners, posts, Reveries covers, Google Form headers) and raster-style imagery. Use this skill whenever the request mentions Bluethroat, Bluethroat Labs, BTL, Reveries, the TEE Security Handbook, BlueSkills, BlueMask, BluePaper, BlueExif, BlueGate, BlueTriager or the bluethroat CLI. Also use it when someone on the Bluethroat team asks for anything "on-brand", "in our style", "like our site" or "like our deck", even if they never say the word brand.
---

# Bluethroat Labs brand

This skill holds the brand system, ready-made templates and export scripts. With it, anyone on the team can make pages, decks, reports and other assets that look like the designer made them, without pulling the designer in for small things.

The look in one breath:
- near-black ground and greys, with **white as the only accent**;
- **Instrument Serif** for display and **Geist Mono** for everything else;
- **square cells on 1px rules**, with crop-mark frames on every page-sized format;
- carved Indian temple stone rendered as a **vertical-line raster** with Devanagari letters drifting in the shadows;
- a dry, exact, researcher's voice.

## The rules that matter most

Most of the brand comes from these. Each one explains a failure people actually make.

1. **Monochrome, white accent.** Use only the grey ramp in `assets/css/tokens.css`. Any added colour (blue, teal, gradients) instantly reads as off-brand. The bluethroat name doesn't make the UI blue.
2. **Severity colours mean severity, nothing else:** Critical #650000, High #C00000, Medium #FF9D00, Low #FFDE21, Informational grey. Always put the word beside the colour. If one is used decoratively, readers think something is critical.
3. **Serif for display only.** Instrument Serif is for hero lines, page and slide titles, big numbers and pull lines. All UI, body, and article and report headings are Geist Mono.
4. **Square corners, 1px rules, shared lines.** Radius is 0. Neighbouring cells share one rule (#2E2E2E dark, #A9A9A9 light). Shadows, glows and rounded cards make it look like a generic SaaS template.
5. **One label per section, in the section bar.** No eyebrow kickers above headlines, no "X • Y" ALL-CAPS strips, no rule after a label. The designer calls these AI-slop tells.
6. **Real names, real facts, nothing invented.** Use real tools (TEE Security Handbook, BlueSkills, BlueMask, BluePaper, BlueExif, BlueGate, BlueTriager, the `bluethroat` CLI) with their real URLs, real handles and the public numbers in `voice.md` §3. No invented tools, features, stats, customers or quotes, no tool numbers, no version strings. In client work, never invent code, line numbers, commits, test results, dates or links: ask, or write around the gap (`voice.md` §4).
7. **Heritage, not religion.** Imagery is architecture, carving and everyday scenes, never deities or shrines. Use the curated rasters in `assets/images/`, or make new ones with `scripts/raster.py`. This is internal guidance, so never print it as copy.
8. **The logo has four official forms:** the lockup or the bird alone, white on dark or black on light. Never recolour, outline, stack or re-type it.
9. **Hovers are instant inversions, and only where a mouse exists.** On phones, show only states that work.
10. **Match the live site.** For web work, bluethroatlabs.com is the reference. When this skill and the site disagree, the site wins and the skill should be updated.

## What to read for each job

Read `references/foundations.md` once per session for logo, colour, type and layout. Read `references/voice.md` before writing any copy. Then open the guide for the format:

| Request | Guide | Start with |
|---|---|---|
| The company landing page, a section or component, Next.js/Tailwind work in the site repo | `references/web.md` | `new.mjs page` |
| A page about **one tool or product** (including "a landing page for BlueMask") | `references/web.md` | `new.mjs product` |
| Reveries article or blog post page, docs page | `references/web.md` (Article, Docs) | `new.mjs article` |
| Slide deck: client briefing, conference or meetup talk, internal update | `references/decks.md` (recipes in §1) | `new.mjs deck` |
| **One finding** for one client: an advisory, a finding write-up | `references/reports.md` | `new.mjs advisory` |
| A security review or audit with **several findings**, any multi-page A4 PDF | `references/reports.md` | `new.mjs report` |
| One-pager, event poster, handout | `references/posters.md` | `new.mjs one-pager` |
| Flowchart, process or architecture diagram | `references/flowcharts.md` | `new.mjs flowchart` (or `templates/flowchart/mermaid-theme.md` for docs) |
| OG image, X or LinkedIn banner, social post, Google Form header, Reveries cover | `references/social.md` | `new.mjs og-default`, `og-title`, `x-header`, `linkedin-banner`, `post-square`, `post-portrait`, `gform-header`, `reveries-cover` |
| Turning a photo into the brand raster, choosing imagery | `references/imagery.md` | `scripts/raster.py` (or `tools/raster/index.html` in a browser), `assets/images/` |
| Setting up, exporting, checking, bundling | `references/tooling.md` | `scripts/new.mjs`, `export.mjs`, `bundle.mjs` |
| Final check before anything ships | `references/checklist.md` | |

The same system, browsable for people with live examples and expandable detail pages, is the design-system guide at `guide/index.html` in this skill folder. Point teammates there.

## How to work

1. **Scaffold a copy outside the skill; never edit inside it.** One command copies the template, its CSS and JS, and only the fonts and images it uses, with every path rewritten, so the copy opens straight from disk:
   ```bash
   node scripts/new.mjs <kind> <dest-dir>     # kinds: page, product, article, deck, report, advisory, one-pager, flowchart,
                                              # og-default, og-title, x-header, linkedin-banner, post-square, post-portrait,
                                              # gform-header, reveries-cover
   ```
   Put `<dest-dir>` in the user's working directory. The skill's templates stay clean for the next person. `references/tooling.md` has the details.
2. **Fill the content.** Every place to change is marked `<!-- EDIT: … -->`; samples that look real are marked `<!-- FACT: … -->` (check each against `voice.md` §3). Layouts are marked `<!-- LAYOUT: … -->`: duplicate or delete whole blocks rather than inventing new structures. Write copy with `voice.md`, and reuse approved lines first.
3. **Stay inside the system.** If the brief doesn't match the template's blocks, map each section to the nearest block and its variants (`web.md` §6). If you need something no template has, build it from existing pieces: a ruled cell, a section bar, a mono label, a serif display line, a raster band. Don't invent new colours, radii, shadows or fonts. If something truly new is needed (a new logo form, a new sub-brand mark, a new image subject), say so and suggest asking the designer.
4. **Export, check and look.**
   ```bash
   node scripts/export.mjs <file.html> [--pdf] [--png] [--theme both] [--widths 1440,1024,768,390]
   ```
   It renders with a local headless Chrome and checks font fallback, overflow and page size: PDFs and per-slide or per-page PNGs for decks and documents, exact-size PNGs for social pieces and diagrams, and full-page shots at four widths in both themes for web pages (decks are dark only). Then open the output and look: alignment, clipped text, doubled rules.
5. **Run the checklist** in `references/checklist.md` and the format's own, then hand over.
   - Send PDFs and PNGs as exported (social at 2× where noted).
   - Team reviews happen as **one self-contained HTML file**: `node scripts/bundle.mjs <file.html>`.

## What's in this skill

```
SKILL.md
references/   foundations · voice · web · decks · reports · posters · flowcharts · social · imagery · tooling · checklist
assets/
  css/        tokens.css (every token, dark default + light) · components.css (web UI kit)
  js/         theme.js · menu.js · scramble.js (optional nav letter scramble)
  fonts/      instrument-serif.woff2 · instrument-serif-italic.ttf · geist-mono.woff2 (all OFL; arrows are in Geist Mono only)
  logo/       lockup + bird, white + black, SVG + PNG · favicon.svg
  icons/      telegram · mail · x · linkedin (currentColor, plus -white / -black for <img>) · lucide.svg (the lucide glyphs in use)
  images/     curated rasters (temple towers, elephant frieze, wheel frieze, courtyard, river, halls, cut-outs) · pictograms/
templates/    web/ · deck/ · report/ (report + advisory) · poster/ · flowchart/ · social/
scripts/      new.mjs (scaffold a copy) · export.mjs (export + checks) · bundle.mjs (one-file review copy) · raster.py (photo → brand raster)
tools/raster/ index.html, the same raster as a browser tool for people (drop a photo, export a PNG)
guide/        index.html, the design-system guide for people (open in a browser)
```

## Open questions to raise, not guess

- **Informational severity** is grey (#7D7D7D) by our decision. The designer hasn't confirmed it.
- **Report body size:** the Figma used 12pt on 24pt leading. The template uses 10.5pt on 18pt for readability. Revert it if the designer prefers.
- **BlueTriager's** final name and logo aren't settled. Don't put the old tick mark on anything public.
- **Clear space** around the logo is a working rule (0.5× the bird height), not a designer rule.

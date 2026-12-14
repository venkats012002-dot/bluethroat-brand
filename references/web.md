# Web pages

Read this before building any web page, section or component for Bluethroat Labs. The kit copies bluethroatlabs.com (production, audited 2026-12-13). Where the site has no equivalent, it follows the designer's Figma. Read `foundations.md` and `voice.md` first.

**Contents**
1. Start here: files, load order, meta, themes, JS
2. The page frame and its rules
3. Breakpoints
4. Text colour by context
5. Components: classes and snippets (nav capacity, grid variants)
6. When the brief's sections don't match the template
7. Hover, motion and focus
8. Imagery: placement and opacity
9. What people get wrong
10. Production: Next.js and Tailwind v4
11. Checking a page: widths, themes, scripted scrolling
12. Open points

---

## 1. Start here

- **Templates** (`templates/web/`). Pick by what the page is about, not by the word "landing":
  - `page.html`: the company landing (strip, nav, hero, work cards, findings, Reveries rows, FAQ, CTA, footer);
  - `product.html`: **any page about one tool or product**, including "a landing page for BlueMask" (product hero, steps, a switch, FAQ, early-access CTA);
  - `article.html`: a Reveries post or a docs page (cover, mono headings, all prose elements).
- **Start a working copy outside the skill**, never edit a template in place:
  ```bash
  node scripts/new.mjs product ~/work/bluemask --name index     # or: page, article
  ```
  It copies the template, `tokens.css`, `components.css`, the JS and only the fonts and images the page uses, with every path rewritten (`references/tooling.md`). Then fill every `<!-- EDIT: … -->`, check every `<!-- FACT: … -->`, and duplicate or delete whole `<!-- LAYOUT: … -->` blocks. Don't invent new structures (§6 says what to do when the brief doesn't fit).
- **Load order** (paths as in the template; a scaffolded copy has them under `assets/`):
  ```html
  <html lang="en" class="dark">
  <link rel="stylesheet" href="../../assets/css/tokens.css">
  <link rel="stylesheet" href="../../assets/css/components.css">
  <script src="../../assets/js/theme.js"></script>          <!-- in <head>, not deferred -->
  <script src="../../assets/js/menu.js" defer></script>
  <script src="../../assets/js/scramble.js" defer></script>  <!-- optional -->
  ```
- **Icons and logos come from one inline sprite** at the end of each template (`<!-- SPRITE:start -->`). Use them with `<svg class="bt-i"><use href="#i-arrow-up-right"/></svg>`. Ids: `bt-lockup` (needs `viewBox="0 0 198 32"`), `bt-bird`, `i-telegram`, `i-mail`, `i-x`, `i-linkedin`, plus lucide `i-arrow-up-right`, `i-arrow-left`, `i-arrow-right`, `i-chevron-left`, `-right`, `-down`, `i-plus`, `i-minus`, `i-search`, `i-sun`, `i-moon`, `i-copy`, `i-close`, `i-close-bold`, `i-info`, `i-copyright`, `i-lock`, `i-list`. If you move a component to another page, bring the sprite.
  - **The rule:** UI glyphs are lucide outline; the four social marks (Telegram, X, LinkedIn filled; Mail the site's two-stroke envelope) are the only exceptions, and only for those channels. More lucide glyphs are in `assets/icons/lucide.svg` (copy a `<symbol>` into the page's sprite; ISC licence noted in the file).
  - The standalone social marks are `assets/icons/<name>.svg` (`currentColor`: inline them to follow the theme) and `<name>-white.svg` / `<name>-black.svg` for `<img>` use. A `currentColor` SVG in an `<img>` renders black, so on dark grounds use `-white`.
- **Head and link previews.** Every template's `<head>` has the title (`Page | Bluethroat Labs`; the home page is just "Bluethroat Labs"), the description, the favicon and `og:` / `twitter:` meta with `EDIT` notes.
  - `og:image` and `twitter:image` must be **absolute** `https://` URLs of an uploaded 1200×630 PNG. Crawlers can't read a relative path or a file on disk.
  - Make the image from the social templates (`node scripts/new.mjs og-title <dest-dir>` for a titled preview, `og-default` for the plain one; `social.md`), export it, upload it, paste its URL. Until then, keep the site default `https://bluethroatlabs.com/og-image.png`.
  - A Reveries post uses its own cover as `og:image` and `og:type` `article`. `twitter:card` is `summary_large_image`.
  - `og:url` is the page's real address. If you don't have it, it stays a placeholder (`#TO-CONFIRM-page-url`; `voice.md` §4).
- **Themes.** Dark is the default, even for users whose OS is set to light. `theme.js` matches the live site: localStorage key `theme`, class `dark` / `light` on `<html>`, `color-scheme` set, no transitions during the switch. Any `[data-bt-theme-toggle]` toggles it. Because it ignores the OS setting, a screenshot tool's "light" (`prefers-color-scheme`) still renders dark: see §11 to check light mode.
  - Put `data-theme="dark"` on a block to keep it dark on a light page (the product hero does this).
  - Theme-swapped images use `.bt-only-dark` / `.bt-only-light`. Both are `display: block`.
- **JS is an enhancement.** Without it:
  - the menu, FAQ, findings and switch still work (native `<details>` and radios);
  - the theme stays dark and its toggle hides;
  - the strip can't be closed; COPY hides;
  - nav links show plain text at the same width.
  - `menu.js` also handles the strip close, code COPY and the docs nav.

## 2. The page frame and its rules

- **One column with its own side rules.** `.bt-frame` is 1280 wide including its 1px rules, so content is 1278 (x 81 on a 1440 window). It's 1536 at ≥1536, and full width on phones. Between 640 and 1279 it steps like Tailwind's `container`: 640 / 768 / 1024.
- Nav, sections and footer draw only their **top and bottom** rules. Never put side rules on a section.
- **Each cell draws one side.** Use `border-right` between cells, `border-top` on a card foot and `border-left` on an icon cell. The parent draws the outer frame. Utilities: `.bt-rt .bt-rb .bt-rl .bt-rr .bt-ry .bt-rx`.
- **Never let two rules touch.** When content ends on its own rule (card grid, rows, FAQ), add an empty spacer before the section's closing rule: `<div class="bt-gap--64"></div>`. That gives the live "rule, gap, rule" rhythm.
- **Sections are 72 apart (48 on phones).** `.bt-section` = `margin-top` + `border-bottom`. Inside, the bar comes first, then the intro (24 below, 48 inset), then content.
- **Spacing steps:** 72 (rows, cells, section gap), 48 (cell padding), 64, 32, 24, 16. On phones the padding is 16/24, except work cards, which keep 48 as live.
- The strip sits outside the frame, full bleed. `.bt-strip + .bt-frame` drops the frame's top padding from 48 to 32, so the nav lands at y 72.

## 3. Breakpoints

| Width | What changes |
|---|---|
| < 640 | Frame full width; hero 60px; strip 56 tall below 520, phone line, close 49 |
| 640 | Frame 640; hero 80px; footer band 320 |
| 761 | Strip gets the action cell (logo column 128) |
| **768** | **Type steps**: bar labels 20 → 24, intros 16 → 18, article h1 20 → 32, h2 20 → 24; finding rows go to 4 columns; Reveries rows go horizontal; section gap 48 → 72 |
| **1024** | **Nav switches** from logo + hamburger (50 tall) to cells (74); 3-column grids; hero 120px; footer becomes one row; docs sidebar appears; strip columns align with the nav (247 / 1fr / 185 / 72) |
| 1280 / 1536 | Frame 1280 / 1536; docs TOC column at ≥1280 |

Hovers exist only under `@media (hover:hover)`.

## 4. Text colour by context

Body copy uses five greys depending on where it sits. Light mode is **not a mirror**.

| Context | Dark | Light | Token / class |
|---|---|---|---|
| Headlines, nav, strong, post titles | #FAFAFA | #0A0A0A | `--bt-ink` |
| Serif on imagery (hero, page header) | #F2F2F2 | #F2F2F2 | `--bt-ink-display` |
| Card titles, FAQ questions, lead copy | #E6E6E6 | #292929 | `--bt-ink-title` |
| Article body, lists, table cells | #CACACA | #454545 | `--bt-ink-body` |
| Section intros, finding descriptions | #A9A9A9 | #454545 | `--bt-ink-intro` |
| Card body, team role, step text | #8F8F8F | #666666 | `--bt-ink-card` |
| Post meta (category • date) | #CACACA | #777777 | `--btc-meta` |
| Article meta, byline | #A9A9A9 | #7D7D7D | `--btc-byline` |
| Chips | #7D7D7D on #191919 | #2E2E2E | `--bt-ink-chip` |
| Muted UI: inactive tabs, placeholders | #A1A1A1 | #737373 | `--bt-ink-ui` |
| Nav and footer links at rest | foreground 70% | foreground 70% | `--bt-nav-rest` |
| Counters, step letters | #454545 | #666666 | `--bt-ink-faint` |

Rules are #2E2E2E / #A9A9A9. Panels are #191919 / #F2F2F2, except the hero and page header, which stay #191919.

## 5. Components

Every class starts with `bt-`. These snippets are minimal; the templates have the full markup.

**Strip** (optional, inverted against the page). Tag or logo | one line (≤72 characters; a phone line ≤41) | action | ×.
```html
<div class="bt-strip"><div class="bt-strip__inner">
  <a class="bt-strip__link" href="…">
    <span class="bt-strip__cell bt-strip__tag">The Tally</span>   <!-- or .bt-strip__logo with an <img> -->
    <span class="bt-strip__cell bt-strip__text"><span class="bt-strip__long">…</span>
      <span class="bt-strip__short">… <span class="bt-strip__nowrap">word.<svg class="bt-i"><use href="#i-arrow-up-right"/></svg></span></span></span>
    <span class="bt-strip__cell bt-strip__action">See Findings<svg class="bt-i"><use href="#i-arrow-up-right"/></svg></span>
  </a>
  <button class="bt-strip__close" data-bt-strip-close aria-label="Close announcements">…i-close-bold…</button>
</div></div>
```
The short line swaps in by container query when the text cell is ≤600 wide (phones and 768–1024). The kit ships the strip static. The live strip rotates items with a 1.6s scan wipe; that lives in production code.

**Nav.** `.bt-nav > .bt-nav__row`: `.bt-nav__logo` (lockup ≥1024, bird 24 below) · `.bt-nav__links` with `a.bt-nav__link[data-scramble]` (`aria-current="page"` = bold) · `a.bt-nav__cta` (Talk to Us) · `a.bt-nav__tg`. Phone menu:
```html
<details class="bt-nav__menu" data-bt-menu>
  <summary class="bt-nav__burger" aria-label="Open menu"><span class="bt-nav__bar"></span>×3</summary>
  <div class="bt-menu"><a class="bt-menu__link">…</a>
    <div class="bt-menu__row"><a class="bt-menu__cta">Talk to Us</a><a class="bt-menu__tg">…</a></div></div>
</details>
```

**Nav capacity.** At ≥1024 the row is logo cell (247) | links cell | CTA cell | Telegram cell (72), inside the frame (1022 wide at 1024, 1278 at 1280). The links cell has 32px padding each side, links are 18px mono (10.8px a character) with 40px between them, and the CTA cell is its label (12px a character at 20px) plus 64.

| Frame | CTA "Talk to Us" (cell 185) | CTA "Request Access" (cell 233) |
|---|---|---|
| 1024 | links get **453px**: 3 links ≤ about 34 characters in all, or 4 ≤ about 30 | **405px**: 3 links ≤ about 30 characters, or 4 ≤ about 26 |
| 1280 | **709px**: 3 links ≤ about 58 characters, 4 ≤ about 54, 5 ≤ about 50 | **661px**: 3 ≤ about 53, 4 ≤ about 50 |

Check: characters × 10.8 + 40 × (links − 1) ≤ the budget. When the links don't fit at 1024:
- keep the two or three most important on desktop and give the rest `class="bt-nav__link bt-nav__link--xl"`: hidden from 1024 to 1279, shown from 1280;
- every link, including those, also goes in the phone menu (`.bt-menu`), which takes over below 1024;
- shorten labels before dropping links ("How it works", "Privacy", "FAQ"), and keep the CTA label as approved.
The live site's three links (Reveries · Tools & Research · Join Us, 31 characters) use 415 of the 453px.

**Home hero.** `.bt-hero` > `img.bt-hero__img` (temple-towers-dark, .5) + `.bt-hero__stage` > `h1.bt-hero__title` with two `<span>`s (the second right-aligned; CSS capitalises) + `.bt-hero__intro` (solid #191919 box, flush bottom-left, max 950). `a.bt-hero__cta` shows below 1024 only.

**Product hero.** `section.bt-phero[data-theme=dark]` > `img.bt-phero__img` + `.bt-phero__body` (`h1.bt-phero__title` serif 60, `p.bt-phero__sub`) + `a.bt-phero__cta.bt-cellcta.bt-cellcta--filled` (227 wide bottom-right; full width at the foot on phones).
- The raster shows at **70% on black**. `.bt-phero__img` applies .7 to an opaque raster; `corridor-dark.png` already carries 70% in its alpha, so it takes `.bt-phero__img--prefaded` (opacity 1). Never both.
- The dark fade under the copy (`.bt-phero::after`) is the designer's, from the signed-off BlueTriager hero, and is the **one gradient in the brand**. Keep it; never add another.
- The title is the product's one-sentence tagline (`voice.md` §6), not a 2–4 word slogan: that's the home hero.

**Page header** (Reveries style: no subheading, one optional button):
```html
<header class="bt-pagehead"><img class="bt-pagehead__img" src="…/wheel-frieze-band.png" alt="">
  <h1 class="bt-pagehead__title">Reveries</h1><a class="bt-pagehead__action bt-btn bt-btn--primary">…</a></header>
```

**Section bar + intro**:
```html
<section class="bt-section">
  <div class="bt-bar"><h2 class="bt-bar__title">Our work</h2>
    <div class="bt-bar__img" aria-hidden="true"><img class="bt-only-dark" src="…/frieze-elephants-dark.png" alt="">
      <img class="bt-only-light" src="…/frieze-elephants-light.png" alt=""></div>
    <!-- optional: <button class="bt-bar__aside"><svg class="bt-i"><use href="#i-info"/></svg></button> --></div>
  <div class="bt-intro"><p>…</p></div>
```
Also: `.bt-lead` (a section's main statement, 20/32.5), `.bt-copy` (plain copy without padding), `.bt-pull` / `--lg` (serif pull line 28 / 32), `.bt-subdisplay` (serif 32, "All findings"), and spacers `.bt-gap` (48), `--64`, `--72`.

**Buttons** (40 tall, 16/24 600, no arrows): `a.bt-btn.bt-btn--primary`, `a.bt-btn.bt-btn--secondary` (the rule is drawn inside, so a pair lines up; the live 42/40 bug is fixed). Group them in `.bt-btns`.

**Block-cell CTA** (72 tall, 20/28 600): `a.bt-cellcta` (ghost) or `.bt-cellcta--filled`. The parent supplies the rule. Variants:
- `.bt-morebar > .bt-cellcta`: a right-aligned row; `--third` makes it a 1/3 cell ("I want access");
- `.bt-viewall > a`: the middle third of a 72 row.

**Cells:** `.bt-iconcell` (72; `--68`, `--48`) and `.bt-arrowcell` (72 with a 60px arrow; inverts on hover). Text link: `a.bt-arrowlink` ("Read the analysis" + 16px ↗).

**Work cards** (three per row at ≥1024, stacked with 48 gaps below):
```html
<div class="bt-cards"><article class="bt-card">
  <div class="bt-card__body"><img class="bt-card__icon bt-picto" src="…/pictograms/bug.png" alt="">
    <h3 class="bt-card__title">…</h3><p class="bt-card__text">…</p></div>
  <a class="bt-card__foot bt-cellcta">…</a></article>…</div>
```
Pictograms: `.bt-picto` (50% in dark, inverted to dark lines in light); add `--dark-lines` for `handbook.png`. **Steps:** `ol.bt-steps > li.bt-step` (`.bt-step__n` serif "a.", `__title`, `__text`).

**Grid variants.** Cards and steps are 3-up by default (from 1024). For two or four of a thing, add a modifier; nothing else changes (same cells, rules, padding, type):

| Class | Phones | 768–1279 | ≥1280 | Use with |
|---|---|---|---|---|
| `.bt-cards` / `.bt-steps` (default) | 1 column | 1 column (3-up from 1024) | 3 up | 3 items |
| `.bt-cards--2` / `.bt-steps--2` | 1 column | 2 up | 2 up | 2 or 4 items |
| `.bt-cards--4` / `.bt-steps--4` | 1 column | 2 × 2 | 4 up (cell padding 48/32) | 4 or 8 items |

```html
<div class="bt-cards bt-cards--4"> …four article.bt-card… </div>
<ol class="bt-steps bt-steps--4"> …four li.bt-step… </ol>
```
4-up waits for 1280 because at 1024 a quarter-width cell holds only about 16 characters a line. In grid mode the container draws the top rule and each cell its bottom and right rules, so rows never double a line; close the section with the usual `.bt-gap--64` (`.bt-rt` after steps). Keep items in a row the same length.

**Reveries rows**:
```html
<div class="bt-rows"><a class="bt-row" href="…"><div class="bt-row__main"><img class="bt-row__thumb" src="…" alt="">
  <div><h3 class="bt-row__title">…</h3><p class="bt-meta"><span>General</span><span class="bt-meta__dot">•</span><time>…</time></p></div></div>
  <span class="bt-row__arrow bt-arrowcell" aria-hidden="true">…i-arrow-up-right…</span></a></div>
```

**Findings.** Severity is one class, `bt-sev--critical | high | medium | low | info`, on the row, card or legend item. Colour never goes on text.
- `.bt-pow` = `.bt-pow__stats` (560 at ≥1024) + `.bt-pow__card`.
- `.bt-score`: the live drafting grid and exploded bird (copy the SVG from `page.html`), `p.bt-score__count` (serif, scales with the card), `.bt-score__legend.bt-legend`.
- Legend: `<span class="bt-legend__item bt-sev--high"><span class="bt-legend__sq"></span>18 High</span>`.
- Featured card: `article.bt-fcard.bt-sev--critical` > `p.bt-sevband` (30% dark / 80% light, #FAFAFA caps) + `.bt-fcard__body` (`__id`, `h3.__title` serif, `__text`) + `a.bt-fcard__open.bt-arrowcell`.
- Rows:
```html
<div class="bt-findings"><details class="bt-finding bt-sev--high">
  <summary class="bt-finding__head"><span class="bt-finding__logo"><img …></span>
    <span class="bt-finding__title">…</span>
    <span class="bt-finding__toggle"><svg class="bt-i bt-i--plus">…</svg><svg class="bt-i bt-i--minus">…</svg></span></summary>
  <div class="bt-finding__body"><p class="bt-finding__desc">…</p>
    <div class="bt-chips"><span class="bt-chip">…</span></div><a class="bt-arrowlink">Read the analysis…</a></div>
</details></div>
```
Confidential rows get `<svg class="bt-i"><use href="#i-lock"/></svg>` in the logo cell and the locked copy from `voice.md` §7.

**Tabs** (joined cells; the active one is inverted): `nav.bt-tabs > a.bt-tab[aria-current]`. **Segmented switch** (radios, no JS needed, up to 3):
```html
<div class="bt-switchset"><input class="bt-switchset__input" type="radio" name="x" id="x1" checked>
  <input class="bt-switchset__input" type="radio" name="x" id="x2">
  <div class="bt-switch"><label class="bt-switch__opt" for="x1">…</label><label class="bt-switch__opt" for="x2">…</label></div>
  <div class="bt-switchset__panels"><div class="bt-switchset__panel">…</div><div class="bt-switchset__panel">…</div></div></div>
```

**FAQ**: `.bt-faq > details.bt-faq__item > summary.bt-faq__q` (`span.bt-faq__text` + `span.bt-faq__icon` with plus / minus) + `.bt-faq__a`. Rows are 72; the icon column's rule runs beside the open answer. Answers are one or two plain sentences.

**CTA box**: `section.bt-section.bt-cta` > four `span.bt-cta__mark` + `.bt-cta__box` > `img.bt-cta__img` (temple-river) + `h2.bt-cta__title` + `p.bt-cta__text` + `.bt-btns`. Use `.bt-cta--serif` for a product's "Early access" (serif 48). Use `.bt-cta--flush` to butt it against the previous section's rule, as the live home does.

**Testimonial**: `figure.bt-quote` > `img.bt-quote__mark` (quote-dark / quote-light) + `blockquote.bt-quote__text` + `figcaption.bt-quote__author` (`.bt-quote__who` > `img.bt-quote__avatar` + name and role; `.bt-quote__org` logo). The avatar is the only circle in the UI.

**Team card**: `.bt-teamgrid > article.bt-team` > `.bt-team__photo` (square raster portrait + `.bt-team__links` with 72 icon cells) + `h3.bt-team__name` + `p.bt-team__role` ("Founder • ex-…").

**Article**: `.bt-cover > img` (400 / 226), then `article.bt-article` > `header.bt-article__meta` (`.bt-meta`, `.bt-article__series`, `h1.bt-article__title` **mono**, `.bt-article__byline`) + `.bt-prose`.
- The prose styles `p`, `strong`, `a`, inline `code`, `h2`–`h4` (mono 700, tight), `ul` (square markers, drawn in CSS), `ol` (decimal, then alpha, then roman), `blockquote` (8px bar), `hr`, and `figure` + `figcaption` ("[Fig.1] …").
- Tables go in `div.bt-table`.
- Code: `.bt-code` > `.bt-code__head` (`.bt-code__dots` with three `<i>`, `button.bt-code__copy[data-bt-copy]`) + `pre > code`. Token spans: `.tok-c .tok-k .tok-s .tok-f .tok-t .tok-n` (the live GitHub palettes).

**Docs** (a separate full-bleed shell: no strip, no frame):
```html
<header class="bt-docs-nav"><a class="bt-docs-nav__brand">…lockup…</a><nav class="bt-docs-nav__links">…</nav>
  <div class="bt-docs-nav__end"><button class="bt-iconcell bt-theme-toggle" data-bt-theme-toggle>…</button></div></header>
<div class="bt-docs"><aside class="bt-docs__aside"><details class="bt-docs__nav" data-bt-docs-nav open><summary>Contents</summary>
    <label class="bt-docs__search">…<input placeholder="Quick Search"></label>
    <ul class="bt-docs__list"><li><a class="bt-docs__item" aria-current="page">…</a></li>…</ul></details></aside>
  <main class="bt-docs__main"><nav class="bt-crumbs"><a>Home</a><span>&gt;</span><span aria-current="page">…</span></nav>
    <div class="bt-docs__cover"><img …></div>
    <div class="bt-docs__body bt-docs__body--toc"><article class="bt-docs__content"><h1 class="bt-docs__title">…</h1><div class="bt-prose">…</div></article>
      <nav class="bt-toc"><p class="bt-toc__label">…i-list… Contents</p><ul><li><a aria-current="true">…</a></li></ul></nav></div>
    <nav class="bt-pager"><a class="bt-pager__card">…</a><a class="bt-pager__card bt-pager__card--next">…</a></nav></main></div>
<footer class="bt-footer bt-footer--compact">…</footer>
```
Docs headings can take a `#` anchor (`a.bt-anchor`). No version badge: the designer removed version strings everywhere.

**Footer**: `.bt-footer` > `.bt-footer__row` (`a.bt-footer__logo` with lockup and bird, `.bt-footer__links > a.bt-footer__link[data-scramble]`, `.bt-footer__icons` with `button.bt-footer__icon.bt-theme-toggle` and mail / X / LinkedIn) + `.bt-footer__band` (dark / light frieze) + `p.bt-footer__copy`. `--compact` drops the links and the band.

**Scramble**: add `data-scramble` to any nav or footer link. The CSS keeps every letter in a 1ch cell, so the width is identical with or without JS.

## 6. When the brief's sections don't match the template

Briefs rarely list the template's sections in its order. Map each section to the nearest existing block, then use that block's variants. Never invent a new visual language: no new cards, colours, radii, icon styles or type sizes.

| The brief asks for | Use |
|---|---|
| "How it works", a process, 2–4 stages | Steps (`.bt-steps`, `--2`, `--4`) |
| Features, capabilities, "what it does / redacts / checks" | Cards (`.bt-cards`, `--2`, `--4`); without pictograms if you have none, never with invented icons |
| Two modes, two audiences, before / after | The segmented switch, one panel per side (labels are the real mode names; if one has no name, ask) |
| A single strong statement | `.bt-lead`, or a `.bt-pull` serif line inside a section |
| Privacy, security or limits copy | An intro paragraph plus cards or FAQ items. Quote the tool's own published limit (`voice.md` §2) |
| Questions | FAQ |
| A list of items with links | Reveries rows |
| Numbers | The scorecard legend or a `.bt-lead` with the number in it; only public numbers (`voice.md` §3) |
| One action at the end | The CTA box, or a `.bt-morebar` cell ("Try BlueMask") |

Rules that hold whatever the mapping:
- **Keep a section bar on every section.** It's the only label; the intro sits under it.
- Order follows the brief; the hero comes first and the footer last.
- Drop template blocks the brief doesn't need (the early-access CTA on a tool that's already public, the switch on a single-mode tool) rather than filling them with invented copy.
- Copy only facts from the brief and `voice.md`. A link you don't have yet is `#TO-CONFIRM-…`.
- If a section truly fits no block, build it from the parts (a ruled cell, a section bar, a mono label, a serif line) and say so when you hand it over, so the designer can review it.

## 7. Hover, motion and focus

- **Hovers are instant inversions** (no transition): bg goes to the foreground, text to the background. That covers the nav CTA, block cells, card feet, rows, tabs, the View all bar, icon cells and buttons. Rows and cards take the #191919 / #F2F2F2 fill; their arrow cell inverts fully.
  - Only **link and arrow colour** eases (`.bt-arrowlink`, 150ms `cubic-bezier(.4,0,.2,1)`).
  - The strip arrow nudges 2px up-right over 250ms. The hamburger turns over 300ms.
- **No hovers on phones**: every hover rule sits in `@media (hover:hover)`. Don't add `:hover` outside it.
- **Scramble**: the white box walks the word at 125ms per letter and swaps Devanagari vowels every 62.5ms. It plays once per hover and stops on leave. It's off under reduced motion and on touch.
- No scroll reveals, parallax, fades, loaders or easing on fills. The house transition is the scan (strip, splash), and things play once.
- **Focus** (better than live): a 2px outline in the foreground. Cells, buttons and rows put it **inside** (−4px, or −2px for rows) in `currentColor`, so it stays visible on inverted fills. Inline links get it 2px outside. Never remove it.

## 8. Imagery: placement and opacity

Use only `assets/images/`. Never colour-overlay an image; legibility comes from dark imagery and solid #191919 boxes. Opacity is the only treatment, with one exception: the product hero's built-in fade under the copy. `imagery.md` has the full "which raster for which slot" table.

| Slot | File | Treatment |
|---|---|---|
| Home hero | `temple-towers-dark` | cover, **.5** on #191919, both themes |
| Product (tool) hero | `corridor-dark` in the template (pre-faded: `--prefaded`, opacity 1); or another dark raster at **.7** | on black, with the built-in bottom fade. Never `temple-towers-dark`: that's the home hero |
| Section bar strip, footer band | `frieze-elephants-dark` / `-light` | full opacity, `object-position: 100% 40%` at ≥768 |
| Page header | `wheel-frieze-band` | **full opacity** (as live /reveries), #F2F2F2 serif on top in both themes |
| CTA box | `temple-river` | cover, top, **.2** dark / **.4** light |
| Article cover | the post's own cover (sample: `procession-relief`) | cover, 400 tall (226 phones), no border |
| Reveries thumbnail | the post cover | 212×120 (full width × 198 on phones) |
| Work card pictogram | `pictograms/*` | 96 tall, `.bt-picto` |

Text sits on imagery only as display serif (hero, page header). Body copy over imagery always goes in a solid box (`.bt-hero__intro`).

## 9. What people get wrong

1. **Side rules on sections** instead of the frame, which doubles lines at the edges. The frame owns the side rules; content is 1278 inside a 1280 frame.
2. **Doubled horizontal rules.** A grid's last rule plus the section's rule. Use a `.bt-gap--64` spacer between them.
3. **Strip colours.** It is the page *inverted* (#EBEBEB on dark, #0A0A0A on light). Its dividers line up with the nav's logo, CTA and Telegram cells.
4. **Eased hovers.** Adding `transition` to fills changes the feel. Inversions are instant.
5. **Scramble as a tracking effect.** Letters are fixed 1ch cells, the box snaps, it runs once, and the rest colour is foreground at **70%**, not a grey.
6. **One body grey.** There are five (§4), and light mode maps #CACACA and #A9A9A9 to #454545, and #8F8F8F to #666666.
7. **Serif headings in articles or docs.** Article and docs h1–h4 are Geist Mono. Serif is display only.
8. **Uppercase everywhere.** Uppercase is for section bars, severity bands, the strip tag, breadcrumbs and COPY only. Write copy in sentence case.
9. **Button heights.** The kit's primary and secondary are both 40 (the secondary's rule is inside). The label is 600, not 400.
10. **Rounded corners.** `--radius: 0`. The only circles are avatars, the hamburger bars and the code dots.
11. **A light hero.** The hero, page header and product hero stay dark with #F2F2F2 type in light mode.
12. **The raster as CSS.** The scanline + Devanagari look is baked into the PNGs. Don't fake it with gradients or filters.
13. **Weak focus.** Live mostly uses the browser ring, and the Reveries search has none. The kit's 2px outline is the standard.
14. **Severity colour as decoration or text.** Stripes, squares and bands only, always next to the word.
15. **The tools hub look.** Its warm greys, 0.5px hairlines and parchment are a separate sub-system. Don't spread them.

## 10. Production: Next.js and Tailwind v4

Production is Next.js (App Router), Tailwind v4, shadcn tokens with `--radius: 0`, and next-themes (`attribute="class"`, key `theme`, default `dark`).

- **Two ways in:**
  - For production pages, write the Tailwind classes below. That's what the site uses, so diffs stay familiar.
  - For a standalone page or a quick prototype, import `tokens.css` + `components.css` and use the `bt-` classes. They coexist with Tailwind: prefixed names, their own `--bt-*` variables, and the same `.dark` / `.light` classes next-themes sets.
  - If you import `components.css` into the app, drop its §1 base rules. Tailwind's preflight and `body.font-mono` already cover them.
- **Shadcn tokens in use:** `bg-background`, `text-foreground`, `border-border` (#2E2E2E / #A9A9A9), `bg-muted` (#262626 / #F5F5F5), `text-muted-foreground`, `font-instrumental` (Instrument Serif). Everything else is an arbitrary hex with a `dark:` partner, written light-first.

| Kit class | Live Tailwind |
|---|---|
| `.bt-frame` | `bg-background border-border relative container mx-auto min-h-screen border-x pt-12 peer-data-[state=open]/announcements:pt-8` |
| `.bt-nav` / `__row` | `bg-background border-border sticky top-0 z-50 container mx-auto border-t border-b` / `flex h-12 items-center lg:h-18` |
| `.bt-nav__logo` | `border-border h-full border-r p-3 lg:px-6 lg:py-5` |
| `.bt-nav__links` / `__link` | `hidden h-full flex-1 items-center space-x-10 border-r px-8 lg:flex` / `text-lg` + `text-foreground/70 hover:text-foreground` (active `font-bold text-foreground`) |
| `.bt-nav__cta` | cell `border-r`, link `hover:bg-foreground hover:text-background flex h-full items-center justify-center px-8 text-xl font-semibold` |
| `.bt-nav__tg` | `hover:bg-muted p-5.5` (icon `h-7 w-7`) |
| `.bt-nav__burger` / `__bar` | `border-l px-3 flex h-full flex-col justify-center gap-1 lg:hidden` / `bg-foreground block h-0.75 w-6 rounded-full transition-transform duration-300` |
| `.bt-hero` / `__img` | `relative isolate flex flex-col bg-[#191919]` / `-z-1 object-cover opacity-50` |
| `.bt-hero__title` | `font-instrumental w-full max-w-xs text-[60px] leading-tight text-[#F2F2F2] sm:max-w-md sm:text-[80px] lg:max-w-2xl lg:text-[120px]` |
| `.bt-hero__intro` | `absolute bottom-0 left-0 z-30 w-full max-w-[950px] bg-[#191919] p-4 sm:p-6 lg:p-12` |
| `.bt-section` | `mt-12 md:mt-18 border-b` (live uses `mt-18` on phones too) |
| `.bt-bar` / `__title` | `flex h-16 border-y bg-[#F2F2F2] dark:bg-[#191919]` / `flex items-center border-r px-4 md:px-12` + h2 `text-xl md:text-2xl font-semibold uppercase whitespace-nowrap` |
| `.bt-bar__img` | `relative h-full flex-1 overflow-hidden` + images `object-cover md:object-[100%_40%]` |
| `.bt-intro` | `px-4 pt-6 pb-12 md:px-12` + `text-base md:text-lg font-medium text-[#454545] dark:text-[#A9A9A9]` |
| `.bt-card` / `__body` | `flex flex-col border-t border-b lg:border-r lg:last:border-r-0 max-lg:mb-12` / `flex-1 p-12` |
| `.bt-card__title` / `__text` | `mb-4 text-xl sm:text-2xl font-semibold text-[#292929] dark:text-[#E6E6E6]` / `text-[#666666] dark:text-[#8F8F8F]` |
| `.bt-cellcta` | `flex h-18 items-center justify-center border-t px-2 text-xl font-semibold text-[#1F1F1F] dark:text-[#EBEBEB] hover:bg-foreground hover:text-[#EBEBEB] dark:hover:text-[#292929]` |
| `.bt-cellcta--filled` | `bg-[#292929] text-[#E6E6E6] dark:bg-[#E6E6E6] dark:text-[#292929] hover:bg-foreground` |
| `.bt-btn--primary` | `px-4 py-2 text-base font-semibold bg-[#292929] text-[#E6E6E6] dark:bg-[#E6E6E6] dark:text-[#292929] hover:bg-foreground` |
| `.bt-btn--secondary` | `flex gap-4 px-4 py-2 font-semibold bg-[#FAFAFA] text-[#2E2E2E] dark:bg-[#0A0A0A] dark:text-[#E6E6E6] shadow-[inset_0_0_0_1px_var(--border)] hover:bg-[#E6E6E6] dark:hover:bg-[#292929]` (an inset shadow, not `border`, so it stays 40) |
| `.bt-row` / `.bt-meta` | `group flex items-stretch border-b hover:bg-[#F2F2F2] dark:hover:bg-[#191919]` / `flex flex-wrap items-center gap-2 font-medium text-[#777777] dark:text-[#CACACA]` |
| `.bt-arrowcell` | `size-18 border-b border-l grid place-items-center` + icon `size-15` + `group-hover:bg-foreground group-hover:text-[#EBEBEB] dark:group-hover:text-[#292929]` |
| `.bt-finding__head` | `grid grid-cols-[0.5rem_minmax(0,1fr)_4.5rem] md:grid-cols-[1rem_7.5rem_minmax(0,1fr)_4.5rem]`; stripe `absolute inset-y-0 left-0 w-2 md:w-4`; open `bg-[#F6F6F6] dark:bg-[#121212]` |
| `.bt-sevband` | `h-12 px-6 md:px-12 bg-[#650000cc] dark:bg-[#6500004d] text-[#FAFAFA] text-sm font-bold uppercase tracking-wide` |
| `.bt-chip` | `border px-4 py-2 text-xs font-medium text-[#2E2E2E] dark:bg-[#191919] dark:text-[#7D7D7D]` |
| `.bt-tab` | `-mt-px border-t border-r border-b px-5 py-4 md:px-8 md:py-6 text-sm md:text-lg leading-none font-medium text-muted-foreground` (active `bg-foreground text-background`) |
| `.bt-cta` / `__box` | `relative grid place-items-center border-b p-11.75` + marks `absolute size-12 border-r border-b` … / `relative w-full border px-6 py-12 md:px-18` |
| `.bt-cta__img` | `-z-1 object-cover object-top opacity-40 dark:opacity-20` |
| `.bt-prose p` / inline code | `mb-4 leading-relaxed text-[#454545] dark:text-[#CACACA]` / `bg-[#E6E6E6] dark:bg-[#292929] px-2 py-1` |
| `.bt-prose h2` / blockquote | `my-6 text-xl md:text-2xl font-bold tracking-tighter` / `border-l-8 border-[#666666] dark:border-[#A9A9A9] py-1 pr-2 pl-4 my-8` (live has `border-l-6`; the designer drew 8) |
| `.bt-footer` / `__band` | `bg-background border-border mt-18 border-y` / `relative mt-12 h-64 sm:h-80 lg:h-100 overflow-hidden bg-[#F2F2F2] dark:bg-[#191919]` |
| focus (cells) | `focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current` |

- **Hovers in production.** Tailwind v4 already wraps `hover:` in `@media (hover:hover)`. Keep `transition-colors` off fills.

## 11. Checking a page: widths, themes, scripted scrolling

- **The export does it all:** `node scripts/export.mjs index.html` writes full-page screenshots at 1440, 1024, 768 and 390 in both themes and checks for sideways scroll, broken images and font fallback. Narrow it with `--widths 1440,390` or `--theme light` (`dark | light | both`); details in `references/tooling.md`.
- **Light mode by hand:** the kit ignores the OS setting, so emulating `prefers-color-scheme: light` changes nothing. Either run `BtTheme.set('light')` in the console (and `BtTheme.set('dark')` to go back), click the footer's theme button, or set `localStorage.theme = 'light'` before the page loads. Check that hero, product hero and page header stay dark with #F2F2F2 type, and that rules turn #A9A9A9.
- **Scripted scrolling:** `components.css` sets `html { scroll-behavior: smooth }`, which also applies to `scrollTo` and `scrollIntoView` from a script. A test that scrolls and then clicks or screenshots lands mid-scroll unless it passes `{ behavior: 'instant' }`.
- **One file for a review:** `node scripts/bundle.mjs index.html` inlines the CSS, JS, fonts and images into one self-contained HTML file.

**Web pre-ship checklist** (after `checklist.md`):
- [ ] Looked at 1440, 1024, 768 and 390, dark and light; no sideways scroll at 390.
- [ ] Light mode: rules #A9A9A9; hero, product hero and page header stay dark with #F2F2F2 type.
- [ ] Nav fits at 1024 (the budget in §5); every link is also in the phone menu.
- [ ] Grids use the variant that matches the item count; no doubled rules between rows.
- [ ] Hovers only under `@media (hover:hover)`; nothing sticks after a tap on phones.
- [ ] Visible keyboard focus on every link and button.
- [ ] Title `Page | Bluethroat Labs`; description set; `og:` / `twitter:` image an absolute URL; favicon present.
- [ ] No `#TO-CONFIRM-…` links left; no console errors.

## 12. Open points

- **Pictograms:** `bug.png` (bug in brackets), `cubes.png` (stacked cubes, drawn in dark lines, so add `.bt-picto--dark-lines`), `handbook.png` (book with shield).
- **Informational severity** is grey (#7D7D7D), our decision. The designer hasn't confirmed it.
- **The product hero frame** is black (the designer's call on BlueTriager) rather than #191919.
- **The phone section gap** is 48 here (a kit decision); the live site uses 72 on phones too.
- **Phone padding:** section intros pad 16 on phones while steps pad 24, so step text sits 8px right of the intro. Unresolved; ask the designer before changing either.
- **The live footer's "TEE Handbook"** points to the old Docusaurus subdomain. The kit links `/docs`.

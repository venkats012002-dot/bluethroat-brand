# Tooling: new → edit → export → bundle

Four scripts in `scripts/` take a template to a checked PDF, PNG or review file. They use plain Node and a local Chrome, with no npm install. Every script prints `--help`.

| Script | Does |
|---|---|
| `new.mjs <kind> <dest>` | Copies a template, its CSS / JS and only the assets it uses into `<dest>`, with paths rewritten. The copy opens straight from disk. |
| `export.mjs <file.html>` | Renders PDF / PNG for any format and runs the checks. Exits 1 if a check fails. |
| `bundle.mjs <file.html>` | Writes one self-contained `.single.html` for team reviews. |
| `export-deck.mjs`, `export-png.mjs` | The older commands. They are now thin wrappers on the same engine and checks, with the same CLI. |

## Requirements

- **Node 20 or newer.** Node 22+ is best; on 20/21 the scripts re-run themselves with `--experimental-websocket`.
- **A Chromium browser.** The scripts look for:
  1. `$CHROME`;
  2. Google Chrome;
  3. Chromium, Brave or Edge;
  4. the Playwright cache (`~/Library/Caches/ms-playwright`);
  5. `google-chrome` or `chromium` on the PATH (Linux).
- **The browser is throwaway.** Each run starts a headless browser on a free port with a temporary profile. It kills the browser and deletes the profile on exit, on errors and on Ctrl-C. It never touches your own browser.
- **`CDP_PORT=9xxx`** pins the port. The run stops if that port is busy.
- **Poppler is optional.** You don't need `pdfinfo` or `pdffonts`: `export.mjs` reads the PDF's page count, page size and embedded fonts itself.

## The workflow

```sh
S=/path/to/bluethroat-brand/scripts                 # where this skill lives

node $S/new.mjs deck ~/work/acme-briefing           # 1. scaffold (outside the skill folder)
#    edit ~/work/acme-briefing/deck.html            # 2. fill every <!-- EDIT --> point
node $S/export.mjs ~/work/acme-briefing/deck.html   # 3. export + check → ~/work/acme-briefing/export/
node $S/bundle.mjs ~/work/acme-briefing/deck.html   # 4. one file for review → deck.single.html
```

**Kinds for `new.mjs`:**
- web: `page`, `product`, `article`;
- slides: `deck`;
- A4: `report`, `advisory`, `one-pager`;
- diagrams: `flowchart`;
- social: `og-default`, `og-title`, `x-header`, `linkedin-banner`, `post-square`, `post-portrait`, `gform-header`, `reveries-cover`.

`--name acme` names the file `acme.html`. Several social pieces can share one folder; `social.css` and the assets are reused. `new.mjs` won't overwrite a file unless you pass `--force`. It refuses to write inside the skill.

## What `export.mjs` makes

The kind is detected from the file. Override it with `--kind deck|document|fixed|web`.

| Detected by | Kind | Output (in `./export/` next to the file, or `--out <dir>`) |
|---|---|---|
| `.slide` elements | deck | `name.pdf` plus `name-01.png` … at 1600×900 (`--scale 2` gives 3200×1800) |
| `.page` elements, or an `@page` in in / mm / pt / A4 | document (report, advisory, poster) | `name.pdf` plus one PNG per page at 2× (A4 is 1587×2245) |
| `data-size="WxH"`, an `@page` in px, or a fixed-size body | fixed (social, flowchart) | `name.png` at the exact size, or `name@2x.png` with `--scale 2`; add `--pdf` for a PDF |
| anything else | web page | `name-1440-dark.png` … full-page PNGs at `--widths 1440,1024,768,390`, in `--theme both` |

Useful variants:

```sh
node $S/export.mjs page.html --widths 1440,390 --theme light     # quick look at light mode
node $S/export.mjs report.html --pdf                             # PDF only (--png: PNGs only)
node $S/export.mjs og-title.html --scale 2 --out ~/Desktop/social
node $S/export.mjs a.html b.html c.html                          # several files, one browser
node $S/export.mjs deck.html --no-check                          # skip the checks
```

**Light mode.** `theme.js` ignores the OS setting and reads `localStorage.theme`, so the script sets that key before the page loads. A screenshot tool's "prefers-color-scheme: light" leaves the page dark. To check by hand, run `BtTheme.set('light')` in the browser console.

## The checks

These run by default after every export. Each line reads PASS, WARN, FAIL or INFO. The exit code is 1 if anything FAILs; warnings don't change it.

| Check | Means | Fix |
|---|---|---|
| `fallback` | A character isn't in Geist Mono or Instrument Serif, so Chrome drew it in a system font. The line names the character, the font and where it is. In a PDF it embeds as Menlo, Times or Lucida. Instrument Serif has no arrows (`→`); Geist Mono has them. Devanagari and invisible characters only WARN. | Use a character the fonts have, draw it with CSS or an inline icon, or set it in Geist Mono. |
| `assets` | An image, font, stylesheet or script didn't load. | Fix the path. `new.mjs` keeps assets in `./assets/`; anything missing can be copied from the skill's `assets/`. |
| `frame` | Decks: content runs past a rule. Reports: content runs past the text column, the 682pt budget. Poster: content runs past the rules. | Cut copy, split the slide, or move the last block to the next page (`reports.md` §8). Don't shrink type. |
| `margin` | Deck content sits in the 48px gap inside the rules. | Cut copy, or use a roomier layout. |
| `fill` (INFO) | Used versus available space, per slide in px and per page in pt. | Use it to rebalance pages, for example 664/682 is nearly full. |
| `boxes` | Text runs past the edge of its card, cell or box, or is cut off with "…". This includes `nowrap` hero lines and long handles. Web: WARN only. | Shorten the text, let it wrap, or use a wider layout. |
| `padding` (WARN) | Text runs into a cell's padding and sits closer to the rule than the layout allows. | As for `boxes`. |
| `h-scroll` | The web page scrolls sideways at that width. It lists the elements that stick out. | Let that element wrap or shrink at that breakpoint. |
| `canvas` / `frame` | Fixed pieces: text outside the canvas, or text straddling a rule. Footers in the margin strip are fine. | Move or shorten it. |
| `console` | JavaScript errors or `console.error` calls. | Fix the script. |
| `pdf`, `pdf fonts` | Page count against the number of slides or pages, page size (deck 1200 × 675.12 pt, A4 594.96 × 841.92 pt, poster 792 × 1008 pt), and any embedded font that isn't a brand font. | A wrong count usually means a slide spilled onto a second page. |
| `png` | A fixed piece isn't exactly its size. | Check `data-size` and the `@page` size. |

## Bundling for review

`bundle.mjs page.html` writes `page.single.html`. It inlines everything:
- CSS, with `@import` resolved;
- fonts and images, as data URIs;
- scripts, with `</script` escaped. Deferred scripts move to the end of `<body>`.

It prints the size before and after.

**Repeated images are stored once.** The first `<img>` keeps the data, so it still shows without JavaScript. Later copies are filled in by a two-line inline script. On `page.html` the elephant frieze appears 5 times, so this takes the file from about 12 MB to 4.9 MB.

**`--jpeg 85`** re-encodes large grey PNGs that have no transparency as JPEG, through the browser's canvas. It's fine for reviews. Rasters with baked-in opacity stay PNG.

The bundle renders identically to the source and loads nothing else. You can open it from any folder, or email it.

## Troubleshooting

- **"No Chrome or Chromium found".** Install Chrome, or set `CHROME=/path/to/chrome` (a Playwright `chrome-headless-shell` works).
- **"CDP_PORT=… is already in use".** Unset `CDP_PORT`, or pick another port.
- **The fonts look like Times or Menlo everywhere.** The fonts didn't load (`assets` fails). Open the file from its scaffolded folder, not from a copy that left `assets/` behind.
- **Light screenshots come out dark.** Use `--theme light`; it sets `localStorage.theme`. OS emulation won't change the page.
- **A slide shows FAIL `frame` but looks fine on screen.** The screen view scales slides to fit. Look at the exported PNG at 100%.
- **The export hangs on a page.** The scripts wait up to 20 s for fonts and images, and up to 10 s for flowchart connectors (`data-edges="ready"`). Check `console` for errors.
- **Ctrl-C** always closes the browser and removes its profile, and exits 130.

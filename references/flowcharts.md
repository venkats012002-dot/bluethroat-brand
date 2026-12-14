# Flowcharts and diagrams

How to draw an on-brand diagram: the 1920×1080 HTML kit for anything that will be seen (decks, reports, posts), and a Mermaid theme for quick diagrams in docs and GitHub.

## Contents
1. Which tool
2. The canvas
3. Building a diagram, step by step
4. Nodes
5. Arrows (connectors.js)
6. Labels and copy
7. Layout rules
8. Export and checks
9. Mermaid

Files: `templates/flowchart/flowchart.html` (the worked example), `flowchart.css` (the kit), `connectors.js` (draws the arrows), `mermaid-theme.md`.

---

## 1. Which tool

| Need | Use |
|---|---|
| A diagram for a deck, report, post or the site | **`flowchart.html`**: scaffold a copy, edit the boxes, export a PNG |
| A quick diagram in a README, issue, Notion page or internal doc | **Mermaid** with the theme in `mermaid-theme.md` |
| Three or four steps in a line | No diagram: a deck timeline or a numbered list says it better |
| Data (counts, trends) | A chart, not a flowchart |

## 2. The canvas
Source: the designer's Figma flowchart (4482:12851, drawn at 960×540), built at 2×, with the deck's rule frame.

- **1920×1080**, ground **#0A0A0A**, dark only.
- **Rule frame:** four full-bleed 1px **#2E2E2E** lines, 48 px in from each edge, crossing at the corners.
- **Content area:** x 96–1824, y 96–984 (48 px inside the frame). Nothing goes outside it except the footer.
- **Footer** in the bottom strip (1032–1080): the white lockup 124×20 at left 68, the document name right (Geist Mono 600 16, #A9A9A9). An optional figure number goes in the top-right corner square (Instrument Serif 24).
- **Header (optional):** title in Instrument Serif 64 (#F2F2F2, capitalised like a slide title) at 96/88; one line under it in Geist Mono 600 20 #A9A9A9; a legend right-aligned on that line. Delete the header when the diagram sits on a slide that already has a title.
- **No imagery** on diagrams. The canvas stays plain.

## 3. Building a diagram, step by step
1. **Scaffold a copy** outside the skill: `node scripts/new.mjs flowchart <dest-dir>`. It brings `flowchart.css`, `connectors.js` and the CSS they load, with the paths fixed. Never edit the template in place.
2. **Sketch on paper first:** what are the groups, what is the main line, what is the one result, what leaves the line, what loops back.
3. **Place groups** (`.bt-group`): big #191919 boxes with a serif title. They're backgrounds; nothing is nested inside them.
4. **Place nodes** with `style="left; top; width; height"` in canvas pixels. Line steps up on one top edge and one centre line.
5. **Wire arrows:** one `<path class="bt-edge" data-from="id" data-to="id">` per arrow in the single `<svg class="bt-edges">`. The script draws them.
6. **Open the file in Chrome** to check, then export (section 8).

Adding a node:

```html
<div class="bt-node" id="n-triage" style="left:872px; top:432px; width:192px; height:208px">
  <span class="bt-node__num">05</span>
  <span class="bt-node__icon"><svg viewBox="0 0 24 24"><!-- lucide paths --></svg></span>
  <p class="bt-node__title">Triage</p>
  <p class="bt-node__note">Ranks by impact</p>
</div>
```

Wiring an arrow to it:

```html
<path class="bt-edge" data-from="n-review" data-to="n-triage"/>
```

## 4. Nodes

| Kind | Class | Looks | Use |
|---|---|---|---|
| Step | `.bt-node` | #292929 fill, 1px #454545, title #FAFAFA | every step on the main line |
| Result | `.bt-node--emph` (with `.bt-node`) | inverted: #E6E6E6 fill, #0A0A0A ink | the outcome. **Once per diagram** |
| Dropped / out of scope | `.bt-node--muted` | no fill, 1px #2E2E2E, #7D7D7D ink | branches that leave the line, optional parts |
| Compact | `.bt-node--row` | icon + one line, 56 tall | sources, agents, lists of peers |
| Stacked group | `.bt-stack` with `__head` and `__row`s | a step whose rows are parallel parts (a council of models, a set of checks) | one step done by several things at once |
| Group | `.bt-group` + `__title` (+ `__note`) | #191919, 1px #2E2E2E, serif 36 title | swim lanes, systems, phases |
| Joint | `.bt-joint` | invisible point | where several arrows merge before one arrowhead |
| Band | `.bt-band` + `__label` + `__text` | full-width bordered strip, label cell | memory / feedback loops, a key fact, a legend |
| Legend | `.bt-legend` (+ `--cols`) | swatches + small arrows, 16 px mono | only if the diagram mixes node kinds |

Inside a step node:
- **Step number** `.bt-node__num`: a 48 px #1F1F1F tile flush in the top-left corner, Instrument Serif numerals "01", "02". Number the main line only.
- **Icon** `.bt-node__icon`: a **lucide** icon (stroke 2, round caps, 24 grid; the common ones are in `assets/icons/lucide.svg`), 28 px top-right (24 px in row nodes), #E6E6E6. Paste the SVG's inner paths into `<svg viewBox="0 0 24 24">`. Icons used in the example: bot, users, scale, file-code-2, user-check, shield-check, x, history. Other useful ones: scan-search, git-pull-request, database, cpu, network, file-search, bug, layers, list-checks. One icon per node, never decorative.
- **Title** 20/28 Geist Mono 600, then an optional **note** 16/24 500 #A9A9A9. Content starts 72 px down, so titles in a row line up.

## 5. Arrows (connectors.js)
Arrows are SVG strokes: 2 px **#666666** (muted: #454545), square joins, solid triangle heads 12×10. The script ends each line 12 px short and puts the head's tip exactly on the box edge.

| Attribute | Values | Default |
|---|---|---|
| `data-from`, `data-to` | element ids | required |
| `data-route` | `straight`, `elbow`, `curve` | straight |
| `data-from-side`, `data-to-side` | `right`, `left`, `top`, `bottom` | picked from where the boxes sit |
| `data-from-at`, `data-to-at` | `0.5` (share of the side), `40px` (from its left/top end), `match` (line up with the other end) | centre |
| `data-mid` | elbow only: canvas x (or y) of the middle run, or `30%` | halfway |
| `data-bend` | curve only: pull in px | auto |
| `data-head` | `end`, `start`, `both`, `none` | end |
| `data-label` | text; `\|` breaks the line | — |
| `data-label-at` / `-side` / `-offset` | 0–1 / `above`, `below`, `left`, `right`, `center` / px | 0.5 / above (level) or right (upright) / 12 |
| class `bt-edge--muted` | grey #454545 path for secondary routes | — |
| class `bt-edge--dashed` | 5/5 dashes: drop lines to captions only | — |

Which route:
- **Straight** for the main line and any box directly above, below or beside another. Use `data-to-at="match"` (or `from-at`) when boxes differ in height, so the line stays level.
- **Elbow** for merges and splits: several sources into one step (route each to a `.bt-joint`, `data-head="none"`, then one arrow from the joint), or a step that feeds several. Corners are square.
- **Curve** only for a loop back (review → an earlier step), drawn under or over the line, with a label.
- **Never** diagonal straight lines, crossing arrows, or two arrowheads on one line unless the link really goes both ways.

Auto sides: straight arrows use the axis with the bigger gap between the boxes; elbows and curves leave sideways whenever the target is clear to the left or right. When boxes sit diagonally or close, set `data-from-side` / `data-to-side` yourself, then look at the render.

The script runs on load, after fonts load and on resize, and sets `<html data-edges="ready">`. It reports a missing id in the console and leaves that arrow out. After moving boxes in DevTools, run `BTEdges.draw()`. Hand-drawn paths (a `d` with no `data-from`) are left alone but still get their head.

## 6. Labels and copy
- **Sentence case** everywhere; the title is capitalised by CSS, like slide titles.
- **Node titles: two or three words**, the thing or the action ("Judge model", "POC development"). No full stops.
- **Notes: one short line**, what the step does ("Weighs the verdicts"). Skip notes rather than wrap past two lines.
- **Edge labels: what flows, not what happens** ("Potential findings", "False positives"), two or three words.
- Real names only (tools, domains). For client work use generic labels ("Example Protocol") unless the client has agreed.
- The subtitle says the point in one plain sentence. No eyebrow above the title, no tagline after it.

## 7. Layout rules
- **Read left to right.** One main line, on one centre line (the example uses y 536). Branches go down; loops go under or over.
- **Grid:** groups start 48+ px below the header; step boxes share a top edge; gaps between steps 56–64 px (enough for an arrowhead and a little line); 24–32 px padding inside groups; 72–80 px pitch for row nodes.
- **Square corners, 1px borders, no shadows, no gradients, no colour.** Severity colours never appear in diagrams.
- **One result node**, inverted. Everything else is grey.
- **Density:** at most about 12 nodes. More than that, split it into two diagrams.
- **Text size floor:** 16 px. The PNG often ends up at half size in a doc; 16 px is the smallest that survives.

## 8. Export and checks
```bash
node scripts/export.mjs my-diagram.html --png          # 1920x1080 PNG
node scripts/export.mjs my-diagram.html --pdf --png    # plus a one-page 1920x1080 PDF
```
It waits for fonts, images and the arrows, and checks for font fallback and overflow. Scale and other options are in `references/tooling.md`. Chrome's Print → Save as PDF also works (the page is sized with `@page`).

Before sending, look at the PNG at 100 %:
- [ ] every arrowhead touches its box edge, none overlaps text;
- [ ] no title or note is clipped or wraps to three lines;
- [ ] step tiles and titles line up across the row;
- [ ] exactly one inverted node; no colour anywhere;
- [ ] nothing outside the content area except the footer.

## 9. Mermaid
`templates/flowchart/mermaid-theme.md` has an init block to paste at the top of a Mermaid diagram (GitHub, GitLab, Notion, the Mermaid live editor) plus `result` and `muted` classes. It matches the kit's greys, square corners and Geist Mono, and covers flowcharts and sequence diagrams. Use it for working docs; rebuild in the HTML kit for anything public. It was written against Mermaid 11's documented theme variables and hasn't been render-tested yet.

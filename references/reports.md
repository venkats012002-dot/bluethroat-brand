# Reports and advisories

Read this when someone asks for a security report, an audit write-up, a finding write-up, an advisory or any A4 PDF. Posters and one-pagers are in `posters.md`.

Two templates, plain HTML and CSS, no build step:
- `templates/report/advisory.html`: a **single-finding advisory**, 6 pages in the sample.
- `templates/report/report.html`: a **multi-finding review**, 9 pages in the sample.

Both use `report.css`, which imports `assets/css/tokens.css` and loads the fonts and rasters by relative path. **Never edit them inside the skill.** Start a working copy wherever the user works:

```bash
node scripts/new.mjs advisory ~/work/acme-advisory     # or: report
```

It copies the template, `report.css` and only the assets they use, with every path rewritten, so the copy opens from disk. Details are in `references/tooling.md`.

## Contents
1. Which template
2. Turning a brief into an advisory
3. Page geometry
4. Type scale and spacing
5. Page types and LAYOUT markers
6. Blocks, with HTML
7. Code blocks
8. Severity
9. Paginating by hand
10. The closing page
11. Writing findings
12. Accuracy: when you don't have the code
13. Disclosure rules
14. Export and checks
15. Pre-send checklist
16. Deviations from the designer's files

---

## 1. Which template

| Ask | Template | Pages |
|---|---|---|
| One finding for one client: what the founder sends when a bug is found, fixed or disclosed | `advisory.html` | Cover (finding title on the band; meta with Finding ID, Severity and the finding's Status; Summary; Component / Scope rows) → severity justification and description → comparison table, impact, likelihood → recommendations, fix status, **Timeline** → appendix → closing |
| A review or audit with several findings | `report.html` | Cover → executive summary (counts, findings table, scope) → per finding: an opener page with its band, then text pages → appendix → closing |
| A research summary for an event or a wall | see `posters.md` | One 11 × 14in sheet |

Rule of thumb: one finding → advisory, even when it's long. Two or more → report. Don't convert one into the other by deleting pages; start from the right template.

## 2. Turning a brief into an advisory

What goes where in `advisory.html`:

| From the brief | Goes to |
|---|---|
| Finding title (it states the behaviour) | Cover band `h1.band-title`, the `<title>` and so the PDF name |
| Severity | Band class `sev-*` (the stripe), the meta Severity cell, the last sentence of the Summary |
| Finding status (Fixed, Partially fixed, Acknowledged, Open) | Meta **Status**. In an advisory this is the finding's status, not the document's |
| Client, issue date, finding ID | Meta cells. ID = a short client prefix + two digits (EC-01). If no issue date was given, ask: don't assume today |
| Component, files, function, version or commit | The **Component / Scope** rows under the Summary. Only what was supplied; drop a row you don't have |
| Dates: reported, fixed, re-tested, published | The **Timeline** rows on page 04. A step that hasn't happened reads "Not yet"; an advisory not yet public reads "Not published" |
| Fix commit and re-test | The fix-status callout. Never claim a re-test that didn't happen |
| Code excerpts | Only if supplied (§12). Otherwise prose, the comparison table and `text` pseudocode, as the sample does |

Meta values wrap, so a long client name takes a second line instead of being cut off. Each extra line costs the cover 15pt of text.

**A multi-finding report** follows the same rules per finding and adds the executive summary page. Its cover Status is the document's (Draft or Final); each finding's status sits in its opener's meta and in the findings table.

**Timeline**, in either template (in a report, put it in the appendix): `dl.rows` with Reported, Fixed, Re-tested, Published, each a date written "2 December 2026" or a true state ("Not yet", "Not published"). Add rows such as Acknowledged or CVE assigned only when they happened.

## 3. Page geometry

True A4 (210 × 297mm = 595.28 × 841.89pt), laid out in pt. One Figma unit = 2pt. Chrome writes the page as **594.96 × 841.92pt** (it rounds A4 to 1/300in); that is correct.

| Element | Value |
|---|---|
| Page | `.page`: 210 × 297mm, #FAFAFA, one per printed sheet |
| Rules | 1px (0.75pt) #A9A9A9, full bleed, 48pt (16.9mm) in from each edge; they cross at the corners like crop marks and sit on top of bands. They are 1px, not 1pt: a 1pt line anchored to the right or bottom edge straddles two device pixels and prints twice as thick as the left and top |
| Frame (inside the rules) | `.frame`: x 48 → 547.28pt, y 48 → 793.89pt. Bands and meta strips run edge to edge in it. A band that opens a page starts 1px down, under the top rule, so no dark edge shows above the rule |
| Text column | `.col`: 32pt inside the rules, x 80 → 515.28pt (435pt wide). A plain text page holds **682pt** of content |
| Page number | `.pno`: Instrument Serif 24pt #191919, centred in the 48pt top-right corner square, two digits. **A CSS counter fills it**: leave every `.pno` empty and the pages number themselves |
| Footer | `.foot`: dark lockup 99 × 16pt, centred, 16pt above the page foot |
| Cover band | 272pt tall, `assets/images/courtyard-dark.png`, 6pt severity stripe on its right edge, title bottom-left at the column's left edge. Meta strip below: 2 rows × 3 cells. Leaves 305pt for text |
| Finding band | 148pt tall, `courtyard-band.png`, title top-left, stripe. Meta strip: 4 cells. Leaves 481pt |
| Closing band | 172pt, `wheel-frieze-wide.png` mirrored (wheel on the right), white vector lockup 237.6 × 38.4pt centred |

Use only the curated rasters in `assets/images/`. No overlays, gradients or glows on them.

## 4. Type scale and spacing

Everything is Geist Mono except the titles on bands, page numbers and the count numerals (Instrument Serif, weight 400). Mono headings and labels track −2%.

| Role | Font, size / leading | Weight | Colour |
|---|---|---|---|
| Title on a band | Serif 32 / 36.8pt, balanced, two lines at most | 400 | #F2F2F2 |
| Page number | Serif 24pt | 400 | #191919 |
| Section heading `h2` | Mono 16 / 24pt | 600 | #191919 |
| Sub-heading `h3`, numbered label | Mono 10.5 / 18pt | 600 | #191919 |
| Body `p` | Mono 10.5 / 18pt | 500 | #454545 |
| Run-in label | Mono 10.5 / 18pt | 600 | #292929 |
| Inline `code` | as body, on #E6E6E6, 2pt side padding | 500 | #292929 |
| Code | Mono 9 / 16pt, no soft wrap | 500 | #454545 on #F2F2F2 |
| Code caption / language | Mono 9 / 16pt | 700 / 600 | #292929 / #7D7D7D on #E6E6E6 |
| Table head / cell | Mono 9 / 14pt | 700 / 500 | #292929 / #454545 |
| Meta label / value | Mono 7.5pt caps / 10 / 15pt | 600 | #666666 / #191919 |
| Count numeral | Serif 28pt | 400 | #191919 (#A9A9A9 when zero) |
| Closing boilerplate | Mono 10.5 / 17pt, centred | 600 | #F2F2F2 on #191919 |
| "Connect with us" | Mono 12 / 18pt caps | 600 | #292929 |

Spacing: `h2` has 36pt above (0 when first on a page) and 12pt below. Paragraphs and blocks are 12pt apart. Numbered points: 4pt from label to body, 14pt between items. Corners are square everywhere.

## 5. Page types and LAYOUT markers

Every page shares the same chrome; only what is inside `.frame` changes:

```html
<section class="page">
  <i class="rule t"></i><i class="rule b"></i><i class="rule l"></i><i class="rule r"></i>
  <div class="pno"></div>
  <div class="frame">
    <div class="col"> … blocks … </div>
  </div>
  <div class="foot"><svg viewBox="0 0 198 32" role="img" aria-label="Bluethroat Labs"><use href="#bt-lockup"/></svg></div>
</section>
```

Both templates mark each page as `<!-- PAGE NN · LAYOUT: page-… -->` and the blocks inside it as `<!-- LAYOUT: block-… -->`. Copy, move or delete whole pages and blocks; don't invent new ones.

| Marker | What it is |
|---|---|
| `page-cover` | Band (`.band.band-cover.sev-*` with its image, `h1.band-title`, `i.stripe`), `dl.meta` (six cells), then `.col` with the Summary (and, in an advisory, the Component / Scope rows) |
| `page-executive-summary` | Report only: `h2`, a short paragraph, `.counts`, the findings table, Scope rows |
| `page-finding-opener` | Report only: `.band.band-finding.sev-*`, `dl.meta.cols-4` (Finding ID, Severity, Status, Component), then Summary and Severity justification. Each finding starts on a new page |
| `page-text` | The plain page. Copy it to add a page |
| `page-appendix` | Severity definitions, Methodology, References, Disclosure (a report adds its Timeline here) |
| `page-closing` | Always last (§10) |
| `block-meta`, `block-meta-4` | The meta strips |
| `block-rows` | Label / value rows: component and scope, timeline, references |
| `block-points`, `block-bullets` | Numbered colon-label points; square bullets |
| `block-code` | A code excerpt, or `text` pseudocode |
| `block-compare` | The before / after check table |
| `block-counts`, `block-findings-table` | Executive summary pieces |
| `block-callout` | Fix status or a note; at most one per page |

## 6. Blocks, with HTML

```html
<h2>Finding description</h2>
<p>Body text. Inline code: <code>verify_quote()</code>.</p>
<p><span class="runin">Regarding exploit preconditions:</span> the paragraph runs on.</p>
<p>… <span class="lead-sev">The severity is assessed as High.</span></p>

<!-- numbered points with colon labels; continue across pages with start="3" -->
<ol class="points">
  <li><p class="pl">Freshness is not enforced:</p><p>Body of the point.</p></li>
</ol>

<!-- bullets: small grey squares, never discs -->
<ul class="bullets"><li>One line each where possible.</li></ul>

<!-- severity marker: solid square + the word -->
<span class="sev sev-high">High</span>     <!-- sev-critical | sev-high | sev-medium | sev-low | sev-info -->

<!-- data table: give widths with <colgroup> (fixes the layout) -->
<table class="table">
  <colgroup><col style="width:50pt"><col><col style="width:108pt"><col style="width:88pt"></colgroup>
  <thead><tr><th>ID</th><th>Title</th><th>Severity</th><th>Status</th></tr></thead>
  <tbody><tr><td class="id">EX-01</td><td>Title</td><td><span class="sev sev-high">High</span></td><td>Fixed</td></tr></tbody>
</table>

<!-- comparison marks: light box + check = present; dark box + cross = missing -->
<td class="c mid"><span class="mark yes"><svg class="lu" viewBox="0 0 24 24"><use href="#i-check"/></svg><span class="sr">Yes</span></span></td>
<td class="c mid"><span class="mark no"><svg class="lu" viewBox="0 0 24 24"><use href="#i-x"/></svg><span class="sr">No</span></span></td>

<!-- severity counts (executive summary); add class "zero" to an empty cell -->
<div class="counts"><div class="zero"><span class="n">0</span><span class="sev sev-critical">Critical</span></div> … </div>

<!-- label / value rows (scope, timeline, references) -->
<dl class="rows"><div><dt>Reported</dt><dd>2 December 2026</dd></div></dl>

<!-- callout: at most one per page; icon i-check-circle (fix status) or i-info (a note) -->
<div class="callout">
  <div class="ic"><svg class="lu" viewBox="0 0 24 24"><use href="#i-check-circle"/></svg></div>
  <div class="tx"><p><span class="runin">Fix status:</span> fixed in commit <code>9c1e07b</code>. Re-tested.</p></div>
</div>
```

Icons are lucide glyphs (stroke 2, round caps) kept as `<symbol>`s at the top of the template, with the logo paths. More are in `assets/icons/lucide.svg`: copy a symbol in. The X mark on the closing page is the platform's own glyph, since lucide has none. Do not add other icon sets.

## 7. Code blocks

```html
<figure class="code">
  <figcaption><span class="cap">Runtime verifier (runtime/src/attestation.rs, lines 88 to 108):</span><span class="lang">rust</span></figcaption>
<pre>pub fn verify_quote(
    quote: &amp;Quote,
) -&gt; Result&lt;VerifiedNode, AttestationError&gt; {</pre>
</figure>
```

- Shell #E6E6E6, caption bar on it, code area #F2F2F2 below. Square, no shadow.
- The caption is a sentence ending in a colon: what the excerpt is plus its file and lines **as the client gave them**. The language label is lower case as typed (`rust`, `go`, `bash`, `text`).
- **Only real code.** An excerpt is the client's code, quoted exactly. Without it, use `text` pseudocode (§12).
- **No syntax colours, no line numbers.** Annotate with plain code comments: `// Stored but never validated`.
- **No soft wrap.** A code line holds about 76 characters; break long lines by hand where the language allows. Indent with spaces (Go tabs render at 4).
- Escape `&`, `<`, `>` as `&amp;` `&lt;` `&gt;`. Start the code on the same line as `<pre>`; a newline after `<pre>` is dropped, a second one shows as a blank line.
- Excerpts, not files: the lines that prove the point (10–20). PoC commands go in `bash` blocks with the expected result as a `text` block, and only if you actually ran them.
- Stack blocks 12pt apart; keep a sentence between them when you can.

**Across a page break:** the part that runs off the page gets `class="code runs-on"` and must be the last block on its page; its well runs down to the bottom rule. The next page starts with `<figure class="code cont">` holding only `<pre>` (no caption); its well rises from the top rule. Split at a blank line or after a closing brace, never inside a string or an expression, and keep at least four lines on each side.

## 8. Severity

| Level | Class | Colour |
|---|---|---|
| Critical | `sev-critical` | #650000 |
| High | `sev-high` | #C00000 |
| Medium | `sev-medium` | #FF9D00 |
| Low | `sev-low` | #FFDE21 |
| Informational | `sev-info` | #7D7D7D (grey; new, not in the designer's files) |

- Severity colour appears in exactly two places: the 6pt **stripe** on a band's right edge and the 7pt **square** before the word (`.sev`). Never as text colour, backgrounds, borders or decoration. No combined or segmented colour bars.
- Always say it in words. Each finding's Summary ends with "The severity is assessed as High." Meta cells and tables show the square plus the word.
- Cover stripe: an advisory takes its finding's severity; a multi-finding review takes the highest severity found. Each finding band takes its own.
- Order findings by severity, then by ID. IDs are a short client prefix plus two digits (EX-01).
- Keep the line "Severity reflects Bluethroat Labs' technical assessment." in the appendix. Where a bounty programme rated it differently, write "Bluethroat-assessed High".
- Status values: Fixed, Partially fixed, Acknowledged, Open. "Open" stays in the client's copy only.

## 9. Paginating by hand

Nothing flows between pages. Each `<section class="page">` is one sheet, and content that does not fit is clipped at the bottom of the column.

1. Fill pages in order. Budget: a text page holds 682pt (about 37 lines of body). An `h2` costs 60pt with its spacing (24pt when first on a page); a paragraph 18pt a line plus 12pt; a code block about 50pt plus 16pt a line; a `rows` line about 31pt.
2. Render and look (§14); the export reports overflow per page. If the last block is clipped, move it to the top of the next page. Do not shrink type, leading or spacing to make it fit.
3. Never end a page with an `h2`, a lead-in sentence ending in a colon, or a numbered label without its body. Move them down with what they introduce.
4. Continue numbered points with `<ol class="points" start="3">`.
5. Split long code with `.runs-on` / `.cont` (§7). Tables and callouts never split; move them whole.
6. **Add a page:** copy a `page-text` page and paste it in place. Page numbers follow by themselves. For a new finding in a report, copy the `page-finding-opener` page.
7. A short page before a big block is fine; a page that is more than half empty is not. Rebalance by moving a paragraph back.
8. The closing page is always last and carries a page number.

## 10. The closing page

Fixed; nothing on it changes.
- Raster band: `wheel-frieze-wide.png`, mirrored, with the **vector** white lockup centred on it (never a raster with the logo baked in).
- Boilerplate bar (#191919), the approved description, word for word: "We build domain-specific AI security agents for complex protocol architectures. One agent per domain. All of them sharing intelligence to stop cascading failures."
- "Connect with us" between two rules, then five ruled rows (icon tile, name, handle), 96pt above the bottom rule. The handles are printed and linked:

| Row | Printed | Link |
|---|---|---|
| Website | bluethroatlabs.com | https://bluethroatlabs.com |
| Email | saxenism@bluethroatlabs.com | mailto: |
| X | x.com/bluethroat_labs | https://x.com/bluethroat_labs |
| LinkedIn | linkedin.com/company/bluethroat-labs | https://www.linkedin.com/company/bluethroat-labs |
| Telegram | t.me/saxenism | https://t.me/saxenism |

## 11. Writing findings

Sections, in this order: Summary, Severity justification, Finding description, Impact, Likelihood, Recommendations. Headings are sentence case.

- **Title:** sentence case; it states the behaviour, not an adjective. "Node registration accepts stale attestations", not "Critical attestation bypass".
- **Summary:** what the code does, what it fails to do, what follows. Last sentence: "The severity is assessed as High." Where the fix stands lives in the meta Status, the callout and the Timeline, not in the Summary.
- **Severity justification:** one framing sentence ending in a colon, then numbered points with colon labels ("Freshness is not enforced:") and a short body each.
- **Finding description:** name the functions, files and lines you were given. Show excerpts only from supplied code, with the file in the caption and the gap marked in a code comment. Compare against the correct path when one exists; the comparison table does this without any code.
- **Impact:** concrete and bounded. Say what an attacker gets, and what limits it ("The impact is bounded by the key binding: …").
- **Likelihood:** the preconditions, with run-in labels ("Regarding exploit preconditions:"). Rate it and say why in one clause. If the brief gave no rating, the rating is your judgement: say so to whoever sends it.
- **Recommendations:** imperative colon labels with short bodies, then a suggested change (in the client's language when you have their code, otherwise `text` pseudocode), then the fix status as a callout.

Voice: measured and conditional. "If this separation is intentional, it should be documented." "Whether this is a vulnerability depends on the intended trust boundary." Quantify only with numbers from the finding itself. Write "we" for Bluethroat Labs. Short declaratives. No hype ("devastating", "trivially", "massive"), no exclamation marks, no emoji, no eyebrow kickers above headings, no line after a label. A client's affected version ("relayer v2") is a fact of the finding and stays; Bluethroat's own tools never carry versions.

## 12. Accuracy: when you don't have the code

**Never invent client code, line numbers, commit hashes, test results, dates or URLs** (voice.md §4). A request often names one file and one function and nothing more. Then:

1. **Ask** for the excerpt, the lines, the commit and the dates. Say what's missing in one line.
2. Meanwhile, build the document the way `advisory.html` does:
   - **prose** that names only the component, file and function you were given;
   - the **before / after check table** (`block-compare`): one row per check, a mark per path;
   - the suggested change as **pseudocode**, language label `text`, captioned "Suggested …, as pseudocode (not <client>'s code):";
   - Methodology, the fix callout and the Timeline state only what actually happened ("We reviewed the registration path by hand", "Not yet re-tested", "Not published").
3. Anything still unknown gets the placeholder: `[TO CONFIRM: what]` in text, `#TO-CONFIRM-what` in a link. `grep -n "TO.CONFIRM" file.html` must return nothing before the PDF goes out.

The templates' Methodology and References paragraphs are examples, marked `EDIT: state only what actually happened`. Rewrite or delete them; never keep them as boilerplate.

## 13. Disclosure rules

These apply to every report, excerpt, deck, poster or page that shows a finding.
- Never map a named private protocol to a confidential finding. Inside the client's own report, the client's name is fine; any other copy names no affected project unless the finding is public, fixed and the client has agreed.
- Keep platform credits (Immunefi, HackenProof, HackerOne) separate from individual findings.
- A confidential finding shows only: severity, status, short title, a one-line impact, tags, and a locked state: "Validated through responsible disclosure. Affected project and technical reproduction details remain confidential."
- Never show bounty amounts, raw dashboard screenshots, or pending, disputed, duplicate, rejected or under-review reports.
- Confidential rows and platform counts are not cleared for public use without the programme's consent.
- Sample content is generic ("Example Protocol", "EX-01"). Never send sample text as real.

## 14. Export and checks

**With the script** (recommended):

```bash
node scripts/export.mjs advisory.html --pdf     # the PDF
node scripts/export.mjs advisory.html           # the PDF plus one PNG per page, to look at
```

It waits for the fonts, prints to A4 and checks the page size, overflow on every page and font fallback. Options and output paths are in `references/tooling.md`. To send the HTML for a review instead of a PDF, make it one self-contained file: `node scripts/bundle.mjs advisory.html`.

**From Chrome (anyone):** open the HTML file in Chrome, wait a second for the fonts, press Cmd+P.
- Destination: Save as PDF. Paper size comes from the CSS. Margins: None. Scale: Default (100%).
- Options: **Background graphics on**, Headers and footers off.
- The file name is the page `<title>`. Avoid a colon in it (it gets mangled in file names); write "Client - title".

**Then check the PDF:**
- `pdfinfo file.pdf`: **Pages** equals the number of `.page` sections; **Page size** reads `594.96 x 841.92 pts (A4)` (accept ±0.5).
- `pdffonts file.pdf`: only `InstrumentSerif-Regular` (CID TrueType) and Geist Mono (Type 3, several entries; depending on the Chrome version they are named `GeistMono-Regular` or by weight, `GeistMono-Medium / SemiBold / Bold`; the text stays searchable), all `emb yes`. Any Helvetica, Times or Menlo means a font or a glyph fell back: check the asset paths, and keep arrows out of serif lines.
- Look at every page (the export's PNGs, or `pdftoppm -r 80 -png file.pdf page`): clipped bottoms, stranded headings, split blocks, empty half-pages, and rules of even weight at all four corners.

## 15. Pre-send checklist

This is the report and advisory checklist; `checklist.md` covers what every format shares.

- [ ] Right template: one finding → `advisory.html`; several → `report.html`.
- [ ] Every `<!-- EDIT -->` point filled. No sample left: `grep -nE "Example Protocol|EX-0[0-9]" file.html` returns nothing unexpected. No placeholder left: `grep -n "TO.CONFIRM" file.html` returns nothing.
- [ ] No invented code, lines, commits, test results, dates or links. Code blocks hold only supplied code; everything else is prose, the check table or `text` pseudocode. Methodology, References, the fix callout and the Timeline say only what happened.
- [ ] IDs, titles, statuses, dates, commits and file paths checked against the source.
- [ ] Severity in words in every Summary; stripe classes, squares, counts and the findings table agree with the finding pages. An advisory's meta Status is the finding's status.
- [ ] No overflow (the export reports it per page); no heading, lead-in or label stranded at a page foot; code splits cleanly.
- [ ] Page numbers run 01, 02 … (empty `.pno`, the counter does it); the closing page is last.
- [ ] Disclosure rules followed; the appendix keeps the severity line and the disclosure line.
- [ ] `pdfinfo`: the right page count and `594.96 x 841.92 pts (A4)`. `pdffonts`: only GeistMono and InstrumentSerif.
- [ ] Closing-page links click through; the file name is the title.

## 16. Deviations from the designer's files

Flag these to the designer when you share work; each can be reverted in the CSS.
- Report body 10.5 / 18pt (Figma 12 / 24pt) and section headings 16pt (Figma 24pt), for A4 reading.
- Code 9 / 16pt at weight 500 (Figma 10 / 20pt SemiBold), never soft-wrapped; the #DDDDDD border folded into the #E6E6E6 shell.
- Frame rules are 1px (0.75pt) instead of 1pt, so all four print at the same weight.
- Informational severity in grey #7D7D7D (new).
- New, in the system's language: the report cover (from the founder's report builder), the single-finding advisory (Component / Scope rows, Timeline), the executive summary page, severity counts, findings table, callout, the ✓ state for comparison tables, and code wells that run into the rule lines across a page break.
- The closing page prints the real handles as rows (the Figma back page had five icon tiles with no text) and uses the vector lockup on the raster.

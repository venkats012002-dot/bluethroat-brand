# Social graphics

Banners, link previews, posts and Reveries covers. Every one is a single fixed-size HTML file in `templates/social/`, exported to PNG at its exact size.

## Contents
1. The set
2. The shared language
3. Each template
4. Copy lengths
5. Handles and links
6. Finding posts: disclosure
7. Export and upload
8. Checklist

---

## 1. The set

| File | Size | Where it goes | Safe area |
|---|---|---|---|
| `og-default.html` | 1200×630 | link preview for any page without a cover (`og:image`, `twitter:image`) | everything centred; previews crop to about 1.91:1 and show at about 500 px wide |
| `og-title.html` | 1200×630 | link preview for a page with a title: a handbook page, a tool, an advisory | keep the title in the left two-thirds |
| `x-header.html` | 1500×500 | x.com/bluethroat_labs header | the profile photo covers the bottom-left (x 0–420, y 330–500); phones crop about 60 px top and bottom |
| `linkedin-banner.html` | 1584×396 | linkedin.com/company/bluethroat-labs and team profiles | the logo or photo covers the bottom-left (x 0–480); phones crop the sides |
| `post-square.html` | 1080×1080 | a finding announcement (X, LinkedIn) | 40 px rule frame; text 80 px in |
| `post-portrait.html` | 1080×1350 | a new Reveries write-up (X, LinkedIn) | as above |
| `gform-header.html` | 1600×400 | Google Form header (Figma "GForm banner") | lockup centred; Google crops the sides on phones |
| `reveries-cover.html` | 1280×687 | the Reveries article cover in Sanity, which is also its `og:image` | bird and partner logo 56 px in; title bottom-left |

Shared styles are in `social.css`; each file holds its own size (`@page`, `data-size`) and layout. Every place to change is marked `<!-- EDIT: … -->`.

Never edit a template in place. Scaffold a copy (the kind is the file name without `.html`):

```bash
node scripts/new.mjs post-square ~/work/social --name ex-01-finding
```

## 2. The shared language
Each piece is the same few parts and nothing else:
- **Ground** #0A0A0A.
- **One curated raster** from `assets/images/`, cropped by the frame, with opacity as its only treatment (see `imagery.md`). No overlays, gradients, glows or colour.
- **Rule frame:** four full-bleed 1px #2E2E2E lines that cross at the corners, 24 px in on banners, 32 px on link previews, 40 px on posts. The default OG and the Reveries cover have none (the first copies the live preview; the site frames the second).
- **Instrument Serif** for the one display line (#F2F2F2), **Geist Mono 600** for everything else (#A9A9A9; #E6E6E6 for a link).
- **The white lockup** (or the bird alone on covers), inline SVG, never recoloured.
- **Cells** (1px #2E2E2E boxes) for header rows and footers on posts, touching the frame, like the deck's header row.
- **Severity** only on finding posts: a band in the severity colour at 30 % under #FAFAFA bold caps, with a solid 16 px stripe at its left (as on the site's finding rows). Critical #650000, High #C00000, Medium #FF9D00, Low #FFDE21, Informational #7D7D7D.

Never: emoji, icons as decoration, arrows on buttons, eyebrow kickers ("NEW • RESEARCH"), hashtags in the image, stock photos, colour accents, rounded corners.

## 3. Each template

**OG default** (`og-default.html`): the live preview rebuilt: the wheel frieze mirrored and zoomed so the wheel sits right, 58 %, and the lockup 734 px wide in the centre. Change nothing unless the site's default preview changes.

**OG with title** (`og-title.html`): rule frame, the wheel frieze at 46 % pushed right, lockup top-left, the page title in serif 72 px bottom-left, one mono line under it saying where it lives ("TEE Security Handbook · bluethroatlabs.com"). Write the title as it is on the page.

**X header** (`x-header.html`): the elephant frieze at 50 %, the hero line "Assumptions Kill Systems" centred in serif 104 px, the tagline under it in mono. The profile already has the name, bio and link, so the header carries no lockup or URL.

**LinkedIn banner** (`linkedin-banner.html`): the hero temples at 42 % (not mirrored: they carry letters), the same two lines as the X header, starting at x 560 to clear the logo. Keep X and LinkedIn in step when one changes.

**Square post: finding announcement** (`post-square.html`): built like a finding card on the site: a header row (lockup, "Finding disclosure"), a raster band, the severity band ("High" left, "EX-01 · Fixed" right), the partner, the finding title in serif 64 px, one plain line of impact, then "Read the analysis · bluethroatlabs.com/reveries". Set `data-sev` to critical, high, medium, low or info.

**Portrait post: Reveries** (`post-portrait.html`): a header row (lockup, "Reveries"), the post's cover image, the title in serif 84 px (with "#N/M:" for a series), a one- or two-sentence dek, and a footer row ("Read on bluethroatlabs.com/reveries", "Finding 2 of 6"). The title and dek centre themselves in the space.

**GForm header** (`gform-header.html`): the Figma banner: the wheel relief, mirrored, at 60 %, with the lockup 702 px wide in the centre. No copy; the form has its own title.

**Reveries cover** (`reveries-cover.html`): the cover scene full bleed, the bird 48 px top-left, the partner logo top-right (40 px tall), the title bottom-left in serif 72 px. The scene is made per post (see `imagery.md` §8); a curated raster stands in until it exists.

## 4. Copy lengths
Write in sentence case, in the company voice ("we"), short and plain. The serif line is the only display type.

| Template | Display line | Mono lines |
|---|---|---|
| OG with title | ≤ 60 characters (two lines) | one, ≤ 50 |
| X header, LinkedIn | the hero line, ≤ 26 characters | the tagline, one line |
| Square post | finding title ≤ 55 (two lines) | impact ≤ 110 (two lines); link one line |
| Portrait post | ≤ 40 including "#N/M: " (two lines) | dek ≤ 120 (two or three lines) |
| Reveries cover | ≤ 40 including "#N/M: " (two lines) | none |
| OG default, GForm | none (lockup only) | none |

Approved lines to reuse: "Assumptions Kill Systems" (hero), "Domain-specific AI security agents for complex protocol architectures" (tagline), "We build domain-specific AI security agents for complex protocol architectures. One agent per domain. All of them sharing intelligence to stop cascading failures." (description), the tool taglines in the brand foundations, and the CTA labels "Read the analysis", "Talk to Us", "Check out the Handbook". Don't invent stats, tool names or version numbers, and don't put a line after a label.

## 5. Handles and links
- Site: **bluethroatlabs.com** (Reveries: bluethroatlabs.com/reveries)
- X: **x.com/bluethroat_labs** (@bluethroat_labs)
- LinkedIn: **linkedin.com/company/bluethroat-labs**

In images, write the site as "bluethroatlabs.com" (no https, no www). Put handles in the post text, not in the image, except where a template has a link line.

## 6. Finding posts: disclosure
Only post findings that are public and cleared by the program or partner. Then:
- never map a named private protocol to a confidential finding; for confidential ones show severity, status and a short title only, with no partner logo;
- no bounty amounts, dashboard screenshots, or anything pending, disputed, duplicate or rejected;
- severity is Bluethroat's assessment; where a program disagrees, say "Bluethroat-assessed High" in the post text;
- the partner's logo appears only with their consent, in white next to the severity band.

The template ships with generic sample content ("Example Protocol", "EX-01") so nobody posts a fake finding by accident.

## 7. Export and upload
```bash
node scripts/export.mjs ex-01-finding.html --png         # exact size
node scripts/export.mjs x-header.html --png --scale 2    # x-header@2x.png, 3000x1000
```
It finds Chrome on its own, waits for fonts and images, and checks the PNG's size, font fallback and overflow. More options are in `references/tooling.md`. Chrome's Print → Save as PDF also gives an exact-size page.

- **OG images:** upload the PNG to the site and point `og:image` and `twitter:image` at its **absolute** URL (`https://…`; crawlers can't follow a relative path). 1200×630, `twitter:card` `summary_large_image`. Every web template has these tags with `EDIT` notes (`web.md` §1). For a Reveries post, the cover is the OG image. The site default is `https://bluethroatlabs.com/og-image.png`.
- **X header:** Profile → Edit profile → header. Upload the 1500×500 PNG (not the 2× file).
- **LinkedIn:** Page admin → Edit page → Cover image; personal profiles take the same 1584×396 file.
- **Google Form:** Customize theme → Header → Upload, then leave the crop centred.
- **Reveries cover:** upload the 1280×687 PNG as the post's main image in Sanity.
- **Posts:** upload the PNG as is; don't let the platform add filters or crops (1:1 and 4:5 are native on X and LinkedIn).

## 8. Checklist
- [ ] Exact size (the export prints it) and the right file for the platform.
- [ ] One raster from the library, opacity only; letters not mirrored.
- [ ] One serif line; everything else Geist Mono; sentence case.
- [ ] Nothing important in the platform's covered or cropped areas.
- [ ] Real handles; no invented stats, names or versions; no eyebrow, emoji or hashtags in the image.
- [ ] Finding posts cleared for public, generic samples replaced, severity band matches the stated severity.
- [ ] Looked at at 100 % and at phone size (about 400 px wide): the display line still reads.

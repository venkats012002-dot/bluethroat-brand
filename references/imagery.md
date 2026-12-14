# Imagery

How Bluethroat uses pictures: the vertical-line raster, the curated library, where each image goes and how strong, the Devanagari letters, what subjects are allowed, how to make a new raster, Reveries covers and partner logos.

## Contents
1. The raster look
2. The curated library
3. Which raster for which slot
4. Type on imagery
5. Devanagari letters
6. Heritage, not religion
7. Making a new raster (`scripts/raster.py`)
8. Reveries covers
9. Partner logos
10. Checklist

---

## 1. The raster look

Every picture in the brand is a **greyscale vertical-line raster**: thin vertical lines, evenly spaced, top to bottom, whose brightness carries the image. Up close you see the lines; from a distance you see the subject. The lines are part of the picture, not a stripe pattern laid over it.

What the live site's images measure (and what `raster.py` reproduces):

| Property | Value |
|---|---|
| Line spacing | **0.35–0.6 % of the image width**, typically 0.4 % (about 5 px on a 1260 px image) |
| Tone | dark-leaning: mean **40–90 of 255**; highlights silver-grey, rarely pure white |
| Line profile | bright crest, dark gap; the gap keeps about **a quarter** of the crest's brightness |
| Grey levels | about 28 (slightly posterised, matte) |
| Edges | stepped, slightly pixelated in short vertical runs |
| Colour | none. Pure greyscale, no tint |
| Letters | grey Devanagari vowels scattered in the dark areas (section 5) |

Never: horizontal scanlines, dot halftones, checkerboard dithering, glitch, colour fringes, glows, heavy grain, thick barcode stripes, or a uniform stripe overlay that ignores the picture.

UI textures (button fills, wipes, the map plate) use fixed screen pitches (3–5 px) instead; that's motion and UI, not imagery.

## 2. The curated library

`assets/images/`. **Use only these** in anything published. New images are made with `raster.py` and join the library after the designer approves them.

| File | Size | Subject | Use it for | Letters | Notes |
|---|---|---|---|---|---|
| `temple-towers-dark.png` | 1260×708 | rock-cut temple towers and relief | web hero, LinkedIn banner, large backgrounds | yes | the live hero; dense letters bottom-left |
| `wheel-frieze-wide.png` | 1024×342 | chariot-wheel temple wall | OG images, deck title and team slides, GForm header | **no** | the one image you may mirror (wheel to the right); upscales well to 2.2× |
| `wheel-frieze-band.png` | 1248×205 | same wall, as a band | page-header bands (/reveries, /join) | no | full opacity in page headers, as live /reveries |
| `frieze-elephants-dark.png` / `-light` | 2496×800 | elephant procession frieze with balustrade | section-header strips, footer band, X header | yes | the site's strip; the only large-format band; `-light` for light pages |
| `temple-river.png` | 1500×500 | temples by a river | CTA bands, wide banners | yes | the lightest image (bright sky): use ≤ 40 % behind type |
| `courtyard-dark.png` | 1024×576 | carved courtyard and shrines, very dark | backgrounds that carry a lot of type, Reveries cover stand-in | yes | mean 20: safe behind any title |
| `courtyard-band.png` | 998×296 | the same, as a band | report finding header band | yes | |
| `corridor-dark.png` | 1184×668 | pillared corridor receding | product (tool) hero (the template's default), finding posts, article headers | yes | **pre-faded**: its alpha is a flat 70 %, so it already looks like a 70 % raster. Never fade it again: in the product hero it takes `.bt-phero__img--prefaded` (opacity 1) |
| `procession-relief.png` | 1024×576 | relief: elephants, chariot, figures | Reveries posts, article headers | yes | bright: give it its own band, not text on top |
| `council-hall-dark.png` / `-light` | 1240×1043 | pillared council hall with a map table | Join, team, "how we work" pages | yes (faint) | soft vignette baked in |
| `mandapa-dark.png` / `-light` | 1248×1056 | pillared mandapa interior | Join, large square slots | yes | |
| `temple-facade-cutout.png` | 1483×1440 | temple façade, transparent edges | story panels on the web (25 % dark / 45 % light) | faint | a doorway: keep it ghosted, never the main image |
| `pillar-cutout.png` | 1413×1440 | carved pillar, transparent edges | story panels (as above, flipped) | faint | |
| `og-default.png` | 1200×630 | the live link preview, lockup baked in | as is, for pages with no cover | no | to change it, edit `templates/social/og-default.html` |
| `pictograms/` | 168–384 | bug, cubes, handbook, quote marks | small raster icons (work cards, testimonials) | no | not UI icons: UI icons are lucide |

**Never use** the crowned sculpted face (Figma image 4789, an early "fold-1-dark-a" raster). It reads as a deity.

**Mirroring:** only the two wheel friezes. Every other image carries Devanagari letters, and mirroring turns them backwards.

**Scaling:** downscaling is safe. Upscaling up to about 2.2× is fine for these rasters (the lines get chunkier, as on the live OG). Past that, make a new raster at the size you need. Never judge the lines from a scaled preview: browsers make moiré that isn't in the file. Check at 1:1.

## 3. Which raster for which slot

**Opacity is the darkening tool.** No colour overlays, no added gradients, no glows, no blur. There is one exception, and it is already built: the product (tool) hero's dark fade under the copy, which comes from the designer's signed-off BlueTriager hero (`.bt-phero::after`). Don't add a gradient anywhere else, and don't remove that one. Images are always cropped hard by a cell edge or the rule frame; they overflow their box and the box clips them.

"Opacity" below is the CSS opacity you set. A pre-faded file (alpha baked in) is noted.

| Format | Slot | Raster | Opacity |
|---|---|---|---|
| Web | home hero | `temple-towers-dark`, over #191919. Home only | 50 % |
| Web | **product (tool) hero** | `corridor-dark` (pre-faded: CSS opacity 1, with `--prefaded`); or one of `council-hall-dark`, `mandapa-dark`, `courtyard-dark` at 70 %, on black, with the built-in fade. One raster per tool page; never `temple-towers-dark` (the home hero) | 70 % effective |
| Web | section-header strip, footer band | `frieze-elephants-dark` / `-light` | 100 % |
| Web | page header (Reveries, Join style) | `wheel-frieze-band`, #F2F2F2 serif on top in both themes | 100 % (live /reveries; live /join dims it to 40 % in dark, the Figma to 30 %: the kit follows /reveries) |
| Web | CTA box | `temple-river` (behind a solid #191919 card) | 20 % dark / 40 % light |
| Web | story panels | façade / pillar cutouts, feathered mask | 25 % dark / 45 % light |
| Web | article cover, Reveries thumbnail | the post's own cover (stand-ins: `procession-relief`, `corridor-dark`) | 100 % |
| Web | work-card pictogram | `pictograms/*` | 50 % dark (`.bt-picto`) |
| Deck | cover, talk cover | `wheel-frieze-wide`, mirrored | 70 % |
| Deck | team, speaker | `wheel-frieze-wide`, mirrored | 60 % |
| Deck | CTA | `courtyard-dark` (also `temple-river`, `corridor-dark`, `procession-relief`) | 60 % |
| Deck | content-slide ghost | `pillar-cutout` or `temple-facade-cutout` (pre-faded to the Figma 20 % look), at most once per slide | 100 % (pre-faded) |
| Report | cover band, finding band | `courtyard-dark`, `courtyard-band` | 100 % (dark images) |
| Report | closing band | `wheel-frieze-wide`, mirrored, vector lockup on top | 100 % |
| Social | OG default | `wheel-frieze-wide`, mirrored, zoomed 2.2× | 58 % |
| Social | OG with title, banners | as in each template | 42–60 % |
| Social | posts | an image band of its own, no type on it | 100 % |
| Social | Reveries cover | the cover scene, full bleed | 100 % (keep the scene dark) |
| Poster, flowchart | — | **no imagery**: the ruled bands or the plain #0A0A0A canvas | — |

**Choosing a tool hero.** The designer hasn't assigned a raster to each tool. Pick one that no other tool page uses, keep the copy zone (bottom-left) dark, and say which one you chose when you hand the page over. The template's default, `corridor-dark`, is the BlueTriager sample's. A new subject for a tool is a new raster (`raster.py`, §7) and goes to the designer first.

## 4. Type on imagery
- **Serif display only.** Instrument Serif in #F2F2F2 may sit directly on a raster (titles, the hero, a cover title), with no scrim, when the image behind it is dark: the image at its opacity should average below about 30 % brightness where the type sits.
- **Mono body text never sits on a raster.** Put it in a solid cell (#191919 or #0A0A0A) that overlaps or adjoins the image, as the site's hero intro does.
- Keep the busy part of the image (the wheel, the bright shrine) away from the type: move the crop, or mirror the wheel frieze.
- The lockup on imagery is always white.

## 5. Devanagari letters
The letters are texture: an echo of the name (Neelkanth, the blue-throated one), not words.
- They sit **only in the darker areas** of an image (tones below about 42 %).
- They are **grey** (about #757575–#858585), never white, never coloured, partly cut by the lines.
- They are **scattered in loose clusters** on a grid, upright, unrotated.
- They are **never text to read**: no words, names, mantras or slogans in Devanagari, and never used as a typeface in layouts. The default set is the vowels (अ आ इ ई उ ऊ ए ऐ ओ औ ऋ ॠ ऌ).
- Never mirror an image that has them (section 2), and never add letters on top of a finished image: they belong inside the raster, made by `raster.py`.
- The face is Kohinoor Devanagari (macOS), as the live site renders it.

## 6. Heritage, not religion
Bluethroat means Neelkanth, but the team keeps religion out of the brand and goes to **heritage** instead: South Indian and Chola architecture and craft. (This is an internal rule; don't write "heritage, not religion" in public copy.)

**In:**
- temple architecture **as architecture**: gopurams, vimanas, mandapams, pillars, corridors, courtyards, stepwells, forts, walls;
- stone reliefs and friezes of elephants, processions, chariot wheels, balustrades;
- old court and fort scenes: gatekeepers, couriers, scrolls, seals, ledgers, palm-leaf manuscripts (Reveries covers);
- landscapes with temples, rivers, kattumarams; kolam; elephants.

**Out:**
- deities, idols, crowned or sculpted faces that read as gods, sanctum interiors with idols;
- worship, ritual, priests, offerings, lamps used as ritual;
- religious symbols (Om, trishul, lingam, swastika, tilak) and scripture as text;
- Western fantasy (castles, dragons, Gothic walls, medieval chrome), brass or gilded looks;
- colour of any kind, and identifiable modern people.

When in doubt, crop to the architecture, or pick another image.

## 7. Making a new raster (`scripts/raster.py`)

**No terminal?** Open `tools/raster/index.html` in Chrome or Safari (it works from disk, nothing to install). Drop or paste a photo, pick the **Site** look, set the output width, export a PNG. Hold C to compare with the original; judge the lines at 1:1. Its `README.md` lists every setting. Claude and scripts use `raster.py` below; both make the same look.

Install once (Python 3.9+):

```bash
python3 -m pip install pillow numpy
```

Then, from the skill folder:

```bash
python3 scripts/raster.py photo.jpg out.png                              # Site look, 2048 wide
python3 scripts/raster.py photo.jpg out.png --look site --width 2400     # wider
python3 scripts/raster.py scene.png cover.png --size 1280x687            # exact size, crop-to-fill (Reveries cover)
python3 scripts/raster.py scene.png cover.png --size 1280x687 --focus 0.5,0.3   # move the crop up
python3 scripts/raster.py photo.jpg strip.png --light                    # light-theme version (grey ground)
python3 scripts/raster.py photo.jpg plain.png --no-letters               # lines only
python3 scripts/raster.py --help                                         # everything
```

| Look | For | What it does |
|---|---|---|
| `site` (default) | almost everything | the live site's look: 0.4 % lines, dark-leaning, grey vowels in the shadows |
| `dense` | dramatic dark images, poster backgrounds | darker, deeper shadows, no letters |
| `lined` | light sources you want to keep light | silver ground, wider, discernible lines, no letters |
| `letters` | special use only | the whole picture built from Devanagari letters |

**Auto-exposure.** `site` and `dense` pull any photo to the site's dark-leaning tone before rastering (`--expose 0.21` is the default target; `--expose 0` turns it off). So a bright, overcast photo still comes out like the site's images. Light-mode versions come from `--light`, not from a light source.

**Sizes.** Make the raster at the size it will be used (the line spacing is a share of the width):

| Use | Command |
|---|---|
| Reveries cover | `--size 1280x687` |
| OG / link preview | `--size 1200x630` |
| Deck background (1600×900 slide) | `--size 3200x1800`, shown at 1600 |
| Web hero | `--width 2520` |
| Print | `--width 3000` or more |

**Good sources:** sharp, well-lit photos or renders of the subjects in section 6, with clear shapes and some dark areas (letters need shadows to live in). Flat, hazy or very busy photos make mush. Check the result at 1:1, then at the size it will be seen.

**Fonts.** Letters use Kohinoor Devanagari on a Mac, else Noto Sans Devanagari if installed (`--font path` to choose). Without libraqm, Pillow can't shape multi-part letters (अं, क्ष); the script skips those and says so.

**Status.** These parameters were measured from the site's images and checked against `temple-towers-dark.png` (same tone, line period and gap ratio). The designer hasn't signed the tool off; send new images to the designer before they join the library.

## 8. Reveries covers
`templates/social/reveries-cover.html`, 1280×687. It is the article's cover in Sanity and its link preview.

- **The idea:** a monochrome scene from an old Indian court or fort that tells the bug as a **visual analogy**: trust checks become gatekeepers, seals, scrolls and couriers, and the failure shows in one clear detail (a seal nobody checks, a gate left open).
- **Layout (the designer's):** the white bird top-left, the partner's logo top-right, the serif title bottom-left, "#N/M: Title". No rules, no other text.
- **The scene keeps the bottom-left third dark and empty, and the top corners plain**, so the bird, logo and title sit on quiet ground.
- **Prompt recipe** (for an image model): "black-and-white historical illustration, detailed digital painting with fine etched linework, carved sandstone arches and jaali lattice, figures in turbans and angarkhas, oil-lamp chiaroscuro, deep blacks, cinematic and serious; keep the bottom-left third dark and empty and the top corners plain wall. No text, letters, numbers, signage, logos, watermark, border or colour." Midjourney: `--ar 16:9 --style raw --no text, letters, logo, colour`.
- **Process:** generate the scene → `raster.py scene.png scene-raster.png --size 1280x687` → `node scripts/new.mjs reveries-cover <dest-dir>` → put the raster in the copy's `<img>` → title and logo → `node scripts/export.mjs reveries-cover.html --png`.
- No deities, temples' sanctums or ritual in the scene (section 6). Courts, gates, archives and messengers carry the story.

## 9. Partner logos
- **Colour:** a partner logo is the one place, besides severity, where colour may appear: the site and Figma show Phala lime, Secret orange-red and Monad violet in their own colours. Use the **white (monochrome) version** next to any severity colour, on finding posts, and wherever a red or orange logo could read as a severity (the founder's note: a red Secret logo beside red severity reads as "they only find bugs in Secret"). Monochrome everywhere is suggested and still open with the designer. Never recolour a logo to anything but white.
- **Size:** 40 px tall on covers and posts; 14–28 px on slides and diagrams. Give it the same clear space as the bird (at least half the bird's height).
- **Placement:** top-right on Reveries covers; the partner row on finding posts; a co-brand lockup on event posters as bird + "Bluethroat Labs" + a thin × + the partner logo.
- **Never** next to a confidential finding, never on a finding the partner hasn't cleared for public, and never touching the bird.
- **Files:** the skill ships no partner logos. Ask the partner for their official SVGs, including a white one, or ask the designer, who holds the ones used before. Never trace or redraw a logo.

## 10. Checklist
- [ ] Image is from `assets/images/` (or a new raster the designer approved).
- [ ] No deity, idol, ritual, symbol, colour or fantasy subject; not the crowned face.
- [ ] Only opacity changes it: no overlays, gradients, glows, tints or blur (the product hero's built-in fade is the one exception).
- [ ] A pre-faded file (`corridor-dark`, the cutouts) isn't faded a second time.
- [ ] Mirrored only if it is a wheel frieze.
- [ ] Serif titles only on dark parts; mono text in solid cells.
- [ ] Letters only from the raster, grey, in shadows, unreadable as words.
- [ ] Checked at 1:1 for moiré and mush.

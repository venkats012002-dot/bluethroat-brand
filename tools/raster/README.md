# Bluethroat Raster

Turns any image into the site's monochrome vertical raster (the look in
`~/Downloads/monochrome_vertical_raster_reference_analysis.md` and in bluethroatlabs.com's own images),
with the Devanagari glyph layer the site uses. Open `index.html` in Chrome or Safari; nothing to install.

- **Load:** drop an image anywhere, paste it (⌘V), open one (⌘O), or use the sample (a Chola temple from the map).
- **Looks:** Site (matches the site's images), Dark, dense (reference 1), Light, lined (reference 2), Devanagari (the whole picture built from letters).
- **Settings:** frame (crop, focus, output width), tone, raster, finish (ink/paper greys from the reference palette, grey steps, grain, vignette), Devanagari, export. Double-click a slider's name to reset it.
- **Sizes are relative:** line spacing, letter size and fragments are % of the output width, so a look holds at any export size. The px readout is at the current width.
- **Lines:** "Brightness · site" lets each line's brightness follow the tone (grey crests in shadow, white in light, dark gaps), as the site's images do. "Width · print" is a crisp line screen whose line width follows the tone.
- **Devanagari:** Scatter (the site's grey vowels in clusters over the darker tones) or Full image (every cell a letter, picked by ink weight when "By tone"). Sets: the site's hover vowels, the 404 page's varnamala, consonants, numerals, or your own letters. Typefaces: Kohinoor Devanagari (what the site falls back to on a Mac), Noto Sans, Mukta, Tiro.
- **View:** Fit uses an exact area-average downscale, so there's no fake moiré. Use 1:1 to judge the real pixels. Hold C (or the Original button) to compare.
- **Export:** PNG, JPG or WebP at the full output size, always rendered at 100%.

Everything is computed on the CPU (2048² in about 0.3–0.6 s). While you drag a slider, a draft at about 1100 px shows; the full size follows when you let go.

`assets.js` holds the UI fonts and the sample as data URLs (a page opened from disk can't read pixels from a file image).
Rebuild it with `python3 tools/make_assets.py` after changing `sample.jpg`.

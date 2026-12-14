#!/usr/bin/env python3
"""Bluethroat raster: turn any image into the brand's vertical-line raster, with the Devanagari layer.

    python3 scripts/raster.py input.jpg out.png --look site --width 2400 [--no-letters] [--light]

Install once:  python3 -m pip install pillow numpy      (nothing else; no GPU, no network)

Looks (presets, all sizes are % of the output width so a look holds at any size):
    site     the live site's images: dark-leaning, fine lines, grey Devanagari vowels in the shadows (default)
    dense    "Dark, dense": darker, deeper shadows, no letters. Dramatic heroes, poster backgrounds
    lined    "Light, lined": for LIGHT sources (pale stone, overcast sky). Silver ground, discernible lines
    letters  the whole picture built from Devanagari letters over a faint trace of the image (special use)

Useful flags:
    --size 1280x687      crop-to-fill to an exact output size (e.g. a Reveries cover); --focus 0.5,0.3 moves the crop
    --aspect 16:9        crop to an aspect ratio (orig, 1:1, 4:5, 16:9, 3:2, 2:1, 3:1, 4:1) at --width
    --light              light-theme version (grey ground, white crests), like frieze-elephants-light.png
    --no-letters         lines only
    --letters varna      letter set: vowels (default), varna, consonants, numerals; or --text "ब्लू थ्रोट"
    --pitch 0.40         line spacing in % of width (keep 0.35-0.6); --density 0.55 letter amount (0-1)
    --set key=value      override any pipeline parameter (see LOOKS below), repeatable
    --seed 7             letter placement seed (Shuffle)

This is a port of the team's Bluethroat Raster web tool: same pipeline, same hash, same
parameter names. The "site" look is retuned against the live hero (assets/images/temple-towers-dark.png): finer
lines (0.40 % vs 0.48 %), shallower line depth (0.60 vs 0.95, so gaps keep about a quarter of the crest, as
measured), harder edges, more letters, silver paper (#F0F0F0), plus auto-exposure (--expose) so light photos land
in the site's dark-leaning band. Re-raster of the hero matched its mean tone (52 vs 52), period and gap ratio.
Judge the result at 1:1. Scaled previews of fine stripes show moire that is not in the file.
"""
import argparse
import os
import sys
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, features

# --------------------------------------------------------------------------------------------- looks
SITE = dict(
    # tone
    bright=0.0, contrast=0.2, gamma=1.1, black=0.0, white=1.0, clarity=0.25, invert=False,
    expose=0.21,   # auto exposure: mean tone the picture is pulled to before the lines (0 = off). Site images: 0.2-0.3
    # lines
    pitch=0.40, model="shade", depth=0.60, shape=0.45, sample="line", frag=0.30, vary=0.2,
    protS=0.15, protH=0.0, phase=0.0, ink=0.0, paper=0.94, steps=28, grain=0.02,
    vig=0.0, vigSize=0.7, vigTone=0.3,
    # Devanagari layer
    gOn=True, gMode="scatter", gSize=1.1, gSpX=1.45, gSpY=1.6, gDensity=0.55, gClump=0.7, gCluster=4,
    gLo=0.0, gHi=0.42, gToneMode="fixed", gTone=0.46, gOpacity=0.9, gEmbed=0.45, gSeed=7, gPick="random",
    gBg=0.03, gGround=0.15, gGain=1.2,
)
LOOKS = {
    "site": dict(SITE),
    "dense": dict(SITE, bright=-0.06, contrast=0.4, gamma=1.25, pitch=0.5, depth=0.85, shape=0.10, frag=0.25,
                  vary=0.25, protS=0.45, protH=0.10, paper=0.816, steps=40, grain=0.03, gOn=False, expose=0.18),
    "lined": dict(SITE, bright=0.10, contrast=0.10, gamma=0.78, clarity=0.15, pitch=0.62, depth=0.60, shape=0.35,
                  frag=0.12, vary=0.15, protS=0.0, protH=0.20, ink=0.141, paper=0.898, steps=40, grain=0.015,
                  gOn=False, expose=0.0),
    "letters": dict(SITE, contrast=0.35, gamma=1.0, clarity=0.35, depth=0.70, paper=1.0, gMode="full", gSize=1.3,
                    gSpX=1.15, gSpY=1.3, gGain=1.25, gBg=0.02, gGround=0.12, gOpacity=1.0, gEmbed=0.70,
                    gPick="tone", expose=0.42),
}
ALIASES = {"dark": "dense", "light-lined": "lined", "devanagari": "letters", "full": "letters"}

LETTER_SETS = {
    # the site's hover-scramble letters; the default
    "vowels": "अ आ इ ई उ ऊ ए ऐ ओ औ अं अः ऋ ॠ ऌ",
    # the site's 404 "rain": the full varnamala
    "varna": "अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह "
             "क्ष त्र ज्ञ श्र ० १ २ ३ ४ ५ ६ ७ ८ ९",
    "consonants": "क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ श्र",
    "numerals": "० १ २ ३ ४ ५ ६ ७ ८ ९",
}

FONT_CANDIDATES = [  # (path, ttc index). Kohinoor is what the live site renders on a Mac.
    ("/System/Library/Fonts/Kohinoor.ttc", 0),
    ("/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc", 0),
    ("/System/Library/Fonts/Supplemental/DevanagariMT.ttc", 0),
    ("/Library/Fonts/NotoSansDevanagari-Regular.ttf", 0),
    (os.path.expanduser("~/Library/Fonts/NotoSansDevanagari-Regular.ttf"), 0),
    ("/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf", 0),
    ("/usr/share/fonts/opentype/noto/NotoSansDevanagari-Regular.otf", 0),
    ("/usr/share/fonts/noto/NotoSansDevanagari-Regular.ttf", 0),
    ("C:/Windows/Fonts/Nirmala.ttf", 0),
    ("C:/Windows/Fonts/mangal.ttf", 0),
]
RAQM = features.check("raqm")


# --------------------------------------------------------------------------------------------- helpers
def hash_(x, y, s):
    """The tool's integer hash -> [0, 1). Same numbers as the browser, so letter placement reproduces."""
    x = np.asarray(x, np.int64).astype(np.uint32)
    y = np.asarray(y, np.int64).astype(np.uint32)
    with np.errstate(over="ignore"):
        h = (x * np.uint32(374761393)) ^ (y * np.uint32(668265263)) ^ (np.uint32(s) * np.uint32(1274126177))
        h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
        h ^= h >> np.uint32(16)
    return h.astype(np.float64) / 4294967296.0


def vnoise(x, y, s):
    xi, yi = np.floor(x), np.floor(y)
    fx, fy = x - xi, y - yi
    u, v = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = hash_(xi, yi, s), hash_(xi + 1, yi, s)
    c, d = hash_(xi, yi + 1, s), hash_(xi + 1, yi + 1, s)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def box_blur(a, r):
    """Two box passes each way (about a gaussian), edge-clamped, like the tool."""
    for _ in range(2):
        for ax in (1, 0):
            p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(2)], mode="edge")
            c = np.cumsum(p, axis=ax, dtype=np.float64)
            c = np.insert(c, 0, 0, axis=ax)
            n = a.shape[ax]
            a = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, np.arange(0, n), axis=ax)) / (2 * r + 1)
    return a


def find_font(path=None):
    if path:
        if not os.path.exists(path):
            sys.exit(f"raster: font not found: {path}")
        return path, 0
    for p, i in FONT_CANDIDATES:
        if os.path.exists(p):
            return p, i
    return None, 0


def split_letters(text):
    """Split into grapheme clusters (a letter plus its combining marks). Without libraqm, Pillow cannot shape
    multi-codepoint clusters (अं अः and conjuncts), so those are dropped with a note."""
    chars = []
    for tok in text.split():
        cl = ""
        for ch in tok:
            if cl and (0x0900 <= ord(ch) <= 0x0903 or 0x093A <= ord(ch) <= 0x094F or 0x0951 <= ord(ch) <= 0x0957
                       or 0x0962 <= ord(ch) <= 0x0963 or (cl.endswith("\u094D"))):
                cl += ch          # combining mark or the consonant after a virama: same cluster
            else:
                if cl:
                    chars.append(cl)
                cl = ch
        if cl:
            chars.append(cl)
    if not RAQM:
        simple = [c for c in chars if len(c) == 1]
        if len(simple) < len(chars):
            print(f"raster: note: Pillow has no libraqm here, so {len(chars) - len(simple)} multi-part letters "
                  f"(e.g. अं, क्ष) are skipped. Single letters are unaffected.", file=sys.stderr)
        chars = simple or chars
    return chars


# --------------------------------------------------------------------------------------------- pipeline
def auto_gamma(L, S):
    """Pick the midtone gamma that brings the toned picture's mean to S['expose'] (bisection on a small copy).
    This is what lets any photo, light or dark, land in the site's dark-leaning band."""
    if not S.get("expose"):
        return S["gamma"]
    h, w = L.shape
    k = max(1, w // 320)
    small = L[::k, ::k]
    lo, hi = 0.25, 8.0
    for _ in range(24):
        mid = (lo * hi) ** 0.5
        m = tone(small, dict(S, gamma=mid, clarity=0)).mean()
        lo, hi = (mid, hi) if m > S["expose"] else (lo, mid)
    return (lo * hi) ** 0.5


def tone(L, S):
    v = 1 - L if S["invert"] else L
    v = np.clip((v - S["black"]) / (max(S["white"], S["black"] + 0.01) - S["black"]), 0, 1)
    b = S["bright"]
    v = v + (1 - v) * b * 0.7 if b >= 0 else v * (1 + b * 0.7)
    v = v ** S["gamma"]
    p = 2 ** (S["contrast"] * 1.6)
    v = np.where(v < 0.5, 0.5 * (2 * v) ** p, 1 - 0.5 * (2 * (1 - v)) ** p)
    if S["clarity"] > 0:
        B = box_blur(v, max(1, round(v.shape[1] * 0.012)))
        v = np.clip(v + S["clarity"] * 1.5 * (v - B), 0, 1)
    return v


def glyph_ramp(chars, font_path, font_index):
    """Sort letters by ink coverage, light -> heavy (the tool's 'by tone' pick)."""
    f = ImageFont.truetype(font_path, 44, index=font_index)
    cov = []
    for c in chars:
        im = Image.new("L", (64, 64), 0)
        ImageDraw.Draw(im).text((32, 32), c, font=f, anchor="mm", fill=255)
        cov.append(np.asarray(im, np.float64).sum())
    return [c for _, c in sorted(zip(cov, chars))]


def glyph_layer(T, S, chars, font_path, font_index):
    H, W = T.shape
    fs = max(4, S["gSize"] / 100 * W)
    cw, ch = fs * S["gSpX"], fs * S["gSpY"]
    cols, rows = int(np.ceil(W / cw)) + 1, int(np.ceil(H / ch)) + 1
    ox, oy = (W - (cols - 1) * cw) / 2, (H - (rows - 1) * ch) / 2
    img = Image.new("LA", (W, H), (0, 0))
    dr = ImageDraw.Draw(img)
    kw = dict(layout_engine=ImageFont.Layout.RAQM) if RAQM else {}
    f = ImageFont.truetype(font_path, round(fs), index=font_index, **kw)
    seed, cl, sharp = int(S["gSeed"]), max(0.5, S["gCluster"]), 1 + S["gClump"] * 1.4
    ramp = glyph_ramp(chars, font_path, font_index) if S["gPick"] == "tone" else None
    full = S["gMode"] == "full"
    for r in range(rows):
        for q in range(cols):
            cx, cy = ox + q * cw, oy + r * ch
            t = np.mean([T[int(np.clip(round(cy + j * ch * .3), 0, H - 1)), int(np.clip(round(cx + i * cw * .3), 0, W - 1))]
                         for j in (-1, 0, 1) for i in (-1, 0, 1)])
            if full:
                v = min(1.0, t * S["gGain"])
            else:
                if t < S["gLo"] or t > S["gHi"]:
                    continue            # letters live only in the darker areas
                w = (1 - S["gClump"]) * hash_(q, r, seed) + S["gClump"] * vnoise(q / cl, r / cl, seed + 11)
                if np.clip((w - 0.5) * sharp + 0.5, 0, 1) < 1 - S["gDensity"]:
                    continue
                v = S["gTone"] if S["gToneMode"] == "fixed" else float(np.clip(t + (1 if t < .5 else -1) * S["gTone"] * .7, 0, 1))
            if ramp:
                c = ramp[int(round((v if full else t) * (len(ramp) - 1)))]
            else:
                c = chars[int(hash_(q, r, seed + 3) * len(chars))]
            dr.text((cx, cy), c, font=f, anchor="mm", fill=(round(v * 255), round(S["gOpacity"] * 255)))
    a = np.asarray(img).astype(np.float64) / 255
    return a[..., 0], a[..., 1]   # value, alpha


def load_and_frame(src, W=None, size=None, aspect="orig", focus=(0.5, 0.5)):
    """Open, honour EXIF rotation, flatten transparency onto black, crop to aspect/size, resize (Lanczos)."""
    im = ImageOps.exif_transpose(Image.open(src))
    if im.mode in ("RGBA", "LA", "PA") or (im.mode == "P" and "transparency" in im.info):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (0, 0, 0, 255))
        bg.alpha_composite(im)
        im = bg
    im = im.convert("RGB")
    sw, sh = im.size
    if size:
        W, H = size
        ar = W / H
    else:
        ar = None if aspect in (None, "orig") else (lambda a, b: a / b)(*map(float, aspect.split(":")))
        H = None
    if ar:
        cw, ch = (sw, sw / ar) if sw / sh < ar else (sh * ar, sh)
        x0 = (sw - cw) * min(1, max(0, focus[0]))
        y0 = (sh - ch) * min(1, max(0, focus[1]))
        im = im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch)))
        sw, sh = im.size
    if H is None:
        H = max(16, round(W * sh / sw))
    return im.resize((W, H), Image.LANCZOS)


def raster(src, S, size=None, aspect="orig", focus=(0.5, 0.5), letters="vowels", text=None, font=None, light=False,
           verbose=False):
    t0 = time.time()
    im = load_and_frame(src, S["width"], size, aspect, focus)
    W, H = im.size
    a = np.asarray(im).astype(np.float64) / 255
    L = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    g = auto_gamma(L, S)
    T = tone(L, dict(S, gamma=g))

    gv = ga = np.zeros_like(T)
    if S["gOn"]:
        fpath, fidx = find_font(font)
        if not fpath:
            print("raster: no Devanagari font found (Kohinoor Devanagari or Noto Sans Devanagari). "
                  "Letters are off; pass --font /path/to/NotoSansDevanagari-Regular.ttf", file=sys.stderr)
            S = dict(S, gOn=False)
        else:
            chars = split_letters(text if text else LETTER_SETS[letters])
            gv, ga = glyph_layer(T, S, chars, fpath, fidx)

    base = S["gBg"] + (T - S["gBg"]) * S["gGround"] if (S["gOn"] and S["gMode"] == "full") else T
    P = max(1.2, S["pitch"] / 100 * W)
    phi = S["phase"] * P
    fpx = S["frag"] / 100 * W
    bh = round(fpx) if fpx >= 1.5 else 1
    if bh > 1:   # hold tone over blocks of bh rows: the stepped, slightly pixelated edges
        nb = -(-H // bh)
        pad = np.pad(base, ((0, nb * bh - H), (0, 0)), mode="edge")
        base = np.repeat(pad.reshape(nb, bh, W).mean(1), bh, 0)[:H]

    SS = 4   # 4x horizontal supersampling
    xs = np.arange(W)[None, :] + (np.arange(SS)[:, None] + 0.5) / SS
    u = (xs + phi) / P
    li = np.floor(u).astype(int)
    fr = u - li
    line_mode = S["sample"] == "line"
    if line_mode:   # each line's tone = mean across its whole column span, per row block
        nL = li.max() + 1
        edges = np.clip(np.ceil(np.arange(nL + 1) * P - phi - 0.5).astype(int), 0, W)
        c = np.concatenate([np.zeros((H, 1)), np.cumsum(base, 1)], 1)
        x0 = edges[:-1]
        x1 = np.maximum(edges[1:], np.minimum(x0 + 1, W))
        x0 = np.minimum(x0, W - 1)
        LT = (c[:, x1] - c[:, x0]) / (x1 - x0)
    Lidx = np.arange(li.max() + 1)
    amp = np.clip(S["depth"] * (1 + S["vary"] * 0.6 * (hash_(Lidx, 1, 99) - 0.5)), 0, 1)
    off = S["vary"] * 0.1 * (hash_(Lidx, 2, 99) - 0.5)
    shade = S["model"] == "shade"
    hard = 1 + S["shape"] * 6 if shade else 0.5 + S["shape"] * 9.5
    cosv = np.cos(2 * np.pi * fr)
    prof = np.clip(cosv * hard, -1, 1) if shade else cosv
    acc = np.zeros((H, W))
    emb = S["gEmbed"]
    for k in range(SS):
        t = (LT[:, li[k]] if line_mode else base) + off[li[k]]
        t = t + (gv - t) * ga * emb           # embedded share of the letters: the lines cut through them
        A = np.broadcast_to(amp[li[k]], t.shape).copy()
        if S["protS"] > 0:
            A *= 1 - S["protS"] * (1 - smoothstep(0, 0.3, t))
        if S["protH"] > 0:
            A *= 1 - S["protH"] * smoothstep(0.7, 1, t)
        if shade:
            o = t * (1 + A * prof[k])
        else:
            o = t + A * (np.clip(0.5 + (prof[k] + 2 * t - 1) * hard, 0, 1) - t)
        acc += np.clip(o, 0, 1)
    o = acc / SS
    o += (gv - o) * ga * (1 - emb)            # the rest of the letters sit on top
    yy, xx = np.mgrid[0:H, 0:W]
    o += S["grain"] * (hash_(xx & 255, yy & 255, 5) - 0.5)
    if S["vig"] > 0:
        rad = min(W, H) / 2
        r = np.hypot((xx + .5 - W / 2) / rad, (yy + .5 - H / 2) / rad)
        o += (S["vigTone"] - o) * S["vig"] * smoothstep(S["vigSize"], S["vigSize"] + 0.55, r)
    o = np.clip(o, 0, 1)
    if light:
        # light-theme version (like frieze-elephants-light.png): a mid-grey ground, crests and letters near white
        o = 1 - (1 - o) ** 2
        ink, paper = 0.55, 1.0
    else:
        ink, paper = S["ink"], S["paper"]
    if S["steps"] < 256:
        q = S["steps"] - 1
        o = np.round(o * q) / q
    out = Image.fromarray(((ink + (paper - ink) * o) * 255).round().astype(np.uint8))
    if verbose:
        print(f"raster: {W}x{H}, line period {P:.2f}px, midtone gamma {g:.2f}, letters {'on' if S['gOn'] else 'off'}, "
              f"{time.time() - t0:.1f}s", file=sys.stderr)
    return out


# --------------------------------------------------------------------------------------------- CLI
def parse_size(s):
    try:
        w, h = s.lower().split("x")
        return int(w), int(h)
    except Exception:
        raise argparse.ArgumentTypeError("size must look like 1280x687")


def parse_value(v):
    if v.lower() in ("true", "on", "yes"):
        return True
    if v.lower() in ("false", "off", "no"):
        return False
    try:
        return float(v)
    except ValueError:
        return v


def main(argv=None):
    ap = argparse.ArgumentParser(
        prog="raster.py", description="Bluethroat vertical-line raster with the Devanagari layer.",
        formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__.split("Useful flags:")[1])
    ap.add_argument("input", help="source image (jpg, png, webp ...)")
    ap.add_argument("output", nargs="?", help="output .png/.jpg/.webp (default: <input>-raster-WxH.png)")
    ap.add_argument("--look", default="site", help="site | dense | lined | letters (default site)")
    ap.add_argument("--width", type=int, default=2048, help="output width in px (default 2048)")
    ap.add_argument("--size", type=parse_size, help="exact output WxH, crop-to-fill (overrides --width/--aspect)")
    ap.add_argument("--aspect", default="orig", help="orig | 1:1 | 4:5 | 16:9 | 3:2 | any W:H")
    ap.add_argument("--focus", default="0.5,0.5", help="crop focus x,y in 0..1 (default 0.5,0.5 = centre)")
    ap.add_argument("--light", action="store_true", help="light-theme version: grey ground, light crests")
    ap.add_argument("--no-letters", action="store_true", help="turn the Devanagari layer off")
    ap.add_argument("--letters", default="vowels", choices=sorted(LETTER_SETS), help="letter set (default vowels)")
    ap.add_argument("--text", help="custom letters instead of a set, e.g. 'ब्लू थ्रोट'")
    ap.add_argument("--density", type=float, help="letter amount 0..1 (site 0.55)")
    ap.add_argument("--pitch", type=float, help="line spacing in %% of width (site 0.40; keep 0.35-0.6)")
    ap.add_argument("--seed", type=int, help="letter placement seed")
    ap.add_argument("--expose", type=float, help="auto-exposure target mean tone 0..1 (site 0.21); 0 = use the look's gamma")
    ap.add_argument("--font", help="path to a Devanagari font (default: Kohinoor Devanagari, then Noto)")
    ap.add_argument("--set", action="append", default=[], metavar="KEY=VALUE", help="override any parameter")
    ap.add_argument("--quality", type=int, default=92, help="JPG/WebP quality (default 92)")
    ap.add_argument("-q", "--quiet", action="store_true")
    a = ap.parse_args(argv)

    look = ALIASES.get(a.look, a.look)
    if look not in LOOKS:
        ap.error(f"unknown look '{a.look}'. Use one of: {', '.join(LOOKS)}")
    S = dict(LOOKS[look], width=a.width)
    if a.no_letters:
        S["gOn"] = False
    if a.density is not None:
        S["gDensity"] = a.density
    if a.pitch is not None:
        S["pitch"] = a.pitch
    if a.seed is not None:
        S["gSeed"] = a.seed
    if a.expose is not None:
        S["expose"] = a.expose
    for kv in a.set:
        k, _, v = kv.partition("=")
        if k not in S:
            ap.error(f"--set: unknown parameter '{k}'. Known: {', '.join(sorted(S))}")
        S[k] = parse_value(v)
    try:
        fx, fy = (float(v) for v in a.focus.split(","))
    except ValueError:
        ap.error("--focus must look like 0.5,0.5")
    if not os.path.exists(a.input):
        ap.error(f"input not found: {a.input}")

    out = raster(a.input, S, size=a.size, aspect=a.aspect, focus=(fx, fy), letters=a.letters, text=a.text,
                 font=a.font, light=a.light, verbose=not a.quiet)
    path = a.output or f"{os.path.splitext(a.input)[0]}-raster-{out.width}x{out.height}.png"
    ext = os.path.splitext(path)[1].lower()
    kw = {"quality": a.quality} if ext in (".jpg", ".jpeg", ".webp") else {"optimize": True}
    out.save(path, **kw)
    if not a.quiet:
        print(f"raster: wrote {path}", file=sys.stderr)


if __name__ == "__main__":
    main()

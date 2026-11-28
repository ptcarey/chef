# Cuts game pieces out of a Canvora concept image (docs/art/concept-01.webp).
# Usage: python3 tools/extract-art.py docs/art/concept-01.webp <work-dir> src/assets/art
# Needs: pip install numpy scipy pillow. Crop boxes are for concept-01 only.
import numpy as np, sys
from pathlib import Path
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

SRC = sys.argv[1]; OUT = sys.argv[2]
im = np.array(Image.open(SRC).convert('RGBA')).astype(np.int16)

BELT_ITEMS = {
  'bun-top':    (355, 25, 580, 190),
  'bun-bottom': (340, 188, 550, 322),
  'chilli':     (585, 0, 745, 158),
  'pasta':      (568, 115, 776, 362),
  'patty':      (330, 335, 550, 482),
  'poo':        (560, 360, 800, 578),
  'cheese':     (300, 478, 548, 646),
  'tomato':     (610, 565, 835, 742),
  'lettuce':    (278, 646, 582, 822),
  'sauce':      (615, 730, 838, 972),
  'patty2':     (295, 822, 528, 966),
}

def belt_like(px):
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    return (mx - mn < 28) & (mx > 28) & (mx < 125)

def cut(box, name, bg_fn=belt_like, keep_largest=True):
    x0, y0, x1, y1 = box
    px = im[y0:y1, x0:x1].copy()
    cand = bg_fn(px) | (px[..., 3] < 40)
    lab, n = ndi.label(cand)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    fg = ~bg
    fg = ndi.binary_opening(fg, iterations=1)
    if keep_largest:
        # Break thin bridges to neighbouring bits, keep the main item, then restore its edge.
        core = ndi.binary_opening(fg, iterations=4)
        lab2, n2 = ndi.label(core)
        if n2 >= 1:
            sizes = ndi.sum(core, lab2, range(1, n2 + 1))
            core = lab2 == (np.argmax(sizes) + 1)
            fg = fg & ndi.binary_dilation(core, iterations=6)
    fg = ndi.binary_fill_holes(fg)
    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    rgba = Image.fromarray(px.clip(0, 255).astype(np.uint8), 'RGBA')
    rgba.putalpha(alpha)
    bbox = rgba.getbbox()
    rgba = rgba.crop(bbox)
    rgba.save(f'{OUT}/{name}.png')
    return rgba

for name, box in BELT_ITEMS.items():
    cut(box, name)

# Mouth: on transparency, drop the grey floor shadow under it.
def mouth_bg(px):
    r, g, b, a = px[..., 0], px[..., 1], px[..., 2], px[..., 3]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    return (a < 40) | ((mx - mn < 20) & (mx > 180))
cut((285, 1440, 845, 1990), 'mouth-open', mouth_bg)

# Pasta: clear a stray belt chevron sliver at the bottom left.
p = Image.open(f'{OUT}/pasta.png'); a = np.array(p)
h = a.shape[0]
a[h - 50:, :42, 3] = 0
Image.fromarray(a).crop(Image.fromarray(a).getbbox()).save(f'{OUT}/pasta.png')

# Trolley: keep the teal wire basket and its outlines, drop the burger and the belt behind it.
x0, y0, x1, y1 = 250, 1040, 862, 1500
px = im[y0:y1, x0:x1].copy()
r, g, b, a = px[..., 0], px[..., 1], px[..., 2], px[..., 3]
mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
teal = (g > r + 40) & (b > r + 30) & (np.abs(g - b) < 70) & (a > 40)
dark = (mx < 34) & (a > 40)
near_teal = ndi.binary_dilation(teal, iterations=3)
wheel_row = 1393 - y0
keep = np.zeros_like(teal)
keep[:wheel_row] = (teal | (dark & near_teal))[:wheel_row]
shadow = (mx - mn < 22) & (mx > 175)
wheels = (a > 40) & ~shadow
cols = np.arange(px.shape[1])
wheel_cols = (cols < 418 - x0) | (cols > 698 - x0)
wheels[:, ~wheel_cols] = False
keep[wheel_row:] = wheels[wheel_row:]
# Bits of the belt's end bracket poking in at the top corners.
keep[:30, :75] = False
keep[:30, -75:] = False
# Wheels region: drop motion marks off to the sides.
lab, n = ndi.label(keep)
sizes = ndi.sum(keep, lab, range(1, n + 1))
keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 400])
alpha = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
t = Image.fromarray(px.clip(0, 255).astype(np.uint8), 'RGBA'); t.putalpha(alpha)
t.crop(t.getbbox()).save(f'{OUT}/trolley.png')

# ---- Variants and game-ready sizes ----
import colorsys

def recolour(src, fn):
    a = np.array(src).astype(np.float32) / 255
    out = a.copy()
    rgb = a[..., :3]
    mx = rgb.max(-1)
    h, w = mx.shape
    flat = rgb.reshape(-1, 3)
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in flat]).reshape(h, w, 3)
    hsv = fn(hsv)
    rgb2 = np.array([colorsys.hsv_to_rgb(*p) for p in hsv.reshape(-1, 3)]).reshape(h, w, 3)
    out[..., :3] = rgb2
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8), 'RGBA')

INTERIOR = None

def raw(hsv):
    # Everything inside the outline turns pink, grill marks included (raw meat has none).
    body = INTERIOR
    hsv[..., 0] = np.where(body, 0.98, hsv[..., 0])
    hsv[..., 1] = np.where(body, 0.42 + hsv[..., 1] * 0.1, hsv[..., 1])
    hsv[..., 2] = np.where(body, np.minimum(1, 0.72 + hsv[..., 2] * 0.35), hsv[..., 2])
    return hsv

def burnt(hsv):
    hsv[..., 1] *= 0.35
    hsv[..., 2] *= 0.38
    return hsv

patty = Image.open(f'{OUT}/patty.png')
INTERIOR = ndi.binary_erosion(np.array(patty)[..., 3] > 128, iterations=7)
patty.save(f'{OUT}/patty-cooked.png')
recolour(patty, raw).save(f'{OUT}/patty-raw.png')
recolour(patty, burnt).save(f'{OUT}/patty-burnt.png')

GAME = sys.argv[3] if len(sys.argv) > 3 else None
if GAME:
    # Only pieces not yet replaced by clean Canvora cut-outs (tools/prepare-art.py).
    sizes = {
        'bun-top': 200, 'bun-bottom': 200, 'cheese': 200, 'chilli': 200, 'lettuce': 200,
        'pasta': 200, 'patty-cooked': 200, 'patty-raw': 200, 'patty-burnt': 200,
        'sauce': 200, 'tomato': 200,
    }
    canvora = Path(__file__).resolve().parent.parent / 'docs/art/canvora'
    for name, max_w in sizes.items():
        # A clean Canvora cut-out always wins over a piece cut from the concept.
        if (canvora / f'{name}.webp').exists():
            continue
        img = Image.open(f'{OUT}/{name}.png')
        s = max_w / max(img.size)
        if s < 1:
            img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
        img.save(f'{GAME}/{name}.webp', 'WEBP', quality=80, method=6)

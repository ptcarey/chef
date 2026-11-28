# Turns clean Canvora cut-outs (transparent background) in docs/art/canvora/
# into game-ready PNGs in src/assets/art/. Trims empty space and resizes.
# Usage: python3 tools/prepare-art.py
# Needs: pip install numpy scipy pillow
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs/art/canvora'
OUT = ROOT / 'src/assets/art'

# name: (source file, longest side in px for the game)
PIECES = {
    'mouth-open': ('mouth-open.webp', 640),
    'hammer': ('hammer.webp', 260),
    'trolley': ('trolley.webp', 440),
    'donut': ('donut.webp', 240),
}


def save(img: Image.Image, name: str, max_side: int) -> None:
    # Clear near-invisible specks so they do not count towards the trim.
    arr = np.array(img).copy()
    arr[..., 3] = np.where(arr[..., 3] < 16, 0, arr[..., 3])
    img = Image.fromarray(arr)
    img = img.crop(img.getbbox())
    s = max_side / max(img.size)
    if s < 1:
        img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    img.save(OUT / f'{name}.png', optimize=True)
    print(f'{name}.png {img.size}')


def components(img: Image.Image):
    a = np.array(img)[..., 3] > 128
    lab, n = ndi.label(a)
    sizes = ndi.sum(a, lab, range(1, n + 1))
    order = np.argsort(sizes)[::-1]
    return lab, order + 1, sizes[order]


def keep(img: Image.Image, mask: np.ndarray) -> Image.Image:
    arr = np.array(img).copy()
    grown = ndi.binary_dilation(mask, iterations=3)  # keep soft edges
    arr[..., 3] = np.where(grown, arr[..., 3], 0)
    return Image.fromarray(arr)


for name, (file, size) in PIECES.items():
    save(Image.open(SRC / file).convert('RGBA'), name, size)

# Poo: the body and the fly become separate pieces so the fly can buzz around.
# The dashed flight path is dropped.
poo = Image.open(SRC / 'poo.webp').convert('RGBA')
lab, ids, _ = components(poo)
save(keep(poo, lab == ids[0]), 'poo', 240)
save(keep(poo, lab == ids[1]), 'fly', 120)

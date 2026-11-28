# Turns clean Canvora cut-outs (transparent background) in docs/art/canvora/
# into game-ready WebP images in src/assets/art/. Trims empty space and resizes
# to roughly 2x the size they appear in the game (720 x 1280 canvas).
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
    'mouth-open': ('mouth-open.webp', 560),
    'mouth-closed': ('mouth-closed.webp', 560),
    'mouth-lick': ('mouth-lick.webp', 560),
    'mouth-smile': ('mouth-smile.webp', 560),
    'mouth-grimace': ('mouth-grimace.webp', 560),
    'hammer': ('hammer.webp', 200),
    'trolley': ('trolley.webp', 340),
    'donut': ('donut.webp', 200),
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
    # WebP keeps the game light: roughly a tenth of the PNG size with transparency intact.
    img.save(OUT / f'{name}.webp', 'WEBP', quality=80, method=6)
    print(f'{name}.webp {img.size} {(OUT / f"{name}.webp").stat().st_size // 1024} KB')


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

# Anything else dropped into docs/art/canvora/ is prepared under its own name:
# mouth-*.webp at 640 px, everything else at 260 px.
listed = {f for f, _ in PIECES.values()} | {'poo.webp'}
for path in sorted(SRC.glob('*.webp')):
    if path.name in listed:
        continue
    size = 560 if path.stem.startswith('mouth-') else 200
    save(Image.open(path).convert('RGBA'), path.stem, size)

# Poo: the body and the fly become separate pieces so the fly can buzz around.
# The dashed flight path is dropped.
poo = Image.open(SRC / 'poo.webp').convert('RGBA')
lab, ids, _ = components(poo)
save(keep(poo, lab == ids[0]), 'poo', 200)
save(keep(poo, lab == ids[1]), 'fly', 80)

# Tidies clean Canvora cut-outs (transparent background) in docs/art/canvora/
# and turns them into game-ready WebP images in src/assets/art/.
#
# 1. Tidy the sources: convert PNG/JPG to WebP, shrink anything over 1024 px
#    or 150 KB, and delete near-duplicate pictures (keeping the best-named one).
# 2. Trim empty space and resize each piece to roughly 2x the size it appears
#    in the game (720 x 1280 canvas).
#
# Usage: python3 tools/prepare-art.py
# Needs: pip install numpy scipy pillow
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs/art/canvora'
OUT = ROOT / 'src/assets/art'

SOURCE_MAX_SIDE = 1024
DUPLICATE_DISTANCE = 10  # out of 256 bits; smaller means more alike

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
    # Mouths are shown at a fixed width, so size them by width (the spicy one is tall).
    s = max_side / (img.width if name.startswith('mouth-') else max(img.size))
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


def fingerprint(path: Path) -> np.ndarray:
    """A 256-bit difference hash: alike pictures give alike fingerprints."""
    img = Image.open(path).convert('RGBA')
    flat = Image.new('RGBA', img.size, (255, 255, 255, 255))
    flat.alpha_composite(img)
    g = np.asarray(flat.convert('L').resize((17, 16), Image.LANCZOS), dtype=np.int16)
    return (g[:, 1:] > g[:, :-1]).flatten()


def known_names() -> set[str]:
    return {Path(f).stem for f, _ in PIECES.values()} | {'poo'}


def tidy_sources() -> None:
    # Convert and shrink.
    for path in sorted(SRC.iterdir()):
        if path.suffix.lower() not in {'.webp', '.png', '.jpg', '.jpeg'}:
            continue
        img = Image.open(path).convert('RGBA')
        target = path.with_suffix('.webp')
        # Shrink once only: a WebP already at or under 1024 px is left alone, so
        # running this again never re-compresses (and slowly blurs) a picture.
        if path.suffix.lower() != '.webp' or max(img.size) > SOURCE_MAX_SIDE:
            s = min(1, SOURCE_MAX_SIDE / max(img.size))
            if s < 1:
                img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
            before = path.stat().st_size // 1024
            img.save(target, 'WEBP', quality=88, method=6)
            if target != path:
                path.unlink()
            print(f'source {target.name}: {before} KB -> {target.stat().st_size // 1024} KB')

    # Remove near-duplicates, keeping a name the game knows, else the bigger file.
    files = sorted(SRC.glob('*.webp'))
    prints = {f: fingerprint(f) for f in files}
    names = known_names()
    removed: set[Path] = set()
    for i, a in enumerate(files):
        if a in removed:
            continue
        for b in files[i + 1:]:
            if b in removed or int((prints[a] != prints[b]).sum()) > DUPLICATE_DISTANCE:
                continue
            keep, drop = a, b
            if (b.stem in names and a.stem not in names) or (
                (a.stem in names) == (b.stem in names) and b.stat().st_size > a.stat().st_size
            ):
                keep, drop = b, a
            print(f'duplicate: {drop.name} looks the same as {keep.name}, deleted')
            drop.unlink()
            removed.add(drop)
            if drop == a:
                break


tidy_sources()

for name, (file, size) in PIECES.items():
    if (SRC / file).exists():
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

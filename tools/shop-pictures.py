"""Turn the pictures that shop-pictures.mjs drew into the small ones the shop shows.

python3 tools/shop-pictures.py <folder of PNGs> shop
"""
import sys
from multiprocessing import Pool
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(exist_ok=True)


def small(f):
    im = Image.open(f).convert('RGBA')
    im.thumbnail((300, 225), Image.LANCZOS)
    im.save(out / (f.stem.rstrip('.') + '.webp'), quality=78, method=3)


with Pool() as p:
    p.map(small, sorted(src.glob('*.png')))

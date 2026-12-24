"""Reads the main colour of each scanned piece off its shop picture, for the Replace strip (src/js/24g-shades.js).

python3 tools/shades.py sofa.sofa2 vases.vase6 ...   prints a line for each, to paste into the list
"""
import sys
from collections import defaultdict
from PIL import Image

for name in sys.argv[1:]:
    im = Image.open(f'shop/{name}.webp').convert('RGBA')
    im.thumbnail((60, 60))
    bins = defaultdict(lambda: [0, 0, 0, 0])
    for r, g, b, a in im.getdata():
        if a < 200:
            continue
        q = bins[r // 40, g // 40, b // 40]
        for i, v in enumerate((1, r, g, b)):
            q[i] += v
    n, *rgb = max(bins.values())
    print(name, ''.join(f'{round(v / n):02x}' for v in rgb))

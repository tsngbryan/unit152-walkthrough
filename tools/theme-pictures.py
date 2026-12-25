"""Turn the living room pictures that tools/check/themes.mjs saved (view 'card') into the ones on the theme cards.

node tools/check/themes.mjs 152 <folder> '' card; node tools/check/themes.mjs 154 <folder> '' card; python3 tools/theme-pictures.py <folder> themes
"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(exist_ok=True)
for f in sorted(src.glob('15?-*-card.jpg')):
    unit, n, _ = f.stem.split('-')
    im = Image.open(f).convert('RGB').resize((480, 360), Image.LANCZOS)
    im.save(out / f"{'3' if unit == '154' else '4'}-{int(n)}.webp", quality=80, method=6)

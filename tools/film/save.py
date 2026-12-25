# turns the filmed pictures in /tmp/s/c into the introduction page's own: python3 tools/film/save.py (needs Pillow)
from PIL import Image, ImageEnhance
from concurrent.futures import ThreadPoolExecutor
import json, os, shutil
S, D = '/tmp/s/c/', 'welcome/img/'
jobs = []
for f in range(56):
    jobs.append((f'wide/{f:02d}', f'w/{f:02d}', (1200, 750), 55))
    if f % 2 == 0 or f == 55: jobs.append((f'tall/{f:02d}', f't/{f:02d}', (720, 1152), 54))
for k in ['man', 'baby', 'cat', 'elder', 'chair', 'claim']:
    n = k if k == 'claim' else 'pov-' + k
    jobs += [(f'wide/{n}', f'{n}', (1360, 850), 74), (f'tall/{n}', f'{n}-tall', (800, 1280), 72)]
def save(j):
    a = Image.open(S + j[0] + '.png').convert('RGB').resize(j[2], Image.LANCZOS)
    a = ImageEnhance.Contrast(ImageEnhance.Color(a).enhance(1.16)).enhance(1.04)
    a.save(D + j[1] + '.webp', quality=j[3], method=5)
with ThreadPoolExecutor(4) as t: list(t.map(save, jobs))
for k in ['man', 'baby', 'cat', 'elder', 'chair']: shutil.copy(f'people/{k}.webp', D + 'who/')
for k in ['bed.bed', 'dining', 'plant', 'lounge', 'coffee.coffee', 'sofa.sofa', 'lamp.lamp']:
    if os.path.exists(f'shop/{k}.webp'): shutil.copy(f'shop/{k}.webp', D + 'shop/')
# where the camera of the last picture stood, for lighting up a unit in it
print(json.dumps({k: json.load(open(S + k + '/claim.json')) for k in ['wide', 'tall']}, separators=(',', ':')))

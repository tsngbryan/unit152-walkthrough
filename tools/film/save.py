# turns the filmed pictures in /tmp/s/c into the introduction page's films and stills:
#   python3 tools/film/save.py [names]   (needs Pillow and ffmpeg)
# A film is saved twice, as VP9 (.v.ivf) and as H.264 (.h.ivf), in the same plain container: a 32 byte head, then each picture as its size, its number and its bytes.
# Every 16th picture stands on its own, so that the page can start anywhere (KEY in welcome/index.html)
from PIL import Image, ImageEnhance
from concurrent.futures import ThreadPoolExecutor
import json, os, shutil, struct, subprocess, sys, tempfile
S, D, KEY, BLEND = '/tmp/s/c/', 'welcome/img/', 16, 12
# name: folder, size, loops, quality (VP9, H.264; lower is better)
FILMS = {'fly-wide': ('wide', (1280, 800), False, 45, 31), 'fly-tall': ('tall', (720, 1152), False, 45, 32), 'sun': ('sun', (1280, 800), False, 39, 27),
         **{k: (k, (1280, 800), True, 41, 28) for k in ['man', 'baby', 'dog', 'elder', 'chair']}, 
         **{k + '2': (k + '2', (960, 1040), True, 41, 28) for k in ['man', 'baby', 'dog', 'elder', 'chair']}, 'near': ('near', (1120, 700), True, 41, 28), 'cat': ('cat', (1120, 700), True, 41, 28)}
def tone(a): return ImageEnhance.Contrast(ImageEnhance.Color(a).enhance(1.12)).enhance(1.04)
def ivf(path, frames, size):
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sHH4sHHIIII', b'DKIF', 0, 32, b'FILM', *size, 24, 1, len(frames), 0))
        for i, b in enumerate(frames): f.write(struct.pack('<IQ', len(b), i) + b)
def film(name):
    folder, size, loops, qv, qh = FILMS[name]
    src = sorted(p for p in os.listdir(S + folder) if p[:-4].isdigit())
    os.makedirs(D + 'f/s', exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        read = lambda p: Image.open(f'{S}{folder}/{p}').convert('RGB').resize(size, Image.LANCZOS)
        # a film that goes round melts its last pictures into its first
        n = len(src) - BLEND if loops else len(src)
        def one(i):
            a = read(src[i])
            if loops and i < BLEND: a = Image.blend(read(src[n + i]), a, (i + 1) / (BLEND + 1))
            a = tone(a); a.save(f'{t}/{i:04d}.png', compress_level=1)
            if i == 0: a.save(f'{D}f/{name}.webp', quality=60, method=5)
            if name.startswith('fly') and i % 16 == 0: a.resize((size[0] * 3 // 4, size[1] * 3 // 4)).save(f'{D}f/s/{name[4:]}{i // 16:02d}.webp', quality=50, method=5)
        with ThreadPoolExecutor(4) as pool: list(pool.map(one, range(n)))
        base = ['ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', f'{t}/%04d.png', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-g', str(KEY), '-keyint_min', str(KEY)]
        v = subprocess.Popen(base + ['-c:v', 'libvpx-vp9', '-crf', str(qv), '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '3', '-auto-alt-ref', '1', '-lag-in-frames', '16', '-f', 'ivf', f'{t}/v.ivf'])
        h = subprocess.Popen(base + ['-c:v', 'libx264', '-crf', str(qh), '-preset', 'slow', '-profile:v', 'high', '-level', '4.0', '-bf', '0', '-sc_threshold', '0', '-x264-params', 'aud=1:repeat-headers=1', '-f', 'h264', f'{t}/h.264'])
        assert not v.wait() and not h.wait()
        b, at, out = open(f'{t}/v.ivf', 'rb').read(), 32, []
        while at < len(b): l = struct.unpack_from('<I', b, at)[0]; out.append(b[at + 12:at + 12 + l]); at += 12 + l
        # bit 2 of a VP9 picture's first byte is 0 when it stands on its own
        assert len(out) == n and all(not out[i][0] & 4 for i in range(0, n, KEY)), name
        ivf(f'{D}f/{name}.v.ivf', out, size)
        b = open(f'{t}/h.264', 'rb').read(); out = [b'\0\0\0\1\x09' + p for p in b.split(b'\0\0\0\1\x09')[1:]]
        assert len(out) == n, (name, len(out), n)
        ivf(f'{D}f/{name}.h.ivf', out, size)
    print(name, n, *(os.path.getsize(f'{D}f/{name}.{k}.ivf') // 1024 for k in 'vh'), 'KB', flush=True)
def looks():
    os.makedirs(D + 'look', exist_ok=True)
    for i in range(6):
        a = tone(Image.open(f'{S}wide/look{i}.png').convert('RGB')); a.resize((1280, 800), Image.LANCZOS).save(f'{D}look/{i}.webp', quality=72, method=5)
        w, h = a.size; a.crop((w * 6 // 10, h * 4 // 10, w * 87 // 100, h * 76 // 100)).resize((240, 192), Image.LANCZOS).save(f'{D}look/{i}s.webp', quality=70, method=5)
def claim():
    for k, n, q in [('wide', 'claim', 74), ('tall', 'claim-tall', 72)]: tone(Image.open(f'{S}{k}/claim.png').convert('RGB')).save(f'{D}{n}.webp', quality=q, method=5)
    # where the camera of the picture stood, for lighting up a unit in it (VIEW)
    print(json.dumps({k: json.load(open(S + k + '/claim.json')) for k in ['wide', 'tall']}, separators=(',', ':')))
if __name__ == '__main__':
    for n in sys.argv[1:] or [*FILMS, 'looks', 'claim']: {'looks': looks, 'claim': claim}.get(n, lambda: film(n))()

"""Builds the two walking figures from MakeHuman's CC0 assets.

usage: build-people.py <makehuman data dir> <makehuman repo files dir> <output dir>
The first holds clothes, hair, skins and the game_engine rig. The second holds base.obj, default_weights.mhw and the asian-*-young targets.
Output: one .bin for each person, read by loadPerson() in index.html.
"""
import sys, json, struct, io, re
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

DATA, REPO, OUT = map(Path, sys.argv[1:4])
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]
rig = json.load(open(DATA / 'rigs/game_engine.mhskel'))['bones']
joints = json.load(open(DATA / 'rigs/game_engine.mhskel'))['joints']

def read_obj(p):
    v, vt, f, fg, g = [], [], [], [], ''
    for line in open(p):
        t = line.split()
        if not t: continue
        if t[0] == 'v': v.append([float(x) for x in t[1:4]])
        elif t[0] == 'vt': vt.append([float(x) for x in t[1:3]])
        elif t[0] == 'g': g = t[1]
        elif t[0] == 'f':
            q = [[int(n) - 1 for n in c.split('/')[:2]] for c in t[1:]]
            f.append((q + [q[2]])[:4] if len(q) == 3 else q); fg.append(g)
    return np.array(v), np.array(vt), np.array(f), np.array(fg)

BV, BT, BF, BG = read_obj(REPO / 'base.obj')

def bone_weights():
    """every source bone goes to the nearest kept bone, so fingers follow the hand"""
    src = json.load(open(REPO / 'default_weights.mhw'))['weights']
    owner = {}
    for name, b in rig.items():
        keep = name
        while keep and keep not in BONES: keep = rig[keep]['parent']
        for r in b.get('weights_reference') or b.get('reference') or []: owner.setdefault(r, keep or 'pelvis')
    skel = json.load(open(DATA / 'rigs/default.mhskel'))['bones']
    W = np.zeros((len(BV), len(BONES)))
    for name, rows in src.items():
        n = name
        while n and n not in owner: n = skel[n]['parent'] if n in skel else None
        k = BONES.index(owner[n]) if n else 0
        for i, w in rows: W[int(i), k] += w
    s = W.sum(1); W[s == 0, 0] = 1
    return W / W.sum(1, keepdims=True)

WB = bone_weights()

SHAPES = np.load(DATA / 'targets.npz')
# a gentle smile and softer features, the same for everyone and modelled on nobody
SOFT = {'expression/units/asian/mouth-corner-puller': .42, 'mouth/mouth-angles-up': .2, 'cheek/l-cheek-volume-incr': .25, 'cheek/r-cheek-volume-incr': .25, 'head/head-round': .3, 'eyebrows/eyebrows-angle-up': .7, 'eyebrows/eyebrows-trans-up': .35}

def shaped(v, mix):
    v = v.copy()
    for name, k in mix.items(): v[SHAPES[f'targets/{name}.index']] += SHAPES[f'targets/{name}.vector'] * (k / 1000)
    return v

def body(sex, age):
    """the usual build, and a fuller one that the build slider moves towards"""
    m = f'macrodetails/universal-{sex}-{age}-averagemuscle-'
    v = shaped(BV, {f'macrodetails/asian-{sex}-{age}': 1, **({} if age == 'young' else {m + 'averageweight': 1}), **SOFT})
    return v, shaped(v, {m + 'maxweight': 1, m + 'averageweight': -1})

def fitted(folder, v):
    """a MakeHuman garment: each vertex hangs off three body vertices, plus an offset scaled with the body"""
    name = folder.name; rows, scale, dele, mode = [], [1, 1, 1], [], ''
    for line in open(folder / (name + '.mhclo')):
        t = line.split()
        if not t or t[0] == '#': continue
        if t[0] in ('x_scale', 'y_scale', 'z_scale'):
            k = 'xyz'.index(t[0][0]); scale[k] = abs(v[int(t[1]), k] - v[int(t[2]), k]) / float(t[3])
        elif t[0] == 'verts': mode = 'v'
        elif t[0] == 'delete_verts': mode = 'd'
        elif re.match(r'[a-z]', t[0]): continue
        elif mode == 'v':
            n = [float(x) for x in t]
            rows.append([int(n[0])] * 3 + [1, 0, 0, 0, 0, 0] if len(n) == 1 else n[:9])
        elif mode == 'd':
            s = ' '.join(t); [dele.extend(range(int(a), int(b or a) + 1)) for a, b in re.findall(r'(\d+)(?:\s*-\s*(\d+))?', s)]
    R = np.array(rows); idx = R[:, :3].astype(int); w = R[:, 3:6]
    pos = np.einsum('ij,ijk->ik', w, v[idx]) + R[:, 6:9] * scale
    W = np.einsum('ij,ijk->ik', np.clip(w, 0, None), WB[idx]); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    z = np.load(folder / (name + '.npz'))
    return pos, z['texco'], np.stack([z['fvert'], z['fuvs']], 2), W, set(dele)

def part(v, full, uv, faces, W):
    """split vertices where the texture has seams, smooth the normals across them, and drop what is unused"""
    tri = np.concatenate([faces[:, [0, 1, 2]], faces[:, [0, 2, 3]]]); a = v[tri[:, :, 0]]
    fn = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); keep = np.linalg.norm(fn, axis=1) > 1e-9; tri, fn = tri[keep], fn[keep]
    N = np.zeros_like(v); [np.add.at(N, tri[:, k, 0], fn) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    key, inv = np.unique(tri.reshape(-1, 2), axis=0, return_inverse=True)
    return v[key[:, 0]], N[key[:, 0]], uv[key[:, 1]], W[key[:, 0]], inv.reshape(-1), full[key[:, 0]]

def picture(path, size, tint=None, alpha=False, light=1, sat=1):
    im = Image.open(path).convert('RGBA')
    if im.width > size: im = im.resize((size, round(size * im.height / im.width)), Image.LANCZOS)
    a = im.getchannel('A'); rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(light)
    if tint: rgb = tint(np.asarray(rgb).astype(float) / 255, im.width, im.height); rgb = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8'))
    if alpha: rgb.putalpha(a)
    b = io.BytesIO(); rgb.save(b, 'WEBP', quality=82, method=6); return b.getvalue()

def grey(src, level, regions=(None,), flat=None, alpha=False, size=1024):
    """a colourless picture that keeps folds and strands, so the page can dye it any colour"""
    im = Image.open(src).convert('RGBA'); im = im.resize((size, round(size * im.height / im.width)), Image.LANCZOS) if im.width > size else im
    a = np.asarray(im).astype(float) / 255; g = a[..., :3].mean(2); h, w = g.shape; y, x = np.mgrid[0:h, 0:w]; out = np.empty_like(g)
    if flat: shade = np.asarray(Image.open(flat).convert('L').resize((w, h), Image.LANCZOS)).astype(float) / 255
    for n, r in enumerate(regions):
        m = r(x / w, y / h) if r else np.ones_like(g, bool)
        out[m] = (.35 + .65 * shade[m] if flat and n == 0 else np.clip(1 + (.7 if len(regions) > 1 else .8) * (g[m] / max(np.median(g[m][a[..., 3][m] > .5]), .04) - 1), .4, 1.35)) * level
    rgb = Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8')).convert('RGB')
    if alpha: rgb.putalpha(im.getchannel('A'))
    b = io.BytesIO(); rgb.save(b, 'WEBP', quality=80, method=6); return b.getvalue()

def apron(cloth, W, J):
    """a cook's apron laid over the front of the clothes, hanging from the neck to above the knees"""
    hip, knee, chest, neck = (J[b][1] for b in ('thigh_l', 'calf_l', 'spine_03', 'neck_01')); half = abs(J['thigh_l'][0]) * 1.75; P, F, WW = [], [], []
    def front(x, y):
        r = np.abs(cloth[:, 1] - y) < .35; near = r & (np.abs(cloth[:, 0] - x) < .35); z = cloth[near, 2].max() if near.any() else cloth[r, 2].max(); return z
    def sheet(xs, ys):
        o = len(P); n = len(xs(ys[0])); rows = []
        for y in ys: rows.append([front(x, y) for x in xs(y)])
        Z = np.array(rows)
        for _ in range(3): Z[:, 1:-1] = np.maximum(Z[:, 1:-1], (Z[:, :-2] + Z[:, 2:]) / 2)
        low = np.array(ys) < hip
        if low.any(): Z[low] = np.maximum(Z[low], np.interp(np.array(ys)[low], [knee, hip], [Z[low].max() * .8, Z[low].max() * .8])[:, None])
        for _ in range(8): Z[1:-1] = np.maximum(Z[1:-1], (Z[:-2] + Z[2:]) / 2)
        for a, y in enumerate(ys):
            for b, x in enumerate(xs(y)):
                P.append([x, y, Z[a, b] + .13 + .25 * min(1, max(0, (hip - y) / 2))]); w = np.zeros(len(BONES))
                if y > hip: w = W[np.argmin(((cloth - P[-1]) ** 2).sum(1))]
                else: k = min(1, (hip - y) / 1.5) * .9; t = np.clip(x / half * 1.2 + .5, 0, 1); w[0] = 1 - k; w[BONES.index('thigh_l')] = k * t; w[BONES.index('thigh_r')] = k * (1 - t)
                WW.append(w)
        for a in range(len(ys) - 1):
            for b in range(n - 1): q = o + a * n + b; F.append([q, q + 1, q + n + 1, q + n])
    waist = hip + (chest - hip) * .35; top = chest + (neck - chest) * .45
    sheet(lambda y: np.linspace(-1, 1, 13) * half * (1 if y < waist else np.interp(y, [waist, top], [.95, .52])), np.linspace(knee + .9, top, 22))
    for sd in (-1, 1): sheet(lambda y, sd=sd: np.sort(sd * np.array([.42, .52])) * half, np.linspace(top - .05, neck - .1, 6))
    return np.array(P), np.array(F), np.array(WW)

def build(name, sex, age, metres, clothes, hair, colours, legs, skin):
    v, v2 = body(sex, age); parts = []; hidden = set(); C = DATA / 'clothes' / clothes; img = C / (clothes + '_diffuse.png'); ao = C / (clothes + '_ao.png')
    J = {b: v[joints[rig[b]['head']]].mean(0) for b in BONES}; J2 = {b: v2[joints[rig[b]['head']]].mean(0) for b in BONES}
    p, uv, fc, W, d = fitted(C, v); p2 = fitted(C, v2)[0]; hidden |= d
    cloth = grey(img, .9, (lambda x, y: ~legs(x, y), legs), None if clothes == 'male_casualsuit01' else ao); mid = uv[fc[:, :, 1]].mean(1); L = legs(mid[:, 0], 1 - mid[:, 1]) | (p[fc[:, :, 0]].mean(1)[:, 1] < J['thigh_l'][1] - 1.6) & (abs(p[fc[:, :, 0]].mean(1)[:, 0]) < J['thigh_l'][0] * 2.2)
    parts += [('top', part(p, p2, uv, fc[~L], W), cloth, colours[0]), ('legs', part(p, p2, uv, fc[L], W), cloth, colours[1])]
    if name == 'cook':
        a, f, w = apron(p, W, J); a2 = apron(p2, W, J2)[0]; f = np.stack([f, f * 0], 2); b = io.BytesIO(); Image.new('RGB', (8, 8), (230,) * 3).save(b, 'WEBP'); parts.append(('apron', part(a, a2, np.array([[.5, .5]]), f, w), b.getvalue(), colours[3]))
    for kind, f, pic, col in (('hair', DATA / 'hair' / hair, grey(DATA / 'hair' / hair / (hair + '_diffuse.png'), .95, alpha=True, size=512), colours[2]), ('brow', DATA / 'eyebrows/eyebrow001', grey(DATA / 'eyebrows/eyebrow001/eyebrow001.png', .95, alpha=True, size=128), colours[2]), ('eyes', DATA / 'eyes/low-poly', picture(DATA / 'eyes/materials/brown_eye.png', 128), None)):
        p, uv, fc, W, d = fitted(f, v); hidden |= d; parts.append((kind, part(p, fitted(f, v2)[0], uv, fc, W), pic, col))
    solid = np.array([g == 'body' for g in BG]) & ~np.isin(BF[:, :, 0], list(hidden)).all(1)
    parts.insert(0, ('skin', part(v, v2, BT, BF[solid], WB), picture(DATA / 'skins/textures' / skin, 1024, **({'sat': .62, 'light': 1.22} if age == 'old' else {'sat': .75})), None))
    finish(name, J, metres, parts)

def baby(metres, hair, colours):
    """a baby old enough to crawl, in a footed sleepsuit made from the body itself; crawl() in index.html puts it on hands and knees"""
    m = 'macrodetails/universal-male-baby-averagemuscle-'; v = shaped(BV, {'macrodetails/asian-male-baby': 1, m + 'averageweight': 1, **{k: q * .6 for k, q in SOFT.items()}}); v2 = shaped(v, {m + 'maxweight': 1, m + 'averageweight': -1})
    J = {b: v[joints[rig[b]['head']]].mean(0) for b in BONES}; bi = BONES.index; bodyf = np.array([g == 'body' for g in BG]); bare = sum(WB[:, bi(b)] for b in ('head', 'hand_l', 'hand_r')) + .75 * WB[:, bi('neck_01')]
    inside = (bare[BF[:, :, 0]].max(1) < .5) & bodyf; edges = np.concatenate([BF[inside][:, [a, b], 0] for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]); edges = np.concatenate([edges, edges[:, ::-1]]); used = np.unique(edges); border = np.setdiff1d(used, np.setdiff1d(used, BF[bodyf & ~inside][:, :, 0]))
    def suit(v):
        q = v.copy(); toes = sum(WB[:, bi(b)] for b in ('foot_l', 'foot_r', 'ball_l', 'ball_r')); cnt = np.zeros(len(v)); np.add.at(cnt, edges[:, 0], 1)
        for i in range(26):   # cloth bridges the toes and the creases
            a = np.zeros_like(q); np.add.at(a, edges[:, 0], q[edges[:, 1]]); a /= np.maximum(cnt, 1)[:, None]; k = np.where(cnt > 0, np.where(toes > .4, .6, .35 if i < 6 else 0), 0); k[border] = 0; q += (a - q) * k[:, None]
        t = np.concatenate([BF[inside][:, [0, 1, 2], 0], BF[inside][:, [0, 2, 3], 0]]); n = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); N = np.zeros_like(v); [np.add.at(N, t[:, i], n) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        hip = np.exp(-((v[:, 1] - J['pelvis'][1] + .25) / .55) ** 2) * np.clip(WB[:, bi('pelvis')] + WB[:, bi('thigh_l')] + WB[:, bi('thigh_r')] + WB[:, bi('spine_01')], 0, 1); return q + N * (.05 + .16 * hip)[:, None]
    rng = np.random.default_rng(2); S = 256; t = .92 + .02 * rng.normal(size=(S, S)); b = io.BytesIO(); Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).convert('RGB').save(b, 'WEBP', quality=80)
    parts = [('top', part(suit(v), suit(v2), BT, BF[inside], WB), b.getvalue(), colours[0])]; hidden = set()
    for kind, f, pic, col in (('hair', DATA / 'hair' / hair, grey(DATA / 'hair' / hair / (hair + '_diffuse.png'), .95, alpha=True, size=512), colours[1]), ('brow', DATA / 'eyebrows/eyebrow001', grey(DATA / 'eyebrows/eyebrow001/eyebrow001.png', .95, alpha=True, size=128), '#9a8371'), ('eyes', DATA / 'eyes/low-poly', picture(DATA / 'eyes/materials/brown_eye.png', 128), None)):
        p, uv, fc, W, d = fitted(f, v); hidden |= d; parts.append((kind, part(p, fitted(f, v2)[0], uv, fc, W), pic, col))
    skin = bodyf & (bare[BF[:, :, 0]].max(1) > .12) & ~np.isin(BF[:, :, 0], list(hidden)).all(1); parts.insert(0, ('skin', part(v, v2, BT, BF[skin], WB), picture(DATA / 'skins/textures/young_lightskinned_female_diffuse3.png', 1024, sat=.75, light=1.05), None)); finish('baby', J, metres, parts)

def finish(name, J, metres, parts):
    floor = min(p[1][0][:, 1].min() for p in parts); height = max(p[1][0][:, 1].max() for p in parts) - floor; k = metres / height
    heads = np.array([J[b] for b in BONES]); mid = np.array([heads[0, 0], floor, heads[0, 2]]); heads = (heads - mid) * k; parent = []
    for b in BONES:
        q = rig[b]['parent']
        while q and q not in BONES: q = rig[q]['parent']
        parent.append(BONES.index(q) if q else -1)
    save(name, BONES, parent, heads, [(kind, (p - mid) * k, n, uv, W, ix, (q - p) * k, pic, col) for kind, (p, n, uv, W, ix, q), pic, col in parts])

def save(name, bones, parent, heads, parts):
    head = {'bones': bones, 'parent': parent, 'at': np.asarray(heads).round(4).tolist(), 'parts': []}; blob = io.BytesIO(); seen = {}
    def put(b):
        if b in seen: return seen[b]
        blob.write(b'\0' * (-blob.tell() % 4)); seen[b] = [blob.tell(), len(b)]; blob.write(b); return seen[b]
    for kind, p, n, uv, W, ix, full, pic, col, *paint in parts:
        top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww = np.round(ww / ww.sum(1, keepdims=True) * 255); ww[:, 0] += 255 - ww.sum(1); q = {'k': kind}
        if col: q['c'] = col
        if full is not None: q['ms'] = float(np.abs(full).max().round(4)) or .001; q['m'] = put((full / q['ms'] * 127).round().astype('i1').tobytes())
        if paint and paint[0] is not None: q['v'] = put((np.clip(paint[0], 0, 1) * 255).round().astype('u1').tobytes())
        head['parts'].append({**q, 'p': put((p * 10000).round().astype('<i2').tobytes()), 'n': put((n * 127).round().astype('i1').tobytes()), 'uv': put((np.clip(uv, 0, 1) * 65535).round().astype('<u2').tobytes()), 'j': put(top.astype('u1').tobytes()), 'w': put(ww.astype('u1').tobytes()), 'i': put(ix.astype('<u2').tobytes()), 't': put(pic)})
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(8 + len(h)) % 4)
    (OUT / (name + '.bin')).write_bytes(b'PER1' + struct.pack('<I', len(h)) + h + blob.getvalue()); print(name, (OUT / (name + '.bin')).stat().st_size // 1024, 'KB')

# which part of each clothing picture is trousers (x and y run from the top left)
shirt = lambda x, y: (x > .357) & (x < .712)
tee = lambda x, y: (y > .42) & (x < np.where(y < .6, .8, .72))
female = lambda x, y: (y > .43) & (x < np.where(y < .6, .765, .712))

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); Y = 'young_lightskinned_%s_diffuse3.png'; BLACK = '#1d1917'
    only = sys.argv[4:]
    if only: every = build; build = lambda n, *a: every(n, *a) if n in only else None
    # name, sex, age, height in metres, clothes, hair, colours of top, trousers, hair and apron
    build('man', 'male', 'young', 1.74, 'male_casualsuit01', 'short04', ('#8fb0e0', '#2b2b30', BLACK), shirt, Y % 'male')
    build('woman', 'female', 'young', 1.63, 'female_casualsuit01', 'ponytail01', ('#8c9980', '#d1c4ad', '#2a1f1a'), female, Y % 'female')
    build('tall', 'male', 'young', 1.90, 'male_casualsuit02', 'short02', ('#b5653d', '#4a4f5a', '#2a211c'), tee, Y % 'male')
    build('elder', 'male', 'old', 1.64, 'male_casualsuit01', 'short01', ('#e4ddcc', '#6d6353', '#d5d2cc'), shirt, 'old_lightskinned_male_diffuse2.png')
    build('chair', 'female', 'young', 1.62, 'female_casualsuit01', 'long01', ('#c9a24b', '#3d4757', '#241a16'), female, Y % 'female')
    build('child', 'male', 'child', 1.22, 'male_casualsuit04', 'short02', ('#e2b04a', '#5b7a99', '#1f1815'), tee, Y % 'male')
    build('cook', 'male', 'young', 1.70, 'male_casualsuit06', 'short01', ('#f0ece2', '#55606e', '#231b17', '#7d8c6c'), tee, Y % 'male')
    if not only or 'baby' in only: baby(.70, 'short01', ('#a9c4b5', '#2a211c'))

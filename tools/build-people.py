"""Builds the two walking figures from MakeHuman's CC0 assets.

usage: build-people.py <makehuman data dir> <makehuman repo files dir> <output dir>
The first holds clothes, hair, skins and the game_engine rig. The second holds base.obj, default_weights.mhw and the asian-*-young targets.
Output: man.bin and woman.bin, read by loadPerson() in index.html.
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
SOFT = {'expression/units/asian/mouth-corner-puller': .42, 'mouth/mouth-angles-up': .2, 'cheek/l-cheek-volume-incr': .25, 'cheek/r-cheek-volume-incr': .25, 'head/head-round': .3, 'eyebrows/eyebrows-angle-up': .7, 'eyebrows/eyebrows-trans-up': .35}

def body(sex):
    v = BV.copy()
    for line in open(REPO / f'asian-{sex}-young.target'):
        if line[0] == '#' or not line.strip(): continue
        i, x, y, z = line.split(); v[int(i)] += [float(x), float(y), float(z)]
    # a gentle smile and softer features, the same for both and modelled on nobody
    for name, k in SOFT.items():
        v[SHAPES[f'targets/{name}.index']] += SHAPES[f'targets/{name}.vector'] * (k / 1000)
    return v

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

def part(v, uv, faces, W):
    """split vertices where the texture has seams, smooth the normals across them, and drop what is unused"""
    tri = np.concatenate([faces[:, [0, 1, 2]], faces[:, [0, 2, 3]]]); a = v[tri[:, :, 0]]
    fn = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); keep = np.linalg.norm(fn, axis=1) > 1e-9; tri, fn = tri[keep], fn[keep]
    N = np.zeros_like(v); [np.add.at(N, tri[:, k, 0], fn) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    key, inv = np.unique(tri.reshape(-1, 2), axis=0, return_inverse=True)
    return v[key[:, 0]], N[key[:, 0]], uv[key[:, 1]], W[key[:, 0]], inv.reshape(-1)

def picture(path, size, tint=None, alpha=False, light=1, sat=1):
    im = Image.open(path).convert('RGBA')
    if im.width > size: im = im.resize((size, round(size * im.height / im.width)), Image.LANCZOS)
    a = im.getchannel('A'); rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(light)
    if tint: rgb = tint(np.asarray(rgb).astype(float) / 255, im.width, im.height); rgb = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8'))
    if alpha: rgb.putalpha(a)
    b = io.BytesIO(); rgb.save(b, 'WEBP', quality=82, method=6); return b.getvalue()

def build(name, sex, clothes, shoes, hair, looks):
    v = body(sex); parts = []; hidden = set()
    for kind, f in (('clothes', DATA / 'clothes' / clothes), ('shoes', shoes and DATA / 'clothes' / shoes), ('hair', DATA / 'hair' / hair), ('brow', DATA / 'eyebrows/eyebrow001'), ('eyes', DATA / 'eyes/low-poly')):
        if not f: continue
        p, uv, fc, W, d = fitted(f, v); hidden |= d; parts.append((kind, part(p, uv, fc, W), looks[kind]))
    solid = np.array([g == 'body' for g in BG]) & ~np.isin(BF[:, :, 0], list(hidden)).all(1)
    parts.insert(0, ('skin', part(v, BT, BF[solid], WB), looks['skin']))
    floor = min(p[1][0][:, 1].min() for p in parts); height = max(p[1][0][:, 1].max() for p in parts) - floor
    k = {'male': 1.74, 'female': 1.63}[sex] / height
    heads = np.array([v[joints[rig[b]['head']]].mean(0) for b in BONES]); mid = np.array([heads[0, 0], floor, heads[0, 2]])
    heads = (heads - mid) * k; parent = []
    for b in BONES:
        q = rig[b]['parent']
        while q and q not in BONES: q = rig[q]['parent']
        parent.append(BONES.index(q) if q else -1)
    head = {'bones': BONES, 'parent': parent, 'at': heads.round(4).tolist(), 'parts': []}; blob = io.BytesIO()
    def put(b):
        blob.write(b'\0' * (-blob.tell() % 4)); at = blob.tell(); blob.write(b); return [at, len(b)]
    for kind, (p, n, uv, W, ix), pic in parts:
        top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww = np.round(ww / ww.sum(1, keepdims=True) * 255); ww[:, 0] += 255 - ww.sum(1)
        head['parts'].append({'k': kind, 'p': put(((p - mid) * k * 10000).round().astype('<i2').tobytes()), 'n': put((n * 127).round().astype('i1').tobytes()), 'uv': put((np.clip(uv, 0, 1) * 65535).round().astype('<u2').tobytes()), 'j': put(top.astype('u1').tobytes()), 'w': put(ww.astype('u1').tobytes()), 'i': put(ix.astype('<u2').tobytes()), 't': put(pic)})
        print(name, kind, len(p), 'vertices', len(ix) // 3, 'triangles', len(pic) // 1024, 'KB picture')
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(8 + len(h)) % 4)
    (OUT / (name + '.bin')).write_bytes(b'PER1' + struct.pack('<I', len(h)) + h + blob.getvalue()); print(name, (OUT / (name + '.bin')).stat().st_size // 1024, 'KB')

def shirt_and_jeans(top, legs, is_legs, keep=None, flat=False, folds=.6):
    """new colours for the cloth, keeping its folds and seams"""
    def f(a, w, h):
        y, x = np.mgrid[0:h, 0:w]; x, y = x / w, y / h; L = is_legs(x, y); g = a.mean(2); out = np.empty_like(a)
        for m, c, k in ((~L, top, 0 if flat else 1.1), (L, legs, folds)):
            t = 1 + k * (g / max(np.median(g[m]), .05) - 1); out[m] = np.clip(t[m], .45, 1.3)[:, None] * np.array(c)
        if keep: m = keep(x, y); out[m] = a[m]
        return out
    return f

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); S = DATA / 'skins/textures'
    eye = picture(DATA / 'eyes/materials/brown_eye.png', 128)
    P = lambda d, n, s, **k: picture(DATA / d / n / (n + '_diffuse.png'), s, **k)
    brow = picture(DATA / 'eyebrows/eyebrow001/eyebrow001.png', 128, alpha=True, light=.5)
    build('man', 'male', 'male_casualsuit01', None, 'short04', {'skin': picture(S / 'young_lightskinned_male_diffuse3.png', 1024, sat=.75, light=1.0), 'hair': P('hair', 'short04', 512, alpha=True), 'brow': brow, 'eyes': eye,
        'clothes': P('clothes', 'male_casualsuit01', 1024, tint=shirt_and_jeans((.56, .69, .88), (.17, .17, .19), lambda x, y: (x > .357) & (x < .712), lambda x, y: ((x < .34) & (y < .31)) | ((x > .712) & (y < .2))))})
    build('woman', 'female', 'female_casualsuit01', None, 'ponytail01', {'skin': picture(S / 'young_lightskinned_female_diffuse3.png', 1024, sat=.75, light=1.0), 'hair': P('hair', 'ponytail01', 512, alpha=True, light=.55, sat=.6), 'brow': brow, 'eyes': eye,
        'clothes': P('clothes', 'female_casualsuit01', 1024, tint=shirt_and_jeans((.55, .60, .50), (.82, .77, .68), lambda x, y: (y > .43) & (x < np.where(y < .6, .765, .712)), flat=True, folds=.3))})

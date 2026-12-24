"""Builds the parts of the avatar residents make for themselves, from MakeHuman's CC0 assets.

usage: build-avatar.py <makehuman data dir> <dir with base.obj and default_weights.mhw> <output dir> [part ...]
The data dir is the one in Ubuntu's makehuman-data package. Shares its helpers with build-people.py.
Output, for the bodies f and m: you-<body>.bin (skin, eyes, brows, face sliders), you-<body>-<hair>.bin and you-<body>-<outfit>.bin.
Every file holds one or more parts on the same skeleton, so any hair and outfit go with any body.
"""
import sys, json, struct, io, runpy
from pathlib import Path
import numpy as np
from PIL import Image

G = runpy.run_path(str(Path(__file__).with_name('build-people.py')), run_name='helpers')
DATA, REPO, OUT, BONES, BV, BT, BF, BG, WB, SHAPES, rig, joints = (G[k] for k in ('DATA', 'REPO', 'OUT', 'BONES', 'BV', 'BT', 'BF', 'BG', 'WB', 'SHAPES', 'rig', 'joints'))
shaped, body, fitted, part, picture, grey = (G[k] for k in ('shaped', 'body', 'fitted', 'part', 'picture', 'grey'))

def pair(*names): return lambda k: {n.replace('*', k): 1 for n in names}
both = lambda *n: {f'{g}/{s}-{t}': 1 for g, t in n for s in 'lr'}
# each slider has a shape for its low end and one for its high end. The page shows them in this order
FACE = [
    ('width', {'head/head-scale-horiz-decr': .8}, {'head/head-scale-horiz-incr': .8}),
    ('cheeks', {**both(('cheek', 'cheek-volume-decr'), ('cheek', 'cheek-inner-decr')), 'head/head-fat-decr': .5}, {**both(('cheek', 'cheek-volume-incr')), 'head/head-fat-incr': .7}),
    ('jaw', {'chin/chin-width-decr': 1, 'chin/chin-triangle': .6}, {'chin/chin-width-incr': 1, 'chin/chin-bones-incr': .8}),
    ('chin', {'chin/chin-height-decr': .8}, {'chin/chin-height-incr': .8}),
    ('eyes', both(('eyes', 'eye-scale-decr')), both(('eyes', 'eye-scale-incr'))),
    ('tilt', both(('eyes', 'eye-corner2-down')), both(('eyes', 'eye-corner2-up'))),
    ('apart', both(('eyes', 'eye-trans-in')), both(('eyes', 'eye-trans-out'))),
    ('brows', {'eyebrows/eyebrows-trans-down': .8}, {'eyebrows/eyebrows-trans-up': .8}),
    ('nose', {'nose/nose-scale-horiz-decr': .8, 'nose/nose-width3-decr': .5}, {'nose/nose-scale-horiz-incr': .8, 'nose/nose-width3-incr': .5}),
    ('bridge', {'nose/nose-scale-depth-decr': .8, 'nose/nose-hump-decr': .5}, {'nose/nose-scale-depth-incr': .8, 'nose/nose-hump-incr': .5}),
    ('mouth', {'mouth/mouth-scale-horiz-decr': .9}, {'mouth/mouth-scale-horiz-incr': .9}),
    ('lips', {'mouth/mouth-upperlip-height-decr': .7, 'mouth/mouth-lowerlip-height-decr': .7}, {'mouth/mouth-upperlip-height-incr': .9, 'mouth/mouth-lowerlip-height-incr': .9}),
]
HAIRS = dict(short1='short01', short2='short02', short3='short03', short4='short04', bob1='bob01', bob2='bob02', long='long01', tail='ponytail01', braid='braid01', afro='afro01')
FITS = {'f': dict(tee='female_casualsuit01', shorts='female_casualsuit02', skirt='female_elegantsuit01', shirt='male_casualsuit01', stripe='male_casualsuit03', jacket='male_casualsuit05', loose='male_casualsuit06', suit='male_elegantsuit01', overall='male_worksuit01'),
        'm': dict(tee='male_casualsuit02', vest='male_casualsuit04', shirt='male_casualsuit01', stripe='male_casualsuit03', jacket='male_casualsuit05', loose='male_casualsuit06', suit='male_elegantsuit01', overall='male_worksuit01')}
SHOES = {'suit': 'shoes02', 'skirt': 'shoes01'}
bi = BONES.index

class Body:
    def __init__(self, k):
        self.k = k; sex = {'f': 'female', 'm': 'male'}[k]; self.v, self.full = body(sex, 'young'); v = self.v
        self.J = {b: v[joints[rig[b]['head']]].mean(0) for b in BONES}
        solid = np.unique(BF[BG == 'body'][:, :, 0]); self.floor = v[solid][:, 1].min(); self.height = v[solid][:, 1].max() - self.floor
        self.scale = {'f': 1.63, 'm': 1.74}[k] / self.height; self.mid = np.array([self.J['pelvis'][0], self.floor, self.J['pelvis'][2]])
        # ageing changes only the face here, held in place on the neck
        head = np.clip(WB[:, bi('head')] + .5 * WB[:, bi('neck_01')], 0, 1)[:, None]; m = f'macrodetails/universal-{sex}-old-averagemuscle-averageweight'
        old = shaped(BV, {f'macrodetails/asian-{sex}-old': 1, m: 1, **G['SOFT']}); at = joints[rig['head']['head']]; d = old - v; d -= d[at].mean(0)
        self.morphs = {'full': self.full, 'old': v + d * head}
        for name, lo, hi in FACE: self.morphs[name + '-'] = shaped(v, lo); self.morphs[name + '+'] = shaped(v, hi)

    def garment(self, folder):
        p, uv, f, W, gone = fitted(folder, self.v); return p, uv, f, W, gone, {k: fitted(folder, q)[0] for k, q in self.morphs.items()}

    def cut(self, p, uv, f, W, morphs):
        """a part as drawn: vertices split along texture seams, and each shape change as a list of moved vertices"""
        a, n, t, w, ix, own = part(p, np.arange(len(p), dtype=float)[:, None], uv, f, W); own = own[:, 0].astype(int)
        return a, n, t, w, ix, {k: (q - p)[own] for k, q in morphs.items()}

def save(name, B, parts, base=False, hide=None):
    blob = io.BytesIO(); head = {'bones': BONES, 'parts': []}
    if base:
        parent = []
        for b in BONES:
            q = rig[b]['parent']
            while q and q not in BONES: q = rig[q]['parent']
            parent.append(bi(q) if q else -1)
        head.update(parent=parent, at=((np.array([B.J[b] for b in BONES]) - B.mid) * B.scale).round(4).tolist(), face=[f[0] for f in FACE])
    def put(b): blob.write(b'\0' * (-blob.tell() % 4)); o = blob.tell(); blob.write(b); return [o, len(b)]
    for kind, (p, n, uv, W, ix, moves), pic, col, *more in parts:
        top = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww = np.round(ww / ww.sum(1, keepdims=True) * 255); ww[:, 0] += 255 - ww.sum(1); q = {'k': kind, 'x': {}}
        if col: q['c'] = col
        for m, d in moves.items():
            d = d * B.scale; at = np.nonzero(np.abs(d).max(1) > .00025)[0]
            if len(at): s = float(np.abs(d).max()); q['x'][m] = [round(s, 5), put(at.astype('<u2').tobytes()), put((d[at] / s * 127).round().astype('i1').tobytes())]
        assert len(p) < 65536
        head['parts'].append({**q, 'p': put((((p - B.mid) * B.scale) * 10000).round().astype('<i2').tobytes()), 'n': put((n * 127).round().astype('i1').tobytes()), 'uv': put((np.clip(uv, 0, 1) * 65535).round().astype('<u2').tobytes()), 'j': put(top.astype('u1').tobytes()), 'w': put(ww.astype('u1').tobytes()), 'i': put(ix.astype('<u2').tobytes()), **({'t': put(pic)} if pic else {}), **({'ts': [put(x) for x in more[0]]} if more else {})})
    if hide is not None: head['skin'] = put(hide.astype('<u2').tobytes())
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(8 + len(h)) % 4); (OUT / (name + '.bin')).write_bytes(b'PER1' + struct.pack('<I', len(h)) + h + blob.getvalue()); print(name, (OUT / (name + '.bin')).stat().st_size // 1024, 'KB', flush=True)

SOLID = BF[BG == 'body']
def skin_of(B, gone=()):
    """the skin's triangles without what clothes cover. The vertex order never changes, so an outfit only swaps the index"""
    tri = np.concatenate([SOLID[:, [0, 1, 2]], SOLID[:, [0, 2, 3]]]); key, inv = np.unique(tri.reshape(-1, 2), axis=0, return_inverse=True); inv = inv.reshape(-1, 3)
    return inv[~np.isin(tri[:, :, 0], list(gone)).all(1)].reshape(-1)

def islands(faces):
    """groups of faces that touch in the texture"""
    n = faces.max() + 1; up = np.arange(n)
    while True:
        lo = up[faces].min(1); new = up.copy(); np.minimum.at(new, faces.reshape(-1), np.repeat(lo, faces.shape[1])); new = new[new]
        if (new == up).all(): return up[faces[:, 0]]
        up = new

def covered(uv, faces, w, h):
    from PIL import ImageDraw
    im = Image.new('1', (w, h)); d = ImageDraw.Draw(im); [d.polygon([(x * w, (1 - y) * h) for x, y in uv[f]], fill=1) for f in faces]; return np.asarray(im)

def outfit(B, name, folder, size=640):
    C = DATA / 'clothes' / folder; p, uv, f, W, gone, mv = B.garment(C); img = Image.open(C / (folder + '_diffuse.png')).convert('RGBA'); img = img.resize((size, size), Image.LANCZOS); rgb = np.asarray(img).astype(float)[..., :3] / 255; g = rgb.mean(2); h, w = g.shape
    Y = p[f[:, :, 0]].mean(1); isl = islands(f[:, :, 1]); hip = B.J['thigh_l'][1]; foot = B.J['foot_l'][1]; kind = np.empty(len(f), object); arm = (np.abs(Y[:, 0]) > abs(B.J['upperarm_l'][0]) * 1.15) & (Y[:, 1] > hip)
    # what hangs on the thighs and shins is trousers, whatever its shape; the rest goes by its height
    on = W[:, [bi(b) for b in BONES if b.startswith(('thigh', 'calf'))]].sum(1)[f[:, :, 0]].mean(1)
    for i in np.unique(isl):
        m = isl == i; y = Y[m][:, 1]; kind[m] = 'shoes' if y.max() < foot + 1.6 and y.mean() < foot + .5 else 'legs' if on[m].mean() > .4 else 'top' if arm[m].any() or np.median(y) > hip + .35 else 'legs'
    if name == 'overall': kind[(isl != np.bincount(isl[arm]).argmax()) & (kind == 'top')] = 'legs'   # the bib, straps and buckles belong to the overalls
    out = np.ones_like(rgb) * .8; colours = {}
    for k in ('top', 'legs', 'shoes'):
        m = kind == k
        if not m.any(): continue
        area = covered(uv, f[m][:, :, 1], w, h); med = max(np.median(g[area]), .05); mean = np.median(rgb[area], 0)
        if k == 'shoes': out[area] = rgb[area]; continue
        out[area] = np.clip(1 + .75 * (g[area] / med - 1), .35, 1.3)[:, None] * .82; colours[k] = '#%02x%02x%02x' % tuple(int(255 * c) for c in np.clip(mean * 1.25, 0, 1))
    pics = io.BytesIO(); Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8')).save(pics, 'WEBP', quality=80, method=6); pic = pics.getvalue(); parts = []
    for k in ('top', 'legs', 'shoes'):
        if (kind == k).any(): parts.append((k, B.cut(p, uv, f[kind == k], W, mv), pic, colours.get(k))); 
    if not (kind == 'shoes').any():
        s = SHOES.get(name, 'shoes03' if B.k == 'm' else 'shoes04'); S = DATA / 'clothes' / s; hem = Y[kind == 'legs'][:, 1].min(); p, uv, f, W, d, mv = B.garment(S); gone |= d; tex = [x for x in S.iterdir() if 'diffuse' in x.name or x.suffix == '.png' and 'normal' not in x.name and 'ao' not in x.name]; 
        if hem < foot + 1.2: f = f[p[f[:, :, 0]][:, :, 1].min(1) < hem + .22]   # socks end inside the trouser leg, or they poke through it
        parts.append(('shoes', B.cut(p, uv, f, W, mv), picture(sorted(tex)[0], 256), None))
    one = {}; [one.setdefault(id(q[2]), q[2]) for q in parts]; save(f'you-{B.k}-{name}', B, parts, hide=skin_of(B, gone)); return {q[0]: q[3] for q in parts}

def scarf(B):
    """a headscarf draped as cloth would: rings around the head that only widen on the way down to the shoulders, open at the face"""
    from scipy.ndimage import gaussian_filter
    from scipy.spatial import cKDTree
    n, rows = 96, 64; J = B.J; eye0 = fitted(DATA / 'eyes/low-poly', B.v)[0].mean(0); T = np.concatenate([SOLID[:, [0, 1, 2], 0], SOLID[:, [0, 2, 3], 0]]); T = T[(np.abs(B.v[T][:, :, 0]) < abs(J['upperarm_l'][0]) * 1.02).all(1) & (B.v[T][:, :, 1] > J['upperarm_l'][1] - 1.6).all(1)]
    th = np.linspace(0, 2 * np.pi, n, endpoint=False); side = np.sin(th) ** 2; axis = J['head'][2] - .02; mix = np.random.default_rng(3).dirichlet([1, 1, 1], 6)
    def drape(v):
        P = np.concatenate([v[np.unique(T)]] + [np.einsum('k,ikj->ij', w, v[T]) for w in mix]); d = v[joints[rig['head']['head']]].mean(0) - J['head']; eye = eye0 + d; top = P[:, 1].max()
        hem = J['upperarm_l'][1] + np.where(np.cos(th) > 0, -.75, -.55) + side ** 2 * .45; t = np.linspace(0, 1, rows)[:, None]; y = top + .07 - (top + .07 - hem[None]) * (.25 * t ** 2 + .75 * t); r = np.zeros((rows, n))
        ang = np.arctan2(P[:, 0], P[:, 2] - axis); rad = np.hypot(P[:, 0], P[:, 2] - axis); near = np.abs(np.angle(np.exp(1j * (ang[:, None] - th[None])))) < .09
        for a in range(rows):
            for b in range(n): m = near[:, b] & (np.abs(P[:, 1] - y[a, b]) < .1); r[a, b] = rad[m].max() if m.any() else np.nan
        for b in range(n): c = r[:, b]; k = np.isnan(c); c[k] = np.interp(np.nonzero(k)[0], np.nonzero(~k)[0], c[~k], left=0); r[:, b] = np.where(y[:, b] < eye[1] - .1, np.maximum.accumulate(c), c)
        r[0] = 0; s = gaussian_filter(r, (2.4, 4), mode=('nearest', 'wrap')); low = np.clip((eye[1] - y) / 2.2, 0, 1); r = gaussian_filter(np.maximum(s, r * .985), (1.2, 2), mode=('nearest', 'wrap')) + .085 + .13 * low + .05 * low * np.sin(th * 9 + 3 * low); r[0] = 0
        q = np.stack([np.sin(th) * r, y, axis + np.cos(th) * r], 2); front = np.cos(th)[None] > .25; ex = q[..., 0] / .6; ey = (q[..., 1] - eye[1] + .24) / np.where(q[..., 1] > eye[1] - .24, .84, .8); e = np.hypot(ex, ey)
        return q, front & (e < 1), np.where(front & (np.abs(e - 1) < .17), e, 1)
    q, hole, e = drape(B.v); idx = np.arange(rows * n).reshape(rows, n); F = np.stack([idx[:-1], idx[1:], np.roll(idx, -1, 1)[1:], np.roll(idx, -1, 1)[:-1]], 2).reshape(-1, 4); cut = hole.reshape(-1)[F].sum(1) >= 3; edge = np.intersect1d(F[cut], F[~cut]); F = F[~cut]; cy = eye0[1] - .24
    own = cKDTree(B.v[np.unique(SOLID[:, :, 0])]); ids = np.unique(SOLID[:, :, 0])
    def shape(v):
        q, _, _ = drape(v); q = q.reshape(-1, 3); d = v[joints[rig['head']['head']]].mean(0) - J['head']; c = cy + d[1]
        for i in edge:   # the opening follows a clean oval
            x, yy = q[i, 0] / .6, (q[i, 1] - c) / (.84 if q[i, 1] > c else .8); k = max(np.hypot(x, yy), .2); q[i, 0] /= k; q[i, 1] = c + (q[i, 1] - c) / k
            near = v[ids][(np.hypot(v[ids][:, 0] - q[i, 0], v[ids][:, 1] - q[i, 1]) < .16) & (v[ids][:, 2] > axis)]
            if len(near): q[i, 2] = near[:, 2].max() + .05
        return q
    p = shape(B.v); W = WB[ids[own.query(p, k=6)[1]]].mean(1); uv = np.stack([np.tile(np.arange(n) / n, rows), np.repeat(np.linspace(1, 0, rows), n)], 1); mv = {k: shape(v) for k, v in B.morphs.items()}
    a = np.clip(.88 + .02 * np.random.default_rng(1).normal(size=(64, 64)), 0, 1); im = io.BytesIO(); Image.fromarray((a * 255).astype('uint8')).convert('RGB').save(im, 'WEBP', quality=70)
    save(f'you-{B.k}-scarf', B, [('scarf', B.cut(p, uv, np.stack([F, F], 2), W, mv), im.getvalue(), '#8c9980')])

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True); only = [a for a in sys.argv[4:] if a not in 'fm']; bodies = [a for a in sys.argv[4:] if a in 'fm'] or 'fm'; want = lambda n: not only or n in only; usual = {}
    for k in bodies:
        B = Body(k)
        if want('base'):
            sex = {'f': 'female', 'm': 'male'}[k]; parts = [('skin', B.cut(B.v, BT, SOLID, WB, B.morphs), picture(DATA / f'skins/textures/young_lightskinned_{sex}_diffuse3.png', 1024, sat=.75), None)]
            assert (parts[0][1][4] == skin_of(B)).all()
            p, uv, f, W, d, mv = B.garment(DATA / 'eyes/low-poly'); parts.append(('eyes', B.cut(p, uv, f, W, mv), picture(DATA / 'eyes/materials/brown_eye.png', 128), None, [picture(DATA / f'eyes/materials/{e}_eye.png', 128) for e in ('brown', 'brownlight', 'green', 'grey', 'blue')]))
            for t, at, li in (('dark', 'young_darkskinned_%s_diffuse', 1.9), ('old', 'old_lightskinned_%s_diffuse2', 1.02)): (OUT / f'you-{k}-{t}.webp').write_bytes(picture(DATA / 'skins/textures' / (at % sex + '.png'), 1024, sat=.62, light=li))
            b = 'eyebrow001' if k == 'm' else 'eyebrow005'; p, uv, f, W, d, mv = B.garment(DATA / 'eyebrows' / b); parts.append(('brow', B.cut(p, uv, f, W, mv), grey(DATA / 'eyebrows' / b / (b + '.png'), .95, alpha=True, size=128), None))
            save(f'you-{k}', B, parts, base=True)
        for n, folder in HAIRS.items():
            if want(n): p, uv, f, W, d, mv = B.garment(DATA / 'hair' / folder); pic = next((DATA / 'hair' / folder).glob('*_diffuse.png')); save(f'you-{k}-{n}', B, [('hair', B.cut(p, uv, f, W, mv), grey(pic, .95, alpha=True, size=512), None)])
        if want('scarf'): scarf(B)
        for n, folder in FITS[k].items():
            if want(n): usual[k + '-' + n] = outfit(B, n, folder)
    print(json.dumps(usual))

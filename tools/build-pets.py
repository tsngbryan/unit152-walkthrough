"""Builds the cats and dogs: a smooth skin over simple volumes, rigged like the people, with the coat painted on each vertex.

usage: build-pets.py <output dir> [names]   (needs numpy, scikit-image, scipy, pillow)
Every pet is described with its shoulder height as 1 (see PETS), then scaled to its real height.
"""
import sys, io, json, struct
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import CubicSpline
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes

A = np.array
hexc = lambda s: A([int(s[i:i + 2], 16) for i in (1, 3, 5)]) / 255
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
NOISE = gaussian_filter(np.random.default_rng(7).normal(size=(64, 64, 64)), 1, mode='wrap'); NOISE /= NOISE.std()
def noise(p, f, o=0):
    """smooth noise, f lumps to a shoulder height on each axis"""
    q = p * (np.broadcast_to(f, 3) * 2.5) + 11.3 + o * 7.7
    return map_coordinates(NOISE, q.reshape(-1, 3).T, order=1, mode='grid-wrap').reshape(p.shape[:-1])

def dist(p, a, b, r1, r2, s=(1, 1, 1)):
    """distance to a round cone, squashed by s around its first end"""
    s, a, b = A(s, float), A(a, float), A(b, float); q = (p - a) / s; d = (b - a) / s; t = np.clip((q @ d) / max(d @ d, 1e-9), 0, 1)
    return (np.linalg.norm(q - t[..., None] * d, axis=-1) - (r1 + (r2 - r1) * t)) * s.min()

def soft(a, b, k): return np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)

def pet(name, c):
    """c: H height in m, L shoulder to hip, chest, waist and leg sizes, head, ears, tail, fur and coat"""
    H = c['H']; L = c['L']; cr, wr = c['chest'], c['waist']; w = c.get('wide', .82); sz, hz = L / 2, -L / 2; lx = c.get('stance', cr * w * .62); lr = c['leg']; foot = c.get('paw', lr * 1.15)
    hr = c['head']; hy, hf = c['at']; head = A([0, hy, sz + hf]); ml, mr = c['muzzle']; el = 1 - cr * 1.75; nz = c.get('neck', .62) * hr
    B = [('pelvis', -1, (0, 1 - wr, hz * .9)), ('spine', 0, (0, 1 - cr * .9, 0)), ('neck', 1, (0, 1 - cr * .7, sz + cr * .3)), ('head', 2, tuple(head - A([0, hr * .1, hr * .5])))]
    tl = c['tail']; pts = [A([0, 1 - wr * .55, hz - wr * .55]) + A([0, y, z]) for y, z in tl['path']]
    tk = np.linspace(0, 3, 13); curve = CubicSpline(range(4), A(pts))(tk); cr_ = np.interp(tk, range(4), tl['r'])
    B += [('tail1', 0, tuple(pts[0])), ('tail2', 4, tuple(pts[1])), ('tail3', 5, tuple(pts[2]))]; kne = max(el * .55, .2)
    for s, x in (('l', lx), ('r', -lx)): B += [('fore1_' + s, 1, (x, max(el + .06, .3), sz)), ('fore2_' + s, len(B), (x, el * .56, sz - .01)), ('hind1_' + s, 0, (x, max(el + .1, .34), hz)), ('hind2_' + s, len(B) + 2, (x, kne, hz - .04))]
    names = [b[0] for b in B]; V = []; add = lambda bone, a, b, r1, r2, s=(1, 1, 1), k=.09: V.append((bone, a, b, r1, r2, s, k))
    ww = (w, 1, 1)
    add('spine', (0, 1 - cr, sz - cr * .1), (0, 1 - cr * .97, sz - L * .45), cr, cr * .93, ww); add('pelvis', (0, 1 - cr * .97, sz - L * .45), (0, 1 - wr * 1.02, hz + .08), cr * .92, wr, ww); add('pelvis', (0, 1 - wr * 1.02, hz + .06), (0, 1 - wr * 1.05, hz - .02), wr, wr * .93, ww)
    add('neck', (0, 1 - cr * .8, sz + cr * .25), tuple(head - A([0, hr * .35, hr * .35])), cr * .72, nz * 1.05, (.88, 1, 1), .1)
    # head: skull, cheeks, brow, muzzle, chin
    add('head', tuple(head), tuple(head + A([0, 0, hr * .12])), hr, hr * .94, c.get('skull', (1, .92, 1)), .05)
    for x in (-1, 1): add('head', tuple(head + A([x * hr * .42, -hr * .32, hr * .35])), tuple(head + A([x * hr * .4, -hr * .32, hr * .5])), hr * c.get('cheek', .5), hr * c.get('cheek', .5) * .9, k=.05)
    md = c.get('drop', .34); m0 = head + A([0, -hr * md, hr * .6]); m1 = head + A([0, -hr * (md + .06), hr * .85 + ml]); sm = c.get('snout', .72)
    add('head', tuple(m0), tuple(m1), mr * 1.15, mr * sm, (1.12, .88, 1), .045)
    for x in (-1, 1): add('head', tuple(m1 + A([x * mr * .42, -mr * .12, -mr * .15])), tuple(m1 + A([x * mr * .45, -mr * .22, -mr * .6])), mr * sm * .72, mr * sm * .7, k=.02)
    add('head', tuple(m1 + A([0, -mr * .72, -mr * .5])), tuple(m0 + A([0, -mr * .5, 0])), mr * .42, mr * .55, k=.02)
    # legs
    for s, x in (('l', lx), ('r', -lx)):
        add('fore1_' + s, (x * .95, max(el + .16, .36), sz - .02), (x, el * .56, sz - .015), lr * 1.75, lr, k=.08); add('fore2_' + s, (x, el * .56, sz - .015), (x, .08, sz), lr, lr * .88, k=.04); add('fore2_' + s, (x, foot * .72, sz + .01), (x, foot * .6, sz + foot * .85), foot, foot * .85, (1, .75, 1), .03)
        add('hind1_' + s, (x * .92, max(el + .2, .42), hz + .02), (x, kne * 1.12, hz + .04), c.get('thigh', wr * .8), lr * 1.25, (.8, 1, 1), .08); add('hind2_' + s, (x, kne * 1.12, hz + .035), (x, el * .36, hz - .1), lr * 1.2, lr * .8, k=.04); add('hind2_' + s, (x, el * .36, hz - .1), (x, .07, hz - .07), lr * .8, lr * .8, k=.03); add('hind2_' + s, (x, foot * .72, hz - .065), (x, foot * .6, hz - .055 + foot * .8), foot, foot * .85, (1, .75, 1), .03)
    r = tl['r']; ks = .04
    for i in range(12): add(['tail1', 'tail2', 'tail3'][i // 4], tuple(curve[i]), tuple(curve[i + 1]), cr_[i], cr_[i + 1], k=ks if i == 0 else .015)
    e = c['ears']; ear = []
    for x in (-1, 1):
        a, b = [head + A([x, 1, 1]) * q * hr for q in (A(e['from']), A(e['to']))]; ear.append((a, b)); add('head', tuple(a), tuple(b), e['r'][0] * hr, e['r'][1] * hr, e['s'], e.get('k', .02))
    h = c.get('grid', .0225); lo = A([-(max(cr * w, lx + foot, hr * 1.5) + .12), -.04, min(p[2] for p in pts) - .16]); lo[2] = min(lo[2], hz - wr - .15); hi = A([-lo[0], max(1.1, hy + hr + .1, max(p[1] for p in pts) + .14, max(b[1] for a, b in ear) + .12), sz + hf + hr + ml + mr + .1])
    ax = [np.arange(a, b, h) for a, b in zip(lo, hi)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype('f4')
    bald = [v for v in V if v[0] == 'head'][:1]
    def field(P, fur=True):
        D = None
        for v in V: d = dist(P, *v[1:6]); D = d if D is None else soft(D, d, v[6])
        if 'open' in e:   # the hollow in front of an upright ear
            for a, b in ear: D = np.maximum(D, -dist(P, tuple(a + A([0, .1, e['open']]) * hr), tuple(a + (b - a) * .82 + A([0, 0, e['open']]) * hr), e['r'][0] * hr * .72, e['r'][1] * hr * .5, e['s']))
        f = c.get('fur')
        if f and fur:
            face = np.exp(-(np.linalg.norm(P - (head + A([0, -hr * .1, hr + ml * .6])), axis=-1) / (hr * f.get('face', .75))) ** 2); k = (1 - face) * step(.02, .12, P[..., 1] if f.get('feet') is None else P[..., 1] + 1)
            
            for a, b in ear if 'open' in e else []: k = k * step(.03, .12, dist(P, tuple(a + (b - a) * .3), tuple(b), e['r'][0] * hr * .8, e['r'][1] * hr, e['s']))
            D = D - k * (f['len'] * (.72 + .28 * np.tanh(noise(P, f['f']))) + f.get('fine', 0) * np.tanh(noise(P, A(f['f']) * 2.1, 1)))
            for (y, z, rr, q) in f.get('ruff', []): D = soft(D, dist(P, (0, y, z), (0, y - rr * .4, z), rr, rr * .9, (.86, 1, .8)) - .012 * np.tanh(noise(P, f['f'], 3)) * q, .1)
        return np.maximum(D, .02 - np.abs(P[..., 0]) - np.maximum(P[..., 1] - el + .03, 0) * .6) if f else D   # long coats must not join the legs
    D = field(P); v, f, _, _ = marching_cubes(D, 0, spacing=(h,) * 3)
    # keep the one connected body
    n = len(v); lab = connected_components(coo_matrix((np.ones(len(f) * 2), (f[:, [0, 1]].T.reshape(-1), f[:, [1, 2]].T.reshape(-1))), (n, n)), False)[1]; keep = lab == np.bincount(lab).argmax(); f = f[keep[f[:, 0]]]; v = v[keep]; f = (np.cumsum(keep) - 1)[f]
    v += lo; G = [np.gradient(D, h, axis=i) for i in range(3)]; q = ((v - lo) / h).T; N = np.stack([map_coordinates(g, q, order=1) for g in G], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    if np.einsum('ij,ij->', np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), N[f[:, 0]]) < 0: f = f[:, ::-1]
    W = np.zeros((len(v), len(B)))
    for u in V: j = names.index(u[0]); W[:, j] = np.maximum(W[:, j], np.exp(-np.maximum(dist(v, *u[1:6]) + .012, 0) / .035))
    W += 1e-6; W[:, names.index('head')] += 2 * (np.linalg.norm(v - head, axis=1) < hr * 1.15); W /= W.sum(1, keepdims=True)
    # the coat, then the soft pink inside of the ears, dark lips and eye rims
    class G_: pass
    g = G_(); g.x, g.y, g.z = v.T; g.v = v; g.n = N; g.head = (v - head) / hr; g.H = W[:, 3]; g.sz, g.hz, g.el = sz, hz, el; g.m1 = m1; g.tail = W[:, 4:7].sum(1); g.t3 = W[:, 6]; g.ear = np.max([np.exp(-(np.maximum(dist(v, tuple(a + (b - a) * .25), tuple(b), e['r'][0] * hr * .9, e['r'][1] * hr, e['s']), 0) / (.12 * hr)) ** 2) for a, b in ear], 0) * (W[:, 3] > .4); g.leg = 1 - step(el * .55, el * 1.05, g.y); g.leg = g.leg * (1 - g.H) * (1 - np.clip(g.tail, 0, 1)); g.muz = np.linalg.norm((v - (m0 + m1) / 2) / A([mr * 1.35, mr * 1.2, ml * .5 + hr * .45]), axis=1)
    C = c['coat'](g); C = C * (1 + (c.get('grain', .022) * noise(v, A([26, 9, 26]), 5))[:, None])
    if c.get('fur'): fu = c['fur']; C = C * (1 + (min(fu['len'] * 3, .13) * np.tanh(noise(v, fu['f']) + .6 * noise(v, A(fu['f']) * 2.1, 1)))[:, None])   # locks: light tips, darker partings
    if 'open' in e:
        inn = g.ear * step(.25, .6, N[:, 2]) * step(.55, .85, (v[:, 1] - head[1]) / hr); C += (A(c.get('inner', [.83, .62, .56])) - C) * (inn * .75)[:, None]
    ey = A(c['eye'][0]) * hr; er = c['eye'][1] * hr; eyes = []
    for x in (-1, 1):   # sit each eye on the face, wherever the surface is
        o = head + A([x * ey[0], ey[1], 0]); zs = np.linspace(0, hr * 1.6 + ml, 240); q = o + zs[:, None] * A([0, 0, 1]); dd = field(q[None])[0]; z = zs[np.nonzero(dd < 0)[0].max()] if (dd < 0).any() else hr * .9; eyes.append(o + A([0, 0, z - er * .58]))
    for o in eyes: C += (A(c.get('rim', [.12, .09, .08])) - C) * (1 - step(er * 1.0, er * 1.45, np.linalg.norm(v - o, axis=1)))[:, None]
    lip = np.exp(-((v[:, 1] - (m1[1] - mr * sm * .5 - .35 * np.abs(v[:, 0]) * 0)) / (.011)) ** 2) * step(m0[2] + .02, m0[2] + .06, v[:, 2]) * (g.H > .5) * (g.muz < 1.5); C += (C * .35 - C) * (lip * .8)[:, None]
    # a fuller build: the trunk swells, the head and paws stay
    trunk = np.clip(W[:, 0] + W[:, 1] + .5 * W[:, 2] + .3 * (W[:, [7, 9, 11, 13]].sum(1)), 0, 1) if len(B) > 13 else W[:, 0]; full = N * A([1, .55, .6]) * (trunk * cr * .3)[:, None]
    # strokes of fur, laid along the body
    S = 256; rng = np.random.default_rng(3); t = gaussian_filter(rng.normal(size=(S, S)), (c.get('strand', (4, .7))), mode='wrap'); t = .93 + .07 * np.clip(t / t.std(), -2, 2) * c.get('stroke', .8); b = io.BytesIO(); Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).convert('RGB').save(b, 'WEBP', quality=80)
    uv = np.stack([(v[:, 2] - lo[2] + v[:, 0] * .5 + .2) / (hi[2] - lo[2] + .5), (v[:, 1] - lo[1]) / (hi[1] - lo[1])], 1); floor = v[:, 1].min(); up = lambda q: (np.asarray(q) - A([0, floor, 0])) * H
    parts = [('fur', up(v), N, uv, W, f.reshape(-1), full * H, b.getvalue(), None, np.clip(C, 0, 1))]; hw = np.eye(len(B))[3]
    def ball(o, r, sq=(1, 1, 1), n=10, m=16):
        a, u = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, m + 1), indexing='ij'); q = np.stack([np.sin(a) * np.cos(u), np.sin(a) * np.sin(u), np.cos(a)], -1).reshape(-1, 3); ix = []
        for i in range(n - 1):
            for j in range(m): k = i * (m + 1) + j; ix += [[k, k + m + 1, k + 1], [k + 1, k + m + 1, k + m + 2]]
        return q * r * A(sq) + A(o), q, A(ix)
    def solid(col): b = io.BytesIO(); Image.new('RGB', (8, 8), tuple(int(x * 255) for x in col)).save(b, 'WEBP', lossless=True); return b.getvalue()
    def put(kind, items, pic, cols=None, wt=hw):
        p, m, t, cc, o = [], [], [], [], 0
        for (a, q, i), col in items: p.append(a); m.append(q); t.append(i + o); cc.append(np.repeat(A(col, float)[None], len(a), 0) if np.ndim(col) == 1 else col); o += len(a)
        p = np.concatenate(p); parts.append((kind, up(p), np.concatenate(m), np.full((len(p), 2), .5), np.repeat(wt[None], len(p), 0), np.concatenate(t).reshape(-1), None, pic, None, np.concatenate(cc)))
    items = []; iris = hexc(c['eye'][2]); slit = c.get('slit')
    for x, o in zip((-1, 1), eyes):
        a, q, i = ball(o, er, n=18, m=20); look = A([x * c.get('squint', .28), .02, 1]); look /= np.linalg.norm(look); ang = q @ look; side = np.abs((q - ang[:, None] * look)[:, 0]) if slit else np.sqrt(np.maximum(1 - ang ** 2, 0))
        pu = (side < (.22 if slit else c.get('pupil', .5))) & (ang > .62 if slit else ang > 0); col = np.where(pu[:, None], A([.015, .015, .02]), np.where((ang > .35)[:, None], iris * (.75 + .5 * (ang - .5))[:, None], A([.1, .08, .07]))); items.append(((a, q, i), col))
        items.append((ball(o + look * er * .93 + A([-er * .2, er * .3, 0]), er * .16, n=5, m=6), [1, 1, 1]))
    nr = c.get('nose', .3) * mr; no = m1 + A([0, mr * sm * .5, 0]); zs = np.linspace(0, .3, 200); no = no + A([0, 0, zs[np.nonzero(field((no + zs[:, None] * A([0, 0, 1]))[None])[0] < 0)[0].max()] - nr * .25]); items.append((ball(no, nr, (1.25, .8, .7)), hexc(c.get('nosec', '#171414')))); put('eyes', items, solid((1, 1, 1)))
    if c.get('whisk'):
        items = []
        for x in (-1, 1):
            for j, (dy, dz) in enumerate(((.28, .1), (.06, .16), (-.16, .1))):
                a = m1 + A([x * mr * .62, -mr * .1 + (1 - j) * mr * .16, mr * .1]); b_ = a + A([x * .9, dy, dz]) * hr * .95; t = .0035; q = A([a + A([0, t, 0]), a - A([0, t, 0]), b_]); items.append(((np.concatenate([q, q]), np.repeat(A([[0, .3, .95]]), 6, 0), A([[0, 1, 2], [5, 4, 3]])), [.93, .92, .9]))
        put('eyes', items, solid((1, 1, 1)))
    # a collar, fitted to the fur around the neck
    p0, p1 = A([0, 1 - cr * .8, sz + cr * .25]), head - A([0, hr * .35, hr * .35]); d = (p1 - p0) / np.linalg.norm(p1 - p0); o = p0 + (p1 - p0) * c.get('collar', .55); u = A([1., 0, 0]); k = np.cross(d, u); n = 36; ring = []
    for i in range(n):
        a = i * 2 * np.pi / n; dr = u * np.cos(a) + k * np.sin(a); rs = np.linspace(.03, .55, 160); dd = field((o + rs[:, None] * dr)[None])[0]; out = np.nonzero(dd > 0)[0]; ring.append((dr, min(rs[out[0]] if len(out) else .3, nz * 1.9 + (.08 if c.get('fur') else 0))))
    rr = gaussian_filter(A([q[1] for q in ring]), 1.5, mode='wrap'); p, m, t = [], [], []; half, th = .022, .012
    for i in range(n):
        dr = ring[i][0]
        for a in np.arange(8) * np.pi / 4: p.append(o + dr * (rr[i] + .002 + th * np.cos(a)) + d * half * np.sin(a)); m.append(dr * np.cos(a) + d * np.sin(a))
        for j in range(8): a, b_ = i * 8 + j, i * 8 + (j + 1) % 8; q, s_ = ((i + 1) % n) * 8 + j, ((i + 1) % n) * 8 + (j + 1) % 8; t += [[a, b_, q], [b_, s_, q]]
    p, m, t = A(p), A(m), A(t)
    if np.cross(p[t[0, 1]] - p[t[0, 0]], p[t[0, 2]] - p[t[0, 0]]) @ m[t[0, 0]] < 0: t = t[:, ::-1]
    parts.append(('top', up(p), m, np.full((len(p), 2), .5), np.repeat(np.eye(len(B))[2][None], len(p), 0), t.reshape(-1), None, solid((.9, .9, .9)), c.get('band', '#b5653d'), None))
    save(name, names, [q[1] for q in B], [(A(q[2]) - A([0, floor, 0])) * H for q in B], parts); print('   ', len(v), 'vertices')

src = (Path(__file__).parent / 'build-people.py').read_text(); src = src[src.index('def save('):src.index('# which part of each')]; OUT = Path(sys.argv[1]); exec(src)

# ---------- coats ----------
def mix(C, col, k): return C + (hexc(col) - C) * np.clip(k, 0, 1)[..., None]
def plain(base, pale=None, back=None):
    def f(g):
        C = np.repeat(hexc(base)[None], len(g.x), 0)
        if pale: C = mix(C, pale, step(.1, -.6, g.n[:, 1]) * (1 - g.ear) * step(1.0, .7, g.y) * .9)
        if back: C = mix(C, back, step(.3, .9, g.n[:, 1]) * .8 * (1 - g.H))
        return C
    return f
def tabby(g):
    C = plain('#cf8a4c', '#f2e4d0')(g); wob = noise(g.v, 4, 2) * .8; s = step(.1, .55, np.sin(g.z * 27 + wob + np.abs(g.x) * 6)) * step(-.35, .25, g.n[:, 1]) * (1 - g.H); C = mix(C, '#96501f', s * .85 * (1 - g.leg))
    C = mix(C, '#96501f', step(.2, .7, np.sin(g.y * 34 + wob)) * g.leg * .6 * step(.12, .22, g.y)); C = mix(C, '#96501f', step(.2, .7, np.sin(np.arctan2(g.y - .7, -g.z) * 26)) * g.tail * .8)
    h = g.head; C = mix(C, '#96501f', g.H * step(.3, .8, np.sin(np.abs(h[:, 0]) * 15 + 1.2)) * step(.35, .6, h[:, 1]) * (1 - g.ear) * .8); C = mix(C, '#96501f', g.H * step(.4, .8, np.sin(h[:, 1] * 16)) * step(.55, .8, np.abs(h[:, 0])) * step(.3, .1, h[:, 1]) * .55)
    C = mix(C, '#f6ecdd', (g.muz < 1.12) * g.H * .95 + step(.13, .08, g.y) + step(.3, .75, g.n[:, 2]) * step(g.sz, g.sz + .1, g.z) * step(.95, .8, g.y) * (1 - g.H)); return C
def points(base, dark, blaze=None):
    def f(g):
        C = plain(base)(g); C = mix(C, dark, step(.75, .2, g.y / g.el) * (1 - g.H) * (1 - np.clip(g.tail, 0, 1)) * .9 + np.clip(g.tail * 1.2, 0, 1) + g.ear); C = mix(C, dark, g.H * step(1.75, .95, g.muz) * .93)
        if blaze: C = mix(C, blaze, g.H * step(.42, .3, np.abs(g.head[:, 0]) - .45 * step(.3, -.4, g.head[:, 1])) * (g.head[:, 2] > .2) * (1 - g.ear)); C = mix(C, blaze, step(.2, .12, g.y))
        return C
    return f
def calico(g):
    C = plain('#f7f2e9')(g); a, b = noise(g.v, 1.5, 4), noise(g.v, 1.7, 9); up = step(-.35, .1, g.n[:, 1]) * step(.3, .55, g.y); C = mix(C, '#cc7a35', step(.1, .3, a) * up); C = mix(C, '#2a2421', step(.25, .45, b) * up); h = g.head
    C = mix(C, '#cc7a35', g.H * step(.12, .25, h[:, 0]) * step(-.05, .2, h[:, 1])); C = mix(C, '#2a2421', g.H * step(-.12, -.25, h[:, 0]) * step(.0, .25, h[:, 1])); C = mix(C, '#f7f2e9', (g.muz < 1.15) * g.H * 1.); C = mix(C, '#2a2421', g.tail * step(.3, .6, np.sin(g.z * 16 + 1))); return C
def ticked(g):
    C = plain('#a98a66', '#e2d0b4', '#7d6044')(g); C = C * (1 + .13 * noise(g.v, 14, 3))[:, None]; C = mix(C, '#e9dcc6', (g.muz < 1.05) * g.H * .8); return mix(C, '#4a3626', g.t3 * .8)
def pug(g):
    C = plain('#d9bd92', '#ead7b6')(g); C = mix(C, '#1d1917', g.ear + g.H * step(1.6, 1.15, g.muz)); h = g.head; return mix(C, '#7a6248', g.H * step(.45, .9, np.sin(h[:, 1] * 22 + 3 * np.abs(h[:, 0]))) * (h[:, 1] > .2) * (h[:, 2] > .3) * .45)
def jack(g):
    C = plain('#f7f3ea')(g); h = g.head; C = mix(C, '#a8602c', g.H * step(.16, .26, np.abs(h[:, 0])) * step(-.45, -.25, h[:, 1]) * step(1.05, 1.25, g.muz) + g.ear); C = mix(C, '#a8602c', step(.55, .75, noise(g.v, 1.3, 12)) * step(-.1, .3, g.n[:, 1]) * (1 - g.H) * step(.5, .6, g.y)); return mix(C, '#a8602c', g.tail * step(g.hz - .1, g.hz - .06, g.z))
def special(g):
    C = plain('#b98650', '#e6cfa9', '#94622f')(g); C = mix(C, '#3b2b20', g.H * step(1.25, .7, g.muz) * .85 + g.ear * .6); return mix(C, '#f0e4cf', step(.13, .06, g.y) * .8)
def shih(g):
    C = plain('#f4eee2')(g); C = mix(C, '#a27a52', step(-.1, .3, g.n[:, 1]) * step(.2, .5, noise(g.v, 1.2, 6) + .35) * (1 - g.H) * step(.55, .7, g.y)); h = g.head; return mix(C, '#a27a52', g.H * step(.22, .38, np.abs(h[:, 0])) * step(-.6, -.2, h[:, 1]) * step(1., 1.35, g.muz) + g.ear)
def schnauzer(g):
    C = plain('#6d6e70', None, '#4f5053')(g); C = mix(C, '#dcdad4', g.H * step(1.75, 1.3, g.muz) + g.leg * .9 + step(-.3, -.7, g.n[:, 1]) * (1 - g.H) * .5); h = g.head; return mix(C, '#dcdad4', g.H * step(.12, .3, h[:, 1]) * step(.55, .4, h[:, 1]) * step(.12, .2, np.abs(h[:, 0])) * (h[:, 2] > .5))

# ---------- shapes ----------
CAT = dict(H=.25, L=.98, chest=.235, waist=.21, wide=.84, leg=.062, paw=.07, head=.19, at=(1.12, .38), muzzle=(.02, .085), drop=.34, snout=.78, cheek=.5, nose=.3, nosec='#b9716a', skull=(1.05, .92, .95), neck=.66, eye=((.44, .06), .2, '#8f9a3c'), slit=True, whisk=True, squint=.2, grid=.02,
           ears={'from': (.6, .62, -.05), 'to': (.82, 1.42, -.08), 'r': (.44, .07), 's': (1, 1, .42), 'open': .26, 'k': .035}, tail={'path': [(0, 0), (.06, -.3), (.28, -.52), (.62, -.5)], 'r': [.075, .068, .062, .045]}, coat=tabby, band='#7a3f45')
DOG = dict(H=.3, L=.95, chest=.25, waist=.2, wide=.8, leg=.055, head=.2, at=(1.2, .3), muzzle=(.17, .1), drop=.32, snout=.74, cheek=.45, nose=.42, neck=.7, eye=((.42, .1), .15, '#3a2415'), pupil=.6, squint=.3, grid=.021)
def of(base, **k): return {**base, **k}
def ears(base, **k): return {**base['ears'], **k}
UP = {'from': (.55, .6, -.1), 'to': (.8, 1.5, -.12), 'r': (.4, .08), 's': (1, 1, .42), 'open': .25, 'k': .03}
DROP = {'from': (.86, .3, -.1), 'to': (1.12, -.45, .12), 'r': (.22, .26), 's': (.4, 1, 1), 'k': .02}
FOLD = {'from': (.62, .72, -.05), 'to': (.86, .48, .4), 'r': (.3, .1), 's': (1, .5, 1), 'k': .02}
PETS = {
    'cat': CAT,
    'british': of(CAT, H=.28, L=.92, chest=.27, waist=.25, wide=.92, leg=.075, paw=.083, head=.225, at=(1.08, .33), cheek=.64, eye=((.44, .04), .2, '#c98a2c'), nosec='#4b4a50', fur=dict(len=.012, f=(16, 10, 16)), ears=ears(CAT, **{'to': (.86, 1.24, -.08), 'r': (.4, .1)}), tail={'path': [(0, 0), (.0, -.3), (.14, -.55), (.4, -.62)], 'r': [.1, .095, .09, .075]}, coat=plain('#7d8690', None, '#6c747e'), rim=[.2, .2, .22], inner=[.55, .5, .52], band='#c9a24b'),
    'siamese': of(CAT, H=.27, L=.95, chest=.205, waist=.175, wide=.8, leg=.05, paw=.058, head=.168, at=(1.2, .36), cheek=.4, muzzle=(.045, .078), eye=((.45, .08), .19, '#4f8fd0'), nosec='#3a2a24', ears=ears(CAT, **{'from': (.7, .55, -.05), 'to': (1.12, 1.5, -.08), 'r': (.5, .08)}), tail={'path': [(0, 0), (.02, -.32), (.24, -.58), (.62, -.6)], 'r': [.055, .048, .042, .028]}, coat=points('#eadfca', '#3d2a22'), inner=[.42, .3, .28], band='#8fb0e0'),
    'ragdoll': of(CAT, H=.29, L=1.0, chest=.25, waist=.24, wide=.92, leg=.07, paw=.082, head=.2, at=(1.12, .36), cheek=.56, eye=((.44, .04), .19, '#5d9ad6'), nosec='#b9716a', grid=.022, fur=dict(len=.05, f=(11, 5, 11), fine=.01, face=.95, ruff=[(.86, .56, .24, 1)]), tail={'path': [(0, 0), (-.02, -.32), (.14, -.62), (.5, -.74)], 'r': [.1, .14, .15, .08]}, coat=points('#efe6d8', '#7b6656', '#faf6ee'), collar=.5, band='#c98f95'),
    'singapura': of(CAT, H=.21, L=.93, chest=.225, waist=.2, head=.2, at=(1.15, .36), eye=((.45, .06), .235, '#9aa84a'), nosec='#a8604e', ears=ears(CAT, **{'to': (.98, 1.52, -.08), 'r': (.52, .1)}), coat=ticked, band='#f0ece2'),
    'calico': of(CAT, H=.25, coat=calico, eye=((.44, .06), .2, '#c79a3c'), band='#4a4f5a', tail={'path': [(0, 0), (.16, -.24), (.46, -.32), (.8, -.24)], 'r': [.07, .064, .058, .042]}),
    'poodle': of(DOG, H=.26, L=.82, chest=.235, waist=.2, wide=.9, leg=.075, paw=.085, head=.215, at=(1.24, .24), muzzle=(.16, .08), snout=.95, cheek=.35, eye=((.42, .02), .145, '#2a1a10'), ears=of(DROP, r=(.2, .36), to=(1.05, -.5, .05)), tail={'path': [(0, 0), (.18, -.06), (.32, -.1), (.4, -.1)], 'r': [.05, .06, .1, .1]}, grid=.024, fur=dict(len=.05, f=(12, 12, 12), fine=.018, face=.62, feet=1), coat=plain('#b0744a', None, '#a0683f'), strand=(1.2, 1.2), stroke=1.4, band='#8fb0e0'),
    'shihtzu': of(DOG, H=.25, L=1.05, chest=.27, waist=.25, wide=.95, leg=.085, paw=.1, head=.235, at=(1.16, .28), muzzle=(.03, .11), snout=.9, cheek=.5, nose=.34, eye=((.46, .0), .17, '#2a1a10'), ears=of(DROP, r=(.2, .36), to=(1.0, -.65, .02)), tail={'path': [(0, 0), (.24, -.06), (.36, .1), (.3, .26)], 'r': [.06, .1, .12, .09]}, grid=.024, fur=dict(len=.05, f=(12, 3.5, 12), fine=.012, face=.75, feet=1, ruff=[(1.02, .78, .13, 1)]), coat=shih, band='#c98f95'),
    'pug': of(DOG, H=.29, L=.88, chest=.29, waist=.235, wide=.98, leg=.065, paw=.072, head=.25, at=(1.1, .28), muzzle=(-.015, .125), drop=.3, snout=.95, cheek=.6, nose=.3, neck=.78, eye=((.5, .1), .19, '#2a1a10'), ears=of(FOLD, r=(.26, .12)), tail={'path': [(0, .02), (.13, -.02), (.15, .1), (.05, .12)], 'r': [.05, .05, .05, .045]}, coat=pug, band='#7a3f45'),
    'chihuahua': of(DOG, H=.2, L=.88, chest=.23, waist=.185, leg=.05, paw=.056, head=.235, at=(1.24, .22), muzzle=(.09, .075), cheek=.42, nose=.42, skull=(1.04, 1, 1), eye=((.46, .06), .2, '#2a1a10'), ears=of(UP, **{'from': (.72, .55, -.15), 'to': (1.3, 1.3, -.15), 'r': (.46, .1)}), tail={'path': [(0, 0), (.18, -.2), (.45, -.24), (.62, -.08)], 'r': [.04, .038, .034, .022]}, coat=plain('#cfa06a', '#f0e2c8', '#b98a52'), band='#b5653d'),
    'jack': of(DOG, H=.3, L=.95, chest=.225, waist=.18, head=.18, at=(1.2, .32), muzzle=(.17, .09), ears=of(FOLD), tail={'path': [(0, 0), (.16, -.1), (.32, -.14), (.42, -.12)], 'r': [.045, .04, .034, .022]}, coat=jack, band='#4a4f5a'),
    'pom': of(DOG, H=.21, L=.72, chest=.27, waist=.25, wide=1, leg=.052, paw=.056, head=.205, at=(1.24, .27), muzzle=(.14, .075), eye=((.42, .04), .155, '#2a1a10'), ears=of(UP, **{'to': (.72, 1.45, -.05), 'r': (.34, .1)}), tail={'path': [(.06, .02), (.3, -.02), (.44, .14), (.4, .3)], 'r': [.1, .15, .16, .1]}, grid=.025, fur=dict(len=.095, f=(11, 6, 11), fine=.012, face=1.0, ruff=[(.92, .42, .3, 1)]), coat=plain('#d08a4a', '#ecc795', '#c07838'), collar=.55, band='#7d8c6c'),
    'schnauzer': of(DOG, H=.33, L=.88, chest=.235, waist=.195, leg=.07, paw=.08, head=.18, at=(1.22, .28), muzzle=(.19, .1), snout=1.05, cheek=.4, eye=((.44, .06), .15, '#2a1a10'), ears=of(FOLD, **{'to': (.8, .5, .5)}), tail={'path': [(0, 0), (.12, -.04), (.2, -.07), (.26, -.08)], 'r': [.045, .042, .04, .03]}, fur=dict(len=.022, f=(15, 5, 15), fine=.008, face=.5, feet=1), coat=schnauzer, band='#b5653d'),
    'special': of(DOG, H=.48, L=.9, chest=.2, waist=.155, wide=.78, leg=.042, paw=.052, head=.145, at=(1.2, .3), muzzle=(.15, .072), eye=((.42, .1), .16, '#5a3418'), ears=of(UP, **{'to': (.74, 1.45, -.02)}), tail={'path': [(0, 0), (.1, -.2), (.34, -.3), (.52, -.16)], 'r': [.045, .045, .042, .026]}, coat=special, band='#c9a24b', grid=.018),
}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for n in sys.argv[2:] or PETS: pet(n, PETS[n])

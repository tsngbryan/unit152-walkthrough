"""Builds the cat: a smooth skin over simple volumes, rigged like the people. usage: build-cat.py <output dir>   (needs numpy, scikit-image, pillow)"""
import sys, io, json, struct
from pathlib import Path
import numpy as np
from PIL import Image
from skimage.measure import marching_cubes

A = np.array
# bones: name, parent, joint (metres, nose towards +z)
B = [('pelvis', -1, (0, .175, -.13)), ('spine', 0, (0, .185, 0)), ('neck', 1, (0, .20, .12)), ('head', 2, (0, .245, .175)), ('tail1', 0, (0, .19, -.185)), ('tail2', 4, (0, .215, -.255)), ('tail3', 5, (0, .28, -.29))]
for s, x in (('l', .038), ('r', -.038)): B += [('fore1_' + s, 1, (x, .15, .105)), ('fore2_' + s, len(B), (x, .08, .10)), ('hind1_' + s, 0, (x, .15, -.135)), ('hind2_' + s, len(B) + 2, (x, .085, -.165))]
names = [b[0] for b in B]
# volumes: from, to, radii, bone
V = [((0, .172, -.12), (0, .178, .03), .062, .058, 'pelvis'), ((0, .178, .0), (0, .178, .1), .058, .058, 'spine'), ((0, .19, .1), (0, .232, .16), .046, .038, 'neck'), ((0, .247, .178), (0, .247, .186), .046, .044, 'head'), ((0, .234, .205), (0, .231, .222), .024, .017, 'head'),
     ((0, .19, -.175), (0, .213, -.25), .019, .016, 'tail1'), ((0, .213, -.25), (0, .28, -.29), .016, .014, 'tail2'), ((0, .28, -.29), (0, .345, -.275), .014, .011, 'tail3')]
for s, x in (('l', .038), ('r', -.038)):
    V += [((x * .9, .16, .1), (x, .085, .1), .03, .017, 'fore1_' + s), ((x, .085, .1), (x, .016, .105), .016, .013, 'fore2_' + s), ((x, .012, .108), (x, .012, .122), .0155, .014, 'fore2_' + s),
          ((x * .9, .155, -.13), (x, .1, -.125), .042, .026, 'hind1_' + s), ((x, .09, -.13), (x, .05, -.168), .02, .014, 'hind2_' + s), ((x, .05, -.168), (x, .016, -.155), .013, .012, 'hind2_' + s), ((x, .012, -.152), (x, .012, -.132), .0155, .014, 'hind2_' + s),
          ((x * .62, .282, .172), (x * .82, .312, .17), .017, .003, 'head')]
h = .0066; lo, hi = A([-.09, -.012, -.33]), A([.09, .37, .26]); gx, gy, gz = [np.arange(a, b, h) for a, b in zip(lo, hi)]
P = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1)
def cone(p, a, b, r1, r2):
    a, b = A(a), A(b); t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (r1 + (r2 - r1) * t)
D = None
for v in V:
    d = cone(P, *v[:4]); k = .012 if v[4] == 'head' else .02
    D = d if D is None else np.minimum(D, d) - np.maximum(k - np.abs(D - d), 0) ** 2 / (4 * k)
v, f, n, _ = marching_cubes(D, 0, spacing=(h, h, h)); v += A([gx[0], gy[0], gz[0]]); n = -n if ((v[f[:, 1]] - v[f[:, 0]])[0] @ n[f[0, 0]]) else n
g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); N = np.zeros_like(v); [np.add.at(N, f[:, i], g) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
if (N * (v - v.mean(0))).sum() < 0: f = f[:, ::-1]; N = -N
v[:, 1] -= v[:, 1].min()
W = np.zeros((len(v), len(B)))
for q in V: W[:, names.index(q[4])] = np.maximum(W[:, names.index(q[4])], np.exp(-np.maximum(cone(v, *q[:4]) + .004, 0) / .007))
W /= W.sum(1, keepdims=True)
# coat: ginger, darker stripes, pale belly, muzzle and paws; seen from the side
S = 512; y, z = np.mgrid[0:S, 0:S]; y = (1 - y / S) * .37; z = z / S * .59 - .33
wave = np.sin(z * 190 + np.sin(y * 60) * 1.4 + np.sin(z * 37) * 1.2); stripe = np.clip((wave - .35) * 2.2, 0, 1) * np.clip((y - .11) * 22, 0, 1)
base = A([.80, .55, .33]); dark = A([.56, .33, .17]); pale = A([.95, .90, .82]); c = base + (dark - base) * stripe[..., None] * .8
white = np.maximum.reduce([np.clip((.135 - y) * 26, 0, 1) * (np.abs(z) < .12), np.clip((.03 - y) * 90, 0, 1), np.clip((z - .196) * 60, 0, 1) * (y < .24)]); c += (pale - c) * white[..., None]
rng = np.random.default_rng(4); c *= 1 + rng.normal(0, .035, (S, S, 1)); im = Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')); b = io.BytesIO(); im.save(b, 'WEBP', quality=80)
uv = np.stack([(v[:, 2] + .33) / .59, v[:, 1] / .37], 1)
def ball(c, r, sq=1):
    a, o = np.meshgrid(np.linspace(0, np.pi, 9), np.linspace(0, 2 * np.pi, 13), indexing='ij'); q = np.stack([np.sin(a) * np.cos(o), np.cos(a) * sq, np.sin(a) * np.sin(o)], -1).reshape(-1, 3); ix = []
    for i in range(8):
        for j in range(12): k = i * 13 + j; ix += [[k, k + 1, k + 13], [k + 1, k + 14, k + 13]]
    return q * r + A(c), q, A(ix)
def solid(col): b = io.BytesIO(); Image.new('RGB', (8, 8), col).save(b, 'WEBP'); return b.getvalue()
hw = np.eye(len(B))[names.index('head')]; parts = [('fur', v, N, uv, W, f.reshape(-1), None, b.getvalue(), None)]
def beads(kind, spots, r, col, sq=1):
    p, m, t, o = [], [], [], 0
    for s in spots: a, q, i = ball(s, r, sq); p.append(a); m.append(q); t.append(i + o); o += len(a)
    p = np.concatenate(p); parts.append((kind, p, np.concatenate(m), np.full((len(p), 2), .5), np.repeat(hw[None], len(p), 0), np.concatenate(t).reshape(-1), None, solid(col), None))
beads('eyes', [(.0185, .258, .2215), (-.0185, .258, .2215)], .0078, (120, 150, 70)); beads('eyes', [(.0195, .258, .2272), (-.0195, .258, .2272)], .0038, (15, 15, 15), 1.5); beads('eyes', [(0, .2415, .2395)], .0052, (190, 110, 105), .7)
src = (Path(__file__).parent / 'build-people.py').read_text(); src = src[src.index('def save('):src.index('# which part of each')]; OUT = Path(sys.argv[1]); exec(src)
save('cat', names, [q[1] for q in B], [q[2] for q in B], parts); print(len(v), 'vertices')

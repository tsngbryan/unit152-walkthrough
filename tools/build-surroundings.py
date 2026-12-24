"""Builds surroundings.json: the buildings, roads, water, greens and trees around Rajah Summit.

Input: Overture Maps parquet extracts (building, land, land_use, segment, water) in the folder given
as the first argument. (c) OpenStreetMap contributors, Overture Maps Foundation, ODbL.
Coordinates come out in tenths of a metre, east and north of the first corner of home 152.
Heights are the map's where it has them, and guessed from use and size where it doesn't.
"""
import json, math, random, sys
import pyarrow.parquet as pq, shapely, shapely.wkb as wkb
from shapely.geometry import Point, Polygon, LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree

LAT, LON, OE, ON = 1.3282, 103.8553, -347.88, 14.20
KX, KY = 111320 * math.cos(math.radians(LAT)), 110574
D, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]
R, HOME = 900, Point(5, -15)
random.seed(7)

def geom(b):
    return shapely.transform(wkb.loads(b), lambda a: (a - [LON, LAT]) * [KX, KY] - [OE, ON])
def rows(t):
    for r in pq.read_table(D + t + '.parquet').to_pylist():
        g = geom(r['geometry'])
        if g.distance(HOME) < R: yield g, r
def parts(g, kind):
    return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == kind and not q.is_empty]
def flat(pts):
    return [round(v * 10) for p in pts for v in p]

uses = [(g.buffer(0) if 'Polygon' in g.geom_type else g, r['class']) for g, r in rows('land_use')]
sites = unary_union([g for g, c in uses if c == 'construction' and 'Polygon' in g.geom_type])

# the two blocks the page models itself: the map's outlines at their known places
own, builds = [], []
for g, r in rows('building'):
    for p in parts(g, 'Polygon'): builds.append((p, r))
for at in ((37, -10), (5, -55)):
    own.append(min((p for p, _ in builds if p.area > 400), key=lambda p: p.distance(Point(at))))
print('own blocks', [(round(p.area), [round(v) for v in p.bounds]) for p in own])
own_zone = unary_union(own).buffer(1)
# the estate's pavilion, walkways and play areas are modelled by the page from the brochure's site plan (picture points)
def plan(a, b): return ((a * 1.0667 - 416) * .25 + 6.06, -(b * 1.0667 - 424) * .25 - 5.29)
halls = unary_union([Point(plan(470, 503)).buffer(12), Point(plan(506, 528)).buffer(8)])
made = [halls] + [Point(plan(a, b)).buffer(max(x, y) * .2667 + 1) for a, b, x, y in ((349, 452, 21, 16), (402, 470, 27, 20), (311, 425, 13, 19), (372, 352, 13, 15), (684, 229, 29, 11), (428, 436, 13, 13), (337, 483, 13, 13))]
made += [LineString([plan(*q) for q in l]).buffer(2.6) for l in (((236, 461), (291, 489), (349, 403), (364, 403)), ((468, 349), (467, 309), (541, 313), (640, 386)), ((561, 405), (641, 451)))]

# style: 0 homes, 1 glass and offices, 2 sheds and halls, 3 carpark
B, solids = [], []
for p, r in builds:
    d, a = p.distance(HOME), p.area
    if a < 25 or p.intersection(own_zone).area > .3 * a or p.intersection(halls).area > .3 * a: continue
    cls, sub = r['class'] or '', r['subtype'] or ''
    h = r['height'] or (r['num_floors'] or 0) * 3
    if not h:
        if cls in ('roof', 'shelter'): h = 3.5
        elif cls in ('parking',): h = 18
        elif a > 400 and p.intersection(sites).area > .5 * a: h = 112
        elif sub == 'residential' and cls != 'house' and a > 250: h = 36
        elif a < 70: h = 3.5
        elif a < 220: h = 8
        else: h = 12
    # the crowd far away only matters when it stands above the rest
    if d > 450 and h < 15 or d > 650 and h < 30: continue
    style = 3 if cls == 'parking' or (18 < h < 24 and p.distance(Point(60, 20)) < 5) else 0 if sub == 'residential' or h > 45 else 1 if sub in ('commercial', 'medical', 'civic') and h > 12 else 2 if h < 16 else 0
    q = p.simplify(.5 if d < 300 else 1.2)
    if q.is_empty or q.area < 20: continue
    solids.append(q)
    B.append([style, round(h, 1)] + flat(shapely.geometry.polygon.orient(q).exterior.coords[:-1]))

WIDE = {'motorway': 14, 'trunk': 13, 'primary': 11.5, 'secondary': 10, 'tertiary': 8, 'residential': 7, 'unclassified': 6.5, 'service': 4.5, 'cycleway': 2.4, 'footway': 1.8, 'path': 1.6, 'steps': 2, 'pedestrian': 5}
roads, wide_lines = [], []
for g, r in rows('segment'):
    w = WIDE.get(r['class'])
    if r['subtype'] != 'road' or not w: continue
    if w < 4 and g.distance(HOME) > 260: continue
    for l in parts(g, 'LineString'):
        if l.intersection(own_zone).length > .5 * l.length: continue
        l = l.simplify(.4 if l.distance(HOME) < 300 else 1.2)
        roads.append([w] + flat(l.coords)); wide_lines.append((l, w))
roads.sort(key=lambda q: q[0])

GREEN = {'park', 'grass', 'garden', 'recreation_ground', 'cemetery', 'village_green'}
land = []
for g, c in uses:
    k = 0 if c in GREEN else 1 if c == 'residential' else 2 if c == 'construction' else 3 if c in ('playground', 'pitch', 'track') else 4 if c in ('industrial', 'retail', 'commercial', 'garages') else None
    if k is None or k == 3 and any(g.distance(m) < 4 for m in made): continue
    for p in parts(g, 'Polygon'): land.append([5 if k == 2 and p.distance(own[0]) < 5 else k] + flat(p.simplify(.6).exterior.coords[:-1]))
woods = []
for g, r in rows('land'):
    if r['class'] in ('wood', 'forest', 'grassland', 'grass', 'scrub'):
        for p in parts(g, 'Polygon'): woods.append(p); land.append([0] + flat(p.simplify(.6).exterior.coords[:-1]))
land.sort(key=lambda q: {1: 0, 4: 1, 2: 2, 0: 3, 5: 4, 3: 5}[q[0]])

water, wet = [], []
box = HOME.buffer(R + 100)
for g, r in rows('water'):
    if r['subtype'] == 'ocean': continue
    for p in parts(g.intersection(box), 'Polygon'):
        wet.append(p); water.append([0] + flat(p.simplify(.5).exterior.coords[:-1]))
    for l in parts(g.intersection(box), 'LineString'):
        w = 16 if r['subtype'] in ('canal', 'river') and r['class'] != 'drain' else 3
        if any(p.buffer(2).contains(l) for p in wet if p.area > 5000): continue
        wet.append(l.buffer(w / 2)); water.append([w] + flat(l.simplify(.5).coords))

# trees: the mapped ones, then along the roads, in the parks and between the homes
tar = [l.buffer(w / 2 + 1.2) for l, w in wide_lines]
stop = [s.buffer(3) for s in solids] + tar + wet + [own_zone.buffer(5)] + made
tree, trees, cell = STRtree(stop), [], {}
def plant(x, y, size, force=False):
    p = Point(x, y); d = p.distance(HOME)
    if d > 620 or (not force and d > 260 and random.random() < (d - 260) / 420): return
    gap = 6 if d < 200 else 9
    i, j = int(x // 9), int(y // 9)
    if any(math.hypot(x - a, y - b) < gap for m in (-1, 0, 1) for n in (-1, 0, 1) for a, b in cell.get((i + m, j + n), [])): return
    if any(stop[k].contains(p) for k in tree.query(p)): return
    cell.setdefault((i, j), []).append((x, y)); trees.append((d, x, y, size))
for g, r in rows('land'):
    if r['subtype'] == 'tree':
        if g.geom_type == 'Point': plant(g.x, g.y, 7, True)
        else:
            for l in parts(g, 'LineString'):
                for s in range(0, int(l.length), 9): q = l.interpolate(s); plant(q.x, q.y, 7.5, True)
for l, w in wide_lines:
    if w < 6: continue
    for side in (-1, 1):
        s = random.random() * 8
        while s < l.length - 1:
            a, b = l.interpolate(s), l.interpolate(min(l.length, s + 1)); dx, dy = b.x - a.x, b.y - a.y; n = math.hypot(dx, dy) or 1; o = side * (w / 2 + 2.6 + random.random())
            plant(a.x - dy / n * o, a.y + dx / n * o, random.uniform(6.5, 10) if w > 7.5 else random.uniform(5, 8)); s += random.uniform(9, 14)
def scatter(p, per, lo, hi):
    x0, y0, x1, y1 = p.bounds
    for _ in range(int((x1 - x0) * (y1 - y0) / per)):
        x, y = random.uniform(x0, x1), random.uniform(y0, y1)
        if p.contains(Point(x, y)): plant(x, y, random.uniform(lo, hi))
for p in woods: scatter(p, 70, 7, 11)
for g, c in uses:
    if 'Polygon' not in g.geom_type: continue
    if c in GREEN: scatter(g, 130, 6, 10)
    elif c == 'residential': scatter(g, 240, 4.5, 7.5)
for g, c in uses:
    if c == 'construction' and 'Polygon' in g.geom_type and g.distance(own[0]) < 5: scatter(g, 26, 3.5, 6.5)
scatter(own_zone.buffer(45), 130, 4, 6.5)
for p in wet:
    if p.area > 3000: scatter(p.buffer(9).difference(p.buffer(3)), 60, 6, 9)
trees.sort()
MID, NEAR = (5, -15), 130
# the footbridge over the canal and the expressway is modelled in 08c-footbridge.js, so its path is not painted on the ground
roads = [r for r in roads if not (r[0] < 2.5 and any(math.hypot(r[1] / 10 - 15, r[2] / 10 - y) < 2 for y in (136, 142)))]
data = {'o': [flat(p.simplify(.4).exterior.coords[:-1]) for p in own], 'b': B, 'r': roads, 'l': land, 'w': water, 't': [v for d, x, y, s in trees for v in (round(x * 10), round(y * 10), round(s * 10))], 'n': sum(d < NEAR for d, *_ in trees)}
# two files: the nearest blocks, which every visit loads, and the rest of the district, which only the free view loads
def far_from(a, i=2): return min(math.hypot(a[k] / 10 - MID[0], a[k + 1] / 10 - MID[1]) for k in range(i, len(a) - 1, 2))
def beside(a):
    X, Y = a[1::2], a[2::2]
    return min(X) / 10 < MID[0] + 215 and max(X) / 10 > MID[0] - 215 and min(Y) / 10 < MID[1] + 215 and max(Y) / 10 > MID[1] - 215
near = {**data, 'b': [b for b in B if far_from(b) < NEAR], **{k: [a for a in data[k] if beside(a)] for k in 'rlw'}}
near['t'] = [v for d, x, y, s in trees if d < NEAR for v in (round(x * 10), round(y * 10), round(s * 10))]
far = {**data, 'b': [b for b in B if far_from(b) >= NEAR], 't': data['t'][len(near['t']):], 'n': 0}
for name, part in ((OUT, near), (OUT.replace('.json', '-far.json'), far)): open(name, 'w').write(json.dumps(part, separators=(',', ':')))
print({k: len(v) if isinstance(v, list) else v for k, v in data.items()}, 'corners', sum(len(b) // 2 - 1 for b in B), 'trees', len(trees))

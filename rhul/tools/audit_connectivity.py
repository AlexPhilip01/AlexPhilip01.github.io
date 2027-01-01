#!/usr/bin/env python3
"""Phase 4D: checks a built campus (data folder) against the mapped roads, paths and barriers. Usage:
     audit_connectivity.py DATA_DIR OUT.json
Every finding is [class, x, z, length or value, what, evidence]. It does not read the page's own test results; the page is driven and walked separately (tests/)."""
import json, math, os, sys
import numpy as np, cv2
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import road_network as RN
D = sys.argv[1]; C = json.load(open(os.path.join(D, 'campus.json'))); E = json.load(open(os.path.join(D, 'environment.json'))); LC = cv2.imread(os.path.join(D, 'landcover.png'), 0)
G = C['grid']; DET = G['a'] * G['e'] - G['b'] * G['d']; TJ = json.load(open(os.path.join(D, 'terrain.json')))
RN.widths_used.update(RN.widths(lambda x, z: False)); OUT = Polygon(C['outline'])
def lc(x, z):
    X, Z = x - G['c'], z - G['f']; i, j = round((G['e'] * X - G['b'] * Z) / DET), round((-G['d'] * X + G['a'] * Z) / DET); return int(LC[j, i]) if 0 <= j < LC.shape[0] and 0 <= i < LC.shape[1] else 0
def samp(p, s=1.0):
    g = LineString(p); n = max(1, int(g.length / s)); return [g.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]
near = lambda x, z, m=25: OUT.distance(Point(x, z)) < m
edges = [e[4] for e in C['roads']['edges']] + [l['p'] for l in E.get('road_links', [])]; EL = [LineString(p) for p in edges]
bars = [('wall ' + w['id'], w['p']) for w in E['walls']] + [('fence', f) for f in E['fences']] + [('hedge', h['p']) for h in E['hedges']] + [('retaining wall', r) for r in E['retaining']]
gates = [LineString(f) for f, k in zip(E['fences'], E.get('fence_kind', [])) if k == 'gate']
BL = [LineString(p) for _, p in bars]; bt = STRtree(BL); blds = [(b['id'], Polygon(b['o']).buffer(0)) for b in C['buildings'] if b['id'] != 'B25' and len(b['o']) > 3]; bdt = STRtree([p for _, p in blds])
road = RN.PUBLIC + RN.CAMPUS + list(RN.RESTRICTED); found = []; count = {}
def add(c, x, z, v, what, ev): found.append([c, round(x, 1), round(z, 1), round(v, 1), what, ev])
def runs(p, bad, step=1.0):
    s = samp(p, step); cur = []; res = []
    for q in s + [None]:
        if q is not None and bad(*q): cur.append(q)
        else:
            if cur: res.append((cur[len(cur) // 2], len(cur) * step))
            cur = []
    return res
name = lambda i: (RN.WAYS[i]['t'].get('name') or RN.RESTRICTED.get(i, '') or RN.WAYS[i]['k'])
ev = lambda i: 'OpenStreetMap way %d of the extract, edited %s' % (i, RN.WAYS[i]['d'])

# 1 a wall, fence or hedge across a road, or standing on its surface
for (n, p), g in zip(bars, BL):
    if any(g.equals(q) for q in gates): continue
    for i, r in enumerate(EL):
        x = g.intersection(r)
        for q in getattr(x, 'geoms', [x]):
            if not q.is_empty: add('wall across a road', q.centroid.x, q.centroid.y, 0, n + ' crosses a driven line', 'no road passes a wall there on OpenStreetMap')
    for q, l in runs(p, lambda x, z: lc(x, z) == 3, .5):
        if l >= 1: add('wall on road surface', *q, l, n, 'the two overlap in the model')
# 2 road and building
for i, r in enumerate(EL):
    for q, l in runs(list(r.coords), lambda x, z: any(blds[int(k)][1].distance(Point(x, z)) < 1.0 for k in bdt.query(Point(x, z).buffer(1.0))), .5):
        k = min(blds, key=lambda b: b[1].distance(Point(q))); add('road through a building', *q, l, 'driven line within 1 m of ' + k[0], 'survey outline of the building')
# 3 mapped openings that are shut, and 4 mapped paths a barrier crosses
allb = RN.barriers(); ops = [(o, b) for b in allb for o in b['open'] if near(o[0], o[1])]; count['openings'] = len(ops)
for o, b in ops:
    if 'locked' in o[4]: continue   # a gate that is locked in reality is meant to be shut
    d = min((g.distance(Point(o[0], o[1])) for g in BL), default=9)
    if d < .6: add('missing opening', o[0], o[1], o[2], '%s %d: way through for a %s is shut' % (b['k'], b['i'], o[3]), ev(o[5]))
seen = [Point(o[0], o[1]) for o, _ in ops]; paths = [w for w in RN.WAYS if RN.outdoors(w) and 'layer' not in w['t'] and not (w['p'][0] == w['p'][-1] and len(w['p']) > 3) and any(near(*q, 5) for q in w['p'])]
for w in paths:
    g = LineString(RN.foot_line(w['i']))
    for k in bt.query(g):
        x = g.intersection(BL[int(k)])
        for q in getattr(x, 'geoms', [x]):
            if not q.is_empty and near(q.centroid.x, q.centroid.y) and all(q.centroid.distance(s) > 1.5 for s in seen) and not any(BL[int(k)].equals(v) for v in gates): add('wall across a footpath', q.centroid.x, q.centroid.y, 0, bars[int(k)][0], ev(w['i']))
# 5 mapped roads the model lacks, and 6 roads out of place; 7 model roads on no map
R = {i: LineString(RN.clip(RN.WAYS[i])) for i in road}; allR = unary_union(list(R.values())); PK = unary_union([Polygon(RN.WAYS[i]['p']).buffer(4) for i in RN.PARKING + RN.GRAVEL])
for i in road:
    aisle = RN.WAYS[i]['t'].get('service') == 'parking_aisle'
    for q, l in runs(list(R[i].coords), lambda x, z: near(x, z, 60) and lc(x, z) != 3):
        if l >= 5: add('mapped road missing', *q, l, name(i), ev(i))
    if aisle: continue
    for q, l in runs(list(R[i].coords), lambda x, z: near(x, z, 60) and lc(x, z) == 3 and min(g.distance(Point(x, z)) for g in EL) > 3.0):
        if l >= 8: add('road out of place', *q, l, name(i) + ': driven line %.1f m from the mapped road' % min(g.distance(Point(q)) for g in EL), ev(i))
for i, g in enumerate(EL):
    for q, l in runs(list(g.coords), lambda x, z: allR.distance(Point(x, z)) > 5 and not PK.contains(Point(x, z))):
        if l >= 8: add('road not on the map', *q, l, 'modelled road %d' % i, 'no mapped road within 5 m')
# 8 ends that stop short of another road, 9 steep or stepped roads
ends = {}
for e in C['roads']['edges']:
    for n in e[:2]: ends[n] = ends.get(n, 0) + 1
for n, k in ends.items():
    if k > 1: continue
    q = Point(C['roads']['nodes'][n]); own = [i for i, e in enumerate(C['roads']['edges']) if n in e[:2]]
    if C['roads']['edges'][own[0]][2] < 6: continue   # a mapped stub, joined at its other end
    d, i = min((g.distance(q), i) for i, g in enumerate(EL) if i not in own)
    if d < 5: add('disconnected road end', q.x, q.y, d, 'ends %.1f m from another road' % d, 'model road network')
near_t = np.frombuffer(open(os.path.join(D, 'terrain_near.bin'), 'rb').read(), dtype='<i2' if TJ['near'].get('type', 'int16') == 'int16' else '<u2').astype(float); T = TJ['near']; W_, H_ = T['w'], T['h']; near_t = near_t[:W_ * H_].reshape(H_, W_) * T.get('scale', .01) + T.get('offset', 0)
def hgt(x, z):
    u, v = (x - T['x0']) / T['step'], (z - T['z0']) / T['step']; i, j = int(u), int(v); f, g = u - i, v - j; return (near_t[j, i] * (1 - f) + near_t[j, i + 1] * f) * (1 - g) + (near_t[j + 1, i] * (1 - f) + near_t[j + 1, i + 1] * f) * g
for g in EL:
    s = samp(g.coords, 3); y = [hgt(*q) for q in s]
    for a, b, q in zip(y, y[1:], s):
        if abs(b - a) / 3 > .18: add('abrupt change of level', *q, abs(b - a) / 3 * 100, 'road gradient %.0f%%' % (abs(b - a) / 3 * 100), 'terrain under the model road')
# 10 mapped footpaths with no walking surface, 11 mapped barriers missing or out of place
for w in paths:
    for q, l in runs(RN.foot_line(w['i']), lambda x, z: near(x, z, 5) and lc(x, z) not in (3, 5, 7) and not any(blds[int(k)][1].contains(Point(x, z)) for k in bdt.query(Point(x, z)))):
        if l >= 8: add('mapped path missing', *q, l, w['k'], ev(w['i']))
for b in allb:
    if not any(near(*q) for q in b['p']): continue
    for part in b['parts']:
        for q, l in runs(part, lambda x, z: near(x, z) and min(g.distance(Point(x, z)) for g in BL) > 1.5 and not any(blds[int(k)][1].buffer(1).contains(Point(x, z)) for k in bdt.query(Point(x, z).buffer(1)))):
            if l >= 3: add('mapped barrier missing or out of place', *q, l, '%s %d%s' % (b['k'], b['i'], ', ' + b['t']['material'] if b['t'].get('material') else ''), ev(b['i']))
BW = unary_union([LineString(b['p']) for b in RN.WAYS if b['c'] == 'B'])
for (n, p), g in zip(bars, BL):
    for q, l in runs(p, lambda x, z: BW.distance(Point(x, z)) > 2):
        if l >= 3: add('barrier not on the map', *q, l, n, 'no mapped barrier within 2 m')
# 12 one-way rules
for i in road:
    if RN.WAYS[i]['t'].get('oneway') != 'yes': continue
    m = R[i].interpolate(.5, normalized=True); k = min(range(len(EL)), key=lambda k: EL[k].distance(m)); ok = k < len(C['roads']['edges']) and len(C['roads']['edges'][k]) > 5 and C['roads']['edges'][k][5] == 1 or any(LineString(o['p']).distance(m) < 7 for o in E['oneway'])
    if not ok and i != 526 and near(m.x, m.y, 60): add('one-way rule missing', m.x, m.y, R[i].length, name(i), ev(i))
count.update(road_edges=len(C['roads']['edges']) + len(E.get('road_links', [])), road_m=round(sum(g.length for g in EL)), junctions=sum(v > 2 for v in ends.values()), barriers=len(bars), barrier_m=round(sum(g.length for g in BL)), mapped_roads=len(road), mapped_barriers=sum(any(near(*q) for q in b['p']) for b in allb), mapped_paths=len(paths), path_m=round(sum(LineString(w['p']).length for w in paths)))
json.dump(dict(count=count, found=found), open(sys.argv[2], 'w'), indent=0)
t = {}
for f in found: t.setdefault(f[0], []).append(f[3])
print(count); [print('%-40s %4d  %7.0f m' % (k, len(v), sum(v))) for k, v in sorted(t.items())]

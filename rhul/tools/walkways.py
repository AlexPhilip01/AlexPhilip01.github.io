#!/usr/bin/env python3
"""Phase 5B: every footpath of the campus as a graph. Finds dead ends, gaps, paths through buildings and barriers and steep places, adds the short links that are
missing (written to data/environment.json as `walk_links`), and works out walking routes to every building and destination, with and without steps.
Usage: walkways.py [--report]   (writes tools/walkway_audit.json; write_5b_registers.py turns that into the Markdown audit)"""
import collections, heapq, json, math, os, sys
import cv2, numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '..', 'data'); sys.path.insert(0, H)
C = json.load(open(D + '/campus.json')); E = json.load(open(D + '/environment.json')); N = json.load(open(D + '/entrances.json')); LC = cv2.imread(D + '/landcover.png', 0)
G = C['grid']; DET = G['a'] * G['e'] - G['b'] * G['d']; M = json.load(open(D + '/terrain.json'))['near']; TY = np.frombuffer(open(D + '/terrain_near.bin', 'rb').read(), '<u2').reshape(M['h'], M['w']) / 100
def lc(x, z):
    X, Z = x - G['c'], z - G['f']; i, j = round((G['e'] * X - G['b'] * Z) / DET), round((-G['d'] * X + G['a'] * Z) / DET); return int(LC[j, i]) if 0 <= j < LC.shape[0] and 0 <= i < LC.shape[1] else 0
def ground(x, z):
    u, v = (x - M['x0']) / M['step'], (z - M['z0']) / M['step']; i, j = int(u), int(v); u -= i; v -= j
    if not (0 <= i < M['w'] - 1 and 0 <= j < M['h'] - 1): return 0.
    return float((TY[j, i] * (1 - u) + TY[j, i + 1] * u) * (1 - v) + (TY[j + 1, i] * (1 - u) + TY[j + 1, i + 1] * u) * v)
U = E['underpass']; UX = (min(p[0] for p in U['cut']), max(p[0] for p in U['cut']))
def height(x, z, way):
    if way == U['way'] and Polygon(U['cut']).contains(Point(x, z)):
        F = U['floor']; return float(np.interp(x, [f[0] for f in F], [f[1] for f in F]))
    return ground(x, z)
OUT = Polygon(C['outline']); BL = [(b['id'], Polygon(b['o']).buffer(0)) for b in C['buildings'] if len(b['o']) > 3]; NAME = {b['id']: b.get('name') or b['id'] for b in C['buildings']}; bt = STRtree([p for _, p in BL])
# the rail along the front of the Estates building is mapped without a break, across its entrance: a 1.8 m opening is made opposite the door
_f = next((i for i, f in enumerate(E['fences']) if len(f) == 3 and math.dist(f[-1], (254.5, -411.4)) < .3), None)
if _f is not None:
    _l = LineString(E['fences'][_f]); _t = _l.project(Point(223.1, -401.4)); _p = lambda a, b: [[round(q, 1) for q in c] for c in __import__('shapely.ops', fromlist=['substring']).substring(_l, a, b).coords]
    E['fences'][_f] = _p(0, _t - .9); E['fences'].append(_p(_t + .9, _l.length)); E['fence_kind'].append(E['fence_kind'][_f])
BAR = [('wall', LineString(w['p'])) for w in E['walls'] if len(w['p']) > 1] + [('fence', LineString(f)) for f, k in zip(E['fences'], E['fence_kind']) if k != 'gate'] + [('hedge', LineString(h['p'])) for h in E['hedges'] if len(h['p']) > 1] + [('retaining wall', LineString(r)) for r in E['retaining'] if len(r) > 1]; bar = STRtree([g for _, g in BAR])
import road_network as RN
P = C['paths']; nodes = [tuple(n) for n in P['nodes']]; edges = [dict(a=e[0], b=e[1], L=e[2], w=e[3], p=[tuple(q) for q in e[4]], kind=e[5], way=e[6]) for e in P['edges']]
R = C['roads']; RL = [LineString(e[4]) for e in R['edges']]; rt = STRtree(RL)
TUN = {i for i, w in enumerate(RN.WAYS) if w['t'].get('tunnel') or w['t'].get('indoor') == 'yes'}
doors = [d for d in N['doors'] if 'x' in d]; DP = [(d['x'] + d['nx'] * 1.5, d['z'] + d['nz'] * 1.5) for d in doors]
seglen = lambda p: sum(math.dist(a, b) for a, b in zip(p, p[1:]))
def crossing(g, way=None):   # what stands across a line
    r = []
    for k in bar.query(g):
        n, b = BAR[int(k)]; x = g.intersection(b)
        if not x.is_empty and not (way == U['way'] and UX[0] - 1 < x.centroid.x < UX[1] + 1): r.append((n, round(x.centroid.x, 1), round(x.centroid.y, 1)))
    for k in bt.query(g):
        n, b = BL[int(k)]; x = g.intersection(b)
        if x.length > .6: r.append(('building ' + n, round(x.centroid.x, 1), round(x.centroid.y, 1)))
    return r

# ---------------------------------------------------------------- dead ends
deg = {}
for e in edges:
    for n in (e['a'], e['b']): deg[n] = deg.get(n, 0) + 1
EL = [LineString(e['p']) for e in edges]; et = STRtree(EL)
ends, links = [], []
for n, k in deg.items():
    if k != 1: continue
    x, z = nodes[n]; me = next(e for e in edges if n in (e['a'], e['b'])); pt = Point(x, z); far = not OUT.buffer(3).contains(pt)
    dr = min(((math.dist((x, z), q), i) for i, q in enumerate(DP)), default=(99, 0)); rd = min((g.distance(pt) for g in RL), default=99)
    others = sorted((EL[int(i)].distance(pt), int(i)) for i in et.query(pt.buffer(9)) if edges[int(i)] is not me); gap = others[0] if others else (99, 0)
    ring = [lc(x + math.cos(a) * r, z + math.sin(a) * r) for r in (1.2, 2.2, 3.2) for a in np.arange(0, 6.28, .4)]; bd = min((b.distance(pt) for _, b in BL), default=99); bid = min(BL, key=lambda b: b[1].distance(pt))[0]
    if far: kind = 'leaves the campus'
    elif dr[0] < 3.6: kind = 'door of ' + NAME[doors[dr[1]]['building']]
    elif 3 in ring or rd < 6: kind = 'meets a road or car park'
    elif gap[0] < 1.0: kind = 'joins another path'
    elif 5 in ring: kind = 'opens on to paving'
    elif bd < 2.5: kind = 'stops at the wall of ' + NAME[bid]
    else: kind = 'ends in the open'
    q = None
    if kind in ('ends in the open', 'opens on to paving') and gap[0] < 9:   # a short link to the next path, if nothing is in the way
        t = EL[gap[1]].interpolate(EL[gap[1]].project(pt)); g = LineString([pt, t]); bad = crossing(g)
        dy = abs(ground(x, z) - ground(t.x, t.y)) / max(g.length, .5)
        if not bad and g.length > .3 and dy < .2: q = dict(p=[[x, z], [round(t.x, 1), round(t.y, 1)]], m=round(g.length, 1), to=edges[gap[1]]['way'], frm=me['way'], edge=gap[1])
    ends.append(dict(n=n, at=[x, z], way=me['way'], what=kind, gap=round(gap[0], 1), link=q))
    if q: links.append(dict(q, n=n))

# links that the map leaves out but the ground does not: [from way, its end, to way or None (a road), why]
for fw, q, tw, why in ((139, (-202.4, -58.4), 151, "through the north gate arch of Founder's Building"), (145, (-107.2, 39.3), 531, "through the south gate arch of Founder's Building"), (139, (-208.9, -64.8), 335, "forecourt of the north gate"), (179, (-20.8, -208.7), None, 'head of the steps to the paving beside the Moore Building'), (875, (284.9, 194.1), None, 'behind car park 9')):
    n = min(deg, key=lambda k: math.dist(nodes[k], q)); c = [(EL[i].distance(Point(nodes[n])), i) for i, e in enumerate(edges) if (e['way'] == tw if tw else e['way'] != fw)]; d, i = min(c); t = EL[i].interpolate(EL[i].project(Point(nodes[n]))); links.append(dict(p=[list(nodes[n]), [round(t.x, 1), round(t.y, 1)]], m=round(d, 1), to=edges[i]['way'], frm=fw, edge=i, n=n, why=why))
# ---------------------------------------------------------------- along each path
through, steep, narrow = [], [], []
for e in edges:
    if e['way'] in TUN: continue
    g = LineString(e['p']); c = [q for q in crossing(g, e['way']) if OUT.buffer(5).contains(Point(q[1], q[2]))]
    for q in c: through.append(dict(way=e['way'], kind=e['kind'], what=q[0], at=[q[1], q[2]]))
    if e['kind'] != 'steps' and g.length > 3:
        s = np.linspace(0, g.length, max(2, int(g.length / 3) + 1)); y = [height(*g.interpolate(t).coords[0], e['way']) for t in s]; gr = [(abs(b - a) / (t1 - t0), t0) for a, b, t0, t1 in zip(y, y[1:], s, s[1:])]; top = max(gr); e['grade'] = top[0]
        if top[0] > 1 / 12: q = g.interpolate(top[1]).coords[0]; steep.append(dict(way=e['way'], at=[round(q[0], 1), round(q[1], 1)], grade=round(top[0] * 100, 1)))
    if e['w'] < 1.2: narrow.append(dict(way=e['way'], w=e['w'], at=list(e['p'][0])))

# ---------------------------------------------------------------- the graph: paths, links, roads and paved ground
adj = {}
def join(a, b, L, kind, way=None, grade=0): L = max(L, 0.0); adj.setdefault(a, []).append((b, L, kind, way, grade)); adj.setdefault(b, []).append((a, L, kind, way, grade))
# pieces of mapped path that run through something solid in the scene (tools/tests/walkblocked.js): mostly ways through buildings whose inside is not modelled. No route uses them
SHUT = {}
import founders_square as FS; OBS = FS.obstacles(E['square']); seated = lambda g: any(o.distance(g) < .3 for o in OBS)   # Phase 5C: seats and walls round the square
_bf = os.path.join(H, 'walkway_blocked.json')
for w, who, n_, pp in (json.load(open(_bf)) if os.path.exists(_bf) else []):
    for q in pp:
        c = [(EL[i].distance(Point(q)), i) for i, e in enumerate(edges) if e['way'] == w]
        if c and min(c)[0] < 1: SHUT.setdefault(min(c)[1], []).append(EL[min(c)[1]].project(Point(q)))
def split(i, q):   # a new point on path i
    e = edges[i]; g = EL[i]; t = g.project(Point(q)); k = ('s', i, round(t, 1)); cuts.setdefault(i, {})[round(t, 1)] = k; pos[k] = g.interpolate(t).coords[0]; return k
cuts, pos = {}, {('n', i): q for i, q in enumerate(nodes)}
for l in links: l['node'] = split(l['edge'], l['p'][1])
for i, q in enumerate(R['nodes']): pos[('r', i)] = tuple(q)
rcuts = {}
def rsplit(i, q): g = RL[i]; t = round(g.project(Point(q)), 1); k = ('q', i, t); rcuts.setdefault(i, {})[t] = k; pos[k] = g.interpolate(t).coords[0]; return k
pend = []
for n in deg:   # every path node within reach of a carriageway, across open ground, is joined to it
    x, z = nodes[n]; pt = Point(x, z)
    for i in rt.query(pt.buffer(9)):
        g = RL[int(i)]; d = g.distance(pt)
        if d > R['edges'][int(i)][3] / 2 + (6 if nodes[n] == (-208.9, -64.8) else 3.2): continue
        t = g.interpolate(g.project(pt)); 
        if d > .4 and crossing(LineString([pt, t])): continue
        pend.append((('n', n), rsplit(int(i), (x, z)), d))
def paved(a, b):
    n = max(2, int(math.dist(a, b) / .7)); return sum(lc(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) in (3, 5, 7) for k in range(n + 1)) / (n + 1)
SOLID = STRtree([g for _, g in BL if _ != 'B25'] + [b.buffer(.25) for _, b in BAR]); FND = Polygon(C['founders']['outline'] if isinstance(C['founders'].get('outline'), list) else next(b['o'] for b in C['buildings'] if b['id'] == 'B25')).buffer(0)
def wander(x, z, out=None, reach=45):   # a way on foot from a door to the nearest path or road round whatever is in between: 0.5 m squares, lawn costs three times as much as paving
    S = .5; n = int(reach / S); seen, q, prev = {}, [(0., 0, 0)], {(0, 0): None}
    def free(i, j):
        k = (i, j)
        if k not in seen: p = Point(x + i * S, z + j * S); seen[k] = (abs(i) + abs(j) < 4) or not any(SOLID.geometries[int(m)].distance(p) < .5 for m in SOLID.query(p.buffer(.5)))
        return seen[k]
    dist = {(0, 0): 0.}
    while q:
        d, i, j = heapq.heappop(q)
        if d > dist[i, j]: continue
        X, Z = x + i * S, z + j * S; p = Point(X, Z)
        if d > 1:
            hit = [(EL[int(m)].distance(p), 'p', int(m)) for m in et.query(p.buffer(.6))] + [(RL[int(m)].distance(p) , 'r', int(m)) for m in rt.query(p.buffer(1.2))]
            hit = [h for h in hit if h[0] < (.6 if h[1] == 'p' else 1.2) and not (h[1] == 'p' and SHUTAT(h[2], p))]
            if hit:
                h = min(hit); line = [(X, Z)]; k = (i, j)
                while prev[k] is not None: k = prev[k]; line.append((x + k[0] * S, z + k[1] * S))
                g = (EL if h[1] == 'p' else RL)[h[2]]; e = g.interpolate(g.project(p)); line = [(x, z)] + line[::-1][1:] + [(e.x, e.y)]; g = LineString(line); return h[1], h[2], (e.x, e.y), [(round(a, 1), round(b, 1)) for a, b in g.simplify(.3).coords], g.length
        for u, v, l in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
            a, b = i + u, j + v
            if abs(a) > n or abs(b) > n or not free(a, b): continue
            w = d + l * S * (1 if lc(x + a * S, z + b * S) in (3, 5, 7) else 3)
            if w < dist.get((a, b), 1e9): dist[a, b] = w; prev[a, b] = (i, j); heapq.heappush(q, (w, a, b))
    return None
SHUTAT = lambda i, t: any(abs(v - EL[int(i)].project(t)) < 1 for v in SHUT.get(int(i), ()))
dests = []
def landing(i, pt):   # steps whose end by the wall is also reached by a way without steps
    e = edges[i]
    if e['kind'] != 'steps': return False
    w = min((Polygon(b['o']).buffer(0) for b in C['buildings']), key=lambda g: g.distance(pt)); n = min((e['a'], e['b']), key=lambda k: w.distance(Point(nodes[k])))
    o = e['a'] if n == e['b'] else e['b']; return any(q['kind'] != 'steps' and o not in (q['a'], q['b']) and EL[k].distance(Point(nodes[n])) < .5 for k, q in enumerate(edges))
def attach(name, x, z, kind, reach=30, need=.0):   # join a destination to the nearest point of the network that can be walked to in a straight line
    pt = Point(x, z); best = None
    for i in et.query(pt.buffer(reach)):
        t = EL[int(i)].interpolate(EL[int(i)].project(pt)); d = t.distance(pt); score = d * (1 if paved((x, z), (t.x, t.y)) > .7 else 1.8) + (1.2 if landing(int(i), pt) else 0)   # not half way up a flight of steps whose landing at the door has a ramp too
        if (best is None or score < best[0]) and not SHUTAT(i, t) and not [c for c in crossing(LineString([pt, t])) if d > .5 and not (c[0] == 'building B25' and 'gate' in name) and not (kind == 'place' and c[0].startswith('building'))]: best = (score, d, 'p', int(i), (t.x, t.y))
    for i in rt.query(pt.buffer(reach)):
        t = RL[int(i)].interpolate(RL[int(i)].project(pt)); d = t.distance(pt); score = d * (1.1 if paved((x, z), (t.x, t.y)) > .7 else 2)
        if (best is None or score < best[0]) and not [c for c in crossing(LineString([pt, t])) if d > .5 and not (c[0] == 'building B25' and 'gate' in name) and not (kind == 'place' and c[0].startswith('building'))]: best = (score, d, 'r', int(i), (t.x, t.y))
    k = ('d', len(dests)); pos[k] = (x, z); r = dict(name=name, kind=kind, at=[round(x, 1), round(z, 1)], k=k)
    if kind in ('door', 'car park', 'place', 'bus stop') and (not best or best[1] > 8):
        w = wander(x, z)
        if w: best = (0, w[4], w[0], w[1], w[2]); r['line'] = w[3]; n_ = [p for a, b in zip(w[3], w[3][1:]) for p in [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, math.dist(a, b))]]; r['paved_line'] = round(sum(l * paved(a, b) for (a, b), l in zip(zip(w[3], w[3][1:]), [q[2] for q in n_])) / max(.1, sum(q[2] for q in n_)), 2)
    if best: r['joins'] = split(best[3], best[4]) if best[2] == 'p' else rsplit(best[3], best[4]); r['by'] = 'path' if best[2] == 'p' else 'road'; r['m'] = round(best[1], 1); r['paved'] = r.pop('paved_line', None) or round(paved((x, z), best[4]), 2); r['to'] = [round(v, 1) for v in best[4]]
    dests.append(r); return r
seen = set()
for d, q in zip(doors, DP): attach(NAME[d['building']] + ', ' + d['role'], *q, 'door', 40)['building'] = d['building']; seen.add(d['building'])
F = C['founders']; ax, az = F['axis']; cx, cz = F['centre']; toS = lambda lx, lz: (cx + lx * az + lz * ax, cz - lx * ax + lz * az); zs = -F['quad_spacing'] / 2 - F['dims'].get('Q', 0) / 2 - 15
for nm, s in (("Founder's Building, north gate", 1), ("Founder's Building, south gate", -1)): attach(nm, *toS(0, zs * s), 'door', 60)['building'] = 'B25'
seen.add('B25')
for b in C['buildings']:
    if b['id'] in seen or b['id'] in ('B26', 'B27'): continue
    g = Polygon(b['o']).buffer(0); best = None   # no known door: the point of its wall nearest to a path or road
    for i in list(et.query(g.buffer(45))) + [-1 - int(k) for k in rt.query(g.buffer(45))]:
        h = EL[int(i)] if i >= 0 else RL[-1 - int(i)]; d = h.distance(g); d = d if i >= 0 else d * 1.4
        if best is None or d < best[0]: from shapely.ops import nearest_points; best = (d, nearest_points(g, h)[0])
    if best: c = g.centroid; w = best[1]; n = math.hypot(w.x - c.x, w.y - c.y) or 1; attach(NAME[b['id']] + ' (no door known)', w.x + (w.x - c.x) / n * .8, w.y + (w.y - c.y) / n * .8, 'building', 45)['building'] = b['id']
for x, z, _, n in E['parking_signs']: attach('Car park ' + n, x, z, 'car park', 30)
for nm, x, z in (('Main entrance, vehicles', -251, -108), ('Exit to Bakeham Lane', -371, 82), ('Piggery Gate', 200, -424), ('Spring Rise Gate', 398, -7), ("Principal's Gate", -331, 159), ('Colossus, the bear', -2.8, -1.2), ("Founder's Building, door to the square", -110.0, -44.8), ("Founder's Square", -104.0, -60.0), ('Tennis courts', *C['extras']['tennis'][:2]), ('Eastfield, American football', 73, 135), ('Nobles Field', 404, 108), ('Community Garden', 127.5, -408), ("Founder's Pond, path", -92.0, 97.0), ('Union Plaza', 80, -285)): attach(nm, x, z, 'place', 60)
for x, z, _, n, *_r in E['furniture']['bus']: attach('Bus stop, ' + n + ' at (%d, %d)' % (x, z), x, z, 'bus stop', 25)
for i, e in enumerate(edges):
    g = EL[i]; pts = [(0, ('n', e['a']))] + sorted(cuts.get(i, {}).items()) + [(g.length, ('n', e['b']))]
    for (t0, a), (t1, b) in zip(pts, pts[1:]):
        if any(t0 - .3 <= t <= t1 + .3 for t in SHUT.get(i, ())): continue
        if e['way'] in (454, 524, 135) and seated(__import__('shapely.ops', fromlist=['substring']).substring(g, t0, t1)): continue
        join(a, b, t1 - t0, e['kind'], e['way'], e.get('grade', 0))
for i, e in enumerate(R['edges']):
    g = RL[i]; pts = [(0, ('r', e[0]))] + sorted(rcuts.get(i, {}).items()) + [(g.length, ('r', e[1]))]
    for (t0, a), (t1, b) in zip(pts, pts[1:]): join(a, b, t1 - t0, 'road')
for a, b, d in pend: join(a, b, d, 'road')
for l in links: join(('n', l['n']), l['node'], l['m'], 'link')
for d in dests:
    if 'joins' in d: join(d['k'], d['joins'], d['m'], 'approach', None, 0)
# open squares are mapped as outlines: people cross them. The corners, the paths that meet the edge and the doors on it are joined where the straight line is clear
# places in the squares where the scene has something solid that no map names (planters, seats): found by tests/walkways.js
KNOWN = [(211.2, -28.3), (-80.5, -100.6)]
AREAS = {}
for i, e in enumerate(edges): AREAS.setdefault(e['way'], []).append(i)
for w, ii in AREAS.items():
    cnt = collections.Counter(n for i in ii for n in (edges[i]['a'], edges[i]['b']))
    if edges[ii[0]]['kind'] != 'pedestrian' or not all(v % 2 == 0 for v in cnt.values()) or not RN.WAYS[w]['p'][0] == RN.WAYS[w]['p'][-1]: continue
    pg = Polygon(RN.WAYS[w]['p']).buffer(.8); keys = {('n', n) for n in cnt} | {k for i in ii for k in cuts.get(i, {}).values()} | {d['k'] for d in dests if d['kind'] == 'door' and pg.contains(Point(d['at']))} | {('n', n) for n in deg if pg.contains(Point(nodes[n]))}
    P_ = {k: pos[k] if k in pos else tuple(next(d['at'] for d in dests if d['k'] == k)) for k in keys}; keys = [k for k in sorted(keys, key=str) if not any(g.contains(Point(P_[k])) for _, g in [BL[int(m)] for m in bt.query(Point(P_[k]))])]
    for x_, a in enumerate(keys):
        for b in keys[x_ + 1:]:
            g = LineString([P_[a], P_[b]])
            if .3 < g.length < 90 and pg.contains(g) and not any(g.distance(Point(q)) < 1.3 for q in KNOWN) and not seated(g) and not any(BL[int(m)][1].distance(g) < .4 for m in bt.query(g.buffer(.4))) and not any(BAR[int(m)][1].distance(g) < .4 for m in bar.query(g.buffer(.4))): join(a, b, g.length, 'square', w)
def routes(s, steps=True, road=1.35, flat=None):
    dist, prev, q = {s: 0}, {}, [(0, 0, s)]; n = 0
    while q:
        d, _, a = heapq.heappop(q)
        if d > dist[a]: continue
        for b, L, k, w, gr in adj.get(a, []):
            if k == 'steps' and not steps or flat and gr > flat: continue
            v = d + L * (road if k == 'road' else 1.0)
            if v < dist.get(b, 1e9): dist[b] = v; prev[b] = (a, L, k, w); n += 1; heapq.heappush(q, (v, n, b))
    return dist, prev
def trace(prev, s, t):
    r = []
    while t != s: a, L, k, w = prev[t]; r.append((a, t, L, k, w)); t = a
    return r[::-1]
if __name__ == '__main__':
    # ---- the links and approaches become part of the model: path edges, and paved ground
    made = [dict(p=[list(q) for q in l['p']], m=l['m'], why=l.get('why') or 'gap between two mapped paths', edge=l['edge'], n=l['n'], ways=[l['frm'], l['to']]) for l in links]
    for d in dests:
        i = next((k for k, x in enumerate(doors) if d['kind'] == 'door' and NAME[x['building']] + ', ' + x['role'] == d['name'] and math.dist(DP[k], d['at']) < .3), None)
        if i is None or doors[i]['confidence'] != 'high' or d.get('by') != 'path' or d['m'] < 4 or d['paved'] > .6 or d['m'] > 32: continue
        made.append(dict(p=[list(q) for q in (d.get('line') or [d['at'], d['to']])], m=d['m'], why='from the entrance to the nearest path', edge=d['joins'][1] if d['joins'][0] == 's' else None, n=None, ways=[None, edges[d['joins'][1]]['way']] if d['joins'][0] == 's' else [], door=d['name']))
    to = lambda x, z: ((G['e'] * (x - G['c']) - G['b'] * (z - G['f'])) / DET, (-G['d'] * (x - G['c']) + G['a'] * (z - G['f'])) / DET)
    for k, l in enumerate(made):
        ring = LineString(l['p']).buffer(.95, cap_style=1).exterior.coords; m = np.zeros(LC.shape, np.uint8); cv2.fillPoly(m, [np.round(np.array([to(*q) for q in ring]) * 16).astype(np.int32)], 1, cv2.LINE_8, 4); LC[(m > 0) & ((LC == 1) | (LC == 2))] = 7
        if l['edge'] is None: continue
        P['nodes'].append(l['p'][-1]); j = len(P['nodes']) - 1; q = l['p'][-1]
        if l['n'] is None: P['nodes'].append(l['p'][0]); i = len(P['nodes']) - 1
        else: i = l['n']
        # cut the path it meets (which may already have been cut) at the nearest place
        c = [e for e in P['edges'] if e[6] == edges[l['edge']]['way']]; e = min(c, key=lambda e: LineString(e[4]).distance(Point(q))); g = LineString(e[4]); t = g.project(Point(q))
        if .4 < t < g.length - .4:
            v = [0]; [v.append(v[-1] + math.dist(a, b)) for a, b in zip(e[4], e[4][1:])]; pre = [p for p, s_ in zip(e[4], v) if s_ < t - .05] + [q]; post = [q] + [p for p, s_ in zip(e[4], v) if s_ > t + .05]; b_ = e[1]
            e[1] = j; e[4] = pre; e[2] = round(seglen(pre), 1); P['edges'].append([j, b_, round(seglen(post), 1), e[3], post, e[5], e[6]])
        else: j = e[0] if t <= .4 else e[1]
        P['edges'].append([i, j, l['m'], 1.9, l['p'], 'footway', 9000 + k])
    m = np.zeros(LC.shape, np.uint8); cv2.fillPoly(m, [np.round(np.array([to(*q) for q in U['cut']]) * 16).astype(np.int32)], 1, cv2.LINE_8, 4); LC[(m > 0) & (LC != 3)] = 7   # the floor of the underpass
    # ---- lamps, bins, benches and boards that stand in the middle of a path go to its edge
    moved = []
    for k, L_ in [('lamps', C['furniture']['lamps'])] + [(k, E['furniture'][k]) for k in ('bins', 'gritbins', 'benches', 'maps', 'postboxes')]:
        need = {'lamps': .3, 'bins': .45, 'gritbins': .8, 'benches': .9, 'maps': .9, 'postboxes': .45}[k]
        for l in L_:
            p = Point(l[0], l[1]); c = [(EL[int(i)].distance(p), int(i)) for i in et.query(p.buffer(2.2))]
            if not c or min(c)[0] > .8: continue
            d, i = min(c); g = EL[i]; t = g.project(p); a, b = g.interpolate(max(0, t - .5)), g.interpolate(min(g.length, t + .5)); h = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, nz = -(b.y - a.y) / h, (b.x - a.x) / h; o = g.interpolate(t); off = min(edges[i]['w'], 3.2) / 2 + need
            for s_ in sorted((1, -1), key=lambda s_: math.dist((o.x + nx * off * s_, o.y + nz * off * s_), (l[0], l[1]))):
                q = (round(o.x + nx * off * s_, 1), round(o.y + nz * off * s_, 1))
                if lc(*q) != 3 and not any(BL[int(m_)][1].distance(Point(q)) < .4 for m_ in bt.query(Point(q).buffer(.4))) and all(EL[int(m_)].distance(Point(q)) > .7 for m_ in et.query(Point(q).buffer(.7))): moved.append(dict(what=k, frm=[l[0], l[1]], to=list(q), way=edges[i]['way'])); l[0], l[1] = q; break
    cv2.imwrite(D + '/landcover.png', LC); json.dump(C, open(D + '/campus.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    import pondside as PS; E['pondside'] = PS.build(C, E, RN)   # Phase 5C
    E['walk_links'] = [dict(p=l['p'], m=l['m'], why=l['why'], ways=l['ways'], door=l.get('door')) for l in made]; json.dump(E, open(D + '/environment.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    gate = next(d for d in dests if d['name'].startswith('Main entrance, v')); A, pa = routes(gate['k']); B, pb = routes(gate['k'], steps=False)
    for d in dests:
        t = trace(pa, gate['k'], d['k']) if d['k'] in pa or d is gate else None; d['m_gate'] = None if t is None else round(sum(q[2] for q in t)); d['road_m'] = None if t is None else round(sum(q[2] for q in t if q[3] == 'road')); d['steps'] = None if t is None else any(q[3] == 'steps' for q in t)
        t = trace(pb, gate['k'], d['k']) if d['k'] in pb or d is gate else None; d['m_no_steps'] = None if t is None else round(sum(q[2] for q in t))
    res = dict(paths=len(edges), nodes=len(nodes), metres=round(sum(e['L'] for e in edges)), ends=ends, links=[{k: v for k, v in l.items() if k not in ('edge', 'n')} for l in made], moved=moved, through=through, steep=steep, narrow=narrow, dests=[{k: v for k, v in d.items() if k not in ('k', 'joins')} for d in dests])
    # ---- the routes themselves, for the walk in the scene (tools/tests/walkways.js): from the main gate to every destination, as lines on the ground
    from shapely.ops import substring
    bykey = {d['k']: d for d in dests}
    def geo(a, b, L, k):
        A, B_ = Point(pos.get(a, (0, 0))), Point(pos.get(b, (0, 0)))
        if a in pos and b in pos:
            T_, S_ = (rt, RL) if k == 'road' else (et, EL)
            for i in T_.query(A.buffer(.4)):
                g = S_[int(i)]
                if g.distance(A) > .3 or g.distance(B_) > .3: continue
                u, v = g.project(A), g.project(B_)
                if abs(abs(u - v) - L) < .6: c = [tuple(q) for q in substring(g, min(u, v), max(u, v)).coords]; return c if u <= v else c[::-1]
        d = bykey.get(b) or bykey.get(a); P0, P1 = pos.get(a) or tuple(bykey[a]['at']), pos.get(b) or tuple(bykey[b]['at'])
        if d and d.get('line'): c = [tuple(q) for q in d['line']]; c = c if math.dist(c[0], P0) < math.dist(c[-1], P0) else c[::-1]; return [P0] + c[1:-1] + [P1]
        return [P0, P1]
    out = []
    for d in dests:
        if d['m_gate'] is None: continue
        pts, at_ = [], []
        for a, b, L, k, w in trace(pa, gate['k'], d['k']):
            c = geo(a, b, L, k)
            for q in c if not pts else c[1:]: pts.append([round(q[0], 1), round(q[1], 1)]); at_.append('f' if w in (30, 32) else 's' if k == 'steps' else 'r' if k == 'road' else 'u' if w == U['way'] else 'g' if w == 781 else 'j' if w is None else 'p')
        out.append(dict(n=d['name'], p=pts, k=''.join(at_)))
    # Phase 5C: Founder's Building, the square and the library, by steps and without them. tests/library.js walks each of these both ways
    ext = []
    for na, nb in (("Founder's Building, door to the square", 'main'), ("Founder's Square", 'main'), ("Founder's Square", 'rear'), ('main', 'rear'), ("Founder's Building, north gate", 'main'), ("Founder's Building, south gate", 'main'), ('Arts Building', 'rear'), ('Arts Building', 'main'), ("Founder's Pond", "Founder's Square")):
        f = lambda n: next((d for d in dests if (d['name'].startswith(NAME['davison'] + (', Main' if n == 'main' else ', Rear')) if n in ('main', 'rear') else d['name'].startswith(n))), None) or print('no destination', n, [d['name'] for d in dests if 'Arts' in d['name'] or 'avison' in d['name'] or "Founder's" in d['name']])
        a_, b_ = f(na), f(nb)
        for free in (False, True):
            D_, pv = routes(a_['k'], steps=not free); r_ = dict(a=a_['name'], b=b_['name'], step_free=free)
            if b_['k'] not in pv: ext.append(dict(r_, p=None)); continue
            pts, at_ = [], []
            for a, b, L, k, w in trace(pv, a_['k'], b_['k']):
                c = geo(a, b, L, k)
                for q in c if not pts else c[1:]: pts.append([round(q[0], 2), round(q[1], 2)]); at_.append('s' if k == 'steps' else 'r' if k == 'road' else 'p')
            ext.append(dict(r_, p=pts, k=''.join(at_), m=round(D_[b_['k']])))
    json.dump(ext, open(os.path.join(H, 'library_routes.json'), 'w'), separators=(',', ':'), ensure_ascii=False); print('library routes', [(e['a'], e['b'], e['step_free'], e.get('m')) for e in ext])
    json.dump(out, open(os.path.join(H, 'walkway_routes.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(res, open(os.path.join(H, 'walkway_audit.json'), 'w'), indent=0, ensure_ascii=False)
    import collections
    print('paths', len(edges), 'm', res['metres'], 'ends', collections.Counter(e['what'].split(' of ')[0] for e in ends)); print('links', [(l['p'][0], l['p'][-1], l['m'], l.get('door')) for l in made]); print('moved', len(moved)); print('through', len(through), through[:14]); print('steep', len(steep), sorted(s['grade'] for s in steep)[-12:]); print('unreached', [d['name'] for d in dests if d['m_gate'] is None]); print('only with steps', [d['name'] for d in dests if d['m_no_steps'] is None and d['m_gate'] is not None]); print('open ends', [(e['at'], e['way'], e['gap']) for e in ends if e['what'] in ('ends in the open',) and not e['link']])

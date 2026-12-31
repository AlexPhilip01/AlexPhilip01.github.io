#!/usr/bin/env python3
"""Phase 4 surroundings, planting and street furniture: tools/source/osm2026.json (OpenStreetMap) checked against the laser survey
and the campus land cover. Run after build_data.py and build_terrain.py; writes data/environment.json. Deterministic.

Each group says what it rests on (see `basis` in the output and PHASE4_REPORT.md):
  neighbours   position and plan from OpenStreetMap, heights read from the 2023 surface model; colours illustrative
  outer trees  read from the surface model (position and height); species illustrative
  furniture    positions from OpenStreetMap; designs from photographs where seen, otherwise plain
  bays         car-park outlines from OpenStreetMap, bay layout illustrative
"""
import json, math, os, sys
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import build_terrain as B
O = json.load(open(os.path.join(HERE, 'source/osm2026.json'))); C = json.load(open(os.path.join(HERE, '../data/campus.json')))
Q = json.load(open(os.path.join(HERE, 'source/osm2026b.json')))   # Phase 4B: walls, paths, access tags, crossings
Q3 = json.load(open(os.path.join(HERE, 'source/osm2026c.json')))  # Phase 4C: one-way system, gates, signs, signals
import road_network as RN   # Phase 4D: every mapped road, footpath and barrier
RN.widths_used.update({r['way']: (r['width'], r['basis']) for r in C['road_register']}); way = lambda i: [list(q) for q in RN.WAYS[i]['p']]
DTM, DSM = B.load('dtm_1m.png'), B.load('dsm_1m.png'); X0 = B.CROP['e0'] - B.E_ORG; Z0 = B.N_ORG - B.CROP['n1']; ND = np.nan_to_num(DSM - DTM); HH, WW = ND.shape
G = C['grid']; LC = cv2.imread(os.path.join(HERE, '../data/landcover.png'), 0); DET = G['a'] * G['e'] - G['b'] * G['d']


def lc(x, z):
    X, Z = x - G['c'], z - G['f']; i, j = round((G['e'] * X - G['b'] * Z) / DET), round((-G['d'] * X + G['a'] * Z) / DET)
    return int(LC[j, i]) if 0 <= j < LC.shape[0] and 0 <= i < LC.shape[1] else 0


def poly(rings, shape=(HH, WW)):
    m = np.zeros(shape, np.uint8)
    for r in rings: cv2.fillPoly(m, [np.round((np.array(r, float) - [X0, Z0]) * 16).astype(np.int32)], 1, shift=4)
    return m


def val(m, x, z): i, j = int(x - X0), int(z - Z0); return m[j, i] if 0 <= j < m.shape[0] and 0 <= i < m.shape[1] else 0
def rect(x, z, L, W, a, k=1.0):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); return [[x + c * u * L / 2 * k - s * v * W / 2 * k, z + s * u * L / 2 * k + c * v * W / 2 * k] for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


BLD = poly([b['o'] for b in C['buildings']]); BLD |= poly([[[C['founders']['centre'][0] + a * F[1] + b * F[0], C['founders']['centre'][1] - a * F[0] + b * F[1]] for a, b in ((-55, -78), (55, -78), (55, 78), (-55, 78))] for F in [C['founders']['axis']]])
CAMPUS = poly([C['outline']]); ROAD = np.zeros((HH, WW), np.uint8)
for j in range(HH):
    for i in range(WW):
        if lc(X0 + i + .5, Z0 + j + .5) == 3: ROAD[j, i] = 1
EDGE = np.zeros((HH, WW), np.uint8)                       # driven centre lines, widened: nothing may be put here
for e in C['roads']['edges']: cv2.polylines(EDGE, [np.round((np.array(e[4]) - [X0, Z0]) * 16).astype(np.int32)], False, 1, 5, shift=4)
PATH = np.array([[lc(X0 + i + .5, Z0 + j + .5) == 7 for i in range(WW)] for j in range(HH)], np.uint8)
free = lambda x, z: not val(ROAD, x, z) and not val(BLD, x, z) and not val(PATH, x, z)


def seat(x, z, reach=3.0):
    """nearest spot that is neither road nor building; None if the mapped point is well inside one"""
    if free(x, z): return [round(x, 1), round(z, 1)]
    best = None
    for r in np.arange(.5, reach + .1, .5):
        for k in range(16):
            q = (x + math.cos(k * math.pi / 8) * r, z + math.sin(k * math.pi / 8) * r)
            if free(*q): return [round(q[0], 1), round(q[1], 1)]
    return best


far = lambda p, L, d: all(math.hypot(p[0] - q[0], p[1] - q[1]) > d for q in L)
out = dict(note=O['note'], basis=dict(neighbours='OpenStreetMap plan, surveyed heights, illustrative colours', trees='2023 surface model; species illustrative', furniture='OpenStreetMap positions', bays='OpenStreetMap outlines, illustrative layout'))

# ---- neighbouring buildings
nb = []; NBM = np.zeros((HH, WW), np.uint8)
for x, z, L, W, a in O['neighbours']['list']:
    m = poly([rect(x, z, L, W, a, .8)]) > 0; v = ND[m]
    if v.size < 4 or np.median(v) < 1.8 or (m & (BLD > 0)).mean() * m.size > .15 * m.sum() or (m & (ROAD > 0)).sum() > .1 * m.sum(): continue
    p25, p50, p92 = np.percentile(v, [25, 50, 92]); base = float(np.nanmedian(DTM[m])); flat = p92 - p25 < 1.3
    ridge = min(p92, p50 + 3.5, 14); eave = ridge if flat else max(2.2, min(p25 - .4, ridge - .28 * W))
    nb.append([x, z, L, W, a, round(base, 1), round(float(eave), 1), round(float(ridge), 1)])
NBM = poly([rect(*n[:5]) for n in nb]); out['neighbours'] = nb

# ---- roads outside the campus map
out['roads'] = [dict(c=r['c'], w=r['w'], p=r['p']) for r in O['roads']]
RM = np.zeros((HH, WW), np.uint8)
for r in O['roads']: cv2.polylines(RM, [np.round((np.array(r['p']) - [X0, Z0]) * 16).astype(np.int32)], False, 1, int(r['w']) + 1, shift=4)

# ---- trees outside the campus outline, from the surface model: local tops of rough canopy, off roofs and roads
rough = cv2.blur(np.abs(ND - cv2.GaussianBlur(ND, (0, 0), 1.2)), (5, 5)); top = ND >= cv2.dilate(cv2.GaussianBlur(ND, (0, 0), 1.0), np.ones((5, 5))) - .6
mask = (ND > 4) & (ND < 32) & (rough > .55) & (CAMPUS == 0) & (cv2.dilate(BLD | NBM, np.ones((5, 5))) == 0) & (RM == 0) & (ROAD == 0)
pts = sorted(((float(ND[j, i]), i, j) for j, i in zip(*np.nonzero(mask))), reverse=True); taken = {}
near_ = lambda x, z, d, T: any(math.hypot(x - q[0], z - q[1]) < d for a in range(-1, 2) for b in range(-1, 2) for q in T.get((int(x // 9) + a, int(z // 9) + b), []))
def put(x, z, T): T.setdefault((int(x // 9), int(z // 9)), []).append((x, z))
for t in C['trees']: put(t[0], t[1], taken)
outer = []
for h, i, j in pts:
    x, z = X0 + i + .5, Z0 + j + .5
    if near_(x, z, 4.2 + h * .19, taken): continue
    put(x, z, taken); outer.append([round(x, 1), round(z, 1), round(h, 1)])
out['trees'] = outer
# ---- mapped trees on campus that the model did not have
extra = []
for sp, L in (('cedar', O['cedars']), ('broad', O['trees'])):
    for x, z in L:
        if near_(x, z, 3.5, taken) and sp != 'cedar': continue
        if val(ROAD, x, z) or val(BLD, x, z): continue
        i, j = int(x - X0), int(z - Z0); h = float(ND[max(0, j - 2):j + 3, max(0, i - 2):i + 3].max()); put(x, z, taken); extra.append([x, z, round(min(max(h, 3.5), 26), 1), sp])
out['campus_trees'] = extra

# ---- street furniture
F = {}; paved = lambda x, z: lc(x, z) in (5, 7)
def facing(x, z):
    """benches look towards open paving or path; otherwise away from the nearest building"""
    best, ba = -1, 0
    for k in range(16):
        a = k * math.pi / 8; s = sum(1 for d in (1.5, 2.5, 4, 6, 8) if paved(x + math.sin(a) * d, z + math.cos(a) * d)) - 3 * sum(1 for d in (1, 2, 3, 5) if val(BLD, x + math.sin(a) * d, z + math.cos(a) * d))
        if s > best: best, ba = s, a
    return round(ba, 2)
bl = {tuple(p) for p in O['backless']}
F['benches'] = [[*q, facing(*q), 0 if tuple(p) in bl else 1] for p in O['benches'] for q in [seat(*p)] if q]
for k in ('bins', 'postboxes', 'gritbins', 'picnic', 'guideposts', 'maps'): F[k] = [q for p in O[k] for q in [seat(*p)] if q]
F['bollards'] = [q for p in O['bollards_black'] if far(p, C['furniture']['bollards'], 1.5) for q in [seat(*p, 1.0)] if q]
F['lamps'] = [q for p in O['lamps_led'] if far(p, C['furniture']['lamps'], 7) for q in [seat(*p)] if q]
F['cycle'] = [[*q, facing(*q), n] for x, z, n in O['cycle'] for q in [seat(x, z, 4)] if q]
F['steles'] = [[*q, facing(*q), t.split(' / ')[0]] for x, z, t in O['steles'] for q in [seat(x, z)] if q]
def toward_road(x, z):
    best = (99, 0.0)
    for k in range(32):
        a = k * math.pi / 16
        for d in np.arange(1, 12, .5):
            if val(ROAD, x + math.sin(a) * d, z + math.cos(a) * d): best = min(best, (d, a)); break
    return best
F['bus'] = []
for x, z, n, s in O['bus']:
    q = seat(x, z, 5)
    if q: F['bus'].append([*q, round(toward_road(*q)[1], 2), n, s])
F['liftgates'] = []   # Phase 4D: see lift_gates
out['furniture'] = F

# ---- walls, railings, hedges: cut where they would cross a road, a building or a driven line. Heights are read off the survey where it shows one.
def pieces(line, w=.6):
    runs, cur = [], []
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        n = max(1, int(math.hypot(bx - ax, bz - az) / 1.0))
        for k in range(n + 1):
            x, z = ax + (bx - ax) * k / n, az + (bz - az) * k / n
            ok = free(x, z) and not val(EDGE, x, z) and all(not val(ROAD, x + dx, z + dz) for dx, dz in ((w, 0), (-w, 0), (0, w), (0, -w)))
            if ok:
                if not cur or math.hypot(cur[-1][0] - x, cur[-1][1] - z) > .05: cur.append([x, z])
            elif cur: runs.append(cur); cur = []
    if cur: runs.append(cur)
    res = []
    for r in runs:
        if math.hypot(r[0][0] - r[-1][0], r[0][1] - r[-1][1]) < 1.2 and len(r) < 4: continue
        a = cv2.approxPolyDP(np.array(r, np.float32).reshape(-1, 1, 2), .25, False).reshape(-1, 2); res.append([[round(float(p[0]), 1), round(float(p[1]), 1)] for p in a])
    return res
def height(line, lo, hi, d):
    v = []
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        n = max(1, int(math.hypot(bx - ax, bz - az)))
        for k in range(n): i, j = int(ax + (bx - ax) * k / n - X0), int(az + (bz - az) * k / n - Z0); h = ND[max(0, j - 1):j + 2, max(0, i - 1):i + 2].max(initial=0); (lo <= h <= hi) and v.append(float(h))
    return round(float(np.median(v)), 1) if len(v) > 5 else d
def road_dir(x, z):
    best = (1e9, 0, 0)
    for e in C['roads']['edges']:
        for (ax, az), (bx, bz) in zip(e[4], e[4][1:]):
            vx, vz = bx - ax, bz - az; L2 = vx * vx + vz * vz
            if not L2: continue
            t = max(0, min(1, ((x - ax) * vx + (z - az) * vz) / L2)); d = math.hypot(x - ax - vx * t, z - az - vz * t)
            if d < best[0]: best = (d, vx / math.sqrt(L2), vz / math.sqrt(L2), ax + vx * t, az + vz * t)
    return best
BAR = RN.barriers(); near_c = lambda b: any(val(CAMPUS, x, z) or cv2.pointPolygonTest(np.array(C['outline'], np.float32).reshape(-1, 1, 2), (float(x), float(z)), True) > -25 for x, z in b['p'])
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
_solid = unary_union([Polygon(b['o']).buffer(-.2) for b in C['buildings'] if len(b['o']) > 3 and b['id'] != 'B25'] )
def built(b):
    """the parts of a mapped barrier, less what lies inside a building"""
    res = []
    for q in b['parts']:
        g = LineString(q).difference(_solid)
        res += [[[round(x, 1), round(z, 1)] for x, z in h.coords] for h in getattr(g, 'geoms', [g]) if h.length > .8]
    return res
WALL_ID = {29: 'egham-hill-west', 495: 'egham-hill-centre', 133: 'egham-hill-east', 171: 'bakeham-prune-hill', 408: 'north-side-south', 409: 'north-side-west', 410: 'harvest-road', 432: 'packhorse', 860: 'piggery-west', 861: 'piggery-north', 905: 'estates', 766: 'hub-a', 767: 'hub-b'}
out['walls'], out['fences'], out['fence_kind'], out['hedges'], out['retaining'], out['openings'], WALLS = [], [], [], [], [], [], []
for b in BAR:
    if not near_c(b): continue
    ps = built(b); L = RN.seglen(b['p']); m = b['t'].get('material') or ('brick' if b['t'].get('wall') == 'brick' else ''); k = b['k']
    for o in b['open']: out['openings'].append([*o, k, b['i']])
    if k == 'wall':
        h = height(b['p'], .7, 1.9, 1.5 if L > 12 else .9); out['walls'] += [dict(p=q, h=h, m=m, id=WALL_ID.get(b['i'], 'wall-%d' % b['i'])) for q in ps]
    elif k in ('fence', 'guard_rail'):
        kind = 'sports-east' if b['i'] == 650 else {'knee_rail': 'knee', 'paling': 'knee', 'slatted': 'knee'}.get(b['t'].get('fence_type'), 'rail'); h = 0; out['fences'] += ps; out['fence_kind'] += [kind] * len(ps)
    elif k == 'hedge': h = height(b['p'], .8, 3, 1.4); out['hedges'] += [dict(p=q, h=h) for q in ps]
    else: h = 0; out['retaining'] += ps
    WALLS.append((b['i'], k, WALL_ID.get(b['i'], ''), round(L, 1), round(sum(RN.seglen(q) for q in ps), 1), len(ps), h, m, b['d'], len(b['open'])))
gate_ = RN.WAYS[901]['p']; out['fences'].append([list(q) for q in gate_]); out['fence_kind'].append('gate')          # the locked Estates gate, across its road
for w in (763, 781):   # the locked gates on the drive to the pitches and beside the Sports Centre cabins, closed
    o = next(q for q in out['openings'] if q[5] == w); _b = LineString(RN.WAYS[o[7]]['p']); _s = _b.project(__import__('shapely.geometry', fromlist=['Point']).Point(o[0], o[1])); _p, _q = _b.interpolate(max(0, _s - 1)), _b.interpolate(_s + 1); d = math.atan2(_q.y - _p.y, _q.x - _p.x); out['fences'].append([[round(o[0] - math.cos(d) * o[2] / 2, 1), round(o[1] - math.sin(d) * o[2] / 2, 1)], [round(o[0] + math.cos(d) * o[2] / 2, 1), round(o[1] + math.sin(d) * o[2] / 2, 1)]]); out['fence_kind'].append('gate')
out['steps'] = [s for s in O['steps'] if not any(val(EDGE, *p) for p in s['p']) and math.dist(s['p'][0], (335, 170)) > 3]   # way 564, the stepped path to Gowar, is drawn with its own timber risers
_have = [q for s in O['steps'] for q in s['p']]
for w in RN.WAYS:   # mapped outdoor steps the earlier extract did not have
    if w['k'] == 'steps' and w['i'] != 564 and RN.outdoors(w) and 'layer' not in w['t'] and any(val(CAMPUS, *q) for q in w['p']) and not val(BLD, *w['p'][len(w['p']) // 2]) and all(min(math.dist(q, h) for h in _have) > 1.5 for q in (w['p'][0], w['p'][-1])): out['steps'].append(dict(p=way(w['i']), h=1 if w['t'].get('handrail') == 'yes' else 0))
# Phase 5B: the path below the campus road south of the Medicine building. Floor: ground survey (it has the ground below the deck). Deck: surface survey and mapped railings.
out['underpass'] = dict(way=713, cut=[[139, 77.9], [139, 81.3], [156.6, 81.3], [158.3, 77.2], [157.8, 74.2], [155.6, 74.2], [154.5, 76.4], [153.3, 77.9]], ends=[[[139, 77.9], [139, 81.3]], [[156.6, 81.3], [158.3, 77.2]], [[158.3, 77.2], [157.8, 74.2]], [[157.8, 74.2], [155.6, 74.2]]],
    deck=[146.0, 152.3], floor=[[139, 28.25], [142, 28.0], [146, 27.6], [150, 27.35], [154, 27.0], [158, 26.95]], slab=0.45, basis='OpenStreetMap: road and footway (ways 615, 614) are bridges and the footpath (way 713) passes below them; floor and deck heights from the 2022 and 2023 Environment Agency surveys')
out['colossus'] = dict(x=-8.3, z=-1.1, ry=1.62, basis='Position: OpenStreetMap artwork node 6785718775 "Colossus" (read 30 December 2026). Facing the path to the east: read off two photographs that show its front with Founder\'s Building behind')
import stairs as _stairs; out['steps'] = _stairs.enrich(out['steps'], RN, json.load(open(os.path.join(HERE, '..', 'data', 'campus.json')))['buildings'])
print('bins moved clear of steps:', _stairs.clear_foot(F, out['steps']))
# posts where a gate is mapped in a wall or fence (their design is not known), and lift gates across their roads
out['gate_posts'], out['lift_gates'] = [], []
for x, z, w_, what, gate, i, kind, bi in out['openings']:
    if not gate: continue
    b = RN.WAYS[bi]['p']; g = LineString(b); from_ = g.project(__import__('shapely.geometry', fromlist=['Point']).Point(x, z)); p0, p1 = g.interpolate(max(0, from_ - 1)), g.interpolate(min(g.length, from_ + 1)); d = math.atan2(p1.y - p0.y, p1.x - p0.x)
    out['gate_posts'] += [[round(x + math.cos(d) * s * (w_ / 2 + .05), 1), round(z + math.sin(d) * s * (w_ / 2 + .05), 1), 1 if what == 'road' else 0] for s in (-1, 1)]
for n in RN.POINTS:
    if n['k'] != 'lift_gate' or n['x'] > 700: continue
    i, (ax, az), (bx, bz) = min(((i, p, q) for i in RN.widths_used for p, q in zip(RN.WAYS[i]['p'], RN.WAYS[i]['p'][1:])), key=lambda s: LineString(s[1:]).distance(__import__('shapely.geometry', fromlist=['Point']).Point(n['x'], n['z'])))
    out['lift_gates'].append([n['x'], n['z'], round(math.atan2(bx - ax, bz - az), 3), RN.widths_used[i][0], 1 if n['t'].get('locked') == 'yes' else 0])
print('gate posts', len(out['gate_posts']), 'lift gates', out['lift_gates'])
# ---- Nobles Field: grass pitches traced from the lines still faintly visible on the aerial photograph (Bing Maps, summer, read 29 December 2026)
#      west: centre circle, both penalty arcs, one touchline and part of the other, both goal-area lines. east: centre circle, halfway line, one penalty arc; its width is not visible
from sports import COURTS, FIELD
out['tennis_courts'], out['american_football'] = COURTS, FIELD
out['football'] = [dict(id='nobles-west', c=[436.5, 108.2], u=[.326, -.945], L=101, W=67, match=1, basis='image-derived: centre +-2 m, length +-2 m, width +-1 m'),
                   dict(id='nobles-east', c=[543.6, 146.2], u=[.945, .326], L=101, W=67, match=0, basis='image-derived centre and direction; length from one penalty arc; width assumed equal to the west pitch')]
import car_park9 as CP9
_lay = CP9.layout(); _uc = [q for b in C['buildings'] if b['id'] == 'B64' for q in b['undercroft']]
from shapely.geometry import Point as _Pt, Polygon as _Pg
for p in _lay['piers']: q = min(_uc, key=lambda q: _Pg(q['o']).distance(_Pt(p[:2]))); p.append(round(q['soffit'] - val(DTM, p[0], p[1]) if _Pg(q['o']).contains(_Pt(p[:2])) else 2.8, 2)); p[3] = round(max(2.3, float(p[3])), 2)
out['car_park9'] = dict(_lay, strips=[q['o'] for b in C['buildings'] if b['id'] == 'B64' for q in b['undercroft']], open=[list(map(list, CP9.OPEN['68']))])
out['footbridge'], out['tennis'], out['pitches'] = O['footbridge'], O['tennis'], O['pitches']
out['plazas'] = O['plazas'] + [[[178.6, -236.5], [185.5, -242.5], [193, -243.5], [194, -224.5], [186, -231], [183.7, -233.6]], [[163.2, -243.4], [173.4, -234.2], [171.4, -232.0], [160.7, -241.7]]]   # Phase 5B: yard and forecourt of the service building, aerial photograph
# beds: mapped gardens, and five more placed from photographs (extent estimated)
PHOTO = [('mccrea', [[-33, -178.5], [-29.5, -171], [-27, -165], [-31.5, -164], [-37, -171], [-36.5, -177.5]]), ('computer centre', [[-63, -171.5], [-77, -159.2], [-75.8, -157.6], [-61.5, -170]]), ("queen's", [[201.2, -168], [198.4, -200], [196.6, -200], [199.4, -167.5]]), ('bedford', [[66.5, -156.8], [78, -156.8], [78, -160.5], [66.5, -160.5]])]
out['beds'] = [dict(p=b, src='map') for b in O['beds']] + [dict(p=b, src='photo', n=n) for n, b in PHOTO]
for l in O['bedlines']:
    for (ax, az), (bx, bz) in zip(l, l[1:]):
        L = math.hypot(bx - ax, bz - az); nx, nz = (bz - az) / L * .8, -(bx - ax) / L * .8; out['beds'].append(dict(p=[[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], src='map'))
out['specimens'] = dict(cypress=[[57.2, -157.4], [66, -157.2]], basis='photograph of the Bedford entrance; positions estimated')

# ---- Phase 4B: footpath links, access register, crossings, give-way lines, speed humps and gates
def prof(line):
    v = [(ax + (bx - ax) * k / 4, az + (bz - az) * k / 4) for (ax, az), (bx, bz) in zip(line, line[1:]) for k in range(4)] + [tuple(line[-1])]
    L = sum(math.dist(a, b) for a, b in zip(v, v[1:])); y = [float(DTM[int(z - Z0), int(x - X0)]) for x, z in v]; return round(L, 1), round(y[-1] - y[0], 1), y
ends = [tuple(q['p'][i]) for q in Q['paths'] for i in (0, -1)]; links = []
for w in Q['paths']:
    cut = [0] + [k for k in range(1, len(w['p']) - 1) if tuple(w['p'][k]) in ends] + [len(w['p']) - 1]
    for a, b in zip(cut, cut[1:]): links.append(dict(id=w['id'], k=w['k'], p=w['p'][a:b + 1]))
out['paths'] = links
for w in Q['paths']:
    if w['id'].startswith('sports-link'): print('link', w['id'], 'length, rise', prof(w['p'])[:2])
zone = lambda i: next(w['p'] for w in Q['paths'] if w['id'] == i)
SRC4B = 'OpenStreetMap (read 29 December 2026)'
out['service_roads'] = [dict(id='sports-d', w=6, p=way(621)[2:])]   # gravel
def inner(p, d=3.0):
    """a path less its last few metres, so that its walkers-only zone does not reach over the roads it joins"""
    from shapely.ops import substring
    g = LineString(p); return [[round(x, 1), round(z, 1)] for x, z in substring(g, d, g.length - d).coords]
out['access'] = [
    dict(id='north-of-hub', name='Service road north of The Hub', status='restricted', w=4, pts=way(557), basis=f"{SRC4B}: private service road behind a lift gate marked for university permit holders. Width estimated."),
    dict(id='p6a', name='Car park 6a road', status='open', w=0, pts=[], basis=f"{SRC4B}: permissive service road between The Hub and Tuke; AccessAble names it as the car park 6a access road. Width estimated."),
    dict(id='sports-overflow', name='Sports Centre overflow car park', status='open', w=0, pts=[], basis=f"{SRC4B}; Royal Holloway Sport: a further gravel car park at the far end of the centre, for about 40 cars. Outline estimated."),
    dict(id='sports', name='Main campus to the Sports Centre, by vehicle', status='open', w=0, pts=[], basis="By public road only: Egham Hill, Bakeham Lane and Prune Hill to car park 17, the route Royal Holloway Sport gives to drivers. A restricted Southern Link Road from the Runnymede car park was approved in December 2020, but neither OpenStreetMap nor the June 2026 campus map shows one, so none is modelled."),
    dict(id='sports-link', name='Runnymede 1 to the Sports Centre car park', status='pedestrian', w=2.6, pts=inner(zone('sports-link-step-free')), basis=f"{SRC4B}: tarmac footpath; AccessAble route guide: step free, about 90 m, steep, ending at a zebra crossing in the Sports Centre car park."),
    dict(id='gowar-steps', name='Gowar to the Sports Centre road, by steps', status='pedestrian', w=2.6, pts=inner(zone('sports-link-steps') + zone('sports-link-steps-end')[1:]), basis=f"{SRC4B}: compacted path with ten steps, permissive."),
    dict(id='gowar', name='Gowar and Wedderburn road', status='open', w=0, pts=[], basis=f"{SRC4B}: two-lane service road, permissive, from the Spine Road past the front of Gowar. The mapped gate beyond it is closed to motor vehicles."),
    dict(id='piggery', name='Piggery Gate', status='closed', w=6, pts=way(716), basis=f"{SRC4B}: rising bollards, named Piggery Gate, across the road (mapped August 2026). Royal Holloway's estate plan: closed to vehicles for over ten years; its travel plan counts vehicles entering only at the main gate and leaving only by Bakeham Lane (May 2024). Opened for a Spine Road closure in May 2025, so it can be opened when authorised. Pedestrians pass."),
    dict(id='main-gate', name='Main gate', status='oneway', w=0, pts=[], basis=f"{SRC4B}: one way in, with one-way signs mapped on both sides; the travel plan counted 2,155 vehicles entering here on a day in May 2024."),
    dict(id='bakeham-exit', name='Bakeham Lane exit', status='oneway', w=0, pts=[], basis=f"{SRC4B}: two lanes, one way out. June 2026 campus map: 'Exit only for vehicles'. Travel plan: 2,158 vehicles leaving here on a day in May 2024. 'No entry' signs on both sides in a 2009 photograph (Geograph 1362395)."),
    dict(id='lift-gate-davison', name='Lift gate by the Davison Building', status='permit', w=0, pts=[], basis=f"{SRC4B}: locked lift gate, motor vehicles by exceptional permit (October 2026). Not used as a through route; deliveries and permit holders may pass."),
    dict(id='george-eliot', name='George Eliot service road', status='restricted', w=4, pts=way(377) + way(278)[1:], basis=f"{SRC4B}: private, one way, paving stones, between two locked lift gates."),
    dict(id='george-eliot-loop', name='George Eliot service loop', status='restricted', w=4, pts=way(255)[::-1] + way(257)[1:], basis=f"{SRC4B}: joins the private service road only."),
    dict(id='pitches-drive', name='Drive from Prune Hill to the playing fields', status='restricted', w=5, pts=way(763) + way(328), basis=f"{SRC4B}: private driveway behind a locked gate in the Prune Hill wall. Width estimated."),
    dict(id='estates-yard', name='Estates yard', status='restricted', w=6, pts=way(904), basis=f"{SRC4B}: private, behind a locked gate."),
    dict(id='runnymede', name='Runnymede roads and the road north of The Hub', status='open', w=0, pts=[], basis=f"{SRC4B}: private, that is for residents, permit holders and deliveries; a mapped lift gate stands on the northern one. Left open in the model so that the halls can be reached; the permit rule is noted, not enforced.")]
def on_road(x, z, reach):
    d, rx, rz, cx, cz = road_dir(x, z)
    if d > reach: return None
    w = [0, 0]
    for i, sg in enumerate((1, -1)):
        while w[i] < 9 and val(ROAD, cx - rz * sg * (w[i] + .25), cz + rx * sg * (w[i] + .25)): w[i] += .25
    if sum(w) < 2.5: return None
    m = (w[0] - w[1]) / 2; return [round(cx - rz * m, 1), round(cz + rx * m, 1), round(math.atan2(rx, rz), 2), round(min(sum(w), 14), 1)]
out['crossings'], miss = [], []
for c in Q['crossings']:
    q = on_road(c['x'], c['z'], 9)
    if q and all(math.dist(q[:2], o[:2]) > 5 for o in out['crossings']): out['crossings'].append([*q, c['c'], 1 if c['s'] == 'table' else 0, 1 if any(math.dist((c['x'], c['z']), t) < 1 for t in Q3['tactile']) else 0])
    else: miss.append((c['x'], c['z'], c['c']))
# two crossings corrected from the aerial photograph (Bing Maps, read 29 December 2026) and the May 2022 ground photograph
for c in out['crossings']:
    if math.dist(c[:2], (-213.9, -69.5)) < 6:   # mapped as "marked", but neither photograph shows stripes: tactile paving only, at the two kerbs of mapped footway 335
        u = (.75, -.66); k = [0, 0]
        for n, sg in enumerate((1, -1)):
            while k[n] < 9 and val(ROAD, -213.9 + u[0] * sg * k[n], -69.5 + u[1] * sg * k[n]): k[n] += .1
        m = (k[0] - k[1]) / 2; c[:5] = [round(-213.9 + u[0] * m, 1), round(-69.5 + u[1] * m, 1), round(math.atan2(-u[1], u[0]), 2), round(k[0] + k[1], 1), 'courtesy']
out['crossings'] = [c for c in out['crossings'] if math.dist(c[:2], (-143.6, -137.5)) > 9]
_a, _b = (-151.8, -130.2), (-136.2, -144.0)                       # mapped footway 334: one long zebra across the open mouth of the road by the Windsor Building
_u = ((_b[0] - _a[0]) / math.dist(_a, _b), (_b[1] - _a[1]) / math.dist(_a, _b)); _s = [k * .25 for k in range(int(math.dist(_a, _b) * 4) + 1) if val(ROAD, _a[0] + _u[0] * k * .25, _a[1] + _u[1] * k * .25)]
_m = (_s[0] + _s[-1]) / 2; out['crossings'].append([round(_a[0] + _u[0] * _m, 1), round(_a[1] + _u[1] * _m, 1), round(math.atan2(-_u[1], _u[0]), 2), round(_s[-1] - _s[0], 1), 'zebra', 0, 1])
# ---- surfaces and paint at the main gate and the two mini-roundabouts (sizes: tools/road_network.py, ROUNDS and GATE_DISC)
out['discs'] = [[*r['c'], r['disc'], r['island']] for r in RN.ROUNDS + [RN.GATE_DISC]]
def give_way_triangle(c, ang, r0=6.8, r1=8.8, off=1.5, half=.62):
    """on the left of the approach, point towards the driver"""
    u = (math.cos(ang), math.sin(ang)); l = (-u[1], u[0]); at = lambda r, s: (c[0] + u[0] * r + l[0] * s, c[1] + u[1] * r + l[1] * s); p = [at(r0, off - half), at(r0, off + half), at(r1, off)]
    return [[*map(lambda v: round(v, 2), (*a, *b)), .14] for a, b in zip(p, p[1:] + p[:1])]
_F = RN.ROUNDS[0]['c']; out['road_paint'] = [s for q in ((-192.5, -80.7), (-229.2, -46.6)) for s in give_way_triangle(_F, math.atan2(q[1] - _F[1], q[0] - _F[0]))]   # both seen in May 2022
def arrow(a, b): d = math.dist(a, b); u = ((b[0] - a[0]) / d, (b[1] - a[1]) / d); n = (-u[1], u[0]); return [[*a, *b, .14]] + [[*b, round(b[0] - u[0] * .9 + n[0] * s * .5, 2), round(b[1] - u[1] * .9 + n[1] * s * .5, 2), .18] for s in (-1, 1)]
out['road_paint'] += arrow((-240.2, -91.6), (-240.5, -88.8)) + arrow((-233.9, -93.0), (-231.9, -90.8))   # aerial photograph; set on the middle of the mapped lanes
# paving of the ways near the main gate, where photographs show it: red-brown block paving, or grey tarmac
out['path_paving'] = [dict(p=RN.foot_line(i), w=RN.foot_width(RN.WAYS[i])[0], k=k, way=i) for i, k in ((117, 'brick'), (335, 'brick'), (27, 'grey'))]
# names of the public streets, once each, at the middle of the longest piece inside the modelled area (Phase 5B)
_st = {}
for i in RN.PUBLIC:
    n = RN.WAYS[i]['t'].get('n') or RN.WAYS[i]['t'].get('name')
    if n: p = RN.clip(RN.WAYS[i]); L_ = RN.seglen(p); _st[n] = max(_st.get(n, (0, None)), (L_, p), key=lambda q: q[0])
def _mid(p, L_):
    d = L_ / 2
    for a_, b_ in zip(p, p[1:]):
        l = math.dist(a_, b_)
        if d <= l: return [round(a_[0] + (b_[0] - a_[0]) * d / l, 1), round(a_[1] + (b_[1] - a_[1]) * d / l, 1)]
        d -= l
    return list(p[-1])
out['streets'] = [[n, *_mid(p, L_)] for n, (L_, p) in sorted(_st.items())]
deg = [0] * len(C['roads']['nodes'])
for e in C['roads']['edges']: deg[e[0]] += 1; deg[e[1]] += 1
J = [n for n, k in zip(C['roads']['nodes'], deg) if k > 2]; out['give_way'] = []
for x, z in Q['give_way']:
    if math.dist((x, z), (-378.5, 86)) < 2: continue   # the Bakeham Lane exit, placed below from its photograph
    q = on_road(x, z, 7)
    if not q: miss.append((x, z, 'give way')); continue
    n = min(J, key=lambda j: math.dist(j, q[:2])); f = (n[0] - q[0]) * math.sin(q[2]) + (n[1] - q[1]) * math.cos(q[2]); out['give_way'].append([q[0], q[1], round(q[2] if f > 0 else q[2] + math.pi, 2), q[3]])
out['humps'] = [q for x, z in Q['humps'] for q in [on_road(x, z, 7)] if q]
def way_heading(x, z):
    """direction of the mapped way that passes through a gate"""
    a, b = min(((p, q) for w in RN.WAYS if w['c'] == 'H' for p, q in zip(w['p'], w['p'][1:])), key=lambda s: LineString(s).distance(__import__('shapely.geometry', fromlist=['Point']).Point(x, z))); return round(math.atan2(b[0] - a[0], b[1] - a[1]), 3)
out['gates'] = [[g['x'], g['z'], g['t'], way_heading(g['x'], g['z'])] for g in Q['gates'] if g['t'] == 'swing_gate' or g['t'] == 'cycle_barrier' and not val(ROAD, g['x'], g['z'])]
# ---- Phase 4C: the one-way system, the exit to Bakeham Lane, closed and permit gates, signals and signs
ex = way(273)[-6:]; a_ = math.atan2(ex[-1][0] - ex[-2][0], ex[-1][1] - ex[-2][1])
out['give_way'].append([round(ex[-2][0] + math.sin(a_) * 1.2, 1), round(ex[-2][1] + math.cos(a_) * 1.2, 1), round(a_, 2), 6.0, 1])
out['road_links'] = []   # Phase 4D: every road is in campus.json
out['oneway'] = [dict(id=o['id'], p=o['p'], basis=o['basis']) for o in Q3['oneway']]
# lines a car may cross one way only: [x, z, half width, allowed direction x, z, what the driver is told]
out['no_entry'] = [[-250.6, -109.6, 8, .66, .75, 'Entry only. Leave campus by the Bakeham Lane exit, past car park 12.'], [ex[-3][0], ex[-3][1], 6, math.sin(a_), math.cos(a_), 'No entry. This is the way out of campus; come in by the main gate.']]
out['no_entry'] = [[round(v, 3) if isinstance(v, float) else v for v in n] for n in out['no_entry']]
out['closed'] = [dict(id='piggery', kind='rising bollards', p=Q3['bollards_piggery'])]
out['permit_gates'] = [dict(x=g[0], z=g[1], t=g[2]) for g in Q3['permit_gates'] if 'motor vehicles by' in g[2]]
wn = {w['id']: w['p'] for w in Q['walls']}
out['piers'] = [dict(x=wn['egham-hill-west'][0][0], z=wn['egham-hill-west'][0][1]), dict(x=wn['bakeham-prune-hill'][0][0], z=wn['bakeham-prune-hill'][0][1])]
out['signals'] = []
for x, z, t in Q3['signals']:
    if t == 'junction': continue   # Phase 4E: tools/junction.py
    q = on_road(x, z, 7)
    if not q: miss.append((x, z, 'traffic signal')); continue
    cen = (-430, 0) if t == 'junction' else (q[0] + (1 if x < -130 else -1) * 5, q[1] - (1 if x < -130 else -1) * 5)   # towards the junction, or across the crossing
    f = (cen[0] - q[0]) * math.sin(q[2]) + (cen[1] - q[1]) * math.cos(q[2]); h = q[2] if f > 0 else q[2] + math.pi; off = q[3] / 2 + .7
    out['signals'].append([round(q[0] + math.cos(h) * off, 1), round(q[1] - math.sin(h) * off, 1), round(h + math.pi, 2)])   # on the left of the approach, facing it
out['signs'] = []
for x, z, c, d in Q3['signs']:
    q = seat(x, z, 4); b = math.radians(d); q and out['signs'].append([float(q[0]), float(q[1]), round(math.atan2(math.sin(b), -math.cos(b)), 2), c])
for p, s in zip(out['piers'], (-1, 1)):   # 'no entry' either side of the exit, facing Bakeham Lane (photograph, 2009)
    out['signs'].append([round(p['x'] + math.sin(a_) * .9 + (0 if s < 0 else .3), 1), round(p['z'] + math.cos(a_) * .9 + (-.6 if s < 0 else .6), 1), round(a_, 2), '616'])
k = [[80, -182.6], [83, -182.6], [83, -179.4], [80, -179.4]]; m_ = poly([k]) > 0;   # where the survey shows it, 2 m west of the map's outline
out['small_buildings'] = [dict(p=k, top=round(float(np.percentile(DSM[m_], 75)), 1), base=round(float(np.median(DTM[m_])), 1), basis='OpenStreetMap building, no name or use; height from the 2023 survey')]
print('one-way', len(out['oneway']), 'signals', out['signals'], 'signs', out['signs'], 'kiosk', out['small_buildings'])
print('barriers: way, kind, name, mapped m, built m, runs, height, material, date, openings'); [print('  ', *w) for w in WALLS]; print('not placed', miss)

# ---- car parks: signs beside their entrances, and an illustrative bay layout that keeps clear of the driven lines
signs, bays = [], []
for cp in O['carparks']:
    P = np.array(cp['p'], float); m = poly([cp['p']]); best = None
    dist = cv2.distanceTransform(1 - EDGE, cv2.DIST_L2, 5)
    for (ax, az), (bx, bz) in zip(P, np.roll(P, -1, 0)):
        for t in np.arange(0, 1, .1):
            q = seat(ax + (bx - ax) * t, az + (bz - az) * t, 2.5)
            if q and (best is None or val(dist, *q) < best[0]): best = (float(val(dist, *q)), q)
    if best and best[0] < 14: signs.append([*best[1], round(toward_road(*best[1])[1], 2), cp['n']])
    (cx, cz), (w, h), ang = cv2.minAreaRect(P.astype(np.float32)); a = math.radians(ang)
    if w < h: w, h, a = h, w, a + math.pi / 2
    ux, uz, vx, vz = math.cos(a), math.sin(a), -math.sin(a), math.cos(a); okc = lambda x, z: val(m, x, z) and val(ROAD, x, z) and not val(EDGE, x, z)
    v = -h / 2 + .4; row = 0
    while v + 4.8 <= h / 2 + .6:
        n = int(w / 2.5)
        good = [all(okc(cx + ux * (u + du) + vx * (v + dv), cz + uz * (u + du) + vz * (v + dv)) for du in (.3, 1.25, 2.2) for dv in (.3, 2.4, 4.5)) for u in (-w / 2 + k * 2.5 for k in range(n))]
        for k in range(n + 1):
            if (k < n and good[k]) or (k > 0 and good[k - 1]):
                u = -w / 2 + k * 2.5; bays.append([round(cx + ux * u + vx * (v + 2.4), 1), round(cz + uz * u + vz * (v + 2.4), 1), round(math.atan2(vx, vz), 3)])
        v += 4.8 + (6.4 if row % 2 == 0 else 0); row += 1
q = seat(184.5, 126.5, 5); signs.append([float(q[0]), float(q[1]), 2.4, '9'])   # Car Park 9, on the verge opposite the bays
out['parking_signs'], out['bays'] = signs, bays
# the road behind Gowar: broken centre line (aerial photograph) and double yellow lines on both sides (AccessAble's photograph)
from shapely.geometry import LineString as _LS
_r = _LS(RN.line(605)); out['gowar_dashes'], out['gowar_yellow'] = [], []
for s in np.arange(4, _r.length - 22, 6): a, b = _r.interpolate(s - .5), _r.interpolate(s + .5); m = _r.interpolate(s); out['gowar_dashes'].append([round(m.x, 2), round(m.y, 2), round(math.atan2(b.x - a.x, b.y - a.y), 3)])
for sd in (-1, 1): out['gowar_yellow'].append([[round(v, 2) for v in p] for p in _r.parallel_offset(RN.widths_used.get(605, (6,))[0] / 2 - .35 if RN.widths_used else 2.65, 'left' if sd < 0 else 'right').simplify(.03).coords])
cv2.imwrite(os.path.join(HERE, '../data/landcover.png'), LC)
import founders_square as FS; FS.apply(out, DTM, DSM, X0, Z0, C)   # Phase 5C
import junction as JN
out['junction'] = JN.export()
# Phase 5F: planting beds, placed from photographs, give way to the footways beside the roads
from shapely.geometry import Polygon as _Pg, LineString as _LS
from shapely.ops import unary_union as _uu
_foot = _uu([_LS(l).buffer(.9) for l in C.get('sidewalks', [])]); _beds = []
for b in out['beds']:
    g = _Pg(b['p']).buffer(0)
    if not g.intersects(_foot): _beds.append(b); continue
    for q in getattr(g.difference(_foot).buffer(-.15).buffer(.15, join_style=2), 'geoms', None) or [g.difference(_foot).buffer(-.15).buffer(.15, join_style=2)]:
        if q.area > .8: _beds.append(dict(b, p=[[round(x, 1), round(z, 1)] for x, z in list(q.exterior.coords)[:-1]]))
print('beds', len(out['beds']), '->', len(_beds)); out['beds'] = _beds
json.dump(out, open(os.path.join(HERE, '../data/environment.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: len(v) for k, v in out.items() if hasattr(v, '__len__')}); print({k: len(v) for k, v in F.items()}, 'wall heights', sorted({w['h'] for w in out['walls']}), 'hedge', [h['h'] for h in out['hedges']])

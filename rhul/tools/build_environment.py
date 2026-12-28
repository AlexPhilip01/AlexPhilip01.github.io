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
free = lambda x, z: not val(ROAD, x, z) and not val(BLD, x, z)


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
F['steles'] = [[*q, facing(*q), t] for x, z, t in O['steles'] for q in [seat(x, z)] if q]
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
F['liftgates'] = [[x, z] for x, z in O['liftgates'] if far((x, z), C['furniture']['barriers'], 14)]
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
out['walls'] = [dict(p=q, h=height(w['p'], .7, 2.8, 1.5), m=w['m']) for w in O['walls'] for q in pieces(w['p'])]
out['retaining'] = [q for l in O['retaining'] for q in pieces(l, .3)]
out['fences'] = [q for l in O['fences'] for q in pieces(l)]
out['hedges'] = [dict(p=q, h=height(l, .8, 3, 1.4)) for l in O['hedges'] for q in pieces(l, .5)]
out['steps'] = [s for s in O['steps'] if not any(val(EDGE, *p) for p in s['p'])]
out['footbridge'], out['tennis'], out['pitches'] = O['footbridge'], O['tennis'], O['pitches']
out['plazas'] = O['plazas']
# beds: mapped gardens, and five more placed from photographs (extent estimated)
PHOTO = [('mccrea', [[-33, -178.5], [-29.5, -171], [-27, -165], [-31.5, -164], [-37, -171], [-36.5, -177.5]]), ('computer centre', [[-63, -171.5], [-77, -159.2], [-75.8, -157.6], [-61.5, -170]]), ("queen's", [[201.2, -168], [198.4, -200], [196.6, -200], [199.4, -167.5]]), ('bedford', [[66.5, -156.8], [78, -156.8], [78, -160.5], [66.5, -160.5]])]
out['beds'] = [dict(p=b, src='map') for b in O['beds']] + [dict(p=b, src='photo', n=n) for n, b in PHOTO]
for l in O['bedlines']:
    for (ax, az), (bx, bz) in zip(l, l[1:]):
        L = math.hypot(bx - ax, bz - az); nx, nz = (bz - az) / L * .8, -(bx - ax) / L * .8; out['beds'].append(dict(p=[[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], src='map'))
out['specimens'] = dict(cypress=[[57.2, -157.4], [66, -157.2]], basis='photograph of the Bedford entrance; positions estimated')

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
out['parking_signs'], out['bays'] = signs, bays
json.dump(out, open(os.path.join(HERE, '../data/environment.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: len(v) for k, v in out.items() if hasattr(v, '__len__')}); print({k: len(v) for k, v in F.items()}, 'wall heights', sorted({w['h'] for w in out['walls']}), 'hedge', [h['h'] for h in out['hedges']])

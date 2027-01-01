"""Phase 4D: roads, car parks and footpaths from their mapped lines (tools/source/osm2026d.txt.gz), used by build_data.py and build_environment.py.

Until Phase 4C the road surface was traced from the illustrated campus map and the junction graph was a skeleton of that trace, so
several roads lay 3 to 11 m from their true lines. Here the surface, the kerbs, the junctions and the one-way rules all come from one list.

Positions   OpenStreetMap, read 29 December 2026, 0.1 m; checked against the 2023 laser survey (nothing stands on the lines used)
Widths      OpenStreetMap has none. Where the tarmac itself is outlined (Sports Centre road, road north of The Hub) the outline is used;
            otherwise the width drawn on the June 2026 campus map, kept within a normal range for the kind of road: an ESTIMATE
"""
import gzip, math, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))


def load():
    ways, points = [], []
    for line in gzip.open(os.path.join(HERE, 'source/osm2026d.txt.gz'), 'rt'):
        f = line.rstrip('\n').split('|'); kind, tags, date, geo = f[0], '|'.join(f[1:-2]), f[-2], list(map(int, f[-1].split()))
        t = {}
        for q in tags.split(';'):
            if q.startswith('ramp:wheelchair:'): t['ramp:wheelchair'] = q[16:]
            elif q.startswith('maxwidth:physical:'): t['maxwidth:physical'] = q[18:]
            elif ':' in q: a, b = q.split(':', 1); t[a] = b
        if kind[0] == 'N': points.append(dict(k=kind[2:], t=t, d=date, x=geo[0] / 10, z=geo[1] / 10)); continue
        p = [(geo[0], geo[1])]
        for i in range(2, len(geo), 2): p.append((p[-1][0] + geo[i], p[-1][1] + geo[i + 1]))
        ways.append(dict(i=len(ways), c=kind[0], k=kind[2:], t=t, d=date, p=[(a / 10, b / 10) for a, b in p]))
    return ways, points


WAYS, POINTS = load()
WAYS[650]['p'] = WAYS[650]['p'][:2]   # only the fence beside the path from Prune Hill; the rest encloses a neighbouring field
# Phase 5F: between the surveyed service buildings and the footway opposite, the middle of the road lies 0.5 to 0.9 m further south-west than mapped, so that both mapped footways and
# two lanes fit between the walls. The corners shared with the side roads move with it
_NARROW = {(165.4, -238.4): (164.7, -237.8), (174.1, -229.6): (173.5, -229.0), (175.1, -228.5): (174.5, -227.9), (176.7, -225.3): (176.0, -224.9), (181.3, -220.4): (180.7, -219.9), (187.3, -214.0): (186.7, -213.6)}
for _w in (555, 636, 656): WAYS[_w]['p'] = [_NARROW.get(q, q) for q in WAYS[_w]['p']]
# Phase 5F: the one-way road past the tennis courts lies between their mapped fence and the mapped hedge, 0.75 m nearer to the fence than to the hedge. A car on its middle line touched
# the fence; between its ends it is set in the middle of the gap
assert WAYS[48]['p'][2:4] == [(-315.0, -11.5), (-357.4, 31.8)] or [tuple(round(v, 1) for v in q) for q in WAYS[48]['p'][2:4]] == [(-315.0, -11.5), (-357.4, 31.8)]
WAYS[48]['p'] = [*WAYS[48]['p'][:3], (-319.8, -7.7), (-354.5, 27.8), *WAYS[48]['p'][3:]]
# ---- which mapped ways are carriageway in the model (numbers are lines of the extract)
PUBLIC = [209, 210, 270, 433, 442, 441, 28, 114, 115, 434, 435, 436, 443, 444, 445, 446, 714, 272, 224, 368, 223, 274, 12, 217, 694, 693, 275, 276, 277, 279, 3, 23, 415]
# Phase 5B: the public streets round the campus, as far as the fine ground survey reaches. Ways mapped access=private (Camellia Mews, Danehurst Close,
# Furzedown Close, the end of Chestnut Drive) and drives stay out: they are drawn, not driven.
AROUND = [207, 208, 88, 4, 5, 6, 7, 8, 22, 107, 18, 301, 16, 225, 545, 546, 547, 548, 549, 550, 551, 552, 567]
PUBLIC += AROUND
BOX = (-690, 790, -690, 430)      # x and z limits of the modelled streets
CAMPUS = [2, 418, 526, 119, 121, 159, 168, 440, 319, 320, 321, 373, 250,                       # north side: Highfield, Penrose, car park 14
          302, 371, 47, 193, 370, 46, 369, 462, 48, 51, 87, 463, 273,                            # main gate, car park 12, way out to Bakeham Lane
          461, 116, 467, 284, 468, 333, 472, 350, 14, 104, 656, 636, 749, 553, 554, 555, 614,    # Founder's, Gardeners Lodge, spine
          589, 590, 591, 592, 896, 899, 854, 855, 716, 687, 572,                                 # car park 4, Piggery Gate, Estates
          562, 718, 558, 723, 634, 556, 619, 717, 770, 823, 605, 865, 698,                       # The Hub, Runnymede, Gowar
          760, 759, 761, 565, 621, 624,                                                          # Sports Centre
          287, 431, 290, 430, 571, 686, 588, 727]                                                # north of Egham Hill
RESTRICTED = {21: 'founders-sw', 557: 'north-of-hub', 377: 'george-eliot', 278: 'george-eliot', 255: 'george-eliot', 257: 'george-eliot',
              763: 'pitches-drive', 328: 'pitches-drive', 904: 'estates-yard'}                    # mapped private; never used by automatic routes
OUTLINES = {780: (565,), 678: (557,)}                                                             # the tarmac itself is mapped as an area
PARKING = [w['i'] for w in WAYS if w['c'] == 'A' and w['k'] == 'parking' and w['i'] not in (221, 695)]
GRAVEL = [695]                                                                                    # Sports Centre overflow car park
_in = lambda x, z: BOX[0] < x < BOX[1] and BOX[2] < z < BOX[3]
CLIP = {**{i: _in for i in PUBLIC},
        526: lambda x, z: z > -116.4, 119: lambda x, z: z < -74.5,   # these two end against buildings that the survey puts a metre nearer
        572: lambda x, z: x < 215.6, 904: lambda x, z: x > 221.5}   # public roads end here in the model
SHORT = {'service': (3.6, 6.5), 'residential': (5.0, 7.0), 'unclassified': (4.0, 6.5), 'tertiary': (5.5, 7.5), 'primary': (7.0, 10.0)}


# ---- mini-roundabouts. Centres: OpenStreetMap points tagged mini_roundabout, clockwise (both edited 2 March 2026). Sizes: measured on an aerial photograph
#      (Bing Maps, 0.1 m a pixel, read 29 December 2026), so image-derived, give or take 0.5 m; ways 21, 46 and 461 meet at the first, 116, 554 and 555 at the second.
#      disc: coloured surface; island: centre circle; kerb: clear tarmac round the centre; drive: circle followed by the car (a modelling choice: its tightest turn is 4.65 m)
ROUNDS = [dict(id='founders', c=(-208.9, -64.8), disc=6.0, island=.75, kerb=7.6, drive=5.0, arm=9.0, look='red disc, stone edge, stone centre'),
          dict(id='students-union', c=(136.5, -306.3), disc=0, island=1.65, kerb=6.8, drive=4.9, arm=9.0, look='painted circle')]
GATE_DISC = dict(id='main-gate', c=(-240.8, -99.0), disc=6.3, island=0, look='red surface with stone edges, cut off by the kerbs')   # a surface, not a roundabout: one way in
GATE_ISLAND = 491        # kerbed island between the two roads inside the main gate (mapped)
OPEN_TARMAC = [467]      # the mouth of the road beside the Windsor Building: one open area of tarmac on the aerial photograph, no island inside the mapped loop
# grass that the campus map tracing had as paving: the verge between road 461 and the path beside it, and the lawn along the front of Founder's either side
# of the entrance arch (ground photographs of May 2019 and May 2022, both aerial photographs). Only cells classed as paving change.
VERGES = [[(-204, -80.5), (-178, -106), (-172, -100), (-198, -74.5)], [(-207.5, -76.5), (-200, -84.5), (-194, -79), (-201, -71)], [(-231, -61), (-222, -68), (-214, -62), (-222, -52)], [(-240, -52), (-231, -61), (-222, -52), (-232, -42)],
          [(-201, -72), (-174, -98.5), (-164, -89), (-191, -62)], [(-216, -57.5), (-246, -28.5), (-236, -18), (-206, -47)]]
FOOT_WIDTH = {117: 2.5, 335: 2.5, 27: 2.0}   # measured on the aerial photograph, give or take 0.4 m


def seglen(p): return sum(math.dist(a, b) for a, b in zip(p, p[1:]))


# the lane between the Hub ramp (mapped November 2026) and Tuke: 4.1 m wide between the two; the mapped centre line clips both, so the car's line swings
# up to 2.9 m on to ground the 2023 survey shows open
SWING = {636: [(174.5, -227.9), (175.9, -231.3), (178.3, -234.3), (181.4, -236.9), (184.6, -237.2), (188.5, -235.6), (191.8, -233.9), (199.1, -231.8)],   # Phase 5B: midway between the two surveyed service buildings; the mapped line touches the corner of one
         723: [(216.6, -36.9), (219.6, -31.3), (224.6, -25.8), (227.5, -21.8), (227.9, -18.2), (229.0, -14.4), (232.6, -11.6), (248.0, 3.1)]}


def clip(w):
    p = w['p']
    if w['i'] in SWING: s = SWING[w['i']]; return s + p[p.index(s[-1]) + 1:]
    if w['i'] not in CLIP: return p
    ok = CLIP[w['i']]; out = []
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.dist(a, b) / .5)); q = [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n + 1)]
        for k, v in enumerate(q):
            if ok(*v) and (k in (0, n) or not ok(*q[k - 1]) or not ok(*q[k + 1])) and (not out or math.dist(out[-1], v) > .05): out.append((round(v[0], 1), round(v[1], 1)))
    return out


# ---- the driven line keeps 2 m clear of buildings, walls and rails. Map lines and surveyed outlines each carry about a metre of error, so where they
#      come closer than a car needs, the line (never the wall or the building) is eased away, by 2.5 m at most. Shifts are recorded in campus.json.
CLEAR, MOST, eased = 2.0, 2.5, {}
_obst = []
def set_buildings(rings):
    from shapely.geometry import LineString, Polygon
    _obst[:] = [Polygon(r).buffer(0) for r in rings if len(r) > 3] + [LineString(p) for b in barriers() for p in b['parts']]
    from shapely.strtree import STRtree
    _obst.append(STRtree(_obst[:])); _lines.clear()


def ease(q, obst=None, clear=None, most=None):
    from shapely.geometry import Point
    from shapely.ops import nearest_points
    obst = _obst if obst is None else obst; CLEAR_, MOST_ = clear or CLEAR, most or MOST
    if not obst: return q
    tree = obst[-1]; x, z = q
    for _ in range(30):
        P = Point(x, z); mx = mz = 0
        for k in tree.query(P.buffer(CLEAR_)):
            g = obst[int(k)]; inside = g.geom_type == 'Polygon' and g.contains(P); e = g.exterior if g.geom_type == 'Polygon' else g; n = nearest_points(e, P)[0]; d = math.hypot(n.x - x, n.y - z)
            if not inside and d >= CLEAR_ or d < 1e-6: continue
            f = (-(CLEAR_ + d) if inside else CLEAR_ - d) / d; mx += (x - n.x) * f; mz += (z - n.y) * f
        if math.hypot(mx, mz) < .02: break
        x, z = x + mx * .35, z + mz * .35; t = math.hypot(x - q[0], z - q[1])
        if t > MOST_: x, z = q[0] + (x - q[0]) * MOST_ / t, q[1] + (z - q[1]) * MOST_ / t
    return round(x, 1), round(z, 1)


_lines = {}
def line(i):
    """way i as driven: clipped, eased, and cut back where a dead end runs into a building"""
    if i in _lines: return _lines[i]
    from shapely.geometry import Point
    p = clip(WAYS[i]); out = []; worst = 0
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.dist(a, b) / 2))
        for k in range(n):
            q = (round(a[0] + (b[0] - a[0]) * k / n, 1), round(a[1] + (b[1] - a[1]) * k / n, 1)); e = ease(q); d = math.dist(q, e); worst = max(worst, d)
            if k == 0 or d > .05: out.append((q if d <= .05 else e, k == 0))
    e = ease(p[-1]); out.append((p[-1] if math.dist(e, p[-1]) <= .05 else e, True)); worst = max(worst, math.dist(e, p[-1])); line_ = [q for q, _ in out]
    ends = {q for w in PUBLIC + CAMPUS + list(RESTRICTED) if w != i for q in WAYS[w]['p']}
    bad = lambda q: bool(_obst) and any(_obst[int(k)].geom_type == 'Polygon' and _obst[int(k)].distance(Point(q)) < 1.1 for k in _obst[-1].query(Point(q).buffer(1.1)))
    for rev in (False, True):
        o = p[0] if rev else p[-1]
        if o in ends: continue
        v = line_[::-1] if rev else line_[:]
        def tail(v):   # a car stopped at the end must not have its nose in the building
            (ax, az), (bx, bz) = v[-2], v[-1]; l = math.dist(v[-2], v[-1]) or 1; return bad(v[-1]) or bad((bx + (bx - ax) / l * 1.8, bz + (bz - az) / l * 1.8))
        while len(v) > 2 and tail(v): v.pop()
        line_ = v[::-1] if rev else v
    if worst > .1: eased[i] = round(worst, 1)
    _lines[i] = [q for k, q in enumerate(line_) if not k or q != line_[k - 1]]
    return _lines[i]


# footpaths keep 0.9 m clear of walls, fences and ponds in the same way, by 1.5 m at most; never where they pass through an opening
_fobst, _flines = [], {}
def set_ponds(rings):
    from shapely.geometry import LineString, Polygon
    from shapely.strtree import STRtree
    o = [LineString(p) for b in barriers() if b['k'] != 'retaining_wall' for p in b['parts']] + [LineString(WAYS[49]['p'])] + [Polygon(r).buffer(.3) for r in rings]; _fobst[:] = o + [STRtree(o)]; _flines.clear(); _opens[:] = [(q[0], q[1]) for b in barriers() for q in b['open']]


# mapped paths that clip the surveyed outline of a building: how far the line may be moved to run beside it instead (metres; 1.5 elsewhere)
FOOT_MOST = {611: 3.8, 251: 4, 259: 6.5, 260: 6, 181: 3, 358: 3, 595: 3, 324: 4, 407: 4, 262: 4, 612: 3.5, 805: 4, 501: 4, 512: 3, 615: 4, 745: 4, 746: 4, 832: 3, 574: 3, 699: 3, 864: 3, 304: 3, 355: 3, 872: 3, 0: 3, 102: 3, 9: 3}
WAYS[260]['p'][1] = (-189.0, -250.9)   # round the corner of George Eliot Block G instead of through it (mapped 2.9 m further east, inside the surveyed roof)
# Phase 5C, round the library. 312: the ramp through the front steps, along the middle of its two legs; its ends stay on the mapped points. 337, 227: the rear ramp, along the slate wall under
# the overhang as photographed (mapped as passing below the building), up to the landing at the head of the rear steps
WAYS[312]['p'] = [(-78.2, -84.4), (-78.81, -83.27), (-65.37, -65.58), (-64.5, -64.0), (-65.0, -62.9), (-67.14, -63.82), (-84.82, -77.25), (-84.3, -78.0)]
WAYS[337]['p'] = [(-37.8, -128.8), (-33.3, -126.1), (-31.26, -123.73), (-28.35, -120.38)]; WAYS[337]['t'].pop('layer', None)
WAYS[227]['p'] = [(-28.35, -120.38), (-26.2, -117.9), (-24.1, -118.3), (-6.2, -106.7)]
_vm = {}
def _strong(q):   # a corner shared by several paths moves the same way for all of them, so that they stay joined
    if not _vm:
        _vm[None] = 0
        for w, m in FOOT_MOST.items():
            for v in WAYS[w]['p']: _vm[v] = max(_vm.get(v, 0), m)
    return _vm.get(q, 0)
def _mapped_foot(i):
    if i in _flines: return _flines[i]
    p = WAYS[i]['p']; out = []
    if not _fobst or 'layer' in WAYS[i]['t'] or 'bridge' in WAYS[i]['t']: _flines[i] = p; return p
    if _obst and any(_strong(q) for q in p):
        from shapely.strtree import STRtree
        key = 'with buildings'
        if key not in _flines: o = _fobst[:-1] + [g for g in _obst[:-1] if g.geom_type == 'Polygon']; _flines[key] = o + [STRtree(o)]
        obst = _flines[key]
    else: obst = _fobst
    near_open = lambda q: any(math.hypot(q[0] - x, q[1] - z) < 2.2 for x, z in _opens)
    def put(q, corner):
        m = _strong(q) if corner else FOOT_MOST.get(i, 0)
        if near_open(q): return q
        return ease(q, obst, 1.2, m) if m and _obst else ease(q, _fobst, .9, 1.5)
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.dist(a, b)))
        for k in range(n):
            q = a if k == 0 else (round(a[0] + (b[0] - a[0]) * k / n, 1), round(a[1] + (b[1] - a[1]) * k / n, 1)); e = put(q, k == 0)
            if k == 0 or math.dist(q, e) > .05 or i in FOOT_MOST and k % 3 == 0: out.append(e)
    out.append(put(p[-1], True)); _flines[i] = [tuple(q) for k, q in enumerate(out) if not k or q != out[k - 1]]
    return _flines[i]


# ---- Phase 5F: the footway beside a road. The map draws both, but the width of the road is only an estimate (widths()), and with it 1.6 km of mapped footway lay under
#      the tarmac: people walked in the road and the way beside it seemed to be missing. Where the two run side by side the footway now keeps its place and the
#      carriageway gives way, down to a width on which two vehicles pass. Only where that is not enough is the footway set further out (at most 1.6 m, within the
#      error of the two sources), and never against a wall
SIDE = 0.9                                    # half the width of a footway beside a road
def half_least(i):
    t = WAYS[i]['t']; one = t.get('oneway') == 'yes' or t.get('lanes') == '1'
    return {'primary': 3.3, 'tertiary': 2.9}.get(WAYS[i]['k'], 1.9 if one or widths_used[i][0] < 4.4 else 2.5)
_side = {}
def _roads_near():
    if 'tree' not in _side:
        from shapely.geometry import LineString
        from shapely.strtree import STRtree
        import junction as JN
        ids = [i for i in PUBLIC + CAMPUS + list(RESTRICTED) if len(line(i)) > 1]; g = [LineString(line(i)) for i in ids]; _side.update(ids=ids, g=g, tree=STRtree(g), skip=set(JN.WAYS))
        from shapely.geometry import Polygon
        o = [q for q in _obst[:-1] if q.geom_type in ('Polygon', 'LineString')] if _obst else []; _side.update(blds=o, bt=STRtree(o) if o else None)
    return _side
def beside(q, h):
    """a footway passes q in direction h (radians, from +z towards +x). None, or (pushed point, kerb distance, road way) if it runs along a road there"""
    from shapely.geometry import Point
    S = _roads_near(); P = Point(q); best = None; cross = False; cand = []
    for k in S['tree'].query(P.buffer(7)):
        k = int(k); g = S['g'][k]; i = S['ids'][k]; d = g.distance(P); hw = widths_used[i][0] / 2
        if d > hw + SIDE + .1 or any(math.dist(r['c'], q) < r['kerb'] + 3 for r in ROUNDS): continue
        t = g.project(P); a, b = g.interpolate(max(0, t - .7)), g.interpolate(min(g.length, t + .7)); n = g.interpolate(t); along = abs(math.sin(math.atan2(b.x - a.x, b.y - a.y) - h))
        if along > .42 or t < .3 or t > g.length - .3:
            if d < hw + .4: cross = cross or along > .42
            continue
        cand.append((d, n, i, hw))
    if cand: best = min(cand, key=lambda c: c[0]); cross = cross or any(c[0] < c[3] + .2 for c in cand if c[2] != best[2])   # the mouth of a side road
    if best is None or cross or best[2] in S['skip'] or best[0] < 1.0: return None
    d, n, i, hw = best; least = min(hw, half_least(i)); D = max(d, least + SIDE); ux, uz = (q[0] - n.x) / d, (q[1] - n.y) / d
    while D > d + .02:      # not into a wall
        e = Point(n.x + ux * D, n.y + uz * D)
        if S['bt'] is None or all(S['blds'][int(k)].distance(e) >= .75 for k in S['bt'].query(e.buffer(.75))): break
        D -= .1
    D = min(max(D, d), d + 1.6); return (n.x + ux * D, n.y + uz * D), max(min(hw, D - SIDE), min(least, 2.2)), i
_corner = {}
def _corners():
    if None not in _corner:
        _corner[None] = 0
        for w in WAYS:
            if not outdoors(w) or w['k'] == 'steps' or not on_campus(w['p']): continue
            p = _mapped_foot(w['i'])
            for a, b in zip(p, p[1:]):
                if math.dist(a, b) < .3: continue
                h = math.atan2(b[0] - a[0], b[1] - a[1])
                for q in (a, b):
                    r = beside(q, h)
                    if r and math.dist(r[0], q) > .05 and math.dist(r[0], q) > math.dist(_corner.get(q, q), q): _corner[q] = (round(r[0][0], 1), round(r[0][1], 1))
    return _corner
def foot_line(i):
    if not widths_used or not _obst: return _mapped_foot(i)
    k = ('side', i)
    if k in _flines: return _flines[k]
    p = _mapped_foot(i); c = _corners(); out = []; w = WAYS[i]
    if w['k'] == 'steps' or 'layer' in w['t'] or 'bridge' in w['t']: _flines[k] = [c.get(q, q) for q in p]; return _flines[k]
    for a, b in zip(p, p[1:]):
        l = math.dist(a, b); n = max(1, int(l / 2)); h = math.atan2(b[0] - a[0], b[1] - a[1]); out.append(c.get(a, a))
        for j in range(1, n):
            q = (a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n); r = beside(q, h)
            if r and math.dist(r[0], q) > .05: out.append((round(r[0][0], 1), round(r[0][1], 1)))
            elif c.get(a, a) != a and j == 1 or c.get(b, b) != b and j == n - 1: out.append((round(q[0], 1), round(q[1], 1)))
    out.append(c.get(p[-1], p[-1])); _flines[k] = [tuple(q) for j, q in enumerate(out) if not j or q != out[j - 1]]
    return _flines[k]
def side_bands():
    """[(points, kerb distance, road way)]: where a footway runs along a road, in pieces of about half a metre"""
    out = []
    for w in WAYS:
        if not outdoors(w) or w['k'] == 'steps' or not on_campus(w['p']) or 'layer' in w['t'] or 'bridge' in w['t']: continue
        p = foot_line(w['i'])
        for a, b in zip(p, p[1:]):
            l = math.dist(a, b)
            if l < .2: continue
            n = max(1, int(l / .5)); h = math.atan2(b[0] - a[0], b[1] - a[1])
            for j in range(n):
                u, v = [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n) for t in (j, j + 1)]; m = ((u[0] + v[0]) / 2, (u[1] + v[1]) / 2); r = beside(m, h)
                if r: out.append((u, v, r[1], r[2]))
    return out


def side_runs(solid=lambda x, z: False):
    """the same as lines to draw: [[x, z], ...] for every footway beside a road, in one piece as long as it goes on"""
    out = []
    for u, v, _, _ in side_bands():
        if solid(*u) or solid(*v): continue
        if out and math.dist(out[-1][-1], u) < .02: out[-1].append(v)
        else: out.append([u, v])
    return [[[round(a, 2), round(b, 2)] for a, b in r] for r in out if seglen(r) > 4]


_opens, side_length = [], [0]
def widths(is_road):
    """is_road(x, z): the surface drawn on the campus map. Returns {way: (width, basis)}."""
    res = {}
    for i in PUBLIC + CAMPUS + list(RESTRICTED):
        w = WAYS[i]; t = w['t']; got = []
        for a, b in zip(w['p'], w['p'][1:]):
            l = math.dist(a, b)
            if l < 1: continue
            ux, uz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
            for s in np.arange(.5, l, 2):
                x, z = a[0] + ux * s, a[1] + uz * s; row = [is_road(x - uz * d, z + ux * d) for d in np.arange(-13, 13.1, .5)]; c = [k for k, v in enumerate(row) if v and abs(k - 26) <= 12]
                if not c: continue
                lo = hi = min(c, key=lambda k: abs(k - 26))
                while lo > 0 and row[lo - 1]: lo -= 1
                while hi < 52 and row[hi + 1]: hi += 1
                if hi - lo < 24: got.append((hi - lo + 1) / 2)
        lanes = int(t.get('lanes', 0)); one = lanes == 1 or t.get('oneway') == 'yes' and lanes < 2; lo, hi = SHORT.get(w['k'], (3.6, 6.5))
        if w['k'] == 'service': lo, hi = (3.6, 4.6) if one else (5.5, 7.0) if lanes == 2 else (3.8, 6.0)
        if w['k'] == 'primary': lo, hi = (9.0, 10.5) if lanes == 3 else (7.3, 9.0)
        if w['k'] == 'tertiary': lo, hi = (4.5, 5.5) if one else (8.0, 9.0) if lanes == 3 else (5.5, 7.0)
        if t.get('width') and i in AROUND: res[i] = (float(t['width']), 'mapped width'); continue
        if i == 694: lo, hi = 3.8, 4.4   # one lane mapped
        if i in (302, 371): lo, hi = 5.0, 5.5   # through the main gate
        m = float(np.median(got)) if len(got) > 3 else None
        res[i] = (round(min(hi, max(lo, m if m else (lo + hi) / 2)) * 2) / 2 if m else round(lo + hi) / 2, 'estimated: campus map drawing, kept to %.1f-%.1f m' % (lo, hi) if m else 'estimated: usual width for this kind of road')
    for area, on in OUTLINES.items():
        for i in on: res[i] = (res[i][0], 'the tarmac is mapped as an outline')
    return res


def graph(W):
    """junction graph straight from the mapped lines: nodes where ways meet or end; edges [a, b, length, width, points, one way 0/1, [way numbers]]"""
    L = [(i, line(i)) for i in PUBLIC + CAMPUS + list(RESTRICTED)]; use = {}
    for i, p in L:
        for k, q in enumerate(p): use[q] = use.get(q, 0) + (1 if 0 < k < len(p) - 1 else .5)
    # a junction: more than two arms, or a place where the kind of road changes
    arms = {}
    for i, p in L:
        for k, q in enumerate(p):
            if k: arms.setdefault(q, []).append(i)
            if k < len(p) - 1: arms.setdefault(q, []).append(i)
    kind = lambda i: (WAYS[i]['t'].get('oneway') == 'yes', RESTRICTED.get(i, ''), W[i][0])
    node = {q for q, a in arms.items() if len(a) != 2 or kind(a[0]) != kind(a[1])}
    seg = []
    for i, p in L:
        cur = [p[0]]
        for q in p[1:]:
            cur.append(q)
            if q in node or q == p[-1]: seg.append([cur, [i]]); cur = [q]
    # join pieces that merely continue (two arms, same kind), keeping the direction of one-way roads
    done = False
    while not done:
        done = True; at = {}
        for s in seg: at.setdefault(s[0][0], []).append(s); at.setdefault(s[0][-1], []).append(s)
        for q, ss in at.items():
            if q in node or len(ss) != 2 or ss[0] is ss[1]: continue
            a, b = ss; one = kind(a[1][0])[0]
            if a[0][-1] != q: a, b = (b, a) if b[0][-1] == q else (a, b)
            pa = a[0] if a[0][-1] == q else a[0][::-1]; pb = b[0] if b[0][0] == q else b[0][::-1]
            if one and (a[0][-1] != q or b[0][0] != q): node.add(q); continue
            seg = [s for s in seg if s is not a and s is not b] + [[pa + pb[1:], a[1] + b[1]]]; done = False; break
    ids, nodes, edges = {}, [], []
    def nid(q):
        if q not in ids: ids[q] = len(nodes); nodes.append([q[0], q[1]])
        return ids[q]
    for p, src in sorted(seg, key=lambda s: (s[1][0], s[0][0])):
        edges.append([nid(p[0]), nid(p[-1]), round(seglen(p), 1), W[src[0]][0], [list(q) for q in p], 1 if WAYS[src[0]]['t'].get('oneway') == 'yes' else 0, sorted(set(src))])
    arms = {}
    for e in edges: arms[e[0]] = arms.get(e[0], 0) + 1; arms[e[1]] = arms.get(e[1], 0) + 1
    for e in edges:
        if e[5] and 1 in (arms[e[0]], arms[e[1]]): e[5] = 0   # a one-way road to a dead end (Penrose, way 526): cars must come back, so both ways
    for r in ROUNDS: roundabout(nodes, edges, r)
    return dict(nodes=nodes, edges=edges, rounds=[dict(id=r['id'], x=r['c'][0], z=r['c'][1], disc=r['disc'], island=r['island'], r=r['arm']) for r in ROUNDS])


def trim(p, c, r):
    """polyline p without its last part inside the circle (c, r); p ends in the circle"""
    k = len(p) - 1
    while k > 0 and math.dist(p[k - 1], c) < r: k -= 1
    if k == 0: raise ValueError('road lies inside the roundabout')
    a, b = p[k - 1], p[k]; lo, hi = 0., 1.
    for _ in range(40): m = (lo + hi) / 2; q = (a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m); lo, hi = (m, hi) if math.dist(q, c) > r else (lo, m)
    q = [round(a[0] + (b[0] - a[0]) * lo, 1), round(a[1] + (b[1] - a[1]) * lo, 1)]; return [list(v) for v in p[:k]] + ([q] if math.dist(q, p[k - 1]) > .2 else [])


def roundabout(nodes, edges, r):
    """replaces the crossing point of the roads by a one-way circle, clockwise seen from above, with an entry and an exit curve on each arm"""
    c, R = r['c'], r['drive']; at = [i for i, n in enumerate(nodes) if math.dist(n, c) < .3]; assert len(at) == 1, r; n0 = at[0]; arms = []
    for e in [e for e in edges if n0 in (e[0], e[1])]:
        assert e[0] != e[1] and not e[5]; back = e[0] == n0; p = trim(e[4][::-1] if back else e[4], c, r['arm']); q = p[-1]
        if not arms: nodes[n0] = list(q); k = n0
        else: nodes.append(list(q)); k = len(nodes) - 1
        e[4] = p[::-1] if back else p; e[2] = round(seglen(p), 1); e[0 if back else 1] = k; arms.append((math.atan2(q[1] - c[1], q[0] - c[0]), k, e[3], e[6]))
    arms.sort(); pt = lambda rad, a: (c[0] + rad * math.cos(a), c[1] + rad * math.sin(a)); f = math.radians(42); ring = []
    bez = lambda a, b, d: [[round(v, 2) for v in ((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * d[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * d[1])] for t in (0, .2, .4, .6, .8, 1)]
    def add(a, b, p, src): edges.append([a, b, round(seglen(p), 1), 4.0, p, 1, sorted(set(src))])
    for a, k, w, src in arms:
        A = nodes[k]; out, in_ = pt(R, a - f), pt(R, a + f); mid = pt(R / math.cos(f), a); ids = []
        for q in (out, in_): nodes.append([round(v, 2) for v in q]); ids.append(len(nodes) - 1)
        add(k, ids[1], bez(A, mid, in_), src); add(ids[0], k, bez(out, mid, A), src); ring += [(a - f, ids[0], src), (a + f, ids[1], src)]
    for (a, i, s1), (b, j, s2) in zip(ring, ring[1:] + ring[:1]):
        b = b if b > a else b + 2 * math.pi; n = max(2, math.ceil((b - a) * R / 1.2)); add(i, j, [[round(v, 2) for v in pt(R, a + (b - a) * k / n)] for k in range(n + 1)], s1 + s2)


# ---- everything a pedestrian can use out of doors
FOOT = ('footway', 'path', 'pedestrian', 'steps', 'cycleway')
def outdoors(w):
    t = w['t']; return w['c'] == 'H' and w['k'] in FOOT and t.get('indoor') != 'yes' and not t.get('tunnel') and not t.get('layer', '0').startswith('-') and t.get('level', '0') in ('0', '0;1', '-1;0', '') and len(w['p']) > 1
_outline = []
def set_outline(ring):
    """footpaths and car parks are taken only where they touch the campus (within 20 m)"""
    from shapely.geometry import Polygon
    _outline[:] = [Polygon(ring).buffer(20)]
def on_campus(p):
    from shapely.geometry import LineString
    return not _outline or LineString(p).intersects(_outline[0])
def foot_width(w):
    t = w['t']
    if w['i'] in FOOT_WIDTH: return FOOT_WIDTH[w['i']], 'measured on an aerial photograph'
    try: return float(t['width'].replace('m', '').strip()), 'mapped'
    except Exception: return ({'pedestrian': 3.0, 'cycleway': 2.5, 'steps': 1.8}.get(w['k'], 2.0), 'estimated')


# ---- walls, fences, hedges: exactly where they are mapped, open only where a mapped road or path really passes through
BARRIERS = ('wall', 'fence', 'hedge', 'retaining_wall', 'guard_rail')
NOT_HERE = (49, 652)   # the tennis fence, drawn with the courts; a neighbouring field
# Phase 4E: the hedge between car park 12 and the way out stands 0.8 m nearer the car park than mapped. On the mapped line the lane is 3.2 m wide between the hedge and
# the tennis fence, yet the shuttle and about 2,150 vehicles a day leave here (Green Travel Plan, count of May 2024). The 0.8 m is estimated.
EASED = {50: (-.56, -.56)}
UNDER = (713,)   # Phase 5B: this path passes below the campus road, which is mapped as a bridge: it opens no railing on the deck
def openings(b):
    """[x, z, clear width, what passes, gate or '', way number] for every mapped way through this barrier"""
    from shapely.geometry import LineString
    W = widths_used; line = LineString(b['p']); out = []; road = set(PUBLIC + CAMPUS + list(RESTRICTED))
    for w in WAYS:
        if w['c'] != 'H' or w['t'].get('indoor') == 'yes' or 'layer' in w['t'] or 'bridge' in w['t'] or w['i'] in OUTLINES or (w['i'] in UNDER and b['i'] in (868, 869)): continue
        if w['p'][0] == w['p'][-1] and w['k'] in FOOT: continue                       # an open area beside the barrier, not a way through it
        if w['k'] not in FOOT and w['i'] not in road: continue
        x = line.intersection(LineString(w['p']))
        for g in getattr(x, 'geoms', [x]):
            if g.is_empty: continue
            q = g.centroid; gate = next((n for n in POINTS if n['k'] in ('gate', 'lift_gate', 'swing_gate', 'cycle_barrier') and math.hypot(n['x'] - q.x, n['z'] - q.y) < .7), None)
            wide = W[w['i']][0] + .6 if w['i'] in road else max(foot_width(w)[0], 1.5) + .3
            if all(math.hypot(o[0] - q.x, o[1] - q.y) > 1 for o in out): out.append([round(q.x, 1), round(q.y, 1), round(wide, 1), 'road' if w['i'] in road else 'path', (gate['k'] + (', locked' if gate['t'].get('locked') == 'yes' or gate['t'].get('access') == 'no' else ', private' if gate['t'].get('access') == 'private' else '')) if gate else '', w['i']])
    return out


def barriers():
    """every mapped barrier on or beside the campus with its openings cut out: [dict(i, k, t, d, p=mapped line, parts, open)]"""
    from shapely.geometry import LineString, Point
    from shapely.ops import unary_union
    res = []
    for b in WAYS:
        if b['i'] in EASED: b = dict(b, p=[(x + EASED[b['i']][0], z + EASED[b['i']][1]) for x, z in b['p']])
        if b['c'] != 'B' or b['k'] not in BARRIERS or b['i'] in NOT_HERE or seglen(b['p']) < 1: continue
        if not any(-430 < x < 640 and -475 < z < 345 for x, z in b['p']): continue
        o = openings(b); g = LineString(b['p'])
        if o: g = g.difference(unary_union([Point(q[0], q[1]).buffer(q[2] / 2) for q in o]))
        res.append(dict(i=b['i'], k=b['k'], t=b['t'], d=b['d'], p=b['p'], open=o, parts=[[(round(x, 1), round(z, 1)) for x, z in h.coords] for h in getattr(g, 'geoms', [g]) if h.length > .8]))
    return res


widths_used = {}
def paint(cls, to_grid, cell, bcells, nearest_from, is_road):
    """replaces the traced carriageway (3) and footpaths (7) in the class raster; returns the widths used and a short report"""
    import cv2
    from shapely.geometry import LineString, Point, Polygon
    from shapely.ops import unary_union
    W = widths(is_road); widths_used.update(W)
    def mask(geom):
        m = np.zeros(cls.shape, np.uint8)
        for g in getattr(geom, 'geoms', [geom]):
            if g.is_empty or g.geom_type != 'Polygon': continue
            f = lambda r: np.round(np.array([to_grid(x, z) for x, z in r.coords]) * 16).astype(np.int32)
            cv2.fillPoly(m, [f(g.exterior)] + [f(h) for h in g.interiors], 1, cv2.LINE_8, 4)
        return m > 0
    import junction as JN
    junction = JN.shape(unary_union([LineString(line(i)).buffer(W[i][0] / 2) for i in JN.WAYS]))
    road = unary_union([junction] + [LineString(line(i)).buffer(W[i][0] / 2, cap_style=2 if i in (302,) else 1) for i in W if i not in JN.WAYS] + [Polygon(WAYS[i]['p']).buffer(.3) for i in list(OUTLINES) + PARKING + GRAVEL if on_campus(WAYS[i]['p'])]
                       + [Point(r['c']).buffer(r['kerb']) for r in ROUNDS] + [Polygon(WAYS[i]['p']).buffer(.3) for i in OPEN_TARMAC])
    road = road.buffer(1.5).buffer(-1.5)                      # rounded inside corners at junctions, no slivers between a road and its bays
    road = road.difference(unary_union([LineString(p).buffer(.85, cap_style=2) for b in barriers() for p in b['parts']]))   # a road never runs under a mapped wall, fence or hedge
    B = side_bands(); band = unary_union([LineString([u, v]).buffer(SIDE, cap_style=3) for u, v, _, _ in B]); roads_kept = unary_union([LineString(line(i)).buffer(min(W[i][0] / 2, max(2.2, half_least(i))) if half_least(i) > 2 else min(W[i][0] / 2, 1.9)) for i in W])
    band = band.buffer(.15).buffer(-.15).difference(roads_kept); band = unary_union([g for g in getattr(band, 'geoms', [band]) if g.area > 7]); road = road.difference(band); road = road.buffer(-.35).buffer(.35)
    side_length[0] = round(sum(math.dist(u, v) for u, v, _, _ in B))
    island = Polygon(WAYS[GATE_ISLAND]['p']).buffer(.15); road = road.difference(island)
    old = cls == 3; old7 = cls == 7; new = mask(road) & (bcells == 0); hit = mask(road) & (bcells > 0)
    nearest_from(old | old7, (1, 2, 5))
    verge = np.zeros(cls.shape, bool)
    for v in VERGES: verge |= mask(Polygon(v))
    cls[verge & (cls == 5) & (bcells == 0)] = 1
    foot = np.zeros(cls.shape, bool); area = np.zeros(cls.shape, bool)
    for w in WAYS:
        if not outdoors(w) or not on_campus(w['p']): continue
        if w['k'] == 'pedestrian' and w['p'][0] == w['p'][-1] and len(w['p']) > 3: area |= mask(Polygon(w['p']).buffer(0)); continue
        foot |= mask(LineString(foot_line(w['i'])).buffer(max(foot_width(w)[0], 1.8) / 2))
    cls[area & (bcells == 0) & np.isin(cls, (1, 2))] = 5
    cls[foot & (bcells == 0) & np.isin(cls, (0, 1, 2))] = 7
    edge_ = mask(unary_union([LineString(p).buffer(.3, cap_style=2) for b in barriers() for p in b['parts']])); new &= ~edge_   # the cells a wall itself stands on
    cls[new] = 3; cls[mask(island)] = 5; cls[mask(band) & (bcells == 0) & ~new & ~edge_] = 7; print('footways beside roads: %d m kept clear of the carriageway' % side_length[0])
    k = cell * cell
    print('mapped roads: %.0f m2 of carriageway (%.0f m2 before), %.0f m2 the same, %.0f m2 of road over buildings left out' % (new.sum() * k, old.sum() * k, (new & old).sum() * k, hit.sum() * k))
    return W


def a30():
    """centre line of Egham Hill for the passing traffic: the middle of the two carriageways near the crossroads, then the single road"""
    from shapely.geometry import LineString, Point
    out = []; two = LineString(WAYS[434]['p'] + WAYS[115]['p'][1:])
    for q in WAYS[114]['p'][::-1]: n = two.interpolate(two.project(Point(q))); out.append((round((q[0] + n.x) / 2, 1), round((q[1] + n.y) / 2, 1)))
    for i in (435, 446, 445, 444, 443, 28, 714):
        p = clip(WAYS[i]); p = p if math.dist(p[0], out[-1]) < math.dist(p[-1], out[-1]) else p[::-1]; out += [q for q in p if math.dist(q, out[-1]) > .3]
    return [list(q) for q in out]


def centre_dashes(seen):
    """seen: centre-line dashes read from the campus video in the original project [(x, z)]. The same roads get them again, on the true centre line."""
    from shapely.geometry import LineString, Point
    out = []
    for i in PUBLIC + CAMPUS:
        t = WAYS[i]['t']
        if t.get('oneway') == 'yes' or t.get('service') == 'parking_aisle' or widths_used[i][0] < 5: continue
        g = LineString(line(i)); near = [g.project(Point(q)) for q in seen if g.distance(Point(q)) < 6 and 1 < g.project(Point(q)) < g.length - 1]
        cover = len({int(s // 8) for s in near}) / max(1, g.length / 8)
        if cover < .35: continue
        for s in np.arange(5, g.length - 4, 6):
            if min(abs(s - v) for v in near) > 14: continue
            if any(math.dist(r['c'], g.interpolate(s).coords[0]) < r['arm'] for r in ROUNDS): continue
            a, b = g.interpolate(s - .6), g.interpolate(s + .6); m = g.interpolate(s); out.append([round(m.x, 2), round(m.y, 2), round(math.atan2(b.x - a.x, b.y - a.y), 4)])
    return out


def foot_graph():
    use, L = {}, [w for w in WAYS if outdoors(w) and on_campus(w['p']) and all(-640 < x < 740 and -640 < z < 400 for x, z in w['p'])]
    for w in L:
        for k, q in enumerate(foot_line(w['i'])): use[q] = use.get(q, 0) + (2 if k in (0, len(foot_line(w['i'])) - 1) else 1)
    ids, nodes, edges = {}, [], []
    def nid(q):
        if q not in ids: ids[q] = len(nodes); nodes.append([q[0], q[1]])
        return ids[q]
    for w in L:
        p = foot_line(w['i']); cur = [p[0]]
        for k, q in enumerate(p[1:], 1):
            cur.append(q)
            if use[q] > 1 or k == len(p) - 1:
                if seglen(cur) > .3: edges.append([nid(cur[0]), nid(cur[-1]), round(seglen(cur), 1), foot_width(w)[0], [list(v) for v in cur], w['k'], w['i']])
                cur = [q]
    return dict(nodes=nodes, edges=edges)

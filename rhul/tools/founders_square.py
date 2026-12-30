"""Phase 5C: Founder's Square and the front of the Emily Wilding Davison Building. The plan is worked out in one frame that follows the square's own edges:
u = (x + z) / sqrt 2 (towards the south-east), v = (x - z) / sqrt 2 (towards the library).

What each part rests on
  square outline, wide steps, switchback ramp, side stairs, handrails   OpenStreetMap ways 454, 459, 230, 312, 315, 317, 473-476
  twelve steps with a ramp running through them from the top right corner to the left halfway down and back to the bottom right corner; no handrail on the ramp;
  bench seats on three sides, tiered stone seats on the north side      AccessAble route guide, Sports Centre to Founder's Square (text and photographs 1-6, 10-12)
  picnic tables, wall benches, lawn round the cedar                     2025 aerial photograph (Esri World Imagery), laid over the mapped outline
  levels                                                                Environment Agency 1 m ground survey 2022
The treads (0.5 m) and the width of the ramp (2.5 m) are read from the mapped handrails: those beside the lower and upper steps are each 2.5 m long over six steps and stand 5.0 m
apart, which leaves two 2.5 m widths of ramp; twelve treads and two ramp widths make up the 11.0 m between the foot and the head of the flight."""
import math
import numpy as np
R2 = math.sqrt(.5)
W = lambda u, v: [round((u + v) * R2, 2), round((u - v) * R2, 2)]
U = lambda x, z: ((x + z) * R2, (x - z) * R2)
rect = lambda u0, u1, v0, v1: [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)]
FLIGHT = dict(u0=-115.8, u1=-88.7, vb=-6.6, vt=4.4, n=12, tread=.5, ramp=2.5, ua=-114.4, ub=-92.6)   # ua..ub: the length over which each leg of the ramp climbs half the height
TIERS = dict(uf=-137.2, ub=-143.3, v0=-34.9, v1=-16.1, n=4, stairs=[[-37.4, -34.9], [-16.1, -13.6]])
SLAB = [[-137.2, -101.7, -37.7, -13.8], [-116.0, -101.7, -13.8, -6.6], [-116.2, -101.7, -45.5, -37.7]]   # stone paving
FOOT = [-101.7, -88.7, -9.6, -6.6]                                                                    # bound gravel at the foot of the steps, level with the square
LAWN = [[-79.8, -61.6], [-65.0, -48.2], [-66.0, -46.6], [-83.0, -29.2], [-84.8, -29.4], [-97.2, -43.4]]
FRONT = [[-78.6, -85.0], [-61.5, -67.8], [-59.5, -70.5], [-66.0, -77.4], [-62.0, -79.3], [-73.0, -91.0]]   # under and before the glazed front
CEDAR = (-84.3, -50.8)
# tables: read off the aerial photograph; [x, z, direction]
A = math.pi / 4
TABLES = [[x, z, round(-A, 3)] for x, z in ((-119.2, -72.6), (-117.4, -74.4), (-114.2, -77.5), (-112.1, -79.6), (-109.2, -82.3), (-107.5, -83.6), (-110.8, -73.3), (-108.6, -75.6))] + \
         [[x, z, round(a, 3)] for x, z, a in ((-59.7, -79.3, 1.0), (-57.2, -77.7, 1.0), (-55.6, -74.4, .3), (-54.9, -71.9, .3), (-52.4, -69.2, .5), (-51.4, -66.7, .5))] + [[-92.4, -101.4, 0.0], [-90.4, -101.2, 0.0]]
PLATFORMS = [-13.9, -22.0, -29.9, -37.5]    # centres along the south-east edge of the square (v)
SEATWALL = [dict(v=-37.7, s=1, u0=-134.6, u1=-117.4, w0=-137.2, w1=-116.2), dict(v=-13.8, s=-1, u0=-132.4, u1=-118.4, w0=-137.2, w1=-116.0)]
BINS = [[-80.0, -65.4], [-91.9, -74.6], [-110.6, -57.3]]


def zone():
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    return unary_union([Polygon(rect(*r)) for r in SLAB + [FOOT]] + [Polygon(rect(FLIGHT['u0'], FLIGHT['u1'], FLIGHT['vb'], FLIGHT['vt'])), Polygon(rect(TIERS['ub'], TIERS['uf'], -37.4, -13.6))])


def paint(cls, fill):
    """ground kinds: 5 stone paving, 7 bound gravel, 1 lawn. Roads are never touched"""
    ok = lambda m: m & (cls != 3) & (cls != 0)
    cls[ok(fill([[-104.9, -39.6], [-76.6, -67.1], [-67.9, -58.4], [-58.7, -48.6], [-60.5, -44.6], [-79.4, -25.8], [-90.4, -26.4]]))] = 7
    # the paths round the square are buff bound gravel (photographs 5, 10 and 12; aerial photograph): along Founder's, behind the tiers, and beside the planting
    import road_network as RN; from shapely.geometry import LineString
    for i, w in ((242, 5.6), (237, 4.6), (314, 5.0), (244, 5.0), (246, 5.0)): m = fill([list(q) for q in LineString(RN.WAYS[i]['p']).buffer(w / 2, cap_style=2).exterior.coords]); cls[m & (cls == 5)] = 7
    m = fill(rect(-150.0, -116.3, -49.0, -37.9)) | fill(rect(-150.0, -143.4, -37.9, -13.0)); cls[m & (cls == 5)] = 7
    m = fill([list(q) for q in RN.WAYS[524]['p']]) | fill(FRONT); cls[ok(m)] = 5
    cls[ok(fill(LAWN))] = 1
    for r in SLAB: cls[ok(fill(rect(*r)))] = 5
    cls[ok(fill(rect(FLIGHT['u0'], FLIGHT['u1'], FLIGHT['vb'], FLIGHT['vt'])))] = 5


def trees(T):   # the lawn holds one large cedar (photographs, aerial photograph), not the two smaller trees read from the campus map
    return [t for t in T if not (math.dist(t[:2], (-90.5, -45.5)) < 1 or math.dist(t[:2], (-84.5, -44.5)) < 1)]


def config(DTM, DSM, X0, Z0):
    lift = lambda u, v, A=DTM: float(A[int(W(u, v)[1] - Z0), int(W(u, v)[0] - X0)])
    q = [(u, v, lift(u, v)) for u in np.arange(-134, -103, 1.0) for v in np.arange(-35, -17, 1.0)] + [(u, v, lift(u, v)) for u in np.arange(-114, -103, 1.0) for v in np.arange(-44, -10, 1.0)]
    M = np.array(q); c, *_ = np.linalg.lstsq(np.c_[np.ones(len(M)), M[:, 0] + 118, M[:, 1] + 25], M[:, 2], rcond=None); res = M[:, 2] - (c[0] + c[1] * (M[:, 0] + 118) + c[2] * (M[:, 1] + 25))
    top = float(np.median([lift(u, v) for u in np.arange(-114, -93, 1.0) for v in np.arange(6, 9, 1.0)])); head = float(np.median([lift(u, v) for u in (-145, -146) for v in np.arange(-34, -17, 1.0)]))
    i, j = int(CEDAR[0] - X0), int(CEDAR[1] - Z0); h = float((DSM - DTM)[j - 3:j + 4, i - 3:i + 4].max())
    s = c[0] + c[1] * (-102 + 118) + c[2] * (-6.6 + 25)
    return dict(plane=[round(float(c[0]), 3), round(float(c[1]), 5), round(float(c[2]), 5), 118, 25], plane_error_m=round(float(np.abs(res).max()), 3), plane_error_median_m=round(float(np.median(np.abs(res))), 3), top=round(top, 2), head=round(head, 2), flight=FLIGHT, tiers=TIERS, slab=SLAB, foot=FOOT, tables=TABLES, platforms=PLATFORMS, seatwalls=SEATWALL, bins=BINS, cedar=[*CEDAR, round(h, 1)],
                steps_m=round(top - float(s), 2), basis="OpenStreetMap plan, AccessAble route guide and photographs, 2025 aerial photograph, 2022 ground survey (tools/founders_square.py)"), h


def apply(out, DTM, DSM, X0, Z0, C):
    from shapely.geometry import Point
    Z = zone().buffer(1.6); F = out['furniture']; keep = lambda k, near: F.__setitem__(k, [q for q in F[k] if not near(q)])
    sq, h = config(DTM, DSM, X0, Z0); out['square'] = sq; n = {k: len(F[k]) for k in ('benches', 'bins', 'picnic')}
    keep('benches', lambda q: any(math.dist(q[:2], p) < 1.6 for p in ((-81.5, -61.4), (-87.6, -55.9), (-92.8, -50.5), (-97.9, -45.4))))   # the four mapped along the south-east edge: drawn as the long platform benches
    keep('bins', lambda q: Z.contains(Point(q[:2])) or any(math.dist(q[:2], p) < 1 for p in ((-81.1, -58.8), (-69.6, -54.3), (-108.6, -53.0), (-89.6, -71.5))))
    keep('picnic', lambda q: any(math.dist(q[:2], t[:2]) < 4 for t in TABLES))
    out['campus_trees'] = [t for t in out['campus_trees'] if math.dist(t[:2], CEDAR) > 6] + [[*CEDAR, round(min(max(h, 12), 26), 1), 'cedar']]
    for s in out['steps']:
        if s['way'] == 317: s.update(p=[W(-137.2, -36.15), W(-143.3, -36.15)], w=2.2, h=0, side='left', g=.508, tactile=1, count=12)
        if s['way'] == 315: s.update(p=[W(-137.2, -14.85), W(-143.3, -14.85)], w=2.2, h=1, g=.508, tactile=1, count=12)
    # the pale concrete wall round the planting beside the steps (photographs 10 and 12): the part along the flight is the side wall of the flight itself
    # stone slabs on the library's side (photographs 7 to 9): the mapped open area round it, less the building, in pieces of 1.5 m
    import road_network as RN; from shapely.geometry import Polygon, box; from shapely.affinity import rotate
    b = next(b for b in C['buildings'] if b['id'] == 'davison'); wd = next(b for b in C['buildings'] if b['id'] == 'windsor'); area = Polygon(RN.WAYS[524]['p']).buffer(0).union(Polygon(rect(-116.0, -88.7, 4.3, 7.5))).difference(Polygon(rect(FLIGHT['u0'], FLIGHT['u1'], FLIGHT['vb'], FLIGHT['vt'] - .02)))
    bar = next(p for p in b['parts'] if p['name'] == 'bar')['o']; front = Polygon([(-65.0, -76.4), (-75.7, -87.9), (-72.6, -90.8), (-61.9, -79.3)]); area = area.union(front).union(Polygon(FRONT).difference(Polygon(rect(FLIGHT['u0'], FLIGHT['u1'], FLIGHT['vb'], FLIGHT['vt'] - .02)))).difference(Polygon(b['o']).buffer(-.3).difference(front.union(Polygon(FRONT)))).difference(Polygon(wd['o'])); area = max(getattr(area, 'geoms', [area]), key=lambda g: g.area); cells = []
    for u in np.arange(-150, -60, 1.5):
        for v in np.arange(-10, 60, 1.5):
            g = area.intersection(Polygon(rect(u, u + 1.5, v, v + 1.5)))
            for h_ in getattr(g, 'geoms', [g]):
                if h_.geom_type == 'Polygon' and h_.area > .02:
                    from shapely.ops import triangulate
                    if h_.convex_hull.area - h_.area < 1e-3: cells.append([[round(x, 2), round(z, 2)] for x, z in list(h_.exterior.coords)[:-1]])
                    else: cells += [[[round(x, 2), round(z, 2)] for x, z in list(t.exterior.coords)[:-1]] for t in triangulate(h_) if h_.contains(t.representative_point())]
    sq['terrace'] = cells
    pale = []; rest = []
    for p in out['retaining']:
        if any(math.dist(q, (-86.7, -77.2)) < .3 for q in p): a = next(i for i, q in enumerate(p) if math.dist(q, (-86.7, -77.2)) < .3); b = next(i for i, q in enumerate(p) if math.dist(q, (-78.3, -86.1)) < .3); pale += [p[:a + 1], p[b:-2] + [[-82.3, -95.0]]]   # ends short of the two steps to the Windsor Building
        else: rest.append(p)
    out['retaining'] = rest; sq['pale'] = pale
    out['steps'] = [s for s in out['steps'] if s['way'] not in (230, 459, 471)]   # both ends of the wide flight, drawn whole by js/square.js; 471: the rear steps, drawn with their door
    print('square: plane', sq['plane'], 'largest error', sq['plane_error_m'], 'rise', sq['steps_m'], 'furniture before', n, 'after', {k: len(F[k]) for k in n}, 'cedar', h)


def obstacles(sq):
    """seats, tables, bins and walls of the square, as shapes: nobody walks along or through them"""
    from shapely.geometry import LineString, Point
    r = [LineString([W(-101.7, v - 2.5), W(-101.7, v + 2.5)]).buffer(.75) for v in sq['platforms']] + [Point(t[:2]).buffer(.85) for t in sq['tables']] + [Point(b).buffer(.45) for b in sq['bins']]
    r += [LineString([W(q['w0'], q['v']), W(q['w1'], q['v'])]).buffer(.55) for q in sq['seatwalls']] + [LineString(p).buffer(.25) for p in sq['pale'] if len(p) > 1] + [Point(-80.9, -100.2).buffer(.6)]   # the last: rails of the Windsor Building's steps
    t = sq['tiers']; return r + [LineString([W((t['ub'] + t['uf']) / 2, t['v0'] + .4), W((t['ub'] + t['uf']) / 2, t['v1'] - .4)]).buffer(3)]

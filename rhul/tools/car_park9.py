"""Car Park 9 (Gowar): five strips of surface parking behind Gowar, three of them at ground level under the building's overhang.

Position   OpenStreetMap relation 20173407 "Car Park 9 (Gowar)", ref_name CP9, 7 February 2026, orientation perpendicular; strips 65, 66 and 67 are
           tagged covered=colonnade. Agrees with the university's car park map (9591-estates-car-park-map.pdf) to about 2.5 m, which is how far that drawing can be read.
Look       AccessAble's photographs: open to the road, concrete floor and piers, blockwork at the back, white bay lines, yellow Blue Badge bays with hatching.
Blue Badge four bays of about 4.0 x 5.0 m (AccessAble). The strip where the university's map puts its symbol is 15.7 m long: four such bays.
Bays       NO source gives the number of ordinary bays. Lines at 2.5 m, two bays between piers as photographed, are ILLUSTRATIVE.
"""
import math
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

COVERED = {  # way: (front line, facing the road; back line)
    '65': ([(165.2, 126.7), (176.4, 137.7)], [(159.7, 131.4), (171.2, 142.9)]),
    '67': ([(177.9, 141.1), (187.2, 138.7), (192.1, 138.4), (196.0, 138.7), (211.8, 142.9)], [(179.0, 145.0), (188.3, 142.6), (192.0, 142.5), (195.4, 142.7), (210.6, 146.7)]),
    '66': ([(225.3, 149.2), (267.5, 176.7)], [(222.9, 152.6), (265.4, 180.1)])}
OPEN = {'68': [(270.8, 189.5), (277.3, 184.6), (280.1, 188.3), (272.8, 194.1), (269.9, 190.1)]}
# way 1428194664, north of the building: parking on OpenStreetMap, a small grey structure on the university's map, open ground in the 2023 laser survey.
# Laid as hard standing without bays until that is settled.
DISPUTED = [(151.9, 118.4), (156.0, 115.4), (165.7, 126.2), (161.5, 129.8)]
CLEAR = 2.7   # m from the ground at the front to the soffit: estimated from the cars in the photographs


def out_dir(a, b):   # to the left of the direction of travel along the front (towards the road)
    l = math.dist(a, b); return ((b[1] - a[1]) / l, -(b[0] - a[0]) / l)


def shift(line, d):
    r = []
    for i, p in enumerate(line):
        n = [out_dir(a, b) for a, b in zip(line, line[1:])][max(0, i - 1):i + 1]; x, z = sum(q[0] for q in n) / len(n), sum(q[1] for q in n) / len(n); l = math.hypot(x, z); r.append((p[0] + x / l * d, p[1] + z / l * d))
    return r


def undercroft(ring, height_at):
    """what is cut out of the building: [dict(way, o, soffit, cut=[[edge, t0, t1]], walls=[[x0, z0, x1, z1]])]"""
    B = Polygon(ring); res = []; used = None
    for k, (f, b) in COVERED.items():
        U = Polygon(shift(f, 4.2) + b[::-1]).buffer(0).intersection(B)
        if used is not None: U = U.difference(used.buffer(.02))
        U = max(getattr(U, 'geoms', [U]), key=lambda g: g.area).buffer(-.25, join_style=2).buffer(.25, join_style=2).intersection(B); U = max(getattr(U, 'geoms', [U]), key=lambda g: g.area).simplify(.08)
        used = U if used is None else unary_union([used, U]); o = [(round(x, 2), round(z, 2)) for x, z in list(U.exterior.coords)[:-1]]; near = U.buffer(.12); cut = []
        for i, (p, q) in enumerate(zip(ring, ring[1:] + ring[:1])):
            L = math.dist(p, q)
            if L < .05: continue
            g = LineString([p, q]).intersection(near)
            for s in getattr(g, 'geoms', [g]):
                if s.geom_type == 'LineString' and s.length > .3: t = sorted(LineString([p, q]).project(Point(c)) / L for c in (s.coords[0], s.coords[-1])); cut.append([i, round(max(0, t[0]), 3), round(min(1, t[1]), 3)])
        walls = []
        for p, q in zip(o, o[1:] + o[:1]):
            m = Point((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            if B.exterior.distance(m) > .2: walls.append([*p, *q])
        g = [height_at(*Point(p).coords[0]) for p in shift(f, 3.4)]
        res.append(dict(way=int('14281946' + k), o=[list(p) for p in o], ground=[round(min(g), 2), round(max(g), 2)], soffit=round(max(g) + CLEAR, 2), cut=cut, walls=walls))
    return res


def tarmac(ring):
    """everything a car may use: the strips, and the way in from the road in front of them"""
    s = [Polygon(shift(f, 5.6) + b[::-1]).buffer(0) for f, b in COVERED.values()]
    o = Polygon(OPEN['68']).buffer(0); return s + [o, LineString(OPEN['68'][:2]).buffer(1.6, cap_style=2)]


def rear_edges(ring, road):
    """edges of the building that face the access road (pale render in AccessAble's photographs)"""
    r = LineString(road); return [i for i, (p, q) in enumerate(zip(ring, ring[1:] + ring[:1])) if max(r.distance(Point(p)), r.distance(Point(q))) < 9.5]


def layout():
    """[bays lines x, z, heading, colour], piers, Blue Badge symbols, hatching, signs: for data/environment.json"""
    lines, piers, sym, hatch, plates = [], [], [], [], []
    along = lambda line, s: LineString(line).interpolate(s).coords[0]
    def frame(line, s):
        a, b = along(line, max(0, s - .4)), along(line, min(LineString(line).length, s + .4)); n = out_dir(a, b); return along(line, s), ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)), (-n[0], -n[1])
    f = COVERED['65'][0]; L = LineString(f).length; w = L / 4
    for k in range(4):
        for s in ((k * w, k * w + w - 1.15) if k == 0 else (k * w + .02, k * w + w - 1.15)):
            p, u, n = frame(f, s); lines.append([round(p[0] + n[0] * 2.6, 2), round(p[1] + n[1] * 2.6, 2), round(math.atan2(n[0], n[1]), 3), 5.0, 'y'])
        s0, s1 = k * w + w - 1.15, k * w + w
        for j in range(3):   # hatched strip beside each bay
            a, u, n = frame(f, s0); d = .4 + j * 1.6; hatch.append([round(v, 2) for v in (a[0] + n[0] * d, a[1] + n[1] * d, a[0] + u[0] * 1.15 + n[0] * (d + 1.2), a[1] + u[1] * 1.15 + n[1] * (d + 1.2))])
        p, u, n = frame(f, k * w + (w - 1.15) / 2 + (.35 if k == 0 else 0)); sym.append([round(p[0] + n[0] * 1.5, 2), round(p[1] + n[1] * 1.5, 2), round(math.atan2(n[0], n[1]), 3)]); plates.append([round(p[0] + n[0] * 5.6, 2), round(p[1] + n[1] * 5.6, 2), round(math.atan2(-n[0], -n[1]), 3)])
    for k in (1, 2, 3, 4): p, u, n = frame(f, min(L - .3, max(.3, k * w))); piers.append([round(p[0] + n[0] * .35, 2), round(p[1] + n[1] * .35, 2), round(math.atan2(u[0], u[1]), 3)])
    for way, start in (('67', 9.8), ('66', .4)):   # the first metres of 67 turn the corner to the Blue Badge bays
        f = COVERED[way][0]; L = LineString(f).length - start; m = max(1, round(L / 5.6)); g = L / m
        for k in range(m + 1):
            if way == '66' and k == 0: p, u, n = frame(f, start + .5 * g); lines.append([round(p[0] + n[0] * 2.1, 2), round(p[1] + n[1] * 2.1, 2), round(math.atan2(n[0], n[1]), 3), 3.8, 'w']); continue   # the side wall stands here
            p, u, n = frame(f, start + min(L - .35, max(.35, k * g))); piers.append([round(p[0] + n[0] * .35, 2), round(p[1] + n[1] * .35, 2), round(math.atan2(u[0], u[1]), 3)])
            if k < m: p, u, n = frame(f, start + (k + .5) * g); lines.append([round(p[0] + n[0] * 2.1, 2), round(p[1] + n[1] * 2.1, 2), round(math.atan2(n[0], n[1]), 3), 3.8, 'w'])
    a, b, c, d = OPEN['68'][0], OPEN['68'][1], OPEN['68'][2], OPEN['68'][3]; L = math.dist(a, b); m = int(L // 2.5)
    for k in range(m + 1): p, u, n = frame([a, b], (L - m * 2.5) / 2 + k * 2.5 if m else L / 2); lines.append([round(p[0] + n[0] * 2.2, 2), round(p[1] + n[1] * 2.2, 2), round(math.atan2(n[0], n[1]), 3), 4.2, 'w'])
    return dict(lines=lines, piers=piers, symbols=sym, hatch=hatch, plates=plates)

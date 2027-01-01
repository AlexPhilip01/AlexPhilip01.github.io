"""Buildings against buildings, roads, footways and doors, by their true outlines (not bounding boxes).
usage: python3 overlaps.py [path to rhul/]   needs shapely"""
import json, sys, itertools
from shapely.geometry import Polygon, LineString, Point
from shapely.validation import make_valid
R = (sys.argv[1] if len(sys.argv) > 1 else __file__.rsplit('/tools/', 1)[0]).rstrip('/')
C = json.load(open(R + '/data/campus.json')); B = []
for b in C['buildings']:
    for q in b.get('parts') or [b]:
        o = q.get('o') or b['o']; B.append((b['id'], q.get('name') or b.get('name') or '(service building)', make_valid(Polygon(o, q.get('h') or [])), q.get('base', 0) or 0, make_valid(Polygon(b['o'], b.get('h') or []))))
whole = {}
for i, n, p, base, w in B: whole.setdefault(i, (b_n := next((x.get('name') for x in C['buildings'] if x['id'] == i), None) or n, w))
F = C['founders']; ax, az = F['axis']; cx, cz = F['centre']; courts = []   # Founder's stands round two courtyards, which its outline takes in
for k in (-.5, .5):
    q = [cx + ax * F['quad_spacing'] * k, cz + az * F['quad_spacing'] * k]; courts.append(Polygon([(q[0] + ax * u * 25.5 - az * v * 38, q[1] + az * u * 25.5 + ax * v * 38) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
f = next(i for i, (n, _) in whole.items() if n.startswith("Founder's Building")); whole[f] = (whole[f][0], whole[f][1].difference(courts[0]).difference(courts[1]))
print('buildings', len(whole), 'parts', len(B)); bad = 0
print('\nseparate buildings whose outlines share ground (m2, depth m):')
for (i, (n, p)), (j, (m, q)) in itertools.combinations(whole.items(), 2):
    if p.distance(q) > 0: continue
    s = p.intersection(q); a = s.area
    if a > .5: d = a / max(s.length / 2, .1); bad += 1; print('  %-32s %-32s %6.1f  %4.2f' % (n[:32], m[:32], a, d))
touch = sum(1 for (i, (n, p)), (j, (m, q)) in itertools.combinations(whole.items(), 2) if p.distance(q) < .05 and p.intersection(q).area <= .5)
print('  pairs', bad, '; pairs that only touch (joined walls):', touch)
print('\nroad surface inside a building (m2; Founder\'s has real archways for its courts):'); E = C['roads']['edges'] if isinstance(C['roads'], dict) else C['roads']; n = 0
for e in E:
    if len(e[4]) < 2: continue
    r = LineString(e[4]).buffer(1.6)   # a lane that a car needs, whatever the full width
    for i, (nm, p) in whole.items():
        a = r.intersection(p).area
        if a > .5: n += 1; print('  %-32s %5.1f  near %s' % (nm[:32], a, [round(v) for v in r.intersection(p).centroid.coords[0]]))
print('  places', n)
sw = C.get('sidewalks') or []; n = 0
for l in sw:
    for i, (nm, p) in whole.items():
        L = LineString(l).intersection(p).length
        if L > .3: n += 1; print('  footway through', nm, round(L, 1), 'm')
print('\nfootways beside roads through a building:', n, 'of', len(sw), 'lengths,', round(sum(LineString(l).length for l in sw)), 'm')

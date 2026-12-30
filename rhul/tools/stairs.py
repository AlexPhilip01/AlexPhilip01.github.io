"""What is known about each outdoor flight of steps: count, handrails and surface from OpenStreetMap, corrected by the AccessAble surveys. Used by build_environment.py; js/stairs.js builds them."""
import json, math, os
from shapely.geometry import LineString, Point, Polygon
HERE = os.path.dirname(os.path.abspath(__file__)); AA = 'AccessAble guide: '
# surveys that describe a flight on the map: (point near it) -> facts
SURVEY = [((215.5, -23.4), dict(count=8, h=1, w=3.6, centre=1, tactile=1, basis=AA + 'The Hub (8 steps in front of the entrance, 11 to 17 cm, handrails, tactile paving)')),
          ((-83.3, -97.0), dict(count=2, h=1, w=3.0, tactile=1, basis=AA + 'Windsor Building (2 steps, handrails both sides running past the first and last step, tactile paving)')),
          ((287.3, -46.6), dict(count=5, h=0, centre=1, w=2.4, tactile=1, basis=AA + 'Butler (5 steps right of the entrance, 18 cm or more, handrail in the centre, tactile paving)'))]
FOOTBRIDGE = {25, 30, 89}   # drawn with the footbridge
TWIN = {724,                # the second line of a pair a stride apart: one wide flight
        142}                # the court stairs of the South Quadrangle, drawn with the building
def enrich(steps, RN, buildings):
    W = [w for w in RN.WAYS if w['k'] == 'steps']; out = []; B = [(b.get('name') or 'Building ' + b['id'], Polygon(b['o']).buffer(0)) for b in buildings]; F = next(p for b, (n, p) in zip(buildings, B) if b['id'] == 'B25')
    for s in steps:
        L = LineString(s['p']); m = L.interpolate(.5, normalized=True); w = min(W, key=lambda w: m.distance(LineString(w['p']).interpolate(.5, normalized=True))); t = w['t']
        if w['i'] in FOOTBRIDGE or w['i'] in TWIN: continue
        n, near = min(((n, p.distance(m)) for n, p in B), key=lambda q: q[1]); q = dict(p=s['p'], h=s['h'], way=w['i'], place=f'{n}, {near:.0f} m away' if near >= 1 else n, basis='OpenStreetMap way')
        if t.get('step_count'): q['count'] = int(t['step_count'])
        if t.get('handrail'): q['hk'] = t['handrail']
        if t.get('covered') == 'yes': q['covered'] = 1
        sf = t.get('surface'); q['style'] = 'square' if sf == 'paving_stones' else 'path' if sf == 'asphalt' else 'founders' if F.distance(m) < 14 else 'brick' if near < 14 else 'path'
        for pt, f in SURVEY:
            if m.distance(Point(pt)) < 2.2: q.update(f)
        out.append(q)
    return out


def clear_foot(F, steps):
    """A bin mapped in front of a flight is moved sideways (2 m at most) so that it does not stand in the way of people using the steps."""
    n = 0
    for k in ('bins', 'gritbins'):
        for b in F[k]:
            for q in steps:
                p = q['p']
                for (a, c) in ((p[0], p[1]), (p[-1], p[-2])):
                    L = math.dist(a, c) or 1; ux, uz = (c[0] - a[0]) / L, (c[1] - a[1]) / L
                    s = (b[0] - a[0]) * ux + (b[1] - a[1]) * uz; l = -(b[0] - a[0]) * uz + (b[1] - a[1]) * ux
                    if -2.8 < s < L and abs(l) < 1.6:
                        m = (1.75 if l >= 0 else -1.75) - l
                        b[0] = round(b[0] - uz * m, 1); b[1] = round(b[1] + ux * m, 1); n += 1
    return n

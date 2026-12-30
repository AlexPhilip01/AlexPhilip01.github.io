"""Phase 5C: the edges of the ponds behind Founder's Building -> environment.json `pondside`.

Evidence   A photograph of a campus pond (collegeappsabroad.com, autumn 2025, not copied) shows still water partly covered with duckweed and leaves, ferns, horsetails and broad-leaved plants round it, a stony
           cascade running in, a low timber knee rail (square posts, one rail) beside the path and a bench. The Green Space Visitor and Management Plan (2019, 2022) says that many knee rails are to go but that
           fencing stays at key places such as the edges of deep ponds. OpenStreetMap has the paths and the wooden footbridge (way 311); the university's news of January 2020 says that the footbridge and a small
           cascade had been rebuilt. No height, length or exact line of any fence was found.
So         a knee rail is drawn only where a mapped path passes within 3 m of the water of Founder's Pond, on the water side, clear of the path, with openings at the bridge and wherever another path comes in.
           The type is photographed; the lines are inferred. No other pond gets a fence, and nothing is put across the path along the northern side."""
import math
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union, substring


def build(C, E, RN):
    ponds = [Polygon(p['o']).buffer(0) for p in C['ponds'] if p['name'] == "Founder's Pond"]; paths = [(e[6], e[3], LineString(e[4])) for e in C['paths']['edges'] if len(e[4]) > 1]; rails = []
    benches = [Point(b[:2]) for b in E['furniture']['benches']]
    for way, w, g in paths:
        if way not in (157, 523, 332, 1, 331): continue
        n = max(2, int(g.length / .5)); run = []
        def flush():
            if len(run) >= 6: rails.append(run[:])
            run.clear()
        for k in range(n + 1):
            t = g.length * k / n; p = g.interpolate(t); a, b = g.interpolate(max(0, t - .4)), g.interpolate(min(g.length, t + .4)); d = min(q.distance(p) for q in ponds); L = math.hypot(b.x - a.x, b.y - a.y) or 1; nx, nz = -(b.y - a.y) / L, (b.x - a.x) / L; q = min(ponds, key=lambda s: s.distance(p))
            o = w / 2 + .3; c = min(((p.x + nx * o * s, p.y + nz * o * s) for s in (1, -1)), key=lambda c: q.distance(Point(c))); C_ = Point(c)
            ok = d < 3.2 and all(s.distance(C_) > .12 for s in ponds) and all(h.distance(C_) > ww / 2 + .2 for i, ww, h in paths) and all(b_.distance(C_) > 1.3 for b_ in benches) and C_.distance(Point(-45.4, 77.4)) > 2.6
            if ok: run.append([round(c[0], 2), round(c[1], 2)])
            else: flush()
        flush()
    rails = [[list(map(lambda v: round(v, 2), q)) for q in LineString(r).simplify(.08).coords] for r in rails if LineString(r).length > 2.5]
    return dict(rails=rails, bridge=[list(RN.WAYS[311]['p'][0]), list(RN.WAYS[311]['p'][-1])], cascade=[[-45.6, 78.2], [-46.6, 82.2]], post_h=.55, basis='timber knee rail and planting as in a photograph of a campus pond; lines inferred from the mapped paths (tools/pondside.py)')

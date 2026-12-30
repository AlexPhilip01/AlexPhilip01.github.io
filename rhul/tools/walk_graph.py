#!/usr/bin/env python3
"""Phase 5E: the walking network that walkways.py works out (paths, steps, links, crossings, squares and the ways to the doors), written out for the page: data/walk.json.
js/walkroute.js plans routes on it. Usage: walk_graph.py"""
import json, math, os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import walkways as W
from shapely.geometry import Point
from shapely.ops import substring
by = {d['k']: d for d in W.dests}
P = lambda k: W.pos.get(k) or tuple(by[k]['at'])
def geo(a, b, L, k):
    A, B = Point(P(a)), Point(P(b))
    T, S = (W.rt, W.RL) if k == 'road' else (W.et, W.EL)
    if a in W.pos and b in W.pos:
        for i in T.query(A.buffer(.4)):
            g = S[int(i)]
            if g.distance(A) > .3 or g.distance(B) > .3: continue
            u, v = g.project(A), g.project(B)
            if abs(abs(u - v) - L) < .6: c = [tuple(q) for q in substring(g, min(u, v), max(u, v)).coords]; return c if u <= v else c[::-1]
    d = by.get(b) or by.get(a)
    if d and d.get('line'): c = [tuple(q) for q in d['line']]; c = c if math.dist(c[0], P(a)) < math.dist(c[-1], P(a)) else c[::-1]; return [P(a)] + c[1:-1] + [P(b)]
    return [P(a), P(b)]
# everything that can be reached from the main gate
gate = next(d for d in W.dests if d['name'].startswith('Main entrance, v')); D, _ = W.routes(gate['k'])
ids = {k: i for i, k in enumerate(sorted(D, key=str))}; seen, edges = set(), []
for a in ids:
    for b, L, k, w, gr in W.adj.get(a, []):
        if b not in ids: continue
        key = (min(ids[a], ids[b]), max(ids[a], ids[b]), k, round(L, 1))
        if key in seen or a == b: continue
        seen.add(key); c = geo(a, b, L, k); pts = [[round(q[0], 1), round(q[1], 1)] for q in c]
        kind = 1 if k == 'steps' else 2 if k == 'road' else 3 if w == W.U['way'] else 0
        if w in (25, 26, 30, 32, 89): kind = 4  # the footbridge and its steps (js/footbridge.js)
        edges.append([ids[a], ids[b], round(max(L, sum(math.dist(p, q) for p, q in zip(pts, pts[1:]))), 1), kind, pts[1:-1]])
nodes = [[round(v, 1) for v in P(k)] for k in ids]
dests = [dict(n=d['name'], k=d['kind'], b=d.get('building'), i=ids[d['k']]) for d in W.dests if d['k'] in ids]
json.dump(dict(note='from tools/walk_graph.py; edge: [from, to, metres, 0 path 1 steps 2 road 3 underpass 4 footbridge, points between]', nodes=nodes, edges=edges, dests=dests), open(W.D + '/walk.json', 'w'), separators=(',', ':'), ensure_ascii=False)
old = {d['name']: d.get('m_gate') for d in json.load(open(H + '/walkway_audit.json'))['dests']}
new = {d['name']: W.trace(_, gate['k'], d['k']) for d in W.dests if d['k'] in ids and d is not gate}
diff = [(n, old.get(n), round(sum(q[2] for q in t))) for n, t in new.items() if old.get(n) is None or abs(old[n] - sum(q[2] for q in t)) > 3]
print(len(nodes), 'nodes', len(edges), 'edges', len(dests), 'of', len(W.dests), 'destinations; length differs from the audit for', diff[:12], len(diff))

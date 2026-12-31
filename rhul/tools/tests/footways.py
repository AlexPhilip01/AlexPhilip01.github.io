"""What lies under every mapped footway, and whether the walking network still holds together.
usage: python3 footways.py [path to rhul/]   needs numpy, pillow
A mapped footway whose centre line lies on carriageway for some length beside the road (not where it crosses) is a footway that nobody could see or use."""
import json, math, sys, collections, numpy as np
from PIL import Image
R = (sys.argv[1] if len(sys.argv) > 1 else __file__.rsplit('/tools/', 1)[0]).rstrip('/')
C = json.load(open(R + '/data/campus.json')); L = np.array(Image.open(R + '/data/landcover.png')); G = C['grid']; M = np.linalg.inv(np.array([[G['a'], G['b']], [G['d'], G['e']]]))
def cls(x, z): i, j = (int(round(v)) for v in M @ (x - G['c'], z - G['f'])); return L[min(max(j, 0), G['h'] - 1), min(max(i, 0), G['w'] - 1)]
S = np.array([(*a, *b, e[3]) for e in C['roads']['edges'] for a, b in zip(e[4], e[4][1:])])
def road(x, z):
    dx, dz = S[:, 2] - S[:, 0], S[:, 3] - S[:, 1]; t = np.clip(((x - S[:, 0]) * dx + (z - S[:, 1]) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1); d = np.hypot(S[:, 0] + dx * t - x, S[:, 1] + dz * t - z); k = d.argmin(); return d[k], math.atan2(dx[k], dz[k]), S[k, 4]
tot = collections.Counter(); rows = []
for e in C['paths']['edges']:
    if e[5] not in ('footway', 'path', 'pedestrian', 'cycleway'): continue
    under = []
    for a, b in zip(e[4], e[4][1:]):
        l = math.dist(a, b); h = math.atan2(b[0] - a[0], b[1] - a[1])
        if l < .05: continue
        for s in np.arange(.25, l, .5):
            x, z = a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l; k = int(cls(x, z)); tot['all'] += .5
            if k == 3:
                d, rh, w = road(x, z)
                if abs(math.sin(h - rh)) < .6 and d < w / 2 + 2: under.append((x, z)); tot['under'] += .5
            elif k in (1, 2): tot['grass'] += .5
    if len(under) > 6: rows.append((len(under) * .5, e[5], [round(float(np.mean([q[i] for q in under]))) for i in (0, 1)]))
print('mapped footways and paths: %d m; under a carriageway: %d m; drawn as grass: %d m' % (tot['all'], tot['under'], tot['grass']))
for r in sorted(rows, reverse=True)[:12]: print('  %5.1f m  %-10s near %s' % r)
W = json.load(open(R + '/data/walk.json'))
def reach(steps):
    adj = collections.defaultdict(list)
    for a, b, m, k, _ in W['edges']:
        if k == 1 and not steps or k == 4 and not steps: continue
        adj[a].append(b); adj[b].append(a)
    seen, q = set(), [0]
    best = set(); left = set(range(len(W['nodes'])))
    while left:
        s = left.pop(); comp = {s}; q = [s]
        while q:
            for v in adj[q.pop()]:
                if v not in comp: comp.add(v); q.append(v)
        left -= comp; best = max(best, comp, key=len)
    return best
A, N = reach(True), reach(False); D = W['dests']
print('walking network: %d places joined to it: %d; joined without steps: %d' % (len(D), sum(d['i'] in A for d in D), sum(d['i'] in N for d in D)))
print('  only with steps:', [d['n'] for d in D if d['i'] not in N])

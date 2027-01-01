"""The model against the national laser survey and OpenStreetMap, as numbers.
usage: python3 accuracy.py <folder with the survey tiles>   needs numpy, tifffile, shapely, scipy. The tiles are public and large; they are not in the repository."""
import json, sys, math, os, collections, logging, numpy as np, tifffile
from shapely.geometry import Polygon, LineString, Point
from shapely import contains_xy
from shapely.ops import unary_union
from scipy import ndimage
logging.disable(50); D = sys.argv[1].rstrip('/') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(HERE, '..', '..'); sys.path.insert(0, os.path.join(HERE, '..'))
def geo(f):
    t = tifffile.TiffFile(D + f); g = t.pages[0].tags; return t.asarray(), g['ModelTiepointTag'].value[3], g['ModelTiepointTag'].value[4], g['ModelPixelScaleTag'].value[0]
def samp(L, X, Z):
    o = np.full(X.shape, np.nan)
    for a, E, N, s in L:
        c = ((X + 499900 - E) / s).astype(int); r = ((N - (170500 - Z)) / s).astype(int); ok = (c >= 0) & (r >= 0) & (c < a.shape[1]) & (r < a.shape[0]); v = np.full(X.shape, np.nan); v[ok] = a[r[ok], c[ok]]; v[v < -100] = np.nan; o = np.where(np.isnan(o), v, o)
    return o
DSM = [geo(f) for f in ('DSM_TQ0070_P_12756_20230116_20230116.tif', 'DSM_SU9570_P_12754_20230402_20230403.tif')]; DTM = [geo(f) for f in ('TQ07sw_DTM_1m.tif', 'SU97se_DTM_1m.tif')]
C = json.load(open(R + '/data/campus.json')); T = json.load(open(R + '/data/terrain.json'))['near']; H = np.fromfile(R + '/data/terrain_near.bin', '<u2').reshape(T['h'], T['w']) / 100
pc = lambda a, q: float(np.nanpercentile(a, q))
# ground
rng = np.random.default_rng(1); out = Polygon(C['outline'] if not isinstance(C['outline'], dict) else C['outline']['o']).buffer(0); x0, z0, x1, z1 = out.bounds; X, Z = rng.uniform(x0, x1, 60000), rng.uniform(z0, z1, 60000); k = contains_xy(out, X, Z); X, Z = X[k], Z[k]
u, v = (X - T['x0']) / T['step'], (Z - T['z0']) / T['step']; i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j; y = (H[j, i] * (1 - fu) + H[j, i + 1] * fu) * (1 - fv) + (H[j + 1, i] * (1 - fu) + H[j + 1, i + 1] * fu) * fv; d = np.abs(y - samp(DTM, X, Z))
print('ground, %d points inside the campus boundary: median %.2f m, 95%% within %.2f m, 99%% within %.2f m, largest %.2f m' % (len(d), pc(d, 50), pc(d, 95), pc(d, 99), pc(d, 100)))
# buildings
rows = []
for b in C['buildings']:
    p = Polygon(b['o'], b['h'] or []).buffer(0); a, c, e, f = p.buffer(5).bounds; GX, GZ = np.meshgrid(np.arange(a, e, .5), np.arange(c, f, .5)); hh = samp(DSM, GX, GZ) - samp(DTM, GX, GZ); IN = contains_xy(p, GX, GZ); up = hh > 2; core = contains_xy(p.buffer(-1.2), GX, GZ)
    if core.sum() < 12 or b['id'] == 'B25': continue
    cover = float(up[core].mean())
    # where the edge of the roof really is: the shift of the outline that fits the survey best
    best = max(((up & contains_xy(p, GX - dx, GZ - dz)).sum() - (~up & contains_xy(p, GX - dx, GZ - dz)).sum() - .001 * math.hypot(dx, dz), math.hypot(dx, dz)) for dx in np.arange(-3, 3.1, .5) for dz in np.arange(-3, 3.1, .5))
    s = samp(DSM, GX, GZ)[core]; top = b['roof'].get('eaves') if isinstance(b.get('roof'), dict) else None; rows.append((b['id'], b.get('name'), cover, best[1], None if top is None else float(np.nanmedian(s)) - b['roof'].get('median', top)))
cv = np.array([r[2] for r in rows]); sh = np.array([r[3] for r in rows if r[2] > .8]); ht = np.abs(np.array([r[4] for r in rows if r[4] is not None and r[2] > .8]))
print('buildings compared: %d; a roof stands over at least 90%% of the outline: %d; under 60%%: %s' % (len(rows), (cv >= .9).sum(), [(r[1] or r[0], round(r[2], 2)) for r in rows if r[2] < .6]))
print('  shift that would fit the survey better: median %.1f m, 90%% within %.1f m, largest %.1f m %s' % (pc(sh, 50), pc(sh, 90), sh.max(), [(r[1] or r[0], r[3]) for r in rows if r[2] > .8 and r[3] >= 2]))
print('  height of the roof against the survey: median %.2f m, 90%% within %.2f m' % (pc(ht, 50), pc(ht, 90)))
# roads and paths against the map
import road_network as RN
RAW = RN.load()[0]; mapped = unary_union([LineString(w['p']) for w in RAW if len(w['p']) > 1])   # read again: the module moves a few of them
for n, E in (('roads', C['roads']['edges']), ('footpaths', C['paths']['edges'])):
    dd = []; tot = 0
    for e in E:
        if len(e[4]) < 2: continue
        L = LineString(e[4])
        for s in np.arange(.5, L.length, 2): dd.append(L.interpolate(s).distance(mapped))
        tot += L.length
    dd = np.array(dd); print('%s: %.1f km; distance from the mapped line: median %.2f m, 95%% within %.2f m, largest %.1f m' % (n, tot / 1000, pc(dd, 50), pc(dd, 95), dd.max()))
print('names', dict(collections.Counter(b['name_status'] for b in C['buildings'])), '; facades', dict(collections.Counter(b['evidence']['facade'] for b in C['buildings'])), '; heights', dict(collections.Counter(b['evidence']['height'].split(':')[0] for b in C['buildings'])), '; road widths', dict(collections.Counter(r['basis'].split(':')[0] for r in C['road_register'])))
D_ = json.load(open(R + '/data/entrances.json'))['doors']; print('doors', len(D_), dict(collections.Counter(q['confidence'] for q in D_)))

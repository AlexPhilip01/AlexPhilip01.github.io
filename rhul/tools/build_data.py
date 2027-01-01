#!/usr/bin/env python3
"""Build rhul/data/* for RHUL Campus Drive.

Inputs (rhul/tools/source/; the first four extracted verbatim from rhul.html at commit d6fa7fd):
  MAP.json            traced campus map: outline, building outlines, trees, affine T (map px -> old metres)
  ROUTES.json         A30 centreline, original tour loop, main gate and inner drive point (old metres)
  F.json              street furniture placed from the campus video (old metres)
  landcover_traced.png class raster with roads widened for play (kept for reference)
  landcover_original.png, furniture_original.json   the first trace (commit f45b8b8), and road markings from before the widening (840c89f)
  trees_removed_by_widening.json  trees the widening had cleared
  map2026.json        buildings, ponds, car parks and road links read off the June 2026 campus map (campus-map frame, metres)
  alignment.json      surveyed positions used to correct the campus-map layout (control points and fitted outlines)
  dtm_1m.png, dsm_1m.png   surveyed ground and roof elevations, cropped by build_terrain.py --tiles

Outputs (rhul/data/):
  campus.json         everything in the new scene frame, plus the coordinate reference and evidence notes
  landcover.png       cleaned class raster (same pixel grid as the traced one)

Scene frame (documented in rhul/README.md):
  x = Easting  - 499900   (metres, OSGB36 / British National Grid, EPSG:27700)
  z = 170500 - Northing   (metres; +z points to grid south, so grid north is -z)
  y = metres above Ordnance Datum Newlyn (see build_terrain.py, which runs after this script).

The old frame was tied to the map through four buildings. Surveyed grid references from the
National Heritage List for England (statues in the two quads and the 1893 swimming pool) show it
was about 11-12% too small; a least-squares similarity transform fixes this.

Requires: numpy, opencv-python, scikit-image, shapely, pyproj.
"""
import json, math, os, sys
import numpy as np
import cv2
from skimage.morphology import skeletonize
from shapely.geometry import Polygon, Point
from shapely.validation import make_valid
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'source')
OUT = os.path.join(HERE, '..', 'data')
E0, N0 = 499900.0, 170500.0

MAP = json.load(open(os.path.join(SRC, 'MAP.json')))
ROUTES = json.load(open(os.path.join(SRC, 'ROUTES.json')))
F = json.load(open(os.path.join(SRC, 'F.json')))
# The land cover is the campus-map trace as it was first traced (commit f45b8b8), before
# the original project widened its roads for play. landcover_traced.png is the later, widened version; it is only used to find trees that the widening removed.
CLS = cv2.imread(os.path.join(SRC, 'landcover_original.png'), cv2.IMREAD_UNCHANGED)
WIDE = cv2.imread(os.path.join(SRC, 'landcover_traced.png'), cv2.IMREAD_UNCHANGED)
# 90 empty rows are added along the south edge: Prune Hill and the way out of the Sports Centre car park lie beyond the traced map
CLS, WIDE = [np.vstack([_m, np.zeros((90, _m.shape[1]), _m.dtype)]) for _m in (CLS, WIDE)]
M26 = json.load(open(os.path.join(SRC, 'map2026.json')))   # buildings, ponds, car parks and links from the June 2026 campus map
F840 = json.load(open(os.path.join(SRC, 'furniture_original.json')))
OLD_TREES = json.load(open(os.path.join(SRC, 'trees_removed_by_widening.json')))
assert CLS.ndim == 2, 'class raster must be single channel'
GH, GW = CLS.shape
to_wgs = Transformer.from_crs(27700, 4326, always_xy=True)

# Places in the original project (old metres), written by the project author after driving the campus.
OLD_PLACES = [
    ("founders", "Founder's Building", -186, 83.5, 95), ("chapel", "Chapel & Picture Gallery", -235, 20, 45),
    ("library", "Davison Building", -64, 20, 55), ("academic", "Academic quarter", 0, -90, 60),
    ("north", "Boilerhouse & George Eliot", -60, -215, 60), ("union", "Students' Union", 85, -250, 75),
    ("science", "Wolfson & Shilling", 150, -50, 60), ("hub", "The Hub", 182, 83, 50),
    ("sports", "Sports Centre", 300, 250, 85), ("woodland", "Woodland & Meadow", -30, 225, 75)]


# ---------------------------------------------------------------- geometry helpers
def ring_area(o):
    return 0.5 * sum(o[i][0] * o[(i + 1) % len(o)][1] - o[(i + 1) % len(o)][0] * o[i][1] for i in range(len(o)))


def ring_centroid(o):
    a = cx = cz = 0.0
    for i in range(len(o)):
        x0, z0 = o[i]; x1, z1 = o[(i + 1) % len(o)]; c = x0 * z1 - x1 * z0
        a += c; cx += (x0 + x1) * c; cz += (z0 + z1) * c
    a /= 2
    return cx / (6 * a), cz / (6 * a)


def old_grid_to_old_m(gx, gy):
    T = MAP['T']
    px, py = 2 * gx, 2 * gy + 312
    return px * T[0][0] + py * T[1][0] + T[2][0], px * T[0][1] + py * T[1][1] + T[2][1]


# ---------------------------------------------------------------- 1. coordinate fit
b25 = MAP['buildings'][25]
hole_c = [ring_centroid(h) for h in b25['h']]
# the north quad is the hole nearer the entrance (north-west); the south quad the other
north_hole = min(hole_c, key=lambda c: c[0] + c[1])
south_hole = max(hole_c, key=lambda c: c[0] + c[1])
ANCHORS = [
    dict(id='statue_north', name="Queen Victoria statue, North Quad", nhle=1189442, ngr='SU 99725 70529', E=499725, N=170529,
         old=north_hole, how='centroid of the north-west courtyard of the traced Founder\'s Building', use='fit'),
    dict(id='statue_south', name="Thomas and Jane Holloway statue, South Quad", nhle=1028947, ngr='SU 99772 70480', E=499772, N=170480,
         old=south_hole, how='centroid of the south-east courtyard of the traced Founder\'s Building', use='fit'),
    dict(id='swimming_pool', name='Royal Holloway College swimming pool (1893)', nhle=1378057, ngr='SU 99864 70373', E=499864, N=170373,
         old=ring_centroid(MAP['buildings'][28]['o']), how='centroid of traced building B28 (found where the statue-only fit predicted the pool)', use='fit'),
    dict(id='gates_lodge', name='Entrance gates and lodge', nhle=1294234, ngr='SU 99644 70594', E=499644, N=170594,
         old=tuple(ROUTES['gate']), how='the main gate on Egham Hill in the original project', use='check'),
    dict(id='founders', name="Royal Holloway College (Founder's Building)", nhle=1028946, ngr='SU 99748 70506', E=499748, N=170506,
         old=None, how='listing point; lies midway between the two statues', use='check'),
]


def fit_similarity(src, dst):
    src, dst = np.asarray(src, float), np.asarray(dst, float)
    ms, md = src.mean(0), dst.mean(0); A, B = src - ms, dst - md
    U, S, Vt = np.linalg.svd(A.T @ B); R = Vt.T @ U.T
    if np.linalg.det(R) < 0:
        Vt[1] *= -1; R = Vt.T @ U.T
    s = S.sum() / (A ** 2).sum(); t = md - s * R @ ms
    return s, R, t


# fit in a right-handed (east, north) frame: old (x, z) -> (x, -z)
fit_pts = [a for a in ANCHORS if a['use'] == 'fit']
s, R, t = fit_similarity([(a['old'][0], -a['old'][1]) for a in fit_pts], [(a['E'], a['N']) for a in fit_pts])
ROT_DEG = math.degrees(math.atan2(R[1, 0], R[0, 0]))


def old_to_bng(x, z):
    e, n = s * R @ np.array([x, -z]) + t
    return float(e), float(n)


def old_to_new(x, z):
    e, n = old_to_bng(x, z)
    return e - E0, N0 - n


def P(x, z, nd=2):
    nx, nz = old_to_new(x, z)
    return [round(nx, nd), round(nz, nd)]


def ang_new(a_old):
    """Rotate a heading/angle defined in old xz space (atan2(dx, dz) convention) into the new frame."""
    # A heading h means direction (sin h, cos h) in (x, z). Transform that direction vector.
    dx, dz = math.sin(a_old), math.cos(a_old)
    e, n = R @ np.array([dx, -dz])
    return math.atan2(e, -n)


fit_report = []
for a in ANCHORS:
    lon, lat = to_wgs.transform(a['E'], a['N'])
    rec = dict(id=a['id'], name=a['name'], nhle=a['nhle'], ngr=a['ngr'], easting=a['E'], northing=a['N'],
               lat=round(lat, 6), lon=round(lon, 6), scene=[round(a['E'] - E0, 1), round(N0 - a['N'], 1)], used_for=a['use'], how=a['how'])
    if a['old'] is not None:
        e, n = old_to_bng(*a['old'])
        rec['residual_m'] = round(math.hypot(e - a['E'], n - a['N']), 1)
    fit_report.append(rec)
print('fit: scale %.4f rotation %.2f deg' % (s, ROT_DEG))
for r in fit_report:
    print('  %-14s residual %s m' % (r['id'], r.get('residual_m')))

# ---------------------------------------------------------------- 2. class raster: clean + affine
# grid cell (gx, gy) -> new scene metres, as an affine: x = a*gx + b*gy + c ; z = d*gx + e*gy + f
o00 = old_to_new(*old_grid_to_old_m(0, 0)); o10 = old_to_new(*old_grid_to_old_m(1, 0)); o01 = old_to_new(*old_grid_to_old_m(0, 1))
GRID = dict(w=GW, h=GH, a=o10[0] - o00[0], b=o01[0] - o00[0], c=o00[0], d=o10[1] - o00[1], e=o01[1] - o00[1], f=o00[1])
Ainv = np.linalg.inv(np.array([[GRID['a'], GRID['b']], [GRID['d'], GRID['e']]]))
CELL_M = math.sqrt(abs(GRID['a'] * GRID['e'] - GRID['b'] * GRID['d']))
print('grid cell size %.3f m' % CELL_M)


def new_to_grid(x, z):
    v = Ainv @ np.array([x - GRID['c'], z - GRID['f']])
    return float(v[0]), float(v[1])


def grid_to_new(gx, gy):
    return GRID['a'] * gx + GRID['b'] * gy + GRID['c'], GRID['d'] * gx + GRID['e'] * gy + GRID['f']


# Class codes in the traced raster: 0 outside, 1 lawn, 2 woodland, 3 road, 4 building, 6 map symbol, 7 footpath.
# Output codes: 0 outside, 1 lawn, 2 woodland, 3 road, 5 paved/hardstanding, 7 footpath.
from scipy import ndimage
cls = CLS.copy()
OLD_BUILDINGS = MAP['buildings']
# Footprints of the older trace that the 2026 map replaces (merged blocks, changed buildings) or shows to be map symbols
# rather than buildings (22, 24, 34, 51, 53 and the strip 65).
SYMBOLS = {22, 24, 34, 51, 53, 65}
REPLACED = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 23, 29, 30, 31, 32, 44, 45, 48, 49, 50, 52, 54, 55, 58, 60, 61, 62, 63}


def grid_poly(ring, up=1):
    return (np.array([new_to_grid(x, z) for x, z in ring]) * up).round().astype(np.int32)


def fill(ring, holes=()):
    m = np.zeros(cls.shape, np.uint8); cv2.fillPoly(m, [grid_poly(ring)], 1)
    for h in holes: cv2.fillPoly(m, [grid_poly(h)], 0)
    return m > 0


def nearest_from(mask_bad, allowed):
    """Replace the cells in mask_bad with the nearest cell whose class is in `allowed`."""
    src = np.isin(cls, allowed) & ~mask_bad
    _, (iy, ix) = ndimage.distance_transform_edt(~src, return_indices=True)
    cls[mask_bad] = cls[iy, ix][mask_bad]


def clear_blob(gx, gy):
    """A car park of the older map that the 2026 map no longer shows: return the wide part of it to grass."""
    n, lab = cv2.connectedComponents((ndimage.binary_opening(cls == 3, iterations=8)).astype(np.uint8))
    if lab[gy, gx]: cls[ndimage.binary_dilation(lab == lab[gy, gx], iterations=9) & (cls == 3) & (ndimage.distance_transform_edt(~(lab == lab[gy, gx])) < 9)] = 1


# map symbols (class 6 and stray building cells) take the class of the ground around them
nearest_from(cls == 6, (1, 2))
cover = np.zeros(cls.shape, bool)
for i, b in enumerate(OLD_BUILDINGS):
    if i not in REPLACED and i not in SYMBOLS: cover |= fill([old_to_new(x, z) for x, z in b['o']])
new_masks = {b['id']: fill(b['o'], b['h']) for b in M26['buildings']}
for m in new_masks.values(): cover |= m
stray = (cls == 4) & ~cover
nearest_from(stray, (1, 2))
n, lab, stats, cent = cv2.connectedComponentsWithStats(stray.astype(np.uint8), 8)
removed_symbols = ['B%02d' % i for i in sorted(SYMBOLS)]
# one- and two-cell outlines of road and symbols were traced as footpath; keep only real paths
thin = (cls == 7) & ~cv2.morphologyEx((cls == 7).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
nearest_from(thin, (1, 2))
cls[cls == 4] = 5
clear_blob(680, 85); clear_blob(371, 345)
# rings left round the older map's icons (grid centres)
yy, xx = np.mgrid[0:GH, 0:GW]
rings = np.zeros(cls.shape, bool)
for gx, gy in [(777, 313), (603, 593), (553, 341), (674, 285), (638, 362), (828, 401), (915, 401), (777, 478), (432, 575), (586, 497)]:
    rings |= (xx - gx) ** 2 + (yy - gy) ** 2 < 24 ** 2
nearest_from(rings & (cls == 7), (1, 2))
# the campus spine is redrawn below from the 2026 map: drop the older, offset version of it
spine = np.zeros(cls.shape, np.uint8)
cv2.fillPoly(spine, [np.array([[632, 425], [690, 360], [800, 235], [818, 250], [708, 380], [640, 452]], np.int32)], 1)
nearest_from((spine > 0) & np.isin(cls, (3, 7)), (1, 2))

# car parks and road links from the 2026 map
for ring in M26['car_parks']: cls[fill(ring) & (cls != 0)] = 3
for r in M26['roads']:
    pts = np.array(r['grid'], float) if 'grid' in r else np.array([new_to_grid(x, z) for x, z in r['pts']])
    m = np.zeros(cls.shape, np.uint8)
    cv2.polylines(m, [(pts * 16).round().astype(np.int32)], False, 1, max(1, int(round(r['w'] / CELL_M))), cv2.LINE_8, 4)
    cls[(m > 0) & (cls != 0)] = 3
for r in [q for q in M26['paths'] if 'Gardeners' not in q['name']]:  # that entrance is a road now, drawn at its surveyed position below
    m = np.zeros(cls.shape, np.uint8)
    cv2.polylines(m, [(np.array([new_to_grid(x, z) for x, z in r['pts']]) * 16).round().astype(np.int32)], False, 1, int(round(r['w'] / CELL_M)), cv2.LINE_8, 4)
    cls[(m > 0) & np.isin(cls, (1, 2))] = 7
m = np.zeros(cls.shape, np.uint8)   # Egham Hill: one unbroken carriageway along its traced centre line
cv2.polylines(m, [(np.array([new_to_grid(*old_to_new(x, z)) for x, z in ROUTES['A30']]) * 16).round().astype(np.int32)], False, 1, int(round(8.5 / CELL_M)), cv2.LINE_8, 4)
cls[(m > 0) & (cls != 0)] = 3
# the campus boundary wall on Egham Hill has no opening except at the gates: no carriageway through it
wall = np.zeros(cls.shape, np.uint8); a30 = m > 0
for run in F840['a30wall']:
    cv2.polylines(wall, [np.array([new_to_grid(*old_to_new(x, z)) for x, z in run]).round().astype(np.int32)], False, 1, 5)
cls[(wall > 0) & (cls == 3) & ~a30] = 1
# where a 2026 building stands well inside old road or car park, the building wins; small overlaps are trimmed below
for m in new_masks.values():
    over = m & (cls == 3)
    if over.sum() > 0.12 * m.sum(): cls[over] = 5
pond_mask = np.zeros(cls.shape, bool)
for p in M26['ponds']: pond_mask |= fill(p['o'])
cls[pond_mask] = 1

# ---------------------------------------------------------------- 3. footprints
def dominant_angle(coords):
    sx = sy = 0.0
    for i in range(len(coords) - 1):
        (x0, z0), (x1, z1) = coords[i], coords[i + 1]
        L = math.hypot(x1 - x0, z1 - z0)
        if L < 1e-6: continue
        a = math.atan2(z1 - z0, x1 - x0)
        sx += L * math.cos(4 * a); sy += L * math.sin(4 * a)
    return math.atan2(sy, sx) / 4


def snap_ring(coords, theta, tol_deg=13.0):
    """Snap near-orthogonal edges of a closed ring to the dominant orientation and re-intersect them."""
    pts = coords[:-1] if coords[0] == coords[-1] else coords[:]
    m = len(pts)
    if m < 3: return None
    lines = []  # (point, direction, length)
    for i in range(m):
        p0, p1 = np.array(pts[i]), np.array(pts[(i + 1) % m])
        d = p1 - p0; L = np.linalg.norm(d)
        if L < 1e-6: continue
        a = math.atan2(d[1], d[0]); rel = (a - theta + math.pi / 4) % (math.pi / 2) - math.pi / 4
        if abs(math.degrees(rel)) < tol_deg:
            a -= rel
        lines.append([(p0 + p1) / 2, np.array([math.cos(a), math.sin(a)]), L])
    # merge consecutive parallel lines (same snapped direction), weighting the offset by length
    merged = True
    while merged and len(lines) > 3:
        merged = False
        for i in range(len(lines)):
            j = (i + 1) % len(lines)
            a, b = lines[i], lines[j]
            if abs(a[1][0] * b[1][1] - a[1][1] * b[1][0]) < 0.02 and a[1] @ b[1] > 0:
                nrm = np.array([-a[1][1], a[1][0]])
                off = (nrm @ a[0] * a[2] + nrm @ b[0] * b[2]) / (a[2] + b[2])
                along = (a[1] @ a[0] * a[2] + a[1] @ b[0] * b[2]) / (a[2] + b[2])
                lines[i] = [nrm * off + a[1] * along, a[1], a[2] + b[2]]
                del lines[j]; merged = True; break
    out = []
    for i in range(len(lines)):
        a, b = lines[i - 1], lines[i]
        cr = a[1][0] * b[1][1] - a[1][1] * b[1][0]
        if abs(cr) < 0.05: return None
        tpar = ((b[0] - a[0])[0] * b[1][1] - (b[0] - a[0])[1] * b[1][0]) / cr
        out.append((a[0] + a[1] * tpar).tolist())
    return out


def regularise(outer, holes):
    raw = make_valid(Polygon(outer, holes))
    if raw.geom_type != 'Polygon':
        raw = max(getattr(raw, 'geoms', [raw]), key=lambda g: g.area)
    simp = raw.simplify(0.9, preserve_topology=True)
    theta = dominant_angle(list(simp.exterior.coords))
    ext = snap_ring(list(simp.exterior.coords), theta)
    hs = [snap_ring(list(h.coords), theta) for h in simp.interiors]
    method = 'snapped'
    cand = None
    if ext:
        try:
            cand = Polygon(ext, [h for h in hs if h and len(h) >= 3])
        except Exception:
            cand = None
    ok = cand is not None and cand.is_valid and 0.88 < cand.area / raw.area < 1.12 and cand.hausdorff_distance(raw) < 3.0
    if not ok:
        cand, method = simp, 'simplified'
        if not cand.is_valid or cand.geom_type != 'Polygon':
            cand, method = raw, 'raw'
    ccw = lambda r: r if ring_area(r) > 0 else r[::-1]
    ext_pts = [[round(x, 2), round(z, 2)] for x, z in list(cand.exterior.coords)[:-1]]
    hole_pts = [[[round(x, 2), round(z, 2)] for x, z in list(h.coords)[:-1]] for h in cand.interiors]
    return ccw(ext_pts), [ccw(h)[::-1] for h in hole_pts], method, math.degrees(theta)


def obb(o):
    best = None
    for k in range(len(o)):
        (ax, az), (bx, bz) = o[k], o[(k + 1) % len(o)]
        L = math.hypot(bx - ax, bz - az)
        if L < 0.3: continue
        ux, uz = (bx - ax) / L, (bz - az) / L
        pp = [x * ux + z * uz for x, z in o]; qq = [-x * uz + z * ux for x, z in o]
        area = (max(pp) - min(pp)) * (max(qq) - min(qq))
        if best is None or area < best[0]:
            best = (area, max(pp) - min(pp), max(qq) - min(qq), ux, uz)
    _, L, W, ux, uz = best
    return (L, W) if L >= W else (W, L)


def circularity(o):
    per = sum(math.hypot(o[(i + 1) % len(o)][0] - o[i][0], o[(i + 1) % len(o)][1] - o[i][1]) for i in range(len(o)))
    return 4 * math.pi * abs(ring_area(o)) / (per * per)


# archetypes, following the styles the original project assigned from the campus video
def archetype_for(i, b, old_c):
    x, z = old_c; a = b['a']
    near = lambda px, pz, r: math.hypot(x - px, z - pz) < r
    gate = ROUTES['gate']
    if i == 25: return dict(arch='founders')
    if i == 28: return dict(arch='victorian_pool', storeys=1)
    if a < 400 and math.hypot(x - gate[0], z - gate[1]) < 32: return dict(arch='lodge', storeys=1)
    if a < 40: return dict(arch='kiosk', storeys=1)
    if a < 120: return dict(arch='brick_small', storeys=1)
    if b['c'] == 4:
        if near(85, -250, 45) and a > 1000: return dict(arch='brick_banded', storeys=3)
        if b['z'] < -170 or b['x'] < -250: return dict(arch='brick_flat', storeys=3 if a > 900 else 2)
        if near(155, -66, 22): return dict(arch='shilling', storeys=3)
        if a < 420: return dict(arch='brick_timber', storeys=2)
        if b['x'] > 150 or near(-127, -27, 20): return dict(arch='brick_timber', storeys=3)
        return dict(arch='panel_block', storeys=3 if a > 3000 else 2)
    if near(140, 233, 70): return dict(arch='gowar', storeys=4, pilotis=3.2)
    east = b['x'] > 90 and -95 < b['z'] < 160
    if east and a > 1500: return dict(arch='clad_hall', storeys=5)
    return dict(arch='buff_hall', storeys=3)


# Evidence register for named buildings (see README for sources). Anything not listed here is an
# unnamed traced footprint: its position comes from the campus map trace, its name is not verified.
NAMED = {
    25: dict(name="Founder's Building", conf='verified', function="Historic hall of residence, Picture Gallery, Chapel, dining hall, lecture theatre and offices",
             evidence='Historic England list entry 1028946 (Grade I); statue grid references for both quads; position of the traced outline.'),
    28: dict(name='Victorian swimming pool (1893)', conf='verified-position', function='Listed 1893 indoor swimming pool; present-day use not confirmed',
             evidence='Historic England list entry 1378057 grid reference falls within 2 m of this traced footprint after the fit.'),
    64: dict(name='Gowar Hall', conf='map'), 66: dict(name='Wedderburn Hall', conf='map'), 57: dict(name='Library Depository', conf='map'),
    41: dict(name='Penrose Court and Highfield Court', conf='map'), 43: dict(name='Highfield Cottage', conf='map'),
    37: dict(name='Highfield Close', conf='map'), 39: dict(name='Highfield Close', conf='map'), 33: dict(name='Nursery', conf='map'),
    35: dict(name='Woodlands', conf='map'), 14: dict(name="Wetton's Annexe and Wetton's Terrace", conf='map'), 15: dict(name='Gardeners Lodge', conf='map'),
}

buildings_out = []
for i, b in enumerate(OLD_BUILDINGS):
    if i in REPLACED or i in SYMBOLS: continue
    outer = [old_to_new(x, z) for x, z in b['o']]
    holes = [[old_to_new(x, z) for x, z in h] for h in b['h']]
    if ring_area(outer) < 0: outer = outer[::-1]
    raw_area = abs(Polygon(outer, holes).area)
    if i == 25:
        ext, hs, method, theta = [[round(x, 2), round(z, 2)] for x, z in outer], [], 'replaced', 0  # Founder's is modelled separately
    else:
        ext, hs, method, theta = regularise(outer, holes)
    cx, cz = ring_centroid(ext)
    L, W = obb(ext)
    rec = dict(id='B%02d' % i, o=ext, h=hs, area=round(abs(ring_area(ext)) - sum(abs(ring_area(h)) for h in hs), 1),
               traced_area=round(raw_area, 1), c=[round(cx, 2), round(cz, 2)], obb=[round(L, 1), round(W, 1)],
               map_class='academic' if b['c'] == 4 else 'residential/other', outline=method,
               round=circularity(ext) > 0.78)
    rec.update(archetype_for(i, b, (b['x'], b['z'])))
    e, nn = cx + E0, N0 - cz
    lon, lat = to_wgs.transform(e, nn)
    rec['lat'], rec['lon'] = round(lat, 6), round(lon, 6)
    if i in NAMED: rec.update(NAMED[i])
    buildings_out.append(rec)

for b in M26['buildings']:
    ccw = lambda r: r if ring_area(r) > 0 else r[::-1]
    ext, hs = ccw(b['o']), [ccw(h)[::-1] for h in b['h']]
    cx, cz = ring_centroid(ext); L, W = obb(ext); lon, lat = to_wgs.transform(cx + E0, N0 - cz)
    rec = dict(id=b['id'], o=ext, h=hs, area=round(abs(ring_area(ext)) - sum(abs(ring_area(h)) for h in hs), 1), c=[round(cx, 2), round(cz, 2)], obb=[round(L, 1), round(W, 1)],
               map_class=b['cat'], outline='map2026', round=False, arch=b['arch'], storeys=b['storeys'], lat=round(lat, 6), lon=round(lon, 6))
    if b['name']: rec.update(name=b['name'], conf='map')
    if 'adjusted' in b: rec['adjusted'] = b['adjusted']
    buildings_out.append(rec)

# ---------------------------------------------------------------- 3b. realignment to surveyed positions
# The campus map is a drawing. Its layout is bent smoothly onto surveyed positions (roofs in the National LIDAR Programme
# DSM and OpenStreetMap, the two listed statues); buildings with their own match take their fitted outline.
from scipy.interpolate import RBFInterpolator
import build_terrain as BT
ALIGN = json.load(open(os.path.join(SRC, 'alignment.json')))
_s = np.array([c['src'] for c in ALIGN['control_points']], float); _t = np.array([c['dst'] for c in ALIGN['control_points']], float)
_F = RBFInterpolator(_s, _t - _s, kernel='thin_plate_spline', smoothing=ALIGN['smoothing'], degree=1)
def Wp(pts):
    q = np.atleast_2d(np.asarray(pts, float)); return q + _F(q)
def W1(x, z): return tuple(float(v) for v in Wp([[x, z]])[0])
def Wr(ring, nd=2): return [[round(float(a), nd), round(float(b), nd)] for a, b in Wp(ring)]
_unwarped = old_to_new
def old_to_new(x, z): return W1(*_unwarped(x, z))
# land cover: for every output cell find where it came from (fixed-point inverse on a coarse lattice, then interpolated)
st = 8; gy_, gx_ = np.mgrid[0:GH + st:st, 0:GW + st:st]; q = np.stack(grid_to_new(gx_.ravel().astype(float), gy_.ravel().astype(float)), 1); src = q.copy()
for _ in range(12): src = q - _F(src)
sg = (src - [GRID['c'], GRID['f']]) @ Ainv.T; mx = cv2.resize(sg[:, 0].reshape(gx_.shape).astype(np.float32), None, fx=st, fy=st, interpolation=cv2.INTER_LINEAR); my = cv2.resize(sg[:, 1].reshape(gx_.shape).astype(np.float32), None, fx=st, fy=st, interpolation=cv2.INTER_LINEAR)
off = -(st - 1) / 2  # cv2.resize samples cell centres: undo its half-cell shift
sh = np.float32([[1, 0, off], [0, 1, off]]); mx = cv2.warpAffine(mx, sh, (GW, GH), borderMode=cv2.BORDER_REPLICATE); my = cv2.warpAffine(my, sh, (GW, GH), borderMode=cv2.BORDER_REPLICATE)
soft = [cv2.remap((cls == k).astype(np.float32), mx, my, cv2.INTER_LINEAR, borderValue=1.0 if k == 0 else 0) for k in (0, 1, 2, 3, 5, 7)]; cls = np.array([0, 1, 2, 3, 5, 7], np.uint8)[np.argmax(soft, 0)]
for b in buildings_out:
    f = ALIGN['buildings'].get(b['id'])
    b['moved_from'] = b['c']; ccw = lambda r: r if ring_area(r) > 0 else r[::-1]
    b['o'] = ccw(f['o'] if f else Wr(b['o'])); b['h'] = [ccw(h)[::-1] for h in (f['h'] if f else [Wr(h) for h in b['h']])]
    b['align'] = dict(matched_to=f['matched_to'], overlap=f['overlap']) if f and f['matched_to'] else dict(matched_to=None)
for p in M26['ponds']:
    p['o'] = Wr(p['o'])
    if p.get('name') == 'Pond at Woodlands': p['o'] = [[round(x + 3.5, 2), round(z + 4.5, 2)] for x, z in p['o']]   # Phase 4D: moved 5.7 m on to its hollow in the 2023 terrain model; it overlapped Highfield Road
for r in M26['access']: r['g'] = [list(new_to_grid(*W1(*grid_to_new(*p)))) for p in r['g']]
# roads known only from their surveyed position, drawn after the realignment
for r in M26.get('surveyed_roads', []):
    m = np.zeros(cls.shape, np.uint8); cv2.polylines(m, [(np.array([new_to_grid(x, z) for x, z in r['pts']]) * 16).round().astype(np.int32)], False, 1, max(1, int(round(r['w'] / CELL_M))), cv2.LINE_8, 4); cls[(m > 0) & ((cls != 0) | r.get('outside', False))] = 3
for b in buildings_out:
    if b['id'] == 'B15': # Gardeners Lodge: the map symbol is far larger than the cottage; outline from the surveyed roof
        c_, u_ = np.array([-145.5, -174.5]), np.array([0.82, -0.572]); v_ = np.array([0.572, 0.82]); b['o'] = [(c_ + u_ * a * 6.6 + v_ * e * 4.4).round(2).tolist() for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b['o'] = b['o'] if ring_area(b['o']) > 0 else b['o'][::-1]; b['h'] = []; b['align'] = dict(matched_to='National LIDAR Programme DSM 2023', overlap=None); b['storeys'] = 1
    cx, cz = ring_centroid(b['o']); L, W = obb(b['o']); lon, lat = to_wgs.transform(cx + E0, N0 - cz)
    b.update(c=[round(cx, 2), round(cz, 2)], obb=[round(L, 1), round(W, 1)], area=round(abs(ring_area(b['o'])) - sum(abs(ring_area(h)) for h in b['h']), 1), lat=round(lat, 6), lon=round(lon, 6)); b['moved_m'] = round(math.hypot(cx - b['moved_from'][0], cz - b['moved_from'][1]), 1); del b['moved_from']

# buildings outlined again on the surveyed roofs (tools/building_parts.py); separate blocks become separate records
import building_parts as BP
from shapely.ops import unary_union
_ccw = lambda r: r if ring_area(r) > 0 else r[::-1]
_ring = lambda g: _ccw([[round(x, 2), round(z, 2)] for x, z in list(g.exterior.coords)[:-1]])
def reoutline(b, ring, holes, basis):
    b['o'], b['h'] = _ccw(ring), holes; b['align'] = dict(matched_to=basis, overlap=None); b['outline'] = 'survey'; cx, cz = ring_centroid(b['o']); L, W = obb(b['o']); lon, lat = to_wgs.transform(cx + E0, N0 - cz)
    b.update(c=[round(cx, 2), round(cz, 2)], obb=[round(L, 1), round(W, 1)], area=round(abs(ring_area(b['o'])) - sum(abs(ring_area(h)) for h in holes), 1), lat=round(lat, 6), lon=round(lon, 6), round=False)
for b in list(buildings_out):
    if b['id'] in BP.OUTLINES: _q = BP.OUTLINES[b['id']]; reoutline(b, _q[1], [_ccw(h)[::-1] for h in (_q[2] if len(_q) > 2 else [])], _q[0])
    if b['id'] not in BP.PARTS: continue
    basis, ps = BP.PARTS[b['id']]; u = unary_union([Polygon(p['o']).buffer(0.9, join_style=2) for p in ps]).buffer(-0.9, join_style=2); blocks = sorted(getattr(u, 'geoms', [u]), key=lambda g: next(i for i, p in enumerate(ps) if g.buffer(0.5).contains(Polygon(p['o']).centroid))); base = dict(b)
    for k, g in enumerate(blocks):
        r = b if k == 0 else dict(base, id='%s-%d' % (base['id'], k + 1)); reoutline(r, _ring(g.simplify(0.15)), [_ccw([[round(x, 2), round(z, 2)] for x, z in list(q.coords)[:-1]])[::-1] for q in g.interiors if Polygon(q).area > 4], basis)
        r['parts'] = [dict(p, o=_ccw([list(q) for q in p['o']])) for p in ps if g.buffer(0.5).contains(Polygon(p['o']).centroid)]; r['block'] = base['id']
        if k: buildings_out.append(r)
# Phase 5F: no two buildings stand in the same place. Where the outlines of neighbours that touch reach into each other (George Eliot blocks A and B, G and H: up to 0.8 m),
# the lower one is cut back to the wall of the other. Items in the courts of Founder's are statue bases, not buildings
overlaps = []
for _i, _a in enumerate(buildings_out):
    for _b in buildings_out[_i + 1:]:
        if 'B25' in (_a['id'], _b['id']) or _a.get('parts') and _b.get('parts'): continue
        _p, _q = Polygon(_a['o'], _a['h']).buffer(0), Polygon(_b['o'], _b['h']).buffer(0); _k = _p.intersection(_q).area
        if _k < .05: continue
        _t, _u, _g, _f = (_a, _b, _p, _q) if not _a.get('parts') and _p.area < _q.area or _b.get('parts') else (_b, _a, _q, _p); _d = _g.difference(_f.buffer(.02, join_style=2)); _d = max(getattr(_d, 'geoms', [_d]), key=lambda v: v.area).simplify(.05)
        if _d.area < .85 * _g.area: raise SystemExit('buildings overlap by more than their outlines can be wrong: %s %s' % (_t['id'], _u['id']))
        _t['o'] = _ring(_d); overlaps.append([_t['id'], _u['id'], round(_k, 1)])
print('neighbouring outlines cut back to each other (building, neighbour, m2):', overlaps)
# facades known from photographs (sources in PHASE3_REPORT.md) and roof heights from the surface model
PHOTO = dict(mccrea='mccrea', queens='mccrea', wolfson='wolfson', bedford='bedford', moore='moore', davison='davison', windsor='windsor', horton='horton', shilling='shilling', B64='shingle_hall', B66='shingle_hall')
DSM, DTM = BT.load('dsm_1m.png'), BT.load('dtm_1m.png'); ZX, ZZ = BT.CROP['e0'] - E0, N0 - BT.CROP['n1']
def slope_of(dist, v, b):
    # a pitched roof climbs steadily away from its walls; plant and parapets do not
    k = v < np.percentile(v, 97) + 0.01; c = np.polyfit(dist[k], v[k], 1); r2 = 1 - ((v[k] - np.polyval(c, dist[k])) ** 2).sum() / max(1e-6, ((v[k] - v[k].mean()) ** 2).sum())
    return dict(pitch=round(float(c[0]), 2)) if r2 > 0.4 and c[0] > 0.1 else {}
def roof_reading(b):
    m = np.zeros(DSM.shape, np.uint8); pg = lambda r: np.round((np.array(r) - [ZX + .5, ZZ + .5]) * 16).astype(np.int32)
    cv2.fillPoly(m, [pg(b['o'])], 1, shift=4)
    for h in b['h']: cv2.fillPoly(m, [pg(h)], 0, shift=4)
    d = ndimage.distance_transform_edt(m); n = DSM - DTM; ok = (d > 1.2) & np.isfinite(DSM) & (n > 2.0)
    if ok.sum() < 25 or ok.sum() < 0.45 * (d > 1.2).sum(): return None
    edge = ok & (d < 3.2); v = DSM[ok]; e = DSM[edge]
    return dict(eaves=round(float(np.percentile(e, 45)), 2), median=round(float(np.median(v)), 2), top=round(float(np.percentile(v, 97)), 2), ground=round(float(np.median(DTM[(d > 0)])), 2), flat=bool(np.percentile(v, 90) - np.percentile(v, 15) < 1.3), cells=int(ok.sum()), **slope_of(d[ok], v, b))
for b in buildings_out:
    if b.get('name') == 'Gardeners Lodge': b['arch'] = 'brick_small'   # the roof survey shows a small pitched roof
    if b['id'] in PHOTO: b['arch'] = PHOTO[b['id']]; b.pop('pilotis', None)
    if b['id'] in BP.STYLE: b['arch'] = BP.STYLE[b['id']]
    if b.get('block'): b['arch'] = b['parts'][0]['style']
    b.update(BP.EXTRA.get(b['id'], {}))
    if b['id'] in BP.UNIT: b['unit'] = BP.UNIT[b['id']]
    if b['id'] in BP.NAMES or b.get('block') in BP.NAMES: b['name'] = BP.NAMES.get(b['id']) or BP.NAMES[b['block']]; b.setdefault('conf', 'map')
    if b['arch'] == 'founders': continue
    if b['id'] in BP.HEIGHT: b['published_height'] = BP.HEIGHT[b['id']]['m']; b['storeys'] = 1
    if b['id'] in BP.SURVEY_TOP: b['low_top'] = BP.SURVEY_TOP[b['id']]
    r = roof_reading(b)
    if r:
        b['roof'] = r; per = dict(clad_hall=3.0, buff_hall=2.9, shingle_hall=2.8, kiosk=3.0, hall_clad=2.8, ge=2.75, reid=2.8, runnymede=2.8, court=2.7).get(b['arch'], 3.7)
        b['storeys'] = max(1, round((r['eaves'] - r['ground'] - (0.6 if r['flat'] else 0)) / per))
# heights of the parts read off the surface model: flat roofs by their middle value; pitched roofs by ridge and eaves (the slope
# carried out to the wall face); the hung roof of the Boilerhouse pavilion by its four corners
def read_part(p):
    m = np.zeros(DSM.shape, np.uint8); cv2.fillPoly(m, [np.round((np.array(p['o']) - [ZX + .5, ZZ + .5]) * 16).astype(np.int32)], 1, shift=4); d = ndimage.distance_transform_edt(m); n = DSM - DTM; W = min(obb(p['o'])); ok = (d > min(1.2, W / 4)) & np.isfinite(DSM) & (n > 1.5)
    if ok.sum() < 4: return False
    if p['roof'] == 'flat': p['top'] = round(float(np.percentile(DSM[ok], p.pop('pct', 50))), 2)
    elif p['roof'] == 'mansard': p['ridge'] = round(float(np.percentile(DSM[ok], 95)), 2); p['top'] = round(p['ridge'] - 3.1, 2)
    elif p['roof'] == 'mono':   # a plane through the surveyed roof, taken out to the four corners
        yy, xx = np.where(ok); A_ = np.c_[xx + ZX + .5, yy + ZZ + .5, np.ones(len(xx))]; v = DSM[ok]
        for _ in range(3): co = np.linalg.lstsq(A_, v, rcond=None)[0]; k_ = np.abs(A_ @ co - v) < .35; A_, v = A_[k_], v[k_]
        p['corners'] = [round(float(np.dot(co, [q[0], q[1], 1])), 2) for q in p['o']]; p['top'] = round(float(np.mean(p['corners'])), 2)
    elif p['roof'] == 'saddle':
        c = np.mean(p['o'], 0); p['corners'] = []
        for q in p['o']: q = np.array(q) + (c - q) / np.hypot(*(c - q)) * 2.2; j, i = int(q[0] - ZX), int(q[1] - ZZ); p['corners'].append(round(float(np.nanmedian(DSM[i - 1:i + 2, j - 1:j + 2])), 2))
        p['top'] = round(float(np.mean(p['corners'])), 2)
    else:
        rg = float(np.percentile(DSM[ok], 95)); e = ok & (d < 2.6); ed = float(np.median(d[e])); ev = float(np.percentile(DSM[e], 40)); pitch = min(0.8 if W < 6 else 1.3, max(0.12, (rg - ev) / max(1.0, W / 2 - ed))); p['ridge'] = round(rg, 2); p['top'] = round(max(float(np.median(DTM[m > 0])) + 2.2, ev - pitch * (ed - .5)), 2)
    return True
for b in buildings_out:
    if not b.get('block'): continue
    for p in b['parts']:
        if not read_part(p): print('no roof reading for', b['id'], p['name'])
    for p in b['parts']:
        if 'like' in p: p['top'] = next(q['top'] for q in b['parts'] if q['name'] == p['like'])
        assert 'top' in p, (b['id'], p['name'])
# the Davison Building and the Sports Centre have parts of clearly different height: outlined on the surface model
def part(b, name, ring): return dict(name=name, o=ring if ring_area(ring) > 0 else ring[::-1])
for b in buildings_out:
    if b['id'] == 'davison':
        px = lambda *q: [[round(-83 + x / 7, 2), round(-143 + z / 7, 2)] for x, z in q]
        bar = Polygon(px((55, 390), (122, 462), (392, 188), (325, 116))); hi = Polygon(px((238, 60), (340, 120), (405, 195), (415, 220), (502, 268), (312, 615), (243, 505), (177, 404), (122, 462), (108, 330), (133, 285)))
        court = Polygon([(-65.5, -76.9), (-57.75, -85.2), (-48.6, -71.2), (-49.4, -66.0), (-56.0, -69.0)])   # Phase 5C: the terrace runs in to a point between the bar and the slanting glass wall (aerial photograph); it had been filled in
        foot = hi.union(bar).union(Polygon(b['o'])).buffer(0).difference(court); foot = max(getattr(foot, 'geoms', [foot]), key=lambda g: g.area); low = foot.difference(hi.buffer(0.3)).difference(bar.buffer(0.3)); low = max(getattr(low, 'geoms', [low]), key=lambda g: g.area).simplify(0.6); body = hi.difference(bar); body = max(getattr(body, 'geoms', [body]), key=lambda g: g.area)
        rr = lambda g: [[round(x, 2), round(z, 2)] for x, z in list(g.exterior.coords)[:-1]]; b['floor'] = round(float(DTM[int(-74 - ZZ), int(-64 - ZX)]), 2) + 0.15
        b['parts'] = []
        front = Polygon([(-65.0, -76.4), (-75.7, -87.9), (-72.6, -90.8), (-61.9, -79.3)])   # Phase 5C: the ground floor is set back under the front of the bar, so nothing of the body stands there
        for name, g in (('bar', bar), ('body', max(getattr(hi.difference(front), 'geoms', [hi.difference(front)]), key=lambda g: g.area)), ('terrace', low)):
            m = np.zeros(DSM.shape, np.uint8); cv2.fillPoly(m, [np.round((np.array(rr(g)) - [ZX + .5, ZZ + .5]) * 16).astype(np.int32)], 1, shift=4); m = ndimage.binary_erosion(m > 0, iterations=2); b['parts'].append(dict(part(b, name, rr(g)), top=round(float(np.nanpercentile(DSM[m], 60)), 2)))
        u = foot.buffer(0.4).buffer(-0.4).simplify(0.4); b['o'] = rr(u) if ring_area(rr(u)) > 0 else rr(u)[::-1]; b['recess'] = 3.4; b['floor_level'] = 55.0
        _q = (-25.86, -115.97); _n = (.7557, -.6549); _r = (-.6549, -.7557); _o = [[round(_q[0] + _r[0] * s + _n[0] * n, 2), round(_q[1] + _r[1] * s + _n[1] * n, 2)] for s, n in ((4.1, -.3), (4.1, 3.8), (13.6, 3.6), (13.6, -.3))]   # Phase 5C: upper floors that stand out over the rear ramp (photograph; aerial photograph and 2023 surface survey for plan and height)
        b['overhang'] = dict(o=_o if ring_area(_o) > 0 else _o[::-1], base=3.45, top=64.3)
        print('davison', b['floor'], [(q['name'], q['top']) for q in b['parts']])
    if b['id'] == 'sports':
        px = lambda *q: [[round(337 + x / 7, 2), round(141 + (z - 700) / 7, 2)] for x, z in q]
        b['parts'] = [dict(part(b, 'hall', px((68, 790), (212, 792), (203, 1030), (60, 1028))), style='sports_hall', top=26.2, ridge=28.1), dict(part(b, 'low wing', px((212, 796), (286, 800), (290, 880), (283, 940), (262, 974), (205, 975))), style='sports_wing', top=round(float(np.nanmedian(DSM[int(141 + 180 / 7 - ZZ), int(337 + 235 / 7 - ZX):int(337 + 265 / 7 - ZX)])), 2))]; print('sports', [(q['name'], q['top']) for q in b['parts']])
        u = Polygon(b['parts'][0]['o']).union(Polygon(b['parts'][1]['o']).buffer(0.3, join_style=2)); b['o'] = [[round(x, 2), round(z, 2)] for x, z in list(u.exterior.coords)[:-1]]; b['o'] = b['o'] if ring_area(b['o']) > 0 else b['o'][::-1]
print('roof heights read for %d of %d buildings; moved: median %.1f m, max %.1f m' % (sum('roof' in b for b in buildings_out), len(buildings_out), np.median([b['moved_m'] for b in buildings_out]), max(b['moved_m'] for b in buildings_out)))

# what each part of a building record rests on
for b in buildings_out:
    new = b['outline'] == 'map2026'
    a = b.get('align', {}).get('matched_to')
    b['evidence'] = dict(position='surveyed: Historic England statue grid references, OpenStreetMap and laser survey' if b['id'] == 'B25' else ('outline from: ' + a if b['outline'] == 'survey' else 'campus-map outline fitted to ' + a if a else 'campus-map outline, moved with its surroundings (no individual survey match)'),
                         name=BP.NAME_SOURCE.get(b['id']) or BP.NAME_SOURCE.get(b.get('block')) or {'verified': 'verified: Historic England', 'verified-position': 'verified: Historic England', 'map': 'June 2026 campus map'}.get(b.get('conf'), 'not named on the map'),
                         height='surveyed: National LIDAR Programme DSM 2023' if 'roof' in b or 'low_top' in b or b['id'] == 'B25' else BP.HEIGHT[b['id']]['basis'] if b['id'] in BP.HEIGHT else 'estimated',
                         storeys='derived from the surveyed height' if 'roof' in b else 'estimated', facade='estimated')
    k = b['id'] if b['id'] in BP.EVIDENCE else b.get('block')
    if k in BP.EVIDENCE:
        c, ref, unsure = BP.EVIDENCE[k]; b['evidence'].update({'facade': c, **({'reference': ref} if ref else {})}); b['evidence'].update({'uncertain': unsure} if unsure else {})

# ---------------------------------------------------------------- 4. Founder's Building frame
# centre: midway between the two statues (equals the listing point to within 2 m);
# long axis: through both statues (quads lie north-west / south-east of each other)
sn, ss = [a for a in ANCHORS if a['id'] == 'statue_north'][0], [a for a in ANCHORS if a['id'] == 'statue_south'][0]
fc = [((sn['E'] + ss['E']) / 2) - E0, N0 - (sn['N'] + ss['N']) / 2]
ax_e, ax_n = ss['E'] - sn['E'], ss['N'] - sn['N']
quad_spacing = math.hypot(ax_e, ax_n)
axis = [ax_e / quad_spacing, -ax_n / quad_spacing]  # unit vector north-quad -> south-quad in scene (x, z)
# the statue references are rounded to 1 m, so the line between them is only good to about a degree; the six pavilions and
# two towers in the surface model show the building turned 0.75 degrees from it
_r = math.radians(0.75); axis = [axis[0] * math.cos(_r) + axis[1] * math.sin(_r), axis[1] * math.cos(_r) - axis[0] * math.sin(_r)]
# Main-wall dimensions, measured (see PHASE2_REPORT.md). They replace an earlier estimate of 158 x 120 m taken from the campus-map trace.
FOUNDERS = dict(centre=[round(fc[0], 2), round(fc[1], 2)], axis=[round(axis[0], 5), round(axis[1], 5)],
                quad_spacing=round(quad_spacing, 2), bearing_deg=round(math.degrees(math.atan2(ax_e, ax_n)) % 360, 1),
                dims=dict(L=150.0, W=105.0, Q=51.0, WQ=76.0, bays=2.8,
                          overall=[155.5, 110.0], tolerance_m=1.5,
                          note='Main walls, measured on OpenStreetMap and confirmed on the Environment Agency 1 m laser survey (about 151 x 107 m there). Overall size includes the corner turrets. Heights are read off the National LIDAR Programme DSM 2023 (founders.js, DIM).'), floor=55.6)
print('founders', FOUNDERS)

# reclassify the old Founder's blob: paving towards the entrance (NW) and Founder's Square (NE), lawn elsewhere
import building_names as BN
BN.apply(buildings_out)   # Phase 4D: names checked against the university's current maps
fpoly = np.array([new_to_grid(*p) for p in next(b for b in buildings_out if b['id'] == 'B25')['o']]).round().astype(np.int32)
fmask = np.zeros_like(cls); cv2.fillPoly(fmask, [fpoly], 1)
for hh in OLD_BUILDINGS[25]['h']:
    hp = np.array([new_to_grid(*old_to_new(x, z)) for x, z in hh]).round().astype(np.int32)
    cv2.fillPoly(fmask, [hp], 1)
ys, xs = np.nonzero(fmask)
for gy, gx in zip(ys, xs):
    x = GRID['a'] * gx + GRID['b'] * gy + GRID['c'] - fc[0]; zz = GRID['d'] * gx + GRID['e'] * gy + GRID['f'] - fc[1]
    along = x * axis[0] + zz * axis[1]          # + towards the SE front
    across = -x * axis[1] + zz * axis[0]        # + towards the SW side
    if cls[gy, gx] != 3: cls[gy, gx] = 5 if (along < -60 or across < -48) else 1
# nothing drivable under the modelled building (its outline plus 2 m): roads that ran into the traced outline become paving
D_ = FOUNDERS['dims']
ys2, xs2 = np.nonzero(cls == 3)
for gy, gx in zip(ys2, xs2):
    x = GRID['a'] * gx + GRID['b'] * gy + GRID['c'] - fc[0]; zz = GRID['d'] * gx + GRID['e'] * gy + GRID['f'] - fc[1]
    along = x * axis[0] + zz * axis[1]; across = -x * axis[1] + zz * axis[0]
    if abs(along) < D_['L'] / 2 + D_['bays'] + 1.0 and abs(across) < D_['W'] / 2 + D_['bays'] + 1.0:
        cls[gy, gx] = 5

# Founder's Square: official pages describe "an open courtyard ... bordered by the Founder's Building and the
# Emily Wilding Davison Building" with paved areas and benches. The traced map shows that ground as road/hard surface,
# so that ground becomes paving (pedestrian). Extent between the two buildings is an estimate.
SQUARE = dict(across=(67.0, 112.0), along=(-26.0, 26.0))
sq_cells = 0
gy_idx, gx_idx = np.nonzero(np.isin(cls, (1, 2, 3, 7)))
for gy, gx in zip(gy_idx, gx_idx):
    x = GRID['a'] * gx + GRID['b'] * gy + GRID['c'] - fc[0]; zz = GRID['d'] * gx + GRID['e'] * gy + GRID['f'] - fc[1]
    along = x * axis[0] + zz * axis[1]; across = -(-x * axis[1] + zz * axis[0])   # + towards the NE side
    if SQUARE['across'][0] < across < SQUARE['across'][1] and SQUARE['along'][0] < along < SQUARE['along'][1]:
        cls[gy, gx] = 5; sq_cells += 1
print("Founder's Square: %d cells made pedestrian paving" % sq_cells)

# access register: pedestrian routes are not carriageway; restricted roads are kept but flagged
def zone_mask(r):
    m = np.zeros(cls.shape, np.uint8)
    if r['g']: cv2.polylines(m, [(np.array(r['g'], float) * 16).round().astype(np.int32)], False, 1, max(1, int(round(r['w'] / CELL_M))), cv2.LINE_8, 4)
    return m > 0
for r in M26['access']:
    if r['status'] == 'pedestrian': cls[zone_mask(r) & (cls == 3)] = 5
access = [dict({k: r[k] for k in ('id', 'name', 'status', 'basis', 'w')}, pts=[[round(v, 1) for v in grid_to_new(*p)] for p in r['g']]) for r in M26['access']]
# Buildings stand on surveyed positions, the roads come from the drawn map: where they overlap the road gives way, and
# is widened on its free side by what it lost so that it stays passable.
bcells = np.zeros(cls.shape, np.uint8)
for b in buildings_out:
    if b['id'] != 'B25' and b['align']['matched_to']: cv2.fillPoly(bcells, [(np.array([new_to_grid(x, z) for x, z in b['o']]) * 16).round().astype(np.int32)], 1, cv2.LINE_8, 4)
    for h in b['h'] if b['id'] != 'B25' else []: cv2.fillPoly(bcells, [(np.array([new_to_grid(x, z) for x, z in h]) * 16).round().astype(np.int32)], 0, cv2.LINE_8, 4)
keepout = ndimage.binary_dilation(bcells > 0, iterations=2); lost = keepout & (cls == 3); lost &= ndimage.binary_dilation(ndimage.binary_erosion(lost, iterations=1), iterations=2) | lost
grow = ndimage.distance_transform_edt(~lost) * CELL_M; depth = ndimage.grey_dilation(np.where(lost, ndimage.distance_transform_edt(lost) * CELL_M, 0), size=(13, 13))
add = (grow < depth + 1.0) & ~keepout & (cls != 0) & (depth > 0.8); cls[lost] = 5; cls[add] = 3
print('road moved off buildings: %d m2 removed, %d m2 added alongside' % (lost.sum() * CELL_M ** 2, (add).sum() * CELL_M ** 2))
# smooth the carriageway edge (the drawn map and the realignment leave it ragged), without narrowing it
r0 = cls == 3; r1 = cv2.GaussianBlur(r0.astype(np.float32), (0, 0), 2.3) > 0.5; keepout |= np.isin(cls, (0,))
cls[r1 & ~r0 & ~keepout] = 3; nearest_from(r0 & ~r1, (1, 2, 5, 7))
for r in M26.get('surveyed_roads', []):
    m = np.zeros(cls.shape, np.uint8); cv2.polylines(m, [(np.array([new_to_grid(x, z) for x, z in r['pts']]) * 16).round().astype(np.int32)], False, 1, max(1, int(round(r['w'] / CELL_M))), cv2.LINE_8, 4); cls[(m > 0) & (bcells == 0) & ((cls != 0) | r.get('outside', False))] = 3
# Phase 4D: the carriageway and the footpaths are drawn again from their mapped lines (tools/road_network.py); the trace above only lends its widths
import road_network as RN
# Phase 5B: the raster is widened to take in the streets round the campus (x -700 to 800, z -700 to 440); the cells themselves do not move
_c = [new_to_grid(x, z) for x in (-700, 800) for z in (-700, 440)]; _l, _t = (max(0, math.ceil(-min(q[k] for q in _c))) for k in (0, 1)); _r, _b = max(0, math.ceil(max(q[0] for q in _c)) - GRID['w']), max(0, math.ceil(max(q[1] for q in _c)) - GRID['h'])
_pad = lambda m, v=0: np.pad(m, ((_t, _b), (_l, _r)), constant_values=v)
cls, bcells, keepout = _pad(cls), _pad(bcells), _pad(keepout); GRID['c'], GRID['f'] = GRID['c'] - GRID['a'] * _l - GRID['b'] * _t, GRID['f'] - GRID['d'] * _l - GRID['e'] * _t; GRID['h'], GRID['w'] = cls.shape; GH, GW = cls.shape
for r in M26['access']: r['g'] = [[p[0] + _l, p[1] + _t] for p in r['g']]
_c0 = cls.copy()
def _is_road(x, z):
    gx, gy = new_to_grid(x, z); gx, gy = int(round(gx)), int(round(gy)); return 0 <= gx < cls.shape[1] and 0 <= gy < cls.shape[0] and _c0[gy, gx] == 3
RN.widths_used.update(RN.widths(_is_road)); RN.set_buildings([b['o'] for b in buildings_out if b['id'] != 'B25'])
RN.set_outline([P(x, z, 1) for x, z in MAP['outline']]); RN.set_ponds([p['o'] for p in M26['ponds']])
RWIDTH = RN.paint(cls, new_to_grid, CELL_M, bcells, nearest_from, _is_road)
_near7 = cv2.dilate((cls == 7).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; cls[_near7 & (bcells > 0) & np.isin(cls, (1, 2))] = 7   # Phase 5F: under the walls beside a footway, so that no fringe of grass shows between the two
# Car Park 9: opened under the rear of Gowar (tools/car_park9.py)
import car_park9 as CP9
_gw = next(b for b in buildings_out if b['id'] == 'B64'); _gd = BT.load('dtm_1m.png'); _gx, _gz = BT.CROP['e0'] - BT.E_ORG, BT.N_ORG - BT.CROP['n1']
_gw['undercroft'] = CP9.undercroft(_gw['o'], lambda x, z: float(_gd[int(z - _gz), int(x - _gx)])); _re = CP9.rear_edges(_gw["o"], RN.WAYS[605]["p"]); _gw["rear"] = list(range(min(_re), max(_re) + 2))
_m = np.zeros(cls.shape, np.uint8)
for q in CP9.tarmac(_gw['o']): cv2.fillPoly(_m, [np.round(np.array([new_to_grid(x, z) for x, z in q.exterior.coords]) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
_u = np.zeros(cls.shape, np.uint8)
for q in _gw['undercroft']: cv2.fillPoly(_u, [np.round(np.array([new_to_grid(x, z) for x, z in q['o']]) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
cls[(_m > 0) & ((bcells == 0) | (cv2.dilate(_u, np.ones((7, 7), np.uint8)) > 0))] = 3   # no sliver of paving along the edge of the overhang
cls[_u > 0] = 3
_d = np.zeros(cls.shape, np.uint8); cv2.fillPoly(_d, [np.round(np.array([new_to_grid(x, z) for x, z in CP9.DISPUTED]) * 16).astype(np.int32)], 1, cv2.LINE_8, 4); cls[(_d > 0) & (bcells == 0) & (cls != 3)] = 5
print('car park 9:', [(q['way'], q['ground'], q['soffit'], len(q['cut']), len(q['walls'])) for q in _gw['undercroft']], 'road cells added', int(((_m > 0) | (_u > 0)).sum()))
for r in access:
    if r['id'] == 'founders-se': r['pts'][0] = [-138.6, 94.6]   # begins at the mapped removable bollard where the road ends
    if r['id'] == 'founders-sw': r['pts'] = RN.trim(RN.WAYS[21]['p'], RN.ROUNDS[0]['c'], RN.ROUNDS[0]['arm']); r['w'] = 7   # up to the roundabout, not across it
# leftovers cut off from every road are hard standing, not carriageway
road = ndimage.binary_opening(cls == 3, iterations=1)
cls[(cls == 3) & ~road] = 5
n, lab, stats, cent = cv2.connectedComponentsWithStats((cls == 3).astype(np.uint8), 4)
main = 1 + int(np.argmax(stats[1:, 4])); cut = 0
for i in range(1, n):
    if i != main and stats[i, 4] < 1500: cls[lab == i] = 5; cut += 1
print('road network: %d cells in the main part, %d separate parts kept, %d fragments paved' % (stats[main, 4], sum(1 for i in range(1, n) if i != main and stats[i, 4] >= 1500), cut))
# Footprints regularised from a hand-drawn map can reach over road edges; trim them back so that a building never
# stands on the carriageway (kerb margin 0.4 m). Skipped when it would remove more than 15% of a footprint.
from shapely.ops import unary_union
rm8 = (cls == 3).astype(np.uint8)
cs_, hier_ = cv2.findContours(rm8, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
road_polys = []
for i, c in enumerate(cs_):
    if hier_[0][i][3] != -1 or len(c) < 3: continue
    outer = [grid_to_new(float(x), float(y)) for x, y in c[:, 0, :]]
    holes = [[grid_to_new(float(x), float(y)) for x, y in cs_[j][:, 0, :]] for j in range(len(cs_)) if hier_[0][j][3] == i and len(cs_[j]) >= 3]
    pg = make_valid(Polygon(outer, holes))
    road_polys.append(pg)
ROADS = unary_union(road_polys).buffer(0.4)
trimmed = []
for b in buildings_out:
    if b['arch'] == 'founders': continue
    pg = make_valid(Polygon(b['o'], b['h']))
    if not pg.intersects(ROADS): continue
    cut = pg.difference(ROADS)
    if cut.is_empty: continue
    if cut.geom_type != 'Polygon': cut = max(getattr(cut, 'geoms', [cut]), key=lambda g: g.area)
    if cut.area < 0.85 * pg.area or cut.area < 8: continue
    cut = cut.simplify(0.3, preserve_topology=True)
    ccw = lambda r: r if ring_area(r) > 0 else r[::-1]
    b['o'] = ccw([[round(x, 2), round(z, 2)] for x, z in list(cut.exterior.coords)[:-1]])
    b['h'] = [ccw([[round(x, 2), round(z, 2)] for x, z in list(h.coords)[:-1]])[::-1] for h in cut.interiors]
    b['area'] = round(cut.area, 1); trimmed.append((b['id'], round(100 * (1 - cut.area / pg.area), 1)))
print('footprints trimmed back from roads (id, % area):', trimmed)

# Small traced structures (< 60 m2, e.g. shelters or kiosks) that overlap a road are an artefact of the map trace:
# move each one straight away from the road until it stands clear (at most 8 m). Recorded in the output.
road_m = (cls == 3).astype(np.uint8)
dist_out = ndimage.distance_transform_edt(1 - road_m) * CELL_M
gy_g, gx_g = np.gradient(ndimage.gaussian_filter(dist_out, 2.0))
moved = []
def overlaps_road(ring):
    pts = np.array([new_to_grid(x, z) for x, z in ring]).round().astype(np.int32)
    m = np.zeros_like(cls); cv2.fillPoly(m, [pts], 1); return bool((m & road_m).any())
for b in buildings_out:
    if b['area'] >= 60 or b['arch'] == 'founders': continue
    if not overlaps_road(b['o']): continue
    gx_c, gy_c = new_to_grid(*b['c']); ix, iy = int(round(gx_c)), int(round(gy_c))
    vx, vy = gx_g[iy, ix], gy_g[iy, ix]  # gradient in grid space (towards larger distance from road)
    ex = GRID['a'] * vx + GRID['b'] * vy; ez = GRID['d'] * vx + GRID['e'] * vy; L = math.hypot(ex, ez) or 1
    ex, ez = ex / L, ez / L
    for step in np.arange(0.5, 8.01, 0.5):
        ring = [[x + ex * step, z + ez * step] for x, z in b['o']]
        if not overlaps_road(ring):
            b['o'] = [[round(x, 2), round(z, 2)] for x, z in ring]; b['c'] = [round(b['c'][0] + ex * step, 2), round(b['c'][1] + ez * step, 2)]
            b['adjusted'] = 'moved %.1f m off the road (trace artefact)' % step; moved.append((b['id'], round(float(step), 1)))
            break
print('small structures moved off roads:', moved)

# ---------------------------------------------------------------- 5. road and footpath graphs from the raster
def raster_graph(mask, spur_m, simplify_m):
    mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    sk = skeletonize(mask > 0)
    dist = ndimage.distance_transform_edt(mask)
    H, W = sk.shape
    nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    pix = set(zip(*np.nonzero(sk)))
    deg = {p: sum((p[0] + dy, p[1] + dx) in pix for dy, dx in nb) for p in pix}
    nodepix = {p for p, d in deg.items() if d != 2}
    # cluster adjacent node pixels into nodes
    node_of, nodes = {}, []
    for p in nodepix:
        if p in node_of: continue
        stack, comp = [p], []
        node_of[p] = len(nodes)
        while stack:
            q = stack.pop(); comp.append(q)
            for dy, dx in nb:
                r = (q[0] + dy, q[1] + dx)
                if r in nodepix and r not in node_of:
                    node_of[r] = len(nodes); stack.append(r)
        nodes.append(comp)
    edges, seen = [], set()
    for ni, comp in enumerate(nodes):
        for p in comp:
            for dy, dx in nb:
                q = (p[0] + dy, p[1] + dx)
                if q not in pix or q in nodepix or (p, q) in seen: continue
                path, prev, cur = [p, q], p, q
                while cur not in nodepix:
                    nxt = [(cur[0] + a, cur[1] + b) for a, b in nb if (cur[0] + a, cur[1] + b) in pix and (cur[0] + a, cur[1] + b) != prev]
                    nxt = [r for r in nxt if r not in path[-3:]]
                    if not nxt: break
                    nxt.sort(key=lambda r: (r not in nodepix, abs(r[0] - cur[0]) + abs(r[1] - cur[1])))
                    prev, cur = cur, nxt[0]; path.append(cur)
                    if len(path) > 20000: break
                if cur in nodepix:
                    seen.add((cur, path[-2])); seen.add((p, q))
                    edges.append([ni, node_of[cur], path])
    # to scene coordinates
    def to_xy(path):
        return [grid_to_new(c, r) for r, c in path]
    nodes_xy = [np.mean([grid_to_new(c, r) for r, c in comp], axis=0).tolist() for comp in nodes]
    E = []
    for a, bb, path in edges:
        if a == bb and len(path) < 6: continue
        pts = to_xy(path)
        L = sum(math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) for k in range(len(pts) - 1))
        wd = float(np.median([dist[r, c] for r, c in path])) * 2 * CELL_M
        E.append(dict(a=a, b=bb, L=L, pts=pts, w=wd))
    # prune short dead-end spurs (twice)
    for _ in range(3):
        degc = {}
        for e in E:
            degc[e['a']] = degc.get(e['a'], 0) + 1; degc[e['b']] = degc.get(e['b'], 0) + 1
        E = [e for e in E if not ((degc[e['a']] == 1 or degc[e['b']] == 1) and e['L'] < spur_m)]
    # remove duplicate parallel edges between the same nodes, keep the shortest
    best = {}
    for e in E:
        k = (min(e['a'], e['b']), max(e['a'], e['b']))
        if e['a'] == e['b']: k = (e['a'], e['a'], round(e['L']))
        if k not in best or e['L'] < best[k]['L']: best[k] = e
    E = list(best.values())
    used = sorted({e['a'] for e in E} | {e['b'] for e in E})
    remap = {o: n for n, o in enumerate(used)}
    out_nodes = [[round(nodes_xy[o][0], 2), round(nodes_xy[o][1], 2)] for o in used]
    out_edges = []
    for e in E:
        from shapely.geometry import LineString
        ls = LineString(e['pts']).simplify(simplify_m)
        pts = [[round(x, 2), round(z, 2)] for x, z in ls.coords]
        pts[0] = out_nodes[remap[e['a']]][:]; pts[-1] = out_nodes[remap[e['b']]][:]
        out_edges.append([remap[e['a']], remap[e['b']], round(e['L'], 1), round(e['w'], 1), pts])
    return dict(nodes=out_nodes, edges=out_edges)


def edge_lines(mask, eps_m=0.35, min_len_m=6.0, up=4):
    """Smooth boundary polylines of a class mask, oriented with the class on the LEFT (x, z frame).
    The mask is blurred like the ground shader's splat (sigma ~1 cell) and contoured at 0.5 on a 4x grid."""
    m = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.0)
    big = cv2.resize(m, (m.shape[1] * up, m.shape[0] * up), interpolation=cv2.INTER_LINEAR)
    bw = (big > 0.5).astype(np.uint8)
    cs, hier = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    Hh, Ww = bw.shape
    for i, c in enumerate(cs):
        c = c[:, 0, :].astype(float)
        if len(c) < 8: continue
        is_hole = hier[0][i][3] != -1
        pts = [grid_to_new((x + 0.5) / up - 0.5, (y + 0.5) / up - 0.5) for x, y in c]
        area = ring_area(pts)
        if (not is_hole and area < 0) or (is_hole and area > 0): pts = pts[::-1]; c = c[::-1]
        # split where the contour runs along the raster border (the road continues off the map there)
        near = [(x < 3 or y < 3 or x > Ww - 4 or y > Hh - 4) for x, y in c]
        runs, cur = [], []
        for p, nb in zip(pts, near):
            if nb:
                if len(cur) > 1: runs.append(cur)
                cur = []
            else: cur.append(p)
        if len(cur) > 1:
            if runs and not near[0] and not near[-1]: runs[0] = cur + runs[0]
            else: runs.append(cur)
        if not any(near): runs = [pts + [pts[0]]]
        from shapely.geometry import LineString
        for r in runs:
            ls = LineString(r)
            if ls.length < min_len_m: continue
            # even spacing and a light smoothing along the line take out the steps of the raster; ends stay where they are
            n_ = max(4, int(ls.length / 0.8)); q = np.array([ls.interpolate(k / n_, normalized=True).coords[0] for k in range(n_ + 1)]); closed = math.hypot(*(q[0] - q[-1])) < 0.05
            sm = ndimage.gaussian_filter1d(q[:-1] if closed else q, 2.4, axis=0, mode='wrap' if closed else 'nearest'); sm = np.vstack([sm, sm[:1]]) if closed else np.vstack([q[:1], sm[1:-1], q[-1:]])
            ls = LineString(sm).simplify(0.12)
            out.append([[round(x, 2), round(z, 2)] for x, z in ls.coords])
    return out


roads = RN.graph(RWIDTH)
road_register = [dict(way=i, width=RWIDTH[i][0], basis=RWIDTH[i][1], **({'eased_m': RN.eased[i]} if i in RN.eased else {})) for i in RWIDTH]; print('driven lines eased away from buildings and rails (way: metres):', RN.eased)
road_edges = edge_lines(cls == 3)
print('road edge polylines: %d, %.1f km' % (len(road_edges), sum(sum(math.hypot(l[k + 1][0] - l[k][0], l[k + 1][1] - l[k][1]) for k in range(len(l) - 1)) for l in road_edges) / 1000))
paths = RN.foot_graph()
print('road graph: %d nodes %d edges; footpaths: %d nodes %d edges' % (len(roads['nodes']), len(roads['edges']), len(paths['nodes']), len(paths['edges'])))

# ---------------------------------------------------------------- 6. everything else
outline = [P(x, z, 1) for x, z in MAP['outline']]
from shapely.strtree import STRtree
solids = [make_valid(Polygon(b['o'])).buffer(1.6) for b in buildings_out if b['arch'] != 'founders'] + [Polygon(p['o']).buffer(1.0) for p in M26['ponds']]
tree_ix = STRtree(solids)
walls_ix = STRtree([make_valid(Polygon(b['o'])).buffer(.1) for b in buildings_out if b['arch'] != 'founders'])
def in_solid(x, z):
    return len(tree_ix.query(Point(x, z), predicate='within')) > 0
all_trees = [[*P(x, z, 1), round(sz * 1.05, 2)] for x, z, sz in MAP['trees'] + OLD_TREES]
# Trees are checked against the surface model: a symbol with no canopy within 5 m is dropped, the others take the surveyed
# height of the canopy there; tall canopies on open ground that the map does not show are added.
CHM = cv2.GaussianBlur(np.nan_to_num(np.clip(DSM - DTM, 0, 40)).astype(np.float32), (0, 0), 1.0); peak = cv2.dilate(np.nan_to_num(np.clip(DSM - DTM, 0, 40)).astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
bm = np.zeros(CHM.shape, np.uint8)
for b in buildings_out: cv2.fillPoly(bm, [np.round((np.array(b['o']) - [ZX + .5, ZZ + .5]) * 16).astype(np.int32)], 1, shift=4)
near_b = cv2.dilate(bm, np.ones((5, 5), np.uint8)) > 0; peak_free = cv2.dilate(np.where(near_b, 0, np.nan_to_num(np.clip(DSM - DTM, 0, 40))).astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
def hgt(x, z):
    i, j = int(z - ZZ), int(x - ZX); return float(peak_free[i, j]) if 0 <= i < CHM.shape[0] and 0 <= j < CHM.shape[1] else 0.0
SIZE = 10.0  # a tree of size 1 is drawn about 10 m tall
kept, bare = [], 0
for x, z, sz in all_trees:
    h = hgt(x, z)
    if h < 3: bare += 1; continue
    kept.append([x, z, round(min(2.6, max(0.45, h / SIZE)), 2)])
from scipy.spatial import cKDTree
have = cKDTree(np.array([t[:2] for t in kept])); mxf = cv2.dilate(CHM, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))); py, px_ = np.nonzero((CHM >= mxf - 1e-6) & (CHM > 5) & ~near_b); added = 0
out_poly = Polygon(outline).buffer(-1)
for i, j in zip(py, px_):
    x, z = j + ZX + .5, i + ZZ + .5
    if have.query([x, z])[0] < 5 or not out_poly.contains(Point(x, z)): continue
    kept.append([round(x, 1), round(z, 1), round(min(2.6, float(peak_free[i, j]) / SIZE), 2)]); added += 1
all_trees = kept; print('trees: %d symbols without a canopy dropped, %d surveyed trees added' % (bare, added))
import founders_square as FS
trees = FS.trees([t for t in all_trees if not in_solid(t[0], t[1])])
print('trees: %d kept, %d of them restored, %d removed from under buildings and ponds' % (len(trees), len(OLD_TREES), len(all_trees) - len(trees)))
routes = dict(A30=RN.a30(), loop=[P(x, z, 1) for x, z in ROUTES['TOUR']],
              gate=P(*ROUTES['gate']), inner=P(*ROUTES['inner']))
pts2 = lambda arr: [P(x, z, 1) for x, z in arr]
# Street furniture was placed along the widened roads. Keep only what still makes sense beside the real ones.
road_c = cls == 3
to_road = ndimage.distance_transform_edt(~road_c) * CELL_M; in_road = ndimage.distance_transform_edt(road_c) * CELL_M
to_way = ndimage.distance_transform_edt(~np.isin(cls, (3, 7, 5))) * CELL_M
def at(a, p):
    gx, gy = new_to_grid(p[0], p[1]); gx, gy = int(round(gx)), int(round(gy))
    return float(a[gy, gx]) if 0 <= gx < GW and 0 <= gy < GH else 0.0
def off_path(p):
    """a lamp post whose traced position falls on a mapped footpath stands beside it"""
    if at(cls == 7, p) == 0: return p
    for r in np.arange(.5, 3.1, .25):
        for k in range(16):
            q = [round(p[0] + math.cos(k * math.pi / 8) * r, 1), round(p[1] + math.sin(k * math.pi / 8) * r, 1)]
            if at(np.isin(cls, (1, 2, 5)), q): return q
    return p
from shapely.geometry import LineString
def along_kerb(p, h):   # Phase 5F: a yellow line follows a kerb, 0.45 m from it; it does not cross the mouth of a side road
    best = None
    for l in road_edges:
        for a, b in zip(l, l[1:]):
            if abs(a[0] - p[0]) > 9 or abs(a[1] - p[1]) > 9: continue
            dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L ** 2)); q = (a[0] + dx * t, a[1] + dz * t); d = math.dist(q, p)
            if best is None or d < best[0]: best = (d, abs(math.cos(math.atan2(dx, dz) - h)), [round(q[0] - dz / L * .45, 2), round(q[1] + dx / L * .45, 2)])   # the road lies on this side of the line
    return best[2] if best and best[0] < 2.4 and best[1] > .75 else None
def yellow_runs(l):   # the pieces that lay near a kerb of the old project, then brought to the kerb
    pts, run, out = [P(l[k], l[k + 1], 2) for k in range(0, len(l) - 1, 2)], [], []
    for p in pts + [None]:
        if p is not None and 0 < at(in_road, p) < 1.8: run.append(p); continue
        if len(run) > 2: out += to_kerb(run)
        run = []
    return out
def to_kerb(pts):
    pts = [[a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] for a, b in zip(pts, pts[1:]) for n in [max(1, round(math.dist(a, b)))] for k in range(n)] + pts[-1:]; run, out = [], []
    for i_, p in enumerate(pts):
        u, v = pts[max(0, i_ - 2)], pts[min(len(pts) - 1, i_ + 2)]; q = along_kerb(p, math.atan2(v[0] - u[0], v[1] - u[1])); q = q if q and at(in_road, q) > 0 else None
        if q and (not run or math.dist(run[-1], q) < 2.5): run += [q] if not run or math.dist(run[-1], q) > .3 else []
        else:
            if len(run) > 3: out.append(run)
            run = [q] if q else []
    if len(run) > 3: out.append(run)
    return [[round(c, 2) for p in LineString(r).simplify(.05).coords for c in p] for r in out]
from shapely.geometry import LineString
_sw = [LineString(r) for r in RN.side_runs()]
def by_kerb(p):   # Phase 5F: a bollard that stands in the middle of a footway is set back to the kerb it lines
    q = min(_sw, key=lambda l: l.distance(Point(p)), default=None)
    if q is None or q.distance(Point(p)) > .7 and at(to_road, p) > .3: return p
    best = min(([round(p[0] + math.cos(k * math.pi / 12) * r, 1), round(p[1] + math.sin(k * math.pi / 12) * r, 1)] for r in np.arange(0, 2.3, .1) for k in range(24)), key=lambda v: abs(at(to_road, v) - .55) * 3 + math.dist(v, p) + (5 if min(l.distance(Point(v)) for l in _sw) < .47 else 0))
    return best
for t_ in trees:   # a trunk does not stand in the middle of a footway
    l = min(_sw, key=lambda l: l.distance(Point(t_[:2])))
    if l.distance(Point(t_[:2])) < .45: t_[0], t_[1] = min(([round(t_[0] + math.cos(k * math.pi / 8) * r, 1), round(t_[1] + math.sin(k * math.pi / 8) * r, 1)] for r in np.arange(.3, 3, .2) for k in range(16)), key=lambda v: math.dist(v, t_[:2]) + (0 if min(q.distance(Point(v)) for q in _sw) > 1 and at(to_road, v) > .8 else 9))
def LS(p): return [[round(a, 1), round(b, 1)] for a, b in LineString(p).simplify(0.25).coords]
furn = dict(
    lamps=[p for p in map(off_path, pts2(F['lamps'])) if 0.5 < at(to_road, p) and at(to_way, p) < 6 and not in_solid(*p)],
    bollards=[p for p in map(by_kerb, pts2(F['bollards'])) if 0.3 < at(to_road, p) < 3 and not in_solid(*p)],
    zebras=[[*P(x, z, 1), round(ang_new(a), 4)] for x, z, a in F840['zebras'] if at(in_road, P(x, z, 1)) > 2],
    dashes=[q for q in RN.centre_dashes([P(x, z, 2) for x, z, a in F840['dashes']]) if at(in_road, q[:2]) > 1.2],
    yellow=[r for l in F['yellow'] for r in yellow_runs(l)],
    barriers=[],   # Phase 4D: lift gates come from their mapped positions (build_environment.py)
    gazebos=[p for p in pts2([g[:2] for g in F['gazebos']]) if at(to_road, p) > 2.5 and not in_solid(*p)],
    a30wall=[], rounds=[])
# the boundary wall opens where a road passes through it (the main gate keeps its own piers)
a30m = np.zeros(cls.shape, np.uint8); cv2.polylines(a30m, [(np.array([new_to_grid(*p) for p in routes['A30']]) * 16).round().astype(np.int32)], False, 1, int(round(19 / CELL_M)), cv2.LINE_8, 4)
cross = ndimage.binary_dilation(road_c & (a30m == 0), iterations=2)
A30L = LineString(routes['A30'])
for run in F840['a30wall']:
    pts = pts2(run); cur = []
    for (ax_, az_), (bx_, bz_) in zip(pts[:-1], pts[1:]):
        n_ = max(1, int(math.hypot(bx_ - ax_, bz_ - az_) / 1.0))
        for k in range(n_ + 1):
            x_, z_ = ax_ + (bx_ - ax_) * k / n_, az_ + (bz_ - az_) * k / n_; q_ = A30L.interpolate(A30L.project(Point(x_, z_))); d_ = math.hypot(x_ - q_.x, z_ - q_.y)
            if 0.1 < d_ < 7.0: x_, z_ = q_.x + (x_ - q_.x) * 7.0 / d_, q_.y + (z_ - q_.y) * 7.0 / d_   # never on the carriageway or its footway
            o_ = 11.0 / max(1e-6, math.hypot(x_ - q_.x, z_ - q_.y)); far_ = (q_.x + (x_ - q_.x) * o_, q_.y + (z_ - q_.y) * o_)  # a road leaving Egham Hill here?
            if at(cross.astype(float), far_) > 0 or in_solid(x_, z_) or math.hypot(x_ - routes['gate'][0], z_ - routes['gate'][1]) < 17:
                if len(cur) > 3: furn['a30wall'].append(LS(cur))
                cur = []
            else: cur.append([x_, z_])
    if len(cur) > 3: furn['a30wall'].append(LS(cur))
print('furniture kept:', {k: len(v) for k, v in furn.items()})
# features hand-placed in the original project from the campus video (old metres, heading in radians)
# the house near the Bakeham Lane corner stood in the mouth of the lane; the surface model shows open road there and one house, 35 m to the
# south-west, so it takes that position. That it is the building seen in the video is an inference.
extras = dict(lodge2=[-436.0, 55.0, round(ang_new(0.614), 4)], tennis=[*P(-322, 172, 1), round(ang_new(0.1), 4)],
              note='Tennis courts as placed in the original project from the campus video, not independently verified. Second lodge: moved to the only house the 2023 surface model shows at the Bakeham Lane corner; identity inferred.')
places = []
for pid, name, x, z, r in OLD_PLACES:
    nx, nz = old_to_new(x, z)
    places.append(dict(id=pid, name=name, x=round(nx, 1), z=round(nz, 1), r=round(r * s, 1)))

campus = dict(
    version=3, generated_by='rhul/tools/build_data.py',
    crs=dict(scene='x = Easting - %d, z = %d - Northing, y up; metres; OSGB36 British National Grid (EPSG:27700)' % (E0, N0),
             origin_bng=[E0, N0], origin_wgs84=[round(v, 6) for v in to_wgs.transform(E0, N0)[::-1]],
             fit=dict(method='least-squares similarity, old project frame -> BNG', scale=round(s, 5), rotation_deg=round(ROT_DEG, 3),
                      anchors=fit_report),
             note='Grid north is -z. True north differs from grid north by about 1.1 degrees here; the difference is ignored.'),
    grid=dict(GRID, cell_m=round(CELL_M, 4), classes={'0': 'outside campus', '1': 'lawn', '2': 'woodland', '3': 'road/car park',
                                                     '5': 'paving/hardstanding', '7': 'footpath'}),
    removed_map_symbols=removed_symbols,
    founders=dict(FOUNDERS, square=SQUARE), outline=outline, buildings=buildings_out, trees=trees, routes=routes, furniture=furn, ponds=M26['ponds'], access=access, alignment=dict(check=ALIGN['check'], control_points=len(ALIGN['control_points']), about=ALIGN['about']), sources=dict(map=M26['source'], method=M26['method'], road_links=[dict(name=r['name'], width_m=r['w'], width='estimated', basis=r['basis']) for r in M26['roads'] + M26.get('surveyed_roads', [])]),
    places=places, road_register=road_register, roads=roads, paths=paths, sidewalks=RN.side_runs(lambda x, z: len(walls_ix.query(Point(x, z), predicate='within')) > 0), road_edges=road_edges, extras=extras)
FS.paint(cls, fill); furn['lamps'] = [q for q in furn['lamps'] if math.dist(q[:2], (-94.0, -58.7)) > 1]   # Phase 5C: the square as mapped and photographed; no lamp stands in the middle of it
# Phase 5F: posts stand behind the kerb. The kerb is a smooth line through the cells of the road, so a post that is clear of the cells can still be on the wrong side of it
_kerb = [(a, b) for l in road_edges for a, b in zip(l, l[1:])]
def kerb_side(p):   # distance to the kerb, negative on the carriageway
    best = (9, 1)
    for a, b in _kerb:
        if abs(a[0] - p[0]) > 12 or abs(a[1] - p[1]) > 12: continue
        dx, dz = b[0] - a[0], b[1] - a[1]; l = dx * dx + dz * dz or 1e-9; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)); d = math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1])
        if d < best[0]: best = (d, 1 if (p[0] - a[0]) * dz >= (p[1] - a[1]) * dx else -1)
    return best[0] * best[1]
for k_ in ('bollards', 'lamps'):
    n_, keep = 0, []
    for p in furn[k_]:
        if kerb_side(p) < .3:
            c_ = [[round(p[0] + math.cos(q * math.pi / 12) * r, 2), round(p[1] + math.sin(q * math.pi / 12) * r, 2)] for r in np.arange(.1, 3, .1) for q in range(24)]
            c_ = [v for v in sorted(c_, key=lambda v: math.dist(v, p[:2])) if .35 <= kerb_side(v) and not in_solid(*v) and min((l.distance(Point(v)) for l in _sw), default=9) > .4]; n_ += 1
            if not c_: print('  no room behind the kerb for', k_, p); continue
            p = [*c_[0], *p[2:]]
        keep.append(p)
    print(k_, 'moved behind the kerb:', n_); furn[k_] = keep
os.makedirs(OUT, exist_ok=True)
json.dump(campus, open(os.path.join(OUT, 'campus.json'), 'w'), separators=(',', ':'))
cv2.imwrite(os.path.join(OUT, 'landcover.png'), cls)
print('wrote campus.json (%.0f KB) and landcover.png' % (os.path.getsize(os.path.join(OUT, 'campus.json')) / 1024))
print('names:', {k: sum(b.get('name_status') == k for b in buildings_out) for k in ('Verified', 'Secondary source only', 'Unverified')})
print('outline methods:', {m: sum(1 for b in buildings_out if b['outline'] == m) for m in {b['outline'] for b in buildings_out}})
print('map symbols removed from the buildings:', removed_symbols)

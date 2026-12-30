#!/usr/bin/env python3
"""Ground elevation for RHUL Campus Drive.

Step 1 (only when the survey tiles change):  python3 build_terrain.py --tiles <folder with the four GeoTIFFs>
  crops the 1 m tiles to the campus and stores them in tools/source/ as 16-bit PNGs (centimetres above Ordnance Datum):
    dtm_1m.png  bare earth       Environment Agency LIDAR Composite DTM 2022          SU97se, TQ07sw
    dsm_1m.png  roofs and trees  Environment Agency National LIDAR Programme DSM 2023 SU97se, TQ07sw (separate evidence, never used as ground)
    dtm_far.png bare earth every 25 m for the surroundings
Step 2 (after build_data.py):  python3 build_terrain.py
  samples the DTM on the campus grid, eases the ground under roads, sinks the ponds and writes
    data/terrain.json, data/terrain_near.bin, data/terrain_far.bin

Frame: scene x = Easting - 499900, z = 170500 - Northing, y = metres above Ordnance Datum Newlyn. Rows run north to south.
Pixel (0, 0) of a crop covers the square whose north-west corner is (E0, N1); heights belong to pixel centres.
"""
import json, os, sys, glob
import numpy as np, cv2
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'source'); OUT = os.path.join(HERE, '..', 'data')
E_ORG, N_ORG = 499900.0, 170500.0
CROP = dict(e0=499150, e1=500750, n0=170040, n1=171240)       # 1600 x 1200 m at 1 m
FAR = dict(e0=497900, e1=501900, n0=170000, n1=173000, step=25)
# the road bridge over the footpath, ends on solid ground (position: OpenStreetMap and the surface model). Phase 5B: centred on the mapped road and footway, which lie about 1.5 m east of the deck in the 2023 survey
BRIDGES = [dict(name='campus road over the footpath, south of the Medicine building', pts=[[147.7, 71.0], [151.7, 90.0]], w=8.2)]
NEAR = dict(x0=-700.0, z0=-700.0, x1=800.0, z1=440.0, step=3.0)  # campus features reach x -536..644, z -541..249


def tiles(folder, pattern):
    import tifffile
    out = []
    for p in sorted(glob.glob(os.path.join(folder, pattern))):
        with tifffile.TiffFile(p) as t:
            pg = t.pages[0]; sx, sy = pg.tags['ModelPixelScaleTag'].value[:2]; tie = pg.tags['ModelTiepointTag'].value
            out.append((tie[3], tie[4], sx, pg.asarray(), os.path.basename(p), str(pg.tags['GeoAsciiParamsTag'].value) if 'GeoAsciiParamsTag' in pg.tags else ''))
    assert out, 'no tiles match ' + pattern
    return out


def crop(ts, e0, e1, n0, n1):
    a = np.full((n1 - n0, e1 - e0), np.nan)
    for te, tn, s, arr, name, crs in ts:
        assert abs(s - 1) < 1e-6; h, w = arr.shape
        x0, x1 = max(e0, int(te)), min(e1, int(te) + w); y1, y0 = min(n1, int(tn)), max(n0, int(tn) - h)
        if x0 >= x1 or y0 >= y1: continue
        a[n1 - y1:n1 - y0, x0 - e0:x1 - e0] = arr[int(tn) - y1:int(tn) - y0, x0 - int(te):x1 - int(te)]
    a[(a < -50) | (a > 500)] = np.nan
    return a


def png(a, name):
    bad = np.isnan(a); print('%-12s %s  %.2f to %.2f m, %d missing' % (name, a.shape, np.nanmin(a), np.nanmax(a), bad.sum()))
    cv2.imwrite(os.path.join(SRC, name), np.where(bad, 0, np.round(a * 100)).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 9])


def load(name):
    a = cv2.imread(os.path.join(SRC, name), cv2.IMREAD_UNCHANGED).astype(np.float64) / 100; a[a == 0] = np.nan; return a


class Raster:
    """1 m crop with bilinear lookup in scene coordinates."""
    def __init__(self, a): self.a = a.astype(np.float32); self.x0 = CROP['e0'] - E_ORG; self.z0 = N_ORG - CROP['n1']
    def at(self, x, z):
        return ndimage.map_coordinates(self.a, [np.asarray(z, float) - self.z0 - 0.5, np.asarray(x, float) - self.x0 - 0.5], order=1, mode='nearest')


def extract(folder):
    d = tiles(folder, '*DTM*.tif'); s = tiles(folder, '*DSM*.tif')
    for t in d + s: print(t[4], t[3].shape, 'origin', t[0], t[1], t[5][:60])
    png(crop(d, CROP['e0'], CROP['e1'], CROP['n0'], CROP['n1']), 'dtm_1m.png'); png(crop(s, CROP['e0'], CROP['e1'], CROP['n0'], CROP['n1']), 'dsm_1m.png')
    big = crop(d, FAR['e0'], FAR['e1'], FAR['n0'], FAR['n1']); st = FAR['step']
    big = np.where(np.isnan(big), np.nanmean(big), big); big = cv2.GaussianBlur(big, (0, 0), st / 3)
    ix = np.clip(np.arange(0, FAR['e1'] - FAR['e0'] + 1, st), 0, big.shape[1] - 1); iy = np.clip(np.arange(0, FAR['n1'] - FAR['n0'] + 1, st), 0, big.shape[0] - 1)
    png(big[np.ix_(iy, ix)], 'dtm_far.png')


def grade(dtm, dsm, campus, cls):
    """The DTM is kept as surveyed except under roads (cross-fall and bumps eased over about 4 m, so a car sits level), under
    the tennis courts and courtyards (levelled) and inside ponds (sunk below the water line). Returns the adjusted heights and a change report."""
    R = Raster(dtm); G = campus['grid']; h, w = dtm.shape
    X, Z = np.meshgrid(np.arange(w) + R.x0 + 0.5, np.arange(h) + R.z0 + 0.5)
    det = G['a'] * G['e'] - G['b'] * G['d']; rx, rz = X - G['c'], Z - G['f']
    gx, gy = (G['e'] * rx - G['b'] * rz) / det, (-G['d'] * rx + G['a'] * rz) / det
    c = cv2.remap(cls, gx.astype(np.float32), gy.astype(np.float32), cv2.INTER_NEAREST, borderValue=0)
    road = (c == 3).astype(np.float64); out = dtm.copy(); rep = {}
    blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
    # bridge decks: a ground-only model removes them. Take the deck from the surface model where BRIDGES says the road crosses water,
    # and only where that surface agrees with the two banks (so parapets, cars and branches are left out).
    base = dtm.copy()
    for br in BRIDGES:
        (ax_, az_), (bx_, bz_) = br['pts']; L = np.hypot(bx_ - ax_, bz_ - az_); t = ((X - ax_) * (bx_ - ax_) + (Z - az_) * (bz_ - az_)) / L; off = np.abs((X - ax_) * (bz_ - az_) - (Z - az_) * (bx_ - ax_)) / L
        ya, yb = (float(R.at([p], [q])[0]) for p, q in br['pts']); line = ya + (yb - ya) * np.clip(t / L, 0, 1); k = (t >= 0) & (t <= L) & (off <= br['w'] / 2)
        ok = k & (np.abs(dsm - line) < 0.6); base = np.where(k, np.where(ok, dsm, line), base); rep['bridge: ' + br['name']] = dict(deck_m=round(float(np.median(dsm[ok])), 2), surveyed_share=round(float(ok.sum() / k.sum()), 2), ground_below_m=round(float(dtm[k].min()), 2))
    dtm = base; out = dtm.copy()
    m = road + 1e-6; sm = blur(dtm * m, 4.0) / blur(m, 4.0)            # average over the carriageway only
    d = ndimage.distance_transform_edt(road < 0.5); wgt = np.clip(1 - d / 5.0, 0, 1); wgt = wgt * wgt * (3 - 2 * wgt)
    ext = blur(sm * m, 2.5) / blur(m, 2.5); out = out * (1 - wgt) + np.where(road > 0, sm, ext) * wgt
    ch = np.abs(out - dtm)[road > 0]; rep['roads'] = dict(area_m2=int(road.sum()), change_median_m=round(float(np.median(ch)), 3), change_p95_m=round(float(np.percentile(ch, 95)), 2), change_max_m=round(float(ch.max()), 2))
    # Phase 5B: footpaths. The 1 m survey, read every 3 m, leaves short jumps of up to 70 % where a path runs along the top or foot of a wall or bank. Where a path (not steps)
    # climbs more than 15 % over 3 m its profile is evened out along its length; the two ends keep their height, and carriageways are not touched.
    acc, wt, peak, eased = np.zeros_like(out), np.zeros_like(out), np.zeros_like(out), 0
    for e in campus['paths']['edges']:
        if e[5] == 'steps' or e[6] in (713, 300) or e[2] < 5: continue
        p = np.array(e[4], float); s_ = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; n = max(4, int(s_[-1])); t = np.linspace(0, s_[-1], n + 1); px, pz = np.interp(t, s_, p[:, 0]), np.interp(t, s_, p[:, 1])
        y0 = ndimage.map_coordinates(out, [pz - R.z0 - .5, px - R.x0 - .5], order=1, mode='nearest'); st = s_[-1] / n; k3 = max(1, int(round(3 / st)))
        if n <= k3 or np.abs(y0[k3:] - y0[:-k3]).max() / (k3 * st) < .15: continue
        base = np.linspace(y0[0], y0[-1], n + 1); y1 = base + ndimage.gaussian_filter1d(np.r_[-(y0 - base)[::-1][:-1], y0 - base, -(y0 - base)[::-1][1:]], 4 / st)[n:2 * n + 1]; eased += 1
        for x, z, y in zip(px, pz, y1):
            i0, j0 = int(x - R.x0 - 4), int(z - R.z0 - 4); jj, ii = np.mgrid[max(0, j0):j0 + 9, max(0, i0):i0 + 9]; d_ = np.hypot(ii + R.x0 + .5 - x, jj + R.z0 + .5 - z); g_ = np.clip(1 - (d_ - 1.2) / 2.3, 0, 1); acc[jj, ii] += g_ * y; wt[jj, ii] += g_; peak[jj, ii] = np.maximum(peak[jj, ii], g_)
    k = (wt > 0) & (road == 0); out = np.where(k, out * (1 - peak) + acc / np.maximum(wt, 1e-6) * peak, out); rep['footpaths'] = dict(evened_out=eased)
    def poly(pts):
        k = np.zeros((h, w), np.uint8); cv2.fillPoly(k, [np.round((np.array(pts) - [R.x0 + 0.5, R.z0 + 0.5]) * 16).astype(np.int32)], 1, shift=4); return k > 0
    F = campus['founders']; ax, az = F['axis']; cx, cz = F['centre']; toS = lambda lx, lz: [cx + lx * az + lz * ax, cz - lx * ax + lz * az]
    pads = []
    for s in (-1, 1):
        q, half = F['quad_spacing'] / 2 * s, F['dims']['Q'] / 2; pads.append(('north quad' if s < 0 else 'south quad', [toS(a * F['dims']['WQ'] / 2, q + b * half) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 1.5))
    tx, tz, tr = campus['extras']['tennis']; co, si = np.cos(tr), np.sin(tr); pads.append(('tennis courts', [[tx + a * co + b * si, tz - a * si + b * co] for a, b in ((-18.5, -16.5), (18.5, -16.5), (18.5, 16.5), (-18.5, 16.5))], 5.0))
    for name, pts, ease in pads:
        k = poly(pts); y = float(np.median(dtm[k])); span = [round(float(v), 2) for v in np.percentile(dtm[k], (5, 95))]
        if 'quad' in name:  # keep the real fall along the court, remove only bumps and cross-fall
            u = ((X - cx) * ax + (Z - cz) * az); in_ = k & (np.abs(u - F['quad_spacing'] / 2 * (-1 if 'north' in name else 1)) < 20); co_ = np.polyfit(u[in_], dtm[in_], 1); y = np.polyval(co_, u)
        d = ndimage.distance_transform_edt(~k); g = np.clip(1 - d / ease, 0, 1); out = out * (1 - g) + y * g; rep[name] = dict(level_m=round(float(np.median(np.broadcast_to(y, k.shape)[k])), 2), surveyed_range_m=span)
    # service-6: the survey's bare-ground layer took part of this building's low flat roof (55.0 m) for ground. Keep the ground under it no higher than the 54.1 m beside its west wall
    for b in campus['buildings']:
        if b['id'] == 'service-6': k = ndimage.binary_dilation(poly(b['o']), iterations=2); rep['service-6'] = dict(level_m=54.1, surveyed_range_m=[round(float(v), 2) for v in np.percentile(dtm[k], (5, 95))]); out = np.where(k, np.minimum(out, 54.1), out)
    # Car Park 9, under Gowar: the ground inside follows the road in front of it. The survey has no ground under a building; it had been filled in from the higher courtyard side
    for b in campus['buildings']:
        for u in b.get('undercroft', []):
            k = ndimage.binary_dilation(poly(u['o']), iterations=2) & (ndimage.binary_dilation(poly(b['o']), iterations=1)); fr = np.array([[b['o'][i][a] + (b['o'][(i + 1) % len(b['o'])][a] - b['o'][i][a]) * t for a in (0, 1)] for i, t0, t1 in u['cut'] for t in np.linspace(t0, t1, 24)])
            c0 = np.mean(u['o'], 0); fr = fr[np.linalg.norm(fr - c0, axis=1) > 0]; jj, ii = np.where(k); lev = []
            for j, i in zip(jj, ii):
                q = fr[np.argmin((fr[:, 0] - X[j, i]) ** 2 + (fr[:, 1] - Z[j, i]) ** 2)]; lev.append(float(out[int(q[1] - R.z0), int(q[0] - R.x0)]))
            lev = np.clip(lev, u['ground'][0] - .1, u['ground'][1] + .1); rep['car park 9, strip %d' % u['way']] = dict(level_m=[round(float(lev.min()), 2), round(float(lev.max()), 2)], filled_in_before_m=[round(float(v), 2) for v in np.percentile(out[k], (5, 95))]); out = out.copy(); out[jj, ii] = lev
    for p in campus['ponds']:
        k = poly(p['o']); ringd = ndimage.distance_transform_edt(~k); rim = (ringd > 1) & (ringd < 4); y = round(float(min(np.percentile(dtm[k], 40), np.percentile(dtm[rim], 15))), 2); p['level'] = y
        ins = ndimage.distance_transform_edt(k); out = np.where(k, np.minimum(out, y - np.clip(ins / 4, 0.12, 0.9)), out); out = np.where(rim | ((ringd > 0) & (ringd <= 1)), np.maximum(out, y + 0.06), out); rep['pond ' + p.get('name', p.get('id', ''))] = dict(water_level_m=y)
    return out, rep, c


def main():
    campus = json.load(open(os.path.join(OUT, 'campus.json'))); cls = cv2.imread(os.path.join(OUT, 'landcover.png'), cv2.IMREAD_UNCHANGED)
    dtm = load('dtm_1m.png'); miss = int(np.isnan(dtm).sum()); assert miss == 0, '%d heights missing inside the campus crop' % miss
    adj, rep, c = grade(dtm, load('dsm_1m.png'), campus, cls)
    n = NEAR; w = int(round((n['x1'] - n['x0']) / n['step'])) + 1; h = int(round((n['z1'] - n['z0']) / n['step'])) + 1
    X, Z = np.meshgrid(n['x0'] + np.arange(w) * n['step'], n['z0'] + np.arange(h) * n['step']); near = Raster(cv2.GaussianBlur(adj, (0, 0), 0.8)).at(X, Z)
    raw = Raster(dtm).at(X, Z); far = load('dtm_far.png'); assert np.isfinite(far).all()
    np.round(near * 100).astype('<u2').tofile(os.path.join(OUT, 'terrain_near.bin')); np.round(far * 100).astype('<u2').tofile(os.path.join(OUT, 'terrain_far.bin'))
    checks = []
    for name, E, N, noted in [("Founder's listing point", 499748, 170506, 54.43), ('Queen Victoria statue, North Quad', 499725, 170529, 55.70), ('Holloway statues, South Quad', 499772, 170480, 53.69), ('Main gate and lodge', 499644, 170594, 58.78), ('1893 swimming pool', 499864, 170373, 38.97)]:
        checks.append(dict(name=name, easting=E, northing=N, surveyed_m=round(float(Raster(dtm).at(np.array([E - E_ORG]), np.array([N_ORG - N]))[0]), 2), prepared_earlier_m=noted, grid_m=round(float(Raster(adj).at(np.array([E - E_ORG]), np.array([N_ORG - N]))[0]), 2)))
    meta = dict(source='Environment Agency LIDAR Composite DTM 2022, 1 m (tiles SU97se, TQ07sw)', licence='Contains Environment Agency information © Environment Agency and database right 2022, Open Government Licence v3.0',
                crs='EPSG:27700', vertical_datum='Ordnance Datum Newlyn; scene y equals this elevation with no offset', encoding='unsigned 16-bit little-endian, centimetres; rows north to south, columns west to east',
                near=dict(x0=n['x0'], z0=n['z0'], step=n['step'], w=w, h=h, min_m=round(float(near.min()), 2), max_m=round(float(near.max()), 2), mean_m=round(float(near.mean()), 2)),
                far=dict(x0=FAR['e0'] - E_ORG, z0=N_ORG - FAR['n1'], step=float(FAR['step']), w=far.shape[1], h=far.shape[0], min_m=round(float(far.min()), 2), max_m=round(float(far.max()), 2)),
                fallback='Outside the far grid (more than 1.9 km north, 2 km east or west, 0.5 km south of the campus) the nearest surveyed edge height is repeated. No campus feature lies there.',
                adjustments=rep, resampling_change_m=dict(median=round(float(np.median(np.abs(near - raw))), 3), p95=round(float(np.percentile(np.abs(near - raw), 95)), 2)), control_points=checks)
    json.dump(meta, open(os.path.join(OUT, 'terrain.json'), 'w'), indent=1, ensure_ascii=False); json.dump(campus, open(os.path.join(OUT, 'campus.json'), 'w'), separators=(',', ':'))
    print(json.dumps({k: meta[k] for k in ('near', 'far', 'adjustments', 'resampling_change_m', 'control_points')}, indent=1))


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--tiles': extract(sys.argv[2])
    else: main()

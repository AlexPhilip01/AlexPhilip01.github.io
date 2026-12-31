// The bodywork of every car, van and taxi: a small surface modeller and the shapes made with it.
//
// A car body is a handful of large, calm surfaces that meet in creases, with everything else cut into them. So here:
//   the ring     one surface round the lower body, from the middle of the front, round the corner, along the side and round to the middle of the back
//   the lids     bonnet and boot (or tailgate shelf), each a patch stretched between the ring and the cabin
//   the shelf    the shoulder between the ring and the side windows
//   the cabin    windscreen, pillars, side windows and rear window as one leaning surface, closed by the roof
// Doors, lamps, grille, intakes, windows and wheel arches are polygons cut out of those surfaces, with edges that turn inward and something real behind.
// Every outline is an original design in ordinary proportions. No maker's shapes are traced and no badges are used.
import { T, clamp } from './util.js';

const V3 = (x, y, z) => [x, y, z], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// smooth curve through [x, value], x rising; monotone between points so that it never overshoots
export const curve = (P, flat = false) => { const n = P.length, D = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])), M = P.map((_, i) => i === 0 ? D[0] : i === n - 1 ? D[n - 2] : D[i - 1] * D[i] <= 0 ? 0 : 2 * D[i - 1] * D[i] / (D[i - 1] + D[i])); if (flat) M[0] = M[n - 1] = 0; return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, u = t * t, w = u * t; return P[i][1] * (2 * w - 3 * u + 1) + M[i] * h * (w - 2 * u + t) + P[i + 1][1] * (3 * u - 2 * w) + M[i + 1] * h * (w - u); }; };
// smooth line in space through points, by the point's number (0, 1, 2...)
const line = P => { const c = [0, 1, 2].map(k => curve(P.map((p, i) => [i, p[k]]), k > 0)); /* level where it crosses the middle of the car */ return s => [c[0](s), c[1](s), c[2](s)]; };

// ---------------------------------------------------------------- polygons in the plane of a surface
const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const cutBy = (poly, a, b, inner) => { const o = [], k = inner ? 1 : -1; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], u = side(a, b, p) * k, v = side(a, b, q) * k; if (u >= 0) o.push(p); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; }, ccw = p => area(p) < 0 ? p.slice().reverse() : p;
const box = p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))], apart = (a, b) => a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2];
// a band of the given width along a line, as four-sided pieces: the gaps round doors and lids. m: metres for one unit of each axis
export const band = (pts, w, m = [1, 1]) => { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], dx = (b[0] - a[0]) * m[0], dy = (b[1] - a[1]) * m[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2 / m[0], ny = dx / l * w / 2 / m[1], ex = dx / l * w * 0.3 / m[0], ey = dy / l * w * 0.3 / m[1]; o.push(ccw([[a[0] - nx - ex, a[1] - ny - ey], [b[0] - nx + ex, b[1] - ny + ey], [b[0] + nx + ex, b[1] + ny + ey], [a[0] + nx - ex, a[1] + ny - ey]])); } return o; };
export const round = (cx, cy, rx, ry = rx, n = 20) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * Math.PI * 2) * rx, cy + Math.sin(i / n * Math.PI * 2) * ry]);
// corners taken off a polygon
export const soften = (p, r = 0.2, n = 3) => { p = ccw(p); const o = []; p.forEach((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length]; for (let k = 0; k <= n; k++) { const t = k / n, u = [b[0] + (a[0] - b[0]) * r, b[1] + (a[1] - b[1]) * r], v = [b[0] + (c[0] - b[0]) * r, b[1] + (c[1] - b[1]) * r]; o.push([u[0] * (1 - t) ** 2 + 2 * b[0] * t * (1 - t) + v[0] * t * t, u[1] * (1 - t) ** 2 + 2 * b[1] * t * (1 - t) + v[1] * t * t]); } }); return o; };

// ---------------------------------------------------------------- the skin
// collects triangles by material, on both sides of the car
export class Skin {
  constructor() { this.m = {}; this.count = 0; }
  tri(mat, P, N) { const g = cross(sub(P[1], P[0]), sub(P[2], P[0])); if (Math.hypot(...g) < 1e-9) return; const o = dot(g, N[0]) + dot(g, N[1]) + dot(g, N[2]) < 0 ? [0, 2, 1] : [0, 1, 2], b = this.m[mat] || (this.m[mat] = { p: [], n: [] }); for (const s of [1, -1]) for (const i of s > 0 ? o : [o[0], o[2], o[1]]) { b.p.push(P[i][0] * s, P[i][1], P[i][2]); b.n.push(N[i][0] * s, N[i][1], N[i][2]); } this.count += 2; }
  quad(mat, P, N) { this.tri(mat, [P[0], P[1], P[2]], [N[0], N[1], N[2]]); this.tri(mat, [P[0], P[2], P[3]], [N[0], N[2], N[3]]); }
  geometry(mat) { const b = this.m[mat]; if (!b) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); return g; }
}
// S(u, v) -> point; us: columns; rows(u) -> list of v, as many in every column; out: a point inside the car, to know which way is out
export class Surface {
  constructor(S, us, rows, middle) { Object.assign(this, { S, us, rows }); const n = this.raw((us[0] + us[us.length - 1]) / 2, (r => (r[0] + r[r.length - 1]) / 2)(rows((us[0] + us[us.length - 1]) / 2))), p = S((us[0] + us[us.length - 1]) / 2, (r => (r[0] + r[r.length - 1]) / 2)(rows((us[0] + us[us.length - 1]) / 2))); this.flip = dot(n, sub(p, middle)) < 0 ? -1 : 1; }
  raw(u, v, e = 0.002) { return unit(cross(sub(this.S(u + e, v), this.S(u - e, v)), sub(this.S(u, v + e), this.S(u, v - e)))); }
  n(u, v, e) { const n = this.raw(u, v, e); return [n[0] * this.flip, n[1] * this.flip, n[2] * this.flip]; }
  at(u, v, off = 0) { const p = this.S(u, v); if (!off) return p; const n = this.n(u, v); return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off]; }
  // cuts: { poly, depth, floor, wall, wallMat, inner: [cuts] }. The skin is left whole outside them; inside, the floor lies deeper by depth
  draw(skin, mat, cuts = []) {
    cuts = cuts.map(function prep(c) { const poly = ccw(c.poly); return { ...c, poly, b: box(poly), inner: (c.inner || []).map(prep) }; }); const R = this.us.map(u => this.rows(u));
    for (let i = 0; i + 1 < this.us.length; i++) for (let j = 0; j + 1 < R[0].length; j++) {
      const u0 = this.us[i], u1 = this.us[i + 1], a0 = R[i][j], a1 = R[i][j + 1], b0 = R[i + 1][j], b1 = R[i + 1][j + 1]; if (a1 - a0 < 1e-6 && b1 - b0 < 1e-6) continue;
      const C = [this.S(u0, a0), this.S(u1, b0), this.S(u1, b1), this.S(u0, a1)], cen = [(u0 + u1) / 2, (a0 + a1 + b0 + b1) / 4];
      // positions come from the four corners, so that pieces of neighbouring cells meet exactly; the shading comes from the surface itself, a little inside the cell so that creases stay sharp
      const pos = q => { const a = (q[0] - u0) / (u1 - u0), lo = a0 + (b0 - a0) * a, hi = a1 + (b1 - a1) * a, b = hi - lo < 1e-7 ? 0 : clamp((q[1] - lo) / (hi - lo), 0, 1); return [0, 1, 2].map(k => (C[0][k] * (1 - a) + C[1][k] * a) * (1 - b) + (C[3][k] * (1 - a) + C[2][k] * a) * b); }, nor = q => this.n(q[0] + (cen[0] - q[0]) * 0.07, q[1] + (cen[1] - q[1]) * 0.07);
      this.fill(skin, mat, ccw([[u0, a0], [u1, b0], [u1, b1], [u0, a1]]), cuts, 0, pos, nor);
    }
    const walls = (l, base) => { for (const c of l) { const d = base + (c.depth || 0); if (c.wall !== false && c.depth) this.wall(skin, c.wallMat || mat, c.poly, base, d, c.skip); walls(c.inner, d); } }; walls(cuts, 0); return this;
  }
  fill(skin, mat, poly, cuts, depth, pos, nor) {
    let left = [poly]; for (const c of cuts) { const next = []; for (const p of left) { if (p.length < 3 || apart(box(p), c.b)) { next.push(p); continue; } let r = p; for (let i = 0; i < c.poly.length && r.length > 2; i++) { const a = c.poly[i], b = c.poly[(i + 1) % c.poly.length], o = cutBy(r, a, b, false); if (o.length > 2 && Math.abs(area(o)) > 1e-9) next.push(o); r = cutBy(r, a, b, true); } if (r.length > 2 && Math.abs(area(r)) > 1e-9 && (c.floor || c.inner.length)) this.fill(skin, c.floor, r, c.inner, depth + (c.depth || 0), pos, nor); } left = next; }
    if (!mat) return; for (const p of left) { if (p.length < 3) continue; const N = p.map(nor), P = p.map((q, i) => { const a = pos(q); return depth ? [a[0] - N[i][0] * depth, a[1] - N[i][1] * depth, a[2] - N[i][2] * depth] : a; }); for (let i = 1; i + 1 < p.length; i++) skin.tri(mat, [P[0], P[i], P[i + 1]], [N[0], N[i], N[i + 1]]); }
  }
  // the same surface as seen from inside the car, a little within it: headlining and pillar trim
  lining(skin, mat, cuts, off = 0.016) { const t = new Skin(); this.draw(t, mat, cuts.map(c => ({ poly: c.inner && c.inner.length ? c.inner[0].poly : c.poly }))); const b = t.m[mat], o = skin.m[mat] || (skin.m[mat] = { p: [], n: [] }); for (let i = 0; i < b.p.length; i += 9) for (const k of [0, 6, 3]) for (let j = 0; j < 3; j++) { o.p.push(b.p[i + k + j] - b.n[i + k + j] * off); o.n.push(-b.n[i + k + j]); } }
  // the edge that turns inward. skip(a, b): no edge there (on the middle line of the car, or below the sill)
  wall(skin, mat, poly, d0, d1, skip) { for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (skip && skip(a, b)) continue; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08)); for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n), P = [this.at(...p, -d0), this.at(...q, -d0), this.at(...q, -d1), this.at(...p, -d1)], m = unit(cross(sub(P[1], P[0]), sub(P[3], P[0]))), cx = poly.reduce((s, z) => s + z[0], 0) / poly.length, cy = poly.reduce((s, z) => s + z[1], 0) / poly.length, inw = sub(this.S(cx, cy), P[0]), N = dot(m, inw) < 0 ? m.map(v => -v) : m; skin.quad(mat, P, [N, N, N, N]); } } }
  // a strip or panel laid on the surface, off metres above it
  lay(skin, mat, poly, off = 0.002, thick = 0) { poly = ccw(poly); const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]), P = poly.map(p => this.at(...p, off)), N = poly.map(p => this.n(...p)), Q = this.at(...c, off), M = this.n(...c); for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; skin.tri(mat, [Q, P[i], P[j]], [M, N[i], N[j]]); if (thick) { const a = this.at(...poly[i], off - thick), b = this.at(...poly[j], off - thick), m = unit(cross(sub(P[j], P[i]), sub(a, P[i]))), o = dot(m, sub(P[i], Q)) < 0 ? m.map(v => -v) : m; skin.quad(mat, [P[i], P[j], b, a], [o, o, o, o]); } } }
  // a rounded trim along a line on the surface
  trim(skin, mat, pts, r = 0.006, off = 0, n = 5) { const L = pts.map(p => this.at(...p, off)), F = pts.map(p => this.n(...p)); rod(skin, mat, L, r, n, F); }
}
// a round bar through points; up: a direction for each, to start the ring from
export function rod(skin, mat, L, r, n = 6, F = null) { const ring = L.map((p, i) => { const d = unit(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])), u0 = F ? F[i] : Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w = unit(cross(d, u0)), u = cross(w, d); return Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, m = [0, 1, 2].map(j => u[j] * Math.cos(a) + w[j] * Math.sin(a)); return [[0, 1, 2].map(j => p[j] + m[j] * r), m]; }); }); for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, q = [ring[i][k], ring[i + 1][k], ring[i + 1][j], ring[i][j]]; skin.quad(mat, q.map(e => e[0]), q.map(e => e[1])); } }

// ---------------------------------------------------------------- the shapes
// All lists run from the front (+z) to the back. Heights are metres above the road
const SALOON = {
  L: 4.96, W: 1.88, H: 1.445, axles: [1.6, -1.36], R: 0.35, tw: 0.25, gap: 0.035,
  plan: [[0, 2.48], [0.34, 2.462], [0.62, 2.405], [0.78, 2.29], [0.862, 2.1], [0.905, 1.8], [0.928, 1.4], [0.94, 0.8], [0.94, 0], [0.94, -0.8], [0.937, -1.4], [0.912, -1.9], [0.865, -2.22], [0.77, -2.37], [0.58, -2.44], [0.3, -2.473], [0, -2.48]],
  edge: [[-2.48, 1.035], [-2.2, 1.03], [-1.6, 1.0], [-0.9, 0.975], [0, 0.955], [0.8, 0.94], [1.4, 0.912], [1.9, 0.872], [2.25, 0.832], [2.48, 0.812]], floor: [[-2.48, 0.29], [-2, 0.23], [-1, 0.185], [1.6, 0.185], [2.1, 0.19], [2.48, 0.205]],
  crease: [[-2.48, 0.945], [-2.0, 0.90], [-1, 0.865], [0, 0.84], [1.2, 0.815], [2.0, 0.775], [2.48, 0.745]],
  sideD: [[0.15, 0.10], [0.2, 0.052], [0.25, 0.026], [0.31, 0.024], [0.38, 0.031], [0.5, 0.026], [0.64, 0.012], [0.76, 0.001], [0.84, 0]], roll: 0.075,
  frontD: [[0.17, 0.12], [0.22, 0.06], [0.27, 0.02], [0.33, 0.004], [0.4, 0], [0.46, 0.012], [0.53, 0.026], [0.66, 0.032], [0.745, 0.044], [0.79, 0.062]], rearD: [[0.22, 0.13], [0.3, 0.055], [0.38, 0.016], [0.46, 0], [0.55, 0.004], [0.6, 0.03], [0.7, 0.045], [0.82, 0.045], [0.92, 0.03], [0.97, 0.02], [1.03, 0.028]],
  // the foot of the cabin and the edge of the roof, matched point by point: middle of the windscreen, its corner, the side, the corner of the rear window, its middle
  base: [[0, 0.985, 1.17], [0.36, 0.98, 1.125], [0.62, 0.968, 1.0], [0.79, 0.955, 0.80], [0.815, 0.962, 0.2], [0.82, 0.972, -0.4], [0.81, 0.985, -1.0], [0.765, 1.0, -1.50], [0.63, 1.028, -1.78], [0.36, 1.044, -1.885], [0, 1.048, -1.915]],
  top: [[0, 1.408, 0.30], [0.28, 1.402, 0.275], [0.47, 1.388, 0.215], [0.565, 1.372, 0.10], [0.594, 1.393, -0.16], [0.594, 1.397, -0.50], [0.582, 1.383, -0.84], [0.552, 1.350, -1.10], [0.46, 1.345, -1.25], [0.26, 1.354, -1.30], [0, 1.357, -1.315]],
  crown: 0.05, bulge: 0.022, noseZ: 1, doors: [0.93, -0.17, -1.04], glass: 'saloon', boot: true, lift: 0
};
const map = (S, f, o = {}) => { const m2 = (l, g) => l.map(p => g(p)); return { ...S, plan: m2(S.plan, ([x, z]) => [f.x(x), f.z(z)]), edge: m2(S.edge, ([z, y]) => [f.z(z), f.y(y)]), floor: m2(S.floor, ([z, y]) => [f.z(z), f.low(y)]), crease: m2(S.crease, ([z, y]) => [f.z(z), f.y(y)]), sideD: m2(S.sideD, ([y, d]) => [f.y(y), d]), frontD: m2(S.frontD, ([y, d]) => [f.y(y), d]), rearD: m2(S.rearD, ([y, d]) => [f.y(y), d]), base: m2(S.base, ([x, y, z]) => [f.x(x), f.y(y), f.z(z)]), top: m2(S.top, ([x, y, z]) => [f.x(x), f.roof ? f.roof(y) : f.y(y), f.z(z)]), axles: S.axles.map(f.z), doors: S.doors.map(f.z), ...o }; };
// a tall five-door car: the security cars, and with other measures the small hatchback, the family car, the estate taxi
const TALL = {
  L: 4.42, W: 1.83, H: 1.60, axles: [1.36, -1.27], R: 0.345, tw: 0.225, gap: 0.04,
  plan: [[0, 2.21], [0.34, 2.195], [0.6, 2.145], [0.755, 2.04], [0.838, 1.86], [0.88, 1.6], [0.902, 1.25], [0.915, 0.7], [0.915, 0], [0.915, -0.7], [0.912, -1.25], [0.892, -1.7], [0.85, -2.0], [0.765, -2.125], [0.58, -2.18], [0.3, -2.205], [0, -2.21]],
  edge: [[-2.21, 0.985], [-1.9, 1.02], [-1.3, 1.02], [-0.6, 1.0], [0.3, 0.985], [0.9, 0.97], [1.4, 0.945], [1.8, 0.905], [2.05, 0.872], [2.21, 0.855]], floor: [[-2.21, 0.32], [-1.8, 0.27], [-1, 0.235], [1.3, 0.235], [1.9, 0.24], [2.21, 0.255]],
  crease: [[-2.21, 0.93], [-1.8, 0.93], [-1, 0.90], [0, 0.875], [1, 0.86], [1.8, 0.82], [2.21, 0.79]],
  sideD: [[0.2, 0.08], [0.26, 0.035], [0.32, 0.018], [0.4, 0.018], [0.47, 0.03], [0.6, 0.026], [0.74, 0.01], [0.84, 0.001], [0.9, 0]], roll: 0.065,
  frontD: [[0.21, 0.12], [0.26, 0.06], [0.31, 0.02], [0.37, 0.004], [0.44, 0], [0.5, 0.010], [0.57, 0.022], [0.70, 0.028], [0.785, 0.04], [0.83, 0.058]], rearD: [[0.26, 0.12], [0.33, 0.05], [0.41, 0.012], [0.5, 0], [0.6, 0.002], [0.66, 0.028], [0.76, 0.045], [0.88, 0.052], [0.98, 0.07]],
  base: [[0, 1.03, 1.20], [0.36, 1.025, 1.155], [0.62, 1.01, 1.02], [0.785, 0.99, 0.80], [0.81, 0.995, 0.2], [0.815, 1.01, -0.4], [0.81, 1.03, -1.1], [0.785, 1.05, -1.72], [0.68, 1.045, -2.02], [0.38, 1.03, -2.095], [0, 1.03, -2.115]],
  top: [[0, 1.545, 0.42], [0.3, 1.54, 0.395], [0.50, 1.528, 0.33], [0.602, 1.515, 0.19], [0.628, 1.54, -0.12], [0.63, 1.545, -0.5], [0.622, 1.54, -1.1], [0.60, 1.52, -1.55], [0.51, 1.51, -1.73], [0.3, 1.525, -1.80], [0, 1.53, -1.82]],
  crown: 0.045, bulge: 0.026, doors: [0.90, -0.18, -1.02], glass: 'tall', boot: false, lift: 0.09
};
const sc = (L, W, dy, ky, S = TALL) => { const kz = L / S.L, kx = W / S.W; return { x: x => x * kx, z: z => z * kz, y: y => y + dy, low: y => y + dy * 0.8, roof: y => (y - 1.0) * ky + 1.0 + dy }; };
export const SHAPE = {
  saloon: SALOON, patrol: TALL,
  executive: map(SALOON, sc(4.72, 1.84, 0, 1, SALOON), { L: 4.72, W: 1.84, H: 1.445, R: 0.33, tw: 0.225 }),
  hatch: map(TALL, sc(4.03, 1.76, -0.03, 0.93), { glass: 'hatch', L: 4.03, W: 1.76, H: 1.50, R: 0.31, tw: 0.2, lift: 0.04 }),
  suv: map(TALL, sc(4.66, 1.9, 0.09, 1), { L: 4.66, W: 1.9, H: 1.70, R: 0.375, tw: 0.24, lift: 0.17 }),
  taxi: map(TALL, sc(4.6, 1.84, -0.035, 0.97), { L: 4.6, W: 1.84, H: 1.56, R: 0.325, tw: 0.21, lift: 0.06 }),
  van: { ...TALL, L: 5.4, W: 2.0, H: 2.34, axles: [1.78, -1.55], R: 0.34, tw: 0.22, gap: 0.045,
    plan: [[0, 2.7], [0.4, 2.68], [0.7, 2.6], [0.86, 2.46], [0.94, 2.25], [0.975, 1.9], [0.99, 1.4], [1.0, 0.7], [1.0, 0], [1.0, -0.7], [1.0, -1.4], [0.998, -2.2], [0.99, -2.6], [0.95, -2.675], [0.7, -2.695], [0.3, -2.7], [0, -2.7]],
    edge: [[-2.7, 1.16], [-2, 1.16], [0, 1.15], [1.3, 1.13], [1.9, 1.08], [2.3, 1.03], [2.7, 0.985]], floor: [[-2.7, 0.34], [-2, 0.29], [1.5, 0.27], [2.7, 0.27]], crease: [[-2.7, 1.06], [0, 1.05], [1.5, 1.02], [2.2, 0.95], [2.7, 0.9]],
    sideD: [[0.22, 0.09], [0.29, 0.03], [0.36, 0.014], [0.5, 0.016], [0.58, 0.028], [0.62, 0.03], [0.68, 0.014], [0.9, 0.004], [1.04, 0]], roll: 0.03, frontD: [[0.22, 0.13], [0.28, 0.06], [0.34, 0.015], [0.44, 0], [0.56, 0.008], [0.64, 0.03], [0.8, 0.04], [0.9, 0.055], [0.99, 0.08]], rearD: [[0.3, 0.06], [0.4, 0], [0.55, 0], [0.6, 0.025], [1.16, 0.028]],
    base: [[0, 1.17, 2.12], [0.42, 1.165, 2.06], [0.72, 1.155, 1.90], [0.925, 1.145, 1.62], [0.955, 1.155, 1.0], [0.962, 1.16, 0.3], [0.965, 1.165, -0.8], [0.965, 1.165, -2.0], [0.94, 1.165, -2.60], [0.55, 1.165, -2.66], [0, 1.165, -2.67]],
    top: [[0, 2.08, 1.27], [0.4, 2.075, 1.24], [0.68, 2.06, 1.16], [0.80, 2.04, 1.00], [0.845, 2.17, 0.55], [0.865, 2.22, 0.1], [0.87, 2.225, -0.9], [0.87, 2.22, -2.0], [0.845, 2.2, -2.54], [0.5, 2.21, -2.60], [0, 2.215, -2.61]], crown: 0.10, bulge: 0.02, doors: [1.50, 0.42, -0.72], glass: 'van', boot: false, lift: 0.3 }
};
SHAPE.hatch.roll = 0.055;

export function shapeOf(kind) {
  const Q = SHAPE[kind], O = Q.plan, P = line(O.map(([x, z]) => [x, 0, z])), n = 700, A = [0], X = [], Z = []; for (let i = 0; i <= n; i++) { const p = P(i / n * (O.length - 1)); X.push(p[0]); Z.push(p[2]); if (i) A.push(A[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])); }
  const Tm = A[n], find = t => { let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; A[m] > t ? b = m : a = m; } return a; }, lut = (L, t) => { t = clamp(t, 0, Tm); const i = find(t), f = (t - A[i]) / (A[i + 1] - A[i] || 1); return L[i] + (L[i + 1] - L[i]) * f; };
  // direction outward, smoothed so that the shading has no steps
  const NX = [], NZ = []; for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 6), b = Math.min(n, i + 6); let dx = X[b] - X[a], dz = Z[b] - Z[a]; if (i < 6) { dx = X[b] + X[6 - i]; dz = Z[b] - Z[6 - i]; } if (i > n - 6) { const k = i + 6 - n; dx = -X[n - k] - X[a]; dz = Z[n - k] - Z[a]; } const l = Math.hypot(dx, dz) || 1; NX.push(-dz / l); NZ.push(dx / l); }
  const tz = z => { let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; Z[m] < z ? b = m : a = m; } const f = (Z[a] - z) / (Z[a] - Z[b] || 1); return A[a] + (A[b] - A[a]) * f; }, tx = (x, rear) => { let a = rear ? n : 0, b = n >> 1; while (Math.abs(b - a) > 1) { const m = (a + b) >> 1; X[m] < x ? a = m : b = m; } const f = (x - X[a]) / (X[b] - X[a] || 1); return A[a] + (A[b] - A[a]) * f; };
  const edge = curve(Q.edge.slice().sort((a, b) => a[0] - b[0])), floor = curve(Q.floor), crease = curve(Q.crease), sd = curve(Q.sideD), fd = curve(Q.frontD), rd = curve(Q.rearD), arch = Q.R + Q.gap;
  const zOf = t => lut(Z, t), hi = t => edge(zOf(t)), lo = t => floor(zOf(t)), kink = t => Math.min(hi(t) - 0.03, crease(zOf(t)));
  // how far the skin lies inside the plan outline at a height: from the sections of the side, the front and the back, by the way the outline faces
  const swell = z => { let f = 0; for (const a of Q.axles) { const d = Math.abs(z - a); f = Math.max(f, Math.exp(-((Math.max(0, d - arch * 0.75) / 0.16) ** 2))); } return f; };
  const inset = (t, y) => { const nz = lut(NZ, t), wf = nz > 0 ? nz * nz : 0, wr = nz < 0 ? nz * nz : 0, ws = 1 - wf - wr, h = hi(t), k = kink(t), above = Math.max(0, y - k), r = clamp((y - (h - 0.05)) / 0.05, 0, 1); let d = ws * (sd(y) + above * 0.42 - 0.013 * swell(zOf(t)) * sm(k + 0.04, k - 0.1, y)) + wf * (fd(y)) + wr * (rd(y)); d += (Q.roll - 0.02) * r * r * (ws + 0.5 * wf + 0.25 * wr); return d; };
  const ring = (t, y) => { const d = inset(t, y); return [Math.max(0, lut(X, t) - lut(NX, t) * d), y, lut(Z, t) - lut(NZ, t) * d]; };
  const B = line(Q.base), Tp = line(Q.top), N = Q.base.length - 1, cabin = (u, v) => { const a = B(u * N), b = Tp(u * N), e = 0.0015, p = B(Math.max(0, u - e) * N), q = B(Math.min(1, u + e) * N), dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, k = Q.bulge * Math.sin(Math.PI * Math.min(1, v)) * (u > 0.002 && u < 0.998 ? 1 : 1); return [a[0] + (b[0] - a[0]) * v - dz / l * k, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v + dx / l * k]; };
  return { Q, Tm, tz, tx, zOf, hi, lo, kink, ring, cabin, base: B, topLine: Tp, N, arch, edge, nz: t => lut(NZ, t), width: z => ring(tz(z), Math.min(hi(tz(z)) - 0.12, 0.7))[0] };
}

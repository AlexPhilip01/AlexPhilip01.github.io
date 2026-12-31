// Trees. Positions and heights: campus map symbols and the 2023 surface model (campus.json), the surface model outside the campus and
// OpenStreetMap (environment.json). Species: three Cedars of Lebanon are mapped, three copper beeches are seen in the September 2025 aerial
// photograph; every other species is chosen by setting and is illustrative.
//
// Phase 5D: a crown is a cloud of leaf sprays (cards cut out of painted sprays of leaves) hung on limbs, not a solid lump. All trees of one kind are
// three instanced meshes: near, middle and far. The cards are ranked, and the vertex shader shrinks the lower ranks away and lets the others grow
// as a tree goes further off, so that one level passes into the next without a jump. The sprays cast their own shadows, which makes the light
// under trees dappled.
import { ringBounds, T, distToSegment, mulberry32, hash2, mergeGeometries, pointInRing } from './util.js';
import * as MT from './materials.js';
import { CLS } from './ground.js';

// ---------------------------------------------------------------- leaf sprays
// four sprays of one kind on a 1024 px sheet; the paint is grey-green, the tree's own colour multiplies it
function sheet(kind) {
  const N = 1024, H = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), r = mulberry32({ broad: 41, oak: 53, birch: 67, needles: 77, frond: 83 }[kind]);
  const leaf = (px, py, L, a, v) => {
    const h = r() * 0.16 - 0.05; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = `rgb(${v * (0.93 + h) | 0},${v | 0},${v * (0.80 - h) | 0})`;
    if (kind === 'oak') { x.beginPath(); for (const [d, w] of [[0.18, 0.17], [0.42, 0.25], [0.66, 0.22], [0.86, 0.13]]) { x.moveTo(d * L + w * L * 0.7, 0); x.ellipse(d * L, 0, w * L * 0.62, w * L, 0, 0, 7); } x.fill(); }
    else { const w = kind === 'birch' ? 0.34 : 0.29; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.35, -w * L * 1.25, L, 0); x.quadraticCurveTo(L * 0.35, w * L * 1.25, 0, 0); x.fill(); }
    x.strokeStyle = `rgba(${v * 1.15 | 0},${v * 1.18 | 0},${v * 0.9 | 0},0.6)`; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.92, 0); x.stroke(); x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, 0.4, L * 0.8, L * 0.1); x.restore();
  };
  for (let q = 0; q < 4; q++) {
    x.save(); x.beginPath(); x.rect((q % 2) * H, (q >> 1) * H, H, H); x.clip(); x.translate((q % 2) * H + H / 2, (q >> 1) * H + H / 2);
    if (kind === 'needles' || kind === 'frond') { // one flat branch, growing upwards on the sheet, with side twigs
      for (let pass = 0; pass < 2; pass++) for (let t = 0.02; t < 1; t += 0.062) for (const s of [-1, 1]) {
        const y0 = H * 0.47 - t * H * 0.92, len = (kind === 'frond' ? 0.40 : 0.44) * H * Math.pow(Math.sin(Math.min(1, t * 1.25 + 0.16) * 2.6), 0.7) * (0.72 + r() * 0.4), up = 0.55 + r() * 0.3, v = 95 + pass * 42 + r() * 40; x.lineCap = 'round';
        if (!(len > 6)) continue; for (let d = 0; d < len; d += 6.5) { const bx = s * d * Math.cos(up), by = y0 - d * Math.sin(up); for (const m of [-1, 1]) { const a = Math.atan2(-Math.sin(up), s * Math.cos(up)) + m * (0.75 + r() * 0.3), nl = 9 + r() * 8; x.strokeStyle = `rgb(${v * 0.9 | 0},${v | 0},${v * 0.86 | 0})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(a) * nl, by + Math.sin(a) * nl); x.stroke(); } }
      }
    } else {
      const tw = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * 0.5, L = H * (0.30 + r() * 0.13); tw.push([a, L]); x.strokeStyle = 'rgb(92,78,60)'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a + 0.3) * L * 0.5, Math.sin(a + 0.3) * L * 0.5, Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }
      const n = kind === 'birch' ? 300 : kind === 'oak' ? 190 : 230, big = kind === 'birch' ? 17 : kind === 'oak' ? 33 : 27;
      for (let i = 0; i < n; i++) { const [a, L] = tw[(r() * 9) | 0], d = L * Math.pow(r(), 0.62) * 1.08, e = a + (r() - 0.5) * 0.62; leaf(Math.cos(e) * d, Math.sin(e) * d, big * (0.7 + r() * 0.6), e + (r() - 0.5) * 2.1, 92 + 128 * (i / n) * (0.7 + 0.3 * r()) + r() * 30); }
    }
    x.restore();
  }
  // clear pixels take the mean leaf colour, so that no dark rims appear when the picture is made smaller
  const d = x.getImageData(0, 0, N, N), D = d.data, m = [0, 0, 0]; let k = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { m[0] += D[i]; m[1] += D[i + 1]; m[2] += D[i + 2]; k++; } for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 60) { D[i] = m[0] / k; D[i + 1] = m[1] / k; D[i + 2] = m[2] / k; }
  const t = new T.DataTexture(new Uint8Array(D.buffer), N, N, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- crowns
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const ring = (n, y, d, s, sy, r, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + i / n * 6.283 + (r() - 0.5) * 0.5; return [Math.cos(a) * d, y + (r() - 0.5) * 0.16, Math.sin(a) * d, s * (0.88 + r() * 0.24), sy * (0.88 + r() * 0.24)]; });
// the masses of foliage that make up a crown: [x, y, z, radius, half height] on a unit crown
const LOBES = {
  broad: () => { const r = mulberry32(11); return [[0, 0.1, 0, 0.62, 0.7], ...ring(5, -0.2, 0.56, 0.44, 0.4, r), ...ring(4, 0.42, 0.36, 0.40, 0.38, r, 0.6), [0.05, 0.72, 0, 0.34, 0.28]]; },
  tall: () => { const r = mulberry32(29); return [[0, 0.3, 0, 0.56, 0.72], ...ring(5, -0.42, 0.5, 0.42, 0.42, r), ...ring(4, 0.2, 0.42, 0.42, 0.42, r, 0.7), [-0.04, 0.95, 0.03, 0.32, 0.30]]; },
  oak: () => { const r = mulberry32(23); return [[0, 0, 0, 0.6, 0.56], ...ring(7, -0.2, 0.70, 0.37, 0.30, r), ...ring(5, 0.28, 0.44, 0.38, 0.32, r, 0.4), [0.1, 0.62, -0.08, 0.34, 0.24]]; },
  birch: () => { const r = mulberry32(31); return [[0, 0.5, 0, 0.38, 0.5], [0.1, -0.05, 0.05, 0.5, 0.5], ...ring(5, -0.45, 0.44, 0.34, 0.42, r)]; },
  bush: () => { const r = mulberry32(37); return [[0, 0, 0, 0.7, 0.75], ...ring(5, -0.25, 0.5, 0.45, 0.5, r)]; }
};
// close-cut foliage for hedges, painted leaf by leaf
export function leafMass() {
  return MT.painted('leafmass', 512, ({ a, h, r, w, rnd }) => {
    a.fillStyle = '#74746c'; a.fillRect(0, 0, w, w); h.fillStyle = '#303030'; h.fillRect(0, 0, w, w); r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, w, w);
    for (let i = 0; i < 5200; i++) { const f = i / 5200, v = 122 + 95 * f + rnd() * 38 | 0, x = rnd() * w, y = rnd() * w, s = 5 + rnd() * 5, t = rnd() * 6.3; for (const dx of x > w - 11 ? [0, -w] : [0]) for (const dy of y > w - 11 ? [0, -w] : [0]) { a.fillStyle = `rgb(${v * 0.96 | 0},${v},${v * 0.84 | 0})`; a.beginPath(); a.ellipse(x + dx, y + dy, s, s * 0.45, t, 0, 7); a.fill(); h.fillStyle = `rgb(${60 + 180 * f | 0},${60 + 180 * f | 0},${60 + 180 * f | 0})`; h.beginPath(); h.ellipse(x + dx, y + dy, s, s * 0.45, t, 0, 7); h.fill(); } }
  }, { normal: 2.4 });
}
const LEVELS_OF = { leaf: [620, 210, 40, 14], frond: [330, 130, 30, 12], plate: [520, 190, 44, 18] }; // sprays drawn near, in the middle, far off and in the distance
function crown(kind, seed) {
  const r = mulberry32(seed), leafy = LOBES[kind], [N] = LEVELS_OF[leafy ? 'leaf' : kind === 'cedar' ? 'plate' : 'frond'], L = leafy && leafy(), C = [], w = leafy ? L.map(l => l[3] * l[4]) : null, W = w && w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < N; i++) {
    if (leafy) {
      let q = r() * W, li = 0; while (q > w[li] && li < L.length - 1) q -= w[li++]; const [cx, cy, cz, s, sy] = L[li], a = r() * 6.283, u = -0.72 + r() * 1.7, b = Math.asin(Math.min(1, Math.max(-1, u))), k = r() < 0.16 ? 0.35 + r() * 0.4 : 0.8 + r() * 0.26, d = V3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), p = V3(cx + d.x * s * k, cy + d.y * sy * k, cz + d.z * s * k);
      const own = V3(d.x / s, d.y / sy, d.z / s).normalize(), all = V3(p.x, p.y + 0.3, p.z).normalize(), n = own.multiplyScalar(0.62).addScaledVector(all, 0.6).normalize(), depth = Math.min(1, Math.hypot(p.x, p.y * 0.95, p.z)), low = Math.min(1, Math.max(0, (p.y + 0.8) / 1.5));
      const f = n.clone().add(V3((r() - 0.5) * 1.5, (r() - 0.5) * 1.5, (r() - 0.5) * 1.5)).normalize(), side = V3(-f.z, 0, f.x); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize(); const up = f.clone().cross(side).normalize(), roll = r() * 6.283;
      C.push({ p, n, tx: side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)), ty: up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(side, -Math.sin(roll)), sx: 0.4 * (0.8 + r() * 0.45) * (kind === 'bush' ? 1.35 : 1), k: (0.55 + 0.45 * low) * (0.5 + 0.5 * depth * depth) * (0.88 + r() * 0.24) });
    } else if (kind === 'conifer') { // branches in whorls, drooping, shorter towards the leader
      const t = Math.pow(r(), 1.25), y = t * 2.62, R = (1 - t * 0.93) * (0.86 + r() * 0.24), a = r() * 6.283, o = V3(Math.cos(a), 0, Math.sin(a)), dr = 0.42 - 0.75 * t + (r() - 0.5) * 0.3, len = Math.max(0.2, R * 0.86), ty = V3(o.x, -dr, o.z).normalize();
      C.push({ p: V3(o.x * R * 0.55, y - dr * R * 0.5, o.z * R * 0.55), n: V3(o.x * 0.75, 0.62, o.z * 0.75).normalize(), tx: V3(-o.z, (r() - 0.5) * 0.7, o.x).normalize(), ty, sx: len * 0.95, sy: len * 1.12, k: (0.5 + 0.5 * t) * (0.75 + r() * 0.3), in: true });
    } else if (kind === 'cedar') { // wide flat plates of foliage on spreading limbs
      const P = [[0.02, 0.98], [0.36, 0.9], [0.72, 0.72], [1.06, 0.55], [1.36, 0.34], [1.56, 0.16]], q = P[Math.min(5, (Math.pow(r(), 1.25) * 6) | 0)], a = r() * 6.283, lim = Math.floor(a / 6.283 * 5 + q[0] * 7), gap = 0.8 + 0.28 * Math.sin(a * 5 + q[0] * 9), d = Math.sqrt(r()) * gap, R = q[1] * d, o = V3(Math.cos(a), 0, Math.sin(a)); void lim;
      const tilt = (r() - 0.5) * 0.75; C.push({ p: V3(o.x * R, q[0] + (r() - 0.5) * 0.10 - 0.07 * d * d, o.z * R), n: V3(o.x * 0.35, 1, o.z * 0.35).normalize(), tx: V3(-o.z, tilt, o.x).normalize(), ty: V3(o.x, (r() - 0.62) * 0.55, o.z).normalize(), sx: 0.26 + r() * 0.13, k: (0.42 + 0.58 * d) * (0.72 + 0.2 * q[0]) * (0.85 + r() * 0.3) });
    } else { // cypress: a narrow column
      const y = -1 + 2 * r(), R = (y > 0 ? 1 - Math.pow(y, 1.6) * 0.92 : 0.95 - 0.25 * y * y) * (0.72 + r() * 0.24), a = r() * 6.283, o = V3(Math.cos(a), 0, Math.sin(a)); C.push({ p: V3(o.x * R, y, o.z * R), n: V3(o.x, 0.35, o.z).normalize(), tx: V3(-o.z, 0, o.x), ty: V3(o.x * 0.12, 1, o.z * 0.12).normalize(), sx: 0.62, sy: 0.24, k: (0.55 + 0.45 * (y + 1) / 2) * (0.75 + r() * 0.35) });
    }
  }
  // rank the sprays so that the first few are spread as widely as possible: those are the ones that stay when the tree is far away
  const F = LEVELS_OF[leafy ? 'leaf' : kind === 'cedar' ? 'plate' : 'frond'][1], far = C.map(() => 1e9), out = []; let cur = 0; for (let i = 0; i < F; i++) { const c = C[cur]; out.push(c); far[cur] = -1; let b = -1, bi = 0; for (let j = 0; j < C.length; j++) { if (far[j] < 0) continue; const e = C[j].p.distanceToSquared(c.p); if (e < far[j]) far[j] = e; if (far[j] > b) { b = far[j]; bi = j; } } cur = bi; } C.forEach((c, i) => { if (far[i] >= 0) out.push(c); }); return out;
}
function cardGeometry(C, n) {
  const P = [], N = [], U = [], K = [], O = [], R = [], r = mulberry32(3), I = [];
  C.slice(0, n).forEach((c, i) => {
    const q = (r() * 4) | 0, u0 = (q % 2) / 2, v0 = (q >> 1) / 2, sy = c.sy || c.sx, h = r() * 0.2 - 0.1; // v runs downwards on a data texture
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { P.push(c.p.x + c.tx.x * a * c.sx / 2 + c.ty.x * b * sy / 2, c.p.y + c.tx.y * a * c.sx / 2 + c.ty.y * b * sy / 2, c.p.z + c.tx.z * a * c.sx / 2 + c.ty.z * b * sy / 2); N.push(c.n.x, c.n.y, c.n.z); U.push(u0 + (a + 1) / 4 * 0.996 + 0.001, v0 + (1 - b) / 4 * 0.996 + 0.001); K.push(c.k * (1 + h), c.k, c.k * (1 - h)); O.push(c.p.x, c.p.y, c.p.z); R.push(i); });
    const b = i * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new T.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new T.Float32BufferAttribute(a, s)); A('position', P, 3); A('normal', N, 3); A('uv', U, 2); A('color', K, 3); A('aC', O, 3); A('aR', R, 1); g.setIndex(I); g.computeBoundingSphere(); return g;
}

// ---------------------------------------------------------------- trunks and limbs
function tubes(list) {
  const P = [], N = [], U = [];
  for (const [pts, rad, seg, vk = 1] of list) for (let i = 0, L = 0; i + 1 < pts.length; i++) {
    const a = V3(...pts[i]), b = V3(...pts[i + 1]), len = a.distanceTo(b), fr = j => { const d = V3(...pts[Math.min(pts.length - 1, j + 1)]).sub(V3(...pts[Math.max(0, j - 1)])).normalize(), s = Math.abs(d.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0), t = s.clone().cross(d).normalize(); return [t, d.clone().cross(t).normalize()]; }, F = [fr(i), fr(i + 1)];
    const c = (e, m) => { const p = e ? b : a, w = m / seg * 6.283, n = F[e][0].clone().multiplyScalar(Math.cos(w)).addScaledVector(F[e][1], Math.sin(w)), R = rad[i + e]; return [[p.x + n.x * R, p.y + n.y * R, p.z + n.z * R], [n.x, n.y, n.z], [m / seg * Math.max(1, Math.round(rad[0] * 5)), (L + e * len) * vk]]; };
    for (let k = 0; k < seg; k++) for (const q of [c(0, k), c(1, k + 1), c(1, k), c(0, k), c(0, k + 1), c(1, k + 1)]) { P.push(...q[0]); N.push(...q[1]); U.push(...q[2]); } L += len;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g;
}
// unit height, unit girth: root flare, slight lean, three rising limbs
const trunk = (limbs, seg, straight = false) => tubes([[[[0, 0, 0], [0.0, 0.035, 0], [0.01, 0.11, 0], [0.03, 0.5, 0.02], [0, straight ? 1.3 : 1.0, 0]], [0.46, 0.33, 0.25, 0.21, straight ? 0.05 : 0.16], seg, 4], ...Array.from({ length: limbs }, (_, i) => { const a = i / limbs * 6.283 + 0.4, d = 1.15 + (i % 2) * 0.3; return [[[0.02, 0.70 + i * 0.07, 0.01], [Math.cos(a) * d * 0.45, 1.05 + i * 0.05, Math.sin(a) * d * 0.45], [Math.cos(a) * d, 1.55, Math.sin(a) * d]], [0.13, 0.10, 0.05], Math.max(4, seg - 3), 4]; })]);
// limbs in the crown's own space, reaching out to the masses of leaves
function limbs(kind) {
  const r = mulberry32(61), L = LOBES[kind] && LOBES[kind](), out = []; if (kind === 'cedar') { for (const [y, d, n] of [[0.0, 0.8, 6], [0.34, 0.74, 5], [0.7, 0.58, 5], [1.04, 0.42, 4]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + y * 5; out.push([[[0, y - 0.10, 0], [Math.cos(a) * d * 0.5, y - 0.02, Math.sin(a) * d * 0.5], [Math.cos(a) * d, y - 0.03, Math.sin(a) * d]], [0.035, 0.022, 0.006], 4, 3]); } out.push([[[0, -0.2, 0], [0, 1.5, 0]], [0.06, 0.012], 6, 3]); return tubes(out); }
  if (!L) return null; for (const [x, y, z, s] of L.slice(1)) { const m = 0.5 + r() * 0.1, j = () => (r() - 0.5) * 0.12, E = [x * 1.12, y + s * 0.25, z * 1.12]; out.push([[[0, -0.62, 0], [x * m + j(), -0.5 + (y + 0.62) * 0.5 + j(), z * m + j()], E], [0.042, 0.026, 0.006], 5, 4]); for (let k = 0; k < 3; k++) { const a = r() * 6.283; out.push([[[x * 0.8, y - 0.08, z * 0.8], [x + Math.cos(a) * s * 0.75, y + (r() - 0.2) * s * 0.7, z + Math.sin(a) * s * 0.75]], [0.014, 0.004], 3, 4]); } } return tubes(out);
}

// Tree symbols on an illustrated map are approximate: trees that would stand on, or within 2.2 m of, a road or
// paved area are left out (the same rule is used for collisions, so nothing invisible blocks the car).
export function treeOk(lc, founders, x, z) {
  const c = lc.at(x, z); if (c === CLS.ROAD || c === CLS.PAVING) return false;
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (lc.at(x + Math.cos(a) * 2.2, z + Math.sin(a) * 2.2) === CLS.ROAD) return false; }
  return !(founders && pointInRing(x, z, founders.outline));
}
// every tree that can stand on campus: [x, z, size, species or undefined]
let made = null; // worked out once: the drawing and the collision grid both ask for it
export function campusTrees(data, env, lc, founders, phone) {
  if (made && made.data === data && made.env === env && made.phone === !!phone) return made.list;
  const copper = [[28.2, -61.5], [35.6, 37.8], [-108.5, 102.5]]; // dark purple crowns in the September 2025 aerial photograph
  // shapes with their bounds, so that most are passed over without measuring
  const rings = [env.tennis, ...env.beds.map(b => b.p), ...(env.pitches.artificial || []), ...(env.underpass ? [[[137, 75], [160, 72], [161, 83], [137, 83.5]]] : [])].map(p => [ringBounds(p), p]), segs = data.paths.edges.flatMap(({ 4: p }) => p.slice(1).map((q, i) => { const a = p[i]; return [Math.min(a[0], q[0]) - 1.9, Math.max(a[0], q[0]) + 1.9, Math.min(a[1], q[1]) - 1.9, Math.max(a[1], q[1]) + 1.9, a, q]; }));
  const span = env.footbridge ? [env.footbridge.deck, ...env.footbridge.stairs, ...(env.footbridge.returns || []).map(r => r[1])] : [], clear = (x, z) => { if (x > -290 && x < -205 && z > -155 && z < -100 && span.some(l => l.some((p, i) => i && distToSegment(x, z, ...l[i - 1], ...p) < 5.5))) return false; for (const [b, p] of rings) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pointInRing(x, z, p)) return false; for (const s of segs) if (x > s[0] && x < s[1] && z > s[2] && z < s[3] && distToSegment(x, z, s[4][0], s[4][1], s[5][0], s[5][1]) < 1.9) return false; return true; };
  const gaps = [...(data.doors || []), ...(data.signs || [])].filter(d => d.x !== undefined).map(d => [d.x + d.nx * 2.6, d.z + d.nz * 2.6]), door = (x, z, s) => gaps.some(([a, b]) => Math.hypot(a - x, b - z) < 3.2 + 1.7 * s); // nothing grows in front of an entrance
  const list = []; data.trees.forEach(([x, z, s], i) => { if (phone && i % 2) return; if (treeOk(lc, founders, x, z) && !(env.colossus && (Math.hypot(x - env.colossus.x, z - env.colossus.z) < 3.4 || (Math.abs(z - env.colossus.z) < 2.6 && x > env.colossus.x && x < env.colossus.x + 6))) && clear(x, z) && !door(x, z, s)) list.push([x, z, s, copper.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.3) ? 'copper' : undefined]); });
  for (const [x, z, h, sp] of env.campus_trees) { const c = lc.at(x, z); if (c === CLS.ROAD || span.some(l => l.some((p, i) => i && distToSegment(x, z, ...l[i - 1], ...p) < 4.5)) || (env.underpass && x > 137 && x < 160 && z > 74 && z < 83.5) || (founders && pointInRing(x, z, founders.outline))) continue; list.push([x, z, h / 9.9, sp === 'cedar' ? 'cedar' : undefined]); }
  for (const [x, z] of env.specimens.cypress) list.push([x, z, 0.62, 'cypress']);
  made = { data, env, phone: !!phone, list }; return list;
}
// Leaf cards are lit by their set normals from both sides. Leaves are matt: almost no mirror highlight, which otherwise bleaches crowns seen against the sun
export function matt(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.12; reflectedLight.indirectSpecular *= 0.4;'); }; m.customProgramCacheKey = () => 'matt'; return m; }
const STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// how the sprays give way with distance, in metres: near to middle over A, middle to far over B
export const LOD = {  uEye: { value: new T.Vector3() }, uSpan: { value: new T.Vector4(16, 38, 78, 118) }, uFar: { value: 1 }, uLast: { value: new T.Vector2(190, 260) }, uSway: { value: 0 } };
const SPRAY_V = (M, F, g1, g2, Z, g3) => `#include <begin_vertex>
  { float dE = distance(uEye, instanceMatrix[3].xyz) * uFar, t1 = smoothstep(uSpan.x, uSpan.y, dE), t2 = smoothstep(uSpan.z, uSpan.w, dE), k = mix(1.0, ${g1.toFixed(2)}, t1);
    k = aR < ${F.toFixed(1)} ? k * mix(1.0, ${g2.toFixed(2)}, t2) : aR < ${M.toFixed(1)} ? k * (1.0 - t2) : 1.0 - t1;
    float t3 = smoothstep(uLast.x, uLast.y, dE); k *= aR < ${Z.toFixed(1)} ? mix(1.0, ${g3.toFixed(2)}, t3) : 1.0 - t3;
    transformed = aC * mix(1.0, 0.80, t2) + (position - aC) * k; }`;
function sprayMaterials(kind, levels) {
  const [N, M, F, Z = 0.0] = levels, g3 = Z ? Math.pow(F / Z, 0.42) : 1, g1 = Math.pow(N / M, 0.44), g2 = Math.pow(M / F, 0.42), map = sheet(kind), needles = kind === 'needles' || kind === 'frond';
  const m = new T.MeshStandardMaterial({ map, side: T.DoubleSide, vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.35, alphaToCoverage: true });
  const pre = 'attribute vec3 aC; attribute float aR; uniform vec3 uEye; uniform vec4 uSpan; uniform vec2 uLast; uniform float uFar, uSway;\n';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, LOD); sh.vertexShader = pre + sh.vertexShader.replace('#include <begin_vertex>', SPRAY_V(M, F, g1, g2, Z || F, g3) + `
  transformed = aC + (transformed - aC) * smoothstep(0.7, 2.4, distance(uEye, (instanceMatrix * vec4(aC, 1.0)).xyz)); // no spray hangs right in front of the eye
  { vec3 o = instanceMatrix[3].xyz; float w = uSway * 1.4 + o.x * 0.35 + o.z * 0.27; transformed.xz += 0.010 * (0.4 + 0.6 * clamp(aC.y + 0.5, 0.0, 1.5)) * vec2(sin(w) + 0.6 * sin(w * 2.3 + aR * 0.7), cos(w * 0.8) + 0.6 * sin(w * 2.9 + aR * 1.3)); }`);
    // the cut-out keeps its cover as it gets smaller, its edge is as wide as one pixel, and cards seen edge-on fade away
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 px = vUv * 1024.0; float lod = 0.5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px)))), a = texture2D(map, vUv).a * (1.0 + 0.20 * clamp(lod, 0.0, 5.0)); vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    a *= smoothstep(0.02, ${needles ? '0.16' : '0.30'}, abs(dot(fn, normalize(vViewPosition)))); a = clamp((a - 0.42) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0); if (a < 0.12) discard; diffuseColor.a = min(a, 0.998); }`)
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // leaves let sunlight through: they glow yellow-green against the light, but only where the sun reaches them
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directSpecular *= 0.10; reflectedLight.indirectSpecular *= 0.3;
  #if ( NUM_DIR_LIGHTS > 0 )
    { float th = 0.55 * pow(clamp(dot(geometry.viewDir, -directLight.direction), 0.0, 1.0), 4.0) + 0.30 * clamp(0.25 - dot(geometry.normal, directLight.direction), 0.0, 1.0); reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.10, 1.18, 0.42) * th; }
  #endif`);
  };
  m.customProgramCacheKey = () => 'spray' + [kind === 'needles' || kind === 'frond', N, M, F].join(); // shadow: the same cards, cut out the same way
  const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: 0.45, side: T.DoubleSide }); d.onBeforeCompile = sh => { Object.assign(sh.uniforms, LOD); sh.vertexShader = pre + sh.vertexShader.replace('#include <begin_vertex>', SPRAY_V(M, F, g1, g2, Z || F, g3)); }; d.customProgramCacheKey = () => 'spraydepth' + [N, M, F].join();
  return [m, d];
}
// garden shrubs, each a small dome of leaf sprays: list items as for instanced(), unit height and width
export function shrubs(list) {
  const lv = [170, 64, 20, 8], [m, d] = sprayMaterials('broad', lv), C = crown('bush', 8); for (const c of C) { c.p.multiplyScalar(0.5); c.p.y = c.p.y * 0.82 + 0.34; c.sx *= 0.8; } const g = cardGeometry(C, lv[0]), q = new T.InstancedMesh(g, m, list.length), o = new T.Object3D(); q.customDepthMaterial = d; q.castShadow = q.receiveShadow = true;
  list.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(0, s.ry || 0, 0); o.scale.set(s.sx || 1, s.sy || 1, s.sz || 1); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, s.color); }); q.frustumCulled = false; q.name = 'shrubs'; return q;
}
export function buildTrees(data, env, lc, founders, terrain, { phone = false } = {}) {
  const group = new T.Group(); group.name = 'trees'; if (phone) { LOD.uSpan.value.set(0.5, 6, 26, 44); LOD.uLast.value.set(80, 120); }
  const barkT = MT.painted('barktex', 256, ({ a, h, w, rnd }) => { a.fillStyle = '#8a7f72'; a.fillRect(0, 0, w, w); h.fillStyle = '#909090'; h.fillRect(0, 0, w, w); // tiles without a seam
    for (let i = 0; i < 620; i++) { const x = rnd() * w, y = rnd() * w, l = 14 + rnd() * 60, t = 1.5 + rnd() * 4, v = rnd() < 0.62 ? 34 + rnd() * 25 : 150 + rnd() * 40, s = (rnd() - 0.5) * 9; for (const dx of [0, -w]) for (const dy of [0, -w]) { for (const [c, f] of [[a, `rgba(${v},${v * 0.93 | 0},${v * 0.84 | 0},${v < 100 ? 0.42 : 0.24})`], [h, v < 100 ? '#3c3c3c' : '#c8c8c8']]) { c.strokeStyle = f; c.lineWidth = t; c.beginPath(); c.moveTo(x + dx, y + dy); c.quadraticCurveTo(x + dx + s, y + dy + l / 2, x + dx, y + dy + l); c.stroke(); } } }
    for (let i = 0; i < 40; i++) { a.fillStyle = `rgba(92,104,66,${0.05 + rnd() * 0.08})`; a.beginPath(); a.arc(rnd() * w, rnd() * w, 8 + rnd() * 26, 0, 7); a.fill(); } }, { normal: 3 });
  const barkM = MT.std('bark', { color: '#9a938a', tex: barkT, rough: 0.95, envI: 0.25 }), birchBark = MT.std('bark:birch', { color: '#e2ded4', tex: barkT, rough: 0.9, envI: 0.3 });
  // dimensions in metres for a map size of 1; heights come from the surface model through the size
  const S_ = o => ({ trunkH: 2.6, limbs: 3, leaf: 'broad', ...o });
  const species = {
    broad: S_({ shape: 'broad', crownY: 6.0, crownS: [4.4, 4.0, 4.4], colors: ['#5f7340', '#68793f', '#737f46', '#56693a', '#7a834a', '#617341'] }),
    tall: S_({ shape: 'tall', trunkH: 2.9, crownY: 6.2, crownS: [3.9, 3.7, 3.9], colors: ['#5b7040', '#66773f', '#526638', '#6f7c45'] }),
    oak: S_({ shape: 'oak', trunkH: 2.4, crownY: 6.1, crownS: [5.0, 4.4, 5.0], leaf: 'oak', colors: ['#556a37', '#5f7239', '#4d6233', '#69783e'] }),
    birch: S_({ shape: 'birch', trunkH: 3.2, crownY: 6.4, crownS: [2.8, 4.2, 2.8], leaf: 'birch', colors: ['#7b8748', '#838c4c', '#707e45'], bark: birchBark }),
    copper: S_({ shape: 'broad', crownY: 5.9, crownS: [4.8, 4.2, 4.8], colors: ['#5a3a3e', '#50333a'] }),
    conifer: S_({ shape: 'conifer', trunkH: 2.4, limbs: 0, crownY: 1.9, crownS: [2.8, 2.95, 2.8], leaf: 'needles', colors: ['#5a6b4c', '#627350', '#526446', '#687858'] }),
    cedar: S_({ shape: 'cedar', trunkH: 3.6, limbs: 4, crownY: 3.6, crownS: [7.0, 4.2, 7.0], leaf: 'frond', colors: ['#4c604f', '#546857', '#46594a'] }),
    cypress: S_({ shape: 'cypress', trunkH: 0.6, limbs: 0, crownY: 5.3, crownS: [1.25, 5.0, 1.25], leaf: 'frond', colors: ['#435840', '#4a5f45'] }),
    bush: S_({ shape: 'bush', trunkH: 0, limbs: 0, crownY: 0.85, crownS: [1.25, 1.05, 1.25], colors: ['#4c5f38', '#56683c', '#455733'] }) // hazel and holly under the trees
  };
  const r = mulberry32(17), fc = founders ? founders.features : null; let cedarCount = 0; const cedars = env.campus_trees.filter(t => t[3] === 'cedar'), all = {}; for (const k in species) all[k] = [];
  const add = (x, z, s, sp) => { const v = s * (0.94 + r() * 0.12), S = species[sp]; // height from the surface model; crowns widen more slowly than trees grow
    all[sp].push({ x, z, y: terrain.surface(x, z), s: v, w: (sp === 'cedar' ? 0.75 : sp === 'cypress' ? 1.6 : sp === 'bush' ? 1.1 : 1) * (0.5 + 0.42 * Math.min(v, 1.9)), ry: r() * 6.28, col: S.colors[(r() * S.colors.length) | 0], v: 0.8 + r() * 0.38, sq: 0.9 + hash2(x, z) * 0.2 }); };
  for (const [x, z, s, given] of campusTrees(data, env, lc, founders, phone)) {
    const c = lc.at(x, z), h = hash2(x * 0.37, z * 0.71), dF = fc ? Math.hypot(x - fc.lanternTower[0], z - fc.lanternTower[1]) : 1e9; let sp = given;
    // a few great cedars stand alone on the lawns round Founder's (original project, from the campus video), besides the three that are mapped
    if (!sp && dF < 200 && s > 1.3 && c === CLS.LAWN && cedarCount < 14 && cedars.every(q => Math.hypot(q[0] - x, q[1] - z) > 26)) { sp = 'cedar'; cedarCount++; cedars.push([x, z]); }
    if (!sp) sp = c === CLS.WOOD ? (h < 0.08 ? 'conifer' : h < 0.42 ? 'oak' : h < 0.52 ? 'birch' : h < 0.75 ? 'tall' : 'broad') : (h < 0.1 ? 'birch' : h < 0.16 ? 'conifer' : h < 0.42 ? 'oak' : h < 0.66 ? 'tall' : 'broad');
    add(x, z, s, sp);
  }
  const span = env.footbridge ? [env.footbridge.deck, ...env.footbridge.stairs, ...(env.footbridge.returns || []).map(r => r[1])] : [], onBridge = (x, z) => span.some(l => l.some((p, i) => i && distToSegment(x, z, ...l[i - 1], ...p) < 5.5)); // no crown stands in the footbridge: the surface model that the trees were read from shows the bridge itself as something tall
  env.trees.forEach(([x, z, h], i) => { if (onBridge(x, z)) return; if (phone && i % 4) return; const q = hash2(x * 0.37, z * 0.71); add(x, z, h / 9.9, q < 0.12 ? 'conifer' : q < 0.4 ? 'oak' : q < 0.5 ? 'birch' : q < 0.75 ? 'tall' : 'broad'); });
  const total = Object.values(all).reduce((a, l) => a + l.length, 0);
  // undergrowth: scattered low bushes well inside the mapped woods, at least 4 m from any path, door, bed or water. Places and kinds are illustrative
  if (!phone) for (const l of Object.values(all).slice(0, 4)) for (const t of l.slice()) { const h = hash2(t.x * 1.31, t.z * 0.77); if (h > 0.34) continue; const a = h * 60, x = t.x + Math.cos(a) * 3.1, z = t.z + Math.sin(a) * 3.1; let ok = lc.at(x, z) === CLS.WOOD; for (let k = 0; ok && k < 12; k++) for (const q of [2.2, 4.4]) if (lc.at(x + Math.cos(k * 0.5236) * q, z + Math.sin(k * 0.5236) * q) !== CLS.WOOD) ok = false; if (ok && !(data.ponds || []).some(p => pointInRing(x, z, p.o) || p.o.some(e => Math.hypot(e[0] - x, e[1] - z) < 5))) add(x, z, 0.8 + h * 1.6, 'bush'); }

  const GC = 20, crownGrid = new Map(), o3 = new T.Object3D(), kinds = [], mats = {}, trunkG = {}; // crowns by 20 m cell, for the tour cameras and the birds
  const im = (g, m, n, shadow, depth) => { const q = new T.InstancedMesh(g, m, Math.max(1, n)); q.count = 0; q.frustumCulled = false; q.castShadow = shadow; q.receiveShadow = true; if (depth) q.customDepthMaterial = depth; group.add(q); return q; };
  for (const [sp, list] of Object.entries(all)) {
    if (!list.length) continue; const S = species[sp], lv = LEVELS_OF[LOBES[S.shape] ? 'leaf' : S.shape === 'cedar' ? 'plate' : 'frond'], mk = S.leaf + lv.join(), [M, D] = mats[mk] || (mats[mk] = sprayMaterials(S.leaf, lv)), C = crown(S.shape, 5 + sp.length * 7), n = list.length, A = new Float32Array(n * 16), B = new Float32Array(n * 16), K = new Float32Array(n * 3), pos = new Float32Array(n * 3);
    list.forEach((t, i) => {
      const c = { x: t.x, y: t.y + S.crownY * t.s, z: t.z, sx: S.crownS[0] * t.w * t.sq, sy: S.crownS[1] * t.s, sz: S.crownS[2] * t.w * (2 - t.sq), ry: t.ry, color: new T.Color(t.col).convertSRGBToLinear().multiplyScalar(t.v * (S.leaf === 'needles' || S.leaf === 'frond' ? 3.0 : 2.35)), sp };
      if (sp !== 'bush') { const g = Math.floor(c.x / GC) + ',' + Math.floor(c.z / GC); if (!crownGrid.has(g)) crownGrid.set(g, []); crownGrid.get(g).push(c); }
      o3.position.set(c.x, c.y, c.z); o3.rotation.set(0, c.ry, 0); o3.scale.set(c.sx, c.sy, c.sz); o3.updateMatrix(); A.set(o3.matrix.elements, i * 16); c.color.toArray(K, i * 3); pos.set([c.x, c.y, c.z], i * 3);
      o3.position.set(t.x, t.y - 0.25, t.z); const w = 0.26 + t.w * 0.62; o3.scale.set(w, S.limbs ? Math.min(S.trunkH * t.s + 1.4, S.crownY * t.s * 0.88 + 0.25) : (S.trunkH * t.s + 1.4) * 1.5, w); o3.updateMatrix(); B.set(o3.matrix.elements, i * 16);
    });
    const bark = S.bark || barkM, tk = S.limbs + '', tG = trunkG[tk] || (trunkG[tk] = S.trunkH ? [trunk(S.limbs, 9, !S.limbs), trunk(S.limbs, 5, !S.limbs), trunk(0, 3, !S.limbs)] : null), lG = limbs(S.shape), cap = [Math.min(n, phone ? 60 : 420), n, n, n];
    const L = [0, 1, 2, 3].map(q => ({ leaf: im(cardGeometry(C, lv[q]), M, cap[q], q < 2, D), bark: tG && sp !== 'bush' && q < 3 ? im(tG[q], bark, cap[q], q < 2) : null, limb: lG && q < 2 && sp !== 'bush' ? im(lG, bark, cap[q], q === 0) : null }));
    L.forEach((l, q) => { l.leaf.name = 'trees:' + sp + ':' + ['near', 'middle', 'far', 'distant'][q]; l.leaf.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap[q] * 3), 3); if (l.limb) l.limb.name = 'limbs:' + sp; if (l.bark) l.bark.name = 'trunks:' + sp; }); kinds.push({ sp, n, A, B, K, pos, L, cap });
  }
  const eye = LOD.uEye.value; let lx = 1e9, ly = 0, lz = 0, scale = 1; const setNear = r => { scale = 84 / r; LOD.uFar.value = scale; lx = 1e9; };
  // sort every tree into its level again whenever the camera has moved a few metres
  function update(p) {
    eye.copy(p); LOD.uSway.value = STILL ? 0 : performance.now() / 1000; if (Math.hypot(p.x - lx, p.y - ly, p.z - lz) < 5) return; lx = p.x; ly = p.y; lz = p.z; const s = LOD.uSpan.value, d1 = (s.y + 6) / scale, d2 = (s.w + 6) / scale, d3 = (LOD.uLast.value.y + 6) / scale;
    for (const k of kinds) {
      const c = [0, 0, 0, 0]; for (let i = 0, a = k.pos; i < k.n; i++) { const d = Math.hypot(a[i * 3] - lx, a[i * 3 + 1] - ly, a[i * 3 + 2] - lz); let q = d < d1 ? 0 : d < d2 ? 1 : d < d3 ? 2 : 3; if (q === 0 && c[0] >= k.cap[0]) q = 1; const j = c[q]++, l = k.L[q]; for (let e = 0; e < 16; e++) l.leaf.instanceMatrix.array[j * 16 + e] = k.A[i * 16 + e]; for (let e = 0; e < 3; e++) l.leaf.instanceColor.array[j * 3 + e] = k.K[i * 3 + e]; if (l.bark) for (let e = 0; e < 16; e++) l.bark.instanceMatrix.array[j * 16 + e] = k.B[i * 16 + e]; if (l.limb) for (let e = 0; e < 16; e++) l.limb.instanceMatrix.array[j * 16 + e] = k.A[i * 16 + e]; }
      k.L.forEach((l, q) => { for (const m of [l.leaf, l.bark, l.limb]) if (m) { m.count = c[q]; m.visible = c[q] > 0; m.instanceMatrix.updateRange.count = c[q] * 16; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.updateRange.count = c[q] * 3; m.instanceColor.needsUpdate = true; } } });
    }
  }
  // fewer and larger sprays while a reflection is drawn
  const simple = on => { LOD.uFar.value = on ? scale * 2.4 : scale; for (const k of kinds) if (k.L[0].limb) k.L[1].limb.visible = !on && k.L[1].limb.count > 0; };
  // how much foliage stands between the camera p and the target q: near crowns count most; the last `stop` metres are ignored
  function foliage(p, q, stop = 12) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, L = Math.hypot(dx, dy, dz) || 1, seen = new Set(); let sum = 0;
    for (let d = 0; d <= Math.max(0, L - stop); d += 6) {
      const x = p.x + dx * d / L, z = p.z + dz * d / L, gx = Math.floor(x / GC), gz = Math.floor(z / GC);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of crownGrid.get((gx + i) + ',' + (gz + j)) || []) {
        if (seen.has(c)) continue;
        const pad = 1.15 + (d < 25 ? 0.35 : 0), y = p.y + dy * d / L, e = Math.hypot((x - c.x) / (c.sx * pad + 1), (y - c.y) / (c.sy * pad + 1), (z - c.z) / (c.sz * pad + 1));
        if (e < 1) { seen.add(c); sum += d < 12 ? 6 : d < 30 ? 3 : 1; }
      }
    }
    return sum;
  }
  return { group, update, simple, foliage, setNear, count: total, bushes: all.bush.length, crowns: crownGrid, kinds };
}

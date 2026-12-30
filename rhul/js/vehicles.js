// Vehicle models, all original designs: the visitor's black executive saloon, the white security cars and the shuttle bus.
// Cars are lofted from cross-sections, so both bodies share one builder, one set of wheels and one set of materials.
// Local axes: +z forward, +x the car's left (nearside in the UK), y up from the road.
import { T, clamp, mergeGeometries, flatten } from './util.js';
import * as MT from './materials.js';

const curve = pts => z => { // smooth curve through [z, value], given from back to front
  if (z <= pts[0][0]) return pts[0][1]; const n = pts.length; if (z >= pts[n - 1][0]) return pts[n - 1][1];
  let i = 0; while (z > pts[i + 1][0]) i++;
  const [z0, a] = pts[i], [z1, b] = pts[i + 1], m = k => k <= 0 || k >= n - 1 ? 0 : (pts[k + 1][1] - pts[k - 1][1]) / (pts[k + 1][0] - pts[k - 1][0]), h = z1 - z0, t = (z - z0) / h, t2 = t * t, t3 = t2 * t;
  const d0 = i ? m(i) : (b - a) / h, d1 = i + 1 < n - 1 ? m(i + 1) : (b - a) / h;
  return a * (2 * t3 - 3 * t2 + 1) + d0 * h * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + d1 * h * (t3 - t2);
};
// skin through sections (all with the same number of points), mirrored to the other side; pick(z, j) names the material of each strip
function loft(stations, section, pick) {
  const out = {}, rows = stations.map(section), n = rows[0].length;
  const norm = rows.map((r, i) => r.map((p, j) => { // smooth normals from the neighbouring points
    const a = rows[Math.max(0, i - 1)][j], b = rows[Math.min(rows.length - 1, i + 1)][j], c = r[Math.max(0, j - 1)], d = r[Math.min(n - 1, j + 1)];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
    let l = Math.hypot(...q) || 1; if (j === n - 1) q[0] = 0, l = Math.hypot(...q) || 1; return q.map(x => x / l); }));
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < n; j++) {
    const k = pick((stations[i] + stations[i + 1]) / 2, j); if (!k) continue; const o = out[k] || (out[k] = { p: [], n: [] });
    for (const s of [1, -1]) { const V = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], T_ = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const t of T_) { const [a, b] = V[t], p = rows[a][b], q = norm[a][b]; o.p.push(p[0] * s, p[1], p[2]); o.n.push(q[0] * s, q[1], q[2]); } }
  }
  const g = {}; for (const [k, o] of Object.entries(out)) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g[k] = b; }
  return g;
}
const M = {
  tyre: () => MT.std('car:tyre', { color: '#141416', rough: 0.85 }), dark: () => MT.std('veh:dark', { color: '#0c0d0f', rough: 0.7 }), gloss: () => MT.std('veh:gloss', { color: '#08090a', rough: 0.18, metal: 0.3, envI: 1.1 }),
  chrome: () => MT.std('veh:chrome', { color: '#c9ccd1', rough: 0.18, metal: 1, envI: 1.3 }), rim: () => MT.std('veh:rim', { color: '#8f9399', rough: 0.3, metal: 0.85, envI: 1.1 }), seat: () => MT.std('veh:seat', { color: '#241f1c', rough: 0.8 }),
  glass: () => MT.std('veh:glass', { color: '#10161b', rough: 0.04, metal: 0.35, envI: 1.5, transparent: true, opacity: 0.66, side: T.DoubleSide }),
  amber: () => MT.std('veh:amber', { color: '#e08a1c', rough: 0.3, emissive: '#1c0d00' }), plateF: () => MT.std('veh:plateF', { color: '#f1f1ec', rough: 0.5 }), plateR: () => MT.std('veh:plateR', { color: '#e8c32c', rough: 0.5 })
};
export const lamp = (color, emissive) => new T.MeshStandardMaterial({ color, emissive, roughness: 0.15, envMapIntensity: 1 }); // one set per vehicle, so that brakes work separately
let beamT = null;
export function beam() { // a pool of light on the road, shown at sunset and in the evening; cheaper than real spotlights
  if (!beamT) { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); for (const u of [25, 39]) { x.save(); x.translate(u, 66); x.scale(0.4, 1); const g = x.createRadialGradient(0, 14, 0, 0, 0, 60); g.addColorStop(0, 'rgba(255,240,205,.6)'); g.addColorStop(0.45, 'rgba(255,240,205,.22)'); g.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = g; x.fillRect(-62, -66, 124, 132); x.restore(); } beamT = new T.CanvasTexture(c); }
  const m = new T.Mesh(new T.PlaneGeometry(5.5, 13), new T.MeshBasicMaterial({ map: beamT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; m.visible = false; m.renderOrder = 3; return m;
}
let blobT = null;
export function blob(w, l) { // soft contact shadow, for when the sun is high or shadows are far away
  if (!blobT) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobT = new T.CanvasTexture(c); }
  const b = new T.Mesh(new T.PlaneGeometry(w, l), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = 0.02; return b;
}
const wheelGeo = {};
export function wheel(r, w, x) { // tyre, bright rim face and ten spokes
  const key = r + ':' + w;
  if (!wheelGeo[key]) {
    const prof = [[r * 0.70, w / 2 - 0.012], [r * 0.93, w / 2], [r, w / 2 - 0.035], [r, -w / 2 + 0.035], [r * 0.93, -w / 2], [r * 0.70, -w / 2 + 0.012]].reverse().map(([a, b]) => new T.Vector2(a, b)), t = new T.LatheGeometry(prof, 28); t.rotateZ(-Math.PI / 2);
    const lip = new T.TorusGeometry(r * 0.70, 0.012, 6, 28); lip.rotateY(Math.PI / 2); lip.translate(w / 2 - 0.012, 0, 0); const parts = [lip], hub = new T.CylinderGeometry(0.06, 0.07, 0.05, 14); hub.rotateZ(-Math.PI / 2); hub.translate(w / 2 - 0.03, 0, 0); parts.push(hub);
    for (let k = 0; k < 10; k++) { const b = new T.BoxGeometry(0.03, r * 0.66, 0.028); b.translate(w / 2 - 0.03, r * 0.36, (k % 2 ? 0.02 : -0.02)); b.rotateX(Math.floor(k / 2) * Math.PI * 2 / 5 + (k % 2 ? 0.13 : -0.13)); parts.push(b); }
    const back = new T.CylinderGeometry(r * 0.71, r * 0.71, 0.02, 24); back.rotateZ(Math.PI / 2); back.translate(w / 2 - 0.075, 0, 0);
    wheelGeo[key] = { t: mergeGeometries([t]), r: mergeGeometries(parts), b: mergeGeometries([back]) };
  }
  const G = wheelGeo[key], g = new T.Group(); for (const [k, m] of [['t', M.tyre()], ['r', M.rim()], ['b', M.dark()]]) { const o = new T.Mesh(G[k], m); o.castShadow = k === 't'; g.add(o); } if (x < 0) g.rotation.y = Math.PI; return g;
}
// flat artwork on the bodywork: a canvas drawing, or an image file shown whole and in its own proportions
export function decal(draw, w, h, px = 256) { const c = document.createElement('canvas'); c.width = Math.round(px * w / h); c.height = px; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, c.width, c.height); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
const apBadge = r => { const m = decal((x, w) => { const c = w / 2; x.fillStyle = '#22183a'; x.beginPath(); x.arc(c, c, c * 0.97, 0, 7); x.fill(); x.strokeStyle = '#d7dae2'; x.lineWidth = c * 0.08; x.beginPath(); x.arc(c, c, c * 0.88, 0, 7); x.stroke(); x.strokeStyle = '#d4a83a'; x.lineWidth = c * 0.06; x.beginPath(); x.arc(c, c, c * 0.75, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${c * 0.72}px "Arial Black", sans-serif`; x.fillText('AP', c, c * 1.05); }, r * 2, r * 2); return m; };

const SPEC = {
  // 4.96 m long, 1.88 m wide, 1.44 m high, wheels 2.94 m apart: the outside dimensions of a large executive saloon
  saloon: { L: 4.96, hw: 0.94, axles: [1.5, -1.44], R: 0.345, tw: 0.245, arch: 0.4, yb: 0.2, end: 0.2,
    top: [[-2.48, 0.92], [-2.36, 1.03], [-2.1, 1.075], [-1.6, 1.08], [0.9, 1.0], [1.7, 0.945], [2.2, 0.865], [2.4, 0.78], [2.48, 0.68]], sh: [[-2.48, 0.80], [-2.3, 0.93], [-1.4, 0.97], [0, 0.945], [1.0, 0.92], [1.8, 0.875], [2.25, 0.79], [2.48, 0.62]],
    roof: [[-1.92, 1.075], [-1.6, 1.17], [-1.0, 1.375], [-0.5, 1.435], [-0.05, 1.44], [0.28, 1.395], [0.7, 1.19], [1.06, 1.0]], belt: 0.83, rw: 0.585, glass: [-1.36, 0.86], bars: [[-0.30, -0.21], [-1.04, -1.0]], screen: 0.27, back: -0.98, doors: [0.92, -0.25, -1.16], seam: 1.0, seats: true },
  // a compact five-door estate, 4.42 m long, 1.82 m wide, 1.60 m high
  patrol: { L: 4.42, hw: 0.91, axles: [1.36, -1.3], R: 0.345, tw: 0.225, arch: 0.405, yb: 0.25, end: 0.17,
    top: [[-2.21, 0.95], [-2.12, 1.0], [-1.9, 1.02], [0.9, 1.06], [1.5, 1.01], [1.95, 0.93], [2.14, 0.84], [2.21, 0.72]], sh: [[-2.21, 0.86], [-2.05, 0.97], [-1.0, 1.0], [0.8, 0.98], [1.6, 0.93], [2.02, 0.85], [2.21, 0.66]],
    roof: [[-2.13, 1.02], [-1.98, 1.28], [-1.72, 1.52], [-1.3, 1.575], [-0.4, 1.60], [0.02, 1.575], [0.34, 1.49], [0.72, 1.27], [1.08, 1.05]], belt: 0.81, rw: 0.61, glass: [-1.62, 0.84], bars: [[-0.28, -0.19], [-1.06, -1.0]], screen: 0.3, back: -1.74, doors: [0.88, -0.23, -1.05], seam: 1.0, seats: true }
};
// other shapes for the traffic, ordinary in size and of no particular make: a small hatchback, a tall estate, a panel van and a taxi
{ const P = SPEC.patrol, m = (l, kz, ky, dy) => l.map(([z, y]) => [z * kz, y * ky + dy]), vary = (L, hw, ky, dy, o) => { const k = L / P.L; return { ...P, L, hw, axles: P.axles.map(a => a * k), top: m(P.top, k, 1, dy), sh: m(P.sh, k, 1, dy), roof: m(P.roof, k, ky, dy), belt: P.belt * hw / P.hw, rw: P.rw * hw / P.hw, glass: P.glass.map(a => a * k), bars: P.bars.map(b => b.map(a => a * k)), screen: P.screen * k, back: P.back * k, doors: P.doors.map(a => a * k), ...o }; };
  SPEC.hatch = vary(4.02, 0.87, 0.945, 0, { R: 0.315, tw: 0.2, arch: 0.37 }); SPEC.suv = vary(4.66, 0.94, 1.0, 0.1, { R: 0.37, arch: 0.435, yb: 0.31 }); SPEC.taxi = vary(4.6, 0.915, 1.03, 0, {});
  SPEC.van = { L: 5.4, hw: 0.99, axles: [1.78, -1.55], R: 0.34, tw: 0.22, arch: 0.4, yb: 0.27, end: 0.07, top: [[-2.7, 1.16], [1.2, 1.17], [1.95, 1.1], [2.4, 0.98], [2.7, 0.8]], sh: [[-2.7, 1.06], [0, 1.1], [1.8, 1.02], [2.4, 0.9], [2.7, 0.7]],
    roof: [[-2.68, 1.17], [-2.64, 2.2], [-2.45, 2.3], [0.5, 2.32], [1.0, 2.2], [1.45, 1.75], [2.0, 1.1]], belt: 0.95, rw: 0.87, glass: [0.5, 1.68], bars: [[0.44, 0.52]], screen: 1.02, back: -9, doors: [1.5, 0.44, -0.7], seam: 1.0, seats: true }; }
export function buildCarModel(kind, { paint, trim = 'chrome', badge = true, livery = null, beacon = false, plates = true, sill = false } = {}) {
  const S = SPEC[kind], root = new T.Group(), body = new T.Group(); root.name = 'car'; root.rotation.order = 'YXZ'; root.add(body);
  const add = (g, m, x = 0, y = 0, z = 0, p = body) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const top = curve(S.top), sh = curve(S.sh), H = S.L / 2, width = z => S.hw * (1 - S.end * Math.pow(Math.max(0, (Math.abs(z) - H + 0.62) / 0.62), 2.4));
  const low = z => { let y = S.yb + 0.05 * Math.max(0, (Math.abs(z) - 1.9) / 0.5); for (const a of S.axles) { const d = Math.abs(z - a); if (d < S.arch) y = Math.max(y, S.R + Math.sqrt(S.arch * S.arch - d * d)); } return y; };
  const zs = new Set([-H, H]); for (let z = -H; z < H; z += 0.09) zs.add(+z.toFixed(3)); for (const a of S.axles) for (let k = 0; k <= 16; k++) zs.add(+(a - Math.cos(k * Math.PI / 16) * S.arch).toFixed(3)); for (const e of [0.02, 0.05]) { zs.add(H - e); zs.add(e - H); }
  const st = [...zs].sort((a, b) => a - b), section = z => { const w = width(z), s = sh(z), c = Math.max(top(z), s + 0.004), y = Math.min(low(z), s - 0.1), m = Math.max(0.52, y + 0.05); return [[w * 0.93, y, z], [w * 0.985, y + 0.025, z], [w, Math.min(m, s - 0.09), z], [w * 0.992, s - 0.07, z], [w * 0.965, s - 0.02, z], [w * 0.9, s + (c - s) * 0.42, z], [w * 0.72, s + (c - s) * 0.82, z], [w * 0.36, c - 0.004, z], [0, c, z]]; };
  const shell = loft(st, section, () => 'paint'); add(shell.paint, paint);
  for (const s of [1, -1]) { const z = s * H, r = section(z), sp = new T.Shape(); r.forEach(([x, y], i) => i ? sp.lineTo(x, y) : sp.moveTo(x, y)); r.slice(0, -1).reverse().forEach(([x, y]) => sp.lineTo(-x, y)); const g = new T.ShapeGeometry(sp); if (s < 0) g.rotateY(Math.PI); g.translate(0, 0, z); add(g, paint); }
  // cabin
  const roof = curve(S.roof), R0 = S.roof[0][0], R1 = S.roof[S.roof.length - 1][0], rz = new Set([R0, R1, S.screen, S.back, ...S.glass, ...S.bars.flat()]); for (let z = R0; z < R1; z += 0.08) rz.add(+z.toFixed(3));
  const peak = Math.max(...S.roof.map(q => q[1])), wide = (y, z) => { const b = sh(z), t = clamp((y - b) / (peak - b), 0, 1), k = width(z) / S.hw; return (S.belt + (S.rw - S.belt) * t) * k; };
  const cab = loft([...rz].sort((a, b) => a - b), z => { const y = Math.max(roof(z), sh(z) + 0.02), b = sh(z) + 0.004, e = Math.max(b + 0.004, y - 0.075); return [[S.belt * width(z) / S.hw + 0.02, b - 0.03, z], [wide(b, z), b, z], [wide(e, z), e, z], [wide(e, z) - 0.03, y - 0.03, z], [wide(e, z) - 0.09, y - 0.008, z], [wide(e, z) * 0.5, y, z], [0, y + 0.004, z]]; },
    (z, j) => j === 1 ? (S.bars.some(([a, b]) => z > Math.min(a, b) && z < Math.max(a, b)) ? 'gloss' : z > S.glass[0] && z < S.glass[1] ? 'glass' : 'paint') : j > 2 && (z > S.screen || z < S.back) ? 'glass' : 'paint');
  add(cab.paint, paint); if (cab.gloss) add(cab.gloss, M.gloss()); const gl = add(cab.glass, M.glass()); gl.renderOrder = 2; gl.castShadow = false; gl.name = 'glass';
  const strip = (pts, r, m) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 3, r, 5), m), bright = trim === 'chrome' ? M.chrome() : M.gloss();
  for (const s of [1, -1]) {
    const line = []; for (let z = S.glass[0] - 0.02; z <= S.glass[1] + 0.13; z += 0.12) line.push([s * (wide(sh(z), z) + 0.004), sh(z) + 0.012, z]); strip(line, 0.009, bright);
    const up = []; for (let z = S.glass[0] - 0.06; z <= S.glass[1] + 0.13; z += 0.1) { const y = Math.max(sh(z) + 0.012, roof(z) - 0.072); up.push([s * (wide(y, z) + 0.002), y, z]); } strip(up, 0.007, bright);
    for (const z of S.doors) { const q = section(z); strip([q[1], q[2], q[3], q[4]].map(p => [s * (p[0] - 0.002), p[1], z]), 0.005, M.dark()); } // door shut lines
    for (const z of [S.doors[1] + 0.2, S.doors[2] + 0.2]) add(new T.BoxGeometry(0.022, 0.026, 0.2), bright, s * (width(z) + 0.004), sh(z) - 0.13, z);
    add(new T.BoxGeometry(0.02, 0.07, S.axles[0] - S.axles[1] - S.arch * 2 - 0.06), M.gloss(), s * (S.hw * 0.955), S.yb + 0.035, (S.axles[0] + S.axles[1]) / 2);
    if (sill) { const p = []; for (let z = S.axles[1] + S.arch + 0.02; z <= S.axles[0] - S.arch - 0.02; z += 0.1) p.push(z); for (const [y, h] of [[S.yb + 0.09, 0.17]]) add(new T.BoxGeometry(0.03, h, p[p.length - 1] - p[0]), M.dark(), s * (S.hw * 0.985), y, (p[0] + p[p.length - 1]) / 2); } // dark lower panels
    const mir = new T.SphereGeometry(0.12, 12, 8); mir.scale(0.95, 0.62, 0.6); add(mir, paint, s * (S.hw + 0.055), sh(0.8) + 0.1, S.glass[1] - 0.1); add(new T.BoxGeometry(0.16, 0.03, 0.06), M.gloss(), s * (S.hw - 0.03), sh(0.8) + 0.03, S.glass[1] - 0.1);
  }
  // floor, wheel housings, seats, wheel and driver
  add(new T.BoxGeometry(S.hw * 1.42, 0.5, S.L - 0.5), M.dark(), 0, 0.46, 0); add(new T.BoxGeometry(S.hw * 1.6, 0.06, S.L - 0.4), M.dark(), 0, S.yb + 0.04, 0); add(new T.BoxGeometry(1.36, 0.16, 0.3), M.dark(), 0, sh(0.8) - 0.03, S.glass[1] - 0.12);
  for (const [x, z] of [[-0.37, -0.18], [0.37, -0.18], [-0.37, -1.02], [0, -1.02], [0.37, -1.02]]) { add(new T.BoxGeometry(0.5, 0.5, 0.13), M.seat(), x, 0.88, z - 0.24).rotation.x = -0.2; add(new T.BoxGeometry(0.24, 0.16, 0.08), M.seat(), x, 1.19, z - 0.31); }
  const occ = new T.Group(); body.add(occ); // the driver: hidden in the driver's own view
  { const sw = new T.TorusGeometry(0.18, 0.013, 8, 40), o = add(sw, M.dark(), -0.37, 0.98, 0.42); o.rotation.x = -0.4; const coat = MT.std('veh:coat' + kind, { color: kind === 'patrol' ? '#1c2733' : '#2b2f3a' }), sk = MT.std('veh:skin', { color: '#c9956b', rough: 0.6 }), hr = MT.std('veh:hair', { color: '#17130f' });
    const t = new T.SphereGeometry(0.2, 12, 10); t.scale(1.05, 1.45, 0.7); add(t, coat, -0.37, 0.84, -0.12, occ); add(new T.SphereGeometry(0.1, 12, 10), sk, -0.37, kind === 'patrol' ? 1.24 : 1.18, -0.1, occ); const h = new T.SphereGeometry(0.106, 12, 8, 0, 7, 0, 1.6); add(h, hr, -0.37, kind === 'patrol' ? 1.255 : 1.195, -0.11, occ); for (const s of [-1, 1]) { const a = new T.CylinderGeometry(0.04, 0.045, 0.46, 7); a.rotateX(1.25); add(a, coat, -0.37 + s * 0.17, 0.95, 0.14, occ); } }
  // face and tail
  const head = lamp('#e9f1fa', '#5c6670'), tail = lamp('#4d0308', '#260104'), rev = lamp('#e6e6e6', '#111111'), ind = M.amber(), zf = H, yf = sh(H - 0.12);
  const nose = z => width(z); // lamps follow the rounded corners
  const wrap = (z0, z1, y, h, m, inset = 0.0) => { for (const s of [1, -1]) { const p = [], n = 8; for (let k = 0; k <= n; k++) { const z = z0 + (z1 - z0) * k / n; p.push([s * (nose(z) * 0.99 + 0.006 - inset), z]); } const pos = []; for (let k = 0; k < n; k++) { const [ax, az] = p[k], [bx, bz] = p[k + 1], q = [[ax, y - h / 2, az], [bx, y - h / 2, bz], [bx, y + h / 2, bz], [ax, y + h / 2, az]], o = (s > 0) === (z1 > z0) ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const i of o) pos.push(...q[i]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(g, m); } };
  const wf = nose(H), wr = nose(-H);
  for (const s of [1, -1]) { // each headlamp: a dark housing with a slim light bar and two projectors
    add(new T.BoxGeometry(0.34, 0.12, 0.05), M.gloss(), s * (wf - 0.19), yf - 0.045, zf - 0.005); add(new T.BoxGeometry(0.32, 0.018, 0.03), head, s * (wf - 0.19), yf + 0.005, zf + 0.018);
    for (const u of [0.1, 0.25]) { const c = new T.CylinderGeometry(0.034, 0.034, 0.03, 14); c.rotateX(Math.PI / 2); add(c, head, s * (wf - u), yf - 0.055, zf + 0.018); }
    add(new T.BoxGeometry(0.3, 0.05, 0.03), M.gloss(), s * (wf - 0.2), 0.36, zf - 0.005); add(new T.BoxGeometry(0.16, 0.02, 0.03), ind, s * (wf - 0.2), 0.36, zf + 0.008);
    add(new T.BoxGeometry(0.42, 0.075, 0.04), tail, s * (wr - 0.23), sh(-H + 0.12) - 0.05, -zf - 0.008); add(new T.BoxGeometry(0.12, 0.03, 0.02), rev, s * (wr - 0.3), sh(-H + 0.12) - 0.115, -zf - 0.012);
  }
  wrap(H - 0.02, H - 0.36, yf - 0.03, 0.085, head); wrap(-H + 0.02, -H + 0.34, sh(-H + 0.12) - 0.05, 0.075, tail);
  add(new T.BoxGeometry(wr * 2 - 0.8, 0.016, 0.02), bright, 0, sh(-H + 0.12) - 0.05, -zf - 0.008); // plain bright bar between the tail lamps
  add(new T.BoxGeometry(wf * 2 - 0.78, 0.2, 0.04), M.gloss(), 0, yf - 0.1, zf - 0.004); for (let k = 0; k < 5; k++) add(new T.BoxGeometry(wf * 2 - 0.82, 0.009, 0.02), bright, 0, yf - 0.035 - k * 0.035, zf + 0.02); // grille: plain level bars
  add(new T.BoxGeometry(wf * 1.5, 0.1, 0.03), M.dark(), 0, 0.31, zf); add(new T.BoxGeometry(wr * 1.5, 0.12, 0.03), M.dark(), 0, 0.33, -zf);
  for (const [z, m, ry] of [[zf + 0.024, M.plateF(), 0], [-zf - 0.024, M.plateR(), Math.PI]]) { const y = z > 0 ? 0.44 : 0.56; add(new T.BoxGeometry(0.52, 0.112, 0.012), m, 0, y, z); if (!plates) continue; const p = decal((x, w, h) => { x.fillStyle = '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * 0.78}px Arial`; x.fillText(kind === 'patrol' ? 'CAMPUS' : 'ALEX P', w / 2, h * 0.55); }, 0.5, 0.1, 64); p.position.set(0, y, z + (z > 0 ? 0.008 : -0.008)); p.rotation.y = ry; body.add(p); }
  if (badge) for (const [z, y, ry] of [[zf + 0.034, yf - 0.1, 0], [-zf - 0.024, sh(-H + 0.12) + 0.06, Math.PI]]) { const b = apBadge(z > 0 ? 0.065 : 0.055); b.position.set(0, Math.min(y, z > 0 ? 9 : top(-H) - 0.045), z); b.rotation.y = ry; body.add(b); }
  if (livery) livery(body, { side: (z, y) => width(z) + 0.004, H, top, sh, wr });
  if (beacon) { add(new T.BoxGeometry(1.0, 0.045, 0.22), M.dark(), 0, peak + 0.035, -0.25); for (const x of [-0.36, 0.36]) { const c = new T.CylinderGeometry(0.075, 0.085, 0.09, 14); c.scale(1.7, 1, 1); add(c, M.amber(), x, peak + 0.1, -0.25); } }
  const wheels = []; for (const z of S.axles) for (const x of [-1, 1]) { const hub = new T.Group(), w = new T.Group(), px = x * (S.hw - S.tw / 2 - 0.02); hub.position.set(px, S.R, z); body.add(hub); w.add(wheel(S.R, S.tw, x)); hub.add(w); wheels.push({ hub, w, front: z > 0 }); }
  root.add(blob(S.hw * 2.7, S.L * 1.07)); const bm = beam(); bm.position.set(0, 0.06, H + 5.6); root.add(bm);
  flatten(body, { keep: o => o === occ && kind === 'saloon' || wheels.some(w => w.hub === o) });
  return finish({ root, body, wheels, occ, glass: gl, R: S.R, len: S.L, wid: S.hw * 2, axles: S.axles, head, tail, rev, beamM: bm });
}
// lights that work: brighter by night, brake lamps when slowing, white lamps in reverse
function finish(v) {
  let night = 0, was = '';
  v.setNight = n => { night = n; was = ''; v.beamM.visible = n > 0.2; v.beamM.material.opacity = n > 0.2 ? 0.55 * Math.min(1, n + 0.1) : 0; };
  v.lights = (braking, reversing) => { const k = (braking ? 1 : 0) + ':' + (reversing ? 1 : 0); if (k === was) return; was = k; v.tail.emissive.set(braking ? '#ff1a1a' : night > 0.2 ? '#9c0a10' : '#260104'); v.tail.emissiveIntensity = braking ? 1.6 : 1; v.rev.emissive.set(reversing ? '#ffffff' : '#0a0a0a'); v.head.emissive.set(night > 0.2 ? '#fff4dc' : '#6a747d'); v.head.emissiveIntensity = night > 0.2 ? 2.2 : 1; };
  v.setNight(0); v.lights(false, false); return v;
}

// The shuttle: a low-floor single-decker, 8.8 m long and 2.44 m wide, with one double door on the nearside ahead of the front wheels.
export const BUS = { L: 8.8, W: 2.44, H: 2.95, axles: [1.75, -2.75], floor: 0.36, door: 3.3, R: 0.46 };
export const SEATS = []; for (const z of [0.5, -0.4, -1.3, -2.2, -3.1]) for (const x of [-0.82, 0.82]) SEATS.push([x, z]);
export function buildBus() {
  const root = new T.Group(), body = new T.Group(); root.name = 'shuttle'; root.rotation.order = 'YXZ'; root.add(body);
  const white = MT.std('shuttle:white', { color: '#f1f1ed', rough: 0.3, metal: 0.05, envI: 0.9 }), blue = MT.std('shuttle:blue', { color: '#0e1d42', rough: 0.35, metal: 0.1, envI: 0.9 }), dark = M.dark(), gloss = M.gloss(), H2 = BUS.L / 2, X = BUS.W / 2;
  const B = (w, h, d, m, x, y, z, p = body) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const glass = MT.std('veh:busglass', { color: '#26333a', rough: 0.04, metal: 0.2, envI: 1.3, transparent: true, opacity: 0.42, side: T.DoubleSide }), G = (w, h, x, y, z, ry = 0, rx = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), glass); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.renderOrder = 2; body.add(o); return o; };
  const D0 = BUS.door - 0.62, D1 = BUS.door + 0.62, zb = -H2 + 0.16, zf = H2 - 0.16, aw = 0.6;
  // sides in short lengths between the wheel arches and round the doorway
  for (const s of [1, -1]) {
    const cuts = [zb, BUS.axles[1] - aw, BUS.axles[1] + aw, BUS.axles[0] - aw, BUS.axles[0] + aw, ...(s > 0 ? [D0, D1] : []), zf];
    for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1], arch = BUS.axles.some(q => Math.abs((a + b) / 2 - q) < 0.1), door = s > 0 && a === D0; if (door) continue; const y0 = arch ? 1.02 : 0.3; B(0.05, 0.86 - (arch ? 0.72 : 0) + 0.0, b - a, blue, s * (X - 0.025), (y0 + 1.16) / 2, (a + b) / 2).scale.y = (1.16 - y0) / (0.86 - (arch ? 0.72 : 0)); }
    const w0 = zb, w1 = s > 0 ? D0 : zf; B(0.05, 0.1, w1 - w0, white, s * (X - 0.025), 1.21, (w0 + w1) / 2); if (s > 0) B(0.05, 0.96, zf - D1, blue, X - 0.025, 0.78, (zf + D1) / 2);
    B(0.05, 0.62, zf - zb, white, s * (X - 0.025), 2.52, 0); const n = Math.round((w1 - w0) / 1.35), st = (w1 - w0) / n; G(w1 - w0, 0.98, s * (X - 0.012), 1.74, (w0 + w1) / 2, s * Math.PI / 2); for (let k = 0; k <= n; k++) B(0.045, 0.98, 0.07, gloss, s * (X - 0.03), 1.74, w0 + k * st);
    for (const e of [zb, zf]) for (const [y, h, m] of [[0.73, 0.86, blue], [1.9, 1.5, e > 0 ? gloss : white], [2.74, 0.2, white]]) { const c = new T.CylinderGeometry(0.16, 0.16, h, 8, 1, true, e > 0 ? (s > 0 ? 0 : -Math.PI / 2) : (s > 0 ? Math.PI / 2 : Math.PI), Math.PI / 2); const o = new T.Mesh(c, m); o.position.set(s * (X - 0.16), y, e); o.castShadow = true; body.add(o); }
    B(0.02, 0.07, 6.4, MT.std('shuttle:line', { color: '#e07b2a', rough: 0.4 }), s * (X + 0.002), 1.08, -0.9);
    for (const a of BUS.axles) { const c = new T.CylinderGeometry(0.6, 0.6, 0.3, 20, 1, true, 0, Math.PI); c.rotateZ(Math.PI / 2); c.rotateX(0); const o = new T.Mesh(c, MT.std('veh:well', { color: '#0b0b0c', rough: 0.9, side: T.DoubleSide })); o.position.set(s * (X - 0.2), 0.46, a); o.rotation.x = -Math.PI / 2; body.add(o); }
  }
  const roof = new T.Shape(); roof.moveTo(-X + 0.16, 0); roof.lineTo(X - 0.16, 0); roof.quadraticCurveTo(X, 0, X, -0.14); roof.lineTo(-X, -0.14); roof.quadraticCurveTo(-X, 0, -X + 0.16, 0); { const g = new T.ExtrudeGeometry(roof, { depth: BUS.L - 0.3, bevelEnabled: false }); g.translate(0, BUS.H, -BUS.L / 2 + 0.15); const o = new T.Mesh(g, white); o.castShadow = true; body.add(o); } B(1.5, 0.16, 2.0, white, 0, BUS.H + 0.06, -1.6);
  B(BUS.W - 0.12, 0.08, BUS.L - 0.34, MT.std('shuttle:floor', { color: '#4a4d52', rough: 0.9 }), 0, BUS.floor - 0.04, 0); B(BUS.W - 0.3, 0.2, BUS.L - 0.9, dark, 0, 0.24, 0); B(BUS.W - 0.1, 0.03, BUS.L - 0.36, MT.std('shuttle:ceiling', { color: '#d9d9d4', rough: 0.8 }), 0, 2.7, 0);
  // front and back
  B(BUS.W - 0.32, 0.86, 0.05, blue, 0, 0.73, H2 - 0.02); B(BUS.W - 0.32, 0.5, 0.05, gloss, 0, 2.62, H2 - 0.02); G(BUS.W - 0.3, 1.24, 0, 1.76, H2 - 0.005); B(BUS.W - 0.32, 1.02, 0.05, blue, 0, 0.8, -H2 + 0.02); B(BUS.W - 0.32, 0.55, 0.05, white, 0, 2.58, -H2 + 0.02); G(BUS.W - 0.3, 1.0, 0, 1.82, -H2 + 0.005, Math.PI); B(BUS.W - 0.3, 0.12, 0.06, dark, 0, 0.34, H2); B(BUS.W - 0.3, 0.12, 0.06, dark, 0, 0.34, -H2);
  const head = lamp('#eef4fb', '#5c6670'), tail = lamp('#4d0308', '#260104'), rev = lamp('#e6e6e6', '#111111');
  for (const s of [1, -1]) { for (const u of [0.32, 0.52]) { const c = new T.CylinderGeometry(0.08, 0.08, 0.03, 16); c.rotateX(Math.PI / 2); const o = new T.Mesh(c, head); o.position.set(s * (X - u), 0.62, H2 + 0.012); body.add(o); } B(0.07, 0.07, 0.03, M.amber(), s * (X - 0.2), 0.78, H2 + 0.01); for (const [y, m] of [[1.18, tail], [1.02, M.amber()], [0.86, rev]]) B(0.13, 0.12, 0.03, m, s * (X - 0.26), y, -H2 - 0.01); B(0.07, 0.3, 0.16, gloss, s * (X + 0.16), 2.1, H2 - 0.05); B(0.2, 0.03, 0.03, gloss, s * (X + 0.05), 2.27, H2 - 0.05); }
  const sign = (text, w, h, px) => decal((x, W_, H_) => { x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, W_, H_); x.fillStyle = '#ffc531'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${H_ * 0.62}px Arial`; x.fillText(text, W_ / 2, H_ * 0.54, W_ * 0.95); }, w, h, px), text = (s, w, h, col = '#f4f4f0') => decal((x, W_, H_) => { x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${H_ * 0.8}px Arial`; x.fillText(s, W_ / 2, H_ * 0.54, W_); }, w, h, 96);
  const put = (o, x, y, z, ry) => { o.position.set(x, y, z); o.rotation.y = ry; body.add(o); return o; }; put(sign('RHU  Campus', 1.7, 0.3, 128), 0, 2.66, H2 + 0.012, 0); put(sign('RHU', 0.7, 0.26, 128), 0, 2.6, -H2 - 0.012, Math.PI); put(sign('RHU  Campus', 1.2, 0.2, 96), X + 0.004, 2.5, 1.9, Math.PI / 2);
  put(text('University shuttle', 2.1, 0.24), X + 0.006, 0.78, -0.5, Math.PI / 2); put(text('University shuttle', 2.1, 0.24), -X - 0.006, 0.78, -0.5, -Math.PI / 2); put(text('Simulated service', 1.0, 0.1), 0, 0.66, -H2 - 0.012, Math.PI);
  // inside
  const seat = MT.std('shuttle:seat', { color: '#14284f', rough: 0.9 }), pole = MT.std('shuttle:pole', { color: '#d9a01e', rough: 0.4 }); for (const [x, z] of SEATS) { B(0.46, 0.08, 0.44, seat, x, BUS.floor + 0.42, z); B(0.46, 0.62, 0.07, seat, x, BUS.floor + 0.76, z - 0.24); B(0.1, 0.4, 0.3, dark, x, BUS.floor + 0.2, z); }
  for (const [x, z] of [[0.62, D0 - 0.08], [0.62, D1 + 0.06], [-0.45, 1.3], [0.45, -1.75]]) { const c = new T.CylinderGeometry(0.018, 0.018, 2.3, 7), o = new T.Mesh(c, pole); o.position.set(x, BUS.floor + 1.16, z); body.add(o); }
  { const x = -0.62, z = 3.2, coat = MT.std('veh:busdriver', { color: '#22314a' }), sk = MT.std('veh:skin', { color: '#c9956b', rough: 0.6 }); B(0.5, 0.75, 0.12, seat, x, 1.12, z - 0.28); B(0.5, 0.12, 0.5, seat, x, 0.86, z); B(0.04, 1.3, 0.9, gloss, -0.24, 1.0, z - 0.1); const t = new T.SphereGeometry(0.21, 12, 10); t.scale(1.05, 1.5, 0.75); const o = new T.Mesh(t, coat); o.position.set(x, 1.2, z - 0.05); body.add(o); const h = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), sk); h.position.set(x, 1.62, z - 0.02); body.add(h); const c = new T.Mesh(new T.TorusGeometry(0.23, 0.018, 6, 20), dark); c.position.set(x, 1.12, z + 0.45); c.rotation.x = -1.0; body.add(c); B(1.0, 0.35, 0.4, dark, x + 0.05, 0.92, z + 0.72); }
  // the double door: each leaf moves out a little, then slides away along the side
  const leaves = [-1, 1].map(s => { const g = new T.Group(); g.position.set(X - 0.02, 0, BUS.door + s * 0.3); const f = (w, h, y, z) => B(0.04, h, w, gloss, 0, y, z, g); f(0.6, 0.07, 0.36, 0); f(0.6, 0.07, 2.2, 0); f(0.05, 1.86, 1.28, -0.275); f(0.05, 1.86, 1.28, 0.275); const p = new T.Mesh(new T.PlaneGeometry(0.52, 1.8), glass); p.rotation.y = Math.PI / 2; p.position.set(0.01, 1.28, 0); p.renderOrder = 2; g.add(p); g.userData = { s, z: g.position.z, x: g.position.x }; body.add(g); return g; });
  const doors = k => { const o = Math.min(1, k * 3), a = clamp((k - 0.2) / 0.8, 0, 1), e = a * a * (3 - 2 * a); for (const g of leaves) { g.position.x = g.userData.x + 0.09 * o; g.position.z = g.userData.z + g.userData.s * 0.6 * e; } };
  const wheels = []; for (const z of BUS.axles) for (const s of [-1, 1]) { const hub = new T.Group(), w = new T.Group(); hub.position.set(s * (X - 0.17), BUS.R, z); body.add(hub); w.add(wheel(BUS.R, 0.28, s)); hub.add(w); wheels.push({ hub, w, front: z > 0 }); }
  root.add(blob(3.3, 9.6)); const bm = beam(); bm.position.set(0, 0.06, H2 + 5.8); root.add(bm);
  flatten(body, { keep: o => leaves.includes(o) || wheels.some(w => w.hub === o) });
  return finish({ root, body, wheels, leaves, doors, R: BUS.R, len: BUS.L, wid: BUS.W, axles: BUS.axles, head, tail, rev, beamM: bm });
}
export const vehMaterials = M;

// The same bodies for ordinary traffic, drawn with instancing: one draw call per material for all the cars of a kind.
const COLOURS = ['#b5321f', '#2f6f8f', '#c9ccd0', '#23262b', '#8b9096', '#f0f0ec', '#1f3a66', '#7a1a1f', '#4b5a3f', '#5d6470', '#101114', '#a7b4c2', '#30506b', '#d9d4c8'];
export function buildTrafficCars(kind, count, scene) {
  const COL = kind === 'van' ? ['#f2f2ee', '#eceae4', '#c9ccd0', '#f2f2ee', '#23262b', '#1f3a66'] : kind === 'taxi' ? ['#101114', '#c9ccd0', '#23262b'] : COLOURS; const paint = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28, metalness: 0.25, envMapIntensity: 1 }), t = buildCarModel(kind, { paint, badge: false, plates: false }), parts = {}, inv = new T.Matrix4(); t.root.updateMatrixWorld(true); inv.copy(t.body.matrixWorld).invert();
  if (kind === 'taxi') { const o = new T.Mesh(new T.BoxGeometry(0.62, 0.15, 0.16), new T.MeshStandardMaterial({ color: '#f4d36a' })), p = new T.Mesh(new T.BoxGeometry(0.7, 0.03, 0.2), new T.MeshStandardMaterial({ color: '#222222' })); o.position.set(0, 1.74, -0.35); p.position.set(0, 1.65, -0.35); t.body.add(o, p); t.root.updateMatrixWorld(true); }
  const wheelParts = {}, w0 = t.wheels[1]; w0.w.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(new T.Matrix4().multiplyMatrices(new T.Matrix4().copy(w0.hub.matrixWorld).invert(), o.matrixWorld)); (wheelParts[o.material.uuid] = wheelParts[o.material.uuid] || { m: o.material, g: [] }).g.push(g); } });
  t.body.traverse(o => { if (!o.isMesh || t.wheels.some(w => { let q = o; while (q) { if (q === w.hub) return true; q = q.parent; } return false; })) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const k = o.material === paint ? 'paint' : o.name === 'glass' ? 'glass' : o.material === t.tail ? 'tail' : o.material === t.head ? 'head' : 'trim', c = o.material.color, n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); (parts[k] = parts[k] || []).push(g); });
  const group = new T.Group(); group.name = 'traffic:' + kind; scene.add(group); const mk = (g, m, n, cast) => { const o = new T.InstancedMesh(g, m, n); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); group.add(o); return o; };
  const lampM = c => new T.MeshStandardMaterial({ color: '#202020', emissive: c, roughness: 0.2 });
  const P = { paint: mk(mergeGeometries(parts.paint), paint, count, true), glass: mk(mergeGeometries(parts.glass), MT.std('traffic:glass', { color: '#0d1216', rough: 0.06, metal: 0.4, envI: 1.4 }), count, false), trim: mk(mergeGeometries(parts.trim, { color: true }), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 }), count, false), head: mk(mergeGeometries(parts.head), lampM('#6a747d'), count, false), tail: mk(mergeGeometries(parts.tail), new T.MeshBasicMaterial({ color: '#ffffff' }), count, false) };
  const W = Object.values(wheelParts).map(q => mk(mergeGeometries(q.g), q.m, count * 4, false)), hub = t.wheels.map(w => w.hub.position.clone()), O = new T.Object3D(), X = new T.Matrix4(), Y = new T.Matrix4(), hid = new T.Matrix4().makeScale(0, 0, 0), on = new T.Color('#ff2020'), off = new T.Color('#4a0408'), dusk = new T.Color('#a01016'), E = new T.Euler(), Q = new T.Quaternion(), one = new T.Vector3(1, 1, 1); let night = 0;
  const cars = Array.from({ length: count }, (_, i) => { P.paint.setColorAt(i, new T.Color(COL[(i * 5 + ({ saloon: 3, hatch: 7, suv: 1 }[kind] || 0)) % COL.length]).convertSRGBToLinear()); P.tail.setColorAt(i, off); const k = kind === 'van' ? [1, 0.94, 1.06][i % 3] : kind === 'saloon' ? 0.95 : [1, 0.93, 0.97][i % 3], root = new T.Object3D(); root.rotation.order = 'YXZ'; return { root, wheels: [], R: t.R * k, len: t.len * k, wid: t.wid * k, axles: t.axles.map(a => a * k), k, brake: false, steer: 0, spin: 0, shown: false, lights(b) { this.brake = b; }, setNight() {} }; });
  function sync(camera, range) {
    let any = false; cars.forEach((c, i) => {
      const p = c.root.position, vis = c.shown && (!camera || camera.position.distanceTo(p) < range); if (!vis) { for (const o of Object.values(P)) o.setMatrixAt(i, hid); for (const w of W) for (let k = 0; k < 4; k++) w.setMatrixAt(i * 4 + k, hid); return; } any = true;
      O.position.copy(p); O.quaternion.setFromEuler(c.root.rotation); O.scale.setScalar(c.k); O.updateMatrix(); for (const o of Object.values(P)) o.setMatrixAt(i, O.matrix); P.tail.setColorAt(i, c.brake ? on : night > 0.2 ? dusk : off);
      hub.forEach((h, k) => { const left = h.x > 0, f = h.z > 0; X.compose(h, Q.setFromEuler(E.set(0, (f ? c.steer : 0) + (left ? 0 : Math.PI), 0)), one); Y.makeRotationX(left ? c.spin : -c.spin); X.multiply(Y).premultiply(O.matrix); for (const w of W) w.setMatrixAt(i * 4 + k, X); });
    }); group.visible = any; if (!any) return; for (const o of [...Object.values(P), ...W]) o.instanceMatrix.needsUpdate = true; if (P.tail.instanceColor) P.tail.instanceColor.needsUpdate = true;
  }
  return { cars, sync, group, setNight: n => { night = n; P.head.material.emissive.set(n > 0.2 ? '#fff2d6' : '#6a747d'); P.head.material.emissiveIntensity = n > 0.2 ? 2 : 1; } };
}

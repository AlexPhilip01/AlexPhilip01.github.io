// Road signs: their faces, drawn after the UK designs (Traffic Signs Regulations and General Directions 2016; "Know Your Traffic Signs"), and the warning signs
// at the raised zebra crossings, each set where the driver who comes towards the crossing can see it.
import { T, clamp } from './util.js';
import * as MT from './materials.js';
import { CLS } from './ground.js';

const label = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d', { willReadFrequently: true })); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

// ---------------------------------------------------------------- faces, on a square of 256
const RED = '#c8102e', BLUE = '#1d4f9c', BLACK = '#111315';
const disc = (x, c) => { x.fillStyle = c; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); };
const poly = (x, p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
// the red triangle with its rounded corners and white field; draws what is given inside it
function triangle(x, X, Y, s, inside) { x.save(); x.translate(X, Y); x.scale(s, s); x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = RED; x.lineWidth = 22; x.beginPath(); x.moveTo(0, -96); x.lineTo(111, 96); x.lineTo(-111, 96); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, -66); x.lineTo(80, 72); x.lineTo(-80, 72); x.closePath(); x.fill(); x.fillStyle = x.strokeStyle = BLACK; inside(x); x.restore(); }
// diagram 544, zebra crossing: a figure walking over the stripes
function zebra(x) { x.lineCap = 'round'; x.beginPath(); x.arc(4, -31, 9.5, 0, 7); x.fill(); const l = (w, ...p) => { x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }; l(17, [1, -12], [-1, 11]); l(9.5, [0, 13], [13, 30], [17, 47]); l(9.5, [-2, 13], [-10, 31], [-23, 45]); l(6.5, [3, -13], [16, 0], [27, -2]); l(6.5, [-1, -13], [-13, 1], [-17, 14]); for (let k = 0; k < 6; k++) poly(x, [[-66 + k * 23, 68], [-55 + k * 23, 68], [-49 + k * 20, 53], [-58 + k * 20, 53]].map(([a, b]) => [clamp(a, -72, 72), b])); }
export const FACES = {
  652: x => { x.fillStyle = BLUE; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(7, 7, 242, 242); x.fillStyle = '#fff'; x.fillRect(108, 96, 40, 128); poly(x, [[128, 28], [206, 116], [50, 116]]); },
  '611.1': x => { disc(x, BLUE); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 21; for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.094; x.beginPath(); x.arc(128, 128, 66, a, a + 1.2); x.stroke(); const e = a + 1.2, X = 128 + Math.cos(e) * 66, Y = 128 + Math.sin(e) * 66, t = [-Math.sin(e), Math.cos(e)], n = [Math.cos(e), Math.sin(e)]; poly(x, [[X + n[0] * 27, Y + n[1] * 27], [X - n[0] * 27, Y - n[1] * 27], [X + t[0] * 40 - n[0] * 7, Y + t[1] * 40 - n[1] * 7]]); } }, // three arrows, clockwise
  '670:15': x => { disc(x, RED); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 94, 0, 7); x.fill(); x.fillStyle = BLACK; x.font = '700 124px "Arial Narrow", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('15', 128, 136); },
  816: x => { x.fillStyle = BLUE; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(7, 7, 242, 242); x.fillStyle = '#fff'; x.fillRect(108, 80, 40, 148); x.fillStyle = RED; x.fillRect(60, 40, 136, 46); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(60, 40, 136, 46); },
  544: x => triangle(x, 128, 136, 1, zebra),
  616: x => { disc(x, RED); x.fillStyle = '#fff'; x.fillRect(46, 104, 164, 48); }
};

// ---------------------------------------------------------------- mapped signs, car park signs and bins are points on a map: a few of them fall on the edge of a modelled road or in a wall.
// Each such one is moved the shortest way to clear ground (Phase 5F). Car park signs, whose direction nobody has mapped, are turned square to the road that passes them.
export function settleSigns(env, data, lc) {
  const rings = data.buildings.map(b => b.o), road = (x, z) => lc.at(x, z) === CLS.ROAD, dist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1e-9), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
  const wall = (x, z) => rings.some(r => { let b = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { if (Math.abs(r[i][0] - x) > 90) return false; if (dist(x, z, r[j], r[i]) < 0.7) return true; if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) b = !b; } return b; }), paths = data.paths.edges.map(e => e[4]), onPath = (x, z) => paths.some(p => { for (let i = 1; i < p.length; i++) if (Math.abs(p[i][0] - x) < 40 && dist(x, z, p[i - 1], p[i]) < 0.4) return true; return false; });
  const K = []; for (const l of data.road_edges) for (let i = 1; i < l.length; i++) K.push([l[i - 1], l[i]]); const kerb = (x, z) => { let bd = 9, sd = 1; for (const [a, b] of K) { if (Math.abs(a[0] - x) > 12 || Math.abs(a[1] - z) > 12) continue; const d = dist(x, z, a, b); if (d < bd) { bd = d; sd = (x - a[0]) * (b[1] - a[1]) >= (z - a[1]) * (b[0] - a[0]) ? 1 : -1; } } return bd * sd; }; // negative on the carriageway
  const clear = (x, z, r) => { if (road(x, z) || wall(x, z) || kerb(x, z) < r * 0.8) return false; for (let a = 0; a < 6.2; a += 0.785) if (road(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; return true; }, moved = [];
  const settle = (s, r, kind) => { if (clear(s[0], s[1], r)) return; for (let d = 0.1; d < 5; d += 0.1) for (let a = 0; a < 6.28; a += 0.262) { const x = s[0] + Math.cos(a) * d, z = s[1] + Math.sin(a) * d; if (clear(x, z, r) && !onPath(x, z)) { moved.push([kind, s[0], s[1], +d.toFixed(1)]); s[0] = +x.toFixed(2); s[1] = +z.toFixed(2); return; } } moved.push([kind, s[0], s[1], null]); };
  for (const s of env.signs) settle(s, 0.4, 'sign ' + s[3]); for (const b of env.furniture.bins) settle(b, 0.35, 'bin'); for (const [l, k] of [[env.furniture.maps, 'map board'], [env.furniture.lamps, 'lamp'], [data.furniture.lamps, 'lamp'], [data.furniture.bollards, 'bollard']]) for (const p of l || []) if (road(p[0], p[1]) || kerb(p[0], p[1]) < 0.1) settle(p, 0.3, k);
  for (const s of env.parking_signs) { settle(s, 0.45, 'car park ' + s[3]); let bd = 16, h = null; for (const e of data.roads.edges) for (let i = 1; i < e[4].length; i++) { const a = e[4][i - 1], b = e[4][i], d = dist(s[0], s[1], a, b); if (d < bd) { bd = d; h = Math.atan2(b[0] - a[0], b[1] - a[1]); } } if (h !== null) s[2] = Math.cos(h - s[2]) < 0 ? h + Math.PI : h; }
  return moved;
}

// ---------------------------------------------------------------- diagram 544 with the plate "Humped crossing" (547.8), on the yellow backing board seen on the campus
const W = 0.78, H = 1.02, LOW = 2.1; // the board, and the height of its lower edge above the footway
function board() {
  const m = new T.MeshStandardMaterial({ roughness: 0.45, map: label(312, 408, x => { x.fillStyle = '#ffd21c'; x.fillRect(0, 0, 312, 408); triangle(x, 156, 146, 1.12, zebra); x.fillStyle = '#ffffff'; x.fillRect(20, 288, 272, 104); x.strokeStyle = BLACK; x.lineWidth = 5; x.strokeRect(27, 295, 258, 90); x.fillStyle = BLACK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 40px Arial'; x.fillText('Humped', 156, 320); x.fillText('crossing', 156, 361); }) }); return m;
}
// Where one of these signs goes. A driver sees a sign on the left of the road, before the crossing, facing him. Until Phase 5F they stood beyond it on the left and showed their backs
// as a mirrored face. h: direction of travel. back(s): the middle of the road s metres before the crossing, with the direction of travel there
export function seat({ back, lc, grid, paths, crowns }) {
  const road = (x, z) => lc.at(x, z) === CLS.ROAD, seen = (x, z, y, hd) => { let n = 0; for (const d of [8, 14, 22]) { const q = back.at(back.s + d), ex = q[0] + Math.cos(q[2]) * 1.4, ez = q[1] - Math.sin(q[2]) * 1.4, ey = q[3] + 1.25; if (Math.cos(q[2] - hd) < 0.5) { n += 0.5; continue; } let ok = true; const L = Math.hypot(x - ex, z - ez); for (let s = 1; s < L - 0.6 && ok; s += 0.5) { const t = s / L, X = ex + (x - ex) * t, Z = ez + (z - ez) * t, Y = ey + (y - ey) * t; if (grid.heightAt(X, Z) > Y) ok = false; for (const c of crowns(X, Z)) { const u = (X - c.x) / c.sx, v = (Y - c.y) / c.sy, w = (Z - c.z) / c.sz; if (u * u + v * v + w * w < 1) { ok = false; break; } } } if (ok) n++; } return n; };
  let best = null; for (let s = 4; s <= 18; s += 0.5) { back.s = s; const q = back.at(s), lx = Math.cos(q[2]), lz = -Math.sin(q[2]); let k = 0; while (k < 8 && road(q[0] + lx * k, q[1] + lz * k)) k += 0.1; if (k < 1 || k >= 8) continue;
    for (const o of [0.5, 0.65, 2.05, 2.4]) { const x = q[0] + lx * (k + o), z = q[1] + lz * (k + o); let ok = !grid.isSolid(x, z); for (let a = 0; a < 6.3 && ok; a += 0.785) { if (road(x + Math.cos(a) * 0.42, z + Math.sin(a) * 0.42) || grid.ownerAt(x + Math.cos(a) * 0.7, z + Math.sin(a) * 0.7) >= 0 || grid.isSolid(x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45)) ok = false; } if (!ok || paths(x, z) < 0.36) continue; const n = seen(x, z, q[3] + LOW + H / 2, q[2]), v = n - Math.abs(s - 6) * 0.06 - (o > 1 ? 0.5 : 0); if (!best || v > best.v) best = { v, x, z, ry: q[2] + Math.PI, seen: n, s }; } }
  return best;
}
export function buildCrossingSigns({ env, data, terrain, lc, grid, trees }) {
  const g = new T.Group(), out = []; g.name = 'crossing signs'; const E = data.roads.edges.filter(e => e[4].length > 1), segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-9, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1); return [Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z), t]; };
  const cell = new Map(); for (const l of trees.crowns.values()) for (const c of l) { const r = Math.max(c.sx, c.sz); for (let i = Math.floor((c.x - r) / 8); i <= (c.x + r) / 8; i++) for (let j = Math.floor((c.z - r) / 8); j <= (c.z + r) / 8; j++) { const k = i + ',' + j; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(c); } } const none = [], crowns = (x, z) => cell.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || none;
  const near = data.paths.edges.map(e => e[4]), paths = (x, z) => { let d = 9; for (const p of near) for (let i = 1; i < p.length; i++) { if (Math.abs(p[i][0] - x) + Math.abs(p[i][1] - z) > 40) continue; d = Math.min(d, segD(x, z, p[i - 1], p[i])[0]); } return d; };
  for (const [x, z, a, , kind, table] of env.crossings) {
    if (!table || !(kind === 'zebra' || kind === 'marked')) continue; // no sign where the map shows no zebra: diagram 544 means one
    let e = null, bd = 9; for (const q of E) for (let i = 1; i < q[4].length; i++) { const [d, t] = segD(x, z, q[4][i - 1], q[4][i]); if (d < bd) { bd = d; e = { q, i, t }; } } if (!e) continue;
    for (const way of [1, -1]) { const p = e.q[4], A = p[e.i - 1], B = p[e.i], along = Math.cos(Math.atan2(B[0] - A[0], B[1] - A[1]) - (way > 0 ? a : a + Math.PI)) > 0; if (e.q[5] && !along) continue; // nobody comes that way on a one-way road
      // the road as the driver comes along it, walked backwards from the crossing
      const L = [[A[0] + (B[0] - A[0]) * e.t, A[1] + (B[1] - A[1]) * e.t], ...(along ? p.slice(0, e.i).reverse() : p.slice(e.i))].filter((v, i, l) => !i || Math.hypot(v[0] - l[i - 1][0], v[1] - l[i - 1][1]) > 0.05); if (L.length < 2) continue;
      const at = s => { let i = 1; for (;;) { const u = L[i - 1], v = L[i], l = Math.hypot(v[0] - u[0], v[1] - u[1]); if (s <= l || i === L.length - 1) { const X = u[0] + (v[0] - u[0]) * s / l, Z = u[1] + (v[1] - u[1]) * s / l; return [X, Z, Math.atan2(u[0] - v[0], u[1] - v[1]), terrain.surface(X, Z)]; } s -= l; i++; } };
      const q = seat({ back: { at, s: 0 }, lc, grid, paths, crowns }); if (q) { const m = env.signs.find(s => s[3] === '544' && Math.hypot(s[0] - q.x, s[1] - q.z) < 6); if (m) { q.x = m[0]; q.z = m[1]; q.mapped = true; } } if (q) out.push({ ...q, crossing: [x, z], way }); else out.push({ missing: true, crossing: [x, z], way }); } }
  const S = out.filter(q => !q.missing), M = new T.Object3D(), put = (geo, m, f) => { const o = new T.InstancedMesh(geo, m, Math.max(1, S.length)); S.forEach((q, i) => { M.position.set(q.x, terrain.surface(q.x, q.z), q.z); M.rotation.set(0, q.ry, 0); f(M, q); M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); o.count = S.length; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; };
  const lift = (y, d) => (o, q) => { o.position.y += y; o.position.x += Math.sin(q.ry) * d; o.position.z += Math.cos(q.ry) * d; }, back = new T.PlaneGeometry(W, H); back.rotateY(Math.PI); const metal = MT.std('post:grey', { color: '#8d9399', rough: 0.5, metal: 0.6 });
  put(new T.CylinderGeometry(0.038, 0.038, LOW + H + 0.3, 10), metal, lift((LOW + H) / 2 - 0.15, 0)); put(new T.PlaneGeometry(W, H), board(), lift(LOW + H / 2, 0.062)).name = 'crossing signs:face'; put(back, MT.std('sign:back2', { color: '#8b9093', rough: 0.55, metal: 0.4 }), lift(LOW + H / 2, 0.052)); put(new T.BoxGeometry(W * 0.8, 0.045, 0.03), metal, lift(LOW + H * 0.28, 0.036)); put(new T.BoxGeometry(W * 0.8, 0.045, 0.03), metal, lift(LOW + H * 0.76, 0.036));
  for (const q of S) grid.fillCircle(q.x, q.z, 0.1, true); g.userData.signs = out; return g;
}

// Jointed sports players: shared parts, one instanced mesh per part. Arms are aimed, so that a racket or a ball can be brought to an exact point.
import { T, clamp } from './util.js';

const lin = c => new T.Color(c).convertSRGBToLinear();
export function kitParts(low) {
  const n = low ? 6 : 9, taper = (r0, r1, h, y, sx = 1, sz = 1, k = n) => { const g = new T.CylinderGeometry(r1, r0, h, k); g.scale(sx, 1, sz); g.translate(0, y, 0); return g; }, ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => { const g = new T.SphereGeometry(r, low ? 7 : 11, low ? 5 : 8); g.scale(sx, sy, sz); g.translate(x, y, z); return g; }, box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  const merge = gs => { const a = gs.map(g => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const f = new Float32Array(a.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of a) { f.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(f, 3)); } return out; };
  const shoe = box(0.09, 0.075, 0.26, 0, -0.445, 0.055), hand = [ball(0.042, 0, -0.29, 0, 0.8, 1.2, 0.8)];
  const face = ball(0.105, 0, 0.12, 0, 0.88, 1.16, 1), neck = taper(0.05, 0.05, 0.12, 0);
  const tennis = { torso: merge([taper(0.135, 0.18, 0.36, 0.2, 1.1, 0.68), ball(0.18, 0, 0.38, 0, 1.14, 0.42, 0.68), taper(0.13, 0.135, 0.12, -0.02, 1.12, 0.7)]), hips: taper(0.175, 0.145, 0.2, 0, 1.08, 0.76), thigh: merge([taper(0.07, 0.092, 0.26, -0.12), taper(0.054, 0.07, 0.24, -0.33)]), hem: taper(0.112, 0.112, 0.27, -0.07), shin: merge([taper(0.045, 0.056, 0.3, -0.15)]), sock: taper(0.044, 0.05, 0.13, -0.35), shoe, upper: merge([taper(0.037, 0.045, 0.28, -0.15), ball(0.045, 0, 0, 0)]), sleeve: merge([taper(0.058, 0.063, 0.17, -0.08), ball(0.064, 0, 0, 0)]), fore: merge([taper(0.029, 0.037, 0.25, -0.13), ...hand]), head: merge([face, neck]), hair: ball(0.112, 0, 0.155, -0.012, 0.92, 0.98, 1.02), cap: merge([ball(0.118, 0, 0.17, -0.004, 0.94, 0.72, 1.04), box(0.13, 0.012, 0.1, 0, 0.18, 0.14)]) };
  const bar = (w, y, z, r = 0.007) => { const g = new T.TorusGeometry(w, r, 4, 8, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.12); g.translate(0, y, z); return g; };
  const grid = { // shoulder pads give the wide, square outline; trousers end below the knee; the helmet has a cage
    torso: merge([taper(0.15, 0.2, 0.36, 0.18, 1.12, 0.78), ball(0.2, 0, 0.36, 0, 1.2, 0.5, 0.86), ball(0.135, -0.215, 0.41, 0, 1.12, 0.66, 1.12), ball(0.135, 0.215, 0.41, 0, 1.12, 0.66, 1.12), taper(0.15, 0.15, 0.12, -0.02, 1.12, 0.8)]), hips: taper(0.185, 0.155, 0.22, 0, 1.08, 0.86), thigh: merge([taper(0.075, 0.108, 0.3, -0.12), taper(0.066, 0.08, 0.22, -0.35), ball(0.072, 0, -0.42, 0.02)]), hem: taper(0.06, 0.066, 0.12, -0.05), shin: taper(0.045, 0.06, 0.38, -0.21), shoe, upper: merge([taper(0.044, 0.052, 0.28, -0.15), ball(0.05, 0, 0, 0)]), sleeve: merge([taper(0.07, 0.078, 0.16, -0.08), ball(0.082, 0, 0, 0)]), fore: merge([taper(0.032, 0.042, 0.25, -0.13), ...hand]), head: merge([ball(0.098, 0, 0.11, 0.012, 0.86, 1.1, 1), neck]), helmet: (() => { const g = new T.SphereGeometry(0.142, low ? 10 : 16, low ? 7 : 11, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.76); g.scale(0.94, 1.06, 1.12); g.translate(0, 0.145, 0); const top = new T.SphereGeometry(0.143, low ? 10 : 16, 5, 0, Math.PI * 2, 0, Math.PI * 0.36); top.scale(0.94, 1.06, 1.12); top.translate(0, 0.145, 0); return merge([g, top]); })(), cage: merge([bar(0.118, 0.1, 0.03), bar(0.12, 0.062, 0.028), bar(0.108, 0.026, 0.024), box(0.008, 0.08, 0.008, 0, 0.063, 0.16)]) };
  return { tennis, grid };
}
const PAIR = { thigh: 1, hem: 1, shin: 1, sock: 1, shoe: 1, sleeve: 1, upper: 1, fore: 1 };

// players: [{ size, col: { part: colour } }]; pose fields are set by the caller before draw()
export function buildAthletes(parent, parts, players, name, phone) {
  const N = players.length, mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, side: parts.helmet ? T.DoubleSide : T.FrontSide }), M = {};
  for (const [k, g] of Object.entries(parts)) { const m = new T.InstancedMesh(g, mat, PAIR[k] ? N * 2 : N); m.castShadow = /torso|hips|thigh|shin|head|helmet|upper|fore/.test(k) && !(phone && /upper|fore/.test(k)); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = name + ':' + k; parent.add(m); M[k] = m; players.forEach((p, i) => { const c = lin(p.col[k] || '#ffffff'); if (PAIR[k]) { m.setColorAt(i * 2, c); m.setColorAt(i * 2 + 1, c); } else m.setColorAt(i, c); }); m.instanceColor.needsUpdate = true; }
  const R = new T.Matrix4(), H = new T.Matrix4(), C = new T.Matrix4(), J = new T.Matrix4(), K = new T.Matrix4(), I = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), s3 = new T.Vector3(), dn = new T.Vector3(0, -1, 0), d3 = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0);
  const joint = (out, par, x, y, z, rx, ry = 0, rz = 0) => out.makeRotationFromEuler(e.set(rx, ry, rz)).setPosition(x, y, z).premultiply(par);
  const aim = (out, par, x, y, z, d) => { d3.set(d[0], d[1], d[2]).normalize(); return out.makeRotationFromQuaternion(q.setFromUnitVectors(dn, d3)).setPosition(x, y, z).premultiply(par); };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // body frame: +z ahead, +x to the player's left. p: x, y, z, h (heading), v (speed), ph (stride), crouch 0..1, lean, twist, fall 0..1, arms [left, right] = [upper, fore] directions
  function draw(p, i) {
    const run = clamp(p.v / 6, 0, 1), sw = Math.sin(p.ph), amp = 0.12 * Math.min(1, p.v) + 0.62 * run, cr = p.crouch || 0, fall = p.fall || 0, split = p.split || 0;
    // legs first: the hips are set so that the lower foot is exactly on the ground
    const leg = [0, 1].map(n => { const sd = n ? -1 : 1, th = sd * sw * amp + cr * 0.75 + sd * split * 0.35, kn = clamp(0.08 + run * 0.35 + (sd * Math.cos(p.ph) > 0 ? 1 : 0.15) * run + cr * 1.35 + (sd < 0 ? split * 0.3 : 0), 0.03, 2); return [th, kn, 0.1025 + 0.44 * Math.cos(th) + 0.42 * Math.cos(th - kn)]; }), hip = Math.max(leg[0][2], leg[1][2]) - 0.006;
    R.compose(v.set(p.x, p.y + fall * 0.14 * p.size, p.z), q.setFromEuler(e.set(fall * 1.45 * (p.fallBack ? -1 : 1), p.h, 0, 'YXZ')), s3.setScalar(p.size)); e.order = 'XYZ';
    const lean = (p.lean || 0) + run * 0.17 + 0.05; joint(H, R, 0, hip, 0, lean * 0.6); M.hips.setMatrixAt(i, H); joint(C, H, 0, 0.12, 0, lean * 0.4 + cr * 0.12, p.twist || 0); M.torso.setMatrixAt(i, C); p.chest = (p.chest || new T.Matrix4()).copy(C);
    joint(J, C, 0, 0.49, 0, -lean * 0.8 - cr * 0.1 + (p.look || 0), -(p.twist || 0) * 0.8); for (const k of ['head', 'hair', 'cap', 'helmet', 'cage']) if (M[k]) M[k].setMatrixAt(i, (k === 'cap' && !p.cap) || (k === 'hair' && p.cap) ? zero : J);
    for (const n of [0, 1]) {
      const sd = n ? -1 : 1, o = i * 2 + n, [th, kn] = leg[n];
      joint(J, R, sd * (0.095 + 0.05 * (cr + split)), hip - 0.04, 0, -th, 0, sd * 0.1 * (cr + split)); M.thigh.setMatrixAt(o, J); joint(K, J, 0, -0.44, 0, kn); M.shin.setMatrixAt(o, K); if (M.sock) M.sock.setMatrixAt(o, K); if (parts.helmet) M.hem.setMatrixAt(o, K); else M.hem.setMatrixAt(o, J); joint(I, K, 0, -0.42, 0, clamp(th - kn, -0.9, 0.5) * (run > 0.2 ? 0.35 : 1)); joint(J, I, 0, 0.42, 0, 0); M.shoe.setMatrixAt(o, J);
      const a = p.arms && p.arms[n], w = -sd * sw * amp * 0.9, U = a ? a[0] : [sd * 0.16, -1, w], F = a ? a[1] : [0, -1 + run * 0.9, 0.25 + run * 0.9 + w * 0.5], sx = parts.helmet ? 0.27 : 0.215;
      aim(J, C, sd * sx, parts.helmet ? 0.39 : 0.37, 0, U); M.sleeve.setMatrixAt(o, J); M.upper.setMatrixAt(o, J); d3.set(U[0], U[1], U[2]).normalize(); aim(K, C, sd * sx + d3.x * 0.29, (parts.helmet ? 0.39 : 0.37) + d3.y * 0.29, d3.z * 0.29, F); M.fore.setMatrixAt(o, K); (p.hand = p.hand || [new T.Matrix4(), new T.Matrix4()])[n].copy(K);
    }
  }
  return { M, players, draw, lerp3, flush() { for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true; }, show(on) { for (const m of Object.values(M)) m.visible = on; } };
}

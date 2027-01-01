// Sports players. The bodies come from crowd.js; here are their poses. Arms are aimed, so that a racket or a ball can be brought to an exact point.
import { T, clamp } from './util.js';
import { buildCrowd, HAS } from './crowd.js';

const lin = c => new T.Color(c).convertSRGBToLinear();
// what is worn over the body as separate pieces: only the American football players' helmet and its cage
export function kitParts(low) {
  const merge = gs => { const a = gs.map(g => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const f = new Float32Array(a.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of a) { f.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(f, 3)); } return out; };
  const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }, bar = (w, y, z, r = 0.006) => { const g = new T.TorusGeometry(w, r, low ? 4 : 6, low ? 8 : 16, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, 1, 1.12); g.translate(0, y, z); return g; };
  return { tennis: {}, grid: { helmet: (() => { const g = new T.SphereGeometry(0.142, low ? 10 : 24, low ? 7 : 16, Math.PI * 0.82, Math.PI * 1.36, 0, Math.PI * 0.76); g.scale(0.94, 1.06, 1.12); g.translate(0, 0.145, 0); const top = new T.SphereGeometry(0.143, low ? 10 : 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.36); top.scale(0.94, 1.06, 1.12); top.translate(0, 0.145, 0); return merge([g, top]); })(), cage: merge([bar(0.118, 0.1, 0.03), bar(0.12, 0.062, 0.028), bar(0.108, 0.026, 0.024), box(0.008, 0.08, 0.008, 0, 0.063, 0.16), box(0.007, 0.075, 0.007, 0.05, 0.063, 0.147), box(0.007, 0.075, 0.007, -0.05, 0.063, 0.147)]) } };
}

// players: [{ size, col: { part: colour } }]; pose fields are set by the caller before draw()
export function buildAthletes(parent, parts, players, name, phone) {
  const N = players.length, mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28, side: T.DoubleSide }), holder = new T.Group(); holder.name = name + ':people'; parent.add(holder);
  const bit = k => 2 ** HAS[k], crowd = buildCrowd(holder, players.map((p, i) => { const c = p.col, w = p.fem ? 0.9 : 0.05; return { fem: w, girth: parts.helmet ? (p.size > 1.03 ? 0.5 : 0.1) : -0.15, mask: parts.helmet ? bit('pads') : bit(p.fem ? 'tail' : 'short') + (p.cap ? bit('cap') : 0), top: c.torso, leg: c.hips, skin: c.head, hair: c.hair || '#1b1512', shoe: c.shoe, trim: parts.helmet ? c.shin : p.cap ? c.cap : '#f0f0ec', bag: '#000000', sleeve: 1, legs: parts.helmet ? 4 : 1, pattern: 0, seed: (i * 0.377) % 1 }; }), { rig: parts.helmet ? 'gridiron' : 'player', name, phone }), M = crowd.M;
  for (const [k, g] of Object.entries(parts)) { const m = new T.InstancedMesh(g, mat, N); m.castShadow = k === 'helmet'; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = name + ':' + k; holder.add(m); M[k] = m; players.forEach((p, i) => m.setColorAt(i, lin(p.col[k] || '#ffffff'))); m.instanceColor.needsUpdate = true; }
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
  return { M, players, draw, lerp3, flush() { for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true; }, show(on) { holder.visible = on; } };
}

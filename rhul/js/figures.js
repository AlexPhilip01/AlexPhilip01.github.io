// Jointed walking and sitting figures, one instanced mesh per body part. Used by the shuttle's passengers and by people crossing at the signals.
import { T, mulberry32, mergeGeometries } from './util.js';

const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }, cyl = (a, b, h, y) => { const g = new T.CylinderGeometry(a, b, h, 8); g.translate(0, y, 0); return g; }, ball = (r, y, sx = 1, sy = 1, sz = 1, z = 0) => { const g = new T.SphereGeometry(r, 10, 8); g.scale(sx, sy, sz); g.translate(0, y, z); return g; };
const PARTS = { // every part hangs from its joint
  torso: () => mergeGeometries([cyl(0.2, 0.155, 0.46, 0.27), ball(0.2, 0.5, 1, 0.45, 0.8), cyl(0.155, 0.165, 0.12, 0.02)]), head: () => mergeGeometries([ball(0.105, 0.13, 0.9, 1.16, 1), cyl(0.048, 0.052, 0.1, 0.0)]), hair: () => ball(0.113, 0.165, 0.93, 0.95, 1.02, -0.014),
  thigh: () => cyl(0.082, 0.062, 0.44, -0.21), shin: () => mergeGeometries([cyl(0.058, 0.042, 0.42, -0.2)]), shoe: () => box(0.09, 0.07, 0.25, 0, -0.43, 0.05), arm: () => mergeGeometries([cyl(0.055, 0.04, 0.54, -0.25), ball(0.043, -0.55)]), bag: () => box(0.28, 0.4, 0.14, 0, 0.3, -0.24)
};
const PAIR = { thigh: 1, shin: 1, shoe: 1, arm: 1 };

export function buildFigures(scene, count, seed, name) {
  const rnd = mulberry32(seed), mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), M = {}, group = new T.Group(); group.name = name; scene.add(group);
  for (const [k, g] of Object.entries(PARTS)) { const m = new T.InstancedMesh(g(), mat, PAIR[k] ? count * 2 : count); m.castShadow = /torso|thigh|shin|head/.test(k); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = name + ':' + k; group.add(m); M[k] = m; }
  const C = { coat: ['#b7472f', '#2e5b8a', '#3e6b4f', '#d9b04a', '#5b4a7a', '#30343a', '#8a8f96', '#c46f8f', '#e6e1d6'], leg: ['#23262e', '#33415c', '#4a4239', '#1a1b1f'], skin: ['#f0c8a4', '#d6a27a', '#a56e49', '#74492d'], hair: ['#1b1512', '#3b2618', '#6b4a2b', '#a47a45', '#111111'], bag: ['#1f2328', '#5b3f2c', '#7c2f33', '#2d4d3b'] };
  const people = [];
  for (let i = 0; i < count; i++) {
    const pick = a => new T.Color(a[(rnd() * a.length) | 0]).convertSRGBToLinear(), c = { coat: pick(C.coat), leg: pick(C.leg), skin: pick(C.skin), hair: pick(C.hair), bag: pick(C.bag) };
    M.torso.setColorAt(i, c.coat); M.head.setColorAt(i, c.skin); M.hair.setColorAt(i, c.hair); M.bag.setColorAt(i, c.bag); for (const s of [0, 1]) { M.thigh.setColorAt(i * 2 + s, c.leg); M.shin.setColorAt(i * 2 + s, c.leg); M.shoe.setColorAt(i * 2 + s, new T.Color('#141414')); M.arm.setColorAt(i * 2 + s, c.coat); }
    people.push({ i, scale: 0.93 + rnd() * 0.12, bag: rnd() < 0.6, ph: rnd() * 6, state: 'wait', x: 0, y: 0, z: 0, h: 0, walk: 0, sit: 0, stop: 0, slot: 0, seat: -1, path: null, k: 0, t: 0, idle: 0, jx: 0, jz: 0, speed: 1.15 + rnd() * 0.3 });
  }
  for (const m of Object.values(M)) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  const O = new T.Matrix4(), J = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), Sc = new T.Vector3(), P = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0);
  const joint = (x, y, z, rx) => J.makeRotationX(rx).setPosition(x, y, z);
  function pose(camera, tilt = { rx: 0, rz: 0 }, range = 160) {
    let near = false; for (const p of people) if (p.y > -50 && (p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2 < range * range) { near = true; break; } group.visible = near; if (!near) return;
    for (const p of people) {
      const i = p.i; if (p.y < -50 || (p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2 > range * range) { if (!p.off_) { p.off_ = true; for (const k in M) if (PAIR[k]) { M[k].setMatrixAt(i * 2, zero); M[k].setMatrixAt(i * 2 + 1, zero); } else M[k].setMatrixAt(i, zero); } continue; } p.off_ = false; const sit = p.sit, w = p.walk, sw = Math.sin(p.ph) * 0.5 * w, hip = sit ? 0.52 : 0.9 - Math.abs(Math.cos(p.ph)) * 0.02 * w; if (sit) E.set(tilt.rx, p.h, tilt.rz); else E.set(0, p.h, 0);
      O.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), Sc.setScalar(p.scale)); const sway = w || sit ? 0 : Math.sin(p.idle * 0.7 + p.i) * 0.015;
      const set = (k, n, m) => M[k].setMatrixAt(n, m); set('torso', i, P.multiplyMatrices(O, joint(0, hip, sit ? -0.12 : 0, 0.04 * w + sway))); set('head', i, P.multiplyMatrices(O, joint(0, hip + 0.61, sit ? -0.12 : 0, 0))); set('hair', i, P); if (p.bag && !sit) set('bag', i, P.multiplyMatrices(O, joint(0, hip, 0, 0))); else set('bag', i, zero);
      for (const s of [0, 1]) { const x = s ? 0.09 : -0.09, a = sit ? -1.5 : s ? sw : -sw, b = sit ? 1.45 : Math.max(0, -Math.sin(p.ph + (s ? 0.9 : 0.9 + Math.PI))) * 0.75 * w, z0 = sit ? -0.1 : 0; set('thigh', i * 2 + s, P.multiplyMatrices(O, joint(x, hip, z0, a))); const ky = hip - Math.cos(a) * 0.43, kz = z0 - Math.sin(a) * 0.43; set('shin', i * 2 + s, P.multiplyMatrices(O, joint(x, ky, kz, a + b))); set('shoe', i * 2 + s, P); set('arm', i * 2 + s, P.multiplyMatrices(O, joint(s ? 0.235 : -0.235, hip + 0.5, sit ? -0.1 : 0, sit ? -0.65 : s ? -sw * 0.8 : sw * 0.8))); }
    }
    for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true;
  }
  return { people, pose, group, rnd };
}

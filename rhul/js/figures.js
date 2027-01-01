// Walking and sitting people for the shuttle's stops, the signals and the sports grounds. The bodies come from crowd.js; here are only their poses.
import { T, mulberry32 } from './util.js';
import { isPhone } from './device.js';
import { buildCrowd, looks, placeWalker, stride, hipHeight } from './crowd.js';

export function buildFigures(scene, count, seed, name) {
  const rnd = mulberry32(seed), group = new T.Group(), dress = mulberry32(seed * 7 + 3); group.name = name; scene.add(group);
  const people = Array.from({ length: count }, (_, i) => { for (let k = 0; k < 5; k++) rnd(); return { i, scale: 0.93 + rnd() * 0.12, bag: rnd() < 0.6, ph: rnd() * 6, state: 'wait', x: 0, y: 0, z: 0, h: 0, walk: 0, sit: 0, stop: 0, slot: 0, seat: -1, path: null, k: 0, t: 0, idle: 0, jx: 0, jz: 0, speed: 1.15 + rnd() * 0.3, amount: 0 }; });
  const crowd = buildCrowd(group, people.map(() => looks(dress)), { name, phone: isPhone }), M = crowd.M, O = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), Sc = new T.Vector3(), g = {}, zero = new T.Matrix4().makeScale(0, 0, 0), one = new T.Matrix4();
  function pose(camera, tilt = { rx: 0, rz: 0 }, range = 160) {
    let near = false; for (const p of people) if ((p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2 < range * range) { near = true; break; } group.visible = near; if (!near) return;
    for (const p of people) {
      const sit = p.sit, t = p.idle; p.amount += ((p.walk && !sit ? 1 : 0) - p.amount) * 0.18; if (sit) E.set(tilt.rx, p.h, tilt.rz); else E.set(0, p.h, 0); O.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), Sc.setScalar(p.scale)); M.bag.setMatrixAt(p.i, p.bag && !sit ? one : zero);
      if (sit) { O.multiply(one.makeTranslation(0, 0, -0.12)); one.identity(); placeWalker(M, p.i, O, { hip: 0.54, lean: -0.06, nod: 0.12 + Math.sin(t * 0.3 + p.i) * 0.08, turn: Math.sin(t * 0.21 + p.i * 2) * 0.4, thigh: [-1.5, -1.5], knee: [1.45, 1.45], foot: [0.05, 0.05], arm: [-0.42, -0.38], elbow: [0.95, 1.0], armIn: [0.25, 0.25], foreIn: [0.35, 0.35] }); continue; }
      const a = stride(p.ph, p.amount, 0, g), still = 1 - p.amount, shift = Math.sin(t * 0.45 + p.i) * still, talk = Math.max(0, Math.sin(t * 0.5 + p.i * 1.7)) * still * (p.i % 3 === 0 ? 1 : 0);
      const c = p.cheer || 0, beat = Math.sin(t * (p.clap ? 17 : 9) + p.i), up = (v, to) => v + (to - v) * c, ph = p.i % 4 === 1 && c < 0.3 ? 1 : 0; M.has(p.i, 'phone', ph && still > 0.5);
      placeWalker(M, p.i, O, { hip: hipHeight(a) - 0.004, lean: 0.03 * p.amount + Math.sin(t * 0.9 + p.i) * 0.012, twist: a.twist + shift * 0.05, sway: a.sway + shift * 0.02, nod: 0.05 + Math.sin(t * 0.37 + p.i) * 0.06 + ph * 0.42 * still, turn: Math.sin(t * 0.33 + p.i * 1.3) * 0.35 * still, thigh: [-a.thigh[0], -a.thigh[1]], knee: a.knee, foot: [a.thigh[0] - a.knee[0] - a.foot[0], a.thigh[1] - a.knee[1] - a.foot[1]], arm: [up(-a.arm[0] - ph * 0.55 * still, p.clap ? -0.95 : -2.75 + beat * 0.16), up(-a.arm[1] - talk * 0.5, p.clap ? -0.95 : -2.75 - beat * 0.16)], elbow: [up(a.elbow[0] + ph * 1.35 * still, p.clap ? 1.15 : 0.35), up(a.elbow[1] + talk * 1.2, p.clap ? 1.15 : 0.35)], foreIn: [up(0.06 + ph * 0.35 * still, p.clap ? 0.42 + beat * 0.14 : 0), up(0.06, p.clap ? 0.42 + beat * 0.14 : 0)] }); // every fourth looks at a telephone
    }
  }
  return { people, pose, group, rnd };
}

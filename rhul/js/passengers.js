// People who use the shuttle. The number of people is fixed: those who board ride along in a seat and get off at a later stop,
// and those who get off walk away along the footpath and come back later to wait. Nobody appears or disappears in view.
import { T, clamp, mulberry32, mergeGeometries } from './util.js';
import { SEATS, BUS } from './vehicles.js';

const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }, cyl = (a, b, h, y) => { const g = new T.CylinderGeometry(a, b, h, 8); g.translate(0, y, 0); return g; }, ball = (r, y, sx = 1, sy = 1, sz = 1, z = 0) => { const g = new T.SphereGeometry(r, 10, 8); g.scale(sx, sy, sz); g.translate(0, y, z); return g; };
const PARTS = { // every part hangs from its joint
  torso: () => mergeGeometries([cyl(0.2, 0.155, 0.46, 0.27), ball(0.2, 0.5, 1, 0.45, 0.8), cyl(0.155, 0.165, 0.12, 0.02)]), head: () => mergeGeometries([ball(0.105, 0.13, 0.9, 1.16, 1), cyl(0.048, 0.052, 0.1, 0.0)]), hair: () => ball(0.113, 0.165, 0.93, 0.95, 1.02, -0.014),
  thigh: () => cyl(0.082, 0.062, 0.44, -0.21), shin: () => mergeGeometries([cyl(0.058, 0.042, 0.42, -0.2)]), shoe: () => box(0.09, 0.07, 0.25, 0, -0.43, 0.05), arm: () => mergeGeometries([cyl(0.055, 0.04, 0.54, -0.25), ball(0.043, -0.55)]), bag: () => box(0.28, 0.4, 0.14, 0, 0.3, -0.24)
};
const PAIR = { thigh: 1, shin: 1, shoe: 1, arm: 1 };

export function buildPassengers(scene, terrain, stops, count) {
  const rnd = mulberry32(441), mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), M = {}, group = new T.Group(); group.name = 'shuttle passengers'; scene.add(group);
  for (const [k, g] of Object.entries(PARTS)) { const m = new T.InstancedMesh(g(), mat, PAIR[k] ? count * 2 : count); m.castShadow = /torso|thigh|shin|head/.test(k); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = 'passenger:' + k; group.add(m); M[k] = m; }
  const C = { coat: ['#b7472f', '#2e5b8a', '#3e6b4f', '#d9b04a', '#5b4a7a', '#30343a', '#8a8f96', '#c46f8f', '#e6e1d6'], leg: ['#23262e', '#33415c', '#4a4239', '#1a1b1f'], skin: ['#f0c8a4', '#d6a27a', '#a56e49', '#74492d'], hair: ['#1b1512', '#3b2618', '#6b4a2b', '#a47a45', '#111111'], bag: ['#1f2328', '#5b3f2c', '#7c2f33', '#2d4d3b'] };
  const people = [];
  for (let i = 0; i < count; i++) {
    const pick = a => new T.Color(a[(rnd() * a.length) | 0]).convertSRGBToLinear(), c = { coat: pick(C.coat), leg: pick(C.leg), skin: pick(C.skin), hair: pick(C.hair), bag: pick(C.bag) };
    M.torso.setColorAt(i, c.coat); M.head.setColorAt(i, c.skin); M.hair.setColorAt(i, c.hair); M.bag.setColorAt(i, c.bag); for (const s of [0, 1]) { M.thigh.setColorAt(i * 2 + s, c.leg); M.shin.setColorAt(i * 2 + s, c.leg); M.shoe.setColorAt(i * 2 + s, new T.Color('#141414')); M.arm.setColorAt(i * 2 + s, c.coat); }
    people.push({ i, scale: 0.93 + rnd() * 0.12, bag: rnd() < 0.6, ph: rnd() * 6, state: 'wait', x: 0, y: 0, z: 0, h: 0, walk: 0, sit: 0, stop: 0, slot: 0, seat: -1, path: null, k: 0, t: 0, idle: 0, jx: 0, jz: 0, speed: 1.15 + rnd() * 0.3 });
  }
  for (const m of Object.values(M)) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  const seats = SEATS.map(() => null);
  const place = (p, x, z, h) => { p.x = x; p.z = z; p.h = h; p.y = terrain.surface(x, z); };
  // to begin with: people at every stop, and a few already on the bus
  let n = 0; stops.forEach((s, si) => s.slots.slice(0, s.waiting).forEach((q, k) => { const p = people[n++]; p.stop = si; p.slot = k; place(p, q[0], q[1], s.face); }));
  for (let k = 0; n < count && k < seats.length; k++) { const p = people[n++]; p.state = 'ride'; p.seat = k; seats[k] = p; p.sit = 1; }

  // follow a list of points; returns true at the end. Points are [x, z, y (optional: on the bus)]
  function follow(p, dt) {
    const q = p.path[p.k]; if (!q) return true; const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), st = p.speed * dt * (q[2] === undefined ? 1 : 0.75);
    if (d > 0.02) { let a = Math.atan2(dx, dz) - p.h; a = Math.atan2(Math.sin(a), Math.cos(a)); p.h += clamp(a, -6 * dt, 6 * dt); }
    p.walk = 1; const f = d > 0 ? Math.min(1, st / d) : 1, ty = q[2] !== undefined ? q[2] : terrain.surface(p.x, p.z); p.x += dx * f; p.z += dz * f; p.ph += Math.min(st, d) * 4.6; p.y += clamp(ty - p.y, -1.3 * dt, 1.3 * dt);
    if (d <= st) p.k++; return p.k >= p.path.length;
  }
  // the bus is standing at a stop with its doors open: at(x, y, z) turns a place on the bus into a place in the world
  let job = null;
  function begin(si, bus) {
    const s = stops[si], F = BUS.floor, at = bus.at, riders = seats.filter(Boolean), off = riders.slice().sort((a, b) => b.t - a.t).slice(0, s.off), on = people.filter(p => p.state === 'wait' && p.stop === si && !p.path);
    const aisle = z => at(0.08, F, z), out = at(1.85, 0, BUS.door), h = bus.h; job = { si, off: off.length, on: on.length, done: 0, total: off.length + on.length, waits: [], bus, h };
    let delay = 0; for (const p of off) { const z = SEATS[p.seat][1]; job.waits.push([p, delay, () => { seats[p.seat] = null; p.seat = -1; p.state = 'alight'; p.sit = 0; p.stop = si; const a = aisle(z), b = aisle(BUS.door), d = at(1.0, F, BUS.door); p.path = [[a[0], a[2], a[1]], [b[0], b[2], b[1]], [d[0], d[2], d[1]], [out[0], out[2]]].concat(s.away.map((q, i) => i ? [q[0] + p.jx, q[1] + p.jz] : q)); p.outAt = 4; p.k = 0; }]); p.jx = (rnd() - 0.5) * 0.7; p.jz = (rnd() - 0.5) * 0.7; delay += 1.7; }
    delay += off.length ? 2.6 : 0;
    for (const p of on) { const q = at(1.95, 0, BUS.door + 0.1); job.waits.push([p, delay, () => { const seat = seats.findIndex(v => !v); if (seat < 0) { job.done++; return; } seats[seat] = p; p.seat = seat; p.state = 'board'; const [sx, sz] = SEATS[seat], d = at(1.0, F, BUS.door), b = aisle(BUS.door), a = aisle(sz + 0.12), c = at(sx * 0.95, F, sz + 0.12); p.path = [[q[0], q[2]], [d[0], d[2], d[1]], [b[0], b[2], b[1]], [a[0], a[2], a[1]], [c[0], c[2], c[1]]]; p.k = 0; }]); delay += 1.7; }
    return job;
  }
  function update(dt, bus) {
    if (job) { for (const w of job.waits) if (w[1] >= 0) { w[1] -= dt; if (w[1] < 0) w[2](); } }
    for (const p of people) {
      p.walk = 0;
      if (p.state === 'ride') { const [sx, sz] = SEATS[p.seat], q = bus.at(sx, BUS.floor, sz); p.x = q[0]; p.y = q[1]; p.z = q[2]; p.h = bus.h; p.sit = 1; p.t += dt; }
      else if (p.state === 'board') { if (follow(p, dt)) { p.state = 'ride'; p.t = 0; p.sit = 1; if (job) job.done++; } }
      else if (p.state === 'alight') { const k = p.k; if (follow(p, dt)) { p.state = 'away'; p.t = 0; p.rest = stops[p.stop].rest + rnd() * 30; } if (k < p.outAt && p.k >= p.outAt && job) job.done++; if (p.k >= p.outAt && !p.clear) p.clear = 1; }
      else if (p.state === 'away') { p.t += dt; if (p.t > p.rest) { const s = stops[p.stop], used = new Set(people.filter(o => o !== p && o.stop === p.stop && (o.state === 'wait')).map(o => o.slot)), k = s.slots.findIndex((_, i) => !used.has(i)); if (k >= 0) { p.slot = k; p.state = 'wait'; p.path = s.away.slice().reverse().concat([s.slots[k]]); p.k = 0; } else p.t = 0; } }
      else if (p.state === 'wait') { if (p.path) { if (follow(p, dt)) p.path = null; } else { let a = stops[p.stop].face + Math.sin(p.ph + p.idle * 0.13) * 0.35 - p.h; a = Math.atan2(Math.sin(a), Math.cos(a)); p.h += clamp(a, -1.5 * dt, 1.5 * dt); } }
      p.idle = (p.idle || 0) + dt;
    }
  }
  const O = new T.Matrix4(), J = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), Sc = new T.Vector3(), P = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0);
  const joint = (x, y, z, rx) => J.makeRotationX(rx).setPosition(x, y, z);
  function pose(camera, tilt) {
    let near = false; for (const p of people) if ((p.x - camera.position.x) ** 2 + (p.z - camera.position.z) ** 2 < 160 * 160) { near = true; break; } group.visible = near; if (!near) return;
    for (const p of people) {
      const i = p.i, sit = p.sit, w = p.walk, sw = Math.sin(p.ph) * 0.5 * w, hip = sit ? 0.52 : 0.9 - Math.abs(Math.cos(p.ph)) * 0.02 * w; if (sit) E.set(tilt.rx, p.h, tilt.rz); else E.set(0, p.h, 0);
      O.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), Sc.setScalar(p.scale)); const sway = w || sit ? 0 : Math.sin(p.idle * 0.7 + p.i) * 0.015;
      const set = (k, n, m) => M[k].setMatrixAt(n, m); set('torso', i, P.multiplyMatrices(O, joint(0, hip, sit ? -0.12 : 0, 0.04 * w + sway))); set('head', i, P.multiplyMatrices(O, joint(0, hip + 0.61, sit ? -0.12 : 0, 0))); set('hair', i, P); if (p.bag && !sit) set('bag', i, P.multiplyMatrices(O, joint(0, hip, 0, 0))); else set('bag', i, zero);
      for (const s of [0, 1]) { const x = s ? 0.09 : -0.09, a = sit ? -1.5 : s ? sw : -sw, b = sit ? 1.45 : Math.max(0, -Math.sin(p.ph + (s ? 0.9 : 0.9 + Math.PI))) * 0.75 * w, z0 = sit ? -0.1 : 0; set('thigh', i * 2 + s, P.multiplyMatrices(O, joint(x, hip, z0, a))); const ky = hip - Math.cos(a) * 0.43, kz = z0 - Math.sin(a) * 0.43; set('shin', i * 2 + s, P.multiplyMatrices(O, joint(x, ky, kz, a + b))); set('shoe', i * 2 + s, P); set('arm', i * 2 + s, P.multiplyMatrices(O, joint(s ? 0.235 : -0.235, hip + 0.5, sit ? -0.1 : 0, sit ? -0.65 : s ? -sw * 0.8 : sw * 0.8))); }
    }
    for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true;
  }
  return { people, seats, begin, update, pose, group, get job() { return job; }, finished: () => !job || (job.done >= job.total), end: () => { const j = job; job = null; return j; }, get aboard() { return seats.filter(Boolean).length; }, waitingAt: si => people.filter(p => p.state === 'wait' && p.stop === si).length };
}

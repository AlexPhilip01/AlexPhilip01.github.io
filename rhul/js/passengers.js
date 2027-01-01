// People who use the shuttle. The number of people is fixed: those who board ride along in a seat and get off at a later stop,
// and those who get off walk away along the footpath and come back later to wait. Nobody appears or disappears in view.
import { clamp } from './util.js';
import { buildFigures } from './figures.js';
import { SEATS, BUS } from './vehicles.js';

export function buildPassengers(scene, terrain, stops, count) {
  const { people, pose, group, rnd } = buildFigures(scene, count, 441, 'shuttle passengers');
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
  return { people, seats, begin, update, pose, group, get job() { return job; }, finished: () => !job || (job.done >= job.total), end: () => { const j = job; job = null; return j; }, get aboard() { return seats.filter(Boolean).length; }, waitingAt: si => people.filter(p => p.state === 'wait' && p.stop === si).length };
}

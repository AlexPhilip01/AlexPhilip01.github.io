// Driving shared by everything that moves by itself: the shuttle, the security cars and the traffic.
import { clamp, distToSegment } from './util.js';
import { Springs, signal } from './ride.js';

const STEP = 0.5;
// a drivable path through waypoints: [x, z] of the front axle, heading of the body, speed limit, every half metre
export function makePath(router, a30, way, { wb, lat = 1.2, side = 1, cruise = 6.7, fast = 11, loop = false, pull = [], grid = null, half = 1, body = 0.92, fixed = null, junction = null, road = null }) {
  let raw = fixed || []; if (!fixed) for (let i = 0; i + 1 < way.length; i++) { const r = router.route(...way[i], ...way[i + 1]); if (!r) throw new Error('no road from ' + way[i] + ' to ' + way[i + 1]); raw = raw.concat(i ? r.pts.slice(1) : r.pts); }
  let lane = null; if (junction && !fixed) { const q = junction.reroute(raw); raw = q.pts; lane = q.lane; } // through the crossroads in the proper lane
  const res = (p, d) => { const out = [p[0].slice()]; let need = d; for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); let s = need; while (s <= L) { out.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L]); s += d; } need = s - L; } return out; };
  let p = res(raw, STEP); const n = p.length, off = new Float64Array(n), on30 = new Uint8Array(n);
  const near = (x, z) => { let d = 1e9; for (let i = 0; i + 1 < a30.length; i++) if (Math.min(a30[i][0], a30[i + 1][0]) < x + 9 && Math.max(a30[i][0], a30[i + 1][0]) > x - 9 && Math.min(a30[i][1], a30[i + 1][1]) < z + 9 && Math.max(a30[i][1], a30[i + 1][1]) > z - 9) d = Math.min(d, distToSegment(x, z, ...a30[i], ...a30[i + 1])); return d; };
  if (!fixed) p.forEach(([x, z], i) => { const q = router.nearest(x, z), e = router.edges[q.edge]; on30[i] = near(x, z) < 8 && e[3] >= 8 ? 1 : 0; const join = Math.hypot(x + 342.1, z + 57.3); const split = Math.hypot(x + 225.5, z + 81.4); /* the two one-way roads inside the main gate run together here */ off[i] = e[5] && e[3] > 4.2 && split < 16 ? 1.15 * side : !fixed && e[5] && on30[i] && join < 40 ? 2.1 * side * (1 - join / 40) : e[5] || fixed || (lane && lane(x, z)) ? 0 : /* the two carriageways of the A30 run together at (-342, -57) */ clamp(e[3] / 2 - body - (e[3] < 5.2 ? 0.1 : 0.35), 0, 2.4) * side; /* close to the left kerb: the visitor's car uses the middle when it drives itself */ });
  const wrapI = i => loop ? (i + n) % n : clamp(i, 0, n - 1), blur = (a, r) => { const o = new Float64Array(n), G = []; for (let k = -r; k <= r; k++) G.push(Math.exp(-2.2 * k * k / (r * r))); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = G[k + r]; s += a[wrapI(i + k)] * g; w += g; } o[i] = s / w; } return o; };
  const sx = blur(p.map(q => q[0]), 5), sz = blur(p.map(q => q[1]), 5);
  if (grid) { // keep clear of walls, kerbside hedges and buildings: move towards the middle of the road where the lane is too close to one
    const want = Float64Array.from(off, (o, i) => { const a = wrapI(i - 2), b = wrapI(i + 2), dx = sx[b] - sx[a], dz = sz[b] - sz[a], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, free = d => { for (let u = -half; u <= half + 1e-6; u += half / 4) if (grid.isSolid(sx[i] + nx * (d + u), sz[i] + nz * (d + u))) return false; return true; }; if (free(o)) return o; for (let k = 0.2; k < 3; k += 0.2) { if (free(o - k * side)) return o - k * side; if (o === 0 && free(k * side)) return k * side; } return o; });
    for (let i = 0; i < n; i++) { let m = want[i]; if (off[i] > 0) for (let k = -10; k <= 10; k++) m = Math.min(m, want[wrapI(i + k)]); off[i] = m; }
  }
  let lo = null, hi = null; if (road) { // keep the wheels off the pavement: the mapped line of a road is not always in its middle, so look for both kerbs and stay clear of them; where there is no room for that, take the middle
    const J0 = junction && junction.J ? junction.J.centre : null, need = body + 0.1; lo = off.map(v => v - 2.5); hi = off.map(v => v + 2.5); const wish = off.slice();
    for (let i = 0; i < n; i++) {
      if (J0 && Math.hypot(p[i][0] - J0[0], p[i][1] - J0[1]) < 54) continue; const a = wrapI(i - 2), b = wrapI(i + 2), dx = sx[b] - sx[a], dz = sz[b] - sz[a], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, on = d => road(sx[i] + nx * d, sz[i] + nz * d); if (!on(off[i])) continue;
      let A = off[i], B = off[i]; while (A < off[i] + 7 && on(A + 0.1)) A += 0.1; while (B > off[i] - 7 && on(B - 0.1)) B -= 0.1; const w = A - B;
      if (w < 2 * need) lo[i] = hi[i] = (A + B) / 2; else { const t = Math.min(0.2, w / 2 - need); lo[i] = B + need + t; hi[i] = A - need - t; } if (off[i] > 0 && !fixed && w > 4.5 && w < 6.6) wish[i] = Math.max(off[i], hi[i]); // two ways on a narrow road: well to the left, so that two vehicles can pass
    }
    lo = blur(lo, 7); hi = blur(hi, 7); off.set(blur(wish, 8)); // the surface map is a raster, so its kerbs are ragged
  }
  let so = blur(off, 14); if (lo) for (let t = 0; t < 10; t++) so = blur(so.map((v, i) => clamp(v, lo[i], hi[i])), t < 9 ? 6 : 2); for (const [x, z, d, s0] of pull) { let bi = 0, bd = 1e9; for (let i = 0; i < n; i++) { const e = Math.hypot(p[i][0] - x, p[i][1] - z) + (Math.abs(i * STEP - s0) > 120 ? 99 : 0); if (e < bd) { bd = e; bi = i; } } for (let i = 0; i < n; i++) { const u = (i - bi) * STEP, t = Math.abs(u), flat = u > 0 ? 3 : 12, fade = u > 0 ? 13 : 22; if (t < flat + fade) so[i] += d * (t < flat ? 1 : 0.5 + 0.5 * Math.cos((t - flat) / fade * Math.PI)); } }
  let X = new Float64Array(n), Z = new Float64Array(n); for (let i = 0; i < n; i++) { const a = wrapI(i - 1), b = wrapI(i + 1), dx = sx[b] - sx[a], dz = sz[b] - sz[a], l = Math.hypot(dx, dz) || 1; X[i] = sx[i] + dz / l * so[i]; Z[i] = sz[i] - dx / l * so[i]; }
  X = blur(X, 9); Z = blur(Z, 9);
  // now drive it: the front wheels steer towards a point just ahead on that line, with a real lock and a limited rate of turning the wheel, and the rear
  // axle follows. What comes out is the track of a vehicle of this size, so no bend is tighter than it can manage
  const line = res(Array.from(X, (x, i) => [x, Z[i]]).concat(loop ? [[X[0], Z[0]]] : []), STEP), m = line.length, lock = 0.76, LA = Math.round(wb * 0.62 / STEP), run = [], P = i => line[loop ? i % m : Math.min(m - 1, i)];
  let fx = line[0][0], fz = line[0][1], h = Math.atan2(line[4][0] - fx, line[4][1] - fz), st = 0, near_ = 0, startAt = 0;
  for (let k = 0; k < m * (loop ? 2.6 : 1.1); k++) {
    let bd = 1e9, bi = near_; for (let i = near_; i < near_ + 14; i++) { const q = P(i), d = (q[0] - fx) ** 2 + (q[1] - fz) ** 2; if (d < bd) { bd = d; bi = i; } } near_ = bi; if (!loop && near_ >= m - 2) break; if (loop && !startAt && near_ >= m) startAt = run.length; if (loop && near_ >= 2 * m) break;
    const t = P(near_ + LA); let w = Math.atan2(t[0] - fx, t[1] - fz) - h; w = clamp(Math.atan2(Math.sin(w), Math.cos(w)), -lock, lock); st += clamp(w - st, -0.16, 0.16); run.push([fx, fz, h]); fx += Math.sin(h + st) * STEP; fz += Math.cos(h + st) * STEP; h += Math.sin(st) * STEP / wb;
  }
  const lap = loop ? run.slice(startAt) : run, q = lap.map(o => [o[0], o[1]]), N = q.length, H = Float32Array.from(lap, o => o[2]), cap = new Float32Array(N), kap = new Float32Array(N);
  const J = i => loop ? (i + N) % N : clamp(i, 0, N - 1); for (let i = 0; i < N; i++) { const a = q[J(i - 4)], b = q[i], c = q[J(i + 4)]; let t = Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]); t = Math.atan2(Math.sin(t), Math.cos(t)); kap[i] = t / (4 * STEP); cap[i] = Math.min(near(...q[i]) < 8 ? fast : cruise, Math.abs(kap[i]) > 1e-3 ? Math.sqrt(lat / Math.abs(kap[i])) : 99); }
  for (let turn = 0; turn < 2; turn++) for (let i = N - 2; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[i + 1] ** 2 + 2 * 1.1 * STEP)); if (loop) for (let i = N - 1; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[J(i + 1)] ** 2 + 2 * 1.1 * STEP));
  const at = s => { let u = s / STEP; if (loop) u = ((u % N) + N) % N; else u = clamp(u, 0, N - 1.001); const i = Math.floor(u), f = u - i, a = q[i], b = q[J(i + 1)]; let dh = H[J(i + 1)] - H[i]; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, H[i] + dh * f, cap[i], kap[i]]; };
  const nearest = (x, z, from = 0) => { let bi = 0, bd = 1e9; for (let i = Math.floor(from / STEP); i < N; i++) { const d = (q[i][0] - x) ** 2 + (q[i][1] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi * STEP; };
  return { at, nearest, L: (loop ? N : N - 1) * STEP, pts: q, H, cap, loop };
}

// where moving vehicles have to give way: coming out of the campus on to Bakeham Lane, and turning right off Egham Hill into the main gate
const GIVE = [{ at: [-373.6, 83.2], x: -384, z: 86, near: 7, far: 110, gap: 10, brisk: 6, /* whoever has just left the lights is still gathering speed */ skip: (x, z) => x > -375 && z < 85.5 && z > 40, only: null }, { at: [-263, -113.2], x: -255.5, z: -118.5, near: 5, far: 75, gap: 6.5, skip: (x, z) => z < -119.5 - (x + 255) * 0.7 - 1 && false, only: (path, s) => { const p = path.at(s - 12), q = path.at(s); return q[0] - p[0] > 0; } }];
export function giveWays(path) { const out = []; for (const g of GIVE) { let bs = -1, bd = 3.2; for (let i = 0; i < path.pts.length; i++) { const p = path.pts[i], d = Math.hypot(p[0] - g.at[0], p[1] - g.at[1]); if (d < bd) { bd = d; bs = i * STEP; } } if (bs < 0) continue; const next = path.at(bs + 14); if (g.only ? !(g.only(path, bs) && Math.hypot(next[0] - (-254), next[1] - (-113)) < 9) : false) continue; out.push({ s: bs, ...g }); } return out; }

// the mini-roundabouts: one moving vehicle at a time, the next waits at the line. Shared by the security cars and the traffic
export function roundabouts(router) {
  if (router._giveWay) return router._giveWay; const zones = (router.rounds || []).map(r => ({ x: r.x, z: r.z, r: 15, by: null })).concat([[-254, -498.3], [-331.3, -489.3], [-365.4, -242.7], [160, 249]].map(([x, z], i) => ({ x, z, r: i === 3 ? 30 : 9, by: null }))); // three tight corners in the streets to the north-west, and the narrow place on Prune Hill
  return router._giveWay = a => {
    let free = 99; a.zoneWait = null; for (const q of zones) {
      if (Math.abs(a.x - q.x) + Math.abs(a.z - q.z) > 50) { if (q.by === a) q.by = null; continue; }
      const d = u => { const p = a.path.at(a.s + u); return Math.hypot(p[0] - q.x, p[1] - q.z); }, inside = d(0) < q.r || d(-a.len - 1) < q.r;
      if (q.by && (q.by.mode === 'away' || (q.by !== a && q.by.still > 4 && Math.hypot(q.by.x - q.x, q.by.z - q.z) > q.r + 4))) q.by = null;
      if (q.by === a) { if (!inside && !(d(5) < q.r) && !(d(10) < q.r)) q.by = null; continue; }
      const back = Math.hypot(q.x + 212, q.z + 66) < 8 && a.x < q.x - 2 && a.z < q.z - 6 && Math.sin(a.h) > 0 ? 6.5 : 0; /* at the Founder's roundabout the way in from the main gate waits before the way out joins it */ let e = 0; while (e < 12 + back && d(e) >= q.r) e += 1; if (e >= 12 + back) continue; if (!q.by) q.by = a; else if (!inside) { free = Math.min(free, e - 1 - back); a.zoneWait = q.by; }
    } return free;
  };
}

export class Agent {
  constructor(name, model, path, terrain, prio) { Object.assign(this, { name, model, path, terrain, prio, lights: [], s: 0, v: 0, wheel: 0, held: 0, ghost: 0, blocked: null }); this.len = model.len; this.wid = model.wid; this.fa = model.axles[0]; this.wb = model.axles[0] - model.axles[1]; this.pose(0); }
  pose() {
    const [x, z, h, , k] = this.path.at(this.s), s = Math.sin(h), c = Math.cos(h), cx = x - s * this.fa, cz = z - c * this.fa; this.x = cx; this.z = cz; this.h = h; this.fx = x; this.fz = z;
    const T_ = this.terrain, ax = this.model.axles, g = (f, r) => T_.surface(cx + s * f + c * r, cz + c * f - s * r), t = this.wid / 2 - 0.15, a = [g(ax[0], t), g(ax[0], -t), g(ax[1], t), g(ax[1], -t)], yf = (a[0] + a[1]) / 2, yr = (a[2] + a[3]) / 2; // the four wheels stand on the road
    this.pitch = -Math.atan2(yf - yr, this.wb); this.roll = Math.atan2((a[0] + a[2] - a[1] - a[3]) / 2, t * 2); this.y = yf + (yr - yf) * (ax[0] / this.wb);
    const m = this.model; m.root.position.set(cx, this.y, cz); m.root.rotation.set(this.pitch, h, this.roll, 'YXZ'); for (const w of m.wheels) { w.w.rotation.x = this.wheel; if (w.front) w.hub.rotation.y = Math.atan(this.wb * k); }
  }
  // metres of free road ahead of the front bumper, given everything else on the road
  clearAhead(others, look) {
    const front = this.fa === undefined ? 0 : this.len / 2 - this.fa; let best = look, who = null;
    for (const o of others) {
      if (o === this || Math.abs(o.x - this.x) + Math.abs(o.z - this.z) > look + 26) continue; if (this.ghost > 0 && o === this.ghostOf) continue;
      const moving = o.v > 0.6 && o.prio === undefined, sep = (this.wid + o.wid) / 2 + 0.36, hl = Math.max(0, o.len / 2 - o.wid / 2);
      for (let d = 0; d < best + front; d += 1) {
        const [px, pz] = this.path.at(this.s + d), ts = moving ? [0, 0.8, 1.6, 2.4] : [0]; let hit = false;
        for (const t of ts) { if (t && Math.abs(d - this.v * t) > 7) continue; const ox = o.x + Math.sin(o.h) * o.v * t, oz = o.z + Math.cos(o.h) * o.v * t, s = Math.sin(o.h), c = Math.cos(o.h); if (distToSegment(px, pz, ox - s * hl, oz - c * hl, ox + s * hl, oz + c * hl) < sep) { hit = true; break; } }
        if (hit) { // two of our own vehicles meeting: the one with the lower number has priority unless the other is straight ahead
          const g = d - front; if (o.prio !== undefined && o.prio > this.prio && o.v > 1.2 && Math.cos(o.h - this.h) < 0.5 && g > 5) break; if (g < best) { best = Math.max(0, g); who = o; } break; }
      }
    }
    this.blocked = who; return best;
  }
  // speed that stops the front bumper at the next red light; amber is obeyed when there is room to stop
  atLights(dec = 1.9) {
    let v = 99; this.red = false; const front = this.len / 2 - this.fa;
    for (const l of this.lights) { let d = l.s - this.s; if (this.path.loop && d < -30) d += this.path.L; d -= front + 0.4; if (d < -1.2 || d > 60) continue; const c = l.state(); if (c === 'green' || (c === 'amber' && d < this.v * this.v / (2 * 2.6))) continue; if (d < 60) { v = Math.min(v, Math.sqrt(2 * dec * Math.max(0, d - 0.1))); if (d < 8) this.red = true; } }
    return v;
  }
  // speed that waits at a give-way point until nobody is coming
  atGiveWays(others) {
    let v = 99; this.yielding = false; const front = this.len / 2 - this.fa;
    for (const g of this.gives || []) {
      let d = g.s - this.s; if (this.path.loop && d < -30) d += this.path.L; d -= front; if (d < -0.8 || d > 40) continue;
      const busy = others.some(o => { if (o === this || o.mode === 'away') return false; const dx = g.x - o.x, dz = g.z - o.z, r = Math.hypot(dx, dz), hx = Math.sin(o.h), hz = Math.cos(o.h); if (g.skip(o.x, o.z)) return false; if (r < g.near + o.len / 2) return Math.cos(o.h - this.h) < 0.95 || o.v < 2; return r < g.far && (o.v > 0.4 || (g.brisk && r < 30)) && (dx * hx + dz * hz) / r > 0.55 && r / Math.max(o.v, g.brisk || 0) < g.gap; });
      // nobody pulls out into a queue: the place beyond the line has to be empty as well
      const full = !busy && d < 7 && others.some(o => { if (o === this || o.mode === 'away' || o.v > (g.brisk ? 5.5 : 1.5) || Math.hypot(o.x - g.x, o.z - g.z) > 44) return false; for (const u of g.brisk ? [4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34] : [4, 7, 10, 13]) { const p = this.path.at(g.s + u), s = Math.sin(o.h), c = Math.cos(o.h), hl = Math.max(0, o.len / 2 - o.wid / 2); if (distToSegment(p[0], p[1], o.x - s * hl, o.z - c * hl, o.x + s * hl, o.z + c * hl) < (o.wid + this.wid) / 2 + 0.3) return true; } return false; });
      if (busy || full) { v = Math.min(v, Math.sqrt(2 * 1.8 * Math.max(0, d - 0.2))); if (d < 6) this.yielding = true; }
    } return v;
  }
  drive(dt, target, acc = 1.0, dec = 1.6) { const was = this.v; this.v += clamp(target - this.v, -dec * dt, acc * dt); if (this.v < 0.02 && target < 0.05) this.v = 0; this.still = this.v < 0.05 ? (this.still || 0) + dt : 0; this.braking = this.v < was - 0.15 * dt || (target < 0.1 && this.v < 0.3); this.s += this.v * dt; if (this.path.loop) this.s %= this.path.L; this.wheel += this.v * dt / this.model.R; this.pose(); this.model.lights(this.braking, false); signal(this, dt, this.sigStill || 0); this.ride(dt, (this.v - was) / dt); }
  // the body on its springs. The instanced traffic has no body of its own to move
  ride(dt, a) { const m = this.model; if (!m.body || !m.wheels.length) return; const heavy = this.len > 7, q = this.springs || (this.springs = new Springs(heavy ? { hz: 1.05, damp: 0.5, pitch: 0.0034, roll: 0.0085 } : {})), k = this.path.at(this.s)[4]; q.update(dt, a, this.v * this.v * k); q.apply(m.body, m.wheels); }
}


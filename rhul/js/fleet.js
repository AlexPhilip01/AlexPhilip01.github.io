// The shuttle bus and the three security cars. Everything drives on the mapped road graph: routes are computed by the same router as the
// visitor's car, moved to the left of two-way roads, and driven with the front axle on the path and the rear axle trailing behind it.
// What is documented and what is invented for the scene is set out in PHASE4E_EVIDENCE.md.
import { T, clamp, distToSegment } from './util.js';
import * as MT from './materials.js';
import { buildBus, buildCarModel, decal, BUS } from './vehicles.js';
import { buildPassengers } from './passengers.js';
import { CLS } from './ground.js';

const STEP = 0.5;
// a drivable path through waypoints: [x, z] of the front axle, heading of the body, speed limit, every half metre
export function makePath(router, a30, way, { wb, lat = 1.2, side = 1, cruise = 6.7, fast = 11, loop = false, pull = [], grid = null, half = 1, body = 0.92 }) {
  let raw = []; for (let i = 0; i + 1 < way.length; i++) { const r = router.route(...way[i], ...way[i + 1]); if (!r) throw new Error('no road from ' + way[i] + ' to ' + way[i + 1]); raw = raw.concat(i ? r.pts.slice(1) : r.pts); }
  const res = (p, d) => { const out = [p[0].slice()]; let need = d; for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); let s = need; while (s <= L) { out.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L]); s += d; } need = s - L; } return out; };
  let p = res(raw, STEP); const n = p.length, off = new Float64Array(n), on30 = new Uint8Array(n);
  const near = (x, z) => { let d = 1e9; for (let i = 0; i + 1 < a30.length; i++) d = Math.min(d, distToSegment(x, z, ...a30[i], ...a30[i + 1])); return d; };
  p.forEach(([x, z], i) => { const q = router.nearest(x, z), e = router.edges[q.edge]; on30[i] = near(x, z) < 8 && e[3] >= 8 ? 1 : 0; off[i] = e[5] ? 0 : clamp(e[3] / 2 - body - 0.35, 0, 2.4) * side; /* close to the left kerb: the visitor's car uses the middle when it drives itself */ });
  const wrapI = i => loop ? (i + n) % n : clamp(i, 0, n - 1), blur = (a, r) => { const o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-2.2 * k * k / (r * r)); s += a[wrapI(i + k)] * g; w += g; } o[i] = s / w; } return o; };
  const sx = blur(p.map(q => q[0]), 5), sz = blur(p.map(q => q[1]), 5);
  if (grid) { // keep clear of walls, kerbside hedges and buildings: move towards the middle of the road where the lane is too close to one
    const want = Float64Array.from(off, (o, i) => { const a = wrapI(i - 2), b = wrapI(i + 2), dx = sx[b] - sx[a], dz = sz[b] - sz[a], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, free = d => { for (let u = -half; u <= half + 1e-6; u += half / 4) if (grid.isSolid(sx[i] + nx * (d + u), sz[i] + nz * (d + u))) return false; return true; }; if (free(o)) return o; for (let k = 0.2; k < 3; k += 0.2) { if (free(o - k * side)) return o - k * side; if (o === 0 && free(k * side)) return k * side; } return o; });
    for (let i = 0; i < n; i++) { let m = want[i]; if (off[i] > 0) for (let k = -10; k <= 10; k++) m = Math.min(m, want[wrapI(i + k)]); off[i] = m; }
  }
  const so = blur(off, 14); for (const [x, z, d, s0] of pull) { let bi = 0, bd = 1e9; for (let i = 0; i < n; i++) { const e = Math.hypot(p[i][0] - x, p[i][1] - z) + (Math.abs(i * STEP - s0) > 120 ? 99 : 0); if (e < bd) { bd = e; bi = i; } } for (let i = 0; i < n; i++) { const u = (i - bi) * STEP, t = Math.abs(u), flat = u > 0 ? 3 : 12, fade = u > 0 ? 13 : 22; if (t < flat + fade) so[i] += d * (t < flat ? 1 : 0.5 + 0.5 * Math.cos((t - flat) / fade * Math.PI)); } }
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

class Agent {
  constructor(name, model, path, terrain, prio) { Object.assign(this, { name, model, path, terrain, prio, s: 0, v: 0, wheel: 0, held: 0, ghost: 0, blocked: null }); this.len = model.len; this.wid = model.wid; this.fa = model.axles[0]; this.wb = model.axles[0] - model.axles[1]; this.pose(0); }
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
      if (o === this || Math.abs(o.x - this.x) + Math.abs(o.z - this.z) > look + 26) continue; if (o.prio !== undefined && this.ghost > 0) continue;
      const moving = o.v > 0.6 && o.prio === undefined, sep = (this.wid + o.wid) / 2 + 0.25, hl = Math.max(0, o.len / 2 - o.wid / 2);
      for (let d = 0; d < best + front; d += 1) {
        const [px, pz] = this.path.at(this.s + d), ts = moving ? [0, 0.8, 1.6, 2.4] : [0]; let hit = false;
        for (const t of ts) { if (t && Math.abs(d - this.v * t) > 7) continue; const ox = o.x + Math.sin(o.h) * o.v * t, oz = o.z + Math.cos(o.h) * o.v * t, s = Math.sin(o.h), c = Math.cos(o.h); if (distToSegment(px, pz, ox - s * hl, oz - c * hl, ox + s * hl, oz + c * hl) < sep) { hit = true; break; } }
        if (hit) { // two of our own vehicles meeting: the one with the lower number has priority unless the other is straight ahead
          const g = d - front; if (o.prio !== undefined && o.prio > this.prio && Math.cos(o.h - this.h) < 0.5 && g > 5) break; if (g < best) { best = Math.max(0, g); who = o; } break; }
      }
    }
    this.blocked = who; return best;
  }
  drive(dt, target, acc = 1.0, dec = 1.6) { const was = this.v; this.v += clamp(target - this.v, -dec * dt, acc * dt); if (this.v < 0.02 && target < 0.05) this.v = 0; this.braking = this.v < was - 0.15 * dt || (target < 0.1 && this.v < 0.3); this.s += this.v * dt; if (this.path.loop) this.s %= this.path.L; this.wheel += this.v * dt / this.model.R; this.pose(); this.model.lights(this.braking, false); }
}

export function buildFleet({ data, env, scene, terrain, router, lc, grid, phone = false, logo = null }) {
  const a30 = data.routes.A30, bus = buildBus(), S = env.furniture.bus, stopAt = (name, x) => S.find(s => s[3] === name && Math.abs(s[0] - x) < 6);
  // ---------------------------------------------------------------- the shuttle: from Egham along the A30, in at the main gate, out at Bakeham Lane, back to Egham
  const G = data.routes, E = a30[a30.length - 1], list = [[stopAt('Chestnut Drive', -13), 'Chestnut Drive', 'A30'], [stopAt('Royal Holloway College', -215), 'Royal Holloway College', 'A30, by the main gate'], [stopAt("Founder's Building", -293), "Founder's Building", 'on campus, by car park 12'], [stopAt('Royal Holloway College', -305), 'Royal Holloway College', 'A30'], [stopAt('Chestnut Drive', 48), 'Chestnut Drive', 'A30']];
  const way = [E, [-13, -317.5], [-251.3, -110.4], [-270, -55.2], [-381.2, 88.3], [-400.8, 53.7], [-300, -87.4], [60.3, -351.2], E], opt = { wb: BUS.axles[0] - BUS.axles[1], grid, half: 1.7, lat: 1.0, cruise: 6.2, fast: 10.5, body: BUS.W / 2 };
  let path = makePath(router, a30, way, opt), scan = 0; // drive it once in the middle of the lane, see how far off the kerb is at each stop, then draw in to 25 cm from it
  const pull = list.map(([o]) => { const s = scan = path.nearest(o[0], o[1], scan), [X, Z] = path.at(s); let m = 9; for (let u = -11; u <= 3; u += 1) { const [x, z, h] = path.at(s + u); let d = 0; while (d < 6 && lc.at(x + Math.cos(h) * d, z - Math.sin(h) * d) === CLS.ROAD) d += 0.1; m = Math.min(m, d); } return [X, Z, clamp(m - BUS.W / 2 - 0.3, -0.5, 2.6), s]; }); path = makePath(router, a30, way, { ...opt, pull });
  let from = 0; const stops = list.map(([o, name, where]) => {
    const [x, z, ry, , shelter] = o, c = Math.cos(ry), s = Math.sin(ry), P = (X, Z) => [x + X * c + Z * s, z - X * s + Z * c], sd = path.nearest(x, z, from); from = sd; const ok = (a, b) => lc.at(a, b) !== CLS.ROAD && !grid.isSolid(a, b);
    // places to wait: under the shelter, or on the pavement behind the kerb. Never on the road
    const cand = shelter ? [[-1.15, 0.05], [-0.35, 0.12], [0.5, 0.05], [1.25, 0.12]] : [[1.1, 0.1], [0.3, 0.0], [-0.5, 0.12], [-1.3, 0.0]], slots = []; for (const [X, Z] of cand) for (const back of [0, -0.5, -1, -1.5]) { const q = P(X, Z + back); if (ok(...q) && ok(q[0] + s * 0.3, q[1] + c * 0.3)) { slots.push(q); break; } }
    return { o, name, where, x, z, face: ry, slots, s: sd + BUS.axles[0] - BUS.door, waiting: Math.min(3, slots.length), off: 3, rest: 45, away: round(away(P(0, 0.1), ok, P), P, shelter, x, z, c, s) };
  });
  // round the end of the shelter, not through its glass
  function round(w, P, shelter, x, z, c, s) { if (!shelter || !w.length) return w; const dx = w[0][0] - x, dz = w[0][1] - z, X = dx * c - dz * s, Z = dx * s + dz * c, e = X < 0 ? -2.35 : 2.35; return [P(e, 0.3), ...(Z < -0.5 ? [P(e, -1.2)] : []), ...w]; }
  // where people go when they get off: along the nearest footpath, stopping before it meets a road
  function away(p, ok, P) {
    let best = null; data.paths.edges.forEach((e, i) => e[4].forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 14 && (!best || d < best.d)) best = { d, i, k }; })); let res = [];
    if (best) for (const dir of [1, -1]) {
      const out = []; let e = data.paths.edges[best.i], k = best.k, dd = dir, L = 0, node = null, used = new Set([best.i]), prev = p, stop = false; const go = q => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - prev[0], q[1] - prev[1]) / 0.4)); for (let j = 1; j <= n; j++) { const a = prev[0] + (q[0] - prev[0]) * j / n, b = prev[1] + (q[1] - prev[1]) * j / n; if (!ok(a, b) || !ok(a + 0.45, b) || !ok(a - 0.45, b) || !ok(a, b + 0.45) || !ok(a, b - 0.45)) return false; } L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); out.push(q.slice()); prev = q; return true; };
      while (!stop && L < 42) { if (k < 0 || k >= e[4].length) { node = dd > 0 ? e[1] : e[0]; const nx = data.paths.edges.findIndex((f, i) => !used.has(i) && (f[0] === node || f[1] === node)); if (nx < 0) break; used.add(nx); e = data.paths.edges[nx]; dd = e[0] === node ? 1 : -1; k = dd > 0 ? 1 : e[4].length - 2; continue; } if (!go(e[4][k])) break; k += dd; }
      if (L > (res.L || 0)) { res = out; res.L = L; }
    }
    if ((res.L || 0) < 7) { res = []; for (const X of [-1, 1]) { const o = []; for (let u = 3; u < 22; u += 1) { let hit = null; for (const Z of [-0.4, 0.1, 0.5, -0.9]) { const q = P(X * u, Z); if (ok(...q) && ok(q[0] + 0.4, q[1]) && ok(q[0] - 0.4, q[1]) && ok(q[0], q[1] + 0.4) && ok(q[0], q[1] - 0.4)) { hit = q; break; } } if (!hit) break; o.push(hit); } if (o.length > res.length) res = o; } }
    return res.length ? res.map(q => [q[0], q[1]]) : [p];
  }
  const people = buildPassengers(scene, terrain, stops, stops.reduce((n, s) => n + s.waiting, 0) + 4), B = new Agent('Shuttle', bus, path, terrain, 0); scene.add(bus.root); B.s = Math.max(0, stops[2].s - 330); B.pose();
  const M4 = new T.Matrix4(), V = new T.Vector3(), Eu = new T.Euler(0, 0, 0, 'YXZ'); B.at = (x, y, z) => { M4.makeRotationFromEuler(Eu.set(B.pitch, B.h, B.roll)).setPosition(B.x, B.y, B.z); V.set(x, y, z).applyMatrix4(M4); return [V.x, y ? V.y : terrain.surface(V.x, V.z), V.z]; };
  Object.assign(B, { mode: 'drive', next: 0, t: 0, door: 0, laps: 0, log: [] }); B.next = stops.findIndex(s => s.s > B.s + 1);
  function shuttle(dt, others) {
    const st = stops[B.next];
    if (B.mode === 'away') { B.t -= dt; if (B.t <= 0 && !others.some(o => o !== B && Math.hypot(o.x - path.pts[0][0], o.z - path.pts[0][1]) < 24)) { B.s = 0; B.pose(); B.v = 6; B.next = 0; B.mode = 'drive'; B.laps++; bus.root.visible = true; } return; }
    if (B.mode === 'drive') {
      const [, , , cap] = path.at(B.s), end = st ? st.s - B.s : 1e9, clear = B.clearAhead(others, 32), v = Math.min(cap, Math.sqrt(2 * 1.05 * Math.max(0, end - 0.03)), Math.sqrt(2 * 1.5 * Math.max(0, clear - 2.2)));
      B.drive(dt, v, 0.95, 2.6); hold(B, dt);
      if (st && end < 0.35 && B.v < 0.45) { B.v = 0; B.mode = 'open'; B.t = 0; } if (B.s >= path.L - 1) { B.mode = 'away'; B.t = 14; bus.root.visible = false; }
    } else { B.v = 0; B.braking = true; bus.lights(true, false); B.t += dt;
      if (B.mode === 'open') { B.door = Math.min(1, B.t / 1.6); if (B.door >= 1) { people.begin(B.next, B); B.mode = 'board'; B.t = 0; } }
      else if (B.mode === 'board') { if (people.finished() && B.t > 4) { const j = people.end(); B.log.push({ stop: st.name, on: j.on, off: j.off, seconds: +B.t.toFixed(1) }); B.mode = 'close'; B.t = -0.8; } }
      else if (B.mode === 'close') { B.door = clamp(1 - B.t / 1.6, 0, 1); if (B.t > 2.1) { B.mode = 'drive'; B.next++; } }
      bus.doors(B.door); }
  }
  // two of our vehicles waiting for each other: after a while one is let through
  function hold(a, dt) { if (a.v < 0.1 && a.blocked && a.blocked.prio !== undefined && a.blocked.v < 0.1 && a.blocked.mode !== 'board') a.held += dt; else a.held = 0; if (a.held > 9) { a.held = 0; a.ghost = 4; a.ghosts = (a.ghosts || 0) + 1; } a.ghost = Math.max(0, a.ghost - dt); }

  // ---------------------------------------------------------------- three security cars, each with a patrol of its own
  const paint = MT.std('patrol:white', { color: '#f3f3f0', rough: 0.28, metal: 0.08, envI: 0.95 });
  const word = (w, h) => decal((x, W, H) => { x.fillStyle = '#14243f'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${H * 0.66}px Arial`; x.fillText('SECURITY', W / 2, H * 0.55, W * 0.92); }, w, h, 128);
  // the university's own logo file, if the owner has permission to use it and adds it (assets/README.md). It is shown whole, in its own colours and proportions
  const crest = (max, tall) => { const r = logo.width / logo.height, w = Math.min(max, tall * r), t = new T.Texture(logo); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; return new T.Mesh(new T.PlaneGeometry(w, w / r), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); };
  const livery = (body, m) => { const put = (o, x, y, z, ry, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); body.add(o); };
    for (const s of [1, -1]) { put(word(0.98, 0.2), s * m.side(0.3), 0.57, 0.31, s * Math.PI / 2); if (logo) put(crest(0.5, 0.2), s * (m.side(0.3) - 0.002), 0.76, 0.31, s * Math.PI / 2, -0.04); const b = decal((x, W, H) => { x.fillStyle = '#14243f'; x.fillRect(0, 0, W, H); }, 0.62, 0.2, 16); put(b, s * m.side(-0.6), 0.57, -0.55, s * Math.PI / 2); }
    put(word(0.8, 0.14), 0, 0.41, -m.H - 0.02, Math.PI); if (logo) put(crest(0.4, 0.14), -0.42, 0.72, -m.H - 0.014, Math.PI); };
  const patrols = [
    { name: 'Security 1', where: 'Main entrance and car park 12', way: [[-251.3, -110.4], [-270, -55.2], [-381.2, 88.3], [-400.8, 53.7], [-300, -87.4], [-256.6, -118.2], [-251.3, -110.4]], at: [-247, -78] },
    { name: 'Security 2', where: "Founder's front and the academic roads", way: [[-172.8, -100.2], [-12.3, -207], [100, -319], [137.6, -311.07], [100, -319], [-12.3, -207], [-172.8, -100.2], [-213.9, -64.9], [-172.8, -100.2]], at: [-30, -190] },
    { name: 'Security 3', where: 'The Hub and the halls', way: [[134.5, -272.1], [193, -201.8], [178.2, -72], [190, -33], [178.2, -72], [193, -201.8], [134.5, -272.1], [137.6, -311], [134.5, -272.1]], at: [188, -120] }];
  const cars = patrols.map((q, i) => { const model = buildCarModel('patrol', { paint, trim: 'black', badge: false, livery, beacon: true }); model.root.name = q.name; const p = makePath(router, a30, q.way, { wb: model.axles[0] - model.axles[1], grid, half: 1.25, lat: 1.6, cruise: 6.2, fast: 10.5, loop: true }), a = new Agent(q.name, model, p, terrain, i + 1); a.where = q.where; a.s = p.nearest(...q.at); a.pose(); scene.add(model.root); return a; });
  const agents = [B, ...cars];
  // giving way at the mini-roundabouts: one security car at a time, the next waits at the line
  const zones = (data.roads.rounds || []).map(r => ({ x: r.x, z: r.z, r: 15, by: null }));
  function giveWay(a) {
    let free = 99; for (const q of zones) {
      const d = u => { const p = a.path.at(a.s + u); return Math.hypot(p[0] - q.x, p[1] - q.z); }, inside = d(0) < q.r || d(-a.len - 1) < q.r;
      if (q.by === a) { if (!inside && !(d(5) < q.r) && !(d(10) < q.r)) q.by = null; continue; }
      let e = 0; while (e < 12 && d(e) >= q.r) e += 1; if (e >= 12) continue; if (!q.by) q.by = a; else if (!inside) free = Math.min(free, e - 1);
    } return free;
  }
  function patrol(a, dt, others) { const cap = a.path.at(a.s)[3], clear = Math.min(a.clearAhead(others, 24), giveWay(a) + 2.5); a.drive(dt, Math.min(cap, Math.sqrt(2 * 1.8 * Math.max(0, clear - 2.5))), 1.3, 3.2); hold(a, dt); }

  // ---------------------------------------------------------------- what the rest of the scene needs to know
  const near = [];
  function update(dt, player, camera, traffic = []) {
    const out = [player, ...traffic.map(v => ({ x: v.mesh.position.x, z: v.mesh.position.z, h: v.mesh.rotation.y, v: v.cur, len: v.len || 4.4, wid: v.wid || 1.9 }))], live = agents.filter(a => a.mode !== 'away'), all = out.concat(live); let t = Math.min(dt, 0.25);
    while (t > 1e-5) { const h = Math.min(t, 0.05); shuttle(h, all); for (const a of cars) patrol(a, h, all); people.update(h, B); t -= h; }
    if (camera) show(camera);
  }
  function show(camera) { for (const a of agents) a.model.root.visible = a.mode !== 'away' && camera.position.distanceTo(a.model.root.position) < (phone ? 220 : a === B ? 520 : 340); people.pose(camera, { rx: B.pitch, rz: B.roll }); }
  // solid for the visitor's car; [x, z] inside any vehicle
  const hits = (x, z) => { for (const a of agents) { if (a.mode === 'away') continue; const dx = x - a.x, dz = z - a.z; if (dx * dx + dz * dz > 30) continue; const s = Math.sin(a.h), c = Math.cos(a.h); if (Math.abs(dx * s + dz * c) < a.len / 2 && Math.abs(dx * c - dz * s) < a.wid / 2) return true; } return false; };
  // when the scene drives the visitor's car: metres to a vehicle ahead that goes the same way, or stands still in the lane
  const ahead = (p, look = 16) => { let best = look; for (const a of agents) { if (a.mode === 'away' || Math.cos(a.h - p.h) < 0.35) continue; const dx = a.x - p.x, dz = a.z - p.z, s = Math.sin(p.h), c = Math.cos(p.h), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > 0 && f < look + 8 && l < (a.wid + p.wid) / 2 + 0.2) best = Math.min(best, f - (a.len + p.len) / 2); } return best; };
  // when the scene drives the visitor's car: is something of ours coming the other way, close to its line?
  const oncoming = p => agents.some(a => { if (a.mode === 'away' || Math.cos(a.h - p.h) > -0.3) return false; const dx = a.x - p.x, dz = a.z - p.z, s = Math.sin(p.h), c = Math.cos(p.h), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); return f > -5 && f < 24 && l < (a.wid + p.wid) / 2 + 0.9; });
  const status = () => { const s = stops[B.next], go = B.mode === 'drive'; return { mode: B.mode, next: s ? s.name : 'Egham Station', where: s ? s.where : 'off the map', index: B.next, metres: s ? Math.max(0, s.s - B.s) : path.L - B.s, aboard: people.aboard, waiting: s ? people.waitingAt(B.next) : 0, laps: B.laps, text: B.mode === 'away' ? 'At Egham Station (off the map)' : B.mode === 'open' ? 'Doors opening' : B.mode === 'board' ? 'Passengers getting off and on' : B.mode === 'close' ? 'Doors closing' : go && B.v < 0.2 ? 'Waiting for traffic' : 'On the way' }; };
  void near; return { bus: B, cars, agents, stops, people, path, update, show, hits, ahead, oncoming, status, setNight: n => agents.forEach(a => a.model.setNight(n)) };
}

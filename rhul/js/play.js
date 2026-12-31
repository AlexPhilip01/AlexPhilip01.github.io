// The visitor's part in the campus: in the car or on foot, getting out and in, being shown the way, looking at things closely, parking and signalling.
// main.js owns the scene and the page; this module owns what the visitor is doing.
import { T, clamp, wrapAngle, pointInRing } from './util.js';
import { Walker, buildVisitor } from './walk.js';
import { Guide } from './guide.js';
import { Signals, turning } from './ride.js';
import { smoothPath } from './router.js';
import { CLS } from './ground.js';
import { buildParking } from './parking.js';
import { buildSport } from './sport.js';

export function buildPlay({ scene, driver, car, rig, tour, router, walk, grid, lc, terrain, stairs, under, bridge, env, phone, near, vehicles, landmarks, sound, square, games, say, onChange, onGuide }) {
  const inCar = (x, z, m = 0) => { const dx = x - driver.x, dz = z - driver.z; if (dx * dx + dz * dz > (driver.len / 2 + 1.3) ** 2) return false; const s = Math.sin(driver.h), c = Math.cos(driver.h); return Math.abs(dx * s + dz * c) < driver.len / 2 + m && Math.abs(dx * c - dz * s) < driver.wid / 2 - 0.05 + m; };
  // three gates that people open for themselves (Phase 5B); a post in a 0.5 m square is only solid close to its middle
  const wicket = [[200.6, -427.5], [268.2, 186.9], [392.6, 62.2]], hard = (x, z) => { const k = grid.idx(x, z); if (k < 0) return true; const v = grid.solid[k]; return v === 1 && !wicket.some(g => Math.hypot(x - g[0], z - g[1]) < 3.2); }, posts = (x, z) => { const k = grid.idx(x, z); if (k < 0 || grid.solid[k] !== 2 || grid.owner[k] >= 0) return false; const c = grid.cell, cx = grid.x0 + (k % grid.w + 0.5) * c, cz = grid.z0 + (Math.floor(k / grid.w) + 0.5) * c; return Math.hypot(x - cx, z - cz) < 0.29; };
  const disc = (x, z) => { for (const p of close) if (Math.hypot(p.x - x, p.z - z) < 0.36) return [p.x, p.z, 0.36]; const c = grid.cell; let b = null, bd = 0.3; for (const a of [-c, 0, c]) for (const e of [-c, 0, c]) { const k = grid.idx(x + a, z + e); if (k < 0 || grid.solid[k] !== 2 || grid.owner[k] >= 0) continue; const cx = grid.x0 + (k % grid.w + 0.5) * c, cz = grid.z0 + (Math.floor(k / grid.w) + 0.5) * c, d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; b = [cx, cz, 0.3]; } } return b; };
  let close = []; const walker = new Walker({ disc, under, bridge, surface: (x, z) => stairs.surface(x, z), hard, posts, solid: (x, z) => hard(x, z) || posts(x, z), taken: (x, z, soft) => inCar(x, z, 0.1) || vehicles.hits(x, z) || !soft && close.some(p => Math.abs(p.x - x) < 0.34 && Math.abs(p.z - z) < 0.34 && Math.hypot(p.x - x, p.z - z) < 0.34) });
  const visitor = buildVisitor(scene, phone), signals = new Signals(), S = { foot: false, stopping: false, boarding: null, run: false, auto: false, noSteps: false, inspecting: null, carMode: 'chase', footMode: 'walk', lamps: 'auto', parked: null, last: null };
  const sees = (x0, z0) => (x, z) => { const L = Math.hypot(x - x0, z - z0); for (let s = 0.3; s < L; s += 0.3) if (hard(x0 + (x - x0) * s / L, z0 + (z - z0) * s / L)) return false; return true; };
  const guide = new Guide(scene, (x, z, kd) => under && kd === 3 && under.inside(x, z) ? under.floor(x, z) : (kd === 4 && bridge && bridge.height(x, z)) || stairs.surface(x, z), { onState: st => { if (!st.active) { S.auto = false; if (st.why === 'arrived' || st.why === 'near') arrived(st); } onGuide(st, S); } });

  // ---------------------------------------------------------------- out of the car and into it
  const door = side => { const s = Math.sin(driver.h), c = Math.cos(driver.h), r = (driver.wid / 2 + 0.42) * side, f = driver.doorAt[0]; return [driver.x - c * r + s * f, driver.z + s * r + c * f]; }; // side 1: the driver's door, on the right
  function getOut(then = null) { if (S.foot) { if (then) then(); return true; } S.then = then; if (tour.autopilot) tour.stop('out'); if (guide.active && guide.active.mode === 'drive') guide.stop(); S.stopping = true; return true; }
  function stepOut() { // as soon as the car stands still
    S.stopping = false; car.doors(true); S.doorT = 2.6; let at = null; for (const side of driver.doorAt[1] ? [-1] : [1, -1]) { const p = door(side), ok = !hard(...p); const Y = walker.w.surface(...p); if (ok && Math.abs(Y - driver.y) < 0.6 && !vehicles.hits(...p)) { at = p; break; } }
    walker.low = driver.low; if (!at) { walker.x = driver.x; walker.z = driver.z; at = walker.spot(driver.x, driver.z, { from: 1.4, to: 9 }); } if (!at) { say('There is no room to open the door here.'); return; }
    S.carMode = rig.mode === 'driver' ? 'driver' : 'chase'; S.foot = true; walker.place(at[0], at[1], driver.h); if (driver.low) { walker.low = true; walker.wasIn = true; } sound.door('car'); rig.setMode(S.footMode, { force: true }); onChange(); const f = S.then; S.then = null; if (f) f();
  }
  function getIn(quick = false) { if (!S.foot || S.boarding) return false; if (S.seat) { S.seat = null; walker.sit = 0; const p = walker.spot(walker.x, walker.z, { from: 0.4, to: 5, room: 0.3 }); if (p) walker.place(p[0], p[1], walker.h); } const d = Math.hypot(walker.x - driver.x, walker.z - driver.z); if (!quick && d > 9) return false; S.auto = false; S.boarding = quick ? { t: 9 } : { t: 0 }; return true; }
  function seated() { S.boarding = null; S.foot = false; S.stopping = false; visitor.hide(); walker.v = 0; if (guide.active && guide.active.mode === 'walk') guide.stop(); sound.door('car'); driver.gas = driver.stop = 0; rig.setMode(S.carMode, { force: true }); onChange(); }
  // the car is brought to the nearest road, so that nobody has to walk back for it
  function fetchCar() { const x = driver.x, z = driver.z, h = driver.h; driver.x = walker.x; driver.z = walker.z; driver.h = walker.h; driver.resetToRoad(); if (Math.hypot(driver.x - walker.x, driver.z - walker.z) < 2.6 || vehicles.hits(driver.x, driver.z)) { for (const k of [6, -6, 12, -12]) { const X = driver.x + Math.sin(driver.h) * k, Z = driver.z + Math.cos(driver.h) * k; if (!driver.blockedAt(X, Z, driver.h) && !vehicles.hits(X, Z)) { driver.place(X, Z, driver.h); break; } } } if (Math.hypot(driver.x - walker.x, driver.z - walker.z) > 220) { driver.place(x, z, h); return null; } return Math.hypot(driver.x - walker.x, driver.z - walker.z); }
  // stand somewhere at once: beside a place, on a path if there is one
  function standAt(x, z, face = null) { const r = walk.nearest(x, z), s = (r && r.d < 25 ? walker.spot(r.x, r.z, { to: 12 }) : null) || walker.spot(x, z, { to: 40 }); if (!s) return false; if (!S.foot) { S.carMode = rig.mode === 'driver' ? 'driver' : 'chase'; S.foot = true; } S.boarding = null; S.auto = false; S.seat = null; walker.sit = 0; walker.place(s[0], s[1], face ? Math.atan2(face[0] - s[0], face[1] - s[1]) : walker.h); rig.setMode(S.footMode, { force: true }); onChange(); return true; }

  // ---------------------------------------------------------------- being shown the way
  const target = g => ({ building: g.building, x: g.x, z: g.z });
  const planWalk = g => (x, z) => { const r = walk.route(x, z, target(g), { steps: !S.noSteps, ok: sees(x, z) }); return r && r.pts.length > 1 ? r : S.noSteps ? null : r; };
  const speed = (x, z) => driver.onA30(x, z) ? 13.5 : 7.2, planDrive = g => (x, z) => { const goal = router.nearestClear(g.x, g.z, grid, 4, [x, z]), r = router.route(x, z, goal[0], goal[1], driver.h); if (!r || r.pts.length < 2) return null; const pts = tour.junction ? smoothPath(tour.junction.reroute(r.pts).pts, 2) : smoothPath(r.pts, 2); let sec = 8; for (let i = 1; i < pts.length; i++) sec += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / speed(...pts[i]); return { pts, seconds: sec, short: Math.hypot(goal[0] - g.x, goal[1] - g.z) }; };
  const from = () => S.foot ? walker : driver;
  function estimate(g) { const m = from(), len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), w = planWalk(g)(m.x, m.z), d = planDrive(g)(driver.x, driver.z); return { walk: w && { metres: w.metres, seconds: w.seconds, steps: w.steps }, drive: d && { metres: len(d.pts), seconds: d.seconds, short: d.short } }; }
  function lead(g, mode) {
    if (tour.active || tour.autopilot) tour.stop('guide'); if (S.inspecting) leave(); S.last = null;
    if (S.seat) stand(); if (mode === 'walk') { if (!S.foot) { getOut(() => lead(g, 'walk')); return true; } const plan = planWalk(g), line = plan(walker.x, walker.z); if (!line || line.pts.length < 2) return false; S.auto = false; guide.start({ mode, name: g.name, plan, goal: g, line }); return true; }
    const plan = planDrive(g), line = plan(driver.x, driver.z); if (!line) return false; if (S.foot) getIn(true); guide.start({ mode, name: g.name, plan, goal: g, line, side: () => -1.35 }); park.S.goal = g.park ? g : null; S.pending = null; return true;
  }
  function arrived(st) { const g = S.goal = st.goal || null; void g; }
  const noSteps = v => { S.noSteps = v; const A = guide.active; if (A && A.mode === 'walk') { const l = A.plan(walker.x, walker.z); if (l) { guide.take(l); guide.emit(); } else { S.noSteps = !v; return false; } } return true; };

  // ---------------------------------------------------------------- a closer look
  const sport = games ? buildSport({ ...games, terrain }) : null;
  function inspect(l) { S.back = rig.mode === 'orbit' ? (S.foot ? S.footMode : S.carMode) : rig.mode; S.inspecting = l; rig.inspect(l, l.y !== undefined ? l.y : terrain.surface(l.at[0], l.at[1])); if (l.sport && sport && sport.has(l.sport)) sport.start(l.sport, rig.orbit); onChange(); }
  function leave() { if (!S.inspecting) return; S.inspecting = null; if (sport) sport.stop(); rig.setMode(S.back || (S.foot ? S.footMode : S.carMode), { force: true }); onChange(); }
  const landmark = () => { const m = from(); let b = null, bd = 1; for (const l of landmarks) { if (l.talk && !S.foot) continue; /* people are spoken to on foot */ const d = Math.hypot(l.at[0] - m.x, l.at[1] - m.z) / (S.foot ? l.r : l.r + 6); if (d < bd) { bd = d; b = l; } } return b; };

  // ---------------------------------------------------------------- sitting down: the benches of the map and the seats of Founder's Square
  const seats = []; for (const b of env.furniture.benches) { const c = Math.cos(b[2]), s = Math.sin(b[2]); for (const o of [-0.42, 0.42]) seats.push({ x: b[0] + c * o + s * 0.08, z: b[1] - s * o + c * 0.08, h: b[2], on: 'Bench' }); } if (square) for (const q of square.seats) seats.push({ x: q.x, z: q.z, y: q.y - 0.02, h: q.h, on: ({ 'tiered seat': 'Stone seat', 'picnic table': 'Picnic table' })[q.on] || 'Bench' });
  const taken = q => near(q.x, q.z, 0.5).some(p => Math.hypot(p.x - q.x, p.z - q.z) < 0.5);
  const seatNear = (r = 1.25) => { if (!S.foot || S.boarding || walker.low || walker.v > 2.6) return null; let b = null, bd = r; for (const q of seats) { if (Math.abs(q.x - walker.x) > r || Math.abs(q.z - walker.z) > r || (q.y !== undefined && Math.abs(q.y - walker.y) > 0.8)) continue; const d = Math.hypot(q.x - walker.x, q.z - walker.z); if (d < bd && !taken(q)) { bd = d; b = q; } } return b; };
  function sit(q = seatNear()) { if (!q || S.seat) return false; if (S.auto) S.auto = false; if (guide.active && guide.active.mode === 'walk') guide.stop(); S.seat = { q, t: 0, up: false, from: [walker.x, walker.y, walker.z, walker.h], y: q.y !== undefined ? q.y : terrain.surface(q.x, q.z) }; walker.v = walker.vx = walker.vz = 0; onChange(); return true; }
  function stand() { if (S.seat && !S.seat.up) { S.seat.up = true; const q = S.seat.q, w0 = walker.x, w1 = walker.z, p = [0.75, 0.95, 1.2].map(d => [q.x + Math.sin(q.h) * d, q.z + Math.cos(q.h) * d]).find(a => walker.clear(...a)) || walker.spot(q.x, q.z, { from: 0.4, to: 4, room: 0.3 }) || S.seat.from.filter((v, i) => i === 0 || i === 2); void w0; void w1; S.seat.from = [p[0], walker.ground(p[0], p[1]), p[1], q.h]; } }
  function seatStep(dt, f, s) { const Z = S.seat, q = Z.q; if (f || s) stand(); Z.t = clamp(Z.t + (Z.up ? -dt : dt) / 0.85, 0, 1); const e = Z.t * Z.t * (3 - 2 * Z.t), F = Z.from; walker.x = F[0] + (q.x - F[0]) * e; walker.z = F[2] + (q.z - F[2]) * e; walker.y = F[1] + (Z.y - F[1]) * e; const turn = Math.min(1, Z.t * 1.7); walker.h = wrapAngle(F[3] + wrapAngle(q.h - F[3]) * turn); if (!Z.seen) { Z.seen = true; walker.view = wrapAngle(q.h + (rig.mode === 'eyes' ? 0 : 0.5)); } walker.v = walker.vx = walker.vz = 0; walker.sit = e; if (Z.up && Z.t <= 0) { S.seat = null; walker.sit = 0; walker.y = walker.ground(walker.x, walker.z); onChange(); } }
  // ---------------------------------------------------------------- each frame
  const mover = { foot: true, wid: 0.5 }; let tick = 0, was = false, wrong = 0, told = -99, time = 0, stood = 0;
  // walking by itself: where something stands in the way, find a way round it on a fine grid, to where the route is free again, and follow that
  let held = 0, way = null; function steer(want, dt) {
    held = walker.v < 0.45 ? held + dt : 0; if (!way && held > 0.3) { held = 0; way = round(); }
    if (way) { while (way.length && Math.hypot(way[0][0] - walker.x, way[0][1] - walker.z) < 0.3) way.shift(); if (!way.length || held > 1) { way = null; held = 0; } else return Math.atan2(way[0][0] - walker.x, way[0][1] - walker.z); } return want;
  }
  function round() {
    const A = guide.active, c = 0.25, R = 60, ox = walker.x, oz = walker.z, free = (x, z) => walker.clear(x, z) && !walker.w.taken(x, z, true); let goals = []; for (let s = A.s + 1.2; s <= Math.min(A.total, A.s + 15); s += 0.4) { const q = guide.at(s); if (free(q[0], q[1])) goals.push([Math.round((q[0] - ox) / c), Math.round((q[1] - oz) / c), s]); } if (!goals.length) return null;
    const W = 2 * R + 1, seen = new Int32Array(W * W).fill(-1), hs = new Float32Array(W * W), at = (i, j) => (j + R) * W + i + R, Q = [[0, 0]]; seen[at(0, 0)] = at(0, 0); hs[at(0, 0)] = walker.y; const G = new Map(goals.map(g => [at(g[0], g[1]), g])); let end = -1;
    for (let n = 0; n < Q.length && end < 0; n++) { const [i, j] = Q[n], k = at(i, j); if (G.has(k)) { end = k; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const I = i + a, J = j + b; if (Math.abs(I) > R || Math.abs(J) > R) continue; const m = at(I, J); if (seen[m] >= 0) continue; const X = ox + I * c, Z = oz + J * c, y = walker.ground(X, Z); if (Math.abs(y - hs[k]) > 0.4 || !free(X, Z)) continue; seen[m] = k; hs[m] = y; Q.push([I, J]); } }
    if (end < 0) return null; const o = []; for (let k = end; k !== at(0, 0); k = seen[k]) o.push([ox + ((k % W) - R) * c, oz + (Math.floor(k / W) - R) * c]); return o.reverse();
  }
  function onFoot(dt, k, dead) {
    close = near(walker.x, walker.z, 5); const eyes = rig.mode === 'eyes', active = rig.mode === 'walk' || eyes; let f = 0, s = 0, run = !!k.shift || S.run;
    if (S.boarding) { const b = S.boarding; car.doors(true); S.doorT = 1.6; const p = door(driver.doorAt[1] || 1), q = driver.doorAt[1] ? p : door(-1), t = Math.hypot(p[0] - walker.x, p[1] - walker.z) <= Math.hypot(q[0] - walker.x, q[1] - walker.z) + 1.5 ? p : q; b.t += dt; const dx = t[0] - walker.x, dz = t[1] - walker.z, d = Math.hypot(dx, dz); if (d < 0.35 || b.t > 4.5 || (b.t > 0.6 && walker.bump > 0 && d < 2.4)) { seated(); return; } const a = wrapAngle(Math.atan2(dx, dz) - walker.view); f = Math.cos(a) * Math.min(1, d); s = -Math.sin(a) * Math.min(1, d); run = d > 4; }
    else if (active && !dead) {
      f = (k.up ? 1 : 0) - (k.down ? 1 : 0); s = (k.right ? 1 : 0) - (k.left ? 1 : 0); if (eyes && k.arrows && s) { walker.view = wrapAngle(walker.view - s * dt * 1.9); s = 0; } // through the visitor's eyes the arrows turn, A and D step sideways
      if (f || s) { if (S.auto) { S.auto = false; guide.emit(); } if (S.inspecting) leave(); }
      else if (S.auto && guide.active && guide.active.mode === 'walk') { const A = guide.active, q = guide.at(Math.min(A.total, A.s + 1.1 + walker.v * 0.35)), ahead = Math.atan2(q[0] - walker.x, q[1] - walker.z), a = wrapAngle(steer(ahead, dt) - walker.view); f = Math.cos(a); s = -Math.sin(a); if (eyes) walker.view = wrapAngle(walker.view + clamp(a, -1.5, 1.5) * dt * 3); if (A.s > (A.best || 0) + 0.4 || A !== S.mark) { S.mark = A; A.best = A.s; stood = 0; } else stood += dt; if (stood > 5 && A.total - A.s < 12) { stood = 0; guide.stop('near'); } else if (stood > 14) { stood = 0; S.auto = false; say('The way is blocked just here. Walk on yourself for a few steps.'); } }
    }
    if (S.seat) { seatStep(dt, f, s); return; } if (S.foot) walker.sit = 0;
    walker.update(dt, { f, s, run, eyes: eyes && !S.boarding });
    if (vehicles.hits(walker.x, walker.z)) { const p = walker.spot(walker.x, walker.z, { from: 0.8, to: 8 }); if (p) { const v = walker.view; walker.place(p[0], p[1], walker.h); walker.view = v; say('You step out of the way.'); } } // somebody who walks out too close for a vehicle to stop
  }
  function update(dt, k, { auto = null, dead = false } = {}) {
    time += dt; if (S.doorT && (S.doorT -= dt) <= 0) { S.doorT = 0; car.doors(false); } car.tick(dt, rig.mode === 'driver' && !S.foot); if (S.inspecting && S.inspecting.sport && sport) sport.follow(dt, rig.orbit); park.update(dt, !S.foot && !auto && !tour.active && !tour.autopilot && !S.inspecting && rig.mode !== 'drone'); if (S.stopping && Math.abs(driver.v) < 0.12) stepOut(); if (S.foot) onFoot(dt, k, dead);
    if (S.foot && !(S.inspecting && S.inspecting.talk) && rig.mode !== 'eyes' && !(rig.mode === 'walk' && rig.foot.d < 0.55)) visitor.pose(walker, dt); else visitor.hide();
    // indicators: by hand, or by the autopilot from the way ahead
    const fl = auto && auto.steer !== undefined ? (tour.autopilot ? tour.autopilot.follow : tour.follow) : null; let want = null; if (fl) { if ((tick -= dt) <= 0) { tick = 0.2; const c = fl.cum, at = s => { let i = fl.i; while (i > 0 && c[i] > s) i--; while (i < c.length - 2 && c[i + 1] < s) i++; const a = fl.pts[i], b = fl.pts[Math.min(fl.pts.length - 1, i + 1)]; return [a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])]; }; const t = turning(at, c[fl.i], 5, Math.abs(driver.v)); if (t) { S.sig = t; S.sigT = 0.9; } else if ((S.sigT = (S.sigT || 0) - 0.2) <= 0) S.sig = 0; } want = S.sig || 0; }
    signals.update(dt, driver.turned || 0, driver.steer, want); const l = signals.left, r = signals.right; car.indicate(l, r); if ((l || r) !== was) { was = l || r; if (!S.foot) sound.tick(was); }
    if (driver.kerb > 0.15 && !S.foot) sound.thump(driver.kerb);
    // keep left: said once in a while, and only on a road wide enough for two
    if (!S.foot && !auto && driver.v > 3) { if ((S.sideT = (S.sideT || 0) - dt) <= 0) { S.sideT = 0.3; const q = router.nearest(driver.x, driver.z), e = q && router.edges[q.edge]; let bad = false; if (e && !router.dir[q.edge] && e[3] >= 5.4) { const [ax, az] = e[4][q.seg], [bx, bz] = e[4][q.seg + 1], L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L, al = ux * Math.sin(driver.h) + uz * Math.cos(driver.h), right = ((driver.x - q.x) * -Math.cos(driver.h) + (driver.z - q.z) * Math.sin(driver.h)); bad = Math.abs(al) > 0.9 && right > 0.7 && right < e[3] / 2 + 0.5; } wrong = bad ? wrong + 0.3 : 0; if (wrong > 2.4 && time - told > 25) { told = time; wrong = 0; S.keepLeft = (S.keepLeft || 0) + 1; say('Keep left: traffic here drives on the left.'); } } } else wrong = 0;
    parking(dt); guide.update(dt, from());
  }
  // somebody on foot close in front of the car: metres from the bumper, 99 if there is nobody. The car brakes for them by itself, whoever is driving
  const ahead = (need = false, intent = 0) => { const v = Math.abs(driver.v); if (v < 0.3 && !intent) return 99; const dir = v < 0.3 ? intent : Math.sign(driver.v), s = Math.sin(driver.h) * dir, c = Math.cos(driver.h) * dir; let best = 99; for (const p of near(driver.x, driver.z, 6 + v * 1.6)) { if (need && !p.road) continue; const dx = p.x - driver.x, dz = p.z - driver.z, f = dx * s + dz * c - driver.len / 2, l = Math.abs(dx * c - dz * s); if (f > -0.6 && l < driver.wid / 2 + 0.35 && f < best) best = f; } return best; };
  const mustStop = (need = false, intent = 0) => { const d = ahead(need, intent); return d < 0.9 + driver.v * driver.v / 9; };
  // standing in a bay or in a car park
  let pt = 0; function parking(dt) { if (S.foot || tour.active || tour.autopilot) return; pt -= dt; if (pt > 0) return; pt = 0.4; if (Math.abs(driver.v) > 0.15) { if (Math.abs(driver.v) > 1) S.parked = null; return; } if (S.parked || driver.gas > 0.05) return; const p = parkedAt(driver.x, driver.z, driver.h); if (p) { S.parked = p; if (p.bay && p.straight) park.S.goal = null; say((p.bay ? (p.straight ? 'Parked in a bay' : 'In a bay, but not straight') : 'Parked') + (p.name ? ', car park ' + p.name : '') + '. Press X to get out.'); } }
  const park = buildParking({ scene, driver, env, lc, terrain, hits: vehicles.hits, router }), parkedAt = park.at;
  void T; void pointInRing;
  return { S, walker, visitor, guide, signals, landmarks, getOut, getIn, stepOut, seated, fetchCar, standAt, lead, estimate, inspect, leave, landmark, noSteps, update, ahead, mustStop, parkedAt, park, sport, seats, seatNear, sit, stand, taken, inCar, hard, get foot() { return S.foot; }, get me() { return from(); },
    get mover() { mover.x = walker.x; mover.z = walker.z; mover.h = walker.h; mover.v = walker.v; return mover; }, onRoad: () => S.foot && [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => lc.at(walker.x + a, walker.z + b) === CLS.ROAD) && !walker.low ? [{ x: walker.x, z: walker.z, h: walker.h, person: walker }] : [],
    lamps(night) { return S.lamps === 'on' ? Math.max(night, 0.75) : S.lamps === 'off' ? 0 : night; } };
}

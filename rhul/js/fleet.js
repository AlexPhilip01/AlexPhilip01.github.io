// The shuttle bus and the three security cars. Everything drives on the mapped road graph: routes are computed by the same router as the
// visitor's car, moved to the left of two-way roads, and driven with the front axle on the path and the rear axle trailing behind it.
// What is documented and what is invented for the scene is set out in PHASE4E_EVIDENCE.md.
import { T, clamp } from './util.js';
import { makePath, Agent, giveWays } from './drive.js';
import * as MT from './materials.js';
import { buildBus, buildCarModel, decal, BUS } from './vehicles.js';
import { buildPassengers } from './passengers.js';
import { CLS } from './ground.js';

export function buildFleet({ data, env, scene, terrain, router, lc, grid, junction, phone = false, logo = null }) {
  const a30 = data.routes.A30, bus = buildBus(), S = env.furniture.bus, stopAt = (name, x) => S.find(s => s[3] === name && Math.abs(s[0] - x) < 6);
  // ---------------------------------------------------------------- the shuttle: from Egham along the A30, in at the main gate, out at Bakeham Lane, back to Egham
  const G = data.routes, E = a30[a30.length - 1], list = [[stopAt('Chestnut Drive', -13), 'Chestnut Drive', 'A30'], [stopAt('Royal Holloway College', -215), 'Royal Holloway College', 'A30, by the main gate'], [stopAt("Founder's Building", -293), "Founder's Building", 'on campus, by car park 12'], [stopAt('Royal Holloway College', -305), 'Royal Holloway College', 'A30'], [stopAt('Chestnut Drive', 48), 'Chestnut Drive', 'A30']];
  const way = [E, [-13, -317.5], [-251.3, -110.4], [-270, -55.2], [-381.2, 88.3], [-400.8, 53.7], [-300, -87.4], [60.3, -351.2], E], opt = { wb: BUS.axles[0] - BUS.axles[1], grid, half: 1.7, lat: 1.0, cruise: 6.2, fast: 10.5, body: BUS.W / 2, junction };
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
  const people = buildPassengers(scene, terrain, stops, stops.reduce((n, s) => n + s.waiting, 0) + 4), B = new Agent('Shuttle', bus, path, terrain, 0); scene.add(bus.root); B.lights = junction.lightsOn(path); B.gives = giveWays(path); B.s = Math.max(0, stops[2].s - 330); B.pose();
  const M4 = new T.Matrix4(), V = new T.Vector3(), Eu = new T.Euler(0, 0, 0, 'YXZ'); B.at = (x, y, z) => { M4.makeRotationFromEuler(Eu.set(B.pitch, B.h, B.roll)).setPosition(B.x, B.y, B.z); V.set(x, y, z).applyMatrix4(M4); return [V.x, y ? V.y : terrain.surface(V.x, V.z), V.z]; };
  Object.assign(B, { mode: 'drive', next: 0, t: 0, door: 0, laps: 0, log: [] }); B.next = stops.findIndex(s => s.s > B.s + 1);
  function shuttle(dt, others) {
    const st = stops[B.next];
    if (B.mode === 'away') { B.t -= dt; if (B.t <= 0 && !others.some(o => o !== B && Math.hypot(o.x - path.pts[0][0], o.z - path.pts[0][1]) < 24)) { B.s = 0; B.pose(); B.v = 6; B.next = 0; B.mode = 'drive'; B.laps++; bus.root.visible = true; } return; }
    if (B.mode === 'drive') {
      const [, , , cap] = path.at(B.s), end = st ? st.s - B.s : 1e9, clear = B.clearAhead(others, 32), v = Math.min(cap, B.atLights(1.3), B.atGiveWays(others), Math.sqrt(2 * 1.05 * Math.max(0, end - 0.03)), Math.sqrt(2 * 1.5 * Math.max(0, clear - 2.2)));
      B.drive(dt, v, 0.95, 2.6); hold(B, dt);
      if (st && end < 0.35 && B.v < 0.45) { B.v = 0; B.mode = 'open'; B.t = 0; } if (B.s >= path.L - 1) { B.mode = 'away'; B.t = 14; bus.root.visible = false; }
    } else { B.v = 0; B.braking = true; bus.lights(true, false); B.t += dt;
      if (B.mode === 'open') { B.door = Math.min(1, B.t / 1.6); if (B.door >= 1) { people.begin(B.next, B); B.mode = 'board'; B.t = 0; } }
      else if (B.mode === 'board') { if (people.finished() && B.t > 4) { const j = people.end(); B.log.push({ stop: st.name, on: j.on, off: j.off, seconds: +B.t.toFixed(1) }); B.mode = 'close'; B.t = -0.8; } }
      else if (B.mode === 'close') { B.door = clamp(1 - B.t / 1.6, 0, 1); if (B.t > 2.1) { B.mode = 'drive'; B.next++; } }
      bus.doors(B.door); }
  }
  // two of our vehicles waiting for each other: after a while one is let through
  function hold(a, dt) { if (a.v < 0.1 && !a.red && a.blocked && !a.blocked.red && a.blocked.prio !== undefined && a.blocked.v < 0.1 && a.blocked.mode !== 'board' && !a.blocked.paused && !a.blocked.yielding && a.blocked.blocked === a) a.held += dt; else a.held = 0; if (a.held > 9) { a.held = 0; a.ghost = 4; a.ghosts = (a.ghosts || 0) + 1; } a.ghost = Math.max(0, a.ghost - dt); }

  // ---------------------------------------------------------------- three security cars, each with a patrol of its own
  const paint = MT.std('patrol:white', { color: '#f3f3f0', rough: 0.28, metal: 0.08, envI: 0.95 });
  // the band on the front doors, after the owner's photograph of a Campus Watch car: deep blue between two orange lines, orange capitals
  const BLUE = '#0b1f6b', ORANGE = '#c0622c', band = (w, h, text) => decal((x, W, H) => { x.fillStyle = ORANGE; x.fillRect(0, 0, W, H); x.fillStyle = BLUE; x.fillRect(0, H * 0.085, W, H * 0.83); if (!text) return; x.fillStyle = ORANGE; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = H * 0.5; const s = f * 0.09, L = [...text]; do { x.font = `700 ${f}px "Gill Sans", "Gill Sans MT", Lato, Arial, sans-serif`; f *= 0.97; } while (x.measureText(text).width + s * L.length > W * 0.86); const total = L.reduce((a, c) => a + x.measureText(c).width + s, -s); let u = (W - total) / 2; x.textAlign = 'left'; for (const c of L) { x.fillText(c, u, H * 0.53); u += x.measureText(c).width + s; } }, w, h, 160);
  // the university's own logo file, if the owner has permission to use it and adds it (assets/README.md). It is shown whole, in its own colours and proportions
  const crest = (max, tall) => { const r = logo.width / logo.height, w = Math.min(max, tall * r), t = new T.Texture(logo); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; return new T.Mesh(new T.PlaneGeometry(w, w / r), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); };
  const livery = (body, m) => { const put = (o, x, y, z, ry, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); body.add(o); };
    for (const s of [1, -1]) { put(band(1.06, 0.105, 'CAMPUS WATCH SECURITY PATROL'), s * m.side(0.32), 0.545, 0.325, s * Math.PI / 2); if (logo) put(crest(0.5, 0.2), s * (m.side(0.3) - 0.002), 0.775, 0.31, s * Math.PI / 2, -0.04); }
    put(band(1.0, 0.1, 'CAMPUS WATCH SECURITY PATROL'), 0, 0.42, -m.H - 0.02, Math.PI); if (logo) put(crest(0.4, 0.14), -0.42, 0.72, -m.H - 0.014, Math.PI); };
  const patrols = [
    { name: 'Security 1', where: 'Main entrance, car park 12 and Egham Hill', way: [[-251.3, -110.4], [-270, -55.2], [-381.2, 88.3], [-400.8, 53.7], [-300, -87.4], [-256.6, -118.2], [-251.3, -110.4]], at: [-247, -78], pause: [[-360, 56]] },
    { name: 'Security 2', where: "Central campus: Founder's, the academic roads and The Hub", way: [[-172.8, -100.2], [-12.3, -207], [100, -319], [134.5, -272.1], [193, -201.8], [178.2, -72], [190, -33], [178.2, -72], [193, -201.8], [134.5, -272.1], [100, -319], [-12.3, -207], [-172.8, -100.2], [-213.9, -64.9], [-172.8, -100.2]], at: [-30, -190], pause: [[60, -290], [184, -115]] },
    { name: 'Security 3', where: 'Sports Centre, Prune Hill and Bakeham Lane', way: [[-381.2, 88.3], [-300, 200], [-100, 228], [96, 243], [322, 273], [345, 200], [352, 214], [322, 273], [96, 243], [-100, 228], [-300, 200], [-400.8, 53.7], [-300, -87.4], [-256.6, -118.2], [-251.3, -110.4], [-270, -55.2], [-381.2, 88.3]], at: [60, 240], pause: [[345, 200]] }];
  const cars = patrols.map((q, i) => { const model = buildCarModel('patrol', { paint, trim: 'chrome', badge: false, livery, beacon: true, sill: true }); model.root.name = q.name; const p = makePath(router, a30, q.way, { wb: model.axles[0] - model.axles[1], grid, half: 1.25, junction, lat: 1.6, cruise: 6.2, fast: 10.5, loop: true }), a = new Agent(q.name, model, p, terrain, i + 1); a.where = q.where; a.s = p.nearest(...q.at); a.lights = junction.lightsOn(p); a.gives = giveWays(p); a.pauses = q.pause.map(w => ({ s: p.nearest(...w), t: 0 })); a.pose(); scene.add(model.root); return a; });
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
  // a short stop at chosen places on the patrol, at the side of the road
  function halt(a, dt) { let v = 99; a.paused = a.pauses.some(q => q.t > 0); for (const q of a.pauses) { let d = q.s - a.s; if (d < -30) d += a.path.L; if (q.t > 0) { if (a.v < 0.05) q.t -= dt; if (q.t > 0) v = 0; else q.t = -1; } else if (q.t < 0) { if (d > 40 || d < -10) q.t = 0; } else if (d >= 0 && d < 30) { v = Math.min(v, Math.sqrt(2 * 1.3 * d)); if (d < 0.3) q.t = 12; } } return v; }
  function patrol(a, dt, others) { const cap = a.path.at(a.s)[3], clear = Math.min(a.clearAhead(others, 24), giveWay(a) + 2.5); a.drive(dt, Math.min(cap, a.atLights(), a.atGiveWays(others), halt(a, dt), Math.sqrt(2 * 1.8 * Math.max(0, clear - 2.5))), 1.3, 3.2); hold(a, dt); }

  // ---------------------------------------------------------------- what the rest of the scene needs to know
  const near = [];
  function update(dt, player, camera, traffic = []) {
    const out = [player, ...traffic.filter(v => v.mode !== 'away')], live = agents.filter(a => a.mode !== 'away'), all = out.concat(live, junction.foot().map(p => ({ x: p.x, z: p.z, h: p.h, v: 0, len: 0.8, wid: 0.8 }))); let t = Math.min(dt, 0.25);
    while (t > 1e-5) { const h = Math.min(t, 0.05); shuttle(h, all); for (const a of cars) patrol(a, h, all); people.update(h, B); t -= h; }
    if (camera) show(camera);
  }
  function show(camera) { for (const a of agents) a.model.root.visible = a.mode !== 'away' && camera.position.distanceTo(a.model.root.position) < (phone ? 220 : a === B ? 520 : 340); people.pose(camera, { rx: B.pitch, rz: B.roll }); }
  // solid for the visitor's car; [x, z] inside any vehicle
  const everyone = () => traffic_.length ? agents.concat(traffic_) : agents; let traffic_ = [];
  const hits = (x, z) => { for (const a of everyone()) { if (a.mode === 'away') continue; const dx = x - a.x, dz = z - a.z; if (dx * dx + dz * dz > 30) continue; const s = Math.sin(a.h), c = Math.cos(a.h); if (Math.abs(dx * s + dz * c) < a.len / 2 && Math.abs(dx * c - dz * s) < a.wid / 2) return true; } return false; };
  // the same along the route that it is following, so that a car already on the road being joined counts too
  const aheadOn = (p, fl, look = 18, foot = []) => { let best = look; for (const a of foot.length ? everyone().concat(foot) : everyone()) { if (a.mode === 'away' || Math.abs(a.x - p.x) + Math.abs(a.z - p.z) > 34 || (a.x - p.x) * Math.sin(p.h) + (a.z - p.z) * Math.cos(p.h) < 0.5) continue; const s = Math.sin(a.h), c = Math.cos(a.h), hl = Math.max(0, a.len / 2 - a.wid / 2), man = a.len < 1;
    for (let k = fl.i; k + 1 < fl.pts.length; k++) { const g = fl.cum[k] - fl.cum[fl.i] - p.len / 2; if (g >= best) break; const [x, z] = fl.pts[k], L = fl.cum[k + 1] - fl.cum[k] || 1; if ((s * (fl.pts[k + 1][0] - x) + c * (fl.pts[k + 1][1] - z)) / L < 0.35 && !man) continue; const u = clampTo((x - a.x) * s + (z - a.z) * c, hl); if (Math.hypot(x - a.x - s * u, z - a.z - c * u) < (a.wid + p.wid) / 2 + 0.55) { best = Math.max(0, g); break; } } } return best; };
  const clampTo = (v, m) => Math.max(-m, Math.min(m, v));
  // is a moving vehicle about to come past?
  const approaching = (p, look) => everyone().some(a => { if (a.mode === 'away' || a.v < 1.5) return false; const dx = p.x - a.x, dz = p.z - a.z, s = Math.sin(a.h), c = Math.cos(a.h), f = dx * s + dz * c; return f > -5 && f < look && Math.abs(dx * c - dz * s) < 6; });
  // when the scene drives the visitor's car: metres to a vehicle ahead that goes the same way, or stands still in the lane
  const ahead = (p, look = 16) => { let best = look; for (const a of everyone()) { if (a.mode === 'away' || Math.cos(a.h - p.h) < 0.35) continue; const dx = a.x - p.x, dz = a.z - p.z, s = Math.sin(p.h), c = Math.cos(p.h), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > 0 && f < look + 8 && l < (a.wid + p.wid) / 2 + 0.2) best = Math.min(best, f - (a.len + p.len) / 2); } return best; };
  // when the scene drives the visitor's car: is something of ours coming the other way, close to its line?
  const oncoming = p => { let want = 0; for (const a of everyone()) { if (a.mode === 'away' || Math.cos(a.h - p.h) > -0.3) continue; const dx = a.x - p.x, dz = a.z - p.z, s = Math.sin(p.h), c = Math.cos(p.h), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > -5 && f < 24) want = Math.max(want, (a.wid + p.wid) / 2 + 0.9 - l); } return want; };
  const status = () => { const s = stops[B.next], go = B.mode === 'drive'; return { mode: B.mode, next: s ? s.name : 'Egham Station', where: s ? s.where : 'off the map', index: B.next, metres: s ? Math.max(0, s.s - B.s) : path.L - B.s, aboard: people.aboard, waiting: s ? people.waitingAt(B.next) : 0, laps: B.laps, text: B.mode === 'away' ? 'At Egham Station (off the map)' : B.mode === 'open' ? 'Doors opening' : B.mode === 'board' ? 'Passengers getting off and on' : B.mode === 'close' ? 'Doors closing' : go && B.v < 0.2 ? 'Waiting for traffic' : 'On the way' }; };
  void near; return { bus: B, cars, agents, stops, people, path, update, show, hits, ahead, aheadOn, oncoming, approaching, share: list => { traffic_ = list; }, status, setNight: n => agents.forEach(a => a.model.setNight(n)) };
}

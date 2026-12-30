// Ordinary traffic on the public roads: cars and two red buses that come in at the edge of the map, go through the signalled crossroads, and leave again.
import { T, mulberry32, clamp, flatten } from './util.js';
import * as MT from './materials.js';
import { makePath, Agent, giveWays } from './drive.js';
import { buildTrafficCars } from './vehicles.js';

function mk(geo, m, x, y, z, p) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
function simpleBus(dest) {
  const g = new T.Group(), red = MT.std('bus:red', { color: '#c8102e', rough: 0.4, metal: 0.1 });
  mk(new T.BoxGeometry(2.5, 2.9, 11), red, 0, 1.9, 0, g);
  const gl = MT.glass('bus');
  mk(new T.BoxGeometry(2.52, 0.95, 10.4), gl, 0, 2.15, 0, g);
  mk(new T.BoxGeometry(2.3, 1.0, 0.06), gl, 0, 2.2, 5.52, g);
  const c = document.createElement('canvas'); c.width = 180; c.height = 36; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#111'; x.fillRect(0, 0, 180, 36); x.fillStyle = '#ffcf33'; x.font = '700 22px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(dest, 90, 19);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const d = new T.Mesh(new T.PlaneGeometry(1.8, 0.36), new T.MeshBasicMaterial({ map: t })); d.position.set(0, 3.0, 5.53); g.add(d);
  const tyre = MT.std('car:tyre', { color: '#141416', rough: 0.85 });
  for (const [xx, z] of [[-1.15, 3.6], [1.15, 3.6], [-1.15, -3.4], [1.15, -3.4]]) { const w = mk(new T.CylinderGeometry(0.5, 0.5, 0.3, 14), tyre, xx, 0.5, z, g); w.rotation.z = Math.PI / 2; }
  g.userData = { len: 11, wid: 2.5 }; return g;
}


export const DENSITY = { low: 7, normal: 14, high: 24 };
export function buildTraffic(data, scene, terrain, { env, junction, router, lc, phone = false }) {
  const J = env.junction, a30 = data.routes.A30, rnd = mulberry32(30), shift = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [q[0] + dz / l * d, q[1] - dx / l * d]; }); // to the left of the way it runs
  // each arm: the way in from the edge of the map, and the way out to it
  const east = a30.filter(p => p[0] > -330), IN = {}, OUT = {}, lift = p => p.map(q => [q[0], q[1]]);
  IN.E = [...shift(east.slice().reverse(), 2.3), ...J.mid.E_in]; OUT.E = [...J.mid.E_out, ...shift(east, 2.3)];
  IN.W = [...shift(J.far.W.slice().reverse(), 2.3), ...J.mid.W_in]; OUT.W = [...J.mid.W_out, ...shift(J.far.W, 2.3)];
  IN.N = shift(J.far.N.slice().reverse(), 2.2); OUT.N = shift(J.far.N, 2.2); IN.S = [...shift(J.far.S.slice().reverse(), 1.9), ...J.mid.S_in]; OUT.S = [...J.mid.S_out, ...shift(J.far.S, 1.9)];
  const paths = {}, path = (key, line, big) => { const id = key + (big ? 'B' : ''); if (!paths[id]) { const p = makePath(router, a30, null, { fixed: lift(line), wb: big ? 6.2 : 2.7, lat: big ? 1.1 : 1.9, cruise: 11.2, fast: 13.4, body: big ? 1.25 : 0.92 }); paths[id] = { path: p, lights: junction.lightsOn(p), key }; } return paths[id]; };
  const move = (key, big) => path(key, [...IN[key[0]], ...junction.through[key].pts, ...OUT[key[1]]], big);
  // some drivers visit the campus: in at the main gate, past car park 12, out at Bakeham Lane, then on from the lights
  const campus = to => { const id = 'campus' + to; if (!paths[id]) { const r = [[-256.6, -118.2], [-251.3, -110.4], [-270, -55.2], [-381.2, 88.3], [-392, 69]], q = []; for (let i = 0; i + 1 < r.length; i++) q.push(...router.route(...r[i], ...r[i + 1]).pts.slice(i ? 1 : 0)); const k = shift(east.slice().reverse(), 2.3).filter(p => p[0] > -240), line = [...k, ...q, ...junction.through['S' + to].pts, ...OUT[to]]; const p = makePath(router, a30, null, { fixed: line, wb: 2.7, lat: 1.8, cruise: 6.7, fast: 13.4 }); paths[id] = { path: p, lights: junction.lightsOn(p), key: id }; } return paths[id]; };
  const WEIGHT = [['EW', 22], ['WE', 22], ['EN', 6], ['ES', 6], ['WN', 6], ['WS', 6], ['NE', 6], ['NS', 7], ['NW', 5], ['SE', 6], ['SN', 7], ['SW', 5], ['campus', 5]], total = WEIGHT.reduce((s, w) => s + w[1], 0);
  const pick = () => { let r = rnd() * total; for (const [k, w] of WEIGHT) if ((r -= w) < 0) return k === 'campus' ? campus('NEW'[(rnd() * 3) | 0]) : move(k); return move('EW'); };
  const max = phone ? 10 : DENSITY.high, half = Math.ceil(max / 2), sets = [buildTrafficCars('patrol', half, scene), buildTrafficCars('saloon', max - half, scene)], models = []; for (let i = 0; i < half; i++) { models.push(sets[0].cars[i]); if (sets[1].cars[i]) models.push(sets[1].cars[i]); }
  // bus numbers that stop at the university are listed by AccessAble (8, 441, 500); these two drive through
  const buses = ['441', '8'].map(n => { const g = simpleBus(n); const u = g.userData; flatten(g); const root = new T.Group(); root.rotation.order = 'YXZ'; root.add(g); g.userData = u; scene.add(root); return { root, wheels: [], R: 0.5, len: 11, wid: 2.5, axles: [3.4, -2.8], lights() {}, bus: true }; });
  const vehicles = [], stats = { trips: 0, redRuns: 0 }; let level = 'normal', want = 0;
  const make = (model, i) => { const a = new Agent('car ' + i, model, move('EW', model.bus).path, terrain, 20 + i); a.wants = 0.92 + rnd() * 0.16; a.mode = 'away'; a.wait = 0; a.reach = 0; a.model.root.visible = false; vehicles.push(a); return a; };
  buses.forEach((m, i) => { m.shown = false; make(m, i); }); models.forEach((m, i) => make(m, i + 2)); vehicles.forEach((a, i) => { a.order = i < 2 ? i * 6 : i - 1; });
  function assign(a, r, s) { a.path = r.path; a.lights = r.lights; a.gives = r.gives || (r.gives = giveWays(r.path)); a.key = r.key; a.s = s; a.v = Math.min(8, r.path.at(s)[3]); a.ghost = a.held = 0; a.pose(); a.mode = 'drive'; a.model.shown = true; a.model.root.visible = true; }
  const clearAt = (x, z, others, d) => !others.some(o => o.mode !== 'away' && Math.hypot(o.x - x, o.z - z) < d);
  function density(n) { level = n; want = Math.min(max + 2, phone ? Math.ceil(DENSITY[n] * 0.45) : DENSITY[n]); }
  density('normal');
  { let n = 0; for (const a of vehicles) { if (a.order >= want) continue; for (let t = 0; t < 30; t++) { const r = a.model.bus ? move(n % 2 ? 'EW' : 'WE', true) : pick(), s = rnd() * r.path.L * 0.95, [x, z] = r.path.at(s); if (Math.hypot(x - J.centre[0], z - J.centre[1]) < 45 || Math.hypot(x + 252, z + 100) < 40) continue; if (clearAt(x, z, vehicles, 16)) { assign(a, r, s); break; } } n++; } } // already under way when the scene opens
  const later = [...WEIGHT.flatMap(([k]) => k === 'campus' ? [...'NEW'].map(b => () => campus(b)) : [() => move(k)]), () => move('EW', true), () => move('WE', true)]; // the remaining journeys are worked out one at a time after loading, so that no frame waits for one
  const prepare = () => { if (!later.length) return false; const r = later.pop()(); r.gives = r.gives || giveWays(r.path); return true; };
  function step(dt, others) {
    const all = others.concat(vehicles.filter(a => a.mode !== 'away')), foot = junction.walkers().map(p => ({ x: p.x, z: p.z, h: p.h, v: 0, len: 0.8, wid: 0.8 })), world = all.concat(foot);
    for (const a of vehicles) {
      if (a.mode === 'away') { if (a.order >= want) continue; a.wait -= dt; if (a.wait > 0) continue; const r = a.model.bus ? move(rnd() < 0.5 ? 'EW' : 'WE', true) : pick(), [x, z] = r.path.at(0); if (clearAt(x, z, all, 26)) { assign(a, r, 0); all.push(a); } else a.wait = 1 + rnd() * 2; continue; }
      const cap = a.path.at(a.s)[3] * a.wants, look = clamp(12 + a.v * 2.2, 16, 42), clear = a.clearAhead(world, look), was = a.s; let v = Math.min(cap, a.atLights(), a.atGiveWays(all), Math.sqrt(2 * 1.9 * Math.max(0, clear - 2.2)));
      a.drive(dt, v, 1.7, 4.2); a.model.spin = a.wheel; a.model.steer = Math.atan(a.wb * a.path.at(a.s)[4]);
      for (const l of a.lights) if (was + a.len / 2 - a.fa < l.s && a.s + a.len / 2 - a.fa >= l.s) { const c = l.state(); if (c === 'red' || c === 'ready') stats.redRuns++; }
      // two vehicles each waiting for the other: let one through after a while
      if (a.v < 0.1 && !a.red && a.blocked && a.blocked.prio !== undefined && a.blocked.v < 0.1 && !a.blocked.red && a.blocked.blocked === a) a.held += dt; else a.held = 0; if (a.held > 6) { a.held = 0; a.ghost = 4; a.ghosts = (a.ghosts || 0) + 1; } a.ghost = Math.max(0, a.ghost - dt);
      if (a.s >= a.path.L - 1.5) { a.mode = 'away'; a.wait = rnd() * 6; a.model.shown = false; a.model.root.visible = false; stats.trips++; }
    }
  }
  function update(dt, car, camera, others = []) { let t = Math.min(dt, 0.25); while (t > 1e-5) { const h = Math.min(t, 0.05); step(h, [car, ...others.filter(o => o.mode !== 'away')]); t -= h; } if (camera) show(camera); }
  function show(camera) { const R = phone ? 260 : 560; for (const s of sets) s.sync(camera, R); for (const b of buses) b.root.visible = b.shown && camera.position.distanceTo(b.root.position) < R && (camera.position.y - b.root.position.y > 6 || camera.position.distanceTo(b.root.position) > 9); }
  void lc; void MT; return { vehicles, prepare, update, step, show, density, stats, paths, move, campus, get level() { return level; }, setNight: n => sets.forEach(s => s.setNight(n)) };
}

// pedestrians: random walks along the footpath graph extracted from the campus map.
// All walkers share five instanced meshes (legs, torso, head, bag) whose matrices are updated each frame.
export function buildWalkers(data, scene, terrain, n) {
  const P = data.paths, adj = P.nodes.map(() => []);
  P.edges.forEach((e, i) => { if (e[2] > 3) { adj[e[0]].push(i); adj[e[1]].push(i); } });
  const rnd = mulberry32(99), walkers = [];
  const cols = ['#eb641e', '#202a30', '#0a6ec4', '#00b585', '#f17cb0', '#b4c4d0', '#7a2e2e', '#3c3c44', '#c9b28a'];
  const skin = ['#f1c9a5', '#d9a77f', '#a8714c', '#7a4b2e'], trousers = ['#1d1f26', '#2f3442', '#24324a', '#4a3f35'];
  const usable = P.edges.map((e, i) => i).filter(i => P.edges[i][2] > 8);
  const mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
  const legG = new T.BoxGeometry(0.15, 0.85, 0.17); legG.translate(0, -0.43, 0);
  const parts = { legL: legG, legR: legG, torso: new T.BoxGeometry(0.46, 0.7, 0.28), head: new T.SphereGeometry(0.13, 10, 8), bag: new T.BoxGeometry(0.32, 0.42, 0.16) };
  const meshes = {};
  for (const [k, g] of Object.entries(parts)) { const m = new T.InstancedMesh(g, mat, Math.max(1, n)); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); meshes[k] = m; }
  for (let k = 0; k < n && usable.length; k++) {
    const col = new T.Color(cols[k % cols.length]), tr = new T.Color(trousers[k % 4]), sk = new T.Color(skin[(k * 7) % 4]);
    meshes.legL.setColorAt(k, tr); meshes.legR.setColorAt(k, tr); meshes.torso.setColorAt(k, col); meshes.head.setColorAt(k, sk);
    const hasBag = rnd() < 0.6; meshes.bag.setColorAt(k, new T.Color(['#111111', '#5a3e2b', '#1b4f9c'][k % 3]));
    const ei = usable[(rnd() * usable.length) | 0];
    walkers.push({ edge: ei, t: rnd(), dir: rnd() < 0.5 ? 1 : -1, sp: 1.1 + rnd() * 0.4, ph: rnd() * 6, off: (rnd() - 0.5) * 1.2, hasBag, x: 0, z: 0, h: 0 });
  }
  for (const m of Object.values(meshes)) { m.count = walkers.length; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  const pointOn = (pts, s) => {
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (acc + l >= s) { const f = (s - acc) / (l || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])]; } acc += l; }
    const a = pts[pts.length - 2], b = pts[pts.length - 1]; return [b[0], b[1], Math.atan2(b[0] - a[0], b[1] - a[1])];
  };
  const M = new T.Matrix4(), B = new T.Matrix4(), L = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S1 = new T.Vector3(1, 1, 1), S0 = new T.Vector3(0, 0, 0);
  function update(dt) {
    walkers.forEach((w, k) => {
      const e = P.edges[w.edge], Ln = e[2];
      w.t += w.dir * w.sp * dt / Ln; w.ph += dt * w.sp * 4.4;
      if (w.t > 1 || w.t < 0) {
        const node = w.t > 1 ? e[1] : e[0], opts = adj[node].filter(i => i !== w.edge);
        const ni = opts.length ? opts[(Math.random() * opts.length) | 0] : w.edge;
        const ne = P.edges[ni]; w.edge = ni; w.dir = ne[0] === node ? 1 : -1; w.t = w.dir > 0 ? 0 : 1;
      }
      const Ed = P.edges[w.edge], [x, z, h] = pointOn(Ed[4], clamp(w.t, 0, 1) * Ed[2]), hh = w.dir > 0 ? h : h + Math.PI;
      w.x = x + Math.cos(hh) * w.off; w.z = z - Math.sin(hh) * w.off; w.h = hh;
      B.compose(V.set(w.x, terrain.surface(w.x, w.z, Ed), w.z), Q.setFromEuler(E.set(0, hh, 0)), S1);
      M.makeTranslation(0, 1.22, 0).premultiply(B); meshes.torso.setMatrixAt(k, M);
      M.makeTranslation(0, 1.72, 0).premultiply(B); meshes.head.setMatrixAt(k, M);
      if (w.hasBag) { M.makeTranslation(0, 1.25, -0.22).premultiply(B); } else M.compose(V.set(0, -10, 0), Q.identity(), S0);
      meshes.bag.setMatrixAt(k, M);
      const sw = Math.sin(w.ph) * 0.45;
      L.makeRotationX(sw).premultiply(M.makeTranslation(-0.1, 0.86, 0)).premultiply(B); meshes.legL.setMatrixAt(k, L);
      L.makeRotationX(-sw).premultiply(M.makeTranslation(0.1, 0.86, 0)).premultiply(B); meshes.legR.setMatrixAt(k, L);
    });
    for (const m of Object.values(meshes)) m.instanceMatrix.needsUpdate = true;
  }
  return { walkers, update };
}

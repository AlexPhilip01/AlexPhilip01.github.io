// Ordinary traffic: cars, vans and taxis on Egham Hill and the crossroads, in the streets round the campus and on the campus roads, and the public route 8
// bus in both directions. Everything comes in at the edge of the map and leaves there. The journeys and the numbers are invented; the roads and rules are not.
import { buildCrowd, looks, placeWalker, stride, hipHeight } from './crowd.js';
import { T, mulberry32, clamp, distToSegment } from './util.js';
import { makePath, Agent, giveWays, roundabouts } from './drive.js';
import { buildTrafficCars } from './vehicles.js';
import { notice, crossing, onFoot } from './react.js';
import { buildBus8, BUS8 } from './bus8.js';


// vehicles on the move at midday: on the main road, in the streets, and on the campus
export const DENSITY = { low: { main: 7, street: 4, campus: 3 }, normal: { main: 15, street: 8, campus: 6 }, high: { main: 26, street: 15, campus: 7 } };
const CATS = ['main', 'street', 'campus'];
// share of the midday number by the hour: a morning and an evening peak on the main road, a quiet campus at night (an assumption, not a count)
const DAY = { main: [[0, 0.15], [5, 0.2], [7.5, 1.15], [9, 1.15], [11, 0.95], [15, 1], [16.5, 1.2], [18.5, 1.15], [20.5, 0.6], [24, 0.15]], street: [[0, 0.1], [6, 0.2], [8, 1.1], [10, 0.8], [15, 1], [17.5, 1.15], [20, 0.6], [24, 0.1]], campus: [[0, 0.12], [6.5, 0.15], [8.5, 1.1], [12, 1], [17, 1], [19, 0.5], [22, 0.3], [24, 0.12]] };
export const share = (cat, h) => { const q = DAY[cat]; let i = 1; while (i < q.length - 1 && q[i][0] < h) i++; const [a, b] = [q[i - 1], q[i]]; return a[1] + (b[1] - a[1]) * clamp((h - a[0]) / (b[0] - a[0]), 0, 1); };
// journeys away from the crossroads, as points on the way: the street or place they serve is in the name
const EAST = [399, -558], GATE = [[-256.6, -118.2], [-251.3, -110.4]], EXIT = [[-270, -55.2], [-381.2, 88.3], [-400.8, 53.7], [-300, -87.4]], SPINE = [[-172.8, -100.2], [-12.3, -207], [100, -319], [134.5, -272.1], [193, -201.8], [178.2, -72], [190, -33], [178.2, -72], [193, -201.8], [134.5, -272.1], [100, -319], [-12.3, -207], [-172.8, -100.2], [-213.9, -64.9], [-270, -55.2]];
export const TRIPS = {
  street: { "St Jude's Road to Harvest Road": [[-567, -200], [-365, -243], [-205, -303], [-254, -498], [-319, -686]], "Harvest Road to St Jude's Road": [[-319, -686], [-254, -498], [-205, -303], [-365, -243], [-567, -200]], 'Victoria Street to South Road': [[-575, -458.3], [-331.3, -489.3], [-309, -347], [-365, -243], [-567, -200]], 'Harvest Road to Victoria Street': [[-319, -686], [-254, -498], [-331.3, -489.3], [-575, -458.3]],
    'South Road, Armstrong Road, Victoria Street': [[-567, -200], [-425.5, -222.1], [-365.4, -242.7], [-420, -390], [-451.6, -474.2], [-575, -458.3]], 'Prune Hill to Bakeham Lane': [[617, 428], [322.8, 273.7], [96, 243], [-100, 228], [-257, 428]], 'Prune Hill to Egham Hill': [[617, 428], [322.8, 273.7], [96, 243], [-100, 228], [-300, 200], [-400.8, 53.7], [-300, -87.4], [60.3, -351.2], EAST] },
  campus: { 'Main gate to The Hub and back': [EAST, ...GATE, ...SPINE, ...EXIT.slice(1), EAST], "Main gate, Founder's roundabout, car park 12": [EAST, ...GATE, [-213.9, -64.9], ...EXIT, EAST], 'Main gate, the academic roads and back': [EAST, ...GATE, ...SPINE.slice(0, 3), [141.4, -306.3], [100, -319], [-12.3, -207], [-172.8, -100.2], [-213.9, -64.9], ...EXIT, EAST] } };
export function buildTraffic(data, scene, terrain, { env, junction, router, lc, grid, phone = false }) {
  const J = env.junction, a30 = data.routes.A30, rnd = mulberry32(30), shift = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [q[0] + dz / l * d, q[1] - dx / l * d]; }); // to the left of the way it runs
  // each arm: the way in from the edge of the map, and the way out to it
  const east = a30.filter(p => p[0] > -330), IN = {}, OUT = {}, lift = p => p.map(q => [q[0], q[1]]);
  IN.E = [...shift(east.slice().reverse(), 2.3), ...J.mid.E_in]; OUT.E = [...J.mid.E_out, ...shift(east, 2.3)];
  IN.W = [...shift(J.far.W.slice().reverse(), 2.3), ...J.mid.W_in]; OUT.W = [...J.mid.W_out, ...shift(J.far.W, 2.3)];
  IN.N = shift(J.far.N.slice().reverse(), 2.2); OUT.N = shift(J.far.N, 2.2); IN.S = [...shift(J.far.S.slice().reverse(), 1.9), ...J.mid.S_in]; OUT.S = [...J.mid.S_out, ...shift(J.far.S, 1.9)];
  const paths = {}, path = (key, line, big) => { const id = key + (big ? 'B' : ''); if (!paths[id]) { const p = makePath(router, a30, null, { fixed: lift(line), wb: big ? 6.2 : 2.7, lat: big ? 1.1 : 1.9, cruise: 11.2, fast: 13.4, body: big ? 1.25 : 0.92, junction, road: (x, z) => lc.at(x, z) === 3 }); paths[id] = { path: p, lights: junction.lightsOn(p), key }; } return paths[id]; };
  const move = (key, big) => path(key, [...IN[key[0]], ...junction.through[key].pts, ...OUT[key[1]]], big);
  // some drivers visit the campus: in at the main gate, past car park 12, out at Bakeham Lane, then on from the lights
  const campus = to => { const id = 'campus' + to; if (!paths[id]) { const r = [[-256.6, -118.2], [-251.3, -110.4], [-270, -55.2], [-381.2, 88.3], [-392, 69]], q = []; for (let i = 0; i + 1 < r.length; i++) q.push(...router.route(...r[i], ...r[i + 1]).pts.slice(i ? 1 : 0)); const k = shift(east.slice().reverse(), 2.3).filter(p => p[0] > -240), line = [...k, ...q, ...junction.through['S' + to].pts, ...OUT[to]]; const p = makePath(router, a30, null, { fixed: line, wb: 2.7, lat: 1.8, cruise: 6.7, fast: 13.4, junction, road: (x, z) => lc.at(x, z) === 3 }); paths[id] = { path: p, lights: junction.lightsOn(p), key: id }; } return paths[id]; };
  const WEIGHT = [['EW', 22], ['WE', 22], ['EN', 6], ['ES', 6], ['WN', 6], ['WS', 6], ['NE', 6], ['NS', 7], ['NW', 5], ['SE', 6], ['SN', 7], ['SW', 5], ['campus', 5]], total = WEIGHT.reduce((s, w) => s + w[1], 0);
  const pick = () => { let r = rnd() * total; for (const [k, w] of WEIGHT) if ((r -= w) < 0) return k === 'campus' ? campus('NEW'[(rnd() * 3) | 0]) : move(k); return move('EW'); };
  // journeys through the streets and the campus: the way comes from the same router as the visitor's own car. Whoever comes out of a side road gives way
  const deg = router.nodes.map(() => 0); router.edges.forEach(e => { deg[e[0]]++; deg[e[1]]++; });
  function sideRoads(p) { const out = []; router.nodes.forEach((n, k) => { if (deg[k] !== 3 || Math.hypot(n[0] - J.centre[0], n[1] - J.centre[1]) < 62 || (router.rounds || []).some(r => Math.hypot(r.x - n[0], r.z - n[1]) < 16)) return; let bs = -1, bd = 3.5; p.pts.forEach((q, i) => { const d = Math.hypot(q[0] - n[0], q[1] - n[1]); if (d < bd) { bd = d; bs = i * 0.5; } }); if (bs < 14 || bs > p.L - 8) return;
      const dirOf = e => { const l = e[0] === k ? e[4] : e[4].slice().reverse(), b = l.find(q => Math.hypot(q[0] - n[0], q[1] - n[1]) > 9) || l[l.length - 1]; const d = Math.hypot(b[0] - n[0], b[1] - n[1]) || 1; return [(b[0] - n[0]) / d, (b[1] - n[1]) / d, l, e[3]]; }, arms = router.edges.filter(e => e[0] === k || e[1] === k).map(dirOf); if (arms.length !== 3) return;
      const from = p.at(bs - 10), v = [from[0] - n[0], from[1] - n[1]], l = Math.hypot(...v) || 1, mine = arms.slice().sort((a, b) => (b[0] * v[0] + b[1] * v[1]) - (a[0] * v[0] + a[1] * v[1]))[0], rest = arms.filter(a => a !== mine); void l; // turning right out of a road that runs on: wait for whatever comes the other way
      { const to = p.at(bs + 10), u = [to[0] - n[0], to[1] - n[1]], out_ = rest.slice().sort((a, b) => (b[0] * u[0] + b[1] * u[1]) - (a[0] * u[0] + a[1] * u[1]))[0], opp = rest.find(a => a !== out_); if (opp[0] * mine[0] + opp[1] * mine[1] < -0.6 && mine[1] * out_[0] - mine[0] * out_[1] < -0.3) { out.push({ s: bs - 3.5, x: n[0], z: n[1], near: 5, far: opp[3] > 7.4 ? 70 : 38, gap: opp[3] > 7.4 ? 5.5 : 4, skip: (x, z) => { let d = 99; for (let i = 0; i + 1 < opp[2].length && i < 12; i++) d = Math.min(d, distToSegment(x, z, ...opp[2][i], ...opp[2][i + 1])); return d > 3.6; } }); return; } }
      if (rest[0][0] * rest[1][0] + rest[0][1] * rest[1][1] > -0.6 || rest.some(a => a[0] * mine[0] + a[1] * mine[1] < -0.8)) return; // only where the other two are one road running past
      const w = Math.max(...rest.map(a => a[3])), at = bs - w / 2 - 0.6, big = w > 7.4; out.push({ s: at, x: n[0], z: n[1], near: 6.5, far: big ? 75 : 40, gap: big ? 6 : 4.5, skip: (x, z) => { let d = 99; for (let i = 0; i + 1 < mine[2].length && i < 12; i++) d = Math.min(d, distToSegment(x, z, ...mine[2][i], ...mine[2][i + 1])); return d < 2.9 && Math.hypot(x - n[0], z - n[1]) > w / 2 + 0.5; } }); }); return out; }
  const trip = (cat, name) => { const id = cat + ':' + name; if (paths[id] === undefined) { try { const p = makePath(router, a30, TRIPS[cat][name].map(q => router.nodes.find(n => Math.hypot(n[0] - q[0], n[1] - q[1]) < 3) || q), { wb: 2.9, lat: 1.5, cruise: cat === 'campus' ? 6.7 : 8.6, fast: 11.5, grid, half: 1.25, junction, road: (x, z) => lc.at(x, z) === 3, body: 0.95 }); paths[id] = { path: p, lights: junction.lightsOn(p), key: id, gives: giveWays(p).concat(sideRoads(p)) }; } catch (e) { console.warn('traffic:', id, e.message); paths[id] = null; } } return paths[id]; };
  const known = cat => Object.keys(TRIPS[cat]).map(n => paths[cat + ':' + n]).filter(Boolean);
  const choose = (cat, van) => { if (cat === 'main') return pick(); const l = known(cat).filter(p => !van || !/Prune Hill/.test(p.key)); // no vans on the narrow lane
    if (cat === 'campus' && (!l.length || rnd() < 0.35)) return campus('NEW'[(rnd() * 3) | 0]); return l.length ? l[(rnd() * l.length) | 0] : null; };
  // the fleet: each vehicle belongs to one of the three groups; the order in which they appear follows the density
  const cap = n => phone ? Math.ceil(n * 0.4) : n, KINDS = { main: ['patrol', 'saloon', 'hatch', 'suv', 'hatch', 'van', 'saloon', 'suv', 'patrol', 'hatch', 'van', 'taxi'], street: ['hatch', 'suv', 'patrol', 'van', 'hatch', 'saloon', 'suv'], campus: ['van', 'hatch', 'taxi', 'saloon', 'suv', 'van', 'patrol'] };
  const list = CATS.flatMap(c => Array.from({ length: cap(DENSITY.high[c]) }, (_, i) => ({ cat: c, order: i, kind: KINDS[c][i % KINDS[c].length] }))), sets = {}; for (const k of new Set(list.map(q => q.kind))) sets[k] = Object.assign(buildTrafficCars(k, list.filter(q => q.kind === k).length, scene), { used: 0 });
  const vehicles = [], stats = { trips: 0, redRuns: 0 }; let level = 'normal', want = {}, clock = 12;
  const make = (model, i, o) => { const a = new Agent('car ' + i, model, move('EW').path, terrain, 20 + i); Object.assign(a, o); a.wants = 0.92 + rnd() * 0.16; a.mode = 'away'; a.wait = 0; a.reach = 0; a.model.root.visible = false; vehicles.push(a); return a; };
  // route 8: one bus each way. Slough to Heathrow comes down St Jude's Road and turns left; Heathrow to Slough comes up the hill and turns right
  const S = env.furniture.bus, stopAt = (name, x) => S.find(s => s[3] === name && Math.abs(s[0] - x) < 6), CD = 'Chestnut Drive', RH = 'Royal Holloway College';
  const lines = [{ to: 'Heathrow T5', key: 'NE', at: [[stopAt(RH, -305), RH], [stopAt(CD, 48), CD]] }, { to: 'Slough', key: 'EN', at: [[stopAt(CD, -13), CD], [stopAt(RH, -215), RH]] }];
  const buses = lines.map((l, i) => {
    const raw = [...IN[l.key[0]], ...junction.through[l.key].pts, ...OUT[l.key[1]]], opt = { fixed: lift(raw), wb: BUS8.axles[0] - BUS8.axles[1], lat: 1.05, cruise: 10, fast: 12, body: BUS8.W / 2 }; let p = makePath(router, a30, null, opt);
    const pull = l.at.map(([o]) => { const s = p.nearest(o[0], o[1]), [x0, z0] = p.at(s); let m = 9; for (let u = -11; u <= 3; u += 1) { const [x, z, h] = p.at(s + u); let d = 0; while (d < 6 && lc.at(x + Math.cos(h) * d, z - Math.sin(h) * d) === 3) d += 0.1; m = Math.min(m, d); } return [x0, z0, clamp(m - BUS8.W / 2 - 0.3, -0.5, 2.6), s]; }); p = makePath(router, a30, null, { ...opt, pull });
    const m = buildBus8('8', l.to); scene.add(m.root); const a = make(m, i, { cat: 'bus', order: 0 }); a.r = { path: p, lights: junction.lightsOn(p), key: 'route 8 to ' + l.to, gives: giveWays(p) }; a.to = l.to; a.stops = l.at.map(([o, name]) => ({ name, x: o[0], z: o[1], s: p.nearest(o[0], o[1]) + BUS8.axles[0] - BUS8.door })); a.next = 0; a.dwell = 0; a.log = []; a.isBus = true; return a; });
  list.forEach((q, i) => make(sets[q.kind].cars[sets[q.kind].used++], i + 2, q));
  function assign(a, r, s) { a.path = r.path; a.lights = r.lights; a.gives = r.gives || (r.gives = giveWays(r.path)); a.key = r.key; a.s = s; a.v = Math.min(8, r.path.at(s)[3]); a.ghost = a.held = 0; a.pose(); a.mode = 'drive'; a.model.shown = true; a.model.root.visible = true; if (a.isBus) { a.next = a.stops.findIndex(q => q.s > s + 6); if (a.next < 0) a.next = 9; a.dwell = 0; a.model.doors(0); } }
  const clearAt = (x, z, others, d) => !others.some(o => o.mode !== 'away' && Math.hypot(o.x - x, o.z - z) < d);
  const quota = () => { for (const c of CATS) want[c] = Math.round(cap(DENSITY[level][c]) * Math.min(1.2, share(c, clock)) * (level === 'high' ? 1 / 1.2 : 1)); want.bus = clock > 5 && clock < 23.5 ? 1 : 0; };
  function density(n) { level = n; quota(); }
  density('normal');
  for (const a of vehicles) { if (a.order >= want[a.cat]) continue; for (let t = 0; t < 30; t++) { const r = a.isBus ? a.r : a.cat === 'street' ? null : a.cat === 'campus' ? campus('E') : pick(); if (!r) break; const s = rnd() * r.path.L * 0.95, [x, z] = r.path.at(s); if (Math.hypot(x - J.centre[0], z - J.centre[1]) < 45 || Math.hypot(x + 252, z + 100) < 40) continue; if (clearAt(x, z, vehicles, 18)) { assign(a, r, s); break; } } } // already under way when the scene opens
  // the remaining journeys are worked out one at a time after loading, so that no frame waits for one
  const later = [...WEIGHT.flatMap(([k]) => k === 'campus' ? [...'NEW'].map(b => () => campus(b)) : [() => move(k)]), ...['campus', 'street'].flatMap(c => Object.keys(TRIPS[c]).map(n => () => trip(c, n)))];
  const prepare = () => { if (!later.length) return false; const r = later.pop()(); if (r) { r.gives = r.gives || giveWays(r.path); if (/^(street|campus):/.test(r.key)) for (const a of vehicles) if (a.mode === 'away' && r.key.startsWith(a.cat) && a.order < want[a.cat] && !(a.kind === 'van' && /Prune/.test(r.key)) && rnd() < 0.5) { const s = rnd() * r.path.L * 0.9, [x, z] = r.path.at(s), c = prepare.camera; if (Math.hypot(x - J.centre[0], z - J.centre[1]) > 60 && (!c || Math.hypot(c.position.x - x, c.position.z - z) > 90) && clearAt(x, z, vehicles.concat(prepare.others || []), 20)) assign(a, r, s); } } return later.length > 0; };
  const round = roundabouts(router); let first = true;
  function step(dt, others) {
    if (first) { first = false; for (const a of vehicles) if (a.mode === 'drive' && others.some(o => o.prio !== undefined && Math.hypot(o.x - a.x, o.z - a.z) < 18)) { a.mode = 'away'; a.model.shown = false; a.model.root.visible = false; } }
    prepare.others = others;
    const all = others.concat(vehicles.filter(a => a.mode !== 'away')), foot = junction.walkers().map(onFoot), world = all.concat(foot);
    for (const a of vehicles) {
      if (a.mode === 'away') { if (a.order >= want[a.cat]) continue; a.wait -= dt; if (a.wait > 0) continue; const r = a.isBus ? a.r : choose(a.cat, a.kind === 'van'); if (!r) { a.wait = 2; continue; } const [x, z] = r.path.at(0); if (clearAt(x, z, all, 26)) { assign(a, r, 0); all.push(a); } else a.wait = 1 + rnd() * 2; continue; }
      const cap = a.path.at(a.s)[3] * a.wants, look = clamp(12 + a.v * 2.2, 16, 42), clear = Math.min(a.clearAhead(world, look), a.cat === 'campus' || a.cat === 'street' ? round(a) + 2 : 99), was = a.s; let v = Math.min(cap, a.atLights(), a.atGiveWays(all), Math.sqrt(2 * 1.9 * Math.max(0, clear - 2.2)));
      if (a.isBus) { const st = a.stops[a.next], end = st ? st.s - a.s : 1e9; v = Math.min(v, Math.sqrt(2 * 1.1 * Math.max(0, end - 0.03))); // draw in, open the doors, wait, close them, go on
        if (st && end < 0.4 && a.v < 0.45) { a.v = 0; a.dwell += dt; v = 0; a.boarding = true; a.sigStill = a.dwell > 12 ? -1 : 1; a.model.doors(a.dwell < 1.5 ? a.dwell / 1.5 : a.dwell > 13 ? Math.max(0, 1 - (a.dwell - 13) / 1.5) : 1); if (a.dwell > 15) { a.log.push(st.name); a.next++; a.dwell = 0; a.boarding = false; a.sigStill = 0; } } a.drive(dt, v, 0.95, 2.8); } else a.drive(dt, v, 1.7, 4.2); a.model.spin = a.wheel; a.model.steer = Math.atan(a.wb * a.path.at(a.s)[4]);
      for (const l of a.lights) if (was + a.len / 2 - a.fa < l.s && a.s + a.len / 2 - a.fa >= l.s) { const c = l.state(); if (c === 'red' || c === 'ready') stats.redRuns++; }
      // two vehicles each waiting for the other: let one through after a while
      if (a.v < 0.1 && !a.red && a.blocked && a.blocked.prio !== undefined && a.blocked.v < 0.1 && !a.blocked.red && !a.blocked.boarding && a.blocked.mode !== 'board' && (a.blocked.blocked === a || a.blocked.zoneWait === a)) a.held += dt; else if (a.v < 0.1 && !a.red && !a.yielding && a.blocked && a.blocked.prio !== undefined && a.blocked.v < 0.1 && !a.blocked.boarding && a.blocked.mode !== 'board' && Math.cos(a.blocked.h - a.h) < 0.5) a.held += dt * 0.4; /* somebody stands across the lane and cannot move on */ else if (a.v < 0.1 && !a.red && !a.boarding && a.blocked && a.blocked.heldBy === a && Math.abs(a.blocked.v) < 0.1) a.held += dt; /* the visitor's car, driving itself, stands half beside us where two ways join, and waits for us as well */ else if (a.v < 0.1 && !a.red && !a.yielding && !a.boarding && a.blocked && a.blocked.autopilot && a.blocked.v < 0.1 && a.blocked.v > -0.1 && Math.cos(a.blocked.h - a.h) < 0.3) a.held += dt * 0.5; /* and the visitor's car, driving itself, is waiting for us */ else a.held = 0; if (a.held > 6 && (a.blocked.blocked !== a || a.prio < a.blocked.prio)) { a.held = 0; a.ghost = 4; a.ghostOf = a.blocked; a.ghosts = (a.ghosts || 0) + 1; } a.ghost = Math.max(0, a.ghost - dt);
      if (a.s >= a.path.L - 1.5) { a.mode = 'away'; a.wait = a.isBus ? 75 + rnd() * 30 : rnd() * 6; a.model.shown = false; a.model.root.visible = false; stats.trips++; }
    }
  }
  function update(dt, car, camera, others = []) { let t = Math.min(dt, 0.25); while (t > 1e-5) { const h = Math.min(t, 0.05); step(h, [car, ...others.filter(o => o.mode !== 'away')]); t -= h; } if (camera) show(camera); }
  function show(camera) { prepare.camera = camera; const R = phone ? 260 : 560; for (const s of Object.values(sets)) s.sync(camera, R); for (const b of buses.map(a => a.model)) b.root.visible = b.shown && camera.position.distanceTo(b.root.position) < R && (camera.position.y - b.root.position.y > 6 || camera.position.distanceTo(b.root.position) > 9); }
  // what the information panel says about the two buses
  const busStatus = () => buses.map(a => { const st = a.stops[a.next]; return { to: a.to, text: a.mode === 'away' ? 'Off the map' : a.boarding ? 'At ' + st.name : st ? 'Next stop: ' + st.name + ', ' + Math.max(0, Math.round((st.s - a.s) / 10) * 10) + ' m' : 'Leaving towards ' + a.to, away: a.mode === 'away' }; });
  return { vehicles, buses, busStatus, prepare, update, step, show, density, stats, paths, move, campus, sideRoads, trip, choose, get want() { return want; }, setHour: h => { clock = h; quota(); }, get level() { return level; }, setNight: n => { Object.values(sets).forEach(s => s.setNight(n)); buses.forEach(a => a.model.setNight(n)); } };
}

// pedestrians: random walks along the footpath graph extracted from the campus map.
// Their bodies come from crowd.js.
export function buildWalkers(data, scene, terrain, n, grid = null, open = [], road = null) {
  const P = data.paths, adj = P.nodes.map(() => []);
  // mapped paths that go through a building or a wall are left out: no inside is modelled. `open`: the footbridge, the underpass and the pedestrian gate
  const shut = P.edges.map(e => { if (!grid || open.includes(e[6])) return false; let m = 0; for (let i = 1; i < e[4].length; i++) { const [a, b] = [e[4][i - 1], e[4][i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 0.25) if (grid.isSolid(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, true) || (grid.taken && grid.taken(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L))) m++; } return m > 2; });
  P.edges.forEach((e, i) => { if (e[2] > 0.3 && !shut[i]) { adj[e[0]].push(i); adj[e[1]].push(i); } });
  const rnd = mulberry32(99), walkers = [];
  const usable = P.edges.map((e, i) => i).filter(i => P.edges[i][2] > 8 && !shut[i]);
  for (let k = 0; k < n && usable.length; k++) {
    const hasBag = rnd() < 0.6;
    const ei = usable[(rnd() * usable.length) | 0];
    walkers.push({ edge: ei, t: rnd(), dir: rnd() < 0.5 ? 1 : -1, sp: 1.1 + rnd() * 0.4, ph: rnd() * 6, off: (rnd() - 0.5) * 1.2, hasBag, x: 0, z: 0, h: 0, scale: 0.93 + ((k * 37) % 13) / 100 });
  }
  const dress = mulberry32(4711), crowd = new T.Group(); crowd.name = 'walkers'; scene.add(crowd); const body = buildCrowd(crowd, walkers.map(() => looks(dress)), { name: 'walkers', phone: n < 20 }).M;
  const pointOn = (pts, s) => {
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); if (acc + l >= s) { const f = (s - acc) / (l || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])]; } acc += l; }
    const a = pts[pts.length - 2], b = pts[pts.length - 1]; return [b[0], b[1], Math.atan2(b[0] - a[0], b[1] - a[1])];
  };
  const O = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), S1 = new T.Vector3(), g = {}, none = new T.Matrix4().makeScale(0, 0, 0), one = new T.Matrix4(); walkers.forEach((w, k) => body.bag.setMatrixAt(k, w.hasBag ? one : none));
  // nobody steps into the road in front of a vehicle, and vehicles stop for whoever is already crossing (onRoad)
  const coming = crossing;
  function update(dt, cars = [], movers = cars) {
    walkers.forEach((w, k) => {
      if (road && cars.length && !w.road) { const e0 = P.edges[w.edge], q = pointOn(e0[4], clamp(w.t + w.dir * 1.1 / e0[2], 0, 1) * e0[2]); w.hold = road(q[0], q[1]) && coming(q[0], q[1], cars); if (w.hold) w.ph -= dt * w.sp * 4.4; } else { // already in the road: nobody walks into the side of a car that stands or creeps there; if it does not move off, one goes round it
        w.hold = false; if (w.road && cars.length) { const s = Math.sin(w.h) * 0.8, c = Math.cos(w.h) * 0.8; if (cars.some(q => { if (q.mode === 'away') return false; const dx = w.x + s - q.x, dz = w.z + c - q.z; if (dx * dx + dz * dz > 50) return false; const S = Math.sin(q.h), C = Math.cos(q.h), X = w.x - q.x, Z = w.z - q.z; if (Math.abs(X * S + Z * C) < q.len / 2 && Math.abs(X * C - Z * S) < q.wid / 2) return false; /* somebody who is already against it walks clear of it: to stand there would hold both up for ever */ return Math.abs(dx * S + dz * C) < q.len / 2 + 0.3 && Math.abs(dx * C - dz * S) < q.wid / 2 + 0.3; })) { w.hold = true; w.patience = (w.patience || 0) + dt; w.ph -= dt * w.sp * 4.4; if (w.patience > 4 + (k % 5) * 0.6) { w.dir = -w.dir; w.h += Math.PI; w.patience = 0; w.turned = (w.turned || 0) + 1; } /* it does not move off: turn back, never through it */ } } else if (!w.road) w.patience = 0; }
      const e = P.edges[w.edge], Ln = e[2];
      const wait = w.fright > 0.5 && !w.road; if (wait) w.ph -= dt * w.sp * 4.4; if (!w.hold && !wait) w.t += w.dir * w.sp * dt / Ln; w.ph += dt * w.sp * 4.4;
      if (w.t > 1 || w.t < 0) {
        const node = w.t > 1 ? e[1] : e[0], opts = adj[node].filter(i => i !== w.edge);
        const ni = opts.length ? opts[(Math.random() * opts.length) | 0] : w.edge;
        const ne = P.edges[ni]; w.edge = ni; w.dir = ne[0] === node ? 1 : -1; w.t = w.dir > 0 ? 0 : 1;
      }
      const Ed = P.edges[w.edge], [x, z, h] = pointOn(Ed[4], clamp(w.t, 0, 1) * Ed[2]), hh = w.dir > 0 ? h : h + Math.PI;
      w.x = x + Math.cos(hh) * w.off; w.z = z - Math.sin(hh) * w.off; w.h = hh; w.road = road ? road(w.x, w.z) : false; if (movers.length) { notice(w, dt, movers, (X, Z) => !grid || !grid.isSolid(X, Z)); w.x += w.sx; w.z += w.sz; }
      if (w.face !== undefined && body.lazy(k)) return;
      if (w.face === undefined) { w.face = hh; w.go = 1; } let dh = hh - w.face; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); w.face += dh * Math.min(1, dt * 7); w.go += ((w.hold || wait ? 0 : 1) - w.go) * Math.min(1, dt * 6); // the body turns smoothly and comes to a stand
      const a = stride(w.ph, w.go, 0, g), y = terrain.surface(w.x, w.z, Ed); O.compose(V.set(w.x, y, w.z), Q.setFromEuler(E.set(0, w.face, 0)), S1.setScalar(w.scale));
      placeWalker(body, k, O, { hip: hipHeight(a) - 0.004, lean: 0.03 * w.go, twist: a.twist, sway: a.sway, nod: 0.05, turn: w.hold ? Math.sin(w.t * 40 + k + performance.now() / 900) * 0.5 : (w.glance || 0) + Math.sin(w.ph * 0.13 + k) * 0.15, thigh: [-a.thigh[0], -a.thigh[1]], knee: a.knee, foot: [a.thigh[0] - a.knee[0] - a.foot[0], a.thigh[1] - a.knee[1] - a.foot[1]], arm: [-a.arm[0], -a.arm[1]], elbow: a.elbow });
    });
  }
  return { walkers, update, onRoad: () => walkers.filter(w => w.road) };
}

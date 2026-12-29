// People on campus. They come out of one mapped entrance, walk along the mapped footpaths to another and go in; alone, in pairs or in threes. Others sit on benches or stand and talk.
// Real: the footpaths, the entrances and the marked crossings (OpenStreetMap; see PHASE5_EVIDENCE.md). Invented: who walks where, how many, and the places where people stand.
// Roads: only at a mapped crossing, or straight over a campus road where a mapped footpath meets it. Never along a road, and over the A30 only at the signals (junction.js).
import { clamp, mulberry32, distToSegment } from './util.js';
import { buildFigures } from './figures.js';
import { CLS } from './ground.js';

export function buildPeople(data, env, scene, terrain, { lc, grid, phone = false }) {
  const rnd = mulberry32(2026), P = data.paths, a30 = data.routes.A30, onA30 = (x, z) => { for (let i = 1; i < a30.length; i++) if (distToSegment(x, z, ...a30[i - 1], ...a30[i]) < 10) return true; return false; };
  const marks = env.crossings.map(c => [c[0], c[1], c[4]]).concat(env.osm_crossings || []), markNear = (x, z) => { let b = null, d = 6.5; for (const c of marks) { const q = Math.hypot(c[0] - x, c[1] - z); if (q < d) { d = q; b = c; } } return b; };
  // ---------------------------------------------------------------- the walking network: every mapped path in short steps, without the stretches that nobody should walk
  const N = [], L = [], byKey = new Map(), node = (x, z, key) => { if (key !== undefined && byKey.has(key)) return byKey.get(key); const i = N.push([x, z]) - 1; L.push([]); if (key !== undefined) byKey.set(key, i); return i; }, link = (a, b, r) => { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); L[a].push([b, d, r]); L[b].push([a, d, r]); };
  const stats = { edges: 0, dropped: 0, marked: 0, plain: 0 };
  for (const e of P.edges) {
    const q = []; for (let i = 1; i < e[4].length; i++) { const [a, b] = [e[4][i - 1], e[4][i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let k = i > 1 ? 1 : 0; k <= n; k++) q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const road = q.map(([x, z]) => lc.at(x, z) === CLS.ROAD), kind = new Array(q.length).fill(null); let ok = true, wall = 0; stats.edges++;
    for (const [x, z] of q) if (grid.isSolid(x, z)) wall += 0.5;
    for (let i = 0; i < q.length; i++) if (road[i]) { let j = i; while (j + 1 < q.length && road[j + 1]) j++; const m = q[(i + j) >> 1], len = (j - i) * 0.5, c = markNear(...m); let k = null; if (len < 1) k = 'edge'; else if (c && c[2] === 'signals') k = null; else if (onA30(...m)) k = null; else if (c && len < 16) k = 'marked'; else if (len <= 9) k = 'plain'; if (!k) { ok = false; break; } if (k !== 'edge') { stats[k]++; for (let u = i; u <= j; u++) kind[u] = k; } i = j; }
    if (!ok || wall > 1.5) { stats.dropped++; continue; }
    let prev = node(q[0][0], q[0][1], e[0]); for (let i = 1; i < q.length; i += 1) { if (i < q.length - 1 && i % 5 && kind[i] === kind[i - 1]) continue; const cur = i === q.length - 1 ? node(q[i][0], q[i][1], e[1]) : node(...q[i]); link(prev, cur, kind[i] || kind[i - 1]); prev = cur; }
  }
  // the largest connected part
  const part = new Int32Array(N.length).fill(-1); let main = 0, size = 0; for (let i = 0, c = 0; i < N.length; i++) if (part[i] < 0) { let n = 0; const st = [i]; part[i] = c; while (st.length) { const u = st.pop(); n++; for (const [v] of L[u]) if (part[v] < 0) { part[v] = c; st.push(v); } } if (n > size) { size = n; main = c; } c++; }
  // entrances: joined to the nearest point of the network that can be reached in a straight line over open ground
  const doors = []; for (const [x, z, kind, wc] of env.entrances || []) {
    let best = null; for (let i = 0; i < N.length; i++) { if (part[i] !== main) continue; const d = Math.hypot(N[i][0] - x, N[i][1] - z); if (d > 16 || (best && d >= best.d)) continue; let ok = true; for (let u = 1.2; u < d; u += 0.4) { const X = x + (N[i][0] - x) * u / d, Z = z + (N[i][1] - z) * u / d; if (grid.isSolid(X, Z) || lc.at(X, Z) === CLS.ROAD) { ok = false; break; } } if (ok) best = { i, d }; }
    if (best) { const n = node(x, z); link(n, best.i, null); doors.push({ x, z, n, kind, wc, w: kind === 'main' ? 3 : 1 }); }
  }
  const W = doors.reduce((s, d) => s + d.w, 0), anyDoor = () => { let r = rnd() * W; for (const d of doors) if ((r -= d.w) < 0) return d; return doors[0]; };
  function route(a, b) { // A* with a binary heap
    const D = new Float64Array(N.length).fill(1e9), F = new Int32Array(N.length).fill(-1), R = new Array(N.length), h = [[0, a]], done = new Uint8Array(N.length), far = v => Math.hypot(N[v][0] - N[b][0], N[v][1] - N[b][1]); D[a] = 0;
    const push = x => { let i = h.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, pop = () => { const t = h[0], x = h.pop(); if (h.length) { h[0] = x; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[i][0] <= h[c][0]) break; [h[c], h[i]] = [h[i], h[c]]; i = c; } } return t; };
    while (h.length) { const u = pop()[1]; if (done[u]) continue; done[u] = 1; const d = D[u]; if (u === b) break; for (const [v, w, r] of L[u]) { const q = d + w * (r === 'plain' ? 1.6 : 1); if (q < D[v]) { D[v] = q; F[v] = u; R[v] = r; push([q + far(v), v]); } } } if (D[b] > 1e8) return null;
    const out = []; for (let u = b; u !== a; u = F[u]) out.push([N[u], R[u]]); out.push([N[a], null]); return out.reverse();
  }
  // a walk: points every half metre with rounded corners, and where it crosses a road
  function journey(A, B) {
    const r = route(A.n, B.n); if (!r || r.length < 3) return null; const p0 = r[0][0], p1 = r[1][0], e0 = r[r.length - 1][0], e1 = r[r.length - 2][0], out = (a, b, m) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / d * m, a[1] + (a[1] - b[1]) / d * m]; };
    const raw = [[out(p0, p1, 1.3), null], ...r, [out(e0, e1, 1.3), null]], q = [], k = []; for (let i = 1; i < raw.length; i++) { const a = raw[i - 1][0], b = raw[i][0], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let j = 0; j < n; j++) { q.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); k.push(raw[i][1]); } } if (q.length < 70 || q.length > 1100) return null;
    const s = q.map((_, i) => { let x = 0, z = 0, w = 0; for (let j = Math.max(0, i - 3); j <= Math.min(q.length - 1, i + 3); j++) { x += q[j][0]; z += q[j][1]; w++; } const c = [x / w, z / w], bad = p => grid.isSolid(...p) || (!k[i] && lc.at(...p) === CLS.ROAD); return i < 4 || i > q.length - 5 || bad(c) ? q[i] : c; }), cross = [];
    // a path drawn along a kerb or a wall: keep to the side where there is room
    for (let i = 4; i < s.length - 4; i++) { const bad = (x, z) => grid.isSolid(x, z) || (!k[i] && lc.at(x, z) === CLS.ROAD), [x, z] = s[i], dx = s[i + 1][0] - s[i - 1][0], dz = s[i + 1][1] - s[i - 1][1], l = Math.hypot(dx, dz) || 1; if (!bad(x, z) && !bad(x + dz / l * 0.35, z - dx / l * 0.35) && !bad(x - dz / l * 0.35, z + dx / l * 0.35)) continue; for (let d = 0.3; d < 2.2; d += 0.3) { const f = [d, -d].find(o => !bad(x + dz / l * o, z - dx / l * o) && !bad(x + dz / l * (o + Math.sign(o) * 0.35), z - dx / l * (o + Math.sign(o) * 0.35))); if (f !== undefined) { s[i] = [x + dz / l * f, z - dx / l * f]; break; } } }
    for (let i = 0; i < k.length; i++) if (k[i]) { let j = i; while (j + 1 < k.length && k[j + 1]) j++; let a = i, b = j; while (a > 1 && lc.at(...s[a]) === CLS.ROAD) a--; while (b < s.length - 2 && lc.at(...s[b]) === CLS.ROAD) b++; cross.push({ a: a * 0.5 - 0.2, b: b * 0.5 + 0.2, kind: k[i] }); i = b; } return { p: s, L: (s.length - 1) * 0.5, cross, A, B };
  }
  const at = (w, s) => { const u = clamp(s / 0.5, 0, w.p.length - 1.001), i = u | 0, f = u - i, a = w.p[i], b = w.p[i + 1], c = w.p[Math.min(w.p.length - 1, i + 3)], d = w.p[Math.max(0, i - 2)], dx = c[0] - d[0], dz = c[1] - d[1], l = Math.hypot(dx, dz) || 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, dx / l, dz / l]; };

  // ---------------------------------------------------------------- who is about
  const PARTIES = phone ? 14 : 40, SIT = phone ? 5 : 14, TALK = phone ? 2 : 6, sizes = Array.from({ length: PARTIES }, () => { const r = rnd(); return r < 0.52 ? 1 : r < 0.84 ? 2 : 3; });
  const benches = env.furniture.benches.filter(([x, z]) => lc.at(x, z) !== CLS.ROAD), seats = []; for (let t = 0; t < 200 && seats.length < SIT; t++) { const b = benches[(rnd() * benches.length) | 0], o = (rnd() < 0.5 ? -1 : 1) * 0.38; if (b && !seats.some(s => s.b === b && s.o === o)) seats.push({ b, o }); }
  // small groups standing on paving or grass near the places where people meet, clear of every path, road and wall
  const hubs = ['library', 'union', 'hub', 'academic'].map(id => data.places.find(p => p.id === id)).filter(Boolean), talk = [], free = (x, z, r) => { for (let a = 0; a < 6.28; a += 0.52) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, c = lc.at(X, Z); if (c === CLS.ROAD || grid.isSolid(X, Z) || (c !== CLS.PAVING && c !== CLS.LAWN && c !== CLS.PATH)) return false; } return !P.edges.some(e => e[4].some((p, i) => i && distToSegment(x, z, ...e[4][i - 1], ...p) < r + 0.5)); };
  for (let t = 0; t < 1500 && talk.length < TALK; t++) { const h = hubs[(rnd() * hubs.length) | 0], a = rnd() * 6.28, d = 8 + rnd() * 48, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d; if (free(x, z, 1.7) && !talk.some(q => Math.hypot(q.x - x, q.z - z) < 12)) talk.push({ x, z, n: 2 + ((rnd() * 3) | 0), a: rnd() * 6.28 }); }
  const walkers = sizes.reduce((a, b) => a + b, 0), total = walkers + seats.length + talk.reduce((s, q) => s + q.n, 0), fig = buildFigures(scene, total, 88, 'people'), all = fig.people; let n = 0;
  const parties = sizes.map((c, i) => { const v = 1.15 + rnd() * 0.3, m = all.slice(n, n + c); n += c; m.forEach((p, j) => { p.lat = c === 1 ? 0 : (j - (c - 1) / 2) * 0.72; p.back = c === 3 && j === 1 ? 0.5 : j * 0.12; p.kind = 'walk'; p.y = -60; }); return { i, m, v, now: 0, w: null, s: 0, t: rnd() * 30, wait: 0, side: 0, shift: 0, stuck: 0 }; });
  seats.forEach(({ b: [x, z, ry], o }) => { const p = all[n++], c = Math.cos(ry), s = Math.sin(ry); p.x = x + c * o; p.z = z - s * o; p.h = ry; p.y = terrain.surface(x, z) - 0.06; p.sit = 1; p.kind = 'sit'; p.bag = false; });
  talk.forEach(q => { for (let j = 0; j < q.n; j++) { const p = all[n++], a = q.a + j / q.n * 6.283; p.x = q.x + Math.cos(a) * 0.72; p.z = q.z + Math.sin(a) * 0.72; p.h0 = p.h = Math.atan2(q.x - p.x, q.z - p.z); p.y = terrain.surface(p.x, p.z); p.kind = 'talk'; } });
  const S = { stats, doors, parties, log: { trips: 0, crossed: 0, marked: 0, waited: 0, blocked: 0 } }; let share = 1;
  const plan = g => { for (let t = 0; t < 5; t++) { const A = g.w && rnd() < 0.7 ? g.w.B : anyDoor(), B = anyDoor(); if (A === B || Math.hypot(A.x - B.x, A.z - B.z) < 30) continue; const w = journey(A, B); if (w) return w; } return null; };
  parties.forEach(g => { if (rnd() < 0.8) { g.w = plan(g); if (g.w) g.s = rnd() * (g.w.L - 4) + 2; if (g.w && g.w.cross.some(c => g.s > c.a - 1 && g.s < c.b + 2)) g.s = 1; } }); // most are already on their way when the scene opens

  // may the group step out? At a marked crossing drivers give way once somebody is there, so only a car too near to stop matters; elsewhere the road must be clear
  function clearRoad(g, c, cars) { const [x, z] = at(g.w, (c.a + c.b) / 2), need = (c.b - c.a) / 1.4 + 1.5; for (const v of cars) { if (v.mode === 'away') continue; const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz) - (v.len || 4.6) / 2, sp = Math.abs(v.v || 0); if (d > 70) continue; const to = (dx * Math.sin(v.h) + dz * Math.cos(v.h)) * Math.sign(v.v || 1) / (d + 2); if (d < (c.b - c.a) / 2 + 0.6) return false; if (sp < 0.3 || to < 0.35) continue; if (c.kind === 'marked' ? d < sp * sp / 3.6 + sp * 0.7 + 3 : d / sp < need) return false; } return true; }
  const inCar = (x, z, r, cars) => cars.some(v => { if (v.mode === 'away') return false; const dx = x - v.x, dz = z - v.z; if (dx * dx + dz * dz > 60) return false; const s = Math.sin(v.h), c = Math.cos(v.h); return Math.abs(dx * s + dz * c) < (v.len || 4.6) / 2 + r && Math.abs(dx * c - dz * s) < (v.wid || 1.9) / 2 + r; });
  let planned = 0;
  function step(dt, cars, others) {
    planned = 0;
    for (const g of parties) {
      if (!g.w || g.s >= g.w.L - 0.2) { // indoors for a while, then out again by the same door or another
        if (g.w && !g.done) { g.done = true; g.t = 6 + rnd() * 34; S.log.trips++; g.m.forEach(p => { p.y = -60; p.walk = 0; }); } g.t -= dt; if (g.t > 0 || planned || (g.i + 0.5) / parties.length > share) continue; planned = 1; const w = plan(g); if (!w) { g.t = 3; continue; } g.w = w; g.s = 0; g.done = false; g.road = null; g.shift = g.side = 0; }
      const w = g.w; let v = g.v, c = w.cross.find(q => g.s < q.b && g.s > q.a - 1.2);
      if (c && g.road !== c && g.s >= c.a - 0.55) { v = 0; g.wait += dt; if (g.wait > (c.kind === 'marked' ? 0.7 : 0.4) && clearRoad(g, c, cars)) { g.road = c; g.wait = 0; S.log.crossed++; if (c.kind === 'marked') S.log.marked++; } else S.log.waited += dt; }
      else if (g.road) { v = Math.max(v, 1.45); const tail = Math.max(...g.m.map(p => p.back)); if (g.s - tail > g.road.b) g.road = null; }
      // somebody or something in the way: slow down, then step round it
      const [hx, hz, ux, uz] = at(w, g.s + 0.9), lx = uz, lz = -ux; let stop = false; if (v > 0) { for (const p of g.m) if (inCar(hx + lx * (p.lat + g.shift), hz + lz * (p.lat + g.shift), 0.45, cars)) stop = true; }
      if (stop && !g.road) { v = 0; g.stuck += dt; S.log.blocked += dt; if (g.stuck > 2) { for (const d of [1.4, -1.4, 2.4, -2.4]) { const X = hx + lx * d, Z = hz + lz * d; if (!inCar(X, Z, 0.6, cars) && !grid.isSolid(X, Z) && lc.at(X, Z) !== CLS.ROAD) { g.side = d; break; } } } } else { g.stuck = Math.max(0, g.stuck - dt); if (!stop && g.side && !inCar(hx, hz, 1.2, cars)) g.side = 0; }
      if (v > 0 && !g.road) for (const o of parties) if (o !== g && o.w && !o.done) { const a = o.m[0], dx = a.x - g.m[0].x, dz = a.z - g.m[0].z, f = dx * ux + dz * uz, l = dx * lx + dz * lz; if (f > 0.1 && f < 1.4 && Math.abs(l - g.shift) < 0.6) { if (Math.sin(a.h) * ux + Math.cos(a.h) * uz > 0.3) v = Math.min(v, o.now * 0.98); else if (!g.side) g.side = l > g.shift ? -0.75 : 0.75; } }
      if (g.side && Math.abs(g.side) < 1 && rnd() < dt * 0.5) g.side = 0;
      g.shift += clamp(g.side - g.shift, -dt * 0.9, dt * 0.9); g.now += clamp(v - g.now, -dt * 5, dt * 3); if (v === 0 && g.now < 0.05) g.now = 0; g.s += g.now * dt;
      for (const p of g.m) { const s = g.s - p.back, [x, z, dx, dz] = at(w, Math.max(0, s)), edge = clamp(Math.min(s, w.L - g.s) / 3, 0, 1), o = p.lat * edge + g.shift * edge; let X = x + dz * o, Z = z - dx * o; if ((grid.isSolid(X, Z) || (!c && !g.road && lc.at(X, Z) === CLS.ROAD)) && edge === 1) { X = x; Z = z; p.tight = 0.6; } else if (p.tight > 0) p.tight -= dt; const f = p.y < -50 ? 1 : Math.min(1, dt * (p.tight > 0 ? 14 : 6)); p.x += (X - p.x) * f; p.z += (Z - p.z) * f; p.y = terrain.surface(p.x, p.z); const h = Math.atan2(dx, dz); let dh = h - p.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.h += dh * Math.min(1, dt * 6); p.walk = clamp(g.now / 1.0, 0, 1); p.ph += g.now * dt * 4.6; p.idle += dt; }
    }
    void others;
  }
  let time = 0;
  function update(dt, camera, cars = [], still = false) {
    if (!still) { time += dt; let t = Math.min(dt, 0.25); while (t > 1e-5) { const h = Math.min(t, 0.05); step(h, cars); t -= h; } for (const p of all) { if (p.kind === 'walk') continue; p.idle += dt; if (p.kind === 'talk') p.h = p.h0 + Math.sin(time * 0.4 + p.i) * 0.25; } }
    if (camera) fig.pose(camera, undefined, phone ? 90 : 170);
  }
  // for drivers: everyone on the carriageway, and the rest of the crossing in front of them, so that a car stops before the crossing and not in it
  function onRoad() { const o = []; for (const g of parties) if (g.road && g.w) { for (const p of g.m) o.push({ x: p.x, z: p.z, h: p.h, person: p }); for (let s = g.s + 0.8; s < g.road.b; s += 1.3) { const [x, z, dx, dz] = at(g.w, s); o.push({ x, z, h: Math.atan2(dx, dz) }); } } return o; }
  return { all, parties, state: S, update, step, onRoad, doors, route, journey, network: { N, L }, seats, talk, night: v => { share = 1 - 0.72 * v; }, group: fig.group };
}

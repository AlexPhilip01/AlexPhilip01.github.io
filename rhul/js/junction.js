// The signalled crossroads of Egham Hill, London Road, St Jude's Road and Bakeham Lane, and the signalled crossing on Egham Hill.
// Shape, lanes, islands, stop lines and crossings: tools/junction.py (mapped, then traced from an aerial photograph). The order and length of the
// signal phases are invented: no timing sheet is published. Each approach has its own phase, so no two streams that are let go can meet.
import { T, clamp, instanced, pointInRing } from './util.js';
import * as MT from './materials.js';
import { buildFigures } from './figures.js';

const cross = (a, b, c, d) => { // where segment ab crosses cd: how far along ab, or -1
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], k = rx * sz - rz * sx; if (Math.abs(k) < 1e-9) return -1; const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1; };
const PLAN = [['A', 15], ['B', 14], ['C', 11], ['D', 11], ['P', 7]], AMBER = 3, CLEAR = { A: 2, B: 2, C: 2, D: 2, P: 10 }, READY = 2;

export function buildJunction(env, scene, terrain, grid, { phone = false } = {}) {
  const J = env.junction, C = J.centre, group = new T.Group(); group.name = 'junction'; scene.add(group);
  // ---------------------------------------------------------------- controller: green, amber, all red (long enough to clear the crossing), red with amber, next
  const S = { k: 0, t: 0, phase: 'green', want: 0, cycles: 0 };
  const next = () => { let k = (S.k + 1) % PLAN.length; if (PLAN[k][0] === 'P' && !S.want) k = (k + 1) % PLAN.length; return k; };
  let cars = []; // the next light waits until the last vehicle has left the middle
  const inside = () => cars.some(a => a.v > 0.5 && !a.red && a.mode !== 'away' && Math.hypot(a.x - C[0], a.z - C[1]) < 27);
  function tick(dt) {
    S.t += dt; const [id, green] = PLAN[S.k];
    if (S.phase === 'green' && S.t >= green) { S.phase = 'amber'; S.t = 0; if (id === 'P') { S.phase = 'clear'; S.want = 0; } }
    else if (S.phase === 'amber' && S.t >= AMBER) { S.phase = 'clear'; S.t = 0; }
    else if (S.phase === 'clear' && S.t >= CLEAR[id] && (S.t > CLEAR[id] + 9 || !inside())) { S.to = next(); if (S.to <= S.k) S.cycles++; if (PLAN[S.to][0] === 'P') { S.k = S.to; S.phase = 'green'; } else S.phase = 'ready'; S.t = 0; }
    else if (S.phase === 'ready' && S.t >= READY) { S.k = S.to; S.phase = 'green'; S.t = 0; }
  }
  const state = id => S.phase === 'ready' && PLAN[S.to][0] === id ? 'ready' : PLAN[S.k][0] !== id ? 'red' : S.phase === 'green' ? 'green' : S.phase === 'amber' && id !== 'P' ? 'amber' : 'red';
  // the crossing on Egham Hill: green for traffic until somebody has waited long enough
  const X = { t: 0, phase: 'green', want: 0 }, xing = env.crossings.filter(c => c[4] === 'signals').find(c => Math.hypot(c[0] - C[0], c[1] - C[1]) > 100);
  function tickX(dt) { X.t += dt; const go = (p, t) => { if (X.t >= t) { X.phase = p; X.t = 0; } }; if (X.phase === 'green') { if (X.want && X.t > 22) go('amber', 0); } else if (X.phase === 'amber') go('allred', 3); else if (X.phase === 'allred') go('walk', 1.5); else if (X.phase === 'walk') { X.want = 0; go('clear', 6); } else if (X.phase === 'clear') go('ready', 8); else if (X.phase === 'ready') go('green', 2); }
  const stateX = () => X.phase === 'green' ? 'green' : X.phase === 'amber' ? 'amber' : X.phase === 'ready' ? 'ready' : 'red';

  // ---------------------------------------------------------------- lanes through the crossroads
  const bend = (a, b) => { // from the end of one lane to the start of another
    const p = a[a.length - 1], q = b[0], pa = a[a.length - 2], qb = b[1], dx = p[0] - pa[0], dz = p[1] - pa[1], ex = q[0] - qb[0], ez = q[1] - qb[1], k = dx * ez - dz * ex, D = Math.hypot(q[0] - p[0], q[1] - p[1]); let c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (Math.abs(k) > 1e-3) { const t = ((q[0] - p[0]) * ez - (q[1] - p[1]) * ex) / k, m = [p[0] + dx * t, p[1] + dz * t]; if (t > 0 && Math.hypot(m[0] - p[0], m[1] - p[1]) < D * 1.1) c = m; } const o = []; for (let i = 1; i < 10; i++) { const t = i / 10, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]]); } return o; };
  const through = {}; for (const [a, lane, b, stage] of J.moves) { const i = J.lanes_in[a][lane], o = J.lanes_out[b]; through[a + b] = { pts: [...i, ...bend(i, o), ...o], stage, lane }; }
  const armOf = ([x, z]) => { let best = null, bd = 1e9; for (const a of 'NESW') { const p = J.lanes_out[a][J.lanes_out[a].length - 1], d = Math.abs(Math.atan2(Math.sin(Math.atan2(x - C[0], z - C[1]) - Math.atan2(p[0] - C[0], p[1] - C[1])), Math.cos(Math.atan2(x - C[0], z - C[1]) - Math.atan2(p[0] - C[0], p[1] - C[1])))); if (d < bd) { bd = d; best = a; } } return best; };
  // any route over the crossroads is put into its proper lane there. Returns the points and a test for "in the junction lane"
  function reroute(pts) {
    const out = [], runs = []; let i = 0; const far = p => Math.hypot(p[0] - C[0], p[1] - C[1]), fine = [pts[0]]; for (let k = 1; k < pts.length; k++) { const [a, b] = [pts[k - 1], pts[k]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = far(a) < 90 || far(b) < 90 ? Math.max(1, Math.ceil(L / 2)) : 1; for (let j = 1; j <= n; j++) fine.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    while (i < fine.length) {
      if (far(fine[i]) > 46) { out.push(fine[i++]); continue; } let j = i, near = 99; while (j < fine.length && far(fine[j]) <= 46) near = Math.min(near, far(fine[j++]));
      const a = armOf(fine[i]), b = armOf(fine[j - 1]), m = far(fine[i]) > 17 && far(fine[j - 1]) > 17 && near < 16 && a !== b && through[a + b]; if (!m) { while (i < j) out.push(fine[i++]); continue; }
      if (!out.length) out.push(fine[i]); const last = out[out.length - 1]; let u = 0, bd = 1e9; m.pts.forEach((p, k) => { const d = Math.hypot(p[0] - last[0], p[1] - last[1]); if (d < bd && k < m.pts.length / 2) { bd = d; u = k; } }); let e = m.pts.length - 1; const q = fine[Math.min(j, fine.length - 1)]; bd = 1e9; m.pts.forEach((p, k) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd && k > m.pts.length / 2) { bd = d; e = k; } });
      const run = m.pts.slice(u, e + 1).filter((p, k, r) => (k > 2 || (p[0] - last[0]) * (r[Math.min(3, r.length - 1)][0] - last[0]) + (p[1] - last[1]) * (r[Math.min(3, r.length - 1)][1] - last[1]) > 4) && (k < r.length - 3 || Math.hypot(p[0] - q[0], p[1] - q[1]) > 2)); runs.push({ move: a + b, pts: run }); out.push(...run); i = j;
    }
    const lane = (x, z) => runs.some(r => far([x, z]) < 52 && r.pts.some((p, k) => k && Math.abs((p[0] + r.pts[k - 1][0]) / 2 - x) + Math.abs((p[1] + r.pts[k - 1][1]) / 2 - z) < 14)); return { pts: out, lane, runs };
  }
  // the stop lines that a path crosses, with the light that governs each: which phase depends on where the path leaves the crossroads
  const dirIn = Object.fromEntries(Object.entries(J.stop).map(([a, [p, q]]) => { const L = J.lanes_in[a][0], n = L.length; return [a, [L[n - 1][0] - L[n - 3][0], L[n - 1][1] - L[n - 3][1]]]; }));
  const stopX = xing ? (() => { const [x, z, a] = xing, dx = Math.sin(a), dz = Math.cos(a), nx = Math.cos(a), nz = -Math.sin(a); return [1, -1].map(s => ({ a: [x - dx * 4.2 * s + nx * 0.2 * s, z - dz * 4.2 * s + nz * 0.2 * s], b: [x - dx * 4.2 * s + nx * 5.5 * s, z - dz * 4.2 * s + nz * 5.5 * s], d: [dx * s, dz * s] })); })() : [];
  function lightsOn(path) {
    const out = [], P = path.pts, n = P.length, st = 0.5; const wide = ([p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return [[p[0] - dx / l * 1.5, p[1] - dz / l * 1.5], [q[0] + dx / l * 0.8, q[1] + dz / l * 0.8]]; };
    for (let i = 0; i + 1 < n; i++) {
      const a = P[i], b = P[i + 1], d = [b[0] - a[0], b[1] - a[1]];
      if (Math.hypot(a[0] - C[0], a[1] - C[1]) < 40) for (const [arm, seg] of Object.entries(J.stop)) { const w = wide(seg), t = cross(a, b, w[0], w[1]); if (t < 0 || d[0] * dirIn[arm][0] + d[1] * dirIn[arm][1] <= 0) continue; let k = i; while (k < i + 400 && Math.hypot(P[(k + 1) % n][0] - C[0], P[(k + 1) % n][1] - C[1]) < 40) k++; const m = through[arm + armOf(P[k % n])], stage = m ? m.stage : 'A'; out.push({ s: (i + t) * st, arm, stage, state: () => state(stage), x: a[0] + d[0] * t, z: a[1] + d[1] * t }); }
      for (const q of stopX) { const t = cross(a, b, q.a, q.b); if (t >= 0 && d[0] * q.d[0] + d[1] * q.d[1] > 0) out.push({ s: (i + t) * st, arm: 'X', stage: 'X', state: stateX, x: a[0] + d[0] * t, z: a[1] + d[1] * t }); }
    } return out;
  }

  // ---------------------------------------------------------------- paint and refuges
  const flat = new T.BoxGeometry(1, 0.016, 1), white = MT.std('junction:paint', { color: '#dfe0da', rough: 0.7 }); white.polygonOffset = true; white.polygonOffsetFactor = -3; white.polygonOffsetUnits = -6; const paint = [];
  const bar = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 3)), ry = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n; i++) { const x = a[0] + (b[0] - a[0]) * (i + 0.5) / n, z = a[1] + (b[1] - a[1]) * (i + 0.5) / n, y0 = terrain.surface(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n), y1 = terrain.surface(a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n); paint.push({ x, z, y: (y0 + y1) / 2 + 0.03, ry, rx: -Math.atan2(y1 - y0, L / n), sx: w, sz: L / n + 0.02 }); } };
  for (const p of J.hatch) { // hatched areas: outline and sloping bars, cut to the traced shape
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 3.2) bar(a, b, 0.12); }
    let A = p[0], B = p[1], m = 0; for (const a of p) for (const b of p) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > m) { m = d; A = a; B = b; } } const ux = (B[0] - A[0]) / m, uz = (B[1] - A[1]) / m, vx = uz * 0.8 + ux * 0.6, vz = -ux * 0.8 + uz * 0.6;
    for (let s = 1.5; s < m; s += 2.6) { const c = [A[0] + ux * s, A[1] + uz * s]; let lo = null, hi = null; for (let u = -5; u <= 5; u += 0.15) if (pointInRing(c[0] + vx * u, c[1] + vz * u, p)) { if (lo === null) lo = u; hi = u; } if (lo !== null && hi - lo > 0.5) bar([c[0] + vx * lo, c[1] + vz * lo], [c[0] + vx * hi, c[1] + vz * hi], 0.18); }
  }
  for (const [a, [p, q]] of Object.entries(J.stop)) { bar(p, q, 0.3); const n = J.advanced[a]; if (n) { const d = dirIn[a], l = Math.hypot(...d), m = -n / l; bar([p[0] + d[0] * m, p[1] + d[1] * m], [q[0] + d[0] * m, q[1] + d[1] * m], 0.2); } }
  const dash = (pts, on, gap, w) => { let s = 0; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = t => [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]; for (let u = (gap + on) - s; u < L; u += on + gap) if (u - on > -on * 0.5) bar(P(Math.max(0, u - on)), P(Math.min(L, u)), w); s = (s + L) % (on + gap); } };
  dash(J.dashes, 1, 1.1, 0.12); for (const a of ['E', 'W']) { const [l, r] = J.lanes_in[a].map(p => p.slice(0, 3)), at = (p, t) => { const k = Math.min(p.length - 2, Math.floor(t * (p.length - 1))), f = t * (p.length - 1) - k; return [p[k][0] + (p[k + 1][0] - p[k][0]) * f, p[k][1] + (p[k + 1][1] - p[k][1]) * f]; }; dash(Array.from({ length: 9 }, (_, i) => { const p = at(l, i / 9.5), q = at(r, i / 9.5); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }), 2, 2.6, 0.1); }
  const arrow = (p, d, kinds) => { const l = Math.hypot(...d), ux = d[0] / l, uz = d[1] / l, Q = (f, r) => [p[0] + ux * f - uz * r, p[1] + uz * f + ux * r]; bar(Q(-1.8, 0), Q(kinds.includes('A') ? 1.3 : 0.5, 0), 0.15); const tip = (a, b, c) => { bar(a, c, 0.17); bar(b, c, 0.17); }; if (kinds.includes('A')) tip(Q(0.9, -0.34), Q(0.9, 0.34), Q(1.9, 0)); for (const [k, s] of [['L', -1], ['R', 1]]) if (kinds.includes(k)) { bar(Q(0.4, 0), Q(0.8, s * 0.55), 0.15); tip(Q(0.35, s * 0.62), Q(1.15, s * 0.5), Q(0.9, s * 1.15)); } };
  for (const [a, k, kinds] of [['E', 0, 'AL'], ['E', 1, 'R'], ['W', 0, 'AL'], ['W', 1, 'R'], ['N', 0, 'ALR'], ['S', 0, 'ALR']]) { const L = J.lanes_in[a][k], [p, q] = J.stop[a]; for (const back of [9, 24]) { let best = null; for (let i = 0; i + 1 < L.length; i++) { const t = cross(L[i], L[i + 1], [p[0] * 1.3 - q[0] * 0.3, p[1] * 1.3 - q[1] * 0.3], [q[0] * 1.3 - p[0] * 0.3, q[1] * 1.3 - p[1] * 0.3]); if (t >= 0) best = [i, t]; } if (!best) continue; let left = back, i = best[0], pt = [L[i][0] + (L[i + 1][0] - L[i][0]) * best[1], L[i][1] + (L[i + 1][1] - L[i][1]) * best[1]]; while (i >= 0) { const d = Math.hypot(pt[0] - L[i][0], pt[1] - L[i][1]); if (d >= left) { const f = left / d; arrow([pt[0] + (L[i][0] - pt[0]) * f, pt[1] + (L[i][1] - pt[1]) * f], [pt[0] - L[i][0], pt[1] - L[i][1]], kinds); break; } left -= d; pt = L[i]; i--; } } }
  const marks = instanced(flat, white, paint, { shadow: false }); marks.name = 'junction:markings'; group.add(marks);
  { const pos = [], idx = []; for (const p of J.islands) { const n = p.length, b = pos.length / 3, ccw = T.ShapeUtils.area(p.map(([x, z]) => new T.Vector2(x, z))) > 0; for (const [x, z] of p) { const y = terrain.surface(x, z); pos.push(x, y + 0.13, z, x, y - 0.1, z); } for (const f of T.ShapeUtils.triangulateShape(p.map(([x, z]) => new T.Vector2(x, z)), [])) idx.push(b + f[0] * 2, b + (ccw ? f[2] : f[1]) * 2, b + (ccw ? f[1] : f[2]) * 2); for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = b + i * 2, B = b + j * 2; if (ccw) idx.push(A, B, A + 1, B, B + 1, A + 1); else idx.push(A, A + 1, B, B, A + 1, B + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const h = g.toNonIndexed(); h.computeVertexNormals(); const o = new T.Mesh(h, MT.std('junction:refuge', { color: '#5f5d57', rough: 0.92, side: T.DoubleSide })); o.receiveShadow = true; o.name = 'refuges'; group.add(o); }

  // ---------------------------------------------------------------- signal heads: post, black box with a white-edged board, three lamps.
  const posts = [], boxes = [], boards = [], lamps = [], O = new T.Object3D(); const put = (x, z, ry, id, low = 0) => { const y = terrain.surface(x, z) + (J.islands.some(p => pointInRing(x, z, p)) ? 0.13 : 0); posts.push({ x, y: y + 1.65, z, sy: 3.3 }); O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.updateMatrix(); const at = (X, Y, Z) => { const v = new T.Vector3(X, Y, Z).applyMatrix4(O.matrix); return { x: v.x, y: v.y, z: v.z, ry }; }; boxes.push({ ...at(0, 2.95, 0.12), sx: 0.3, sy: 0.92, sz: 0.2 }); boards.push({ ...at(0, 2.95, 0.02), sx: 0.56, sy: 1.18, sz: 0.02 }); for (const [k, Y] of [['red', 3.24], ['amber', 2.95], ['green', 2.66]]) lamps.push({ ...at(0, Y, 0.23), id, k }); grid.fillCircle(x, z, 0.12, true); void low; };
  for (const [a, x, z] of J.heads) { const d = dirIn[a], id = { E: 'A', W: 'B', N: 'C', S: 'D' }[a]; put(x, z, Math.atan2(-d[0], -d[1]), id); }
  if (xing) for (const [x, z, ry] of env.signals) put(x, z, ry, 'X');
  // red and green figures at the kerbs of every crossing
  const men = []; const man = (p, q, id) => { const h = Math.atan2(p[0] - q[0], p[1] - q[1]); // stands across the road, faces the people who wait at p
    const L = Math.hypot(p[0] - q[0], p[1] - q[1]), sx = (p[1] - q[1]) / L, sz = -(p[0] - q[0]) / L, x = q[0] - (p[0] - q[0]) / L * 0.4 + sx * 1.3, z = q[1] - (p[1] - q[1]) / L * 0.4 + sz * 1.3, y = terrain.surface(x, z) + (J.islands.some(r => pointInRing(q[0], q[1], r)) ? 0.13 : 0); posts.push({ x, y: y + 1.25, z, sy: 2.5 }); const f = (Y, k) => men.push({ x: x + Math.sin(h) * 0.1, y: y + Y, z: z + Math.cos(h) * 0.1, ry: h, id, k }); boxes.push({ x, y: y + 2.3, z, ry: h, sx: 0.24, sy: 0.46, sz: 0.18 }); f(2.41, 'red'); f(2.19, 'green'); };
  for (const legs of Object.values(J.walk.leg)) for (const [p, q] of legs) { man(p, q, 'P'); man(q, p, 'P'); }
  const xw = xing && (() => { const [x, z, a, w] = xing, nx = Math.cos(a), nz = -Math.sin(a), h = w / 2 + 0.9; return [[x + nx * h, z + nz * h], [x - nx * h, z - nz * h]]; })(); if (xw) { man(xw[0], xw[1], 'X'); man(xw[1], xw[0], 'X'); }
  const pg = new T.CylinderGeometry(0.055, 0.055, 1, 10); group.add(instanced(pg, MT.std('signal:post', { color: '#5f656a', rough: 0.5, metal: 0.5 }), posts)); const bx = new T.BoxGeometry(1, 1, 1); group.add(instanced(bx, MT.std('signal:box', { color: '#0c0d0e', rough: 0.6 }), boxes)); group.add(instanced(bx, MT.std('signal:board', { color: '#15171a', rough: 0.8 }), boards));
  const disc = new T.CircleGeometry(0.1, 18), glow = MT.shine(new T.MeshBasicMaterial({ color: '#ffffff' })), LM = instanced(disc, glow, lamps, { shadow: false, receive: false }), MM = instanced(new T.CircleGeometry(0.075, 14), glow, men, { shadow: false, receive: false }); LM.name = 'signal lamps'; group.add(LM, MM);
  const COL = { red: ['#ff1c14', '#330604'], amber: ['#ffa41a', '#332004'], green: ['#23ff9a', '#04301d'] }, col = Object.fromEntries(Object.entries(COL).map(([k, v]) => [k, v.map(c => new T.Color(c))])); let shown = '';
  const lit = (id, k) => { const s = id === 'X' ? stateX() : state(id); return k === 'red' ? s === 'red' || s === 'ready' : k === 'amber' ? s === 'amber' || s === 'ready' : s === 'green'; }, walk = id => id === 'X' ? X.phase === 'walk' : state('P') === 'green';
  function show() { const key = S.phase + S.k + X.phase; if (key === shown) return; shown = key; lamps.forEach((l, i) => LM.setColorAt(i, col[l.k][lit(l.id, l.k) ? 0 : 1])); men.forEach((m, i) => MM.setColorAt(i, col[m.k][(m.k === 'green') === walk(m.id) ? 0 : 1])); LM.instanceColor.needsUpdate = MM.instanceColor.needsUpdate = true; }

  // ---------------------------------------------------------------- people on foot. They come along the mapped footways, wait at the kerb for the green figure, and go off the same way
  const MAX = phone ? 6 : 12, fig = buildFigures(scene, MAX, 27, 'people at the signals'), ring = ['NE', 'NW', 'SW', 'SE'], legName = { NENW: 'N', NWSW: 'W', SWSE: 'S', SENE: 'E' }; let active = phone ? 4 : 8;
  const flip = p => p.slice().reverse();
  function journey(p, from) { // out of one corner's path, round one or two sides of the crossroads, away by another
    const dir = fig.rnd() < 0.5 ? 1 : -1, n = fig.rnd() < 0.65 ? 1 : 2; let c = ring.indexOf(from); const side = J.walk.side[from], start = dir > 0 ? side[side.length - 1] : side[0], pts = flip(J.walk.away[from]).map(q => q.slice()); if (pts.length && Math.hypot(pts[pts.length - 1][0] - side[0][0], pts[pts.length - 1][1] - side[0][1]) < Math.hypot(pts[pts.length - 1][0] - side[side.length - 1][0], pts[pts.length - 1][1] - side[side.length - 1][1])) pts.push(...(dir > 0 ? side : [start])); else pts.push(...(dir > 0 ? [start] : flip(side)));
    for (let k = 0; k < n; k++) { const a = ring[c], b = ring[(c + dir + 4) % 4]; let legs = J.walk.leg[legName[dir > 0 ? a + b : b + a]].map(l => l.slice()); const at = pts[pts.length - 1], near = q => Math.hypot(q[0] - at[0], q[1] - at[1]); if (near(legs[0][0]) > near(legs[legs.length - 1][1])) legs = flip(legs).map(flip); for (const [u, v] of legs) { pts.push([...u, 1], [...v, 2]); } c = (c + dir + 4) % 4; if (k + 1 < n) { const s = J.walk.side[ring[c]], e = pts[pts.length - 1]; pts.push(...(Math.hypot(s[0][0] - e[0], s[0][1] - e[1]) < 2 ? s : flip(s))); } }
    const to = ring[c], s = J.walk.side[to], e = pts[pts.length - 1], q = J.walk.away[to][0], end = Math.hypot(s[0][0] - q[0], s[0][1] - q[1]) < Math.hypot(s[s.length - 1][0] - q[0], s[s.length - 1][1] - q[1]) ? s[0] : s[s.length - 1]; if (Math.hypot(end[0] - e[0], end[1] - e[1]) > 2) pts.push(...(Math.hypot(s[0][0] - e[0], s[0][1] - e[1]) < 2 ? s : flip(s))); pts.push(...J.walk.away[to]); p.path = pts; p.k = 0; p.home = to; p.id = 'P'; }
  fig.people.forEach((p, i) => { p.off = (fig.rnd() - 0.5) * 0.9; p.h = fig.rnd() * 6; if (i % 5 === 4 && xw) { p.X = true; p.path = null; const s = i % 2; p.x = xw[s][0] + 14 * Math.sin(xing[2]) * (s ? 1 : -1); p.z = xw[s][1] + 14 * Math.cos(xing[2]) * (s ? 1 : -1); p.side = s; p.t = fig.rnd() * 25; } else { const c = ring[i % 4], a = J.walk.away[c], q = a[a.length - 1]; p.x = q[0]; p.z = q[1]; p.home = c; p.t = i < 4 ? i * 2 : fig.rnd() * 50; } p.y = terrain.surface(p.x, p.z); });
  const log = { crossed: 0, onRed: 0 };
  function people(dt) {
    let want = 0; fig.people.forEach((p, i) => {
      p.idle += dt; p.walk = 0; if (!p.path) { if (i >= active) { p.y = -60; return; } p.y = terrain.surface(p.x, p.z); p.t -= dt; if (p.t > 0) return; if (p.X) { const s = p.side, o = [xw[s], xw[1 - s]], g = [Math.sin(xing[2]) * (s ? -1 : 1), Math.cos(xing[2]) * (s ? -1 : 1)]; p.path = [[...o[0], 1], [...o[1], 2], [o[1][0] + g[0] * 14, o[1][1] + g[1] * 14]]; p.k = 0; p.id = 'X'; p.side = 1 - s; } else journey(p, p.home); }
      const q = p.path[p.k], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz);
      if (p.k > 0 && p.path[p.k - 1][2] === 1 && p.path[p.k][2] === 2 && !p.go) { // at the kerb
        want = p.id === 'P' ? want + 1 : want; if (p.id === 'X') X.want = 1; const f = p.id === 'P' ? state('P') === 'green' && S.t < 5.5 : X.phase === 'walk' && X.t < 4.5; const a = Math.atan2(dx, dz) - p.h; p.h += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -3 * dt, 3 * dt); if (!f) return; p.go = true; log.crossed++; }
      if (p.go && cars.some(v => { if (v.mode === 'away') return false; const X = p.x + dx / (d || 1) * 0.9 - v.x, Z = p.z + dz / (d || 1) * 0.9 - v.z, S = Math.sin(v.h), C = Math.cos(v.h), A = p.x - v.x, B = p.z - v.z; if (Math.abs(A * S + B * C) < v.len / 2 && Math.abs(A * C - B * S) < v.wid / 2) return false; return Math.abs(X * S + Z * C) < v.len / 2 + 0.3 && Math.abs(X * C - Z * S) < v.wid / 2 + 0.3; })) { p.late = (p.late || 0) + dt; if (p.late < 20) return; } else p.late = 0; /* a car stands on the crossing: wait for it, do not walk through it */ let a = Math.atan2(dx, dz) - p.h; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d > 0.05) p.h += clamp(a, -5 * dt, 5 * dt); const v = (p.go ? 1.55 : p.speed) * dt, f = d > 0 ? Math.min(1, v / d) : 1; p.x += dx * f; p.z += dz * f; p.walk = 1; p.ph += Math.min(v, d) * 4.6; const isl = J.islands.some(r => pointInRing(p.x, p.z, r)) ? 0.13 : 0; p.y = terrain.surface(p.x, p.z) + isl;
      if (d <= v + 0.02) { if (q[2] === 2) p.go = false; p.k++; if (p.k >= p.path.length) { p.path = null; p.t = 15 + fig.rnd() * 40; } }
    }); if (want) S.want = 1;
  }
  const walkers = () => fig.people.filter((p, i) => i < active && p.go); // people on the carriageway now
  function update(dt, camera, vehicles = []) { cars = vehicles; let t = Math.min(dt, 0.25); while (t > 1e-5) { const h = Math.min(t, 0.05); tick(h); tickX(h); people(h); t -= h; } show(); if (camera) view(camera); }
  function view(camera) { const d = Math.hypot(camera.position.x - C[0], camera.position.z - C[1]); group.visible = d < 520 || Math.hypot(camera.position.x + 129, camera.position.z + 215) < 300; fig.pose(camera, undefined, 150); }
  show();
  return { S, X, state, stateX, through, reroute, lightsOn, update, view, walkers, people: fig.people, log, J, onIsland: (x, z) => Math.abs(x - C[0]) < 60 && J.islands.some(p => pointInRing(x, z, p)), density: n => { active = Math.round((phone ? 0.5 : 1) * { low: 4, normal: 8, high: 12 }[n]); }, group };
}

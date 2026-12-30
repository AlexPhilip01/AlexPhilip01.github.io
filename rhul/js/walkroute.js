// Walking routes. The network (data/walk.json, from tools/walk_graph.py) holds the mapped paths, steps, crossings, squares and the ways to the doors, as they were
// checked in Phase 5B: nothing goes through a wall or a building. Walking along a road counts a third longer, so a path is preferred where there is one.
export const KIND = ['path', 'steps', 'road', 'underpass', 'bridge'];
export const PACE = 1.4, STEP_PACE = 0.65; // metres a second, on the level and on steps: an ordinary walking pace
const up = k => k === 1 || k === 4; // steps, and the footbridge that is reached by steps
export class WalkRouter {
  constructor(net) {
    this.nodes = net.nodes; this.edges = net.edges.map(([a, b, L, k, mid]) => ({ a, b, L, k, p: [net.nodes[a], ...mid, net.nodes[b]] })); this.dests = net.dests; this.adj = net.nodes.map(() => []);
    this.edges.forEach((e, i) => { this.adj[e.a].push(i); this.adj[e.b].push(i); const xs = e.p.map(q => q[0]), zs = e.p.map(q => q[1]); e.box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; });
  }
  // the nearest place on the network; ok(x, z) may refuse one that cannot be reached in a straight line
  nearest(x, z, { ok = null, not = null } = {}) {
    let best = null, bd = Infinity;
    for (let i = 0; i < this.edges.length; i++) { const e = this.edges[i], b = e.box; if (not && not(e)) continue; const ox = Math.max(b[0] - x, 0, x - b[1]), oz = Math.max(b[2] - z, 0, z - b[3]); if (ox * ox + oz * oz >= bd * bd) continue;
      for (let j = 0; j + 1 < e.p.length; j++) { const [ax, az] = e.p[j], dx = e.p[j + 1][0] - ax, dz = e.p[j + 1][1] - az, l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), X = ax + dx * t, Z = az + dz * t, d = Math.hypot(X - x, Z - z); if (d < bd && (!ok || d < 0.8 || ok(X, Z))) { bd = d; best = { edge: i, seg: j, t, x: X, z: Z, d }; } } }
    return best;
  }
  along(q, to) { const p = this.edges[q.edge].p, o = [[q.x, q.z]]; if (to) for (let j = q.seg + 1; j < p.length; j++) o.push(p[j]); else for (let j = q.seg; j >= 0; j--) o.push(p[j]); return o; }
  // shortest ways from a point on the network to everywhere (steps: false leaves out every flight of steps)
  spread(A, { steps = true, road = 1.35 } = {}) {
    const N = this.nodes.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), heap = [], cost = e => e.L * (e.k === 2 ? road : up(e.k) ? 1.6 : 1);
    const push = (d, n) => { let i = heap.length; heap.push([d, n]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const e = this.edges[A.edge], len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), f = cost(e) / e.L; for (const [n, to] of [[e.b, 1], [e.a, 0]]) { const d = len(this.along(A, to)) * f; if (d < dist[n]) { dist[n] = d; push(d, n); } }
    while (heap.length) { const [d, u] = pop(); if (d > dist[u]) continue; for (const i of this.adj[u]) { const q = this.edges[i]; if (!steps && up(q.k)) continue; const v = q.a === u ? q.b : q.a, w = d + cost(q); if (w < dist[v]) { dist[v] = w; prev[v] = i; push(w, v); } } }
    return { A, dist, prev, f };
  }
  // the line to a node or to a point on the network: points, what each stretch is, metres, seconds, steps on the way
  trace(S, goal) {
    let tail = [], k0 = [], n = goal; const A = S.A, eA = this.edges[A.edge];
    if (typeof goal === 'object') { const B = goal, e = this.edges[B.edge], len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), a = this.along(B, 0), b = this.along(B, 1), ca = S.dist[e.a] + len(a), cb = S.dist[e.b] + len(b);
      if (B.edge === A.edge) { const fwd = A.seg < B.seg || (A.seg === B.seg && A.t <= B.t), p = e.p, o = [[A.x, A.z]]; if (fwd) for (let j = A.seg + 1; j <= B.seg; j++) o.push(p[j]); else for (let j = A.seg; j > B.seg; j--) o.push(p[j]); o.push([B.x, B.z]); return this.finish(o, o.map(() => e.k)); }
      if (!isFinite(ca) && !isFinite(cb)) return null; n = ca <= cb ? e.a : e.b; tail = (ca <= cb ? a : b).slice().reverse(); k0 = tail.map(() => e.k); }
    if (!isFinite(S.dist[n])) return null; const chain = []; let u = n; while (S.prev[u] >= 0) { const i = S.prev[u], e = this.edges[i]; chain.push(i); u = e.a === u ? e.b : e.a; if (chain.length > 4000) return null; }
    const start = this.along(A, u === eA.b && (u !== eA.a || A.t > 0.5) ? 1 : 0), out = start.slice(), kd = start.map(() => eA.k); chain.reverse(); let at = u;
    for (const i of chain) { const e = this.edges[i], p = e.a === at ? e.p : e.p.slice().reverse(); for (let j = 1; j < p.length; j++) { out.push(p[j]); kd.push(e.k); } at = e.a === at ? e.b : e.a; }
    for (let j = 1; j < tail.length; j++) { out.push(tail[j]); kd.push(k0[j]); } return this.finish(out, kd);
  }
  finish(p, k) { const pts = [], kind = []; p.forEach((q, i) => { const l = pts[pts.length - 1]; if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) < 0.05) return; pts.push([q[0], q[1]]); kind.push(k[i]); }); let m = 0, s = 0, road = 0, st = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); m += l; s += l / (up(kind[i]) ? STEP_PACE : PACE); if (kind[i] === 2) road += l; if (up(kind[i]) && !up(kind[i - 1])) st++; } return { pts, kind, metres: m, seconds: s, road, steps: st }; }
  // from anywhere to a building (its best door), or to a place; { to: nodes } or { x, z }
  route(x, z, goal, { steps = true, ok = null } = {}) {
    const A = this.nearest(x, z, { ok }) || this.nearest(x, z); if (!A) return null; const S = this.spread(A, { steps }); let r = null;
    if (goal.building) { const L = this.dests.filter(d => d.b === goal.building && isFinite(S.dist[d.i])); let best = null; for (const d of L) if (!best || S.dist[d.i] < S.dist[best.i]) best = d; if (best) { r = this.trace(S, best.i); if (r) r.dest = best; } }
    if (!r && goal.x !== undefined) { const B = this.nearest(goal.x, goal.z, { not: e => !steps && up(e.k) }); r = B && this.trace(S, B); if (r) r.gap = B.d; }
    if (r) { r.pts.unshift([x, z]); r.kind.unshift(r.kind[0] === 1 ? 0 : r.kind[0]); const l = Math.hypot(r.pts[1][0] - x, r.pts[1][1] - z); if (l < 0.3) { r.pts.shift(); r.kind.shift(); } else { r.metres += l; r.seconds += l / PACE; } } return r;
  }
}

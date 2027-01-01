// The green footbridge over Egham Hill: its deck and its four flights of steps as they are mapped (ways 25, 26, 30, 32 and 89), as one list of parts that is both drawn and walked on.
// The height of the deck is estimated. Phase 5E: two of the flights had been left out, and people who took the bridge walked along the road beneath it.
export const WAYS = [25, 26, 30, 32, 89];
export class Footbridge {
  constructor(cfg, terrain) {
    const [A, B] = cfg.deck, g = p => terrain.surface(p[0], p[1]), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], Y = this.Y = Math.max(g(mid), g(A), g(B)) + 5.7; this.t = terrain; this.parts = [{ a: A, b: B, ya: Y, yb: Y, w: 2.2 }]; this.corners = []; this.count = []; const L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), at = (a, b, v) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v];
    // one straight stretch down: level, then the steps at 174 by 300 mm, then level again
    const down = (a, b, ya, yb) => { const l = L(a, b), n = Math.max(2, Math.round((ya - yb) / 0.174)), f = Math.min(l - 1.2, n * 0.3), m1 = at(a, b, 1 - (f + 0.9) / l), m2 = at(a, b, 1 - 0.9 / l); this.parts.push({ a, b: m1, ya, yb: ya, w: 1.8 }, { a: m1, b: m2, ya, yb, w: 1.8, n }, { a: m2, b, ya: yb, yb, w: 1.8 }); this.tops = (this.tops || []).concat([[m1, ya]]); return n; };
    this.stairs = cfg.stairs.map(([p, q, r]) => { const yr = g(r) + 0.03, yq = yr + (Y - yr) / 2, n = down(p, q, Y, yq) + down(q, r, yq, yr); this.corners.push([q, yq, Math.atan2(q[0] - p[0], q[1] - p[1])]); this.count.push({ n, drop: Y - yr, at: r }); return { p, q, r, yq, yr }; });
    for (const [from, pts] of cfg.returns || []) { // flights that turn back beside the first ones: down to a landing, round, and down again (or from a landing, round and down)
      const top = from === 'deck' ? Y : this.stairs[from].yq, e = pts[pts.length - 1], ye = g(e) + 0.03; let n = 0; if (pts.length === 4) { const ym = ye + (top - ye) / 2; n = down(pts[0], pts[1], top, ym); this.parts.push({ a: pts[1], b: pts[2], ya: ym, yb: ym, w: 1.8 }); n += down(pts[2], pts[3], ym, ye); this.corners.push([[(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2], ym, Math.atan2(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1])]); } else { this.parts.push({ a: pts[0], b: pts[1], ya: top, yb: top, w: 1.8 }); n = down(pts[1], pts[2], top, ye); } this.count.push({ n, drop: top - ye, at: e }); }
    for (const p of this.parts) { p.l = L(p.a, p.b) || 1e-6; p.u = [(p.b[0] - p.a[0]) / p.l, (p.b[1] - p.a[1]) / p.l]; } const xs = this.parts.flatMap(p => [p.a[0], p.b[0]]), zs = this.parts.flatMap(p => [p.a[1], p.b[1]]); this.box = [Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...zs) - 2, Math.max(...zs) + 2];
  }
  // height of the deck or of the tread at a place; near: of two that lie side by side, the one nearest to this height. null if there is none
  height(x, z, near = null) { const b = this.box; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return null; let y = null, best = 1e9; const put = v => { const d = near === null ? 0 : Math.abs(v - near); if (d < best) { best = d; y = v; } };
    for (const p of this.parts) { const dx = x - p.a[0], dz = z - p.a[1], t = dx * p.u[0] + dz * p.u[1], o = Math.abs(dx * p.u[1] - dz * p.u[0]); if (t < -0.02 || t > p.l + 0.02 || o > p.w / 2 - 0.04) continue; put(p.n ? p.ya - Math.min(p.n, Math.floor(Math.max(0, t) / p.l * p.n) + 1) * (p.ya - p.yb) / p.n : p.ya); } for (const [c, h] of this.corners) if (Math.hypot(x - c[0], z - c[1]) < 1.05) put(h); return y; }
  // for somebody at height y: on the bridge or its steps, or not (null)
  on(x, z, y) { const h = this.height(x, z, y); return h !== null && Math.abs(h - y) < 0.62 ? h : null; }
}

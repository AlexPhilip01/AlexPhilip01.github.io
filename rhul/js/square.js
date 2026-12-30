// Phase 5C: Founder's Square and the wide steps in front of the Emily Wilding Davison Building, from environment.json `square` (tools/founders_square.py says what each part rests on).
// The square is level stone paving; twelve steps climb to the library with a ramp folded through them (up from the bottom right corner to a landing on the left halfway up, then back to the
// top right corner, seen from the library); tiered stone seats rise on the north side; benches stand on the other three. The heights given here replace the 3 m survey grid, so people, lamps
// and tables stand on the paving as drawn.
import { T, Soup, clamp } from './util.js';
import * as MT from './materials.js';
import { wallRun } from './terrain.js';

const R = Math.SQRT1_2, X = (u, v) => (u + v) * R, Z = (u, v) => (u - v) * R;
const HU = Math.PI / 4, HV = 3 * Math.PI / 4; // headings that face along +u (south-east) and +v (the library)

export class Square {
  constructor(cfg, terrain) {
    this.c = cfg; this.t = terrain; const F = cfg.flight, t = cfg.tiers; this.F = F; this.box = [-150, -52, -106, -26];
    this.walls = [...cfg.seatwalls]; this.th = i => (cfg.head - 0); void t; void this.th;
    terrain.over = (x, z) => { const b = this.box; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return 0; const h = this.height((x + z) * R, (x - z) * R); return h === null ? 0 : h[0]; };
  }
  level(u, v) { const p = this.c.plane; return p[0] + p[1] * (u + p[3]) + p[2] * (v + p[4]); }
  // steps climbed (0 to 12, whole numbers on treads, anything on the ramp) at w metres up the flight
  leg(u) { return 6 * clamp((u - this.F.ua) / (this.F.ub - this.F.ua), 0, 1); }
  climbed(u, w) { const { tread: q, ramp: b } = this.F, a = this.leg(u); if (w < 0) return 0; if (w < a * q) return Math.min(Math.floor(w / q + 1e-6) + 1, a); if (w < a * q + b) return a; let y = w - b; if (y < (12 - a) * q) return Math.min(Math.floor(y / q + 1e-6) + 1, 12 - a); if (y < (12 - a) * q + b) return 12 - a; y -= b; return Math.min(Math.floor(y / q + 1e-6) + 1, 12); }
  onFlight(u, v) { const F = this.F; return u >= F.u0 && u <= F.u1 && v >= F.vb && v <= F.vt; }
  flightY(u, n) { const b = this.level(u, this.F.vb); return b + (this.c.top - b) * n / 12; }
  tierRise(v) { const t = this.c.tiers; return (this.c.head - this.level(t.uf, v)) / t.n; }
  tier(u) { const t = this.c.tiers; return clamp(Math.floor((t.uf - u) / ((t.uf - t.ub) / t.n)) + 1, 1, t.n); }
  // [height, kind] of the built ground, or null where the survey stands
  height(u, v) {
    const F = this.F, t = this.c.tiers; if (this.onFlight(u, v)) return [this.flightY(u, this.climbed(u, v - F.vb)), 'flight'];
    if (u <= t.uf && u >= t.ub) { if (v >= t.v0 && v <= t.v1) return [this.level(t.uf, v) + this.tier(u) * this.tierRise(v), 'tiers']; for (const [a, b] of t.stairs) if (v >= a && v <= b) return [this.level(t.uf, v) + (this.c.head - this.level(t.uf, v)) * (t.uf - u) / (t.uf - t.ub) - 0.12, 'stair']; }
    for (const r of this.c.slab) if (u >= r[0] && u <= r[1] && v >= r[2] && v <= r[3]) return [this.level(u, v), 'slab'];
    const f = this.c.foot; if (u >= f[0] && u <= f[1] && v >= f[2] && v <= f[3]) return [this.level(u, v), 'foot'];
    // open edges: the ground beside the paving is eased to meet it over 2.5 m
    if (v > F.vt && v < F.vt + 2.5 && u > F.u0 && u < F.u1) { const k = (v - F.vt) / 2.5, s = k * k * (3 - 2 * k); return [this.c.top * (1 - s) + this.t.near.drawn(X(u, v), Z(u, v)) * s, 'eased']; } // the terrace at the head of the steps
    if (u < -118.5 || (u < -116.2 && v < -13.8) || (u > F.u1 && v > f[2]) || v > F.vb || u > F.u1 + 2.5) { if (!(v < -45.5 && u > -116.2 && u < -101.7)) return null; }
    let d = 9; for (const r of [...this.c.slab, f]) d = Math.min(d, Math.hypot(Math.max(r[0] - u, 0, u - r[1]), Math.max(r[2] - v, 0, v - r[3])));
    if (d >= 2.5) return null; const g = this.t.near.drawn(X(u, v), Z(u, v)), k = d / 2.5, s = k * k * (3 - 2 * k); return [this.level(u, v) * (1 - s) + g * s, 'eased'];
  }
  // the terrain cells that this module draws instead, on top of any already left out
  attach() {
    const N = this.t.near, S = N.step, cells = new Set(), b = this.box, prev = this.t.skipNear, i0 = Math.floor((b[0] - N.x0) / S), i1 = Math.ceil((b[1] - N.x0) / S), j0 = Math.floor((b[2] - N.z0) / S), j1 = Math.ceil((b[3] - N.z0) / S);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { let hit = false; for (let a = 0; a <= 4 && !hit; a++) for (let c = 0; c <= 4 && !hit; c++) if (this.t.over(N.x0 + (i + a / 4) * S, N.z0 + (j + c / 4) * S)) hit = true; if (hit) cells.add(j * N.w + i); }
    this.cells = cells; this.t.skipNear = (i, j) => (prev && prev(i, j)) || cells.has(j * N.w + i);
  }

  build(groundMaterial, stairs, phone) {
    const g = new T.Group(); g.name = 'square'; const S = {}, sp = k => S[k] || (S[k] = new Soup()), F = this.F, C = this.c, L = (u, v) => this.level(u, v), P = (u, v, y) => [X(u, v), y, Z(u, v)];
    // a flat piece facing the way n points (in u, v, up)
    const face = (s, a, b, c, d, n, k = 1) => { const p = [a, b, c, d], w = [n[0] * R + n[1] * R, n[2], n[0] * R - n[1] * R], e = (q, r) => [r[0] - q[0], r[1] - q[1], r[2] - q[2]], A = e(a, b), B = e(a, d), x = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], t = n[2] > 0.5 || n[2] < -0.5 ? p.map(q => [(q[0] + q[2]) * R * k, (q[0] - q[2]) * R * k]) : p.map(q => [(Math.abs(n[0]) > 0.5 ? (q[0] - q[2]) * R : (q[0] + q[2]) * R) * k, q[1] * k]); x[0] * w[0] + x[1] * w[1] + x[2] * w[2] >= 0 ? s.quad(a, b, c, d, ...t) : s.quad(d, c, b, a, t[3], t[2], t[1], t[0]); };
    // a block standing on the frame: u0..u1, v0..v1, base y0, top heights at its four corners (or one height)
    const block = (s, u0, u1, v0, v1, y0, y1, k = 1) => { const y = Array.isArray(y1) ? y1 : [y1, y1, y1, y1], A = P(u0, v0, y[0]), B = P(u1, v0, y[1]), D = P(u1, v1, y[2]), E = P(u0, v1, y[3]), l = p => [p[0], y0, p[2]]; face(s, A, B, D, E, [0, 0, 1], k); face(s, l(A), l(B), B, A, [0, -1, 0], k); face(s, l(E), l(D), D, E, [0, 1, 0], k); face(s, l(A), l(E), E, A, [-1, 0, 0], k); face(s, l(B), l(D), D, B, [1, 0, 0], k); };
    const flat = (s, u0, u1, v0, v1, f, k = 1) => face(s, P(u0, v0, f(u0, v0)), P(u1, v0, f(u1, v0)), P(u1, v1, f(u1, v1)), P(u0, v1, f(u0, v1)), [0, 0, 1], k);

    { // the ground beside the square, in 0.5 m squares; under the paving it lies just below, and well inside it is left out
      const N = this.t.near, q = 0.5, m = Math.round(N.step / q), pos = [], nor = [], uv = [], idx = [], id = new Map(), D = 0.8, cut = (x, z) => { const u = (x + z) * R, v = (x - z) * R, h = this.height(u, v); return h && h[1] !== 'eased' && h[1] !== 'foot'; };
      const vert = (i, j) => { const k = i + ',' + j; if (id.has(k)) return id.get(k); const x = N.x0 + i * q, z = N.z0 + j * q, h = this.height((x + z) * R, (x - z) * R), y = !h ? N.drawn(x, z) : h[1] === 'slab' ? h[0] - 0.05 : h[1] === 'eased' || h[1] === 'foot' ? h[0] : h[0] - 0.4, e = N.step, nx = (N.bilinear(x - e, z) - N.bilinear(x + e, z)) / (2 * e), nz = (N.bilinear(x, z - e) - N.bilinear(x, z + e)) / (2 * e), l = Math.hypot(nx, 1, nz); pos.push(x, y, z); nor.push(nx / l, 1 / l, nz / l); uv.push(x / 4, z / 4); id.set(k, pos.length / 3 - 1); return pos.length / 3 - 1; };
      for (const c of this.cells) { const ci = c % N.w, cj = (c / N.w) | 0; for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { const i = ci * m + a, j = cj * m + b, x = N.x0 + (i + 0.5) * q, z = N.z0 + (j + 0.5) * q; if (cut(x, z) && cut(x - D, z) && cut(x + D, z) && cut(x, z - D) && cut(x, z + D)) continue; const A = vert(i, j), B = vert(i, j + 1), E = vert(i + 1, j), H = vert(i + 1, j + 1); idx.push(A, B, E, E, B, H); } }
      const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setIndex(idx); const me = new T.Mesh(o, groundMaterial); me.name = 'terrain:near square'; me.receiveShadow = true; g.add(me);
    }
    // ---------------------------------------------------------------- paving of the square, with a stone edge where it meets the gravel
    for (const [a, b, c, d] of C.slab) flat(sp('slab'), a, b, c, d, (u, v) => L(u, v) + 0.012);
    for (const c of C.terrace || []) { let r = c, a = 0; r.forEach((p, i) => { const n = r[(i + 1) % r.length]; a += p[0] * n[1] - n[0] * p[1]; }); if (a > 0) r = r.slice().reverse(); const v = ([x, z]) => [x, this.t.surface(x, z) + 0.03, z], t = ([x, z]) => [(x + z) * R, (x - z) * R]; for (let i = 1; i < r.length - 1; i++) sp('terrace').tri(v(r[0]), v(r[i]), v(r[i + 1]), t(r[0]), t(r[i]), t(r[i + 1])); }
    const edge = (u0, u1, v0, v1) => { const f = (u, v) => L(u, v) + 0.02; block(sp('cope'), u0, u1, v0, v1, f(u0, v0) - 0.25, [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)], 1); };
    edge(-101.78, -101.6, -45.5, -6.6); edge(-116.2, -101.7, -45.58, -45.42); edge(-116.28, -116.12, -45.5, -37.9);

    // ---------------------------------------------------------------- the wide steps with the ramp folded through them
    { const q = F.tread, wb = F.ramp, dark = [0.2, 0.2, 0.19], y = (u, n) => this.flightY(u, n) + 0.012, us = [F.u0, F.ua]; for (let a = 0; a < 6; a++) for (let k = 1; k <= 4; k++) us.push(F.ua + (F.ub - F.ua) * (a + k / 4) / 6); us.push(F.u1);
      for (let i = 1; i < us.length; i++) { const ua = us[i - 1], ub = us[i], a0 = this.leg(ua), a1 = this.leg(ub), K = clamp(Math.floor((a0 + a1) / 2), 0, 5), st = sp('step'), V = w => F.vb + w;
        // pieces between lines whose distance up the flight and height may both change along the strip
        const top = (w0, w1, w2, w3, n0, n1) => { if (Math.max(w2 - w0, w3 - w1) < 1e-4) return; face(st, P(ua, V(w0), y(ua, n0)), P(ub, V(w1), y(ub, n1)), P(ub, V(w3), y(ub, n1)), P(ua, V(w2), y(ua, n0)), [0, 0, 1]); };
        const rise = (w0, w1, lo0, lo1, hi0, hi1) => { if (Math.max(hi0 - lo0, hi1 - lo1) < 1e-3) return; const b = 0.03, A = P(ua, V(w0), y(ua, lo0) - b), B = P(ub, V(w1), y(ub, lo1) - b), D = P(ub, V(w1), y(ub, hi1)), E = P(ua, V(w0), y(ua, hi0)); face(sp('riser'), A, B, D, E, [0, -1, 0]); // a dark strip along the front of each tread, tapering out where the step dies into the ramp
          const n = (w, u, h) => P(u, V(w), y(u, h) + 0.004), t = (h, l) => 0.055 * clamp((h - l) * 2, 0, 1); sp('nose').quad(...[n(w0 - 0.004, ua, hi0), n(w0 + t(hi0, lo0), ua, hi0), n(w1 + t(hi1, lo1), ub, hi1), n(w1 - 0.004, ub, hi1)], [0, 0], [0, 1], [1, 1], [1, 0], dark); };
        const zone = (off, from, to, k0, k1, cap) => { for (let k = k0; k <= k1; k++) { const last = k === k1, e0 = last ? to[0] : (k + 1) * q, e1 = last ? to[1] : (k + 1) * q, s0 = k === k0 && from ? from[0] : k * q, s1 = k === k0 && from ? from[1] : k * q, h = c => (last && cap ? cap[c] : k + 1), l = c => (k === k0 && from ? from[2 + c] : k); rise(off + s0, off + s1, l(0), l(1), h(0), h(1)); top(off + s0, off + s1, off + e0, off + e1, h(0), h(1)); } };
        zone(0, null, [a0 * q, a1 * q], 0, K, [a0, a1]); top(a0 * q, a1 * q, a0 * q + wb, a1 * q + wb, a0, a1); // lower steps, lower leg
        const c0 = 12 - a0, c1 = 12 - a1, M = 11 - K; if (K < M) zone(wb, [a0 * q, a1 * q, a0, a1], [c0 * q, c1 * q], K, M, [c0, c1]); else { const w0 = wb + a0 * q, w1 = wb + a1 * q; top(w0, w1, wb + c0 * q, wb + c1 * q, a0, a1); }
        top(wb + c0 * q, wb + c1 * q, 2 * wb + c0 * q, 2 * wb + c1 * q, c0, c1); zone(2 * wb, [c0 * q, c1 * q, c0, c1], [12 * q, 12 * q], M, 11, null); } // upper leg, upper steps
      // corduroy paving at the head and foot of the steps, at the end where the steps begin
      for (const [v0, f] of [[F.vt + 0.35, () => C.top], [F.vb - 1.15, (u, v) => L(u, v)]]) for (let k = 0; k < 14; k++) flat(sp('tactile'), F.ub + 0.4, F.u1 - 0.3, v0 + k * 0.057, v0 + k * 0.057 + 0.03, (u, v) => f(u, v) + 0.03);
      flat(sp('step'), -101.7, F.u1, F.vb - 0.6, F.vb, (u, v) => L(u, v) + 0.012); block(sp('cope'), -101.7, F.u1, F.vb - 0.66, F.vb - 0.6, L(-95, F.vb) - 0.2, L(-95, F.vb) + 0.016); // a row of slabs along the foot of the steps
      // side walls, raked with the flight; the planting stands behind them
      for (const [u, w] of [[F.u0 - 0.32, 0.32], [F.u1, 0.32]]) for (let k = 0; k < 8; k++) { const a = F.vb - 0.35 + (F.vt - F.vb + 0.7) * k / 8, b = F.vb - 0.35 + (F.vt - F.vb + 0.7) * (k + 1) / 8, h = v => this.flightY(u, 12 * clamp((v - F.vb) / (F.vt - F.vb), 0, 1)) + 0.5; block(sp('pale'), u, u + w, a, b, L(u, a) - 0.8, [h(a), h(a), h(b), h(b)], 0.5); }
      // double handrails on posts where they are mapped
      for (const [u, a, b] of [[-90.9, -6.45, -3.25], [-90.9, 1.05, 4.35], [-114.2, -4.15, -1.2], [-114.2, -0.6, 2.4]]) { const n = v => this.flightY(u, this.climbed(u, clamp(v, F.vb + 0.001, F.vt) - F.vb)), A = this.flightY(u, 12 * 0 + (this.climbed(u, a + 0.3 - F.vb))) + 0.92, B = n(b - 0.1) + 0.95, col = '#46534c'; for (const o of [-0.09, 0.09]) stairs.rod(P(u + o, a, A), P(u + o, b, B), 0.021, col); for (const v of [a, b]) { const y0 = v === a ? A : B; stairs.rod(P(u - 0.09, v, y0), P(u + 0.09, v, y0), 0.021, col); } for (const t of [0.1, 0.9]) { const v = a + (b - a) * t, y1 = A + (B - A) * t; stairs.rod(P(u, v, n(v) - 0.05), P(u, v, y1 - 0.08), 0.03, col); stairs.rod(P(u - 0.09, v, y1 - 0.02), P(u + 0.09, v, y1 - 0.02), 0.014, col); } }
      stairs.report.push({ id: 'way 459, 230', place: 'Emily Wilding Davison Building, main entrance', kind: 'outdoor', recorded: 12, drop: +(C.top - L(-102, F.vb)).toFixed(2), style: 'square', rails: 'centre', evidence: C.basis, at: [X(-102, F.vb), Z(-102, F.vb)].map(v => +v.toFixed(1)), drawn: 12, riser: Math.round((C.top - L(-102, F.vb)) / 12 * 1000), going: 500, flights: 1, landings: 3, width: 27.1, length: 11, moved: 0, top: [X(-102, F.vt), Z(-102, F.vt)].map(v => +v.toFixed(1)), note: 'with a ramp folded through it' });
    }
    // ---------------------------------------------------------------- tiered stone seats
    { const t = C.tiers, d = (t.uf - t.ub) / t.n; for (let k = 0; k < t.n; k++) { const u1 = t.uf - k * d, u0 = u1 - d, h = v => L(t.uf, v) + (k + 1) * this.tierRise(v), nv = 8; for (let i = 0; i < nv; i++) { const a = t.v0 + (t.v1 - t.v0) * i / nv, b = t.v0 + (t.v1 - t.v0) * (i + 1) / nv, B = v => h(v) - this.tierRise(v) - 0.05; face(sp('seat'), P(u1, a, B(a)), P(u1, b, B(b)), P(u1, b, h(b) + 0.012), P(u1, a, h(a) + 0.012), [1, 0, 0]); face(sp('seat'), P(u0, a, h(a) + 0.012), P(u1, a, h(a) + 0.012), P(u1, b, h(b) + 0.012), P(u0, b, h(b) + 0.012), [0, 0, 1]); } }
      const top = v => C.head + 0.012, x = t.ub + 0.12; for (let v = t.v0 + 0.1; v < t.v1; v += (t.v1 - t.v0 - 0.2) / 12) stairs.rod(P(x, v, top(v)), P(x, v, top(v) + 1.05), 0.026, '#3c4347'); for (const h of [1.05, 0.72, 0.4]) stairs.rod(P(x, t.v0, top(0) + h), P(x, t.v1, top(0) + h), h > 1 ? 0.026 : 0.012, '#3c4347');
      for (const v of [t.v0 - 0.02, t.v1 - 0.14]) { for (let k = 0; k < t.n; k++) { const u1 = t.uf - k * d, u0 = u1 - d, h = L(t.uf, v) + (k + 1) * this.tierRise(v) + 0.012; block(sp('seat'), u0, u1, v, v + 0.16, L(t.uf, v) - 0.3, h); } }
    }
    // ---------------------------------------------------------------- walls with a timber seat along the square's two long sides
    const seats = []; this.seats = seats; const wood = sp('timber'), blocks = []; this.blocks = blocks;
    for (const w of C.seatwalls) { const n = 6, o = w.s, v0 = o > 0 ? w.v - 0.42 : w.v, v1 = v0 + 0.42; for (let i = 0; i < n; i++) { const a = w.w0 + (w.w1 - w.w0) * i / n, b = w.w0 + (w.w1 - w.w0) * (i + 1) / n, h = u => L(u, w.v) + 0.82; block(sp('pale'), a, b, v0, v1, L(a, w.v) - 0.9, [h(a), h(b), h(b), h(a)], 0.5); }
      const f0 = o > 0 ? w.v + 0.02 : w.v - 0.57, f1 = f0 + 0.55, N = Math.round((w.u1 - w.u0) / 0.105); for (let i = 0; i < N; i++) { const a = w.u0 + i * 0.105, y = L(a, w.v) + 0.45; block(wood, a, a + 0.088, f0, f1, y - 0.06, y); } for (let a = w.u0 + 0.4; a < w.u1; a += 1.6) block(sp('steel'), a, a + 0.06, o > 0 ? w.v : w.v - 0.45, o > 0 ? w.v + 0.45 : w.v, L(a, w.v) + 0.24, L(a, w.v) + 0.39);
      const A = P(w.w0, w.v - o * 0.2, 0), B = P(w.w1, w.v - o * 0.2, 0), D = P(w.u0, w.v + o * 0.3, 0), E = P(w.u1, w.v + o * 0.3, 0); blocks.push(['s', A[0], A[2], B[0], B[2], 0.25], ['s', D[0], D[2], E[0], E[2], 0.3]); for (let a = w.u0 + 0.7; a < w.u1 - 0.5; a += 1.05) seats.push({ x: X(a, w.v + o * 0.3), z: Z(a, w.v + o * 0.3), h: o > 0 ? HV : HV + Math.PI, y: L(a, w.v), on: 'wall bench' }); }
    // long platform benches of hardwood slats on steel pedestals, half over the paving and half over the gravel, with a short pale back rest down the middle
    for (const v of C.platforms) { const u = -101.7, y = L(u, v) + 0.45, l = 2.5; for (let k = 0; k < 13; k++) { const a = u - 0.74 + k * 0.114; block(wood, a, a + 0.1, v - l, v + l, y - 0.1, y); } for (const e of [-1, 1]) block(wood, u - 0.76, u + 0.76, v + e * l - 0.03, v + e * l + 0.03, y - 0.12, y + 0.002);
      for (const e of [-1.55, 1.55]) { block(sp('steel'), u - 0.6, u + 0.6, v + e - 0.12, v + e + 0.12, y - 0.24, y - 0.1); block(sp('steel'), u - 0.2, u + 0.2, v + e - 0.22, v + e + 0.22, y - 0.6, y - 0.2); }
      for (const h of [0.2, 0.37]) block(sp('grey'), u - 0.05, u + 0.05, v - 1.6, v + 0.7, y + h, y + h + 0.15); for (const e of [-1.35, -0.45, 0.45]) block(sp('steel'), u - 0.02, u + 0.02, v + e - 0.025, v + e + 0.025, y, y + 0.4);
      const A = P(u, v - l, 0), B = P(u, v + l, 0); blocks.push(['s', A[0], A[2], B[0], B[2], 0.72]); for (const e of [-1.2, -0.4, 0.3, 1.5]) for (const s of [-1, 1]) seats.push({ x: X(u + s * 0.42, v + e), z: Z(u + s * 0.42, v + e), h: s > 0 ? HU : HU + Math.PI, y: L(u, v), on: 'platform bench' }); }
    { const t = C.tiers, d = (t.uf - t.ub) / t.n; for (let k = 0; k < t.n; k++) for (let v = t.v0 + 1; v < t.v1 - 0.6; v += 0.9) { const u = t.uf - k * d - 0.2; seats.push({ x: X(u, v), z: Z(u, v), h: HU, y: L(t.uf, v) + k * this.tierRise(v), on: 'tiered seat' }); } }
    // picnic tables: flat boards on a bent steel frame, a seat along either side
    for (const [x, z, a] of C.tables) { const y = this.t.surface(x, z), c = Math.cos(a), s = Math.sin(a), bx = (k, dx, dy, dz, sx, sy, sz) => sp(k).box(x + dx * c + dz * s, y + dy, z - dx * s + dz * c, sx, sy, sz, a, 1);
      for (let k = 0; k < 4; k++) bx('board', 0, 0.745, -0.29 + k * 0.193, 1.8, 0.03, 0.182); for (const e of [-1, 1]) { for (const o of [-0.09, 0.09]) bx('board', 0, 0.455, e * 0.72 + o, 1.8, 0.03, 0.165); for (const f of [-0.68, 0.68]) { bx('steel', f, 0.43, e * 0.72, 0.045, 0.03, 0.34); bx('steel', f, 0.22, e * 0.86, 0.045, 0.44, 0.045); bx('steel', f, 0.025, e * 0.45, 0.045, 0.045, 0.86); bx('steel', f, 0.38, e * 0.27, 0.045, 0.7, 0.045); } } for (const f of [-0.68, 0.68]) bx('steel', f, 0.715, 0, 0.045, 0.03, 0.62);
      blocks.push(['c', x, z, 0.8]); for (const e of [-1, 1]) for (const o of [-0.45, 0.45]) seats.push({ x: x + o * c + e * 0.72 * s, z: z - o * s + e * 0.72 * c, h: a + (e > 0 ? Math.PI : 0), y, on: 'picnic table' }); }
    // dark square litter bins
    for (const [x, z] of C.bins) { const y = this.t.surface(x, z); sp('steel').box(x, y + 0.5, z, 0.62, 1.0, 0.62, HU); sp('steel').box(x, y + 1.03, z, 0.66, 0.06, 0.66, HU); sp('grey').box(x + 0.31 * R, y + 0.55, z + 0.31 * R, 0.24, 0.24, 0.02, HU); blocks.push(['c', x, z, 0.42]); }
    // the pale concrete wall round the planting
    { const lo = [], co = []; for (const p of C.pale) for (let i = 1; i < p.length; i++) { lo.push(...wallRun(this.t, ...p[i - 1], ...p[i], { w: 0.34, h: 0.5, foot: 0.7, piece: 3 })); co.push(...wallRun(this.t, ...p[i - 1], ...p[i], { w: 0.34, h: 0.02, foot: 0, y: 0.5, piece: 3 })); blocks.push(['s', ...p[i - 1], ...p[i], 0.25]); } for (const b of [...lo, ...co]) sp('pale').box(b.x, b.y, b.z, b.sx, b.sy, b.sz, b.ry || 0, 0.5); }

    for (const [k, u] of [['a', F.u0 - 0.16], ['b', F.u1 + 0.16]]) { void k; const A = P(u, F.vb, 0), B = P(u, F.vt, 0); blocks.push(['s', A[0], A[2], B[0], B[2], 0.2]); }
    const M = { slab: MT.std('square:slab', { tex: MT.stone('square-plank', { base: '#918f88', tile: 3.6, course: 0.3, block: 0.9, size: 512 }), rough: 0.88, envI: 0.25 }), step: MT.std('square:step', { tex: MT.slabs('square-step', { base: '#8c8c87', tile: 3.0, slab: 0.6, size: 512 }), rough: 0.88, envI: 0.25 }), seat: MT.std('square:seat', { tex: MT.stone('square-seat', { base: '#a3a29b', tile: 1.8, course: 0.45, block: 0.9 }), rough: 0.88, envI: 0.25 }),
      terrace: MT.std('square:terrace', { tex: MT.stone('square-terrace', { base: '#a1978a', tile: 3.6, course: 0.3, block: 0.9, size: 512 }), rough: 0.9, envI: 0.22 }), riser: MT.std('square:riser', { color: '#6a6862', rough: 0.92, envI: 0.2 }), cope: MT.std('square:edge', { color: '#8d8b84', rough: 0.9, envI: 0.2 }), pale: MT.std('square:pale', { tex: MT.concrete('square-pale', { base: '#d2cfc6', tile: 2 }), rough: 0.9, envI: 0.25 }), tactile: MT.std('square:tactile', { color: '#a09e97', rough: 0.9, envI: 0.2 }), nose: MT.std('square:nose', { color: '#ffffff', rough: 0.85, envI: 0.2, vertexColors: true }),
      timber: MT.std('square:timber', { color: '#5e473b', rough: 0.72, envI: 0.35 }), grey: MT.std('square:grey', { color: '#b9b4a8', rough: 0.8, envI: 0.3 }), board: MT.std('square:board', { color: '#5a4c43', rough: 0.55, envI: 0.4 }), steel: MT.std('square:steel', { color: '#23262a', rough: 0.45, metal: 0.4, envI: 0.5 }) };
    const scale = { slab: 1 / 3.6, step: 1 / 3.0, seat: 1 / 1.8, terrace: 1 / 3.6 }; for (const [k, s] of Object.entries(S)) { if (s.empty) continue; const o = s.geometry(), u = o.attributes.uv; if (scale[k]) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * scale[k], u.getY(i) * scale[k]); const m = new T.Mesh(o, M[k]); m.name = 'square:' + k; m.castShadow = !/nose|tactile|slab|cope|terrace/.test(k); m.receiveShadow = true; g.add(m); }
    void phone; g.traverse(o => { o.userData.settled = true; }); this.group = g; return g;
  }
  // whether a point is within m metres of a seat, a table or a wall of the square
  taken(x, z, m = 0.3) { return this.blocks.some(s => { if (s[0] === 'c') return Math.hypot(x - s[1], z - s[2]) < s[3] + m; const dx = s[3] - s[1], dz = s[4] - s[2], u = clamp(((x - s[1]) * dx + (z - s[2]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - s[1] - dx * u, z - s[2] - dz * u) < s[5] + m; }); }
  // for the collision map: seats, tables and walls stop everyone; the steps, the ramp and the tiers stop cars only
  block(grid) { grid.taken = (x, z) => x > -150 && x < -50 && z > -112 && z < -28 && this.taken(x, z); const F = this.F, t = this.c.tiers, q = (a, b, c, d) => [[X(a, c), Z(a, c)], [X(b, c), Z(b, c)], [X(b, d), Z(b, d)], [X(a, d), Z(a, d)]]; for (const r of [q(F.u0, F.u1, F.vb, F.vt), q(t.ub, t.uf, t.stairs[0][0], t.stairs[1][1])]) grid.fillPolygon([r], { solid: 3, height: 0 });
    for (const b of this.blocks) if (b[0] === 'c') grid.fillCircle(b[1], b[2], b[3]); else { const L = Math.hypot(b[3] - b[1], b[4] - b[2]), n = Math.ceil(L / 0.35); for (let i = 0; i <= n; i++) grid.fillCircle(b[1] + (b[3] - b[1]) * i / n, b[2] + (b[4] - b[2]) * i / n, b[5]); } }
}

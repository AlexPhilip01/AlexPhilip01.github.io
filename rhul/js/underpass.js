// The pedestrian underpass below the campus road, south of the Medicine building. The ground survey gives the height of the path below and of the
// deck above; the road is mapped as a bridge and the path as passing under it. The terrain grid carries the deck, so the space below is cut out here.
//   env.underpass: { way, cut: ring open to the paths at the `ends`, ends: [[a, b], …], deck: [x0, x1], floor: [[x, y], …], slab }
import { T, Soup, clamp, pointInRing, distToSegment, smoothstep } from './util.js';
import * as MT from './materials.js';

export class Underpass {
  constructor(cfg, terrain) {
    this.c = cfg; this.t = terrain; const xs = cfg.cut.map(p => p[0]), zs = cfg.cut.map(p => p[1]); this.box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const N = terrain.near, S = N.step, f = Math.floor, c = Math.ceil; // whole cells of the terrain grid that this module draws instead
    this.i0 = f((this.box[0] - 1 - N.x0) / S); this.i1 = c((this.box[1] + 1 - N.x0) / S); this.j0 = f((this.box[2] - 1 - N.z0) / S); this.j1 = c((this.box[3] + 1 - N.z0) / S);
    terrain.skipNear = (i, j) => i >= this.i0 && i < this.i1 && j >= this.j0 && j < this.j1;
    this.deckY = Math.min(...[0.3, 0.5, 0.7, 0.9].flatMap(k => [78, 79.6, 81.2].map(z => terrain.surface(cfg.deck[0] + (cfg.deck[1] - cfg.deck[0]) * k, z)))); this.soffit = this.deckY - cfg.slab;
    this.segs = cfg.cut.map((a, i) => [a, cfg.cut[(i + 1) % cfg.cut.length]]).map(([a, b]) => ({ a, b, end: cfg.ends.some(([p, q]) => (same(p, a) && same(q, b)) || (same(p, b) && same(q, a))) }));
    for (const s of this.segs) { const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), x = (s.a[0] + s.b[0]) / 2 + (s.b[1] - s.a[1]) / l * 0.2, z = (s.a[1] + s.b[1]) / 2 - (s.b[0] - s.a[0]) / l * 0.2; s.in = pointInRing(x, z, cfg.cut) ? 1 : -1; } // which side of an open end is within
  }
  near(x, z, m = 0) { const b = this.box; return x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m; }
  inside(x, z) { return this.near(x, z) && pointInRing(x, z, this.c.cut); }
  covered(x) { return x > this.c.deck[0] && x < this.c.deck[1]; }
  floor(x, z) { // the surveyed fall along the path, easing into the ground at the open ends
    const F = this.c.floor; let i = 1; while (i < F.length - 1 && F[i][0] < x) i++; const t = clamp((x - F[i - 1][0]) / (F[i][0] - F[i - 1][0]), 0, 1), y = F[i - 1][1] + (F[i][1] - F[i - 1][1]) * t;
    let d = 9, sw = 0, sh = 0; for (const s of this.segs) if (s.end) { const ux = s.b[0] - s.a[0], uz = s.b[1] - s.a[1], l = Math.hypot(ux, uz), t = ((x - s.a[0]) * ux + (z - s.a[1]) * uz) / l, q = clamp(t, 0, l) / l, p = [s.a[0] + ux * q, s.a[1] + uz * q], h = ((x - p[0]) * uz - (z - p[1]) * ux) / l * s.in, k = Math.hypot(Math.max(0, h), t < 0 ? -t : t > l ? t - l : 0); if (h > -0.6) { const g = this.t.surface(...(h < 0 ? [x, z] : p)), v = 1 / (k * k * k * k + 1e-6); d = Math.min(d, k); sw += v; sh += v * g; } }
    const w = sw ? 1 - smoothstep(0, 4, d) : 0; return w > 0 ? y + (sh / sw + 0.02 - y) * w : y;
  }
  // which level a car is on: { low } is kept by the car itself
  level(car) { if (!this.near(car.x, car.z, 4)) return car.low = false; if (this.inside(car.x, car.z)) { if (car.low === undefined || !car.wasIn) car.low = !this.covered(car.x) || car.y < this.soffit - 1; car.wasIn = true; } else { car.wasIn = false; if (!this.near(car.x, car.z, 2.6)) car.low = false; } return !!car.low; }
  ground(car, x, z) { return car.low && this.inside(x, z) ? this.floor(x, z) : this.t.surface(x, z); }
  // for a car below: true = wall, false = clear, null = outside the underpass, ask the ordinary map
  wall(x, z) { if (!this.near(x, z, 0.4)) return null; for (const s of this.segs) if (!s.end && distToSegment(x, z, ...s.a, ...s.b) < 0.12) return true; return this.inside(x, z) ? false : null; }
  // walls that a car on the ground above or beside may not cross, for the collision grid
  block(grid) { for (const s of this.segs) if (!s.end) { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); for (let k = 0; k <= L; k += 0.25) { const x = s.a[0] + (s.b[0] - s.a[0]) * k / L, z = s.a[1] + (s.b[1] - s.a[1]) * k / L; if (!this.covered(x) && this.t.surface(x, z) - this.floor(x, z) > 0.5) grid.fillCircle(x, z, 0.1); } } }

  build(groundMaterial) {
    const g = new T.Group(); g.name = 'underpass'; const N = this.t.near, S = N.step, C = this.c, y = (x, z) => N.drawn(x, z), add = (geo, m, name, cast = true) => { const o = new T.Mesh(geo, m); o.name = 'underpass:' + name; o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
    { // the ground round the cut, and on the deck, in 0.25 m squares
      const x0 = N.x0 + this.i0 * S, z0 = N.z0 + this.j0 * S, q = 0.25, w = Math.round((this.i1 - this.i0) * S / q), h = Math.round((this.j1 - this.j0) * S / q), pos = [], nor = [], uv = [], idx = [];
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = x0 + i * q, z = z0 + j * q, nx = (N.bilinear(x - S, z) - N.bilinear(x + S, z)) / (2 * S), nz = (N.bilinear(x, z - S) - N.bilinear(x, z + S)) / (2 * S), l = Math.hypot(nx, 1, nz); pos.push(x, y(x, z), z); nor.push(nx / l, 1 / l, nz / l); uv.push(x / 4, z / 4);
        if (i < w && j < h && (this.covered(x + q / 2) || !this.inside(x + q / 2, z + q / 2) || (this.segs.some(s => !s.end && distToSegment(x + q / 2, z + q / 2, ...s.a, ...s.b) < 0.18) && Math.abs(y(x + q / 2, z + q / 2) - this.floor(x + q / 2, z + q / 2)) < 0.5))) { const k = j * (w + 1) + i, W = w + 1; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); } }
      const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); m.setIndex(idx); add(m, groundMaterial, 'ground', false).name = 'terrain:near underpass';
    }
    const concO = new Soup(), concI = new Soup(), floorO = new Soup(), floorI = new Soup(), cope = new Soup(), dark = new Soup(), rods = [], TH = 0.34, [d0, d1] = C.deck;
    { // the floor in 0.25 m squares cut to the outline exactly; at the open ends whole squares, level with the ground there
      const q = 0.25, x0 = N.x0 + this.i0 * S, z0 = N.z0 + this.j0 * S, clip = (r, ax, lim, sg) => { const o = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], da = (a[ax] - lim) * sg, db = (b[ax] - lim) * sg; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
      for (let x = x0; x < N.x0 + this.i1 * S; x += q) for (let z = z0; z < N.z0 + this.j1 * S; z += q) for (const [a0, a1] of [[x, d0], [d0, d1], [d1, x + q]].map(([p, r]) => [Math.max(x, p), Math.min(x + q, r)])) { if (a1 - a0 < 1e-4) continue;
        const mx = x + q / 2, mz = z + q / 2, open = this.segs.some(s => s.end && distToSegment(mx, mz, ...s.a, ...s.b) < 0.2) && !this.segs.some(s => !s.end && distToSegment(mx, mz, ...s.a, ...s.b) < 0.2); let r = open ? [[a0, z], [a0, z + q], [a1, z + q], [a1, z]] : clip(clip(clip(clip(C.cut, 0, a0, 1), 0, a1, -1), 1, z, 1), 1, z + q, -1); if (r.length < 3) continue;
        let ar = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (Math.abs(ar) < 1e-5) continue; if (ar > 0) r = r.slice().reverse(); const to = (a0 + a1) / 2 > d0 && (a0 + a1) / 2 < d1 ? floorI : floorO; for (let i = 1; i < r.length - 1; i++) to.tri(...[r[0], r[i], r[i + 1]].map(p => [p[0], this.floor(...p), p[1]]), r[0], r[i], r[i + 1]); } }
    const top = (x, z) => this.covered(x) ? this.soffit : Math.max(y(x, z), this.floor(x, z)) + 0.14;
    for (const s of this.segs) if (!s.end) { // side walls: from the floor to the soffit, or to just above the bank they hold
      const [ax, az] = s.a, [bx, bz] = s.b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, mx = ax + ux * L / 2, mz = az + uz * L / 2, sd = this.inside(mx - uz * 0.3, mz + ux * 0.3) ? -1 : 1, ox = -uz * sd * TH, oz = ux * sd * TH; // (ox, oz): into the bank
      const cuts = new Set([0, L]); for (let k = 0.5; k < L; k += 0.5) cuts.add(k); for (const d of [d0, d1]) { const t = (d - ax) / (ux || 1e-9); if (t > 0 && t < L) { cuts.add(t - 0.001); cuts.add(t + 0.001); } } const K = [...cuts].sort((a, b) => a - b);
      for (let i = 1; i < K.length; i++) { const A = [ax + ux * K[i - 1], az + uz * K[i - 1]], B = [ax + ux * K[i], az + uz * K[i]], fa = this.floor(...A), fb = this.floor(...B), ta = top(...A), tb = top(...B), low = Math.min(ta - fa, tb - fb) < 0.16; if (low || K[i] - K[i - 1] < 0.01) continue;
        const q = (sp, p, r, h0, h1, k0, k1) => { const v = [[p[0], h0, p[1]], [r[0], h1, r[1]], [r[0], k1, r[1]], [p[0], k0, p[1]]], t = [[K[i - 1], h0], [K[i], h1], [K[i], k1], [K[i - 1], k0]]; sd > 0 ? sp.quad(v[3], v[2], v[1], v[0], t[3], t[2], t[1], t[0]) : sp.quad(...v, ...t); };
        q(this.covered((A[0] + B[0]) / 2) ? concI : concO, A, B, fa - 0.3, fb - 0.3, ta, tb);
        if (!this.covered((A[0] + B[0]) / 2)) { const o = 0.05, a0 = [A[0] - ox / TH * o, A[1] - oz / TH * o], b0 = [B[0] - ox / TH * o, B[1] - oz / TH * o], a1 = [A[0] + ox, A[1] + oz], b1 = [B[0] + ox, B[1] + oz], up = (p, r, p2, r2, h, k) => { const v = [[p[0], h, p[1]], [r[0], k, r[1]], [r2[0], k, r2[1]], [p2[0], h, p2[1]]], t = [[K[i - 1], 0], [K[i], 0], [K[i], TH], [K[i - 1], TH]]; const c = (v[1][0] - v[0][0]) * (v[3][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[3][0] - v[0][0]); c > 0 ? cope.quad(v[3], v[2], v[1], v[0], t[3], t[2], t[1], t[0]) : cope.quad(...v, ...t); };
          up(a0, b0, a1, b1, ta + 0.09, tb + 0.09); q(cope, a0, b0, ta - 0.01, tb - 0.01, ta + 0.09, tb + 0.09); const bk = (p, r) => { const v = [[p[0], ta - 0.5, p[1]], [r[0], tb - 0.5, r[1]], [r[0], tb + 0.09, r[1]], [p[0], ta + 0.09, p[1]]], t = [[0, 0], [0.5, 0], [0.5, 0.6], [0, 0.6]]; sd > 0 ? cope.quad(...v, ...t) : cope.quad(v[3], v[2], v[1], v[0], t[3], t[2], t[1], t[0]); }; bk(a1, b1);
          if (ta - fa > 1.1) { const m = [A[0] + ox * 0.55, A[1] + oz * 0.55], n = [B[0] + ox * 0.55, B[1] + oz * 0.55]; for (const h of [0.55, 1.05]) rods.push([[m[0], ta + 0.09 + h, m[1]], [n[0], tb + 0.09 + h, n[1]], 0.022]); if (Math.round(K[i - 1] * 2) % 3 === 0 || i === 1) rods.push([[m[0], ta, m[1]], [m[0], ta + 1.16, m[1]], 0.026]); } }
      }
    }
    // the deck: soffit, and an edge beam over each mouth
    const zs = x => { const h = []; for (const s of this.segs) if (!s.end) { const lo = Math.min(s.a[0], s.b[0]), hi = Math.max(s.a[0], s.b[0]); if (x >= lo - 1e-6 && x <= hi + 1e-6 && hi - lo > 1e-6) h.push(s.a[1] + (s.b[1] - s.a[1]) * (x - s.a[0]) / (s.b[0] - s.a[0])); } return [Math.min(...h), Math.max(...h)]; };
    const z0 = zs((d0 + d1) / 2)[0], z1 = zs((d0 + d1) / 2)[1], Y = this.soffit;
    const conc = concO; concI.quad([d0, Y, z0], [d1, Y, z0], [d1, Y, z1], [d0, Y, z1], [d0, z0], [d1, z0], [d1, z1], [d0, z1]);
    for (const [x, s] of [[d0, -1], [d1, 1]]) { const X = x + s * 0.18, t = Math.max(y(x, z0), y(x, z1), y(x, (z0 + z1) / 2)) + 0.2, a = z0 - 0.45, b = z1 + 0.45, u = (p, q) => [p, q]; const face = (xx, d) => { const v = [[xx, Y - 0.06, a], [xx, Y - 0.06, b], [xx, t, b], [xx, t, a]], w = [u(a, Y), u(b, Y), u(b, t), u(a, t)]; d > 0 ? conc.quad(v[3], v[2], v[1], v[0], w[3], w[2], w[1], w[0]) : conc.quad(...v, ...w); }; face(X, s); face(x - s * 0.12, -s);
      const lx = Math.min(X, x - s * 0.12), hx = Math.max(X, x - s * 0.12); conc.quad([lx, Y - 0.06, a], [hx, Y - 0.06, a], [hx, Y - 0.06, b], [lx, Y - 0.06, b], [0, a], [0.3, a], [0.3, b], [0, b]); cope.quad([lx - 0.03, t, b], [hx + 0.03, t, b], [hx + 0.03, t, a], [lx - 0.03, t, a], [0, b], [0.3, b], [0.3, a], [0, a]);
      for (const zz of [a, b]) { const w = [[lx, Y - 0.06, zz], [hx, Y - 0.06, zz], [hx, t, zz], [lx, t, zz]], q = [[0, 0], [0.3, 0], [0.3, 0.6], [0, 0.6]]; zz > a ? conc.quad(...w, ...q) : conc.quad(w[1], w[0], w[3], w[2], q[1], q[0], q[3], q[2]); } }
    // a channel along the foot of the south wall and a gully at the low end
    for (let x = d0 - 2; x < d1 + 2; x += 0.5) { const f = a => this.floor(a, z1 - 0.2) + 0.006; dark.quad([x, f(x), z1 - 0.12], [x + 0.5, f(x + 0.5), z1 - 0.12], [x + 0.5, f(x + 0.5), z1 - 0.26], [x, f(x), z1 - 0.26], [x, 0], [x + 0.5, 0], [x + 0.5, 0.1], [x, 0.1]); }
    { const x = d1 + 1.6, z = z1 - 0.55, f = this.floor(x, z) + 0.008; dark.quad([x - 0.22, f, z + 0.22], [x + 0.22, f, z + 0.22], [x + 0.22, f, z - 0.22], [x - 0.22, f, z - 0.22], [0, 0], [1, 0], [1, 1], [0, 1]); }
    const uvs = (s, k) => { const o = s.geometry(), u = o.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * k); return o; };
    const wm = MT.std('underpass:concrete', { tex: MT.concrete('underpass', { base: '#9b978d', tile: 2.4 }), rough: 0.93, envI: 0.18 }), fm = MT.std('underpass:floor', { tex: MT.gravel('underpass-floor', { base: '#8f8b85', tile: 3 }), rough: 0.96, envI: 0.12 });
    const lit = (m, k) => { const c = m.clone(); c.emissive = new T.Color('#ffdcae'); c.emissiveMap = m.map; c.emissiveIntensity = k; return c; }; // the light of the lamps on the inside, without a light source that every other surface would have to reckon with
    add(uvs(concO, 1 / 2.4), wm, 'walls'); add(uvs(concI, 1 / 2.4), lit(wm, 0.2), 'inside walls'); add(uvs(cope, 0.5), MT.std('underpass:cope', { tex: MT.concrete('underpass-cope', { base: '#b0aca1', tile: 2 }), rough: 0.9, envI: 0.2 }), 'coping'); { const o = uvs(floorO, 1 / 4); o.computeVertexNormals(); add(o, groundMaterial, 'floor', false).name = 'terrain:near underpass floor'; } add(uvs(floorI, 1 / 3), lit(fm, 0.24), 'inside floor', false); add(dark.geometry(), MT.std('underpass:drain', { color: '#3a3a38', rough: 0.95, envI: 0.05 }), 'drain', false);
    const im = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6), MT.std('underpass:rail', { color: '#1b1d1f', rough: 0.55, metal: 0.4 }), rods.length), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), D = new T.Vector3(); rods.forEach(([a, b, r], i) => { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = D.length(); Q.setFromUnitVectors(up, D.normalize()); M.compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, new T.Vector3(r, l, r)); im.setMatrixAt(i, M); }); im.castShadow = true; im.frustumCulled = false; im.name = 'underpass:rails'; g.add(im);
    // three bulkhead lights on the ceiling, on day and night
    const lm = new T.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffe2b0', emissiveIntensity: 1.6, roughness: 0.5 }), zc = (z0 + z1) / 2; for (const t of [0.2, 0.5, 0.8]) { const x = d0 + (d1 - d0) * t, o = new T.Mesh(new T.BoxGeometry(0.5, 0.09, 0.16), lm); o.position.set(x, Y - 0.05, zc); o.name = 'underpass:lamp'; g.add(o); }
    g.traverse(o => { o.userData.settled = true; }); return g;
  }
}
const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01;

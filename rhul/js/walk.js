// The visitor on foot: walking and running with weight, stopped by anything solid, and the body that is seen from behind.
import { T, clamp, wrapAngle, smoothstep } from './util.js';
import { buildCrowd, placeWalker, stride, hipHeight, HAS } from './crowd.js';
export const EYE = 1.62, WALK = 1.65, RUN = 4.3;
const R = 0.24, STEP = 0.12, UP = 0.42, DOWN = 0.75; // half a person's width; how far one move goes; the highest kerb or step up; the deepest step down

export class Walker {
  // world: { solid(x, z, low), surface(x, z), under, taken(x, z) }: what is in the way, the height of the ground, the underpass, and vehicles and people
  constructor(world) { this.w = world; this.x = this.z = this.y = this.h = this.view = this.v = 0; this.vx = this.vz = 0; this.stride = 0; this.step = 0; this.metres = 0; this.len = 0.6; this.wid = 0.6; this.run = false; this.bump = 0; }
  place(x, z, h) { this.x = x; this.z = z; this.h = this.view = h; this.v = this.vx = this.vz = 0; this.wasIn = undefined; this.low = undefined; this.y = this.w.surface(x, z); this.y = this.ground(x, z); }
  ground(x, z) { const U = this.w.under; if (U) { U.level(this); if (this.low && U.inside(x, z)) return U.floor(x, z); } const B = this.w.bridge, h = B ? B.on(x, z, this.y) : null; return h !== null ? Math.max(h, this.w.surface(x, z)) : this.w.surface(x, z); }
  get above() { const B = this.w.bridge, h = B ? B.on(this.x, this.z, this.y) : null; return h !== null ? h - this.w.surface(this.x, this.z) : 0; }
  get high() { return this.above > 0.6; } // on the footbridge or its steps
  clear(x, z) { // nothing solid at the feet or a little to either side
    const U = this.w.under, low = this.low && U; if (this.w.bridge && this.above > 0.12) return true; /* the railings are the edge: see ok() */ const hard = (X, Z) => { if (low) { const q = U.wall(X, Z); if (q !== null) return q; } return this.w.hard(X, Z); };
    if (hard(x, z) || (!low && this.w.posts(x, z))) return false; for (let k = 0; k < 8; k++) { const a = k * 0.7854; if (hard(x + Math.cos(a) * R, z + Math.sin(a) * R)) return false; } return true;
  }
  // a slim thing does not hold anybody who is moving away from it
  leaving(x, z) { const q = this.w.disc(x, z); return !!q && !this.w.hard(x, z) && Math.hypot(x - q[0], z - q[1]) > Math.hypot(this.x - q[0], this.z - q[1]) + 0.01; }
  ok(x, z, y) { const g = this.ground(x, z), d = g - y, B = this.w.bridge, h = B ? B.height(x, z, y) : null; if (h !== null && h - y > 0.62 && h - y < 1.95) return false; /* no headroom under the steps of the footbridge */ return d < UP && d > -DOWN && (this.clear(x, z) || this.leaving(x, z)) && !this.w.taken(x, z, this.squeeze > 0); }
  // the nearest place with room to stand
  spot(x, z, { from = 0, to = 40, room = 0.5 } = {}) { const low = this.low; this.low = false; let r0 = null; for (let r = from; r <= to && !r0; r += r < 6 ? 0.5 : 1.5) for (let k = 0, n = Math.max(8, Math.ceil(r * 4)); k < n && !r0; k++) { const a = k / n * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.clear(X, Z) && !this.w.taken(X, Z) && [0, 1.57, 3.14, 4.71].every(b => !this.w.solid(X + Math.cos(b) * room, Z + Math.sin(b) * room))) r0 = [X, Z]; } this.low = low; return r0; }
  // round something slim that stands in the way, a post, a tree or a person: along its edge, on the side that is nearer to where one is going
  round(ux, uz, e, y) {
    const q = this.w.disc(this.x + ux * e, this.z + uz * e); if (!q) return false; let rx = this.x - q[0], rz = this.z - q[1]; const l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; const cross = ux * rz - uz * rx; if (Math.abs(cross) > 0.25 || !this.side) this.side = cross >= 0 ? 1 : -1;
    for (const s of [this.side, -this.side]) { let tx = -rz * -s, tz = rx * -s; if (Math.abs(cross) > 0.25 && tx * ux + tz * uz < 0) continue; const X = this.x + tx * e * 0.8, Z = this.z + tz * e * 0.8, dx = X - q[0], dz = Z - q[1], d = Math.hypot(dx, dz) || 1, R1 = Math.max(d, q[2] + 0.01), nx = q[0] + dx / d * R1, nz = q[1] + dz / d * R1; if (this.ok(nx, nz, y)) { this.x = nx; this.z = nz; this.side = s; return true; } } return false;
  }
  // k: { f: forward, s: to the right (each -1..1), run }, seen from the direction the camera looks (this.view)
  update(dt, k = {}) {
    const f = k.f || 0, s = k.s || 0, l = Math.hypot(f, s), go = l > 0.05, top = (k.run ? RUN : WALK) * Math.min(1, l) * (k.pace || 1) * (k.eyes && f < 0 ? 0.7 : 1); this.step = 0; this.bump = Math.max(0, this.bump - dt);
    const a = this.view, wx = go ? (Math.sin(a) * f - Math.cos(a) * s) / l * top : 0, wz = go ? (Math.cos(a) * f + Math.sin(a) * s) / l * top : 0;
    // a body has weight: it takes about half a second to reach walking pace, longer to run, and a step or two to stop
    const ax = wx - this.vx, az = wz - this.vz, d = Math.hypot(ax, az), rate = (go ? (k.run ? 5.2 : 3.6) : this.v > 2.4 ? 6.5 : 4.6) * dt, q = d > rate ? rate / d : 1; this.vx += ax * q; this.vz += az * q; this.v = Math.hypot(this.vx, this.vz); if (this.v < 0.03 && !go) this.vx = this.vz = this.v = 0;
    // turning: quicker on the spot than at a run
    if (k.eyes) this.h = this.view; else if (go) { const want = Math.atan2(wx, wz), dh = wrapAngle(want - this.h), m = (this.v > 2.4 ? 5.5 : 8) * dt; this.lastTurn = clamp(dh, -m, m); this.h = wrapAngle(this.h + this.lastTurn); } else this.lastTurn = 0;
    if (this.v > 0) {
      let left = this.v * dt, moved = 0; const ux = this.vx / this.v, uz = this.vz / this.v, stuck = !this.clear(this.x, this.z) || this.w.taken(this.x, this.z);
      while (left > 1e-4) { const e = Math.min(STEP, left); left -= e; const g = this.ground(this.x, this.z), t = (x, z) => stuck ? !this.w.hard(x, z) || this.w.hard(this.x, this.z) : this.ok(x, z, g); let hit = false;
        if (t(this.x + ux * e, this.z + uz * e)) { this.x += ux * e; this.z += uz * e; moved += e; }
        else { hit = true; let done = stuck ? false : this.round(ux, uz, e, g); if (done) { moved += e * 0.8; continue; } const pr = this.pref || 1; for (const o of [0.45, -0.45, 0.9, -0.9, 1.3, -1.3, 1.5, -1.5].map(v => v * pr)) { const c = Math.cos(o), n = Math.sin(o), dx = ux * c - uz * n, dz = uz * c + ux * n, m = Math.max(e * c, e * 0.22); if (t(this.x + dx * m, this.z + dz * m)) { this.x += dx * m; this.z += dz * m; moved += m; done = true; this.pref = Math.sign(o); break; } } if (!done) { this.vx *= 0.3; this.vz *= 0.3; this.bump = 0.3; break; } }
        if (hit) { this.vx *= 0.985; this.vz *= 0.985; } }
      this.metres += moved; const half = this.v > 2.6 ? 1.3 : 0.68 + this.v * 0.04, was = Math.floor(this.stride); this.stride += moved / half; if (Math.floor(this.stride) !== was) this.step = Math.floor(this.stride) % 2 ? 1 : -1;
    }
    // held up by people: after a moment they make room
    this.jam = go && this.v < 0.35 ? (this.jam || 0) + dt : 0; if (this.jam > 0.7) { this.jam = 0; this.squeeze = 1.6; } this.squeeze = Math.max(0, (this.squeeze || 0) - dt);
    const y = this.ground(this.x, this.z), e = y - this.y; this.y += Math.abs(e) > 1.5 ? e : e * Math.min(1, dt * 13); this.run = this.v > 2.4;
  }
}

// the visitor as others see them: an invented person in plain clothes, drawn like everybody else on the campus
export function buildVisitor(scene, phone) {
  const g = new T.Group(); g.name = 'visitor'; scene.add(g); const on = (...k) => k.reduce((s, q) => s + 2 ** HAS[q], 0);
  const M = buildCrowd(g, [{ fem: 0.1, girth: -0.1, mask: on('short', 'bag', 'collar'), top: '#27435c', leg: '#2b2f38', skin: '#b98560', hair: '#1d1713', shoe: '#e6e3dc', trim: '#d8d3c8', bag: '#7a3f22', sleeve: 0, legs: 0, pattern: 2, seed: 0.37 }], { name: 'visitor', phone, near: 30, mid: 90 }).M;
  const O = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), V = new T.Vector3(), S = new T.Vector3(1, 1, 1), zero = new T.Matrix4().makeScale(0, 0, 0), a = {}, b = {}; let amt = 0, r = 0, lean = 0, look = 0, tm = 0;
  return { group: g, hide() { M.torso.setMatrixAt(0, zero); g.visible = false; },
    pose(w, dt) {
      g.visible = true; tm += dt; const k = Math.min(1, dt * 9); amt += (Math.min(1, w.v / 1.1) - amt) * k; r += (smoothstep(2.0, 2.9, w.v) - r) * k; lean += (clamp((w.lastTurn || 0) / Math.max(dt, 1e-3) * w.v * 0.012, -0.16, 0.16) - lean) * Math.min(1, dt * 5);
      let dv = wrapAngle(w.view - w.h); if (Math.abs(dv) > 1.9) dv = 0; look += (clamp(dv, -1, 1) - look) * Math.min(1, dt * 4); const ph = w.stride * Math.PI; stride(ph, amt, 0, a); if (r > 0.01) { stride(ph, 1, 1, b); for (const q of ['thigh', 'knee', 'foot', 'arm', 'elbow']) for (const i of [0, 1]) a[q][i] += (b[q][i] - a[q][i]) * r; a.twist += (b.twist - a.twist) * r; a.sway += (b.sway - a.sway) * r; }
      const sit = w.sit || 0, mix = (a, b) => a + (b - a) * sit, two = (l, v) => l.map((q, i) => mix(q, v[i])), still = 1 - amt, br = Math.sin(tm * 1.5) * 0.012, hip = hipHeight(a) - 0.004 + 0.045 * r * Math.abs(Math.sin(ph)); O.compose(V.set(w.x, w.y + (w.sitY || 0) * sit, w.z), Q.setFromEuler(E.set(0, w.h, -lean)), S);
      placeWalker(M, 0, O, { hip: mix(hip, w.seatHip || 0.5), lean: 0.03 * amt + 0.13 * r + br * still, twist: a.twist + still * Math.sin(tm * 0.35) * 0.04, sway: a.sway + still * Math.sin(tm * 0.35) * 0.02, nod: 0.03 + br, turn: -look * (0.5 + 0.5 * still), thigh: two([-a.thigh[0], -a.thigh[1]], [-1.5, -1.5]), knee: two(a.knee, [1.45, 1.45]), foot: two([a.thigh[0] - a.knee[0] - a.foot[0], a.thigh[1] - a.knee[1] - a.foot[1]], [0.05, 0.05]), arm: two([-a.arm[0], -a.arm[1]], [-0.42, -0.38]), elbow: two(a.elbow, [0.95, 1]), foreIn: two([0.06, 0.06], [0.33, 0.33]) });
    } };
}

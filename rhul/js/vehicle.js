// The visitor's car, a black executive saloon without badges (vehicles.js); its plates carry the owner's first name, not a registration, and its driving model.
import { clamp, wrapAngle, distToSegment } from './util.js';
import { CLS } from './ground.js';
import { buildCarModel, carPaint } from './vehicles.js';
import { Springs } from './ride.js';

export function buildCar() {
  return buildCarModel('saloon', { paint: carPaint('#030405', { metalness: 0, roughness: 0.3, envMapIntensity: 0.8 }), badge: false });
}

// ------------------------------------------------------------------ driving model
// A kinematic bicycle model with frame-rate independent sub-stepping. Collisions sample the car's outline against
// the occupancy grid; on contact the car slides along the obstacle instead of stopping dead or passing through.
export class Driver {
  constructor({ grid, lc, a30, roadNodes, roadEdges, terrain, noEntry = null, noEntryLines = [] }) {
    this.lines = noEntryLines; // lines that may be crossed one way only: [x, z, half width, allowed x, allowed z, message]
    this.terrain = terrain; this.noEntry = noEntry; // noEntry(x, z): pedestrian zones closed to vehicles in every mode
    this.grid = grid; this.lc = lc; this.a30 = a30; this.roadNodes = roadNodes; this.roadEdges = roadEdges;
    this.x = 0; this.z = 0; this.h = 0; this.v = 0; this.steer = 0; this.roadRules = true; this.wheelRot = 0;
    this.len = 4.9; this.wid = 1.96; this.dyn = null; /* dyn(x, z): inside another vehicle */ this.wheelbase = 2.85; this.fa = this.ra = 1.425; /* front and rear axle from the middle */ this.track = 0.95; this.R = 0.345; this.lock = 0.55; this.pull = 4.2; this.doorAt = [0.1]; this.big = false; this.view = null; this.lastHit = 0; this.autopilot = false; this.manoeuvring = false;
    this.springs = new Springs(); this.pedals = {}; this.gas = this.stop = 0; this.stand = 1; this.last = 0; this.on = null; this.kerb = 0; this.turned = 0; this.rough = false;
  }
  // another vehicle under the same driver: its size, axles, lock and springs (garage.js)
  fit(q) { this.len = q.len; this.wid = q.wid; this.fa = q.axles[0]; this.ra = -q.axles[1]; this.wheelbase = this.fa + this.ra; this.track = q.wid / 2 - 0.05; this.R = q.R; this.lock = q.lock; this.pull = q.pull; this.doorAt = q.doorAt; this.big = q.len > 6; this.view = q.view; this.springs = new Springs(q.springs || {}); this.on = null; this.steer = 0; this.sit(1); }
  place(x, z, h) { this.x = x; this.z = z; this.h = h; this.v = 0; this.steer = 0; this.gas = this.stop = 0; this.stand = 1; this.on = null; this.sit(1); }
  // rest the four wheels on the ground: height, pitch and roll from the surface under each wheel
  sit(dt) {
    const T_ = this.terrain; if (!T_) { this.y = 0; this.pitch = this.roll = 0; return; }
    if (this.under) this.under.level(this);
    const s = Math.sin(this.h), c = Math.cos(this.h), a = this.fa, e = this.ra, b = this.track, P = (f, r) => { const X = this.x + s * f - c * r, Z = this.z + c * f + s * r; return this.under && this.low ? this.under.ground(this, X, Z) : T_.surface(X, Z); };
    const fr = P(a, b), fl = P(a, -b), rr = P(-e, b), rl = P(-e, -b), k = Math.min(1, dt * 14);
    const y = ((fr + fl) * e + (rr + rl) * a) / 2 / (a + e), p = -Math.atan2((fr + fl - rr - rl) / 2, a + e), ro = Math.atan2((fl + rl - fr - rr) / 2, 2 * b);
    this.y = y; this.pitch = Number.isFinite(this.pitch) ? this.pitch + (p - this.pitch) * k : p; this.roll = Number.isFinite(this.roll) ? this.roll + (ro - this.roll) * k : ro;
  }
  onA30(x, z) { const A = this.a30; for (let i = 0; i < A.length - 1; i++) if (distToSegment(x, z, A[i][0], A[i][1], A[i + 1][0], A[i + 1][1]) < 9) return true; return false; }
  surface(x, z) { return this.lc.at(x, z); }
  // speed limit (m/s) where the car is: 40 mph on Egham Hill, 20 mph on campus roads, walking pace off-road in free-roam
  limit() {
    const c = this.surface(this.x, this.z);
    if (c === CLS.ROAD) return this._a30 ? 17.9 : 9.0;
    if (c === CLS.PAVING || c === CLS.PATH) return 4.5;
    return 4.0;
  }
  // would moving from one place to another take a bumper across a no-entry line the wrong way?
  wrongWay(x0, z0, h0, x1, z1, h1) {
    for (const [lx, lz, w, ax, az, msg] of this.lines) for (const f of [this.len / 2, -this.len / 2]) {
      const p = [x0 + Math.sin(h0) * f - lx, z0 + Math.cos(h0) * f - lz], q = [x1 + Math.sin(h1) * f - lx, z1 + Math.cos(h1) * f - lz];
      if (p[0] * ax + p[1] * az >= 0 && q[0] * ax + q[1] * az < 0 && Math.abs(q[0] * az - q[1] * ax) < w) { this.atNoEntry = true; this.noEntryText = msg; return true; }
    }
    return false;
  }
  blockedAt(x, z, h) {
    const c = Math.cos(h), s = Math.sin(h), hl = this.len / 2, hw = this.wid / 2;
    // forward (sin h, cos h); right (-cos h, sin h)
    const pts = [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw], [hl, 0], [-hl, 0], [0, hw], [0, -hw], [hl * 0.5, hw], [hl * 0.5, -hw], [-hl * 0.5, hw], [-hl * 0.5, -hw]]; if (this.big) for (const f of [0.25, 0.75, -0.25, -0.75]) pts.push([hl * f, hw], [hl * f, -hw]);
    let n = 0;
    const rules = this.roadRules && !this.autopilot, ins = 0.75; // the body may overhang a kerb slightly
    for (const [f, r] of pts) {
      const px = x + s * f - c * r, pz = z + c * f + s * r;
      if (this.under && this.low) { const w = this.under.wall(px, pz); if (w === true) { n++; continue; } if (w === false) continue; } // below the road
      if (this.grid.isSolid(px, pz, this.autopilot && this.manoeuvring) || this.grid.carless(px, pz)) { n++; continue; }
      if (this.dyn && !this.autopilot && this.dyn(px, pz)) { n++; continue; }
      if (this.noEntry && this.noEntry(px, pz)) { n++; this.atNoEntry = true; continue; }
      const qx = x + s * f * (1 - ins / hl) - c * r * (1 - ins / hw), qz = z + c * f * (1 - ins / hl) + s * r * (1 - ins / hw);
      if (rules) { const k = this.surface(qx, qz); if (k !== CLS.ROAD) n++; }
      else if (this.surface(qx, qz) === CLS.OUTSIDE && !this.autopilot) n++;
    }
    return n;
  }
  update(dt, input) {
    if (!(dt > 0)) return;
    if (!Number.isFinite(this.v)) this.v = 0;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps;
    this._a30 = this.onA30(this.x, this.z);
    const vmax = this.limit(), v0 = this.v, h0 = this.h; this.kerb = 0;
    for (let k = 0; k < steps; k++) { if (input.hands) this.feet(h, input); this.step(h, input.hands ? this.pedals : input, vmax, !!input.hands); }
    this.wheelRot += this.v * dt / this.R; this.sit(dt);
    // what the body feels: pulling away, braking, bends, kerbs and rough ground
    const q = this.springs, dh = wrapAngle(this.h - h0); this.turned = dh; this.wheelsOn(input.hands); q.update(dt, (this.v - v0) / dt, this.v * dh / dt); const c = this.surface(this.x, this.z); this.rough = c !== CLS.ROAD && Math.abs(this.v) > 0.5; if (this.rough) q.knock((Math.random() - 0.5) * 0.05 * Math.min(1.5, Math.abs(this.v) / 3), (Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.03);
  }
  // a driver's feet: keys are on or off, but pedals are pressed and released over a moment, and the car stands still before it is put into reverse (or out of it)
  feet(dt, i) {
    const p = this.pedals; let up = i.throttle || 0, dn = i.brake || 0; const still = Math.abs(this.v) < 0.12; this.stand = still ? this.stand + dt : 0;
    const go = up && this.v > -0.12 ? up : 0, back = dn && this.v < 0.12 ? dn : 0, stop = (dn && this.v >= 0.12) || (up && this.v <= -0.12) ? 1 : 0, ready = this.stand > 0.28 || !still;
    this.gas += clamp((go || back ? (still && !ready && this.last && this.last !== (go ? 1 : -1) ? 0 : 1) : 0) - this.gas, -6 * dt, 2.6 * dt); this.stop += clamp(stop - this.stop, -7 * dt, 3.2 * dt); if (go && this.v > 0.2) this.last = 1; if (back && this.v < -0.2) this.last = -1;
    p.steer = i.steer || 0; p.handbrake = !!i.handbrake; p.throttle = go ? this.gas : 0; p.brake = back ? this.gas : 0; p.slow = stop ? this.stop : 0;
  }
  // each wheel feels it when it goes up or down a kerb
  wheelsOn(hands) {
    const s = Math.sin(this.h), c = Math.cos(this.h), a = this.fa, e = this.ra, b = this.track - 0.15, now = [[a, b], [a, -b], [-e, b], [-e, -b]].map(([f, r]) => this.surface(this.x + s * f - c * r, this.z + c * f + s * r) === CLS.ROAD), was = this.on; this.on = now; if (!was) return;
    now.forEach((o, i) => { if (o === was[i] || Math.abs(this.v) < 0.25) return; const k = Math.min(1, Math.abs(this.v) / 3), up = was[i] ? 1 : -1; this.springs.knock(up * 0.16 * k, (i < 2 ? -1 : 1) * up * 0.1 * k, (i % 2 ? 1 : -1) * up * 0.12 * k); this.kerb = Math.max(this.kerb, k); if (hands && up > 0) this.v *= 0.93; });
  }
  step(dt, { throttle = 0, brake = 0, steer = 0, handbrake = false, slow = 0 }, vmax, hands = false) {
    // longitudinal
    let a = 0;
    if (throttle > 0) a = this.v < -0.3 ? 9 * throttle : this.pull * throttle * (1 - Math.max(0, this.v) / (vmax + 0.01));
    if (brake > 0) a = this.v > 0.3 ? -9.5 * brake : -3.0 * brake * (1 - Math.max(0, -this.v) / 5);
    const decel = (rate) => { const dv = Math.min(Math.abs(this.v), rate * dt); this.v -= Math.sign(this.v) * dv; };
    if (hands) { if (handbrake) decel(6.5); else if (slow) decel(0.8 + 8 * slow); else if (!throttle && !brake) decel(Math.abs(this.v) < 1.5 ? 0.9 : 0.55 + 0.012 * this.v * this.v); else this.v += a * dt; }
    else if (handbrake) decel(12); else if (!throttle && !brake) decel(1.6); else this.v += a * dt;
    if (this.v > vmax) this.v = Math.max(vmax, this.v - 6 * dt); // slow down smoothly when entering a slower surface
    this.v = clamp(this.v, -5, 25);
    // steering: rate-limited, with less lock at speed
    let maxLock = this.lock * (1 - 0.65 * Math.min(1, Math.abs(this.v) / 18)); if (hands && Math.abs(this.v) > 2) maxLock = Math.min(maxLock, Math.atan(this.wheelbase * 5.2 / (this.v * this.v))); // no more than the tyres can hold
    const want = clamp(steer, -1, 1) * maxLock;
    { const r = (hands ? (want * this.steer < 0 || Math.abs(want) < Math.abs(this.steer) ? 2.4 : 1.35 - 0.6 * Math.min(1, Math.abs(this.v) / 14)) : 2.2) * dt; this.steer += clamp(want - this.steer, -r, r); }
    // kinematic bicycle model about the rear axle (as a real car pivots), expressed for the car's centre
    const yaw = this.v / this.wheelbase * Math.tan(this.steer), ra = this.ra;
    const rx = this.x - Math.sin(this.h) * ra, rz = this.z - Math.cos(this.h) * ra;
    const nh = this.h + yaw * dt;
    const nrx = rx + Math.sin(this.h + yaw * dt / 2) * this.v * dt, nrz = rz + Math.cos(this.h + yaw * dt / 2) * this.v * dt;
    const nx = nrx + Math.sin(nh) * ra, nz = nrz + Math.cos(nh) * ra;
    if (!this.autopilot && this.lines.length && this.wrongWay(this.x, this.z, this.h, nx, nz, nh)) { this.v = 0; this.lastHit = performance.now(); return; }
    const now = this.blockedAt(this.x, this.z, this.h);
    const tryMove = (x, z, hh) => { const b = this.blockedAt(x, z, hh); return b === 0 || b < now; };
    if (tryMove(nx, nz, nh)) { this.x = nx; this.z = nz; this.h = nh; return; }
    // slide: keep the component of motion along the obstacle
    if (tryMove(nx, this.z, nh)) { this.x = nx; this.h = nh; this.v *= 0.96; this.lastHit = performance.now(); return; }
    if (tryMove(this.x, nz, nh)) { this.z = nz; this.h = nh; this.v *= 0.96; this.lastHit = performance.now(); return; }
    if (tryMove(this.x, this.z, nh)) { this.h = nh; }
    this.v = -this.v * 0.15; this.lastHit = performance.now();
  }
  // move to the nearest point on the road network, facing along the road
  resetToRoad() {
    let best = null, bd = 1e9;
    for (const e of this.roadEdges) { const p = e[4]; for (let i = 0; i < p.length - 1; i++) { const d = distToSegment(this.x, this.z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]); if (d < bd) { bd = d; best = [p[i], p[i + 1]]; } } }
    if (!best) return;
    const [a, b] = best, dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = clamp(((this.x - a[0]) * dx + (this.z - a[1]) * dz) / L2, 0, 1);
    let x = a[0] + dx * t, z = a[1] + dz * t, h = Math.atan2(dx, dz);
    if (Math.abs(wrapAngle(h - this.h)) > Math.PI / 2) h += Math.PI;
    const save = this.roadRules; this.roadRules = false;
    for (let k = 0; k < 20 && this.blockedAt(x, z, h); k++) { x += Math.sin(h) * 1.5; z += Math.cos(h) * 1.5; }
    this.roadRules = save;
    this.place(x, z, h);
  }
}

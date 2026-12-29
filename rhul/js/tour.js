// Guided tour: drives the car along real roads (shortest routes on the road graph) between stops, then shows each
// landmark with a slow cinematic camera move while its information card is displayed.
// The car never teleports; pedestrian-only places (the quads, Founder's Square) are shown from the air while the car waits on the road.
import { T, clamp } from './util.js';
import { smoothPath, Follower } from './router.js';

// chase views for the tour: metres behind, to the side, above
const CHASE = [[15, 4, 8.5], [15, -4, 8.5], [12, 0, 5], [9, 0, 3]];

export class Tour {
  constructor({ router, driver, rig, foliage = () => 0, junction = null, onStop, onState }) {
    this.junction = junction; this.lights = [];
    this.foliage = foliage;
    this.router = router; this.driver = driver; this.rig = rig; this.onStop = onStop; this.onState = onState;
    this.stops = []; this.active = false; this.paused = false; this.k = 0; this.phase = 'idle'; this.t = 0; this.follow = null; this.route = null;
    this.autopilot = null; // single-destination drive ("Drive there")
  }
  // through the signalled crossroads in the proper lane; the lights on the way are kept so that the car can stop at them
  lane(pts) {
    const j = this.junction, q = j ? j.reroute(pts) : { pts, lane: () => false }, p = this.keepLeft(smoothPath(q.pts, 2), q.lane); this.lights = j ? j.lightsOn({ pts: p }) : []; return p;
  }
  // on two-way roads the car keeps to the left half, so that it can pass what comes the other way. The routes run down the middle of the road; the shift grows and fades over about 15 m
  keepLeft(p, inLane) {
    const R = this.router, G = this.driver.grid, n = p.length; if (n < 8) return p; const off = p.map(([x, z], i) => { if (inLane(x, z)) return 0; const q = R.nearest(x, z), e = q && R.edges[q.edge]; return !e || e[5] || i < 4 ? 0 : clamp(e[3] / 2 - 0.98 - 0.3, 0, 1.9); }), W = 5;
    // not in bends, junctions or roundabouts, where the middle line is already the car's own path
    const dir = i => { const a = p[clamp(i, 0, n - 2)], b = p[clamp(i, 0, n - 2) + 1]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }; for (let i = 0; i < n; i++) { let t = 0; for (let k = -4; k < 4; k++) { const d = dir(i + k + 1) - dir(i + k); t += Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); } if (t > 0.4) off[i] = 0; }
    const lo = off.map((_, i) => { let m = 9; for (let k = -3; k <= 3; k++) m = Math.min(m, off[clamp(i + k, 0, n - 1)]); return m; }), so = lo.map((_, i) => { let s = 0, w = 0; for (let k = -W; k <= W; k++) { const g = 1 - Math.abs(k) / (W + 1); s += lo[clamp(i + k, 0, n - 1)] * g; w += g; } return s / w; }), room = new Array(n).fill(0);
    return p.map(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l; let o = so[i]; const tight = d => { for (let f = -1.5; f <= 1.5; f += 0.5) for (let u = 0; u <= 1.5; u += 0.25) if (G.isSolid(x + nx * (d + u) + dx / l * f, z + nz * (d + u) + dz / l * f)) return true; return false; }; while (o > 0.05 && tight(o)) o -= 0.15; room[i] = Math.max(0, o); return null; }) && p.map(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let o = 9; for (let k = -2; k <= 2; k++) o = Math.min(o, room[clamp(i + k, 0, n - 1)] + Math.abs(k) * 0.25); return [x + dz / l * o, z - dx / l * o]; });
  }
  setStops(stops) { this.stops = stops; }
  start(from = 0) { this.framed = null; this.active = true; this.paused = false; this.k = from; this.autopilot = null; this.rig.setMode('cinematic'); this.beginLeg(); this.emit(); }
  stop(reason = 'stopped') { if (!this.active && !this.autopilot) return; this.active = false; this.autopilot = null; this.phase = 'idle'; this.route = null; if (this.rig.mode === 'cinematic') this.rig.setMode('chase'); this.emit(reason); }
  pause() { if (!this.active) return; this.paused = !this.paused; this.emit(); }
  skip() {
    if (!this.active) return;
    if (this.phase === 'dwell') { this.next(); return; }
    this.k = Math.min(this.stops.length - 1, this.k + 1); this.beginLeg(); this.emit();
  }
  next() { if (this.k >= this.stops.length - 1) { this.stop('finished'); return; } this.k++; this.beginLeg(); this.emit(); }
  beginLeg() {
    const s = this.stops[this.k], d = this.driver;
    if (s.stay || !s.approach) { this.phase = 'dwell'; this.t = 0; this.follow = null; this.route = null; this.onStop && this.onStop(s, this.k); return; }
    const goal = this.router.nearestClear(s.approach[0], s.approach[1], d.grid, 4, [d.x, d.z]);
    const r = this.router.route(d.x, d.z, goal[0], goal[1], d.h);
    if (!r || r.pts.length < 2) { this.phase = 'dwell'; this.t = 0; this.onStop && this.onStop(s, this.k); return; }
    this.route = this.lane(r.pts); this.follow = new Follower(this.route); this.phase = 'drive'; this.t = 0;
  }
  // drive to a single destination ("Drive there" from the map or info panel)
  driveTo(x, z, label) {
    this.active = false; const d = this.driver, goal = this.router.nearestClear(x, z, d.grid, 4, [d.x, d.z]), r = this.router.route(d.x, d.z, goal[0], goal[1], d.h);
    if (!r) return false;
    this.route = this.lane(r.pts); this.autopilot = { follow: new Follower(this.route), label, x, z }; this.phase = 'drive';
    this.emit(); return true;
  }
  remainingLabel() {
    const f = this.autopilot ? this.autopilot.follow : this.follow; if (!f) return '';
    const m = f.remaining(); return m > 950 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m';
  }
  emit(reason) { this.onState && this.onState({ active: this.active, paused: this.paused, phase: this.phase, k: this.k, n: this.stops.length, stop: this.stops[this.k], autopilot: this.autopilot, reason }); }
  // returns driver input, or null when the user is in control
  update(dt) {
    const d = this.driver;
    d.autopilot = !!(this.autopilot || (this.active && this.phase === 'drive')); // routes follow road centrelines, so kerbs are not enforced
    const fl = this.autopilot ? this.autopilot.follow : this.follow;
    d.manoeuvring = !!(d.autopilot && fl && (fl.turn || fl.recover > 0));
    if (this.autopilot) {
      const c = this.autopilot.follow.control(d, 9, dt); this.unstick(dt);
      if (this.autopilot.follow.done) { const ap = this.autopilot, far = Math.hypot(d.x - ap.x, d.z - ap.z), lab = ap.label + (far > 60 ? '. This is the nearest road; the last ' + Math.round(far / 10) * 10 + ' m are on foot' : ''); this.autopilot = null; this.route = null; this.phase = 'idle'; this.emit('arrived:' + lab); return { brake: 1 }; }
      return c;
    }
    if (!this.active) return null;
    const s = this.stops[this.k];
    if (this.paused) { this.cinePause(dt); return { brake: 1, handbrake: true }; }
    if (this.phase === 'drive') {
      const c = this.follow.control(d, 9, dt);
      this.cineChase(dt); this.unstick(dt);
      if (this.follow.done) { this.phase = 'dwell'; this.t = 0; this.onStop && this.onStop(s, this.k); this.emit(); }
      return c;
    }
    // dwell: hold the car, fly the camera round the landmark
    this.t += dt;
    this.cineOrbit(s, this.t);
    if (this.t > (s.dwell || 12)) this.next();
    return { brake: 1, handbrake: true };
  }
  // follow the car from behind; where tree crowns would hide it, come lower and closer
  cineChase(dt) {
    const d = this.driver, c = this.rig.cine, fx = Math.sin(d.h), fz = Math.cos(d.h);
    const set = o => { c.pos.set(d.x - fx * o[0] + fz * o[1], d.y + o[2], d.z - fz * o[0] - fx * o[1]); c.target.set(d.x + fx * 10, d.y + 1.5, d.z + fz * 10); };
    this.shotT = (this.shotT || 0) - dt;
    if (!(this.shotT > 0)) {
      this.shotT = 0.6; let best = 1e9; const now = this.shot; this.shot = CHASE[0];
      for (const o of CHASE) { set(o); const f = this.foliage(c.pos, c.target, 2) + (o === now ? -0.5 : 0) + CHASE.indexOf(o) * 0.2; if (f < best) { best = f; this.shot = o; } }
    }
    set(this.shot);
  }
  // last resort: if the car has not moved for 15 seconds (a turn that does not fit the road), set it on its route facing the right way
  unstick(dt) {
    const d = this.driver, q = this._q || (this._q = { x: d.x, z: d.z, t: 0 }); if (Math.hypot(d.x - q.x, d.z - q.z) > 2.5) { q.x = d.x; q.z = d.z; q.t = 0; return; }
    q.t += dt; if (q.t < 15 || !this.route) return; q.t = 0;
    let bi = 0, bd = 1e9; this.route.forEach((p, i) => { const e = Math.hypot(p[0] - d.x, p[1] - d.z); if (e < bd) { bd = e; bi = i; } });
    for (let i = bi; i < Math.min(this.route.length - 2, bi + 40); i++) { const a = this.route[i], b = this.route[i + 2], h = Math.atan2(b[0] - a[0], b[1] - a[1]); if (!d.blockedAt(a[0], a[1], h)) { d.place(a[0], a[1], h); const f = new Follower(this.route.slice(i)); if (this.autopilot) this.autopilot.follow = f; else this.follow = f; return; } }
  }
  cinePause() { /* keep the current camera */ }
  cineOrbit(s, t) {
    const c = this.rig.cine, v = s.view || {}, ty = v.ty || 6, g = this.rig.gy(s.focus[0], s.focus[1]), spin = v.spin ?? 0.12;
    const set = (a, r, h) => { c.pos.set(s.focus[0] + Math.sin(a) * r, g + h, s.focus[1] + Math.cos(a) * r); c.target.set(s.focus[0], g + ty, s.focus[1]); };
    if (this.framed !== s) { // choose the start angle and height with the least foliage in the way over the whole move
      this.framed = s; const r = v.r || 60, h = v.h || 25, a0 = v.yaw ?? Math.atan2(this.driver.x - s.focus[0], this.driver.z - s.focus[1]), T1 = s.dwell || 12; let best = 1e9;
      for (const up of [1, 1.35, 1.8, 2.4, 3.1]) for (let k = 0; k < 16; k++) {
        const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8; let f = Math.abs(off) * 0.5 + (up - 1) * 3;
        for (let q = 0; q <= 10 && f < best; q++) { set(a0 + off + spin * T1 * q / 10, r, h * up); f += this.foliage(c.pos, c.target); }
        if (f < best) { best = f; this.frame = [a0 + off, r, h * up]; }
      }
    }
    const [a, r, h] = this.frame; set(a + t * spin, r, h);
    void clamp; void T;
  }
}

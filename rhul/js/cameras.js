// Camera modes: chase, driver (first person), drone (elevated free look), orbit (architectural inspection) and
// cinematic (driven by the guided tour). Switching blends smoothly from the previous view.
import { T, clamp, lerp, wrapAngle } from './util.js';

export const MODES = ['chase', 'driver', 'drone', 'orbit'];
export const FOOT_MODES = ['walk', 'eyes', 'drone', 'orbit']; // on foot: from behind, and through the visitor's own eyes
export const MODE_LABEL = { walk: 'Behind', eyes: 'First person', inspect: 'Closer look', chase: 'Chase', driver: 'Driver', drone: 'Drone', orbit: 'Orbit', cinematic: 'Tour' };

export class CameraRig {
  constructor(camera, dom, grid, terrain) {
    this.terrain = terrain; this.cam = camera; this.dom = dom; this.grid = grid;
    this.mode = 'chase'; this.prevMode = 'chase';
    this.look = { yaw: 0, pitch: 0, idle: 99 };
    this.orbit = { target: new T.Vector3(), yaw: 0.6, pitch: 0.45, dist: 90, auto: true, idle: 0 };
    this.drone = { pos: new T.Vector3(), yaw: 0, pitch: -0.55 };
    this.cine = { pos: new T.Vector3(), target: new T.Vector3() };
    this.pos = new T.Vector3(); this.target = new T.Vector3();
    this.blend = 1; this.fromPos = new T.Vector3(); this.fromTarget = new T.Vector3();
    this.drag = null; this.pinch = null; this.walker = null; this.foot = { pitch: 0.2, dist: 3.7, d: 3.7, side: 0.55 }; this.near = 12;
    this.bindPointer();
  }
  gy(x, z) { return this.terrain ? this.terrain.sample(x, z) : 0; } // ground elevation
  setMode(m, opts = {}) {
    if (m === this.mode && !opts.force) return;
    this.fromPos.copy(this.cam.position); this.fromTarget.copy(this.target); this.blend = 0;
    this.prevMode = this.mode; this.mode = m;
    if (m === 'drone' && !opts.keep) { this.drone.pos.copy(this.cam.position); this.drone.pos.y = Math.max(this.drone.pos.y, this.gy(this.drone.pos.x, this.drone.pos.z) + 55); const d = new T.Vector3().subVectors(this.target, this.cam.position); this.drone.yaw = Math.atan2(d.x, d.z); this.drone.pitch = -0.6; }
    if (m === 'orbit' && opts.target) { this.orbit.target.set(opts.target[0], this.gy(opts.target[0], opts.target[2]) + (opts.target[1] || 0), opts.target[2]); }
    if (m === 'orbit') { this.orbit.lift = 2; if (opts.dist) this.orbit.dist = opts.dist; this.orbit.auto = true; this.orbit.idle = 0; if (opts.yaw !== undefined) this.orbit.yaw = opts.yaw; }
    this.look.yaw = 0; this.look.pitch = 0; if (m !== 'orbit') this.near = 12;
  }
  // a closer look at one thing: from the front, near enough to see it, turning slowly until the visitor takes over
  inspect(q, y) { const o = this.orbit; this.setMode('orbit', { force: true }); this.near = q.talk ? 1.2 : 2.5; o.lift = q.talk ? 0.04 : 2; o.target.set(q.at[0], y + q.up, q.at[1]); o.dist = q.dist; o.pitch = q.pitch; if (q.yaw !== undefined) o.yaw = q.yaw; const cy = Math.cos(o.pitch), py = o.target.y + Math.sin(o.pitch) * o.dist + o.lift, clear = a => this.grid.rayHeight(o.target.x, o.target.y + 0.5, o.target.z, o.target.x + Math.sin(a) * cy * o.dist, py, o.target.z + Math.cos(a) * cy * o.dist, 0.5) >= 1; for (const d of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5, 2, -2, 2.6, -2.6, 3.1]) if (clear(o.yaw + d)) { o.yaw += d; break; } /* from the front if there is a clear view, otherwise from the nearest side that has one */ o.auto = false; o.idle = -8; }
  // on foot: how far behind the visitor there is room for the camera. Nothing solid may stand between the two
  room(px, py, pz, dx, dy, dz, want) {
    const U = this.under, low = this.walker.low && U; if (this.walker.high) return want; const gg = this.grid, towards = (k, x, z) => dx * (gg.x0 + (k % gg.w + 0.5) * gg.cell - x) + dz * (gg.z0 + (Math.floor(k / gg.w) + 0.5) * gg.cell - z) > 0.05; for (let s = 0.25; s <= want; s += 0.1) { const x = px + dx * s, y = py + dy * s, z = pz + dz * s; if (low && U.near(x, z, 0.3)) { if (U.wall(x, z) === true || (U.inside(x, z) && (y < U.floor(x, z) + 0.25 || (U.covered(x) && y > U.soffit - 0.2)))) return s - 0.25; continue; } const g = this.walker.w.surface(x, z); if (y < g + 0.22) return s - 0.15; const G = this.grid; for (const [a, b] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) { const k = G.idx(x + a, z + b); if (k < 0) return s - 0.2; const v = G.solid[k]; if (G.drawn && G.drawn[k] && s > 0.3 && y < g + 5 && (s > 1.4 || towards(k, x, z))) /* not a wall that is being left behind */ return Math.max(0.12, s - 0.3); if (Math.abs(a + b) > 0.4 && G.owner[k] < 0) continue; /* the drawn walls of buildings stand out a little from their outline */ if (v === 1 && (s > 0.8 || towards(k, x, z)) && (G.owner[k] >= 0 ? y < G.height[k] / 10 + 0.3 : y < g + (G.height[k] ? Math.max(0.5, G.height[k] / 10 - g + 0.2) : 2.1))) return s - 0.25; } } return want;
  }
  focus(x, z, radius = 40, height = 0) {
    this.setMode('orbit', { force: true });
    this.orbit.target.set(x, this.gy(x, z) + height, z); this.orbit.dist = clamp(radius * 2.4, 35, 420); this.orbit.pitch = 0.5; this.orbit.auto = true; this.orbit.idle = 0;
  }
  bindPointer() {
    const el = this.dom;
    const pts = new Map();
    el.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } if (pts.size === 1) this.drag = { x: e.clientX, y: e.clientY, moved: 0 }; if (pts.size === 2) { const [a, b] = [...pts.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch) this.zoom((this.pinch - d) * 0.01); this.pinch = d; return; }
      if (this.drag) this.drag.moved += Math.abs(dx) + Math.abs(dy);
      this.rotate(dx, dy);
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) this.pinch = null; if (!pts.size) { this.lastTap = this.drag && this.drag.moved < 6 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; this.drag = null; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.sign(e.deltaY) * 0.12); }, { passive: false });
    el.addEventListener('dblclick', () => { this.look.yaw = 0; this.look.pitch = 0; });
  }
  rotate(dx, dy) {
    const k = 0.0055;
    if (this.mode === 'orbit') { this.orbit.yaw -= dx * k; this.orbit.pitch = clamp(this.orbit.pitch + dy * k * 0.8, 0.05, 1.45); this.orbit.auto = false; this.orbit.idle = 0; }
    else if (this.mode === 'drone') { this.drone.yaw -= dx * k; this.drone.pitch = clamp(this.drone.pitch - dy * k, -1.5, 0.3); }
    else if (this.mode === 'walk' || this.mode === 'eyes') { const w = this.walker; w.view = wrapAngle(w.view - dx * k); this.foot.pitch = clamp(this.foot.pitch + dy * k * 0.7, this.mode === 'eyes' ? -1.2 : -0.45, 1.25); this.look.idle = 0; }
    else { this.look.yaw -= dx * k; this.look.pitch = clamp(this.look.pitch + dy * k * 0.7, -0.5, 1.0); this.look.idle = 0; }
  }
  zoom(z) {
    if (this.mode === 'orbit') this.orbit.dist = clamp(this.orbit.dist * (1 + z), this.near, 700);
    else if (this.mode === 'walk') this.foot.dist = clamp(this.foot.dist * (1 + z), 1.6, 9);
    else if (this.mode === 'drone') { const g = this.gy(this.drone.pos.x, this.drone.pos.z); this.drone.pos.y = g + clamp((this.drone.pos.y - g) * (1 + z), 8, 600); }
  }
  // keys move the drone when it is active: returns true if it consumed them
  droneMove(dt, keys) {
    const g0 = this.gy(this.drone.pos.x, this.drone.pos.z);
    const sp = (keys.shift ? 70 : 28) * dt * (1 + (this.drone.pos.y - g0) / 120), f = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const fx = Math.sin(this.drone.yaw), fz = Math.cos(this.drone.yaw);
    this.drone.pos.x += (fx * f - fz * s) * sp; this.drone.pos.z += (fz * f + fx * s) * sp;
    if (keys.q) this.drone.pos.y = Math.max(g0 + 6, this.drone.pos.y - 20 * dt); if (keys.e) this.drone.pos.y = Math.min(g0 + 600, this.drone.pos.y + 20 * dt);
  }
  update(dt, car) {
    const P = new T.Vector3(), Tg = new T.Vector3();
    const fx = Math.sin(car.h), fz = Math.cos(car.h);
    this.look.idle += dt;
    if (this.mode === 'chase') {
      if (!this.drag && this.look.idle > 2.5 && Math.abs(car.v) > 1) { this.look.yaw *= Math.max(0, 1 - dt * 1.5); this.look.pitch *= Math.max(0, 1 - dt * 1.5); }
      const back = car.v < -0.5 && Math.abs(this.look.yaw) < 0.2;
      const ang = car.h + (back ? 0 : Math.PI) + this.look.yaw, V = car.view && car.view.dist ? car.view : null, dist = (V ? V.dist : 9.5) * Math.cos(this.look.pitch * 0.6), hgt = (V ? V.up : 3.9) + this.look.pitch * 9;
      Tg.set(car.x + (Math.abs(this.look.yaw) < 0.3 ? fx * 5 : 0), car.y + 1.3, car.z + (Math.abs(this.look.yaw) < 0.3 ? fz * 5 : 0));
      P.set(car.x + Math.sin(ang) * dist, 0, car.z + Math.cos(ang) * dist);
      // above the car, and never below the ground behind it when driving downhill
      P.y = Math.max(car.y + Math.max(1.2, hgt), (car.low && this.under && this.under.inside(P.x, P.z) ? this.under.floor(P.x, P.z) : this.gy(P.x, P.z)) + 1.6);
      // keep the camera out of buildings: stop it at the first obstacle between the car and the camera
      const t = car.low ? 1 : this.grid.rayHeight(car.x, car.y + 1.6, car.z, P.x, P.y, P.z, 0.5);
      if (t < 1) P.set(car.x + (P.x - car.x) * Math.max(0.2, t), P.y, car.z + (P.z - car.z) * Math.max(0.2, t));
      if (car.low && this.under) { const U = this.under; if (U.near(P.x, P.z, 1.5) || U.near(car.x, car.z, 1)) { P.set(car.x + (P.x - car.x) * 0.62, car.y + 2.1, car.z + (P.z - car.z) * 0.62); if (U.inside(P.x, P.z)) P.y = Math.max(P.y, U.floor(P.x, P.z) + 1.2); P.y = Math.min(P.y, U.soffit - 0.3); } } // under the road: low and close behind
      const k = 1 - Math.exp(-dt * (this.drag ? 14 : 4));
      this.pos.lerp(P, this.blend < 1 ? 1 : k); this.target.lerp(Tg, this.blend < 1 ? 1 : 1 - Math.exp(-dt * 8));
    } else if (this.mode === 'driver') {
      // UK cars are right-hand drive: the driver sits on the right (local -x)
      const rx = -Math.cos(car.h), rz = Math.sin(car.h);
      const [ex, ey, ez] = car.view && car.view.eye || [-0.37, 1.19, -0.04]; this.pos.set(car.x - rx * ex + fx * ez, car.y + ey, car.z - rz * ex + fz * ez);
      const yaw = car.h + this.look.yaw, pitch = -this.look.pitch * 0.6 - (car.pitch || 0) * Math.cos(this.look.yaw);
      this.target.set(this.pos.x + Math.sin(yaw) * 10, this.pos.y + Math.tan(pitch) * 10, this.pos.z + Math.cos(yaw) * 10);
    } else if (this.mode === 'walk' || this.mode === 'eyes') {
      const w = this.walker, f = this.foot, c0 = Math.cos(f.pitch), s0 = Math.sin(f.pitch), vx = Math.sin(w.view), vz = Math.cos(w.view), eyes = this.mode === 'eyes';
      // walking by keyboard alone: the camera comes round behind by itself
      if (!eyes && !this.drag && this.look.idle > 1.6 && w.v > 0.5 && !this.still) { const d = wrapAngle(w.h - w.view); if (Math.abs(d) < 2.5) w.view = wrapAngle(w.view + clamp(d, -1, 1) * dt * (w.v > 2.4 ? 1.5 : 1.0)); }
      const bob = this.still ? 0 : Math.sin(w.stride * Math.PI * 2) * (w.v > 2.4 ? 0.03 : 0.014) * Math.min(1, w.v), k = 1 - Math.exp(-dt * 13); f.y = f.y === undefined || Math.abs(f.y - w.y) > 1.2 ? w.y : f.y + (w.y - f.y) * k;
      if (eyes) { const h = f.y + 1.62 - 0.44 * (w.sit || 0) + bob, ahead = 0.1; this.pos.set(w.x + vx * ahead, h, w.z + vz * ahead); this.target.set(this.pos.x + vx * c0 * 10, h - s0 * 10, this.pos.z + vz * c0 * 10); f.d = 0.4; }
      else { const rx = -vz, rz = vx, h = f.y + 1.5 + bob * 0.4, side = this.room(w.x, h, w.z, rx, 0, rz, f.side + 0.05) - 0.05, px = w.x + rx * Math.max(0, side), pz = w.z + rz * Math.max(0, side); let up = 0, free = this.room(px, h, pz, -vx * c0, s0, -vz * c0, f.dist); if (free < 1.1) for (const q of [0.75, 1.15]) { const a = Math.max(f.pitch, q), r = this.room(px, h, pz, -vx * Math.cos(a), Math.sin(a), -vz * Math.cos(a), Math.min(f.dist, 2.6)); if (r > free + 0.4) { free = r; up = a - f.pitch; } } /* a wall close behind: look down from above it instead */ f.up = (f.up || 0) + (up - (f.up || 0)) * (1 - Math.exp(-dt * 5)); const cp = Math.cos(f.pitch + f.up), sp = Math.sin(f.pitch + f.up); if (f.up > 0.02) free = this.room(px, h, pz, -vx * cp, sp, -vz * cp, up ? Math.min(f.dist, 2.6) : f.dist); f.d = free < f.d ? free : f.d + (free - f.d) * (1 - Math.exp(-dt * 3.2)); const d = Math.max(0.12, f.d); this.pos.set(px - vx * cp * d, h + sp * d, pz - vz * cp * d); this.target.set(px + vx * cp * 6, h - sp * 6, pz + vz * cp * 6); }
    } else if (this.mode === 'drone') {
      const d = this.drone, gh = this.grid.heightAt(d.pos.x, d.pos.z); if (d.pos.y < gh + 4) d.pos.y = gh + 4;
      this.pos.copy(d.pos);
      this.target.set(d.pos.x + Math.sin(d.yaw) * Math.cos(d.pitch) * 20, d.pos.y + Math.sin(d.pitch) * 20, d.pos.z + Math.cos(d.yaw) * Math.cos(d.pitch) * 20);
    } else if (this.mode === 'orbit') {
      const o = this.orbit; o.idle += dt; if (o.auto || (o.idle > 6 && this.near > 2)) o.yaw += dt * (this.near < 12 ? 0.035 : 0.09);
      Tg.copy(o.target);
      P.set(o.target.x + Math.sin(o.yaw) * Math.cos(o.pitch) * o.dist, o.target.y + Math.sin(o.pitch) * o.dist + (o.lift === undefined ? 2 : o.lift), o.target.z + Math.cos(o.yaw) * Math.cos(o.pitch) * o.dist);
      const gh = this.grid.heightAt(P.x, P.z), up = this.near < 12 ? 0.5 : 3; if (P.y < gh + up) P.y = gh + up;
      const k = 1 - Math.exp(-dt * 5); this.pos.lerp(P, this.blend < 1 ? 1 : k); this.target.lerp(Tg, this.blend < 1 ? 1 : k);
    } else if (this.mode === 'cinematic') {
      const k = 1 - Math.exp(-dt * 1.6);
      this.pos.lerp(this.cine.pos, this.blend < 1 ? 1 : k); this.target.lerp(this.cine.target, this.blend < 1 ? 1 : k);
      const gh = this.grid.heightAt(this.pos.x, this.pos.z); if (this.pos.y < gh + 2) this.pos.y = gh + 2;
    }
    // blend from the previous view over about a second
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * 1.1); const s = this.blend * this.blend * (3 - 2 * this.blend);
      this.cam.position.lerpVectors(this.fromPos, this.pos, s);
      const tg = new T.Vector3().lerpVectors(this.fromTarget, this.target, s);
      this.cam.lookAt(tg);
    } else { this.cam.position.copy(this.pos); this.cam.lookAt(this.target); }
    void lerp; void wrapAngle;
  }
}

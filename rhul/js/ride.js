// How vehicles ride and signal: a sprung body over the wheels, and direction indicators.
import { clamp, wrapAngle } from './util.js';

// The body on its springs: it dips when braking, squats when pulling away, leans out of a bend and rocks over kerbs. Small angles, damped as on a road car.
export class Springs {
  constructor({ hz = 1.45, damp = 0.42, pitch = 0.0042, roll = 0.0062, heave = 1 } = {}) { this.k = (hz * 6.283) ** 2; this.c = 2 * damp * hz * 6.283; this.gp = pitch; this.gr = roll; this.gh = heave; this.p = this.r = this.y = this.vp = this.vr = this.vy = 0; }
  // along: metres a second squared forward; side: towards the left; both as the vehicle accelerates
  update(dt, along, side) { let t = Math.min(dt, 0.1); const P = -clamp(along, -9, 6) * this.gp, Q = clamp(side, -7, 7) * this.gr; while (t > 1e-5) { const h = Math.min(t, 0.008); t -= h; this.vp += ((P - this.p) * this.k - this.vp * this.c) * h; this.vr += ((Q - this.r) * this.k - this.vr * this.c) * h; this.vy += (-this.y * this.k - this.vy * this.c) * h; this.p += this.vp * h; this.r += this.vr * h; this.y += this.vy * h; } this.y = clamp(this.y, -0.05, 0.05); }
  knock(up, pitch = 0, roll = 0) { this.vy += up * this.gh; this.vp += pitch; this.vr += roll; }
  // set the body, and keep the wheels on the road below it. wheels: [{ hub, y0 }]
  apply(body, wheels) { body.rotation.x = this.p; body.rotation.z = this.r; body.position.y = this.y; for (const w of wheels) { if (w.y0 === undefined) w.y0 = w.hub.position.y; const h = w.hub.position; h.y = w.y0 - this.y - h.x * Math.sin(this.r) + h.z * Math.sin(this.p); } }
}

export const BLINK = 1.5; // flashes a second: UK rules ask for 60 to 120 a minute
export const lit = t => (t * BLINK) % 1 < 0.52;
// The visitor's own indicators: set by hand, and cancelled by the steering when the turn is over, as in a real car
export class Signals {
  constructor() { this.side = 0; this.hazard = false; this.turned = 0; this.t = 0; this.auto = 0; }
  set(side) { this.side = this.side === side ? 0 : side; this.hazard = false; this.turned = 0; this.t = 0; return this.side; }
  update(dt, dh, steer, auto = null) { this.t += dt; if (auto !== null) { if (auto !== this.auto) { this.auto = auto; this.t = 0; } this.side = auto; } else if (this.auto) { this.auto = 0; this.side = 0; } else if (this.side) { this.turned += dh * this.side; if (this.turned > 0.55 && Math.abs(steer) < 0.09) { this.side = 0; this.turned = 0; } if (this.turned < -0.2) this.turned = 0; } }
  get left() { return (this.hazard || this.side > 0) && lit(this.t); } get right() { return (this.hazard || this.side < 0) && lit(this.t); }
}
// Which way is a vehicle about to turn? path.at(s) gives [x, z, heading]. A turn is a change of direction within a short distance; a bend in the road is not one
export function turning(at, s, len = 5, v = 6) { const from = at(Math.max(0, s - len * 0.6))[2]; let best = 0; const look = clamp(9 + v * 2.6, 13, 32); for (let d = 0; d <= look; d += 2) { const a = at(s + d - 6)[2], b = at(s + d + 7)[2], t = wrapAngle(b - a); if (Math.abs(t) > 0.72 && Math.abs(t) > Math.abs(best)) best = t; } void from; return best > 0 ? 1 : best < 0 ? -1 : 0; }
// the same for an Agent (drive.js), worked out five times a second; pulling away from a stop signals right, drawing in signals left
export function signal(a, dt, still = 0) { a.sigT = (a.sigT || a.prio * 0.017) + dt; a.sigN = (a.sigN || 0) - dt; if (a.sigN <= 0) { a.sigN = 0.2; const s = still || turning(a.path.at, a.s, a.len, a.v); if (s) { a.sigHold = 0.9; a.sig = s; } else if ((a.sigHold = (a.sigHold || 0) - 0.2) <= 0) a.sig = 0; } const on = lit(a.sigT), m = a.model; if (m.indicate) m.indicate(a.sig > 0 && on, a.sig < 0 && on); }

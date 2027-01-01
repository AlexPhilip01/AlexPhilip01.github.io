// People notice what is coming: they look at it, stop if it is close, and step out of its way. Used by everybody who walks about on the campus.
import { clamp, wrapAngle } from './util.js';
export const crossing = (x, z, cars, need = 3.2) => /* need: seconds clear of a vehicle */ cars.some(c => { if (c.mode === 'away' || Math.abs(c.v) < 1.2) return false; const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz); if (r > 10 + need * 9) return false; if (c.path && c.path.at && c.s !== undefined) { /* a vehicle that follows a track: does the track pass here soon? In a bend its bonnet points elsewhere */ for (let d = -1; d < 6 + c.v * need; d += 1.5) { const [X, Z] = c.path.at(c.path.loop ? (c.s + d + c.path.L) % c.path.L : Math.min(c.path.L, Math.max(0, c.s + d))); if (Math.hypot(X - x, Z - z) < 2.9) return true; } return false; } const f = dx * Math.sin(c.h) + dz * Math.cos(c.h), l = Math.abs(dx * Math.cos(c.h) - dz * Math.sin(c.h)); return f > -2 && l < 7 && f < 6 + c.v * need; });
// somebody in the road as a driver sees them: where they are, and where they are going, so that a driver brakes for who is about to walk into the lane
export const onFoot = p => ({ x: p.x, z: p.z, h: p.h, v: p.hold || p.fright > 0.5 ? 0 : p.go === true ? 1.55 : p.state === 'go' ? p.v : p.sp && p.edge !== undefined ? p.sp : 0, len: 0.8, wid: 0.8 });
// p: { x, z, h }: where somebody is and faces. movers: cars { x, z, h, v, wid } and people { x, z, h, v, foot: true }. ok(x, z): is there room?
// Sets p.sx, p.sz (how far they have stepped aside), p.glance (how far the head turns) and p.fright (0..1: stand still)
export function notice(p, dt, movers, ok, moved = false) { // moved: p.x and p.z already include the step aside
  const X = p.x - (moved ? p.sx || 0 : 0), Z = p.z - (moved ? p.sz || 0 : 0); let wx = 0, wz = 0, look = 0, stop = 0;
  for (const m of movers) {
    if (m.mode === 'away') continue; const dx = X - m.x, dz = Z - m.z, r2 = dx * dx + dz * dz; if (r2 > (m.foot ? 20 : 260)) continue; const v = Math.abs(m.v || 0), r = Math.sqrt(r2) || 0.01; if (v < (m.foot ? 0.6 : 0.7)) continue;
    const s = Math.sin(m.h) * Math.sign(m.v || 1), c = Math.cos(m.h) * Math.sign(m.v || 1), f = dx * s + dz * c, l = dx * c - dz * s, half = m.foot ? 0.55 : (m.wid || 1.9) / 2 + 0.75, reach = m.foot ? 1.2 + v * 0.9 : 4 + v * 2.4; if (f < -2.5 || f > reach) continue;
    if (!m.foot || f < 2.6) look = clamp(wrapAngle(Math.atan2(-dx, -dz) - p.h), -1.15, 1.15) * (r < reach ? 1 : 0.5);
    if (Math.abs(l) < half) { const side = Math.abs(l) < 0.08 ? (p.sideOf || (p.sideOf = p.ph > 3 ? 1 : -1)) : Math.sign(l), need = half - Math.abs(l) + 0.15; wx += c * side * need; wz -= s * side * need; if (!m.foot && f > -1 && f < 2.2 + v * 1.1) stop = 1; }
  }
  const n = Math.hypot(wx, wz), cap = 1.9; if (n > cap) { wx *= cap / n; wz *= cap / n; }
  if (n > 0.01 && ok && !ok(X + wx, Z + wz)) { wx = p.sx || 0; wz = p.sz || 0; }
  const k = Math.min(1, dt * (n > 0.01 ? 3.6 : 0.9)); p.sx = (p.sx || 0) + (wx - (p.sx || 0)) * k; p.sz = (p.sz || 0) + (wz - (p.sz || 0)) * k; p.glance = (p.glance || 0) + (look - (p.glance || 0)) * Math.min(1, dt * 5); p.fright = (p.fright || 0) + (stop - (p.fright || 0)) * Math.min(1, dt * 7); if (n > 0.01 || stop) p.noticed = (p.noticed || 0) + dt; return stop;
}

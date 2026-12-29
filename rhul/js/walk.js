// Exploring on foot: a visitor's eye height above the surveyed ground, stopped by anything solid.
import { clamp } from './util.js';
export const EYE = 1.65;
export class Walker {
  constructor({ grid, lc, terrain, blocked }) { Object.assign(this, { grid, lc, terrain, blocked }); this.x = this.z = this.y = this.h = this.v = 0; this.stride = 0; this.step = 0; this.bob = 0; this.metres = 0; }
  // room for a person: nothing solid within r, no vehicle, no one standing there
  free(x, z, r = 0.27) { if (this.grid.isSolid(x, z) || this.blocked(x, z)) return false; for (let a = 0; a < 6.2; a += 0.785) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.grid.isSolid(X, Z) || this.blocked(X, Z)) return false; } return true; }
  place(x, z, h) { this.x = x; this.z = z; this.h = h; this.v = 0; this.y = this.terrain.surface(x, z); }
  // the nearest place to stand, paths and paving first
  spot(x, z, { from = 0, to = 90, ok = () => true } = {}) {
    let best = null, bs = 1e9;
    for (let r = from; r <= to && r < bs + 1; r += r < 6 ? 0.75 : 1.5) for (let k = 0, n = Math.max(8, Math.ceil(r * 3)); k < n; k++) { const a = k / n * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, c = this.lc.at(X, Z); if (c === 0 || !ok(X, Z) || !this.free(X, Z, 0.7)) continue; const s = r + (c === 7 || c === 5 ? 0 : c === 3 ? 14 : c === 1 ? 7 : 25); if (s < bs) { bs = s; best = [X, Z]; } }
    return best;
  }
  update(dt, k, { fast = 1 } = {}) {
    if (k.turn) this.h -= k.turn * dt * 1.5;
    const f = (k.up ? 1 : 0) - (k.down ? 1 : 0), s = (k.right ? 1 : 0) - (k.left ? 1 : 0), l = Math.hypot(f, s) || 1, want = f || s ? (k.shift ? 4.4 : 1.75 * fast) * (f < 0 ? 0.7 : 1) : 0;
    this.v += (want - this.v) * Math.min(1, dt * 9); if (this.v < 0.02) this.v = 0; this.step = 0;
    if (f || s) this.dir = [(Math.sin(this.h) * f - Math.cos(this.h) * s) / l, (Math.cos(this.h) * f + Math.sin(this.h) * s) / l];
    if (this.v && this.dir) {
      const inside = !this.free(this.x, this.z); let left = this.v * dt, moved = 0;
      while (left > 1e-4) { const d = Math.min(0.12, left), nx = this.x + this.dir[0] * d, nz = this.z + this.dir[1] * d; left -= d; if (inside || this.free(nx, nz)) { this.x = nx; this.z = nz; moved += d; } else if (this.free(nx, this.z)) { this.x = nx; moved += Math.abs(this.dir[0] * d); } else if (this.free(this.x, nz)) { this.z = nz; moved += Math.abs(this.dir[1] * d); } else break; }
      this.metres += moved; if (!moved) this.v *= 0.5; const was = Math.floor(this.stride), len = 0.72 + this.v * 0.08; this.stride += moved / len; if (Math.floor(this.stride) !== was) this.step = Math.floor(this.stride) % 2 ? 1 : -1;
    }
    this.y += (this.terrain.surface(this.x, this.z) - this.y) * Math.min(1, dt * 12); this.bob = Math.sin(this.stride * Math.PI * 2) * 0.022 * clamp(this.v / 1.6, 0, 1.4);
  }
}

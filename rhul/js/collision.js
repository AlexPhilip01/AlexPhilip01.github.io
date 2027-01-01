// Occupancy grid used for vehicle collisions, camera avoidance and picking.
// Cells are 0.5 m. `solid` marks anything a car cannot pass through; `height` stores the top of buildings as an
// elevation (decimetres above Ordnance Datum), read back in metres with the ground as the lower limit;
// and `owner` the index of the building that covers a cell (for picking and the map).
import { pointInRing, ringBounds } from './util.js';

export class Grid {
  constructor(x0, z0, x1, z1, cell = 0.5, terrain = null) {
    this.cell = cell; this.terrain = terrain; this.x0 = x0; this.z0 = z0;
    this.w = Math.ceil((x1 - x0) / cell); this.h = Math.ceil((z1 - z0) / cell);
    this.solid = new Uint8Array(this.w * this.h); // 1 = hard (buildings, walls), 2 = soft (trees, posts, bollards), 3 = cars only (see carless)
    this.height = new Int16Array(this.w * this.h);
    this.owner = new Int16Array(this.w * this.h).fill(-1);
  }
  idx(x, z) { const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell); return (i < 0 || j < 0 || i >= this.w || j >= this.h) ? -1 : j * this.w + i; }
  isSolid(x, z, ignoreSoft = false) { const k = this.idx(x, z); if (k < 0) return true; const v = this.solid[k]; return v === 1 || (v === 2 && !ignoreSoft); }
  carless(x, z) { const k = this.idx(x, z); return k >= 0 && this.solid[k] === 3; } // open to people, not to cars (outdoor steps)
  // elevation of whatever is on top at this point: a roof, or the ground
  heightAt(x, z) { const k = this.idx(x, z), g = this.terrain ? this.terrain.sample(x, z) : 0; return k < 0 ? g : Math.max(g, this.height[k] / 10); }
  ownerAt(x, z) { const k = this.idx(x, z); return k < 0 ? -1 : this.owner[k]; }
  // scanline fill of a polygon (outer ring with optional holes), even-odd rule
  fillPolygon(rings, { solid = 1, height = 0, owner = -1 } = {}) {
    const { z0: bz0, z1: bz1 } = ringBounds(rings[0]);
    const j0 = Math.max(0, Math.floor((bz0 - this.z0) / this.cell)), j1 = Math.min(this.h - 1, Math.ceil((bz1 - this.z0) / this.cell));
    const xs = [];
    for (let j = j0; j <= j1; j++) {
      const z = this.z0 + (j + 0.5) * this.cell; xs.length = 0;
      for (const r of rings) for (let k = 0, m = r.length - 1; k < r.length; m = k++) {
        const [xa, za] = r[m], [xb, zb] = r[k];
        if ((za > z) !== (zb > z)) xs.push(xa + (z - za) * (xb - xa) / (zb - za));
      }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) {
        const i0 = Math.max(0, Math.ceil((xs[q] - this.x0) / this.cell - 0.5)), i1 = Math.min(this.w - 1, Math.floor((xs[q + 1] - this.x0) / this.cell - 0.5));
        for (let i = i0; i <= i1; i++) { const k = j * this.w + i; if (solid) this.solid[k] = solid; if (height * 10 > this.height[k]) this.height[k] = Math.ceil(height * 10); if (owner >= 0) this.owner[k] = owner; }
      }
    }
  }
  // what the camera behind the visitor must stay out of: cells with a drawn wall between knee and lamp height. The outlines above are simpler than the walls, which have bays and turrets
  walls(root) {
    const W = this.drawn || (this.drawn = new Uint8Array(this.w * this.h)), v = [0, 0, 0, 0, 0, 0, 0, 0, 0]; root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || (o.material && o.material.transparent)) return; const p = o.geometry.attributes.position.array, ix = o.geometry.index && o.geometry.index.array, n = ix ? ix.length : p.length / 3, e = o.matrixWorld.elements;
      for (let i = 0; i < n; i += 3) { let lo = 1e9, hi = -1e9; for (let k = 0; k < 3; k++) { const j = (ix ? ix[i + k] : i + k) * 3, x = p[j], y = p[j + 1], z = p[j + 2]; v[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; const Y = v[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; if (Y < lo) lo = Y; if (Y > hi) hi = Y; } if (hi - lo < 0.25) continue; const g = this.terrain.sample(v[0], v[2]); if (lo > g + 3 || hi < g + 0.5) continue;
        for (let k = 0; k < 3; k++) { const a = k * 3, b = (k + 1) % 3 * 3, L = Math.hypot(v[b] - v[a], v[b + 2] - v[a + 2]), m = Math.ceil(L / 0.4); for (let q = 0; q <= m; q++) { const c = this.idx(v[a] + (v[b] - v[a]) * q / (m || 1), v[a + 2] + (v[b + 2] - v[a + 2]) * q / (m || 1)); if (c >= 0) W[c] = 1; } } } });
  }
  // a space at ground level under a building: open to cars, closed again at its walls
  openUnder(u) {
    const xs = u.o.map(p => p[0]), zs = u.o.map(p => p[1]);
    for (let z = Math.min(...zs) - 0.5; z <= Math.max(...zs) + 0.5; z += 0.25) for (let x = Math.min(...xs) - 0.5; x <= Math.max(...xs) + 0.5; x += 0.25) if (pointInRing(x, z, u.o)) { const k = this.idx(x, z); if (k >= 0) this.solid[k] = 0; }
    for (const [ax, az, bx, bz] of u.walls) this.fillSegment(ax, az, bx, bz, 0.2);
  }
  // ground under an overhang that people may walk on: nothing solid, closed to cars
  clear(ring) { const b = ringBounds(ring); for (let z = b.z0; z <= b.z1; z += 0.25) for (let x = b.x0; x <= b.x1; x += 0.25) if (pointInRing(x, z, ring)) { const k = this.idx(x, z); if (k >= 0) this.solid[k] = 3; } }
  fillCircle(x, z, r, soft = false) {
    const i0 = Math.floor((x - r - this.x0) / this.cell), i1 = Math.floor((x + r - this.x0) / this.cell), j0 = Math.floor((z - r - this.z0) / this.cell), j1 = Math.floor((z + r - this.z0) / this.cell);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue;
      const cx = this.x0 + (i + 0.5) * this.cell, cz = this.z0 + (j + 0.5) * this.cell;
      const k = j * this.w + i; if (Math.hypot(cx - x, cz - z) <= r + this.cell * 0.5 && this.solid[k] !== 1) this.solid[k] = soft ? 2 : 1;
    }
  }
  fillSegment(ax, az, bx, bz, w) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (this.cell * 0.5)));
    for (let k = 0; k <= n; k++) this.fillCircle(ax + (bx - ax) * k / n, az + (bz - az) * k / n, w / 2);
  }
  // oriented box footprint (centre, size along local x / z, rotation about y as in three.js)
  fillBox(cx, cz, sx, sz, ry, opts) {
    const c = Math.cos(ry), s = Math.sin(ry), hx = sx / 2, hz = sz / 2;
    const P = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
    this.fillPolygon([[P(-hx, -hz), P(hx, -hz), P(hx, hz), P(-hx, hz)]], opts);
  }
  // first blocking point along a segment, as a fraction 0..1 (1 = clear). Used to keep cameras out of buildings.
  rayHeight(ax, ay, az, bx, by, bz, step = 0.75) {
    const L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.ceil(L / step));
    for (let k = 1; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (this.heightAt(x, z) + 0.4 > y) return (k - 1) / n; }
    return 1;
  }
}

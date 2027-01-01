// Ground elevation from the Environment Agency LIDAR Composite DTM 2022 (bare earth, 1 m), resampled by
// tools/build_terrain.py. Heights are metres above Ordnance Datum Newlyn and are used as scene y directly:
// y = ODN elevation, with no offset.
//
// Two grids, both rows north to south, columns west to east, unsigned 16-bit centimetres, little-endian:
//   near  the whole campus with a margin; every object, road and vehicle stands on this one
//   far   the surroundings, for the view only
// Outside both grids the nearest edge height is repeated (a stated fallback, never used for campus features).
import { dataFile, T, clamp } from './util.js';

class HeightGrid {
  constructor(meta, buf) {
    Object.assign(this, meta); // x0, z0 (scene position of the first post), step, w, h
    const raw = new Uint16Array(buf);
    if (raw.length !== this.w * this.h) throw new Error('terrain grid has ' + raw.length + ' posts, expected ' + this.w * this.h);
    this.y = new Float32Array(raw.length); for (let i = 0; i < raw.length; i++) this.y[i] = raw[i] / 100;
    this.x1 = this.x0 + (this.w - 1) * this.step; this.z1 = this.z0 + (this.h - 1) * this.step;
  }
  contains(x, z) { return x >= this.x0 && x <= this.x1 && z >= this.z0 && z <= this.z1; }
  at(i, j) { return this.y[clamp(j, 0, this.h - 1) * this.w + clamp(i, 0, this.w - 1)]; }
  cell(x, z) {
    const u = clamp((x - this.x0) / this.step, 0, this.w - 1.0001), v = clamp((z - this.z0) / this.step, 0, this.h - 1.0001), i = u | 0, j = v | 0, k = j * this.w + i;
    return { u: u - i, v: v - j, a: this.y[k], b: this.y[k + 1], c: this.y[k + this.w], d: this.y[k + this.w + 1] };
  }
  bilinear(x, z) { const { u, v, a, b, c, d } = this.cell(x, z); return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; }
  // height of the drawn triangles (each cell is split along its north-east to south-west diagonal)
  drawn(x, z) { const { u, v, a, b, c, d } = this.cell(x, z); return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
}

export class Terrain {
  constructor(meta, near, far) { this.meta = meta; this.near = new HeightGrid(meta.near, near); this.far = new HeightGrid(meta.far, far); }
  static async load(base) {
    const get = async (f, kind) => { return (await dataFile(base, f))[kind](); };
    const [meta, near, far] = await Promise.all([get('terrain.json', 'json'), get('terrain_near.bin', 'arrayBuffer'), get('terrain_far.bin', 'arrayBuffer')]);
    return new Terrain(meta, near, far);
  }
  // ground height by bilinear interpolation between the four surrounding posts
  // built ground (square.js) stands in for the survey where this.over gives a height
  sample(x, z) { const o = this.over && this.over(x, z); if (o) return o; return this.near.contains(x, z) ? this.near.bilinear(x, z) : this.far.bilinear(x, z); }
  // height of the visible surface: for things that lie flat on it (kerbs, markings, wheels)
  surface(x, z) { const o = this.over && this.over(x, z); if (o) return o; return this.near.contains(x, z) ? this.near.drawn(x, z) : this.far.bilinear(x, z); }
  // pitch and roll that lay an object of heading ry (rotation order YXZ) flat on the ground
  tilt(x, z, ry, d = 1) {
    const s = Math.sin(ry), c = Math.cos(ry);
    const f = (this.surface(x + s * d, z + c * d) - this.surface(x - s * d, z - c * d)) / (2 * d), r = (this.surface(x + c * d, z - s * d) - this.surface(x - c * d, z + s * d)) / (2 * d);
    return { rx: -Math.atan(f), rz: Math.atan(r * Math.cos(Math.atan(f))) };
  }
  // lowest and highest ground along a ring
  range(ring, step = 2) {
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < ring.length; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step)); for (let k = 0; k < n; k++) { const y = this.surface(ax + (bx - ax) * k / n, az + (bz - az) * k / n); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
    return [lo, hi];
  }
  buildMesh(material) {
    const group = new T.Group(); group.name = 'terrain';
    const N = this.near, Fr = this.far;
    // near: chunks of 50 cells, so that off-screen parts are skipped; normals come from the grid, so chunk joins do not show
    const C = 50;
    for (let cj = 0; cj < N.h - 1; cj += C) for (let ci = 0; ci < N.w - 1; ci += C) group.add(gridMesh(N, ci, cj, Math.min(C, N.w - 1 - ci), Math.min(C, N.h - 1 - cj), material, 'near', this.skipNear));
    // far: everything outside the near grid; the cells that meet it tuck slightly under its edge
    const inside = (i, j) => { const x = Fr.x0 + i * Fr.step, z = Fr.z0 + j * Fr.step; return x >= N.x0 + 1 && x + Fr.step <= N.x1 - 1 && z >= N.z0 + 1 && z + Fr.step <= N.z1 - 1; };
    const under = (x, z) => x > N.x0 - 0.5 && x < N.x1 + 0.5 && z > N.z0 - 0.5 && z < N.z1 + 0.5;
    group.add(gridMesh(Fr, 0, 0, Fr.w - 1, Fr.h - 1, material, 'far', inside, (x, z, y) => under(x, z) ? y - 1.5 : y));
    group.add(skirt(N, material));
    // beyond the surveyed area: a flat apron at the edge height, out to the horizon haze
    group.add(apron(Fr, material));
    return group;
  }
}

function gridMesh(G, i0, j0, nw, nh, material, name, skip = null, adjust = null) {
  const W = nw + 1, H = nh + 1, pos = new Float32Array(W * H * 3), nor = new Float32Array(W * H * 3), uv = new Float32Array(W * H * 2), idx = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = i0 + i, b = j0 + j, k = j * W + i, x = G.x0 + a * G.step, z = G.z0 + b * G.step, y = G.at(a, b);
    pos.set([x, adjust ? adjust(x, z, y) : y, z], k * 3);
    const nx = (G.at(a - 1, b) - G.at(a + 1, b)) / (2 * G.step), nz = (G.at(a, b - 1) - G.at(a, b + 1)) / (2 * G.step), l = Math.hypot(nx, 1, nz);
    nor.set([nx / l, 1 / l, nz / l], k * 3); uv.set([x / 4, z / 4], k * 2);
    if (i < nw && j < nh && !(skip && skip(a, b))) idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(W * H > 65535 ? new T.BufferAttribute(new Uint32Array(idx), 1) : new T.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere();
  const m = new T.Mesh(g, material); m.receiveShadow = true; m.name = 'terrain:' + name; m.matrixAutoUpdate = false; return m;
}
// a short curtain under the edge of the near grid closes the gap where the two grids meet
function skirt(N, material) {
  const pos = [], nor = [], uv = [], P = (i, j) => [N.x0 + i * N.step, N.at(i, j), N.z0 + j * N.step];
  const strip = (a, b) => { const q = [a, [b[0], b[1], b[2]], [b[0], b[1] - 8, b[2]], a, [b[0], b[1] - 8, b[2]], [a[0], a[1] - 8, a[2]]]; for (const v of q) { pos.push(...v); nor.push(0, 1, 0); uv.push(0, 0); } };
  for (let i = 0; i < N.w - 1; i++) { strip(P(i, 0), P(i + 1, 0)); strip(P(i, N.h - 1), P(i + 1, N.h - 1)); }
  for (let j = 0; j < N.h - 1; j++) { strip(P(0, j), P(0, j + 1)); strip(P(N.w - 1, j), P(N.w - 1, j + 1)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere();
  // drawn from both sides
  const back = g.clone(), ix = []; for (let i = 0; i < pos.length / 3; i += 3) ix.push(i, i + 1, i + 2, i, i + 2, i + 1); back.setIndex(ix);
  const m = new T.Mesh(back, material); m.name = 'terrain:skirt'; m.receiveShadow = true; return m;
}
function apron(F, material) {
  const R = 2600, pos = [], idx = [], edge = [], out = [];
  for (let i = 0; i < F.w; i++) edge.push([i, 0]); for (let j = 1; j < F.h; j++) edge.push([F.w - 1, j]);
  for (let i = F.w - 2; i >= 0; i--) edge.push([i, F.h - 1]); for (let j = F.h - 2; j >= 1; j--) edge.push([0, j]);
  const cx = (F.x0 + F.x1) / 2, cz = (F.z0 + F.z1) / 2;
  for (const [i, j] of edge) { const x = F.x0 + i * F.step, z = F.z0 + j * F.step, y = F.at(i, j), dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz); pos.push(x, y, z); out.push(x + dx / l * R, y, z + dz / l * R); }
  const n = edge.length; for (let k = 0; k < n; k++) { const a = k, b = (k + 1) % n, c = n + k, d = n + b; idx.push(a, c, b, b, c, d, a, b, c, b, d, c); }
  const all = pos.concat(out), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(all, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(all.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(n * 4).fill(0), 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new T.Mesh(g, material); m.name = 'terrain:fallback'; return m;
}

// Raise finished props onto the ground. Each instance, mesh or unit moves by the ground height under its own origin.
//   userData.unit     the group moves as one piece (a lodge, a barrier, the footbridge)
//   userData.settled  already at its final height
export function settle(root, terrain) {
  root.updateMatrixWorld(true);
  const m = new T.Matrix4(), w = new T.Matrix4(), v = new T.Vector3();
  (function visit(o) {
    if (o.userData.settled) return;
    if (o.isInstancedMesh) {
      let lo = 1e9, hi = -1e9;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); w.multiplyMatrices(o.matrixWorld, m); const h = terrain.surface(w.elements[12], w.elements[14]); m.elements[13] += h; o.setMatrixAt(i, m); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (o.count) { o.instanceMatrix.needsUpdate = true; const s = o.geometry.boundingSphere; s.center.y += (lo + hi) / 2; s.radius += (hi - lo) / 2; }
      return;
    }
    if (o.isMesh || o.userData.unit) { v.setFromMatrixPosition(o.matrixWorld); o.position.y += terrain.surface(v.x, v.z); return; }
    o.children.slice().forEach(visit);
  })(root);
  root.updateMatrixWorld(true); return root;
}
// a wall that follows the ground between two points: pitched pieces no longer than `piece` metres, sunk `foot` metres into it
export function wallRun(terrain, ax, az, bx, bz, { w, h, foot = 0.4, y = 0, piece = 5 }) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / piece)), ry = Math.atan2(bx - ax, bz - az), out = [];
  for (let k = 0; k < n; k++) {
    const x0 = ax + (bx - ax) * k / n, z0 = az + (bz - az) * k / n, x1 = ax + (bx - ax) * (k + 1) / n, z1 = az + (bz - az) * (k + 1) / n, y0 = terrain.surface(x0, z0), y1 = terrain.surface(x1, z1), l = L / n;
    out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: (y0 + y1) / 2 + y + (h - foot) / 2, sx: w, sy: h + foot, sz: Math.hypot(l, y1 - y0) + 0.05, ry, rx: -Math.atan2(y1 - y0, l) });
  }
  return out;
}

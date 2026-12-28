// Ground cover near the camera, placed by rule and drawn by instancing: uncut edges of lawns, sparse longer grass outside the campus, ferns and
// ivy in the woods. Positions come from a fixed hash, so the same plant is always in the same place. Species and density are illustrative.
import { T, hash2, mulberry32, Soup } from './util.js';
import { CLS } from './ground.js';
import { matt } from './trees.js';

export function buildDetail(lc, terrain, founders, env, blocked) {
  const group = new T.Group(); group.name = 'ground cover';
  const tex = paint => { const c = document.createElement('canvas'); c.width = c.height = 128; paint(c.getContext('2d', { willReadFrequently: true }), mulberry32(12)); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  const grass = tex((x, r) => { for (let k = 0; k < 70; k++) { const a = 64 + (r() - 0.5) * 100, b = a + (r() - 0.5) * 34, y = 10 + r() * 60, v = 0.75 + r() * 0.25; x.strokeStyle = `rgb(${200 * v | 0},${235 * v | 0},${140 * v | 0})`; x.lineWidth = 1.6 + r() * 1.6; x.beginPath(); x.moveTo(a, 128); x.quadraticCurveTo(a, y + 30, b, y); x.stroke(); } });
  const fern = tex((x, r) => { for (let k = 0; k < 9; k++) { const t = 10 + k * 13.5, h = 18 + Math.abs(k - 4) * 9 + r() * 8; for (let q = 0; q < 1; q += 0.035) { const px = 64 + (t - 64) * q * (1.1 - 0.2 * q), py = 126 - (126 - h) * Math.sin(q * 1.57), w = (1 - q) * 11 + 1, v = 0.7 + r() * 0.3; x.fillStyle = `rgb(${170 * v | 0},${215 * v | 0},${120 * v | 0})`; x.beginPath(); x.ellipse(px, py, w, 1.7, Math.atan2(h - 126, t - 64) + 1.57, 0, 7); x.fill(); } } });
  const cards = n => { const s = new Soup(); for (let k = 0; k < n; k++) { const a = k * Math.PI / n, x = Math.cos(a) / 2, z = Math.sin(a) / 2; s.quad([-x, 0, -z], [x, 0, z], [x, 1, z], [-x, 1, -z], [0, 0], [1, 0], [1, 1], [0, 1]); } const g = s.geometry(), m = g.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, 0, 1, 0); return g; };
  const mk = (t, cap) => { const m = matt(new T.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: T.DoubleSide, roughness: 1, envMapIntensity: 0.25 })), im = new T.InstancedMesh(cards(2), m, cap); im.setColorAt(0, new T.Color('#fff')); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; group.add(im); return im; };
  const G = mk(grass, 5200), F = mk(fern, 1500), TILE = 8, cache = new Map(), o = new T.Object3D(), col = new T.Color();
  function tile(i, j) { // plants of one 8 m tile, worked out once
    const k = i + ',' + j; if (cache.has(k)) return cache.get(k); const out = []; if (cache.size > 900) cache.clear();
    for (let a = 0; a < TILE; a += 0.62) for (let b = 0; b < TILE; b += 0.62) {
      const x0 = i * TILE + a, z0 = j * TILE + b, h = hash2(x0 * 1.7, z0 * 2.3), x = x0 + (h - 0.5) * 0.6, z = z0 + (hash2(z0, x0) - 0.5) * 0.6, c = lc.at(x, z), g = hash2(x0 * 0.13, z0 * 0.17);
      if (c === CLS.ROAD || c === CLS.PAVING || c === CLS.PATH || (c === CLS.WOOD ? h >= 0.42 : c === CLS.OUTSIDE ? h >= 0.5 : h >= 0.8)) continue; let near = false; for (const [u, v] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) { const q = lc.at(x + u, z + v); if (q === CLS.PATH || q === CLS.PAVING || q === CLS.ROAD) near = true; }
      if ((c === CLS.LAWN) !== near || blocked(x, z)) continue;
      if (c === CLS.WOOD) { if (h < 0.24) out.push([1, x, z, 0.35 + g * 0.45, h * 26, 0.55 + hash2(x, z) * 0.5]); else if (h < 0.42) out.push([0, x, z, 0.22 + g * 0.2, h * 20, 0.5 + g * 0.3]); }
      else if (c === CLS.OUTSIDE) { if (h < 0.5) out.push([0, x, z, 0.1 + g * 0.12, h * 40, 0.8 + h * 0.5]); } else if (near && h < 0.8) out.push([0, x, z, 0.08 + h * 0.05, h * 20, 0.95 + h * 0.4]); // mown lawns: only the uncut edge
    } for (const p of out) p.push(terrain.surface(p[1], p[2]) - 0.02); cache.set(k, out); return out;
  }
  // new tiles are worked out a few at a time, at most about a millisecond per frame, so that driving never stutters
  let lx = 1e9, lz = 1e9, on = true, todo = false;
  function update(p, all = false) {
    const up = p.y - terrain.sample(p.x, p.z); group.visible = on && up < 14; if (!group.visible || (!todo && Math.hypot(p.x - lx, p.z - lz) < 2.5)) return; const R = 30, n = Math.ceil(R / TILE), ci = Math.floor(p.x / TILE), cj = Math.floor(p.z / TILE), t0 = performance.now(); let made = 0;
    const missing = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (!cache.has((ci + i) + ',' + (cj + j))) missing.push([i, j]);
    if (missing.length) { missing.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]); for (const [i, j] of missing) { if (made && !all && performance.now() - t0 > 1) break; tile(ci + i, cj + j); made++; } }
    todo = made < missing.length; if (todo && made && !all && Math.hypot(p.x - lx, p.z - lz) < 2.5) return; // finish the tiles first, then place them once
    lx = p.x; lz = p.z; G.count = F.count = 0;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const [k, x, z, h, ry, v, y] of cache.get((ci + i) + ',' + (cj + j)) || []) {
      const d = Math.hypot(x - p.x, z - p.z), lim = h < 0.16 ? 20 : R; if (d > lim) continue; const im = k ? F : G; if (im.count >= im.instanceMatrix.count) continue; const s = h * Math.min(1, (lim - d) / 5); // grow in at the edge, so nothing pops
      o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(k ? h * 1.7 : Math.max(0.3, h * 1.4), s, k ? h * 1.7 : Math.max(0.3, h * 1.4)); o.updateMatrix(); im.setMatrixAt(im.count, o.matrix); im.setColorAt(im.count++, k ? col.setRGB(0.11 * v, 0.23 * v, 0.07 * v) : col.setRGB(0.12 * v, 0.175 * v, 0.055 * v));
    }
    for (const im of [G, F]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.visible = im.count > 0; }
  }
  return { group, update, set(v) { on = v; lx = 1e9; } };
}

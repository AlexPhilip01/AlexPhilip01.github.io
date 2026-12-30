// Ground cover near the camera, placed by rule and drawn by instancing: uncut edges of lawns, sparse longer grass outside the campus, ferns and
// ivy in the woods. Positions come from a fixed hash, so the same plant is always in the same place. Species and density are illustrative.
import { T, hash2, mulberry32, Soup } from './util.js';
import { CLS } from './ground.js';
import { matt } from './trees.js';

export function buildDetail(lc, terrain, founders, env, blocked) {
  const group = new T.Group(); group.name = 'ground cover';
  const tex = (w, h, paint) => { // clear pixels take the mean colour, so that no dark rims show at a distance
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); paint(x, mulberry32(12)); const D = x.getImageData(0, 0, w, h).data, m = [0, 0, 0]; let k = 0; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { m[0] += D[i]; m[1] += D[i + 1]; m[2] += D[i + 2]; k++; } for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 60) { D[i] = m[0] / k; D[i + 1] = m[1] / k; D[i + 2] = m[2] / k; }
    const F = new Uint8Array(D.length); for (let y = 0; y < h; y++) F.set(D.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4); const t = new T.DataTexture(F, w, h, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const grass = tex(256, 256, (x, r) => { x.lineCap = 'round'; for (let k = 0; k < 150; k++) { const a = 128 + (r() - 0.5) * 90, b = a + (a - 128) * 1.1 + (r() - 0.5) * 70, y = 6 + Math.abs(b - 128) * 0.75 + r() * 120, v = 0.5 + 0.5 * k / 150, dry = r() < 0.22; x.strokeStyle = dry ? `rgb(${225 * v | 0},${205 * v | 0},${150 * v | 0})` : `rgb(${190 * v | 0},${205 * v | 0},${130 * v | 0})`; x.lineWidth = 1.3 + r() * 1.7; x.beginPath(); x.moveTo(a, 256); x.quadraticCurveTo(a + (b - a) * 0.15, y + (256 - y) * 0.35, b, y); x.stroke(); } });
  // one fern frond, base at the bottom: a stalk with paired leaflets, each of them toothed
  const fern = tex(128, 512, (x, r) => { x.strokeStyle = 'rgb(150,140,90)'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 512); x.lineTo(64, 6); x.stroke(); for (let t = 0.13; t < 1; t += 0.021) for (const s of [-1, 1]) { const y = 512 - t * 506, L = 60 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.17) * 2.95), 0.8) * (0.9 + r() * 0.15); for (let d = 0; d < L; d += 3.1) { const w = (1 - d / L) * 7 + 1.2, v = 0.62 + 0.3 * d / L + r() * 0.16; x.fillStyle = `rgb(${182 * v | 0},${205 * v | 0},${118 * v | 0})`; for (const m of [-1, 1]) { x.beginPath(); x.ellipse(64 + s * d, y - d * 0.34 + m * w * 0.5, w * 0.62, 1.5, m * (1.05 - s * 0.35), 0, 7); x.fill(); } } } });
  const flatUp = g => { const m = g.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, 0, 1, 0); return g; };
  const cards = n => { const s = new Soup(); for (let k = 0; k < n; k++) { const a = k * Math.PI / n + 0.3, x = Math.cos(a) / 2, z = Math.sin(a) / 2, o = k * 0.13 - 0.13; s.quad([-x + o, 0, -z], [x + o, 0, z], [x + o, 1, z + 0.12], [-x + o, 1, -z + 0.12], [0, 0], [1, 0], [1, 1], [0, 1]); } return flatUp(s.geometry()); };
  // arching fronds in a shuttlecock
  const plume = () => { const s = new Soup(), r = mulberry32(6); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + r() * 0.5, L = 0.8 + r() * 0.35, tip = 0.45 + r() * 0.4, w = 0.13 + r() * 0.03, c = Math.cos(a), q = Math.sin(a), P = [[0.02, 0], [0.16, 0.42], [0.42, 0.42 + tip * 0.45], [0.74, 0.12 + tip * 0.75]].map(([d, h]) => [d * L, h * (0.85 + tip * 0.3)]); for (let i = 0; i < 3; i++) { const [d0, h0] = P[i], [d1, h1] = P[i + 1], e = (d, sd) => [c * d - q * sd * w, 0, q * d + c * sd * w], A = e(d0, -1), B = e(d0, 1), C = e(d1, 1), D = e(d1, -1); s.quad([A[0], h0, A[2]], [B[0], h0, B[2]], [C[0], h1, C[2]], [D[0], h1, D[2]], [0, i / 3], [1, i / 3], [1, (i + 1) / 3], [0, (i + 1) / 3]); } } return flatUp(s.geometry()); };
  // a square metre of mown lawn: single blades, 3 to 6 cm, darker at the root
  const sward = () => { const P = [], N = [], C = [], r = mulberry32(9); for (let k = 0; k < 230; k++) { const x = r() - 0.5, z = r() - 0.5, a = r() * 6.283, h = 0.026 + r() * 0.034, w = 0.0045 + r() * 0.003, b = r() * 6.283, l = h * (0.2 + r() * 0.6), v = 0.75 + r() * 0.5, y = r() < 0.14 ? 1.5 : 1; P.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + Math.cos(b) * l, h, z + Math.sin(b) * l); for (let i = 0; i < 3; i++) { N.push(0, 1, 0); const q = v * (i === 2 ? 1.25 : 0.55); C.push(q * y, q, q * 0.8); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
  const mk = (g, t, cap, extra = {}) => { const m = matt(new T.MeshStandardMaterial({ map: t, alphaTest: t ? 0.35 : 0, side: T.DoubleSide, roughness: 1, envMapIntensity: 0.3, ...extra })), im = new T.InstancedMesh(g, m, cap); im.setColorAt(0, new T.Color('#fff')); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; group.add(im); return im; };
  const G = mk(cards(3), grass, 5200), F = mk(plume(), fern, 1500), S = mk(sward(), null, 1000, { vertexColors: true }), TILE = 8, cache = new Map(), o = new T.Object3D(), col = new T.Color(); let sx = 1e9, sz = 1e9;
  // blades of grass on the mown lawns within 15 m of the eye, in squares of one metre that keep their place
  const SR = 15, turf = new Map(); function lawn(p) {
    if (Math.hypot(p.x - sx, p.z - sz) < 0.8) return; sx = p.x; sz = p.z; let n = 0; const cx = Math.floor(p.x), cz = Math.floor(p.z); if (turf.size > 20000) turf.clear();
    for (let i = cx - SR; i <= cx + SR; i++) for (let j = cz - SR; j <= cz + SR; j++) { const x = i + 0.5, z = j + 0.5, d = Math.hypot(x - p.x, z - p.z); if (d > SR || n >= 1000) continue; const k = i * 100003 + j; let q = turf.get(k); if (q === undefined) { q = [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].every(([a, b]) => lc.at(x + a, z + b) === CLS.LAWN) && !blocked(x, z) ? [terrain.surface(x, z), terrain.surface(x + 0.4, z) - terrain.surface(x - 0.4, z), terrain.surface(x, z + 0.4) - terrain.surface(x, z - 0.4)] : null; turf.set(k, q); } if (!q) continue;
      const e = o.matrix.elements, h = Math.min(1, (SR - d) / 6) * (0.8 + hash2(i, j) * 0.4), a = (hash2(j, i) * 4 | 0) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), gx = q[1] / 0.8, gz = q[2] / 0.8; e[0] = c; e[1] = c * gx - s * gz; e[2] = -s; e[3] = 0; e[4] = 0; e[5] = h; e[6] = 0; e[7] = 0; e[8] = s; e[9] = s * gx + c * gz; e[10] = c; e[11] = 0; e[12] = x; e[13] = q[0] - 0.004; e[14] = z; e[15] = 1; S.setMatrixAt(n, o.matrix); const v = 0.85 + hash2(i * 0.3, j * 0.7) * 0.3; S.setColorAt(n++, col.setRGB(0.070 * v, 0.108 * v, 0.030 * v)); }
    S.count = n; S.visible = n > 0; S.instanceMatrix.needsUpdate = S.instanceColor.needsUpdate = true;
  }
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
    const up = p.y - terrain.sample(p.x, p.z); group.visible = on && up < 14; if (group.visible && up < 7) lawn(p); else S.visible = false; if (!group.visible || (!todo && Math.hypot(p.x - lx, p.z - lz) < 2.5)) return; const R = 30, n = Math.ceil(R / TILE), ci = Math.floor(p.x / TILE), cj = Math.floor(p.z / TILE), t0 = performance.now(); let made = 0;
    const missing = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (!cache.has((ci + i) + ',' + (cj + j))) missing.push([i, j]);
    if (missing.length) { missing.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]); for (const [i, j] of missing) { if (made && !all && performance.now() - t0 > 1) break; tile(ci + i, cj + j); made++; } }
    todo = made < missing.length; if (todo && made && !all && Math.hypot(p.x - lx, p.z - lz) < 2.5) return; // finish the tiles first, then place them once
    lx = p.x; lz = p.z; G.count = F.count = 0;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const [k, x, z, h, ry, v, y] of cache.get((ci + i) + ',' + (cj + j)) || []) {
      const d = Math.hypot(x - p.x, z - p.z), lim = h < 0.16 ? 20 : R; if (d > lim) continue; const im = k ? F : G; if (im.count >= im.instanceMatrix.count) continue; const s = h * Math.min(1, (lim - d) / 5); // grow in at the edge, so nothing pops
      o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(k ? h * 1.25 : Math.max(0.3, h * 1.4), k ? s * 0.95 : s, k ? h * 1.25 : Math.max(0.3, h * 1.4)); o.updateMatrix(); im.setMatrixAt(im.count, o.matrix); im.setColorAt(im.count++, k ? col.setRGB(0.20 * v + 0.02, 0.25 * v, 0.10 * v) : col.setRGB(0.24 * v, 0.26 * v, 0.11 * v));
    }
    for (const im of [G, F]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.visible = im.count > 0; }
  }
  return { group, update, set(v) { on = v; lx = 1e9; } };
}

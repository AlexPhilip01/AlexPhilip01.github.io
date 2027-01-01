// Colossus: the carved wooden polar bear beside the woodland path east of Founder's Building (data/bear.json, made by tools/build_bear.py)
import { T, dataFile, mulberry32 } from './util.js';
import * as MT from './materials.js';

export async function buildBear(base, cfg, terrain) {
  const d = await dataFile(base, 'bear.json').then(r => r.json()), g = new T.Group(); g.name = 'Colossus'; const n = d.v.length / 3, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = d.v[i * 3] / 1000, y = d.v[i * 3 + 1] / 1000, z = d.v[i * 3 + 2] / 1000; pos.set([x, y, z], i * 3); uv.set([(x * 0.8 + z * 0.9) / 0.7, y / 1.6], i * 2); // the grain runs up the trunk
    const under = y > 0.3 && y < 0.95 ? 1 : 0, warm = Math.max(0, Math.sin(x * 9 + y * 4) * 0.5 + 0.35 * under), k = 0.93 + 0.07 * Math.sin(y * 13 + x * 17); col.set([k, k * (0.965 - 0.035 * warm), k * (0.9 - 0.11 * warm)], i * 3); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(d.f); geo.computeVertexNormals();
  // sheltered folds are darker: the average of the normals round a point against the way out from the middle of the body
  const wood = MT.std('bear:wood', { tex: MT.timber('bear', { base: '#b7a891', tile: 1, size: 512, board: 1 }), rough: 0.86, envI: 0.25, vertexColors: true }), bear = new T.Mesh(geo, wood); bear.castShadow = true; bear.receiveShadow = true; bear.name = 'Colossus:bear';
  const y0 = terrain.surface(cfg.x, cfg.z); g.position.set(cfg.x, y0, cfg.z); g.rotation.y = cfg.ry; bear.position.y = 0.05;
  // the slice of trunk it stands on, and the bed of chippings round it
  const disc = new T.Mesh(new T.CylinderGeometry(0.72, 0.74, 0.16, 40), MT.std('bear:disc', { tex: MT.concrete('bear-disc', { base: '#a89c86', tile: 1 }), rough: 0.95, envI: 0.15 })); disc.position.y = -0.02; disc.receiveShadow = true; disc.name = 'Colossus:base';
  const P = [], U = [], I = [], R = 2.5, rnd = mulberry32(8), c = Math.cos(cfg.ry), s = Math.sin(cfg.ry), put = (x, z, e) => { const wx = cfg.x + x * c + z * s, wz = cfg.z - x * s + z * c; P.push(x, terrain.surface(wx, wz) - y0 + 0.025 - e, z); U.push(x / 1.5, z / 1.5); }; put(0, 0, 0);
  const rings = 6, seg = 72, ph = [rnd() * 6, rnd() * 6, rnd() * 6], wob = Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2; return 1 + 0.07 * Math.sin(2 * a + ph[0]) + 0.05 * Math.sin(3 * a + ph[1]) + 0.025 * Math.sin(7 * a + ph[2]); }); for (let k = 1; k <= rings; k++) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, r = R * k / rings * (k > 3 ? 1 + (wob[i] - 1) * (k - 3) / 3 : 1) * (1 + 0.25 * Math.max(0, Math.cos(a))); put(Math.sin(a) * r, Math.cos(a) * r, k === rings ? 0.05 : 0); }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; I.push(0, 1 + i, 1 + j); for (let k = 0; k < rings - 1; k++) { const a = 1 + k * seg + i, b = 1 + k * seg + j; I.push(a, a + seg, b, b, a + seg, b + seg); } }
  const bed = new T.BufferGeometry(); bed.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bed.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); bed.setIndex(I); bed.computeVertexNormals(); const chips = new T.Mesh(bed, MT.std('bear:chips', { tex: MT.gravel('woodchip', { base: '#8d7a60', tile: 1.5 }), rough: 1, envI: 0.1 })); chips.receiveShadow = true; chips.name = 'Colossus:chippings';
  g.add(bear, disc, chips); g.userData.settled = true; g.updateMatrixWorld(true); return { group: g, block: grid => grid.fillCircle(cfg.x, cfg.z, 0.55, true) };
}

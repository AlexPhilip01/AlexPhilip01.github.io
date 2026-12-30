// Trees. Positions and heights: campus map symbols and the 2023 surface model (campus.json), the surface model outside the campus and
// OpenStreetMap (environment.json). Species: three Cedars of Lebanon are mapped, three copper beeches are seen in the September 2025 aerial
// photograph; every other species is chosen by setting and is illustrative.
// Four levels of detail: far = one simple crown per tree; middle = a lobed crown on a forked trunk; fine = the same with rounder lobes; near = that with leaf sprays.
import { ringBounds, T, distToSegment, instanced, mulberry32, hash2, mergeGeometries, pointInRing } from './util.js';
import * as MT from './materials.js';
import { CLS } from './ground.js';

const shade = (m, f) => { const p = m.attributes.position, c = m.attributes.color; for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, k, k, k); } return m; };
const uvs = (g, k) => { const u = g.attributes.uv; if (u) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k * 2, u.getY(i) * k); return g; };
// lobes: [x, y, z, r, ry] on a unit crown; smooth ellipsoid normals, slightly ragged outline
function lobed(lobes, seed, detail = 0, uvk = 2) {
  const r = mulberry32(seed);
  const m = mergeGeometries(lobes.map(([cx, cy, cz, s, sy]) => {
    const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, jit = new Map(), a = r() * 6.28, ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < p.count; k++) {
      const x0 = p.getX(k), y = p.getY(k), z0 = p.getZ(k), key = x0.toFixed(2) + y.toFixed(2) + z0.toFixed(2); if (!jit.has(key)) jit.set(key, 0.88 + r() * 0.24); const j = jit.get(key), x = x0 * ca - z0 * sa, z = x0 * sa + z0 * ca;
      const nx = x / s, ny = y / sy, nz = z / s, l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(k, nx / l, ny / l, nz / l); p.setXYZ(k, x * s * j + cx, y * sy * j + cy, z * s * j + cz);
    }
    return uvs(g, uvk);
  }), { color: true });
  // the normals lean towards the crown's own outward direction, so that the lobes read as one mass lit from one side
  const p = m.attributes.position, n = m.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 0.25, z = p.getZ(i), l = Math.hypot(x, y, z) || 1, a = n.getX(i) + x / l * 0.8, b = n.getY(i) + y / l * 0.8, c = n.getZ(i) + z / l * 0.8, q = Math.hypot(a, b, c) || 1; n.setXYZ(i, a / q, b / q, c / q); }
  return m;
}
const ring = (n, y, d, s, sy, r, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + i / n * 6.283 + (r() - 0.5) * 0.5; return [Math.cos(a) * d, y + (r() - 0.5) * 0.16, Math.sin(a) * d, s * (0.88 + r() * 0.24), sy * (0.88 + r() * 0.24)]; });
const ao = (x, y, z) => 0.42 + 0.58 * Math.min(1, Math.max(0, (y + 0.75) / 1.45)) * (0.72 + 0.28 * Math.min(1, Math.hypot(x, z)));
const CROWN = {
  broad: (FINE = 0) => { const r = mulberry32(11); return shade(lobed([[0, 0.1, 0, 0.66, 0.72], ...ring(5, -0.18, 0.56, 0.46, 0.4, r), ...ring(3, 0.46, 0.3, 0.42, 0.38, r, 0.6)], 11, FINE), ao); },
  oak: (FINE = 0) => { const r = mulberry32(23); return shade(lobed([[0, 0, 0, 0.7, 0.62], ...ring(6, -0.2, 0.64, 0.44, 0.34, r), ...ring(3, 0.36, 0.36, 0.44, 0.34, r, 0.4)], 23, FINE), ao); },
  birch: (FINE = 0) => { const r = mulberry32(31); return shade(lobed([[0, 0.45, 0, 0.42, 0.5], [0.1, -0.1, 0.05, 0.55, 0.5], ...ring(4, -0.45, 0.4, 0.38, 0.4, r)], 31, FINE), ao); },
  cypress: () => shade(lobed([[0, -0.35, 0, 0.9, 0.62], [0, 0.2, 0, 0.72, 0.6], [0, 0.7, 0, 0.42, 0.42]], 5), (x, y) => 0.6 + 0.4 * (y + 1) / 2),
  // layered sprays that droop at the tips, narrowing to a leader
  conifer: () => {
    const r = mulberry32(3), parts = [];
    for (let i = 0; i < 7; i++) { const t = i / 7, R = (1 - t * 0.86) * (0.92 + r() * 0.16), g = new T.ConeGeometry(R, 0.62, 9, 1, true).toNonIndexed(), p = g.attributes.position, ph = r() * 6; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(z, x), q = y < 0 ? 0.78 + 0.32 * (0.5 + 0.5 * Math.sin(a * 4.5 + ph)) : 1; p.setXYZ(k, x * q, (y < 0 ? y - 0.1 * q : y) + i * 0.4, z * q); } g.computeVertexNormals(); parts.push(uvs(g, 3)); }
    const m = mergeGeometries(parts, { color: true }); return shade(m, (x, y, z) => { const s = Math.hypot(x, z) / Math.max(0.12, 1 - y / 3); return (0.45 + 0.55 * Math.min(1, s)) * (0.8 + 0.2 * Math.min(1, y / 2.5)); });
  },
  // Cedar of Lebanon: wide flat plates of foliage on spreading limbs
  cedar: () => {
    const r = mulberry32(8), L = []; [[0.05, 0.95, 6], [0.42, 0.8, 5], [0.8, 0.6, 5], [1.15, 0.42, 4], [1.45, 0.2, 2]].forEach(([y, d, n], q) => { L.push([0, y, 0, d * 0.42, 0.09]); for (const l of ring(n, y, d * 0.62, 0.36 * (0.75 + d * 0.4), 0.085, r, q * 0.9)) L.push(l); });
    return shade(lobed(L, 9, 1, 1.6), (x, y, z) => 0.55 + 0.45 * Math.min(1, Math.hypot(x, z) + y * 0.2));
  }
};
// leaf sprays for the nearest trees: small double-sided cards on the shell of the crown
function sprays(n, seed, { size = 0.34, flat = false, shell = (a, b) => [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], tilt = 0.7 } = {}) {
  const r = mulberry32(seed), P = [], N = [], U = [], C = []; const v = (x, y, z) => new T.Vector3(x, y, z);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, b = Math.asin(-0.55 + r() * 1.5 > 1 ? 1 : -0.55 + r() * 1.5), o = v(...shell(a, b, r)), out = v(o.x, o.y + 0.2, o.z).normalize(), nrm = out.clone().add(v((r() - 0.5) * tilt, (r() - 0.5) * tilt, (r() - 0.5) * tilt)).normalize();
    const t = v(-out.z, 0, out.x); if (t.lengthSq() < 0.01) t.set(1, 0, 0); t.normalize(); const up = nrm.clone().cross(t).normalize().multiplyScalar(-1), s = size * (0.75 + r() * 0.5), roll = r() * 6.28, tx = t.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)), ty = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(t, -Math.sin(roll));
    if (flat) { ty.y *= 0.3; tx.y *= 0.3; }
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => o.clone().addScaledVector(tx, x * s / 2).addScaledVector(ty, y * s / 2)), k = 0.7 + 0.3 * Math.min(1, Math.max(0, o.y + 0.5)) + r() * 0.12;
    for (const j of [0, 1, 2, 0, 2, 3]) { P.push(q[j].x, q[j].y, q[j].z); N.push(out.x, out.y, out.z); U.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); C.push(k, k, k); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g;
}
function leafMass() {
  return MT.painted('leafmass', 256, ({ a, h, r, w, rnd }) => {
    a.fillStyle = '#8f8f8f'; a.fillRect(0, 0, w, w); h.fillStyle = '#606060'; h.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) { const v = 118 + rnd() * 120 | 0, x = rnd() * w, y = rnd() * w, s = 2.5 + rnd() * 4, t = rnd() * 3; for (const dx of [0, x > w - 8 ? -w : 0]) { a.fillStyle = `rgb(${v},${v},${v})`; a.beginPath(); a.ellipse(x + dx, y, s, s * 0.55, t, 0, 7); a.fill(); h.fillStyle = `rgb(${v},${v},${v})`; h.beginPath(); h.ellipse(x + dx, y, s, s * 0.55, t, 0, 7); h.fill(); } }
    r.fillStyle = '#e0e0e0'; r.fillRect(0, 0, w, w);
  }, { normal: 2.4 });
}
function sprayTexture(needles) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }), r = mulberry32(needles ? 77 : 41);
  for (let i = 0; i < (needles ? 1100 : 430); i++) { const a = r() * 6.283, d = Math.pow(r(), 0.6) * 114, px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d, v = 135 + r() * 120 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); if (needles) x.ellipse(px, py, 9 + r() * 6, 1.3, a + (r() - 0.5), 0, 7); else x.ellipse(px, py, 5.5 + r() * 4, 3 + r() * 2, r() * 3.14, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
// flared trunk with three rising limbs that reach into the crown; unit height, unit girth
function trunkGeometry(limbs = 3, straight = false) {
  const parts = []; const tube = (pts, rad, seg) => { const g = new T.BufferGeometry(), P = [], N = [], U = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < seg; k++) { const c = (j, m) => { const a = m / seg * 6.283; return { p: [pts[j][0] + Math.cos(a) * rad[j], pts[j][1], pts[j][2] + Math.sin(a) * rad[j]], n: [Math.cos(a), 0, Math.sin(a)], u: [m / seg * 2, pts[j][1] * 3] }; }, A = c(i, k), B = c(i + 1, k), D = c(i + 1, k + 1), E = c(i, k + 1); for (const q of [A, B, D, A, D, E]) { P.push(...q.p); N.push(...q.n); U.push(...q.u); } } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); parts.push(g); };
  tube([[0, 0, 0], [0.01, 0.07, 0], [0.02, 0.5, 0.01], [0, straight ? 1.7 : 0.95, 0]], [0.46, 0.31, 0.24, straight ? 0.08 : 0.2], 7);
  for (let i = 0; i < limbs; i++) { const a = i / limbs * 6.283 + 0.4, d = 1.15 + (i % 2) * 0.3; tube([[0, 0.72 + i * 0.07, 0], [Math.cos(a) * d * 0.45, 1.05 + i * 0.05, Math.sin(a) * d * 0.45], [Math.cos(a) * d, 1.55, Math.sin(a) * d]], [0.15, 0.11, 0.05], 5); }
  return mergeGeometries(parts);
}

// Tree symbols on an illustrated map are approximate: trees that would stand on, or within 2.2 m of, a road or
// paved area are left out (the same rule is used for collisions, so nothing invisible blocks the car).
export function treeOk(lc, founders, x, z) {
  const c = lc.at(x, z); if (c === CLS.ROAD || c === CLS.PAVING) return false;
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (lc.at(x + Math.cos(a) * 2.2, z + Math.sin(a) * 2.2) === CLS.ROAD) return false; }
  return !(founders && pointInRing(x, z, founders.outline));
}
// every tree that can stand on campus: [x, z, size, species or undefined]
let made = null; // worked out once: the drawing and the collision grid both ask for it
export function campusTrees(data, env, lc, founders, phone) {
  if (made && made.data === data && made.env === env && made.phone === !!phone) return made.list;
  const copper = [[28.2, -61.5], [35.6, 37.8], [-108.5, 102.5]]; // dark purple crowns in the September 2025 aerial photograph
  // shapes with their bounds, so that most are passed over without measuring
  const rings = [env.tennis, ...env.beds.map(b => b.p), ...(env.pitches.artificial || []), ...(env.underpass ? [[[137, 75], [160, 72], [161, 83], [137, 83.5]]] : [])].map(p => [ringBounds(p), p]), segs = data.paths.edges.flatMap(({ 4: p }) => p.slice(1).map((q, i) => { const a = p[i]; return [Math.min(a[0], q[0]) - 1.9, Math.max(a[0], q[0]) + 1.9, Math.min(a[1], q[1]) - 1.9, Math.max(a[1], q[1]) + 1.9, a, q]; }));
  const clear = (x, z) => { for (const [b, p] of rings) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pointInRing(x, z, p)) return false; for (const s of segs) if (x > s[0] && x < s[1] && z > s[2] && z < s[3] && distToSegment(x, z, s[4][0], s[4][1], s[5][0], s[5][1]) < 1.9) return false; return true; };
  const gaps = [...(data.doors || []), ...(data.signs || [])].filter(d => d.x !== undefined).map(d => [d.x + d.nx * 2.6, d.z + d.nz * 2.6]), door = (x, z, s) => gaps.some(([a, b]) => Math.hypot(a - x, b - z) < 3.2 + 1.7 * s); // nothing grows in front of an entrance
  const list = []; data.trees.forEach(([x, z, s], i) => { if (phone && i % 2) return; if (treeOk(lc, founders, x, z) && !(env.colossus && (Math.hypot(x - env.colossus.x, z - env.colossus.z) < 3.4 || (Math.abs(z - env.colossus.z) < 2.6 && x > env.colossus.x && x < env.colossus.x + 6))) && clear(x, z) && !door(x, z, s)) list.push([x, z, s, copper.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.3) ? 'copper' : undefined]); });
  for (const [x, z, h, sp] of env.campus_trees) { const c = lc.at(x, z); if (c === CLS.ROAD || (env.underpass && x > 137 && x < 160 && z > 74 && z < 83.5) || (founders && pointInRing(x, z, founders.outline))) continue; list.push([x, z, h / 9.9, sp === 'cedar' ? 'cedar' : undefined]); }
  for (const [x, z] of env.specimens.cypress) list.push([x, z, 0.62, 'cypress']);
  made = { data, env, phone: !!phone, list }; return list;
}
// Leaf cards are lit by their set normals from both sides. Leaves are matt: almost no mirror highlight, which otherwise bleaches crowns seen against the sun
export function matt(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.12; reflectedLight.indirectSpecular *= 0.4;'); }; m.customProgramCacheKey = () => 'matt'; return m; }
// Crowns: the leaf pattern is laid on from three sides in the world's own scale, so it does not stretch over the lobes; thin places are cut through, most of all along the outline, which breaks up the flat edges
function leafy(m, cut) {
  matt(m); const lit = m.onBeforeCompile; m.onBeforeCompile = sh => { lit(sh);
    sh.vertexShader = 'varying vec3 vTW; varying vec3 vTN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 tw = vec4(transformed, 1.0); vec3 tn = objectNormal;
      #ifdef USE_INSTANCING
        tw = instanceMatrix * tw; tn = mat3(instanceMatrix) * tn;
      #endif
      vTW = (modelMatrix * tw).xyz; vTN = mat3(modelMatrix) * tn;`);
    sh.fragmentShader = 'varying vec3 vTW; varying vec3 vTN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec3 tN = normalize(vTN), tB = pow(abs(tN), vec3(3.0)); tB /= tB.x + tB.y + tB.z; vec3 tP = vTW * 0.62;
      float lf = texture2D(map, tP.zy).r * tB.x + texture2D(map, tP.xz).r * tB.y + texture2D(map, tP.xy).r * tB.z; lf *= lf;
      ${cut ? `vec3 tQ = vTW.yzx * 0.21; float big = texture2D(map, tQ.xy).r * 0.5 + texture2D(map, tQ.zx).r * 0.5; float face = abs(dot(tN, normalize(cameraPosition - vTW)));
      if (lf * (0.55 + 0.8 * big) < mix(0.44, 0.15, smoothstep(0.02, 0.5, face))) discard; diffuseColor.rgb *= 0.75 + 0.5 * big;` : ''}
      diffuseColor.rgb *= 0.30 + 1.05 * lf;`); };
  m.customProgramCacheKey = () => 'leafy' + cut; return m;
}
export function buildTrees(data, env, lc, founders, terrain, { phone = false } = {}) {
  const group = new T.Group(); group.name = 'trees';
  const leaf = leafMass();
  const crownM = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.92, metalness: 0, map: leaf.map, envMapIntensity: 0.25 });
  const farM = new T.MeshStandardMaterial({ color: '#b9bcb6', vertexColors: true, roughness: 1, metalness: 0, map: leaf.map, envMapIntensity: 0.2 });
  const shadowOnly = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // the finest crowns are drawn in full but cast the shadow of the simpler shape
  leafy(crownM, true); leafy(farM, false);
  const barkT = MT.painted('barktex', 128, ({ a, h, w, rnd }) => { a.fillStyle = '#8a7c6c'; a.fillRect(0, 0, w, w); h.fillStyle = '#909090'; h.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * w, l = 10 + rnd() * 34, v = rnd() < 0.6 ? 40 : 170; a.fillStyle = `rgba(${v},${v * 0.9 | 0},${v * 0.8 | 0},${0.2 + rnd() * 0.3})`; a.fillRect(x, y, 1 + rnd() * 2.5, l); h.fillStyle = v < 100 ? '#404040' : '#d0d0d0'; h.fillRect(x, y, 1 + rnd() * 2, l); } }, { normal: 2.5 });
  const barkM = MT.std('bark', { color: '#8e8a82', tex: barkT, rough: 0.95, envI: 0.15 }), birchBark = MT.std('bark:birch', { color: '#d8d3c8', tex: barkT, rough: 0.9, envI: 0.25 });
  // dimensions in metres for a map size of 1; heights come from the surface model through the size
  const round = shade(lobed([[0, 0, 0, 0.94, 0.94]], 4, 0, 2), ao), S_ = o => ({ crownLow: round, trunkH: 2.6, limbs: 3, ...o });
  const spire = (() => { const g = new T.ConeGeometry(1, 3.0, 7).toNonIndexed(); g.translate(0, 1.25, 0); uvs(g, 2); return shade(mergeGeometries([g], { color: true }), (x, y) => 0.62 + 0.38 * Math.min(1, y / 2.4)); })();
  const species = {
    broad: S_({ crown: CROWN.broad(), crownY: 6.0, crownS: [4.4, 4.0, 4.4], colors: ['#5a8030', '#688c33', '#7a943a', '#4c742d', '#84983c', '#5d8438'] }),
    oak: S_({ crown: CROWN.oak(), trunkH: 2.4, crownY: 6.1, crownS: [5.2, 4.3, 5.2], colors: ['#4a6f27', '#587b2c', '#426424', '#648430'] }),
    birch: S_({ crown: CROWN.birch(), trunkH: 3.2, crownY: 6.4, crownS: [2.8, 4.2, 2.8], colors: ['#889f40', '#94a646', '#7a923c'], bark: birchBark }),
    copper: S_({ crown: CROWN.broad(), crownY: 5.9, crownS: [4.8, 4.2, 4.8], colors: ['#54303a', '#4a2a35'] }),
    conifer: S_({ crown: CROWN.conifer(), crownLow: spire, trunkH: 2.4, limbs: 0, crownY: 2.4, crownS: [2.8, 2.75, 2.8], colors: ['#35523c', '#3f5f46', '#2f4a36', '#4a6857'], needles: true }),
    cedar: S_({ crown: CROWN.cedar(), crownLow: CROWN.cedar(), trunkH: 3.6, limbs: 4, crownY: 3.6, crownS: [7.0, 4.2, 7.0], colors: ['#3a5540', '#445f49', '#33503d'], needles: true }),
    cypress: S_({ crown: CROWN.cypress(), trunkH: 0.6, limbs: 0, crownY: 5.3, crownS: [1.25, 5.0, 1.25], colors: ['#2f4a2e', '#35512f'], needles: true })
  };
  const near = { broad: sprays(210, 5, { size: 0.34, shell: (a, b, r) => { const k = 0.78 + r() * 0.24; return [Math.cos(a) * Math.cos(b) * k, Math.sin(b) * 0.8 * k, Math.sin(a) * Math.cos(b) * k]; } }), needles: sprays(170, 9, { size: 0.36, flat: true, shell: (a, b, r) => { const y = r() * 2.35, R = Math.max(0.12, 1 - y / 2.75) * (0.7 + r() * 0.42); return [Math.cos(a) * R, y, Math.sin(a) * R]; } }) };
  near.cedar = sprays(230, 13, { size: 0.3, flat: true, shell: (a, b, r) => { const L = [[0.05, 0.98], [0.42, 0.84], [0.8, 0.64], [1.15, 0.46], [1.45, 0.24]][(r() * 5) | 0], R = L[1] * (0.45 + r() * 0.62); return [Math.cos(a) * R, L[0] + (r() - 0.4) * 0.12, Math.sin(a) * R]; } });
  near.cypress = sprays(90, 19, { size: 0.3, shell: (a, b, r) => { const y = -0.95 + r() * 2, R = (y > 0.1 ? 1 - (y - 0.1) * 0.8 : 0.92) * (0.85 + r() * 0.2); return [Math.cos(a) * R, y, Math.sin(a) * R]; } });
  const nearGeo = { broad: near.broad, oak: near.broad, birch: near.broad, copper: near.broad, conifer: near.needles, cedar: near.cedar, cypress: near.cypress };
  const trunkG = {}; const trunkFor = S => trunkG[S.limbs] || (trunkG[S.limbs] = trunkGeometry(S.limbs, !S.limbs));
  const CH = 220, chunks = new Map(), r = mulberry32(17), fc = founders ? founders.features : null; let cedarCount = 0; const cedars = env.campus_trees.filter(t => t[3] === 'cedar');
  const add = (x, z, s, sp, outer) => {
    const key = Math.floor(x / CH) + ',' + Math.floor(z / CH); if (!chunks.has(key)) chunks.set(key, {}); const ch = chunks.get(key), v = s * (0.94 + r() * 0.12), S = species[sp]; // height from the surface model; crowns widen more slowly than trees grow
    (ch[sp] = ch[sp] || []).push({ x, z, y: terrain.surface(x, z), s: v, w: (sp === 'cedar' ? 0.75 : sp === 'cypress' ? 1.6 : 1) * (0.5 + 0.42 * Math.min(v, 1.9)), ry: r() * 6.28, col: S.colors[(r() * S.colors.length) | 0], v: 0.8 + r() * 0.38, outer });
  };
  if (!phone) for (const k of ['broad', 'oak', 'birch']) species[k].fine = CROWN[k](1); species.copper.fine = species.broad.fine;
  for (const [x, z, s, given] of campusTrees(data, env, lc, founders, phone)) {
    const c = lc.at(x, z), h = hash2(x * 0.37, z * 0.71), dF = fc ? Math.hypot(x - fc.lanternTower[0], z - fc.lanternTower[1]) : 1e9; let sp = given;
    // a few great cedars stand alone on the lawns round Founder's (original project, from the campus video), besides the three that are mapped
    if (!sp && dF < 200 && s > 1.3 && c === CLS.LAWN && cedarCount < 14 && cedars.every(q => Math.hypot(q[0] - x, q[1] - z) > 26)) { sp = 'cedar'; cedarCount++; cedars.push([x, z]); }
    if (!sp) sp = c === CLS.WOOD ? (h < 0.08 ? 'conifer' : h < 0.48 ? 'oak' : h < 0.56 ? 'birch' : 'broad') : (h < 0.1 ? 'birch' : h < 0.16 ? 'conifer' : h < 0.42 ? 'oak' : 'broad');
    add(x, z, s, sp, false);
  }
  env.trees.forEach(([x, z, h], i) => { if (phone && i % 4) return; const q = hash2(x * 0.37, z * 0.71); add(x, z, h / 9.9, q < 0.12 ? 'conifer' : q < 0.4 ? 'oak' : q < 0.5 ? 'birch' : 'broad', true); });

  const lods = [], GC = 20, crownGrid = new Map(); let total = 0; // crowns by 20 m cell, for the tour cameras and the near sprays
  for (const [key, ch] of chunks) {
    const hi = new T.Group(), lo = new T.Group(); hi.name = lo.name = 'trees:' + key; const far = new Map(), fine = [];
    for (const [sp, list] of Object.entries(ch)) {
      const S = species[sp]; total += list.length;
      const trunks = list.map(t => ({ x: t.x, y: t.y - 0.25, z: t.z, sx: 0.3 + t.w * 0.72, sy: (S.trunkH * t.s + 1.4) * (S.limbs ? 1 : 1.5), sz: 0.3 + t.w * 0.72, ry: t.ry }));
      const crowns = list.map(t => ({ x: t.x, y: t.y + S.crownY * t.s, z: t.z, sx: S.crownS[0] * t.w, sy: S.crownS[1] * t.s, sz: S.crownS[2] * t.w, ry: t.ry, color: new T.Color(t.col).convertSRGBToLinear().multiplyScalar(t.v * 1.6), sp }));
      for (const c of crowns) { const g = Math.floor(c.x / GC) + ',' + Math.floor(c.z / GC); if (!crownGrid.has(g)) crownGrid.set(g, []); crownGrid.get(g).push(c); }
      hi.add(instanced(trunkFor(S), S.bark || barkM, trunks, { shadow: true })); const mid = instanced(S.crown, crownM, crowns, { shadow: true, color: true }); hi.add(mid); if (S.fine && !phone) { const f = instanced(S.fine, crownM, crowns, { shadow: false, color: true }), sh = instanced(S.crown, shadowOnly, crowns, { shadow: true, receive: false }); f.visible = sh.visible = false; hi.add(sh); hi.add(f); fine.push([mid, f, sh]); }
      if (!far.has(S.crownLow)) far.set(S.crownLow, []); far.get(S.crownLow).push(...crowns);
    }
    for (const [g, l] of far) lo.add(instanced(g, farM, l, { shadow: false, receive: false, color: true }));
    const [cx, cz] = key.split(',').map(Number); group.add(hi, lo); lo.visible = false; lods.push({ hi, lo, fine, close: false, centre: new T.Vector3((cx + 0.5) * CH, 0, (cz + 0.5) * CH) });
  }
  // the near level: instanced leaf sprays, refilled as the camera moves
  const NR = 84, CAP = 640, fresh = {}, o3 = new T.Object3D();
  if (!phone) for (const k of new Set(Object.keys(species))) { const m = matt(new T.MeshStandardMaterial({ map: sprayTexture(species[k].needles), alphaTest: 0.42, side: T.DoubleSide, vertexColors: true, roughness: 0.9, envMapIntensity: 0.25 })), im = new T.InstancedMesh(nearGeo[k], m, CAP); im.setColorAt(0, new T.Color('#fff')); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.name = 'trees:near:' + k; group.add(im); fresh[k] = im; }
  let nx = 1e9, nz = 1e9, nearR = NR; const setNear = r => { nearR = r; nx = 1e9; };
  function refill(p) {
    if (phone || Math.hypot(p.x - nx, p.z - nz) < 7) return; nx = p.x; nz = p.z; for (const k in fresh) fresh[k].count = 0; const R = Math.ceil(nearR / GC), gx = Math.floor(p.x / GC), gz = Math.floor(p.z / GC);
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const c of crownGrid.get((gx + i) + ',' + (gz + j)) || []) { const im = fresh[c.sp]; if (im.count >= CAP || Math.hypot(c.x - p.x, c.z - p.z) - c.sx > nearR) continue; o3.position.set(c.x, c.y, c.z); o3.rotation.set(0, c.ry, 0); o3.scale.set(c.sx, c.sy, c.sz); o3.updateMatrix(); im.setMatrixAt(im.count, o3.matrix); im.setColorAt(im.count++, c.color); }
    for (const k in fresh) { fresh[k].instanceMatrix.needsUpdate = true; fresh[k].instanceColor.needsUpdate = true; fresh[k].visible = fresh[k].count > 0; }
  }
  // switch chunks between detailed and simple crowns by distance from the camera
  function update(p) {
    const up = Math.max(0, p.y - terrain.sample(p.x, p.z)); if (up < 60) refill(p); else for (const k in fresh) fresh[k].visible = false; if (up >= 60) nx = 1e9;
    for (const L of lods) { const d = Math.max(0, Math.hypot(L.centre.x - p.x, L.centre.z - p.z) - CH * 0.7), e = Math.hypot(d, up * 0.7), far = e > (phone ? 60 : 125), close = e < 6 && nearR > 40; if (close !== L.close) { L.close = close; for (const [m, f, q] of L.fine) { m.visible = !close; f.visible = q.visible = close; } } L.hi.visible = !far; L.lo.visible = far; }
  }
  // every chunk with its simple crowns only, while a reflection is drawn
  let saved = null; function simple(on) { if (on) { saved = lods.map(L => [L.hi.visible, L.lo.visible]); for (const L of lods) { L.hi.visible = false; L.lo.visible = true; } for (const k in fresh) fresh[k].count0 = fresh[k].visible, fresh[k].visible = false; } else { lods.forEach((L, i) => { [L.hi.visible, L.lo.visible] = saved[i]; }); for (const k in fresh) fresh[k].visible = fresh[k].count0; } }
  // how much foliage stands between the camera p and the target q: near crowns count most; the last `stop` metres are ignored
  function foliage(p, q, stop = 12) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, L = Math.hypot(dx, dy, dz) || 1, seen = new Set(); let sum = 0;
    for (let d = 0; d <= Math.max(0, L - stop); d += 6) {
      const x = p.x + dx * d / L, z = p.z + dz * d / L, gx = Math.floor(x / GC), gz = Math.floor(z / GC);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of crownGrid.get((gx + i) + ',' + (gz + j)) || []) {
        if (seen.has(c)) continue;
        const pad = 1.15 + (d < 25 ? 0.35 : 0), y = p.y + dy * d / L, e = Math.hypot((x - c.x) / (c.sx * pad + 1), (y - c.y) / (c.sy * pad + 1), (z - c.z) / (c.sz * pad + 1));
        if (e < 1) { seen.add(c); sum += d < 12 ? 6 : d < 30 ? 3 : 1; }
      }
    }
    return sum;
  }
  return { group, update, simple, foliage, setNear, near: NR, count: total, crowns: crownGrid };
}

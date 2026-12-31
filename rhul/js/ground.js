// Ground: the terrain mesh (terrain.js) with one material whose shader blends tiled surface textures by the campus land-cover map
// (traced from the campus map; see tools/build_data.py), plus kerbs along every road edge and the road markings.
import { T, clamp, Soup, distToSegment, instanced, mulberry32, offsetRing, ringBounds, pointInRing } from './util.js';
import { settle } from './terrain.js';
import * as MT from './materials.js';

export const CLS = { OUTSIDE: 0, LAWN: 1, WOOD: 2, ROAD: 3, PAVING: 5, PATH: 7 };

// land-cover lookups in scene metres
export function makeLandcover(data, img) {
  const G = data.grid, w = G.w, h = G.h;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, w, h).data, cls = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) cls[i] = px[i * 4];
  const det = G.a * G.e - G.b * G.d;
  const inv = { a: G.e / det, b: -G.b / det, d: -G.d / det, e: G.a / det };
  const toGrid = (x, z) => { const X = x - G.c, Z = z - G.f; return [inv.a * X + inv.b * Z, inv.d * X + inv.e * Z]; };
  function at(x, z) {
    const [gx, gy] = toGrid(x, z), ix = Math.round(gx), iy = Math.round(gy);
    if (ix < 0 || iy < 0 || ix >= w || iy >= h) return CLS.OUTSIDE;
    return cls[iy * w + ix];
  }
  return { cls, w, h, toGrid, at, inv, G };
}

function splatTextures(lc, cls, paving = []) {
  const { w, h } = lc, n = w * h;
  const a = new Uint8Array(n * 4), b = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const c = cls[i], o = i * 4;
    a[o] = c === 3 ? 255 : 0; a[o + 1] = c === 7 ? 255 : 0; a[o + 2] = c === 5 ? 255 : 0; a[o + 3] = c === 2 ? 255 : 0;
    b[o] = c === 0 ? 255 : 0; b[o + 3] = 255;
  }
  // ways whose paving is known from photographs: green = red-brown blocks, blue = grey tarmac
  // alpha is taken away where the floor is concrete (Car Park 9)
  for (const q of paving) if (q.o) { const B = ringBounds(q.o); for (let x = B.x0; x <= B.x1; x += 0.3) for (let z = B.z0; z <= B.z1; z += 0.3) if (pointInRing(x, z, q.o)) { const [gx, gy] = lc.toGrid(x, z); b[(Math.round(gy) * w + Math.round(gx)) * 4 + 3] = 0; } }
  for (const q of paving) if (q.p) for (let i = 1; i < q.p.length; i++) {
    const [ax, az] = q.p[i - 1], [bx, bz] = q.p[i], L = Math.hypot(bx - ax, bz - az) || 1, r = q.w / 2 + 0.9;
    for (let s = 0; s <= L; s += 0.4) for (let u = -r; u <= r; u += 0.4) { const [gx, gy] = lc.toGrid(ax + (bx - ax) * s / L - (bz - az) / L * u, az + (bz - az) * s / L + (bx - ax) / L * u), k = Math.round(gy) * w + Math.round(gx); if (k >= 0 && k < n) b[k * 4 + (q.k === 'brick' ? 1 : 2)] = 255; }
  }
  // separable 3-tap box blur, twice (close to a Gaussian of about one cell, as used for the kerb contours)
  const tmp = new Uint8Array(n * 4);
  const blur = (src) => {
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
        const i = (y * w + x) * 4 + k, l = x > 0 ? i - 4 : i, r = x < w - 1 ? i + 4 : i;
        tmp[i] = (src[l] + src[i] + src[r]) / 3;
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
        const i = (y * w + x) * 4 + k, u = y > 0 ? i - w * 4 : i, d = y < h - 1 ? i + w * 4 : i;
        src[i] = (tmp[u] + tmp[i] + tmp[d]) / 3;
      }
    }
  };
  blur(a); blur(b);
  const mk = arr => { const t = new T.DataTexture(arr, w, h, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.flipY = false; t.needsUpdate = true; return t; };
  return [mk(a), mk(b)];
}

// extra: { plazas, beds }: mapped paving and planting beds, drawn on the ground only (they change nothing about where the car may go)
export function buildGround(data, lc, terrain, extra = {}) {
  const group = new T.Group(); group.name = 'ground';
  const look = lc.cls.slice(), paint = (ring, c, ok) => { const b = ringBounds(ring), s = 0.35; for (let x = b.x0; x <= b.x1; x += s) for (let z = b.z0; z <= b.z1; z += s) { if (!pointInRing(x, z, ring)) continue; const [gx, gy] = lc.toGrid(x, z), k = Math.round(gy) * lc.w + Math.round(gx); if (ok.includes(look[k])) look[k] = c; } };
  for (const p of extra.plazas || []) paint(p, CLS.PAVING, [CLS.LAWN, CLS.PATH]);
  const pavings = (extra.path_paving || []).concat(extra.car_park9 ? extra.car_park9.strips.map(o => ({ k: 'concrete', o })) : []);
  for (const b of extra.beds || []) paint(b.p, CLS.WOOD, [CLS.LAWN, CLS.PATH, CLS.PAVING]);
  if (extra.underpass) { const [a, b] = extra.underpass.deck; paint([[a, 76], [b, 76], [b, 83], [a, 83]], CLS.PAVING, [CLS.PATH]); } // the path runs below here, not across
  const [s1, s2] = splatTextures(lc, look, pavings);
  const discs = (extra.discs || []).slice(0, 3).map(d => new T.Vector4(...d)); while (discs.length < 3) discs.push(new T.Vector4(1e6, 1e6, 0, 0));
  const det = { grass: MT.grass('lawn', { base: '#56743a', tile: 3, dry: 0.16 }), litter: MT.leafLitter('wood', { tile: 4 }), asphalt: MT.asphalt('road', { base: '#575654', tile: 4 }), paving: MT.blockPaving('plaza', { base: '#a39079', tile: 2.4, vary: 0.2 }), gravel: MT.gravel('path', { base: '#a8957a', tile: 3 }) };
  const noise = (() => { // low-frequency colour variation to hide texture repetition
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }), r = mulberry32(5);
    x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { const v = (r() * 255) | 0; x.fillStyle = `rgba(${v},${v},${v},0.16)`; x.beginPath(); x.arc(r() * 256, r() * 256, 8 + r() * 40, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  })();
  // colour and height travel in one texture (height in the alpha channel), so relief costs no extra texture units
  const tall = {}; for (const k in det) { const c = det[k].canvas, W = c.width, a = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, W).data, h = det[k].height, o = new Uint8Array(a.length); for (let i = 0; i < a.length; i += 4) { o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = a[i + 2]; o[i + 3] = h[i]; } const t = new T.DataTexture(o, W, W, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; tall[k] = t; }
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0, envMapIntensity: 0.35 });
  const G = lc.G, inv = lc.inv;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      tSplat: { value: s1 }, tSplat2: { value: s2 }, tGrass: { value: tall.grass }, tLitter: { value: tall.litter }, tAsphalt: { value: tall.asphalt }, uRelief: MT.RELIEF.k,
      tPaving: { value: tall.paving }, tGravel: { value: tall.gravel }, tNoise: { value: noise }, gFound: { value: new T.Vector2(data.places[0].x, data.places[0].z) },
      gInv: { value: new T.Vector4(inv.a, inv.b, inv.d, inv.e) }, gOff: { value: new T.Vector4(G.c, G.f, G.w, G.h) }, gDisc: { value: discs }
    });
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vWPos;
uniform sampler2D tSplat, tSplat2, tGrass, tLitter, tAsphalt, tPaving, tGravel, tNoise;
uniform vec4 gInv, gOff, gDisc[3]; uniform vec2 gFound;
uniform float uRelief; float roughOut; vec4 gW; // weights of road, paving, path and wood, for the relief
vec3 tex(sampler2D t, vec2 uv) { return sRGBToLinear(texture2D(t, uv)).rgb; }
float wh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
// wear of tarmac: x tone, y roughness. Reinstated patches with a sealed joint, narrow trenches, fine cracks, drips of oil. Where they lie is invented
vec2 wear(vec2 w, float zd) { float tone = 1.0, ro = 0.0, aa = max(fwidth(w.x) + fwidth(w.y), 0.004);
  for (int i = 0; i < 2; i++) { float S = i == 0 ? 17.0 : 41.0; vec2 c = floor(w / S), h = vec2(wh(c + 3.1), wh(c + 17.7)); if (h.x > (i == 0 ? 0.42 : 0.5)) continue; float a = floor(h.y * 8.0) * 0.3927 + 0.2, ca = cos(a), sa = sin(a); vec2 o = (c + 0.3 + 0.4 * vec2(h.y, fract(h.x * 13.7))) * S, q = w - o; q = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y); vec2 hs = i == 0 ? vec2(0.35 + 1.0 * fract(h.y * 7.3), 0.5 + 1.8 * fract(h.x * 31.0)) : vec2(0.22, 5.0 + 6.0 * fract(h.x * 9.0)); vec2 e = abs(q) - hs; float d = max(e.x, e.y); float in_ = 1.0 - smoothstep(-aa, aa, d); tone *= mix(1.0, 0.72 + 0.42 * fract(h.y * 19.0), in_); ro += in_ * 0.06; tone *= 1.0 - 0.45 * (1.0 - smoothstep(0.018, 0.022 + aa, abs(d + 0.4 * 0.05 * wn(w * 9.0)))); }
  if (zd < 45.0) { float k = 1.0 - smoothstep(22.0, 45.0, zd), m = smoothstep(0.56, 0.74, wn(w / 9.0 + 4.0)); vec2 q = w * 0.9 + 0.7 * vec2(wn(w * 1.7), wn(w * 1.7 + 9.0)); float c = abs(wn(q) - 0.5) + 0.25 * abs(wn(q * 2.7 + 5.0) - 0.5); tone *= 1.0 - 0.42 * k * m * (1.0 - smoothstep(0.004, 0.012 + aa * 0.8, c)); }
  { vec2 c = floor(w / 1.9), h = vec2(wh(c + 51.0), wh(c + 77.0)); if (h.x < 0.16) { float d = length(w - (c + 0.25 + 0.5 * vec2(h.y, fract(h.x * 57.0))) * 1.9); float k = 1.0 - smoothstep(0.02, 0.05 + 0.16 * fract(h.y * 5.0), d); tone *= 1.0 - 0.34 * k; ro -= 0.28 * k; } }
  return vec2(tone, ro); }
` + sh.fragmentShader
      .replace('#include <map_fragment>', `
  vec2 rel = vWPos.xz - gOff.xy;
  vec2 g = vec2(gInv.x * rel.x + gInv.y * rel.y, gInv.z * rel.x + gInv.w * rel.y);
  vec2 suv = (g + 0.5) / gOff.zw;
  vec4 s1 = texture2D(tSplat, suv);
  { // the edges of paths and woods wander a little, as they do where grass grows over them; roads and paving keep their mapped lines
    vec2 e = vec2(texture2D(tNoise, vWPos.xz / 5.3).r + 0.6 * texture2D(tNoise, vWPos.zx / 1.7).r, texture2D(tNoise, vWPos.zx / 4.7 + 0.4).r + 0.6 * texture2D(tNoise, vWPos.xz / 1.9 + 0.7).r) - 0.8; vec4 q = texture2D(tSplat, suv + e * 1.1 * (1.0 - smoothstep(0.02, 0.2, s1.b + s1.r)) / gOff.zw); s1.ga = q.ga; }
  vec4 s2 = texture2D(tSplat2, suv); float outside = s2.r;
  if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) { s1 = vec4(0.0); outside = 1.0; }
  vec2 w = vWPos.xz;
  float nz = texture2D(tNoise, w / 90.0).r, nz2 = texture2D(tNoise, w / 23.0 + 0.37).r;
  vec3 grassC = mix(tex(tGrass, w / 3.0), tex(tGrass, w / 7.3 + 0.5), 0.35) * (0.74 + 0.34 * nz) * (0.9 + 0.2 * nz2) * vec3(0.70, 0.62, 0.44);
  grassC = mix(grassC, grassC * vec3(1.16, 1.06, 0.72), smoothstep(0.5, 0.72, nz2) * 0.5);
  grassC = mix(grassC, vec3(dot(grassC, vec3(0.3, 0.59, 0.11))), 0.12);
  vec3 outsideC = mix(grassC * vec3(0.92, 0.95, 0.8), tex(tLitter, w / 9.0) * 0.85, 0.35 + 0.35 * smoothstep(0.35, 0.7, nz)) * (0.85 + 0.2 * nz2);
  vec3 woodC = mix(mix(tex(tLitter, w / 2.6), tex(tLitter, w / 6.1 + 0.3), 0.4) * vec3(1.05, 0.92, 0.78), grassC * 0.85, 0.55 * smoothstep(0.42, 0.68, nz2)) * (0.8 + 0.35 * nz);
  vec3 roadC = mix(tex(tAsphalt, w / 4.0), tex(tAsphalt, w / 9.7 + 0.31), 0.4) * (0.84 + 0.30 * nz2) * (0.95 + 0.10 * texture2D(tNoise, w / 6.1).r);
  float zv = length(vViewPosition), road_ = max(s1.r, 0.6 * s1.g); vec2 wr = vec2(1.0, 0.0); if (road_ > 0.15) { wr = wear(w, zv); roadC *= wr.x; }
  vec3 paveC = tex(tPaving, w / 2.4) * (0.9 + 0.15 * nz); { float mo = smoothstep(0.55, 0.8, nz2) * smoothstep(0.45, 0.7, texture2D(tNoise, w / 3.3).r); paveC = mix(paveC, paveC * vec3(0.62, 0.68, 0.50), 0.45 * mo); paveC *= 1.0 - 0.12 * smoothstep(0.5, 0.7, texture2D(tNoise, w / 7.7 + 0.2).r); }
  // footpaths: pale grey tarmac on the campus, buff bound gravel round Founder's (campus photographs, 2025 aerial photograph)
  vec3 pathC = mix(tex(tGravel, w / 3.0) * 0.95, tex(tAsphalt, w / 2.6 + 0.2) * vec3(2.05, 2.0, 1.9), smoothstep(125.0, 150.0, distance(w, gFound))) * (0.93 + 0.12 * nz2);
  pathC = mix(pathC, tex(tPaving, w / 1.6) * vec3(1.02, 0.62, 0.52) * (0.9 + 0.15 * nz), smoothstep(0.3, 0.6, s2.g));
  pathC = mix(pathC, tex(tAsphalt, w / 2.6 + 0.2) * vec3(1.5, 1.52, 1.56), smoothstep(0.3, 0.6, s2.b) * (1.0 - smoothstep(0.3, 0.6, s2.g)));
  if (s1.g > 0.2) pathC *= mix(1.0, wr.x, 0.55 * smoothstep(125.0, 150.0, distance(w, gFound)));
  // mini-roundabouts and the gate: red surface inside a stone edge with a stone centre, or only a painted circle (no coloured disc)
  for (int i = 0; i < 3; i++) {
    vec4 D = gDisc[i]; float d = distance(w, D.xy), e = 0.02 + fwidth(d); vec3 stone = vec3(0.56, 0.54, 0.50) * (0.85 + 0.3 * nz2);
    if (D.z > 0.0) { roadC = mix(roadC, roadC * vec3(1.55, 0.72, 0.62), 1.0 - smoothstep(D.z - e, D.z, d)); roadC = mix(roadC, stone, 1.0 - smoothstep(0.11, 0.11 + e, abs(d - D.z))); if (D.w > 0.0) roadC = mix(roadC, stone, 1.0 - smoothstep(D.w - e, D.w, d)); }
    else roadC = mix(roadC, vec3(0.62), 1.0 - smoothstep(0.07, 0.07 + e, abs(d - D.w)));
  }
  roadC = mix(tex(tAsphalt, w / 3.1 + 0.4) * vec3(2.5, 2.38, 2.1) * (0.88 + 0.2 * nz2), roadC, smoothstep(0.35, 0.6, s2.a));
  float wOut = smoothstep(0.3, 0.7, outside), wWood = smoothstep(0.25, 0.75, s1.a), wPave = smoothstep(0.38, 0.62, s1.b), wPath = smoothstep(0.38, 0.62, s1.g), wRoad = smoothstep(0.44, 0.56, s1.r);
  vec3 col = grassC; roughOut = 1.0;
  col = mix(col, outsideC, wOut);
  col = mix(col, woodC, wWood);
  col = mix(col, paveC, wPave); roughOut = mix(roughOut, 0.85, wPave);
  float edging = smoothstep(0.34, 0.42, s1.g) * (1.0 - smoothstep(0.46, 0.54, s1.g)) * (1.0 - wPave) * (1.0 - wRoad);
  col = mix(col, pathC, wPath); col = mix(col, tex(tLitter, w / 1.9) * 0.8, edging * 0.55); gW = vec4(wRoad, wPave, wPath, max(wWood, wOut)); roughOut = mix(roughOut, 0.95, wPath);
  // a darker, wetter-looking strip along the road edge (gutter)
  float gutter = smoothstep(0.35, 0.5, s1.r) * (1.0 - smoothstep(0.5, 0.62, s1.r));
  col = mix(col, roadC, wRoad); roughOut = mix(roughOut, clamp(0.84 + wr.y, 0.4, 1.0), wRoad); { float lf = smoothstep(0.52, 0.72, texture2D(tNoise, w / 1.3).r) * smoothstep(0.42, 0.62, nz2); col = mix(col, tex(tLitter, w / 1.9) * 0.75, gutter * lf * 0.75); } // leaves and grit gather by the kerb
  col *= 1.0 - 0.18 * gutter;
  diffuseColor.rgb *= col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = roughOut;')
      // relief of the surface itself (chippings, blocks, gravel, leaves): the height layer gives the slope, near the camera only
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float zd = length(vViewPosition); if (uRelief > 0.5 && zd < 32.0) { vec2 q = vWPos.xz; const float e = 0.011; vec3 H = vec3(0.0); float gr = max(0.0, 1.0 - gW.x - gW.y - gW.z);
    for (int i = 0; i < 3; i++) { vec2 p = q + (i == 1 ? vec2(e, 0.0) : i == 2 ? vec2(0.0, e) : vec2(0.0)); float h = 0.0; if (gW.x > 0.02) h += gW.x * texture2D(tAsphalt, p / 4.0).a * 0.8; if (gW.y > 0.02) h += gW.y * texture2D(tPaving, p / 2.4).a * 1.3; if (gW.z > 0.02) h += gW.z * texture2D(tGravel, p / 3.0).a * 1.1; if (gr > 0.02) h += gr * mix(texture2D(tGrass, p / 3.0).a * 1.2, texture2D(tLitter, p / 2.6).a * 1.6, gW.w); if (i == 0) H.x = h; else if (i == 1) H.y = h; else H.z = h; }
    vec3 wn = vec3(H.x - H.y, 0.0, H.x - H.z) * 0.95 * (1.0 - smoothstep(14.0, 32.0, zd)); normal = normalize(normal + (viewMatrix * vec4(wn, 0.0)).xyz); } }`);
  };
  m.customProgramCacheKey = () => 'rhul-ground-v6';
  const ground = terrain.buildMesh(m); group.add(ground);
  return { group, ground };
}

// kerbs along road edges: the road lies to the left of every polyline, the kerb to its right
export function buildKerbs(data, terrain, env) {
  // no kerb across the mouth of a service road added from OpenStreetMap
  const mouth = (x, z) => env.service_roads.some(r => r.p.some((q, i) => i && distToSegment(x, z, ...r.p[i - 1], ...q) < r.w / 2 + 0.3));
  const s = new Soup(), H = 0.12, Wd = 0.26;
  for (const line of data.road_edges) {
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, z0] = line[i], [x1, z1] = line[i + 1], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue;
      const rx = (z1 - z0) / L, rz = -(x1 - x0) / L; // right-hand normal in the x/z frame
      // vertical face toward the road, the top, and the back, in short pieces that follow the ground
      const n = Math.max(1, Math.ceil(L / 1.5));
      for (let k = 0; k < n; k++) {
        const a = [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n], b = [x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n], ya = terrain.surface(...a), yb = terrain.surface(...b), l = L / n; if (mouth((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
        s.quad([a[0], ya - 0.1, a[1]], [b[0], yb - 0.1, b[1]], [b[0], yb + H, b[1]], [a[0], ya + H, a[1]], [0, 0], [l, 0], [l, H], [0, H]);
        s.quad([a[0], ya + H, a[1]], [b[0], yb + H, b[1]], [b[0] + rx * Wd, yb + H, b[1] + rz * Wd], [a[0] + rx * Wd, ya + H, a[1] + rz * Wd], [0, 0], [l, 0], [l, Wd], [0, Wd]);
        s.quad([b[0] + rx * Wd, yb - 0.1, b[1] + rz * Wd], [a[0] + rx * Wd, ya - 0.1, a[1] + rz * Wd], [a[0] + rx * Wd, ya + H, a[1] + rz * Wd], [b[0] + rx * Wd, yb + H, b[1] + rz * Wd], [0, 0], [l, 0], [l, H], [0, H]);
      }
    }
  }
  const mat = MT.std('kerb', { tex: MT.concrete('kerb', { base: '#8b877f', tile: 2 }), rough: 0.85 }), was = mat.onBeforeCompile; // stones 0.9 m long with mortar joints, darker towards the road
  mat.onBeforeCompile = (sh, ...a) => { was && was.call(mat, sh, ...a); sh.vertexShader = 'varying vec3 vKW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vKW = (modelMatrix * vec4(transformed, 1.0)).xyz;'); sh.fragmentShader = 'varying vec3 vKW;\nfloat kh(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float u = vUv.x * 2.0 / 0.914 * 1.0, k = max(fwidth(u), 0.0015), j = 1.0 - smoothstep(0.006, 0.006 + k, abs(fract(u) - 0.5) * -1.0 + 0.5), id = kh(floor(vec2(u, 0.0)) + floor(vKW.xz / 6.0)); diffuseColor.rgb *= (0.86 + 0.24 * id) * (1.0 - 0.55 * j * (1.0 - smoothstep(0.05, 0.4, k))); float n = kh(floor(vKW.xz * 40.0)); diffuseColor.rgb *= 0.95 + 0.08 * n; }`); }; mat.customProgramCacheKey = () => 'kerb-stones';
  const mesh = new T.Mesh(s.geometry(), mat); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'ground:kerbs';
  return mesh;
}

// ponds: still water just above the grass, outlined from the campus map
export function buildPonds(data, terrain = null) {
  const g = new T.Group(); g.name = 'ponds';
  const water = MT.std('water:pond', { color: '#080d09', rough: 1, metal: 0, envI: 0, transparent: true, opacity: 0.86 }), bank = MT.std('water:bank', { color: '#6b6048', rough: 0.95, envI: 0.2 });
  const flat = (ring, y, m) => {
    const sh = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))), geo = new T.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);
    const o = new T.Mesh(geo, m); o.position.y = y; o.receiveShadow = true; o.userData.level = y; o.name = 'pond'; g.add(o);
  };
  // the sheet of water runs on under the bank until the ground stands above it, 1.2 m at most; where the bank is lower it stops at the mapped edge
  const shore = p => { if (!terrain) return offsetRing(p.o, 1.2); const o = [], sg = Math.sign(p.o.reduce((a, q, i) => { const n = p.o[(i + 1) % p.o.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0)); p.o.forEach((a, i) => { const b = p.o[(i + 1) % p.o.length], z = p.o[(i + p.o.length - 1) % p.o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.8)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; let nx = (b[1] - a[1]) / L * sg, nz = -(b[0] - a[0]) / L * sg; if (!k) { const l = Math.hypot(a[0] - z[0], a[1] - z[1]) || 1; nx += (a[1] - z[1]) / l * sg; nz -= (a[0] - z[0]) / l * sg; const m = Math.hypot(nx, nz) || 1; nx /= m; nz /= m; } let d = 0.12; for (let t = 0.1; t <= 1.2; t += 0.1) if (terrain.surface(x + nx * t, y + nz * t) > p.level + 0.015) { d = t + 0.05; break; } o.push([x + nx * d, y + nz * d]); } }); return o; };
  for (const p of data.ponds || []) flat(shore(p), p.level, water); // the terrain dips below this level inside the pond (tools/build_terrain.py)
  void bank;
  return g;
}

// road markings placed in the original project from the campus video (centre dashes, double yellow lines); crossings, give-way lines and humps are mapped
export function buildMarkings(data, terrain, env) {
  const g = new T.Group(); g.name = 'road markings';
  const F = data.furniture;
  const white = MT.std('paint:white', { color: '#d2d1ca', rough: 0.7 }), yellow = MT.std('paint:yellow', { color: '#e0b92a', rough: 0.6 });
  for (const m of [white, yellow]) if (!m.userData.worn) { m.userData.worn = true; const was = m.onBeforeCompile; m.onBeforeCompile = (sh, ...a) => { was.call(m, sh, ...a); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float a = mn(vNW * 21.0), b = mn(vNW * 2.7), c = mn(vNW * 83.0), k = smoothstep(0.60, 0.74, a * 0.42 + b * 0.40 + c * 0.22); diffuseColor.rgb = mix(diffuseColor.rgb * (0.80 + 0.26 * b), vec3(0.085, 0.084, 0.082), k * 0.85); }`); }; m.customProgramCacheKey = () => 'worn paint'; } // thermoplastic paint, rubbed thin in places
  for (const m of [white, yellow]) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; }
  const lay = (p, d) => ({ ...p, ...terrain.tilt(p.x, p.z, p.ry, d), y: terrain.surface(p.x, p.z) + 0.03 });
  const flat = new T.BoxGeometry(1, 0.02, 1);
  const dashes = F.dashes.filter(([x, z]) => !env.crossings.some(c => Math.hypot(c[0] - x, c[1] - z) < 3.6)).map(([x, z, a]) => lay({ x, z, ry: a, sx: 0.12, sz: 2.4 }, 1.1));
  const dm = instanced(flat, white, dashes, { shadow: false }); g.add(dm);
  const yl = [];
  for (const l of F.yellow) for (let k = 0; k + 3 < l.length; k += 2) {
    const ax = l[k], az = l[k + 1], bx = l[k + 2], bz = l[k + 3], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
    if (env.gowar_yellow.some(q => q.some(([x, z], i) => { if (!i) return false; const [px, pz] = q[i - 1], dx = x - px, dz = z - pz, t = clamp(((ax + bx) / 2 - px) * dx + ((az + bz) / 2 - pz) * dz, 0, dx * dx + dz * dz) / (dx * dx + dz * dz || 1); return Math.hypot((ax + bx) / 2 - px - dx * t, (az + bz) / 2 - pz - dz * t) < 3.5; }))) continue; // replaced by the lines of the road behind Gowar
    const ry = Math.atan2(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L;
    for (const o of [-0.15, 0.15]) for (let n = Math.max(1, Math.ceil(L / 2)), q = 0; q < n; q++) { const t = (q + 0.5) / n; yl.push(lay({ x: ax + (bx - ax) * t + nx * o, z: az + (bz - az) * t + nz * o, sx: 0.1, sz: L / n + 0.05, ry }, 0.9)); }
  }
  g.add(instanced(flat, yellow, yl, { shadow: false }));
  // crossings at their mapped positions (tools/build_environment.py): [x, z, road direction, road width, kind, raised table]
  //   zebra: mapped as zebra; marked: mapped as marked, drawn as a zebra because that is the only marking recorded on campus
  //   courtesy: a raised table where mapped, without stripes; tactile paving only where it is mapped or in AccessAble's guide; signals: studded crossing on the public road
  const stripes = [], studs = [], tact = [], tables = [], black = [];
  for (const [x, z, a, w, kind, table, tactile] of env.crossings) {
    const nx = Math.cos(a), nz = -Math.sin(a), at = (u, v) => ({ x: x + nx * u + Math.sin(a) * v, z: z + nz * u + Math.cos(a) * v, ry: a });
    if (kind === 'zebra' || kind === 'marked') { const n = Math.max(2, Math.floor((w - 0.6) / 1.2)); for (let k = 0; k < n; k++) stripes.push(lay({ ...at((k - (n - 1) / 2) * 1.2, 0), sx: 0.6, sz: 2.6 }, 1.1)); }
    if (kind === 'signals') for (let k = 0; k * 0.5 < w; k++) for (const v of [-1.4, 1.4]) studs.push(lay({ ...at(-w / 2 + 0.25 + k * 0.5, v), sx: 0.12, sz: 0.12 }, 0.6));
    if (table) for (const v of [-2.6, 2.6]) for (let k = 0; k < 3; k++) tables.push(lay({ ...at((k - 1) * w / 3.4, v), sx: 0.5, sz: 0.9 }, 0.8));
    if (tactile) for (const sd of [-1, 1]) tact.push(lay({ ...at(sd * (w / 2 + 0.75), 0), sx: 0.8, sz: 2.4, up: 0.09 }, 0.8));
// the warning signs at the raised zebras: roadsigns.js
  }
  for (const t of tact) t.y += t.up;
  g.add(instanced(flat, white, stripes, { shadow: false })); g.add(instanced(flat, white, studs, { shadow: false })); g.add(instanced(flat, white, tables, { shadow: false }));
  g.add(instanced(flat, MT.std('tactile', { tex: MT.painted('tactile', 128, ({ a, h, r, w }) => { a.fillStyle = '#b79a72'; a.fillRect(0, 0, w, w); h.fillStyle = '#404040'; h.fillRect(0, 0, w, w); r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, w, w); for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { const X = (i + 0.5) * w / 6, Y = (j + 0.5) * w / 12; a.fillStyle = '#c6aa82'; a.beginPath(); a.ellipse(X, Y, w / 20, w / 40, 0, 0, 7); a.fill(); h.fillStyle = '#d0d0d0'; h.beginPath(); h.ellipse(X, Y, w / 20, w / 40, 0, 0, 7); h.fill(); } }), rough: 0.85 }), tact, { shadow: false }));
  // Car Park 9 and the road beside it (tools/car_park9.py; the ordinary bay lines are illustrative)
  if (env.car_park9) {
    const g9 = new T.Group(); g9.name = 'car park 9'; g.add(g9); g.userData.near = [[g9, 212, 150, 330]]; // drawn only within 330 m
    const c9 = env.car_park9, L9 = c => c9.lines.filter(q => q[4] === c).map(([x, z, a, l]) => lay({ x, z, ry: a, sx: 0.1, sz: l }, 1.2)); g9.add(instanced(flat, white, L9('w').concat(env.gowar_dashes.map(([x, z, a]) => lay({ x, z, ry: a, sx: 0.12, sz: 2 }, 1))), { shadow: false }));
    const Y = L9('y').concat(c9.hatch.map(([ax, az, bx, bz]) => lay({ x: (ax + bx) / 2, z: (az + bz) / 2, ry: Math.atan2(bx - ax, bz - az), sx: 0.1, sz: Math.hypot(bx - ax, bz - az) }, 0.5)));
    for (const l of env.gowar_yellow) for (let k = 0; k < l.length - 1; k++) { const [ax, az] = l[k], [bx, bz] = l[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 2)), ry = Math.atan2(bx - ax, bz - az); for (let q = 0; q < n; q++) for (const o of [-0.13, 0.13]) { const t = (q + 0.5) / n; Y.push(lay({ x: ax + (bx - ax) * t + (bz - az) / L * o, z: az + (bz - az) * t - (bx - ax) / L * o, ry, sx: 0.09, sz: L / n + 0.03 }, 0.9)); } }
    g9.add(instanced(flat, yellow, Y, { shadow: false }));
    const sign = (bg, fg) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 128, 128); } x.strokeStyle = x.fillStyle = fg; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.arc(52, 20, 9.5, 0, 7); x.fill(); x.beginPath(); x.moveTo(52, 38); x.lineTo(54, 70); x.lineTo(82, 70); x.lineTo(96, 104); x.lineTo(108, 99); x.stroke(); x.beginPath(); x.moveTo(53, 52); x.lineTo(78, 52); x.stroke(); x.lineWidth = 8; x.beginPath(); x.arc(54, 84, 28, -0.25, 3.95); x.stroke(); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
    const flatPlane = new T.PlaneGeometry(1.25, 1.25); flatPlane.rotateX(-Math.PI / 2); flatPlane.rotateY(Math.PI); const ym = new T.MeshStandardMaterial({ map: sign(null, '#e0b92a'), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const sy = instanced(flatPlane, ym, c9.symbols.map(([x, z, a]) => lay({ x, z, ry: a }, 0.8)), { shadow: false }); sy.name = 'blue badge symbols'; g9.add(sy); g9.add(instanced(new T.PlaneGeometry(0.42, 0.42), new T.MeshStandardMaterial({ map: sign('#1457a8', '#ffffff'), roughness: 0.6 }), c9.plates.map(([x, z, a]) => ({ x, z, ry: a, y: terrain.surface(x, z) + 1.7 })), { shadow: false }));
    const pr = instanced(new T.BoxGeometry(0.6, 1, 0.5), MT.std('pilotis:gowar', { tex: MT.concrete('pier9', { base: '#a5a299', tile: 1.5 }), rough: 0.92 }), c9.piers.map(([x, z, a, h]) => { const y = terrain.surface(x, z); return { x, z, ry: a, y: y + h / 2 - 0.1, sy: h + 0.2 }; })); pr.name = 'car park 9 piers'; g9.add(pr);
  }
  // give-way triangles at the roundabout and lane arrows inside the main gate: [x, z, x, z, width]
  g.add(instanced(flat, white, (env.road_paint || []).map(([ax, az, bx, bz, w]) => lay({ x: (ax + bx) / 2, z: (az + bz) / 2, ry: Math.atan2(bx - ax, bz - az), sx: w, sz: Math.hypot(bx - ax, bz - az) + w * 0.6 }, 0.6)), { shadow: false }));
  // give-way lines on the left half of the road, facing the junction, at mapped points
  const gw = []; for (const [x, z, a, w, full] of env.give_way) { const nx = Math.cos(a), nz = -Math.sin(a), half = full ? w - 0.5 : w / 2, n = Math.max(2, Math.round(half / 0.9)), u0 = full ? -half / 2 : 0;
    if (full) { // a one-way exit gives way across its whole mouth, with a triangle in each of its two lanes and a line between them (photograph of the Bakeham Lane exit)
      const at = (u, v) => ({ x: x + nx * u + Math.sin(a) * v, z: z + nz * u + Math.cos(a) * v }), seg = (p, q) => { const A = at(...p), B = at(...q); gw.push(lay({ x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, ry: Math.atan2(B.x - A.x, B.z - A.z), sx: 0.15, sz: Math.hypot(B.x - A.x, B.z - A.z) }, 0.6)); };
      for (const c of [-half / 4, half / 4]) { seg([c - 0.62, -3.2], [c + 0.62, -3.2]); seg([c - 0.62, -3.2], [c, -1.4]); seg([c + 0.62, -3.2], [c, -1.4]); } seg([0, -4.2], [0, -0.5]);
    }
    for (const v of [0, 0.35]) for (let k = 0; k < n; k++) { const u = u0 + (k + 0.5) * half / n; gw.push(lay({ x: x + nx * u + Math.sin(a) * v, z: z + nz * u + Math.cos(a) * v, ry: a, sx: half / n * 0.66, sz: 0.2 }, 0.8)); } } g.add(instanced(flat, white, gw, { shadow: false }));
  // speed humps at mapped points: a low dark ramp with white arrowheads (appearance only; the car is not lifted)
  const arrows = []; for (const [x, z, a, w] of env.humps) { for (let n = Math.ceil((w - 0.4) / 0.8), k = 0; k < n; k++) { const u = (k + 0.5) / n * (w - 0.4) - (w - 0.4) / 2; for (const v of [-0.4, 0.4]) black.push(lay({ x: x + Math.cos(a) * u + Math.sin(a) * v, z: z - Math.sin(a) * u + Math.cos(a) * v, ry: a, sx: (w - 0.4) / n + 0.03, sz: 0.82 }, 0.4)); } for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const u = sd * w / 4, v = -sd * (0.55 - k * 0.3); arrows.push(lay({ x: x + Math.cos(a) * u + Math.sin(a) * v, z: z - Math.sin(a) * u + Math.cos(a) * v, ry: a, sx: 0.9 - k * 0.3, sz: 0.16 }, 0.8)); } }
  for (const o of arrows) o.y += 0.025; g.add(instanced(flat, MT.std('hump', { color: '#17171a', rough: 0.95, envI: 0.3 }), black.map(o => ({ ...o, y: o.y + 0.01 })), { shadow: false })); g.add(instanced(flat, white, arrows, { shadow: false }));
  return g;
}

// The footways beside the roads (Phase 5F): a tarmac surface of their own with a clean edge, from the kerb to a line of edging at the back. Round Founder's, where the paths are bound gravel, the ground itself shows them
export function buildFootways(data, terrain, lc) {
  const F = data.places[0], V = [], N = [], U = [], E = new Soup(), W = 0.86, road = (x, z) => lc.at(x, z) === CLS.ROAD, y = (x, z) => terrain.surface(x, z); let metres = 0;
  for (const p of data.sidewalks || []) { if (Math.hypot(p[0][0] - F.x, p[0][1] - F.z) < 140) continue; const q = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 2)], b = p[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, [x, z] = p[i], side = s => { let w = W; while (w > 0.2 && road(x + nx * s * (w + 0.12), z + nz * s * (w + 0.12))) w -= 0.06; return w; }; q.push({ x, z, nx, nz, l: side(1), r: side(-1) }); }
    for (const k of ['l', 'r']) for (let t = 0; t < 2; t++) { const c = q.map(o => o[k]); for (let i = 1; i < n - 1; i++) q[i][k] = Math.min(c[i], (c[i - 1] + c[i] + c[i + 1]) / 3); }
    const at = (o, u) => { const w = u > 0 ? o.l * u : o.r * u, x = o.x + o.nx * w, z = o.z + o.nz * w; return [x, y(x, z) + 0.034, z]; }, put = v => { V.push(...v); U.push(v[0] / 2.6, v[2] / 2.6); N.push(0, 1, 0); };
    for (let i = 1; i < n; i++) { const a = q[i - 1], b = q[i]; metres += Math.hypot(b.x - a.x, b.z - a.z); for (const [u, v] of [[-1, 0], [0, 1]]) { const A = at(a, u), B = at(b, u), C = at(b, v), D = at(a, v); for (const t of [A, B, C, A, C, D]) put(t); } }
    // edging on the side away from the road
    const mid = q[n >> 1], far = (() => { let a = 9, b = 9; for (let s = 0.5; s < 5; s += 0.25) { if (a === 9 && road(mid.x + mid.nx * s, mid.z + mid.nz * s)) a = s; if (b === 9 && road(mid.x - mid.nx * s, mid.z - mid.nz * s)) b = s; } return a < b ? -1 : 1; })();
    for (let i = 1; i < n; i++) { const A = at(q[i - 1], far), B = at(q[i], far), L = Math.hypot(B[0] - A[0], B[2] - A[2]); if (L > 0.05) E.box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 0.004, (A[2] + B[2]) / 2, 0.06, 0.05, L + 0.02, Math.atan2(B[0] - A[0], B[2] - A[2])); } }
  const g = new T.Group(); g.name = 'footways'; if (!V.length) return g; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  const m = MT.std('footway', { tex: MT.asphalt('footway', { base: '#8b8984', tile: 2.6 }), rough: 0.95, side: T.DoubleSide }); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; const o = new T.Mesh(G, m); o.receiveShadow = true; o.name = 'ground:footways'; g.add(o); const e = new T.Mesh(E.geometry(), MT.std('footway:edge', { color: '#7f7d77', rough: 0.9 })); e.receiveShadow = true; g.add(e); g.userData.metres = Math.round(metres); return g;
}

// gullies along the kerbs and covers in the carriageway. Such ironwork is on every road; where it lies here is illustrative
export function buildIronwork(data, terrain, lc) {
  const rnd = mulberry32(606), gully = [], cover = [], road = (x, z) => lc.at(x, z) === CLS.ROAD, g = new T.Group(); g.name = 'road ironwork';
  for (const l of data.road_edges) { let s = 12 + rnd() * 20; for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], L = Math.hypot(bx - ax, bz - az); while (s < L) { const x = ax + (bx - ax) * s / L - (bz - az) / L * 0.24, z = az + (bz - az) * s / L + (bx - ax) / L * 0.24, ry = Math.atan2(bx - ax, bz - az); if (road(x - (bz - az) / L * 0.6, z + (bx - ax) / L * 0.6)) gully.push({ x, z, y: terrain.surface(x, z) + 0.014, ...terrain.tilt(x, z, ry, 0.4), sx: 0.4, sz: 0.44 }); s += 28 + rnd() * 22; } s -= L; } }
  for (const e of data.roads.edges) { let s = 15 + rnd() * 50; const p = e[4]; for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az) || 1; while (s < L) { const o = (rnd() - 0.5) * e[3] * 0.5, x = ax + (bx - ax) * s / L + (bz - az) / L * o, z = az + (bz - az) * s / L - (bx - ax) / L * o; if ([0, 1.57, 3.14, 4.71].every(a => road(x + Math.cos(a), z + Math.sin(a)))) cover.push({ x, z, y: terrain.surface(x, z) + 0.012, ...terrain.tilt(x, z, rnd() * 6, 0.5), sx: 0.66, sz: 0.66 }); s += 55 + rnd() * 60; } s -= L; } }
  const iron = (key, draw) => { const t = MT.painted(key, 128, ({ a, h, r, w }) => { a.fillStyle = '#3c3a37'; a.fillRect(0, 0, w, w); h.fillStyle = '#909090'; h.fillRect(0, 0, w, w); r.fillStyle = '#8c8c8c'; r.fillRect(0, 0, w, w); draw(a, h, w); }), m = MT.std(key, { tex: t, rough: 0.7 }); m.metalness = 0.35; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; return m; };
  const grate = iron('iron:gully', (a, h, w) => { a.fillStyle = h.fillStyle = '#050505'; for (let i = 0; i < 6; i++) for (const c of [a, h]) { c.fillRect(w * 0.12, w * (0.13 + i * 0.128), w * 0.34, w * 0.062); c.fillRect(w * 0.54, w * (0.13 + i * 0.128), w * 0.34, w * 0.062); } a.strokeStyle = '#201f1d'; a.lineWidth = 5; a.strokeRect(2, 2, w - 4, w - 4); });
  const lid = iron('iron:cover', (a, h, w) => { for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const k = (i + j) % 2; a.fillStyle = k ? '#4a4844' : '#33312f'; h.fillStyle = k ? '#d0d0d0' : '#606060'; for (const c of [a, h]) { c.save(); c.translate((i + 0.5) * w / 9, (j + 0.5) * w / 9); c.rotate(k ? 0.78 : -0.78); c.fillRect(-w / 24, -w / 60, w / 12, w / 30); c.restore(); } } a.strokeStyle = '#1b1a19'; a.lineWidth = 7; a.beginPath(); a.arc(w / 2, w / 2, w / 2 - 4, 0, 7); a.stroke(); });
  const sq = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), disc = new T.CircleGeometry(0.5, 28).rotateX(-Math.PI / 2); const G1 = instanced(sq, grate, gully, { shadow: false }), G2 = instanced(disc, lid, cover, { shadow: false }); for (const m of [G1, G2]) if (m) { m.receiveShadow = true; g.add(m); } g.userData.count = [gully.length, cover.length]; return g;
}

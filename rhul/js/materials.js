// Procedural PBR textures and materials. Every texture is painted on a canvas at start-up:
// an albedo layer, a height layer (turned into a normal map) and a roughness layer.
// Colours are estimates from photographs and the Historic England list description, not measurements.
import { T, mulberry32, clamp } from './util.js';

// Bloom is selective: light sources write how strongly they shine into the spare alpha channel of the picture (1 = not a source, up to 2),
// and render.js lets only those, and the hottest glints, glow. Drawn straight to the screen the value is cut to 1 and does nothing.
const OUT = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
for (const k of ['standard', 'physical']) T.ShaderLib[k].fragmentShader = T.ShaderLib[k].fragmentShader.replace(OUT, 'gl_FragColor = vec4( outgoingLight, diffuseColor.a >= 0.999 ? 1.0 + clamp( max( totalEmissiveRadiance.r, max( totalEmissiveRadiance.g, totalEmissiveRadiance.b ) ), 0.0, 1.0 ) : diffuseColor.a );');
const OUT5 = T.ShaderLib.standard.fragmentShader.match(/gl_FragColor = vec4\( outgoingLight, diffuseColor\.a >= .*?\);\n/)[0];
export function shine(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace(OUT, 'gl_FragColor = vec4( outgoingLight * 1.6, 1.0 + smoothstep( 0.35, 0.9, max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ) ) );'); }; m.customProgramCacheKey = () => 'shine'; return m; } // lamps drawn as plain coloured discs
// One planar reflection serves the glass of whichever large façade is nearest (render.js, WallMirror); fragments that lie in its plane and are smooth take it up
export const MIRROR = { uMirOn: { value: 0 }, uMirT: { value: null }, uMirM: { value: new T.Matrix4() }, uMirP: { value: new T.Vector4() } };
const MIRROR_FN = 'uniform float uMirOn; uniform sampler2D uMirT; uniform mat4 uMirM; uniform vec4 uMirP;\n';
const MIRROR_USE = `if (uMirOn > 0.0 && roughnessFactor < 0.34 && abs(dot(vNW, uMirP.xyz) - uMirP.w) < 0.42) { vec3 wn = inverseTransformDirection(normal, viewMatrix); float al = dot(wn, uMirP.xyz); if (al > 0.6) {
    vec4 mq = uMirM * vec4(vNW, 1.0); vec2 mu = mq.xy / mq.w + (wn - uMirP.xyz * al).xz * 0.05 + vec2(0.0, sin(vNW.y * 1.9 + floor(vNW.x * 0.7) + floor(vNW.z * 0.7)) * 0.0012); vec2 me = smoothstep(vec2(0.0), vec2(0.03), mu) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - mu);
    float mf = 0.05 + 0.95 * pow(1.0 - clamp(dot(normalize(cameraPosition - vNW), wn), 0.0, 1.0), 5.0); outgoingLight = mix(outgoingLight, texture2D(uMirT, clamp(mu, 0.002, 0.998)).rgb * 0.9 + totalEmissiveRadiance, clamp(mf * 1.1 + 0.2, 0.0, 0.9) * uMirOn * me.x * me.y); } }
  `;
function mirrored(sh, own = false) { Object.assign(sh.uniforms, MIRROR); if (own) sh.vertexShader = 'varying vec3 vNW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n  { vec4 q = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n vNW = (modelMatrix * q).xyz; }`); sh.fragmentShader = MIRROR_FN + sh.fragmentShader.replace(OUT5, MIRROR_USE + OUT5); }

let ANISO = 4;
export function setAnisotropy(a) { ANISO = a; }

// Textures are painted into ordinary memory (willReadFrequently): a graphics-card canvas has to be copied back for every height map, which stalls the page while it loads
const CPU = { willReadFrequently: true };
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function heightToNormal(hc, strength = 2) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d', CPU).getImageData(0, 0, w, h).data;
  const out = canvas(w, h), ctx = out.getContext('2d', CPU), img = ctx.createImageData(w, h), d = img.data;
  const k = strength / 255;
  for (let y = 0; y < h; y++) { const up = (y ? y - 1 : h - 1) * w, dn = (y + 1 < h ? y + 1 : 0) * w, row = y * w; for (let x = 0; x < w; x++) {
    const dx = (src[(row + (x + 1 < w ? x + 1 : 0)) * 4] - src[(row + (x ? x - 1 : w - 1)) * 4]) * k, dy = (src[(dn + x) * 4] - src[(up + x) * 4]) * k;
    const nz = 1 / Math.sqrt(dx * dx + dy * dy + 1), nx = -dx * nz, ny = dy * nz, i = (row + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  } }
  ctx.putImageData(img, 0, 0); return out;
}
function tex(c, srgb, repeat = true) {
  const t = new T.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = ANISO; if (srgb) t.encoding = T.sRGBEncoding;
  return t;
}
// Paint albedo, height and roughness layers with one painter function and return the three textures.
// The painter gets {a, h, r} 2D contexts (albedo / height / roughness), size, and an rng.
const cache = new Map();
// Painters report every window they draw (px in the texture), so that trim.js can set real sills and mullions on exactly the painted openings
let noted = []; export function note(ctx, x, y, w, h, o = {}) { const m = ctx.getTransform(), X0 = m.a * x + m.e, X1 = m.a * (x + w) + m.e, Y0 = m.d * y + m.f, Y1 = m.d * (y + h) + m.f; noted.push({ x: Math.min(X0, X1), y: Math.min(Y0, Y1), w: Math.abs(X1 - X0), h: Math.abs(Y1 - Y0), ...o }); }
export const isDark = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16 & 255) + (n >> 8 & 255) + (n & 255) < 330; };
// One packed texture per surface: red = shading in the hollows (ambient occlusion, from the height layer), green = roughness, blue = bare metal (dark aluminium frames)
function packed(Hc, R, panes) {
  const w = Hc.width, h = Hc.height, H = Hc.getContext('2d', CPU).getImageData(0, 0, w, h).data, Q = R.getContext('2d', CPU).getImageData(0, 0, w, h).data, sm = canvas(w >> 3 || 1, h >> 3 || 1), sc = sm.getContext('2d', CPU); sc.imageSmoothingQuality = 'high'; sc.drawImage(Hc, 0, 0, sm.width, sm.height);
  const up = canvas(w, h), uc = up.getContext('2d', CPU); uc.imageSmoothingEnabled = true; uc.drawImage(sm, 0, 0, w, h); const B = uc.getImageData(0, 0, w, h).data, out = canvas(w, h), oc = out.getContext('2d', CPU), im = oc.createImageData(w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const k = Math.max(0, B[i] - H[i] - 6); d[i] = 255 - Math.min(150, k * 1.9); d[i + 1] = Q[i]; d[i + 2] = 0; d[i + 3] = 255; }
  for (const p of panes) if (p.metal) for (let y = Math.max(0, p.y | 0); y < Math.min(h, p.y + p.h); y++) for (let x = Math.max(0, p.x | 0); x < Math.min(w, p.x + p.w); x++) { const i = (y * w + x) * 4; if (Q[i] > 40) { d[i + 2] = 110; d[i + 1] = Math.min(Q[i], 120); } }
  oc.putImageData(im, 0, 0); return [out, H];
}
export function painted(key, size, painter, { normal = 2.0, w = size, h = size } = {}) {
  if (cache.has(key)) return cache.get(key);
  const A = canvas(w, h), Hc = canvas(w, h), R = canvas(w, h);
  const a = A.getContext('2d', CPU), hh = Hc.getContext('2d', CPU), r = R.getContext('2d', CPU);
  hh.fillStyle = '#808080'; hh.fillRect(0, 0, w, h); r.fillStyle = '#d0d0d0'; r.fillRect(0, 0, w, h);
  noted = []; const rnd = mulberry32(key.length * 977 + w); painter({ a, h: hh, r, w, H: h, rnd }); const panes = noted; noted = [];
  // rain streaks and dirt below each window, faint and always in the same places (illustrative)
  if (key.startsWith('bay:')) for (const p of panes) { if (p.w > w * 0.7) continue; for (let k = 0; k < 9; k++) { const e = k < 4 ? (k % 2 ? p.w - rnd() * p.w * 0.12 : rnd() * p.w * 0.12) : rnd() * p.w, L = Math.min(h - p.y - p.h, h * (0.05 + rnd() * 0.13)); if (L < 4) continue; const g = a.createLinearGradient(0, p.y + p.h, 0, p.y + p.h + L); g.addColorStop(0, `rgba(48,42,34,${0.10 + rnd() * 0.08})`); g.addColorStop(1, 'rgba(48,42,34,0)'); a.fillStyle = g; a.fillRect(p.x + e, p.y + p.h, 1 + rnd() * 3, L); } }
  const [orm, height] = packed(Hc, R, panes); let relief = null;
  if (key.startsWith('bay:') && RELIEF.on && panes.length) { const D = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) D[(h - 1 - y) * w + x] = height[(y * w + x) * 4]; relief = new T.DataTexture(D, w, h, T.LuminanceFormat); relief.wrapS = relief.wrapT = T.RepeatWrapping; relief.magFilter = T.LinearFilter; relief.minFilter = T.LinearMipmapLinearFilter; relief.generateMipmaps = true; relief.unpackAlignment = 1; relief.needsUpdate = true; }
  const out = { map: tex(A, true), normalMap: normal ? tex(heightToNormal(Hc, normal), false) : null, roughnessMap: tex(orm, false), canvas: A, height, panes, size: [w, h], relief };
  cache.set(key, out); return out;
}
export const RELIEF = { on: true, k: { value: 1 } }; // depth of window recesses, worked out per pixel near the camera (Full only)
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
const gray = v => rgb(v, v, v);
function jitterColor(hex, rnd, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  const k = 1 + (rnd() - 0.5) * amt, t = (rnd() - 0.5) * amt * 30;
  return rgb(clamp(r * k + t, 0, 255), clamp(g * k + t * 0.6, 0, 255), clamp(b * k, 0, 255));
}
function grain(ctx, w, h, rnd, alpha, n = 4000, size = 1.6) {
  for (let i = 0; i < n; i++) { const v = rnd() < 0.5 ? 0 : 255; ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rnd()})`; ctx.fillRect(rnd() * w, rnd() * h, size, size); }
}

// ---------------------------------------------------------------- brick
// English-bond style brickwork. tile = metres covered by the texture; courses of 75 mm.
export function brick(key, { base = '#b04a3a', vary = 0.11, mortar = '#cdbfa8', tile = 0.9, size = 512, soot = 0.35, burnt = 0.025 } = {}) {
  return painted('brick:' + key, size, ({ a, h, r, w, rnd }) => {
    const course = 0.075 / tile * w, len = 0.225 / tile * w, joint = Math.max(1.5, 0.01 / tile * w);
    a.fillStyle = mortar; a.fillRect(0, 0, w, w); h.fillStyle = '#5a5a5a'; h.fillRect(0, 0, w, w); r.fillStyle = '#e6e6e6'; r.fillRect(0, 0, w, w);
    const rows = Math.round(w / course);
    for (let row = 0; row < rows; row++) {
      const y = row * w / rows, header = row % 2 === 1, bl = header ? len / 2 : len, off = header ? len / 4 : 0;
      for (let x = -off; x < w; x += bl) {
        const c = rnd() < burnt ? jitterColor('#5d2a26', rnd, 0.3) : jitterColor(base, rnd, vary);
        a.fillStyle = c; a.fillRect(x + joint / 2, y + joint / 2, bl - joint, w / rows - joint);
        if (rnd() < soot) { const g = a.createLinearGradient(x, y, x, y + w / rows); g.addColorStop(0, 'rgba(255,240,220,.10)'); g.addColorStop(1, 'rgba(30,15,10,.16)'); a.fillStyle = g; a.fillRect(x + joint / 2, y + joint / 2, bl - joint, w / rows - joint); a.fillStyle = c; }
        h.fillStyle = gray(170 + rnd() * 40);
        h.fillRect(x + joint / 2, y + joint / 2, bl - joint, w / rows - joint);
        r.fillStyle = gray(200 + rnd() * 30);
        r.fillRect(x + joint / 2, y + joint / 2, bl - joint, w / rows - joint);
        if (x + bl > w && x < w) { a.fillRect(x - w + joint / 2, y + joint / 2, bl - joint, w / rows - joint); }
      }
    }
    grain(a, w, w, rnd, 0.06, w * 12);
  }, { normal: 3 });
}
// smooth dressed stone (ashlar) in courses
export function stone(key, { base = '#d8ccb2', tile = 1.2, course = 0.3, block = 0.75, size = 256 } = {}) {
  return painted('stone:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); h.fillStyle = '#909090'; h.fillRect(0, 0, w, w); r.fillStyle = '#c8c8c8'; r.fillRect(0, 0, w, w);
    const rows = Math.max(1, Math.round(tile / course)), rh = w / rows;
    for (let row = 0; row < rows; row++) {
      const bl = block / tile * w, off = row % 2 ? bl / 2 : 0;
      for (let x = -off; x < w; x += bl) {
        a.fillStyle = jitterColor(base, rnd, 0.06); a.fillRect(x + 1, row * rh + 1, bl - 2, rh - 2);
        a.fillStyle = 'rgba(80,70,60,0.35)'; a.fillRect(x, row * rh, bl, 1); a.fillRect(x, row * rh, 1, rh);
        h.fillStyle = '#5c5c5c'; h.fillRect(x, row * rh, bl, 1); h.fillRect(x, row * rh, 1, rh);
      }
    }
    grain(a, w, w, rnd, 0.08, w * 30, 1.2);
  }, { normal: 1.5 });
}
// plain clay or concrete roof tiles in overlapping courses (rows run along u)
export function roofTiles(key, { base = '#56545a', vary = 0.12, tile = 1.0, size = 256, row = 0.16, width = 0.27 } = {}) {
  return painted('roof:' + key, size, ({ a, h, r, w, rnd }) => {
    const rows = Math.round(tile / row), rh = w / rows, cw = width / tile * w;
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#c0c0c0'; r.fillRect(0, 0, w, w);
    for (let k = 0; k < rows; k++) {
      const off = k % 2 ? cw / 2 : 0;
      for (let x = -off; x < w; x += cw) {
        a.fillStyle = jitterColor(base, rnd, vary); a.fillRect(x + 0.5, k * rh, cw - 1, rh);
        const g = a.createLinearGradient(0, k * rh, 0, (k + 1) * rh); g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
        a.fillStyle = g; a.fillRect(x + 0.5, k * rh, cw - 1, rh);
        const hg = h.createLinearGradient(0, k * rh, 0, (k + 1) * rh); hg.addColorStop(0, '#606060'); hg.addColorStop(1, '#b0b0b0');
        h.fillStyle = hg; h.fillRect(x + 0.5, k * rh, cw - 1, rh);
      }
    }
    grain(a, w, w, rnd, 0.07, w * 20, 1.2);
  }, { normal: 2.5 });
}
// standing-seam lead / zinc
export function leadRoof(key, { base = '#7f8c87', seam = 0.5, tile = 1.0, size = 128 } = {}) {
  return painted('lead:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#909090'; r.fillRect(0, 0, w, w);
    const n = Math.round(tile / seam);
    for (let k = 0; k < n; k++) { const x = k * w / n; a.fillStyle = 'rgba(255,255,255,0.12)'; a.fillRect(x, 0, 2, w); h.fillStyle = '#e0e0e0'; h.fillRect(x, 0, 2, w); }
    for (let i = 0; i < 40; i++) { a.fillStyle = `rgba(${rnd() < .5 ? '60,80,70' : '200,210,200'},${0.06 * rnd()})`; a.fillRect(0, rnd() * w, w, 1 + rnd() * 6); }
  }, { normal: 2 });
}
export function asphalt(key = 'asphalt', { base = '#4a4c50', tile = 4, size = 512 } = {}) {
  return painted('asphalt:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#e0e0e0'; r.fillRect(0, 0, w, w);
    for (let i = 0; i < w * 30; i++) { const v = 52 + rnd() * 62; a.fillStyle = rgb(v, v, v + 2); const s = 0.6 + rnd() * 1.4; a.fillRect(rnd() * w, rnd() * w, s, s); h.fillStyle = rgb(v + 60, v + 60, v + 60); h.fillRect(rnd() * w, rnd() * w, s, s); }
  }, { normal: 1.2 });
}
// concrete block paving (stretcher bond); plaza and car parks
export function blockPaving(key, { base = '#a9a196', vary = 0.08, tile = 2.4, size = 512, bw = 0.2, bh = 0.1, herring = false } = {}) {
  return painted('paving:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = '#6d675f'; a.fillRect(0, 0, w, w); h.fillStyle = '#404040'; h.fillRect(0, 0, w, w); r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, w, w);
    const cw = bw / tile * w, ch = bh / tile * w;
    for (let y = 0, k = 0; y < w; y += ch, k++) for (let x = (k % 2) * cw / 2 - cw; x < w; x += cw) {
      a.fillStyle = jitterColor(base, rnd, vary); a.fillRect(x + 1, y + 1, cw - 2, ch - 2);
      h.fillStyle = '#b0b0b0'; h.fillRect(x + 1, y + 1, cw - 2, ch - 2);
    }
    grain(a, w, w, rnd, 0.06, w * 10);
  }, { normal: 1.5 });
}
// large slab paving (squares, plazas)
export function slabs(key, { base = '#bdb6a8', tile = 3.6, slab = 0.6, size = 512 } = {}) {
  return painted('slabs:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = '#8c857b'; a.fillRect(0, 0, w, w); h.fillStyle = '#505050'; h.fillRect(0, 0, w, w); r.fillStyle = '#c8c8c8'; r.fillRect(0, 0, w, w);
    const n = Math.round(tile / slab), c = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { a.fillStyle = jitterColor(base, rnd, 0.06); a.fillRect(i * c + 1, j * c + 1, c - 2, c - 2); h.fillStyle = '#a8a8a8'; h.fillRect(i * c + 1, j * c + 1, c - 2, c - 2); }
    grain(a, w, w, rnd, 0.07, w * 16);
  }, { normal: 1.2 });
}
export function gravel(key, { base = '#c2ad86', tile = 3, size = 512 } = {}) {
  return painted('gravel:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#f0f0f0'; r.fillRect(0, 0, w, w);
    for (let i = 0; i < w * 40; i++) { const s = 0.8 + rnd() * 2; a.fillStyle = jitterColor(base, rnd, 0.35); const x = rnd() * w, y = rnd() * w; a.fillRect(x, y, s, s); h.fillStyle = gray(120 + rnd() * 100); h.fillRect(x, y, s, s); }
  }, { normal: 1.0 });
}
export function grass(key = 'lawn', { base = '#5f8a3e', tile = 3, size = 512, dry = 0.15 } = {}) {
  return painted('grass:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#f2f2f2'; r.fillRect(0, 0, w, w);
    for (let i = 0; i < w * 50; i++) {
      const x = rnd() * w, y = rnd() * w, l = 2 + rnd() * 5;
      a.strokeStyle = rnd() < dry ? jitterColor('#9a9a52', rnd, 0.3) : jitterColor(base, rnd, 0.45);
      const dx = (rnd() - 0.5) * 3; a.lineWidth = 0.9; a.beginPath(); a.moveTo(x, y); a.lineTo(x + dx, y - l); a.stroke(); h.strokeStyle = gray(90 + rnd() * 130); h.lineWidth = 0.9; h.beginPath(); h.moveTo(x, y); h.lineTo(x + dx, y - l); h.stroke();
    }
    for (let i = 0; i < 30; i++) { a.fillStyle = `rgba(${rnd() < 0.5 ? '40,60,20' : '140,160,70'},${0.05 * rnd()})`; a.beginPath(); a.arc(rnd() * w, rnd() * w, 10 + rnd() * 40, 0, 7); a.fill(); }
  }, { normal: 0.6 });
}
export function leafLitter(key = 'wood', { base = '#4f5a33', tile = 4, size = 512 } = {}) {
  return painted('litter:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#f0f0f0'; r.fillRect(0, 0, w, w);
    const leaf = ['#5d4c33', '#6d5b3c', '#4c4a2f', '#43402b', '#7d6a48', '#523f2b', '#8a6f45', '#4a3a29'];
    for (let i = 0; i < w * 16; i++) { const t = i / (w * 16), x = rnd() * w, y = rnd() * w, l = 1.6 + rnd() * 4.4, b = l * (0.35 + rnd() * 0.3), q = rnd() * 3.14; a.globalAlpha = 0.55 + rnd() * 0.45; for (const dx of [0, x > w - 7 ? -w : 0]) { a.fillStyle = jitterColor(leaf[(rnd() * leaf.length) | 0], rnd, 0.3); a.beginPath(); a.ellipse(x + dx, y, l, b, q, 0, 7); a.fill(); h.fillStyle = gray(70 + 130 * t + rnd() * 40); h.beginPath(); h.ellipse(x + dx, y, l, b, q, 0, 7); h.fill(); } }
    a.globalAlpha = 1;
  }, { normal: 0.8 });
}
export function concrete(key, { base = '#a7a59f', tile = 3, size = 256, board = 0 } = {}) {
  return painted('concrete:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w); r.fillStyle = '#d8d8d8'; r.fillRect(0, 0, w, w);
    if (board) { const n = Math.round(tile / board); for (let k = 0; k < n; k++) { const y = k * w / n; a.fillStyle = `rgba(0,0,0,${0.04 + rnd() * 0.06})`; a.fillRect(0, y, w, w / n); a.fillStyle = 'rgba(0,0,0,0.12)'; a.fillRect(0, y, w, 1); h.fillStyle = '#707070'; h.fillRect(0, y, w, 1); } }
    grain(a, w, w, rnd, 0.1, w * 25, 1.2);
    for (let i = 0; i < 10; i++) { a.fillStyle = `rgba(60,60,50,${0.04 * rnd()})`; a.fillRect(rnd() * w, 0, 2 + rnd() * 8, w); }
  }, { normal: 1 });
}
export function timber(key, { base = '#5a4434', tile = 2, size = 256, board = 0.15 } = {}) {
  return painted('timber:' + key, size, ({ a, h, r, w, rnd }) => {
    a.fillStyle = base; a.fillRect(0, 0, w, w);
    const n = Math.round(tile / board);
    for (let k = 0; k < n; k++) { const x = k * w / n; a.fillStyle = jitterColor(base, rnd, 0.2); a.fillRect(x, 0, w / n - 1, w); a.fillStyle = 'rgba(0,0,0,0.35)'; a.fillRect(x + w / n - 1, 0, 1, w); h.fillStyle = '#404040'; h.fillRect(x + w / n - 1, 0, 1, w); }
    for (let i = 0; i < w * 3; i++) { a.fillStyle = `rgba(0,0,0,${0.05 * rnd()})`; a.fillRect(rnd() * w, rnd() * w, 1, 4 + rnd() * 20); }
  }, { normal: 1.5 });
}

// ---------------------------------------------------------------- material factory
// Lit windows. NIGHT runs from 0 (day) to 1 (evening). Glass is found by its low roughness in the façade textures; which windows
// are lit is a fixed random choice and illustrative.
export const NIGHT = { value: 0 };
// slow variation across a wall or roof (1 to 12 m patches, faint vertical streaks), so that tiled textures do not read as tiles
export const MACRO = { value: 1 };
// What one sees through a lit window: a plain room about 3 m deep, worked out from the angle one looks in at. Wall, ceiling and floor differ in brightness and a lamp hangs somewhere under the ceiling. Illustrative
const ROOM_FN = `float room(vec2 p, vec3 V, vec3 n, float s){ vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), n)); float k = (2.4 + 1.4 * fract(s * 5.0)) / max(0.3, -dot(V, n)); vec2 q = p + vec2(dot(V, t), V.y) * k;
  float w = mix(0.45, 0.95, smoothstep(-1.9, 1.3, q.y)) * clamp(1.15 - 0.16 * abs(q.x), 0.45, 1.0); w = mix(w, 1.15, smoothstep(1.35, 1.5, q.y)); w = mix(w, 0.30, smoothstep(-1.55, -1.75, q.y)); if (fract(s * 23.0) > 0.45) w *= mix(1.0, 0.45, step(q.y, 0.1 + fract(s * 11.0)) * step(-1.7, q.y) * step(0.25, fract(q.x * 0.31 + s * 7.0)));
  vec2 l = (q - vec2((fract(s * 37.0) - 0.5) * 1.6, 0.95)) * vec2(1.0, 1.3); return w + 1.5 * exp(-dot(l, l) * 5.0); }
`;
const ROOM_AT = `float roomAt(vec2 uv, float r, vec3 n) { vec3 V = normalize(vNW - cameraPosition), t = normalize(cross(vec3(0.0, 1.0, 0.0), n)); if (abs(n.y) > 0.7) return 1.0; float u = dot(vNW, t); return room(vec2((fract(u / 3.4) - 0.5) * 3.4, (fract(uv.y) - 0.5) * 3.2), V, n, r); }
`;
const MACRO_FN = `float mh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float mn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(mh(i), mh(i + vec3(1,0,0)), f.x), mix(mh(i + vec3(0,1,0)), mh(i + vec3(1,1,0)), f.x), f.y), mix(mix(mh(i + vec3(0,0,1)), mh(i + vec3(1,0,1)), f.x), mix(mh(i + vec3(0,1,1)), mh(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 weather(vec3 p){ float a = mn(p * 0.11), b = mn(p * vec3(1.3, 0.16, 1.3)); return vec3(0.90 + 0.20 * a) * (0.94 + 0.12 * b) * mix(vec3(1.0, 0.99, 0.965), vec3(0.985, 1.0, 1.02), a); }
`;
// Relief: the eye's ray is followed into the wall until it meets the painted height layer, so window recesses have real sides that open and close as one passes.
// Fades out between 26 and 44 m, where a recess is smaller than a pixel or two.
const RELIEF_FN = `uniform highp sampler2D uHgt; uniform float uRel;
vec2 sunk(vec2 uv, vec3 p, vec3 n) {
  float z = length(p); vec2 u1 = dFdx(uv), u2 = dFdy(uv); vec3 q1 = dFdx(p), q2 = dFdy(p); if (uRel < 0.5 || z > 44.0) return uv; float det = u1.x * u2.y - u1.y * u2.x; if (abs(det) < 1e-12) return uv;
  vec3 A = (q1 * u2.y - q2 * u1.y) / det, B = (q2 * u1.x - q1 * u2.x) / det, d = p / z; float c = max(0.22, -dot(d, n)); vec3 e = d + n * dot(-d, n);
  vec2 st = vec2(dot(e, A) / dot(A, A), dot(e, B) / dot(B, B)) / c * 0.17 * (1.0 - smoothstep(26.0, 44.0, z)); float D = 0.0, was = 0.0; vec2 q = uv;
  for (int i = 0; i < 10; i++) { was = max(0.0, 0.47 - textureGrad(uHgt, q, u1, u2).r); if (D >= was) break; D += 0.045; q = uv + st * D; }
  D -= 0.0225; q = uv + st * max(0.0, D); D += textureGrad(uHgt, q, u1, u2).r < 0.47 - D ? 0.011 : -0.011; return uv + st * max(0.0, D);
}
`;
export function lightWindows(m, all = false, t = null) {
  const deep = !!(t && t.relief), ao = !!(t && t.roughnessMap), wall = !!(t && t.panes && t.panes.length);
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = NIGHT; sh.uniforms.uMacro = MACRO; if (deep) { sh.uniforms.uHgt = { value: t.relief }; sh.uniforms.uRel = RELIEF.k; }
    sh.vertexShader = 'varying vec3 vNW; varying float vSd; ' + (all ? 'varying vec3 vLP;' : '') + '\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n  ${all ? 'vLP = position;' : ''} { vec4 q = vec4(transformed, 1.0); vSd = 0.93;\n #ifdef USE_INSTANCING\n q = instanceMatrix * q; vSd = fract(sin(dot(floor(instanceMatrix[3].xyz * 4.0), vec3(12.99, 78.23, 37.72))) * 43758.5);\n #endif\n vNW = (modelMatrix * q).xyz; }`); // vSd: one random number per window
    const C = k => T.ShaderChunk[k].replace(/texture2D\( ?(\w+), vUv ?\)/g, 'textureGrad($1, pUv, dFdx(vUv), dFdy(vUv))'); let f = sh.fragmentShader;
    if (deep) { f = f.replace('#include <map_fragment>', 'vec2 pUv = sunk(vUv, -vViewPosition, normalize(vNormal));\n' + C('map_fragment')).replace('#include <roughnessmap_fragment>', C('roughnessmap_fragment')).replace('#include <metalnessmap_fragment>', C('metalnessmap_fragment')).replace('#include <normal_fragment_maps>', C('normal_fragment_maps')); }
    // façade textures repeat once per bay and storey, so one random number per repeat lights whole windows; separate glass glows softly and evenly
    const mapped = deep ? C('map_fragment') : '#include <map_fragment>';
    f = f.replace(mapped, mapped + (all ? '' : '\n  diffuseColor.rgb *= mix(vec3(1.0), weather(vNW), uMacro);\n  { float nd = length(vViewPosition); if (nd < 24.0) diffuseColor.rgb *= 1.0 + ((mn(vNW * 21.0) - 0.5) * 0.20 + (mn(vNW * 67.0) - 0.5) * 0.18) * (1.0 - smoothstep(7.0, 24.0, nd)); }') + (wall ? '\n  { float dmp = (1.0 - smoothstep(0.0, 0.16, vUv.y + 0.05 * mn(vNW * 1.7))) * uMacro; diffuseColor.rgb *= 1.0 - dmp * vec3(0.20, 0.17, 0.19); }' : ''));
    if (ao) f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  { float cav = texelRoughness.r; reflectedLight.indirectDiffuse *= cav; reflectedLight.directDiffuse *= mix(1.0, cav, 0.35); }');
    sh.fragmentShader = 'varying vec3 vNW; varying float vSd; uniform float uNight, uMacro; ' + (all ? 'varying vec3 vLP;' : '') + '\n' + MACRO_FN + ROOM_FN + (all ? '' : ROOM_AT) + (deep ? RELIEF_FN : '') + f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (uNight > 0.0) { ' + (all
      ? `lampOn = step(0.45, vSd) * uNight; if (lampOn > 0.0) { vec3 V = normalize(vNW - cameraPosition), wn = inverseTransformDirection(normal, viewMatrix), tint = mix(vec3(1.0, 0.42, 0.11), vec3(1.0, 0.60, 0.27), fract(vSd * 9.0)); float e = 1.0;
      if (abs(vSd - 0.93) > 1e-5) { e = room(vLP.xy, V, wn, vSd); float half_ = mix(0.20, 0.62, fract(vSd * 41.0)), fold = 0.80 + 0.20 * sin(vLP.x * 55.0 + vSd * 40.0); if (fract(vSd * 13.0) < 0.55 && abs(vLP.x) > half_) { e = 0.42 * fold; tint = mix(tint, vec3(0.95, 0.50, 0.30), 0.5); } else if (fract(vSd * 13.0) > 0.80 && vLP.y > mix(-0.5, 0.7, fract(vSd * 19.0))) { e = 0.55; tint = mix(tint, vec3(1.0, 0.68, 0.42), 0.6); } }
      else e = 0.75 + 0.35 * smoothstep(-0.2, 0.9, sin(vNW.y * 1.9)); totalEmissiveRadiance += lampOn * tint * (0.30 + 0.36 * fract(vSd * 17.0)) * e; } }`
      : `vec3 q = vec3(floor(vUv), floor(dot(floor(vNW.xz / 60.0), vec2(1.0, 7.0)))); float r = fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5);
    totalEmissiveRadiance += step(0.6, r) * uNight * (1.0 - smoothstep(0.16, 0.3, roughnessFactor)) * mix(vec3(1.0, 0.44, 0.13), vec3(1.0, 0.64, 0.33), fract(r * 7.0)) * (0.13 + 0.25 * fract(r * 13.0)) * (r >= 0.6 && uNight > 0.0 ? roomAt(vUv, r, normalize(vec3(inverseTransformDirection(normalize(vNormal), viewMatrix).xz, 0.0).xzy)) : 1.0); }`)); if (all) sh.fragmentShader = 'float lampOn = 0.0;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.indirectSpecular *= 1.0 - 0.7 * lampOn;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + (viewMatrix * vec4(fract(vSd * 31.0) - 0.5, (fract(vSd * 53.0) - 0.5) * 0.7, fract(vSd * 71.0) - 0.5, 0.0)).xyz * 0.045);'); if (all || wall) mirrored(sh);
  };
  m.customProgramCacheKey = () => 'lit' + all + deep + ao + wall; return m;
}
// door and porch glass: dark by day with a clear coat of sky, a warm hall light behind it after dusk
export function nightGlass(m) {
  m.onBeforeCompile = sh => { sh.uniforms.uNight = NIGHT; sh.fragmentShader = 'uniform float uNight; varying vec3 vNW;\n' + ROOM_FN + ROOM_AT + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (uNight > 0.0) totalEmissiveRadiance += uNight * vec3(1.0, 0.60, 0.30) * 0.24 * roomAt(vec2(0.0, vNW.y / 3.2), 0.31, inverseTransformDirection(normalize(vNormal), viewMatrix));'); mirrored(sh, true); };
  m.customProgramCacheKey = () => 'nightglass'; return m;
}
const mats = new Map();
export function mat(key, make) { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); }
// Surfaces without a painted texture (metalwork, timber, painted steel, plastic, kerb stones, markings): the shader itself gives them a fine grain, uneven roughness, a slight unevenness of the
// surface and some dirt low down, in the world's own scale, so nothing is a perfectly even colour. Close by only; one program serves them all.
export function surface(m) {
  m.onBeforeCompile = sh => { sh.uniforms.uMacro = MACRO;
    sh.vertexShader = 'varying vec3 vNW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n  { vec4 q = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n vNW = (modelMatrix * q).xyz; }`);
    sh.fragmentShader = 'varying vec3 vNW; uniform float uMacro; float gF = 0.0, gA = 0.5, gB = 0.5;\n' + MACRO_FN + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n  { float nd = length(vViewPosition); gF = (1.0 - smoothstep(8.0, 30.0, nd)) * uMacro; if (gF > 0.0) { gA = mn(vNW * 9.0); gB = mn(vNW * vec3(61.0, 47.0, 61.0)); diffuseColor.rgb *= 1.0 + gF * ((gA - 0.5) * 0.16 + (gB - 0.5) * 0.10); } }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + gF * ((gA - 0.5) * 0.22 + (gB - 0.5) * 0.12), 0.04, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (gF > 0.0) { vec3 p = vNW * 34.0; float h = mn(p); normal = normalize(normal + (viewMatrix * vec4(h - mn(p + vec3(0.35, 0.0, 0.0)), h - mn(p + vec3(0.0, 0.35, 0.0)), h - mn(p + vec3(0.0, 0.0, 0.35)), 0.0)).xyz * 0.10 * gF); }'); };
  m.customProgramCacheKey = () => 'surface'; return m;
}
export function std(key, { color = '#ffffff', tex: t = null, rough = 0.85, metal = 0, envI = 0.6, side, vertexColors = false, transparent = false, opacity = 1, emissive } = {}) {
  return mat(key, () => {
    const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: envI, vertexColors, transparent, opacity });
    if (t) { m.map = t.map; if (t.normalMap) { m.normalMap = t.normalMap; m.normalScale = new T.Vector2(1, 1); } m.roughnessMap = t.roughnessMap; }
    if (t && t.panes && t.panes.some(p => p.metal)) { m.metalnessMap = t.roughnessMap; m.metalness = 1; } if (t && t.roughnessMap) lightWindows(m, false, t); if (t) m.userData.bay = t; else if (!transparent) surface(m);
    if (side) m.side = side; if (emissive) m.emissive = new T.Color(emissive);
    return m;
  });
}
// window glass: dark, smooth, reflects the environment
export function glass(key = 'glass', { color = '#27323a', rough = 0.08, envI = 1.1 } = {}) {
  const fresh = !mats.has('glass:' + key), m = mat('glass:' + key, () => new T.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.1, envMapIntensity: envI, clearcoat: 0.6, clearcoatRoughness: 0.03 })); if (fresh && !/traffic|bus|car|rooflight/.test(key)) lightWindows(m, true); return m;
}
export const PALETTE = {
  foundersBrick: '#ab4a2c', foundersStone: '#aba08a', foundersRoof: '#7c4b3c', lead: '#8d9592', mortar: '#c79c7e',
  buffBrick: '#c9a274', redBrick: '#9e4b38', orangeBrick: '#bd6b46', darkBrick: '#5a3a30'
};
export function names() { return mats; }

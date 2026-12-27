/* SHIELD drive: real-time rendering pipeline for three.js r128 (WebGL2).
 *
 *   scene ─► planar reflection ─► HDR scene (MSAA) ─► volumetric light + AO ─► bloom ─► grade ─► screen
 *
 * 1 procedural instancing   grass, rocks, litter and leaf canopies placed in the vertex shader
 * 2 PBR surfaces            baked albedo / normal / roughness / metal / AO / height maps, mapped in metres
 * 3 planar reflections      one mirrored pass serves the river and the wet road
 * 4 emissive + bloom        HDR light sources, progressive blur
 * 5 volumetric light        marched through the sun's shadow map, plus lamps and headlights
 * 6 colour grading          exposure, balance, tone ranges, lift/gamma/gain, ACES, 3D LUT, grain
 *
 * "Low" bypasses all of this and draws the game exactly as it was. The game's own materials are never edited.
 */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;

  // ------------------------------------------------------------------ settings
  const TIERS = {
    low: null,
    medium:    { tex: 512,  pom: 0, lamps: 4,  refl: 0.35, reflEvery: 2, vol: 12, volScale: 0.34, ao: 0, msaa: 0, bloom: 4, grass: 26, density: 0.45, leaves: 60, shadow: 2048, ripples: 0, pr: 1.25 },
    high:      { tex: 512,  pom: 1, lamps: 8,  refl: 0.5,  reflEvery: 1, vol: 20, volScale: 0.5,  ao: 1, msaa: 4, bloom: 5, grass: 42, density: 0.8,  leaves: 110, shadow: 2048, ripples: 1, pr: 1.5 },
    ultra:     { tex: 1024, pom: 1, lamps: 12, refl: 0.75, reflEvery: 1, vol: 32, volScale: 0.5,  ao: 1, msaa: 4, bloom: 6, grass: 60, density: 1,    leaves: 160, shadow: 4096, ripples: 1, pr: 1.75 },
    cinematic: { tex: 1024, pom: 1, lamps: 16, refl: 1,    reflEvery: 1, vol: 56, volScale: 0.75, ao: 1, msaa: 4, bloom: 6, grass: 80, density: 1,    leaves: 240, shadow: 4096, ripples: 1, pr: 2 }
  };
  const ORDER = ['low', 'medium', 'high', 'ultra', 'cinematic'];
  // [key, label, min, max, step, default]; a default of true/false is a switch
  const CONTROLS = [
    ['Plants and materials', [
      ['plants', 'Grass, leaves and rocks', true], ['density', 'Plant density', 0, 1.5, 0.05, 1],
      ['pbr', 'Surface detail', 0, 2, 0.05, 1]]],
    ['Reflections', [['refl', 'Water and wet road', true], ['reflK', 'Strength', 0, 1.5, 0.05, 1]]],
    ['Glow', [['bloom', 'Bloom', true], ['bloomK', 'Intensity', 0, 2, 0.05, 1], ['bloomT', 'Threshold', 0.5, 3, 0.05, 1.1], ['emit', 'Light brightness', 0.2, 2, 0.05, 1]]],
    ['Light shafts and haze', [['vol', 'Volumetric light', true], ['volK', 'Density', 0, 3, 0.05, 1], ['haze', 'Haze warmth', -1, 1, 0.05, 0], ['ao', 'Contact shadows', 0, 1.5, 0.05, 1]]],
    ['Colour', [
      ['exposure', 'Exposure', -2, 2, 0.05, 0], ['contrast', 'Contrast', 0.7, 1.4, 0.01, 1.04], ['temp', 'Temperature', -1, 1, 0.02, 0], ['tint', 'Tint', -1, 1, 0.02, 0],
      ['sat', 'Saturation', 0, 1.6, 0.02, 1], ['vib', 'Vibrance', -1, 1, 0.02, 0.15],
      ['shadows', 'Shadows', -1, 1, 0.02, 0.05], ['mids', 'Midtones', -1, 1, 0.02, 0], ['highs', 'Highlights', -1, 1, 0.02, 0],
      ['lift', 'Lift', -0.1, 0.1, 0.002, 0], ['gamma', 'Gamma', 0.6, 1.5, 0.01, 1], ['gain', 'Gain', 0.6, 1.5, 0.01, 1],
      ['lutK', 'Look strength', 0, 1, 0.02, 0.6], ['vig', 'Vignette', 0, 1, 0.02, 0.35], ['grain', 'Film grain', 0, 1, 0.02, 0.18]]]
  ];
  const DEFAULTS = {}; CONTROLS.forEach(([, list]) => list.forEach(c => { DEFAULTS[c[0]] = c[c.length - 1]; }));
  const LOOKS = { neutral: 'Neutral', dusk: 'London dusk', teal: 'Teal and orange', gold: 'Black and gold', noir: 'Noir' };

  const SRGB = 'vec3 toLin(vec3 c){ return pow(max(c, vec3(0.0)), vec3(2.2)); }\n';
  const HASH = `
    float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
    float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
  `;
  const FSQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // ------------------------------------------------------------------ surface library
  // Every layer is baked once on the GPU into two texture arrays:
  //   A = albedo tint, mortar/patch mask, metalness, height        B = normal.xy, roughness, ambient occlusion
  const L = { paint: 0, asphalt: 1, paving: 2, brick: 3, plaster: 4, ashlar: 5, wood: 6, metal: 7, leaf: 8, turf: 9, gravel: 10, roof: 11 };
  const LAYERS = 12;
  const TILE = [2, 3.5, 3, 2, 3.2, 3.2, 1.6, 1.2, 1.4, 2.6, 2.4, 2.4]; // metres covered by one repeat
  const BAKE = `
    precision highp float; varying vec2 vUv; uniform float uL, uPart, uPx;
    float hw(vec2 p, float n){ p = mod(p, n); vec3 q = fract(vec3(p.xyx) * .1031 + uL * .137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float nz(vec2 uv, float n){ vec2 p = uv * n, i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hw(i, n), hw(i + vec2(1, 0), n), f.x), mix(hw(i + vec2(0, 1), n), hw(i + 1., n), f.x), f.y); }
    float fb(vec2 uv, float n){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * nz(uv, n); n *= 2.; a *= .5; } return s / .97; }
    vec3 vor(vec2 uv, float n){ vec2 p = uv * n, i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = i + g, r = g + vec2(hw(c, n), hw(c + 31.7, n)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = hw(c + 7.3, n); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
    // blocks: returns (height with soft joints, block id, joint mask)
    vec3 blocks(vec2 uv, vec2 n, float gap, float shift){ vec2 p = uv * n; float row = floor(p.y); p.x += mod(row, 2.) * shift; vec2 c = floor(p), f = fract(p); vec2 e = min(f, 1. - f) / n * n.y; float j = smoothstep(gap * .4, gap, min(e.x, e.y)); return vec3(j, hw(vec2(mod(c.x, n.x), row) + 3.1, 97.), 1. - j); }
    // albedo tint, mask, metal, height, roughness
    void surf(vec2 u, out vec4 A, out float R){
      float f = fb(u, 6.), g = fb(u, 32.); A = vec4(1., 0., 0., .5); R = .5;
      if (uL < .5) { A = vec4(.97 + .06 * f, 0., 0., .5 + .04 * g); R = .5 + .12 * (f - .5); }
      else if (uL < 1.5) { vec3 v = vor(u, 58.), w = vor(u + .37, 104.); float st = 1. - smoothstep(.1, .62, v.x), s2 = 1. - smoothstep(.1, .6, w.x); float h = max(st * (.55 + .45 * v.z), s2 * .6); float cr = smoothstep(.035, .0, abs(fb(u, 4.) - .5)) * smoothstep(.5, .62, nz(u, 3.)); A = vec4((.62 + .5 * h * (.5 + v.z) + .25 * (f - .5)) * (1. - .55 * cr), 0., 0., h * .8 * (1. - cr) + .1 * f); R = .93 - .16 * st; }
      else if (uL < 2.5) { vec3 b = blocks(u, vec2(3., 4.), .035, .5); A = vec4((.86 + .2 * b.y + .16 * (g - .5) + .12 * (f - .5)) * (1. - .5 * b.z), b.z, 0., b.x * (.75 + .1 * b.y) + .1 * g); R = .82 + .1 * g - .06 * b.y; }
      else if (uL < 3.5) { vec3 b = blocks(u, vec2(8., 24.), .16, .5); A = vec4(mix(.72 + .46 * b.y + .3 * (g - .5) + .2 * (f - .5), 1.05 + .2 * (g - .5), b.z), b.z, 0., b.x * (.7 + .16 * b.y) + .16 * g); R = .86 + .1 * g; }
      else if (uL < 4.5) { float s = smoothstep(.45, .8, fb(u * vec2(1., 1.), 5.)); A = vec4(.93 + .14 * (f - .5) + .1 * (g - .5) - .08 * s, 0., 0., .5 + .28 * (g - .5) + .2 * (f - .5)); R = .86 + .08 * g; }
      else if (uL < 5.5) { vec3 b = blocks(u, vec2(3., 6.), .05, .5); A = vec4((.88 + .18 * b.y + .22 * (g - .5) + .14 * (f - .5)) * (1. - .42 * b.z), b.z, 0., b.x * .75 + .2 * g); R = .8 + .12 * g; }
      else if (uL < 6.5) { float pl = floor(u.x * 6.), px = fract(u.x * 6.); float gr = fb(vec2(u.x + .013 * sin(u.y * 6.283 + pl), u.y * .125 + hw(vec2(pl, 2.), 6.)) , 48.); float j = smoothstep(.0, .05, min(px, 1. - px)); A = vec4((.72 + .55 * gr + .16 * hw(vec2(pl, 5.), 6.)) * (.5 + .5 * j), 1. - j, 0., j * (.6 + .3 * gr)); R = .62 + .2 * gr; }
      else if (uL < 7.5) { float br = fb(vec2(u.x * .125, u.y), 96.), ch = smoothstep(.66, .72, fb(u, 9.)); A = vec4(.93 + .12 * br, 0., 1. - ch, .5 + .08 * br - .1 * ch); R = .32 + .2 * br + .3 * ch; }
      else if (uL < 8.5) { vec3 v = vor(u, 16.), w = vor(u + .21, 27.); float h = max((1. - v.x) * (.6 + .4 * v.z), (1. - w.x) * (.45 + .5 * w.z)); A = vec4(.42 + .95 * h * (.55 + .6 * v.z), 0., 0., h); R = .62 + .2 * (1. - h); }
      else if (uL < 9.5) { float bl = fb(vec2(u.x, u.y * .5), 64.), c = nz(u, 9.); A = vec4(.55 + .75 * bl * (.6 + .6 * c), smoothstep(.62, .78, f), 0., bl); R = .92; }
      else if (uL < 10.5) { vec3 v = vor(u, 34.), w = vor(u + .4, 62.); float s = 1. - smoothstep(.15, .6, v.x); A = vec4(.62 + .55 * v.z * s + .2 * w.z, 0., 0., max(s * (.5 + .5 * v.z), (1. - w.x) * .45)); R = .88; }
      else { vec3 b = blocks(u, vec2(8., 10.), .06, .5); float sl = fract(u.y * 10.); A = vec4((.72 + .42 * b.y + .15 * (g - .5)) * (1. - .45 * b.z), b.z, 0., b.x * (.35 + .5 * (1. - sl))); R = .6 + .2 * b.y; }
    }
    void main(){
      vec4 A, X, Y, X2, Y2; float R, r; surf(vUv, A, R);
      if (uPart < .5) { gl_FragColor = clamp(vec4(A.x * .5, A.yzw), 0., 1.); return; }
      vec2 e = vec2(uPx, 0.); surf(vUv + e, X, r); surf(vUv - e, X2, r); surf(vUv + e.yx, Y, r); surf(vUv - e.yx, Y2, r);
      vec2 n = vec2(X2.w - X.w, Y2.w - Y.w); n = n / sqrt(1. + dot(n, n));
      float ao = 0.; for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; vec4 q; surf(vUv + vec2(cos(a), sin(a)) * uPx * 7., q, r); ao += max(0., q.w - A.w); }
      gl_FragColor = clamp(vec4(n * .5 + .5, R, 1. - ao / 6. * 1.6), 0., 1.);
    }`;
  function bakeSurfaces(renderer, size) {
    const cam = new T.Camera(), scene = new T.Scene(), u = { uL: { value: 0 }, uPart: { value: 0 }, uPx: { value: 1 / size } };
    const mat = new T.ShaderMaterial({ uniforms: u, vertexShader: FSQ, fragmentShader: BAKE, depthTest: false, depthWrite: false });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);
    const rt = new T.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const n = size * size * 4, out = [0, 1].map(part => {
      const data = new Uint8Array(n * LAYERS);
      for (let i = 0; i < LAYERS; i++) { u.uL.value = i; u.uPart.value = part; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, data.subarray(i * n, (i + 1) * n)); }
      const t = new T.DataTexture2DArray(data, size, size, LAYERS);
      t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
    });
    renderer.setRenderTarget(null); rt.dispose(); mat.dispose(); quad.geometry.dispose();
    return out;
  }

  // Pick a surface from what an object is: its colour, its real size and its shape.
  const hsl = {};
  function classify(color, size, round, fallback) {
    color.getHSL(hsl); const h = hsl.h * 360, s = hsl.s, l = hsl.l, big = Math.max(size.x, size.y, size.z), flat = size.y < 0.25 && size.x > 1.5 && size.z > 1.5, thin = [size.x, size.y, size.z].sort((a, b) => a - b)[1];
    if (h > 36 && h < 52 && s > 0.45 && l > 0.32 && l < 0.7 && big < 14) return [L.metal, 0.28, 1];                  // gilt
    if (h > 75 && h < 165 && s > 0.12) return flat ? [L.turf, 0.95, 0] : round ? [L.leaf, 0.75, 0] : [L.paint, 0.45, 0];
    if (l < 0.17) return big > 5 ? [L.plaster, 0.6, 0] : [L.paint, 0.38, 0];                                          // black paint and iron
    if (round && big < 3) return [L.paint, 0.5, 0];
    if ((h < 26 || h > 350) && s > 0.24 && s < 0.75 && l > 0.2 && l < 0.6 && big > 2.4 && thin > 0.5) return [L.brick, 0.9, 0];
    if (h >= 14 && h < 44 && s > 0.16 && l < 0.46) return big < 6 || thin < 0.5 ? [L.wood, 0.65, 0] : [L.brick, 0.88, 0];
    if (flat) return s < 0.3 || (h > 25 && h < 60) ? [L.gravel, 0.9, 0] : [L.paving, 0.85, 0];
    if (s < 0.16 && l > 0.2 && l < 0.62 && h > 180 && h < 260 && big > 3) return [L.roof, 0.7, 0];                      // slate
    if (l > 0.42 && big > 1.6 && thin > 0.35) return h > 24 && h < 60 && s > 0.12 ? [L.ashlar, 0.85, 0] : [L.plaster, 0.85, 0];
    return fallback || [L.paint, 0.5, 0];
  }

  // ------------------------------------------------------------------ shared shader code
  const MAXL = 16;
  const LIGHTS = `
    uniform vec4 uLampP[${MAXL}]; uniform vec4 uLampC[${MAXL}]; uniform int uLampN;   // xyz + reach, rgb + how much it lights surfaces
    uniform vec4 uHeadP; uniform vec3 uHeadD; uniform vec3 uHeadC;                    // your own headlights
    float reach(float d2, float r){ float k = d2 / (r * r); k = clamp(1. - k * k, 0., 1.); return k * k / (d2 + 1.); }
    float beam(vec3 toP, vec3 dir, float d){ return smoothstep(.86, .985, dot(toP, dir) / max(d, .01)); }
  `;
  const PARS = `
    precision highp sampler2DArray;
    varying vec3 vWP; varying vec3 vWN; varying vec3 vOr;
    #ifdef S_INST
      varying vec4 vSurf;
    #else
      uniform vec4 uSurf;
    #endif
    #ifdef S_ROAD
      varying vec2 vRoad;
    #endif
    #ifdef S_PLANT
      varying vec4 vPl;
    #endif
    uniform sampler2DArray tSA, tSB; uniform float uTile[${LAYERS}];
    uniform float uTime, uWet, uDetail, uEmit, uWin, uMirror, uFogD, uReflK, uRipple; uniform int uPom; uniform vec3 uFogC;
    uniform sampler2D tMask; uniform vec4 uMaskR;
    uniform sampler2D tRefl; uniform mat4 uReflM; uniform float uReflLod;
    ${SRGB}${HASH}${LIGHTS}
    vec4 sfA; vec3 sfN; float sfR, sfM, sfAO, sfPud;
    float covered(vec2 p, vec4 m){ return m.r > .8 ? 1. : smoothstep(.3, .6, m.r) * smoothstep(.44, .52, fbm(p * .045)); }
    void surface(float layer, vec3 wn, bool roundish, out vec4 A, out vec4 B, out vec3 T, out vec3 Bt){
      int l = int(layer + .5); vec3 p = vec3(vWP.x - vOr.x, vWP.y, vWP.z - vOr.z), n = wn;
      vec2 uv, gx, gy; vec3 dx = dFdx(vWP), dy = dFdy(vWP); float s = 1. / uTile[l];
      #ifdef S_ROAD
        uv = vRoad; gx = dFdx(vRoad); gy = dFdy(vRoad);
        T = normalize(dx * gy.y - dy * gx.y + vec3(1e-6, 0., 0.)); Bt = cross(wn, T); if (dot(Bt, dx * gy.x - dy * gx.x) > 0.) Bt = -Bt;
      #else
        if (roundish) { vec3 a = abs(n); n = a.y > a.x && a.y > a.z ? vec3(0., 1., 0.) : a.x > a.z ? vec3(1., 0., 0.) : vec3(0., 0., 1.); }
        T = abs(n.y) > .97 ? vec3(1., 0., 0.) : normalize(vec3(n.z, 0., -n.x)); Bt = cross(n, T);
        if (abs(n.y) > .97) p = vWP;
        uv = vec2(dot(p, T), dot(p, Bt)); gx = vec2(dot(dx, T), dot(dx, Bt)); gy = vec2(dot(dy, T), dot(dy, Bt));
      #endif
      uv *= s; gx *= s; gy *= s;
      if (uPom > 0 && uMirror < .5 && l >= 1 && l != 6 && l != 7 && l != 8) { // height: step through the relief close to the camera
        vec3 V = cameraPosition - vWP; float d = length(V);
        if (d < 26.) { V /= d; float nz = max(dot(V, wn), .22), depth = .034 * uDetail * (1. - d / 26.); vec2 st = -vec2(dot(V, T), dot(V, Bt)) / nz * depth * s / 8.; float h = 1.;
          for (int i = 0; i < 8; i++) { if (textureGrad(tSA, vec3(uv, layer), gx, gy).a >= h) break; uv += st; h -= .125; } }
      }
      A = textureGrad(tSA, vec3(uv, layer), gx, gy); B = textureGrad(tSB, vec3(uv, layer), gx, gy);
      A.x *= 2.; if (l > 0) A.x *= mix(1., textureGrad(tSA, vec3(uv.yx * .37 + .19, layer), gx.yx * .37, gy.yx * .37).x * 2., .3);
    }
    vec3 ripple(vec2 p, float t){ vec2 g = vec2(0.); for (int k = 0; k < 2; k++) { vec2 q = p * (2.2 + 1.3 * float(k)) + 13.7 * float(k), c = floor(q); vec2 r = h22(c); vec2 f = fract(q) - .5 - (r - .5) * .5; float d = length(f), a = fract(t * (.9 + r.x * .5) + r.y), e = d - a * .48; g += f / max(d, .01) * sin(e * 70.) * smoothstep(.07, 0., abs(e)) * (1. - a) * (1. - a); } return vec3(g.x, 0., g.y); }
  `;
  // runs right after the base colour is known
  const SURF = `
    diffuseColor.rgb = toLin(diffuseColor.rgb);
    vec3 wN = normalize(vWN); if (dot(wN, cameraPosition - vWP) < 0. ) wN = -wN;
    sfN = vec3(0.); sfAO = 1.; sfPud = 0.;
    #ifdef S_INST
      vec4 sf = vSurf;
    #else
      vec4 sf = uSurf;
    #endif
    sfR = sf.y; sfM = sf.z; float det = sf.w * uDetail; bool rnd = false;
    #ifndef FLAT_SHADED
      rnd = abs(wN.y) < .97;
    #endif
    #ifdef S_WIN
      vec3 tx = texture2D(map, vUv).rgb; float lit = dot(texture2D(emissiveMap, vUv).rgb, vec3(.4));
      float pane = max(1. - smoothstep(.36, .5, dot(tx, vec3(.333))), step(.04, lit)); det *= 1. - pane; 
      sfR = mix(sfR, .07, pane); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .016, .024), pane);
    #endif
    #ifdef S_PLANT
      diffuseColor.rgb *= toLin(vPl.rgb); sfAO = vPl.a; det = 0.;
    #endif
    if (det > .01) {
      vec4 A, B; vec3 T, Bt; float layer = sf.x;
      #ifdef S_GROUND
        vec4 mk = texture2D(tMask, (vWP.xz - uMaskR.xy) * uMaskR.zw); float edge = vn(vWP.xz * 3.1) * .5 + vn(vWP.xz * 9.) * .3, tf = covered(vWP.xz, mk); tf = smoothstep(.3, .62, tf + edge - .4);
        if (tf > .5) { layer = ${L.turf}.; diffuseColor.rgb = mix(vec3(.045, .085, .02), vec3(.1, .115, .038), fbm(vWP.xz * .21)); sfR = .95; }
      #endif
      #ifndef S_GROUND
        if (layer == 9.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .1, .025), .75);
      #endif
      surface(layer, wN, rnd, A, B, T, Bt);
      float k = min(det, 1.);
      diffuseColor.rgb *= mix(1., A.x, k);
      if (layer > 2.5 && layer < 3.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .31, .27) * (.8 + .4 * diffuseColor.g), A.y * .75 * k);
      if (layer > .5 && layer != 8.) { float m = fbm(vWP.xz * .11 + vWP.y * .07); diffuseColor.rgb *= mix(1., .78 + .44 * m, .8 * k); }
      sfR = clamp(sfR + (B.z - .7) * .8 * k * step(.5, layer) + (B.z - .5) * .3 * k * (1. - step(.5, layer)), .06, 1.);
      sfM *= mix(1., A.z, k); sfAO = mix(1., B.w, k);
      sfN = (T * (B.x - .5) + Bt * (B.y - .5)) * 2.6 * det;
      if (abs(wN.y) < .5) { float gr = smoothstep(1.4, 0., vWP.y + (vn(vWP.xz * 2.) - .5)); diffuseColor.rgb *= 1. - .32 * gr * k; }   // splash dirt at the foot of walls
      #ifdef S_ROAD
        float ax = abs(abs(vRoad.x) - 3.05); if (layer < 1.5 && layer > .5) { float tr = smoothstep(1.25, .5, abs(ax - .8) * 1.6); diffuseColor.rgb *= 1. - .16 * tr; sfR -= .1 * tr; }
      #endif
      sfA = A;
    }
    // rain: porous things darken, everything facing up gets a film of water, dips fill up
    { float up = smoothstep(.55, .95, wN.y);
      #ifndef S_PLANT
        float w = uWet * mix(.35, 1., up) * (1. - sfM);
        diffuseColor.rgb *= 1. - .5 * w * smoothstep(.35, .8, sfR); sfR = mix(sfR, min(sfR, .34), w * up);
      #endif
      #if defined(S_ROAD) || defined(S_GROUND)
        float h = sfA.a; sfPud = uWet * smoothstep(.47, .58, fbm(vWP.xz * .17 + 3.7) + (.5 - h) * .1);
        sfR = mix(sfR, .04, sfPud); sfN *= 1. - .94 * sfPud; diffuseColor.rgb *= 1. - .45 * sfPud; sfAO = mix(sfAO, 1., sfPud);
        if (uRipple > .5 && sfPud > .05 && uMirror < .5) sfN += ripple(vWP.xz, uTime) * .16 * sfPud * smoothstep(40., 12., distance(vWP, cameraPosition));
      #endif
    }
    #ifdef S_WATER
      { vec2 q = vWP.xz; float t = uTime, e = .12; vec2 a = vec2(.9, .35) * t * .55, b = vec2(-.5, .8) * t * .4;
        #define WAV(P) (vn((P) * .55 + a) * .55 + vn((P) * 1.35 + b) * .3 + vn((P) * 3.4 - a * 1.7) * .13)
        float h0 = WAV(q); vec2 g = vec2(WAV(q + vec2(e, 0.)) - h0, WAV(q + vec2(0., e)) - h0) / e; float far = distance(vWP, cameraPosition);
        sfN = -vec3(g.x, 0., g.y) * .3 / (1. + far * .018); if (uRipple > .5 && uWet > .1) sfN += ripple(q * .8, uTime) * .12 * smoothstep(50., 10., far);
        diffuseColor.rgb = mix(vec3(.012, .03, .032), vec3(.03, .055, .05), h0); sfR = .06; sfM = 0.; sfPud = 1.; }
    #endif
  `;
  const LAMPLIGHT = `
    { vec3 vp = -vViewPosition; for (int i = 0; i < ${MAXL}; i++) { if (i >= uLampN) break; vec4 lp = uLampP[i]; if (uLampC[i].a < .01) continue; vec3 d = lp.xyz - vWP; float d2 = dot(d, d); if (d2 > lp.w * lp.w) continue;
        directLight.direction = normalize((viewMatrix * vec4(d, 0.)).xyz); directLight.color = uLampC[i].rgb * uLampC[i].a * reach(d2, lp.w); directLight.visible = true; RE_Direct(directLight, geometry, material, reflectedLight); }
      vec3 d = uHeadP.xyz - vWP; float dl = length(d); if (uHeadP.w > .01 && dl < 60.) { directLight.direction = normalize((viewMatrix * vec4(d, 0.)).xyz); directLight.color = uHeadC * uHeadP.w * 60. * beam(-d, uHeadD, dl) * reach(dl * dl, 60.); directLight.visible = true; RE_Direct(directLight, geometry, material, reflectedLight); } }
  `;
  const MIRROR = `
    #if defined(S_ROAD) || defined(S_GROUND) || defined(S_WATER)
      if (uReflK > .001 && uMirror < .5) {
        vec4 rc = uReflM * vec4(vWP, 1.); vec2 ru = rc.xy / rc.w; vec3 V = normalize(cameraPosition - vWP); vec3 nn = normalize(vec3(0., 1., 0.) + sfN);
        float cs = clamp(dot(nn, V), 0., 1.), F = .025 + .975 * pow(1. - cs, 3.6);
        ru += nn.xz * mat2(viewMatrix[0].x, viewMatrix[2].x, viewMatrix[0].z, viewMatrix[2].z) * mix(.05, .16, sfPud);
        float rough = smoothstep(.05, .4, sfR), lod = rough * uReflLod; vec3 r = vec3(0.); float sm = mix(.003, .055, rough);
        for (int i = -2; i <= 2; i++) r += min(textureLod(tRefl, ru + vec2(0., float(i) * sm), lod).rgb, vec3(14.)) * (i == 0 ? .3 : abs(i) == 1 ? .22 : .13);
        #ifdef S_WATER
          float amt = 1.;
        #else
          float amt = uWet * mix(.9, 1., sfPud) * smoothstep(.75, .4, sfR);
        #endif
        amt *= smoothstep(190., 120., distance(vWP, cameraPosition));
        reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, r * F * uReflK, amt);
      }
    #endif
    reflectedLight.indirectDiffuse *= sfAO; reflectedLight.indirectSpecular *= mix(1., sfAO, .7); reflectedLight.directDiffuse *= mix(1., sfAO, .4);
  `;
  const MIRRORFOG = 'if (uMirror > .5) gl_FragColor.rgb = mix(uFogC, gl_FragColor.rgb, exp(-uFogD * distance(vWP, cameraPosition)));\n';

  function patch(mat, key, defs, u, extra) {
    mat.fog = false; mat.defines = Object.assign(mat.defines || {}, defs);
    mat.customProgramCacheKey = () => 'gfx' + key;
    const ownSurf = mat.userData.surf;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); if (ownSurf) s.uniforms.uSurf = { value: ownSurf };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; varying vec3 vWN; varying vec3 vOr;
        #ifdef S_INST
          attribute vec4 aSurf; varying vec4 vSurf;
        #endif
        #ifdef S_ROAD
          attribute vec2 aRoad; varying vec2 vRoad;
        #endif
        ${extra && extra.pars || ''}`)
        .replace('#include <beginnormal_vertex>', extra && extra.normal || '#include <beginnormal_vertex>')
        .replace('#include <begin_vertex>', extra && extra.begin || '#include <begin_vertex>')
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        { mat4 mm = modelMatrix;
          #ifdef USE_INSTANCING
            mm = mm * instanceMatrix;
          #endif
          vWP = (mm * vec4(transformed, 1.)).xyz; vOr = vec3(mm[3].x, 0., mm[3].z); vWN = inverseTransformDirection(transformedNormal, viewMatrix); }
        #ifdef S_INST
          vSurf = aSurf;
        #endif
        #ifdef S_ROAD
          vRoad = aRoad;
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + SURF)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sfR;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sfM;')
        .replace('#include <normal_fragment_maps>', (defs.S_PLANT === undefined || mat.flatShading ? '' : 'normal = normalize(vNormal);') + 'normal = normalize(normal + (viewMatrix * vec4(sfN, 0.)).xyz);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance = toLin(totalEmissiveRadiance) * uEmit;
          #ifdef S_WIN
            totalEmissiveRadiance *= uWin * (.55 + .9 * h21(floor(vWP.xz * .4) + floor(vWP.y * .3)));
          #endif`)
        .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + LAMPLIGHT)
        .replace('#include <aomap_fragment>', MIRROR)
        .replace('#include <fog_fragment>', MIRRORFOG);
    };
    return mat;
  }
  // detailed models bring their own maps: paint with flakes and clearcoat, skin, cloth, road dirt
  const SURF_MODEL = `
    diffuseColor.rgb = toLin(diffuseColor.rgb); vec3 wN = normalize(vWN); sfN = vec3(0.); sfAO = 1.; sfPud = 0.; sfR = roughness; sfM = metalness; sfA = vec4(0.);
    #ifdef USE_ROUGHNESSMAP
      vec3 orm = texture2D(roughnessMap, vUv).rgb; sfR = clamp(orm.g * roughness, .05, 1.); sfM = orm.b * metalness; sfAO = mix(1., orm.r, .8);
    #endif
    float gz = smoothstep(26., 6., distance(vWP, cameraPosition));
    #ifdef M_PERSON
      vec3 pc = diffuseColor.rgb; float gloss = texture2D(normalMap, vUv).b; skin = smoothstep(.12, .45, (pc.r - pc.b) / max(pc.r, .02)) * step(pc.b, pc.g * 1.05) * (vUv.x > .667 ? 1. : smoothstep(.12, .25, pc.r));
      sfR = mix(.94, mix(.75, .3, gloss), mix(.45, 1., skin)); vec2 wv = vUv * vec2(1500., 1000.); sfN += (vec3(h21(floor(wv)), h21(floor(wv) + 7.), h21(floor(wv) + 3.)) - .5) * .16 * (1. - skin) * gz; diffuseColor.rgb *= 1. - .22 * uWet * (1. - skin);
    #else
      float up = smoothstep(.3, .9, wN.y); sfR = mix(sfR, min(sfR, .16), uWet * up * .8);
    #endif
    #ifdef M_PAINT
      vec3 fl = floor(vLp * 900.); float fk = step(.8, h21(fl.xz + fl.y * 3.7)); sfN += (vec3(h21(fl.xy), h21(fl.yz + 3.), h21(fl.zx + 9.)) - .5) * .2 * fk * gz * smoothstep(9., 4., distance(vWP, cameraPosition));
    #endif
    #ifdef M_DIRT
      { float low = smoothstep(.85, .12, vLp.y) , n = vn(vLp.zy * 5.) * .6 + vn(vLp.zy * 19. + vLp.x * 7.) * .4, dr = low * smoothstep(.25, .8, n) * .42; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .07, .055), dr); sfM *= 1. - dr; sfR = mix(sfR, .85, dr);
        float sc = smoothstep(.985, 1., vn(vec2(vLp.z * 3. + vLp.y * 2., vLp.y * 130. + vLp.z * 11.))) * gz; sfR = mix(sfR, .6, sc * .5); }  // fine hairline scratches
    #endif
  `;
  const LIT_MODEL = `
    #ifdef M_PERSON
      { float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        #if NUM_DIR_LIGHTS > 0
          float nl = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += skin * diffuseColor.rgb * vec3(1., .32, .2) * directionalLights[0].color * smoothstep(-.45, .1, nl) * smoothstep(.55, .05, nl) * .07;  // light bleeding through skin at the shadow edge
        #endif
        reflectedLight.indirectDiffuse += (1. - skin) * diffuseColor.rgb * uFogC * pow(1. - nv, 3.) * 1.2; }   // soft fuzz on cloth
    #endif
  `;
  function patchModel(mat, x, u) {
    patch(mat, 'model' + x.key, x.defs, Object.assign({}, u, x.uniforms), { pars: 'varying vec3 vLp;' + (x.pars || ''), normal: x.normal, begin: x.begin }); mat.userData.surf = null; const f = mat.onBeforeCompile;
    mat.onBeforeCompile = s => {
      f(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvLp = transformed;'); let p = s.fragmentShader; p = p.replace(SURF, SURF_MODEL + (x.surf || '')).replace('#include <common>\n', '#include <common>\nvarying vec3 vLp; float skin = 0.;\n' + (x.fragPars || ''));
      p = p.replace('normal = normalize(normal + (viewMatrix * vec4(sfN, 0.)).xyz);', `
        #ifdef USE_NORMALMAP
          vec3 mapN; mapN.xy = texture2D(normalMap, vUv).xy * 2. - 1.; mapN.xy *= normalScale; mapN.z = sqrt(max(.02, 1. - dot(mapN.xy, mapN.xy))); normal = perturbNormal2Arb(-vViewPosition, normal, mapN, faceDirection);
        #endif
        normal = normalize(normal + (viewMatrix * vec4(sfN, 0.)).xyz);`).replace(MIRROR, MIRROR + LIT_MODEL); s.fragmentShader = p;
    };
    return mat;
  }
  // unlit things: signs, screens, lamps, glows
  function patchGlow(mat, key, gain, u) {
    mat.fog = false; mat.customProgramCacheKey = () => 'gfxglow' + (key === 'rain') + (key === 'sign');
    mat.onBeforeCompile = s => {
      s.uniforms.uGain = gain; s.uniforms.uEmit = u.uEmit; s.uniforms.uMirror = u.uMirror; s.uniforms.uFogC = u.uFogC; s.uniforms.uFogD = u.uFogD;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGd;').replace('#include <project_vertex>', '#include <project_vertex>\nvGd = length(mvPosition.xyz);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGd; uniform float uGain, uEmit, uMirror, uFogD; uniform vec3 uFogC;\n' + SRGB)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = toLin(diffuseColor.rgb) * uGain * uEmit;' + (key === 'rain' ? 'diffuseColor.a *= smoothstep(2.5, 9., vGd);' : key === 'sign' ? '{ float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); diffuseColor.rgb *= mix(.55, 1.45, (mx - mn) / max(mx, 1e-3)); }' : ''))
        .replace('#include <fog_fragment>', 'if (uMirror > .5) gl_FragColor.rgb *= exp(-uFogD * vGd);');
    };
    return mat;
  }

  // ------------------------------------------------------------------ sky
  const SKYV = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const SKYF = `
    varying vec3 vP; uniform vec3 top, mid, low, uSun, uSunC; uniform float uWet, uTime, uCity, uMirror, uFogK;
    ${SRGB}${HASH}
    void main(){
      vec3 d = normalize(vP); float h = max(d.y, 0.), wet = uWet; vec3 hz = toLin(low), c = mix(hz, toLin(mid), smoothstep(0., .16, h)); c = mix(c, mix(vec3(.09, .15, .3), toLin(top) * 2. + vec3(.02, .025, .045), wet), smoothstep(.06, .6, h));
      float m = max(dot(d, uSun), 0.);
      c += uSunC * (pow(m, 6.) * .16 + pow(m, 40.) * .5) * (1. - .8 * wet);                      // forward scattering round the sun
      if (d.y > .01) { vec2 q = d.xz / (d.y + .16) * 1.5 + uTime * .004; float n = fbm(q + fbm(q * 1.7) * .7), cl = smoothstep(mix(.5, .3, wet), mix(.82, .75, wet), n) * smoothstep(.01, .14, d.y);
        float thin = smoothstep(.9, .45, n); vec3 lit = mix(hz * 1.15, uSunC * .5 + hz * .5, pow(m, 3.) * thin + .16) ; c = mix(c, mix(lit, toLin(mid) * .55 + vec3(.02), wet * .75 + .25 * (1. - thin)), cl * .85); }
      if (uCity < .5) c += uSunC * smoothstep(.99935, .9996, m) * 26. * (1. - wet);                  // the disc itself
      if (uCity > .5) { float a = atan(d.z, d.x) * 9.55, k = floor(a), top2 = .06 + .3 * h11(k + 3.) * h11(k * 1.7 + 1.); if (d.y < top2) { vec2 w = vec2(fract(a) * 5., d.y * 60.); vec3 b = hz * mix(.3, .16, h11(k)); if (d.y > 0.) b += vec3(1., .62, .3) * mix(.12, .5, wet) * step(.62, h21(floor(w) + k * 7.)) * step(.2, fract(w.x)) * step(.3, fract(w.y)); else b = hz * .22; c = b; } }
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;

  // ------------------------------------------------------------------ procedural instancing: plants, stones, litter
  function planted(api, u) {
    const { scene } = api, group = new T.Group(); group.matrixAutoUpdate = false; scene.add(group);
    const VP = `uniform vec4 uRiv; uniform vec2 uRivS; uniform sampler2D tMask; uniform vec4 uMaskR; uniform float uTime, uR; uniform vec3 uEye; uniform vec3 uCar; uniform mat4 uVPc; varying vec4 vPl; ${HASH}
      float coveredV(vec2 p, vec4 m){ return m.r > .8 ? 1. : smoothstep(.3, .6, m.r) * smoothstep(.44, .52, fbm(p * .045)); }
      bool offscreen(vec3 p, float r){ vec4 c = uVPc * vec4(p, 1.); return c.w < -r || abs(c.x) > c.w * 1.06 + r * 2. || abs(c.y) > c.w * 1.06 + r * 2.; }`;
    const place = `
      vec2 home = aCell.xy * uR * 2., pp = home + uR * 2. * floor((uEye.xz - home) / (uR * 2.) + .5); float r1 = h21(floor(pp * 8.)), r2 = h21(floor(pp * 8.) + 5.3), dist = distance(pp, uEye.xz);
      vec4 mk = textureLod(tMask, (pp - uMaskR.xy) * uMaskR.zw, 0.); { vec2 rq = pp - uRiv.xy; if (abs(dot(rq, uRiv.zw)) < uRivS.x && abs(dot(rq, vec2(uRiv.w, -uRiv.z))) < uRivS.y) mk = vec4(0.); } float gy = mk.r > .8 ? mk.g * 2. : -.08;`;
    const std = (key, extra, side, o) => { const m = new T.MeshStandardMaterial({ color: '#ffffff', side: side || T.FrontSide, flatShading: !!(o && o.flat), alphaTest: o && o.map ? 0.45 : 0, map: o && o.map || null }); m.userData.surf = new T.Vector4(0, o && o.rough || 0.8, 0, 0); return m; };
    // uniform objects are shared, so each layer only needs its own radius
    const add = (geo, mat, key, ex, R) => { const uu = Object.assign({}, u, { uR: R, uCar: u.uCar }); patch(mat, key, { S_PLANT: '' }, uu, ex); const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.userData.R = R; m.layers.set(2); m.visible = false; group.add(m); return m; };
    const inst = (base, n) => { const g = new T.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = (i * 0.754877666) % 1; a[i * 2 + 1] = (i * 0.569840291) % 1; } g.setAttribute('aCell', new T.InstancedBufferAttribute(a, 2)); g.instanceCount = 0; g.userData = { max: n }; return g; };

    // grass: a clump of tapered blades. x = side, y = height 0..1, z = blade number
    const clump = (blades, segs) => { const p = [], id = []; for (let b = 0; b < blades; b++) { const s = p.length / 3; for (let i = 0; i <= segs; i++) { const h = i / segs; if (i === segs) p.push(0, 1, b); else p.push(-1 + h * 0.7, h, b, 1 - h * 0.7, h, b); } for (let i = 0; i < segs; i++) { const k = s + i * 2; if (i === segs - 1) id.push(k, k + 1, k + 2); else id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(id); return g; };
    const grassEx = { pars: 'attribute vec2 aCell; uniform float uInner, uTall;' + VP, normal: `
      ${place} float cov = coveredV(pp, mk) * smoothstep(uR, uR * .7, dist) * smoothstep(uInner - 2., uInner + 1., dist + r1 * 2.); vec3 transformed = vec3(0., -900., 0.), objectNormal = vec3(0., 1., 0.); vPl = vec4(1.);
      if (cov > .4 && !offscreen(vec3(pp.x, gy, pp.y), .6)) {
        float b = position.z, a = r1 * 6.283 + b * 2.4, h = position.y, lawn = step(.8, mk.r), tall = mix(.2 + .3 * r2 + .22 * vn(pp * .35), .1 + .07 * r2, lawn) * uTall * min(1., cov * 1.4) * (.7 + .5 * h11(b + r1 * 9.));
        vec2 f = vec2(cos(a), sin(a)), sd = vec2(-f.y, f.x), at = pp + f * (.03 + .12 * h11(b * 3.1 + r2 * 7.)); float gust = vn(pp * .13 + uTime * .55), w = (gust - .35) * .5 + sin(uTime * 2.3 + r1 * 9. + pp.x) * .06;
        vec2 bend = f * (.25 + .4 * r2) * h * h * tall + vec2(.8, .45) * w * h * h * tall; vec2 away = pp - uCar.xz; float push = smoothstep(3.2, 1.2, length(away)); bend += normalize(away + .001) * push * h * tall;
        float wd = (.011 + .012 * lawn) * (1. + dist * .035);
        transformed = vec3(at.x + sd.x * position.x * wd + bend.x, gy + tall * h * (1. - .35 * dot(bend, bend) / max(tall * tall, .001)), at.y + sd.y * position.x * wd + bend.y);
        objectNormal = normalize(vec3(f.x * .45, 1., f.y * .45)); vec3 g = mix(vec3(.34, .5, .19), vec3(.55, .62, .27), vn(pp * .4) * .8 + r2 * .3); g = mix(g, vec3(.62, .56, .33), step(.88, r1) * .7); g *= mix(.95, 1., lawn);
        vPl = vec4(g * mix(.62, 1.12, h), mix(.35, 1., h)); }`, begin: ' ' };
    const near = add(inst(clump(6, 3), 70000), std('g', 0, T.DoubleSide, { rough: 0.75 }), 'grass', grassEx, { value: 15 });
    const far = add(inst(clump(4, 1), 130000), std('g', 0, T.DoubleSide, { rough: 0.8 }), 'grass', grassEx, { value: 40 });
    const inner = [{ value: -9 }, { value: 13 }], tall = [{ value: 1 }, { value: 1.05 }];
    [near, far].forEach((m, i) => { const f = m.material.onBeforeCompile; m.material.onBeforeCompile = s => { f(s); s.uniforms.uInner = inner[i]; s.uniforms.uTall = tall[i]; }; });

    // stones: one lumpy shape, turned, stretched and tinted per copy
    const rock = new T.IcosahedronGeometry(1, 1); { const p = rock.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 0.72 + 0.34 * Math.abs(Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 - v.y * 2.1)); p.setXYZ(i, v.x * n, v.y * n * 0.7, v.z * n); } rock.computeVertexNormals(); }
    const rocks = add(inst(rock, 2600), std('r', 0, T.FrontSide, { flat: true, rough: 0.9 }), 'rock', { pars: 'attribute vec2 aCell;' + VP, normal: `
      ${place} float open = smoothstep(.45, .6, mk.r) * (1. - step(.8, mk.r)); vec3 transformed = vec3(0., -900., 0.), objectNormal = vec3(0., 1., 0.); vPl = vec4(1.);
      if (open > .4 && dist < uR && r1 < .75 && !offscreen(vec3(pp.x, 0., pp.y), .6)) { float s = (.035 + .2 * pow(r2, 5.)) * smoothstep(uR, uR * .8, dist), a = r1 * 40.; mat2 M = mat2(cos(a), sin(a), -sin(a), cos(a)); vec3 q = position * s * vec3(1. + r2, .8 + r1 * .5, 1.); q.xz = M * q.xz; transformed = q + vec3(pp.x, -.08 + s * .22, pp.y); objectNormal = normal; objectNormal.xz = M * objectNormal.xz; vPl = vec4(mix(vec3(.5, .48, .45), vec3(.62, .57, .5), r1), .55 + .45 * clamp(position.y + .5, 0., 1.)); }`, begin: ' ' }, { value: 45 });

    // fallen leaves and scraps of litter, thickest along the kerb
    const flake = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const atlas = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.clearRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 88 * Math.sqrt(r()), l = 24 + r() * 16; x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(r() * 6.283); const v = 150 + r() * 105 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * 0.62, l, 0); x.quadraticCurveTo(0, l * 0.62, -l, 0); x.fill(); x.strokeStyle = 'rgba(90,90,90,.6)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); }
      const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; })();
    const one = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(4, 32); x.quadraticCurveTo(32, 2, 60, 32); x.quadraticCurveTo(32, 62, 4, 32); x.fill(); x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(4, 32); x.lineTo(60, 32); x.stroke(); return new T.CanvasTexture(c); })();
    const litter = add(inst(flake, 9000), std('l', 0, T.DoubleSide, { map: one, rough: 0.7 }), 'litter', { pars: 'attribute vec2 aCell;' + VP, normal: `
      ${place} float path = smoothstep(.75, .95, mk.b), rd = smoothstep(.2, .4, mk.b) * (1. - path), pr = path * .5 + rd * .1 + step(.45, mk.r) * .3; vec3 transformed = vec3(0., -900., 0.), objectNormal = vec3(0., 1., 0.); vPl = vec4(1.);
      if (r1 < pr * (.3 + vn(pp * .5)) && dist < uR && !offscreen(vec3(pp.x, 0., pp.y), .4)) { float a = r2 * 50., s = (.07 + .09 * r2) * smoothstep(uR, uR * .8, dist); vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xz; float gust = smoothstep(4.5, 1.5, distance(pp, uCar.xz)); transformed = vec3(pp.x + q.x * s, (path > .5 ? .05 : rd > .1 ? .085 : -.05) + abs(q.x) * s * .5 + gust * r1 * .5, pp.y + q.y * s); vPl = vec4(r2 < .4 ? vec3(.62, .4, .2) : r2 < .75 ? vec3(.72, .56, .24) : vec3(.42, .44, .22), 1.); }`, begin: ' ' }, { value: 30 });

    // tree canopies: leaf sprays spread over each crown in the vertex shader
    const crowns = api.crowns, PER = 160, arr = { c: [], s: [], t: [] };
    crowns.forEach(c => { arr.c.push(c.x, c.y, c.z); arr.s.push(c.sx, c.sy, c.pink ? 1 : 0); arr.t.push(c.color.r, c.color.g, c.color.b); });
    let leaves = null, leafPer = 0;
    const leafEx = { pars: 'attribute vec3 aC, aS, aT; uniform float uPer, uFar;' + VP, normal: `
      float id = mod(float(gl_InstanceID), uPer), seed = dot(aC.xz, vec2(12.98, 78.23)), dist = distance(aC, uEye), f = clamp(1.25 - dist / uFar, .12, 1.); vec3 transformed = vec3(0., -900., 0.), objectNormal = vec3(0., 1., 0.); vPl = vec4(1.);
      if (id < uPer * f && dist < uFar * 1.5 && !offscreen(aC, 3.)) {
        float y = 1. - 2. * (id + .5) / (uPer * f), an = id * 2.39996 + seed, r = sqrt(max(0., 1. - y * y)); vec3 dir = vec3(cos(an) * r, y, sin(an) * r); vec3 rn = vec3(h11(id + seed), h11(id * 1.7 + seed + 3.), h11(id * 2.3 + seed + 7.)) - .5;
        vec3 c = aC + dir * vec3(aS.x, aS.y, aS.x) * 1.5 * (.8 + .34 * (rn.x + .5)); vec3 n = normalize(dir + rn * 1.3), t = normalize(cross(n, rn + vec3(.01, .02, .7))), b = cross(n, t); float s = .82 * aS.x * sqrt(55. / (uPer * f)) * (1. + rn.y * .5);
        s = min(s, 1.3 * aS.x); float sway = sin(uTime * 1.6 + seed + id) * .03 + (vn(aC.xz * .1 + uTime * .5) - .4) * .16; transformed = c + (t * position.x + b * position.y) * s * 1.6 + vec3(sway, sway * .3, sway * .6);
        objectNormal = normalize(dir + vec3(0., .25, 0.) + n * .25); float shade = .86 + .3 * (dir.y * .5 + .5) + rn.z * .34; vPl = vec4(aT * shade * (aS.z > .5 ? vec3(1.) : vec3(1.05 + rn.x * .3, 1.02, .8)), .45 + .55 * (dir.y * .5 + .5)); }`, begin: ' ' };
    const uPer = { value: 55 }, uFar = { value: 130 };
    function makeLeaves(n) {
      if (leafPer === n || !crowns.length) return; leafPer = n; if (leaves) { group.remove(leaves); leaves.geometry.dispose(); }
      const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; for (const k in q.attributes) g.setAttribute(k, q.attributes[k]);
      [['aC', arr.c], ['aS', arr.s], ['aT', arr.t]].forEach(([k, a]) => g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), 3, false, n))); g.instanceCount = crowns.length * n; uPer.value = n;
      if (!leaves) { leaves = add(g, std('v', 0, T.DoubleSide, { map: atlas, rough: 0.6 }), 'leaves', leafEx, { value: 1 }); const f = leaves.material.onBeforeCompile; leaves.material.onBeforeCompile = s => { f(s); s.uniforms.uPer = uPer; s.uniforms.uFar = uFar; }; } else { leaves.geometry = g; group.add(leaves); }
    }
    return {
      group, count: () => near.geometry.instanceCount + far.geometry.instanceCount + rocks.geometry.instanceCount + litter.geometry.instanceCount + (leaves ? leaves.geometry.instanceCount : 0),
      set(q, density) {
        const on = !!q && density > 0.02; if (on) makeLeaves(q.leaves);
        [near, far, rocks, litter, leaves].forEach(m => { if (m) m.visible = on; }); if (!on) return;
        const d = density * q.density, R = [15, q.grass]; [near, far].forEach((m, i) => { setR(m, R[i]); });
        const n = (m, per, r) => { m.geometry.instanceCount = Math.min(m.geometry.userData.max, Math.round(per * d * 4 * r * r)); };
        n(near, 26, 15); n(far, 9, q.grass); setR(rocks, 45); setR(litter, 30); n(rocks, 0.3, 45); n(litter, 2.4, 30); uFar.value = 90 + q.leaves * .5;
      }
    };
    function setR(m, r) { m.userData.R.value = r; }
  }

  // ------------------------------------------------------------------ screen passes
  const VIEWRAY = 'uniform mat4 uPI, uCW; uniform sampler2D tDepth; vec3 worldAt(vec2 uv, float z){ vec4 p = uPI * vec4(vec3(uv, z) * 2. - 1., 1.); return (uCW * vec4(p.xyz / p.w, 1.)).xyz; }\n';
  // march from the camera to whatever is behind each pixel, asking the sun's shadow map at every step
  const VOLF = `
    #include <packing>
    varying vec2 vUv; ${VIEWRAY}${HASH}${LIGHTS}
    uniform sampler2D tShadow; uniform mat4 uShM; uniform float uHasSh, uDens, uTime, uWet, uFogD; uniform vec3 uEye, uSun, uSunC, uFogC; uniform int uSteps; uniform vec2 uRes;
    float hg(float c, float g){ float k = 1. + g * g - 2. * g * c; return (1. - g * g) / (12.566 * k * sqrt(k)); }
    float shade(vec3 p){ if (uHasSh < .5) return 1.; vec4 s = uShM * vec4(p, 1.); vec3 q = s.xyz / s.w; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.; return step(q.z - .002, unpackRGBAToDepth(texture2D(tShadow, q.xy))); }
    void main(){
      float z = texture2D(tDepth, vUv).x; vec3 w = worldAt(vUv, z), d = w - uEye; float D = length(d); d /= D; bool sky = z > .99999; if (sky) D = 500.;
      float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), cs = dot(d, uSun), near = min(D, 130.), T = 1.; vec3 S = vec3(0.);
      float phase = min(hg(cs, .72) * 1.1, .55) + .035; float n = float(uSteps), prev = 0.; vec3 amb = uFogC;
      for (int i = 0; i < 64; i++) { if (i >= uSteps) break; float t = near * pow((float(i) + jit) / n, 1.5), dt = near * (pow((float(i) + 1.) / n, 1.5) - pow(float(i) / n, 1.5)); vec3 p = uEye + d * t;
        float h = max(p.y, 0.), wisp = .55 + .9 * vn(p.xz * .06 + vec2(uTime * .12, 0.) + p.y * .11); float dn = uFogD * uDens * (.55 + 1.5 * exp(-h * .16) * wisp);
        vec3 L = amb + uSunC * phase * shade(p) * 3.2; vec3 hd = p - uHeadP.xyz; float hl = length(hd); L += uHeadC * uHeadP.w * beam(hd, uHeadD, hl) * reach(hl * hl, 60.) * 26. * hg(dot(hd / max(hl, .01), -d), -.35) * 4.;
        float a = exp(-dn * dt); S += T * (1. - a) * L; T *= a; }
      if (D > near) { float a = exp(-uFogD * (D - near)); if (sky) a = mix(a, 1., smoothstep(-.02, .2, d.y)); S += T * (1. - a) * (amb + uSunC * phase * .35); T *= a; }
      if (sky) T = mix(T, 1., .55 * smoothstep(.0, .3, d.y));
      // halo of each lamp: the exact integral of an inverse-square light along the view ray, cut off by whatever is in front
      for (int i = 0; i < ${MAXL}; i++) { if (i >= uLampN) break; vec3 q = uEye - uLampP[i].xyz; float b = dot(d, q), c = dot(q, q), s = inversesqrt(max(c - b * b, .02)); float I = s * (atan((D + b) * s) - atan(b * s)); S += uLampC[i].rgb * I * uDens * mix(.0022, .0075, uWet); }
      gl_FragColor = vec4(min(S, vec3(30.)), T);
    }`;
  const AOF = `
    varying vec2 vUv; ${VIEWRAY} uniform vec2 uRes; uniform vec3 uEye; uniform mat4 uVP;
    void main(){
      float z = texture2D(tDepth, vUv).x; if (z > .99999) { gl_FragColor = vec4(1.); return; } vec3 p = worldAt(vUv, z); float D = distance(p, uEye); if (D > 90.) { gl_FragColor = vec4(1.); return; }
      vec2 e = 1. / uRes; vec3 r = worldAt(vUv + vec2(e.x, 0.), texture2D(tDepth, vUv + vec2(e.x, 0.)).x) - p, l = p - worldAt(vUv - vec2(e.x, 0.), texture2D(tDepth, vUv - vec2(e.x, 0.)).x), u = worldAt(vUv + vec2(0., e.y), texture2D(tDepth, vUv + vec2(0., e.y)).x) - p, b = p - worldAt(vUv - vec2(0., e.y), texture2D(tDepth, vUv - vec2(0., e.y)).x);
      vec3 n = normalize(cross(dot(r, r) < dot(l, l) ? r : l, dot(u, u) < dot(b, b) ? u : b)); if (dot(n, uEye - p) < 0.) n = -n;
      float a0 = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), occ = 0.; float R = 1.1;
      vec3 t = normalize(cross(n, abs(n.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), bt = cross(n, t);
      for (int i = 0; i < 10; i++) { float k = (float(i) + .5) / 10., a = a0 + float(i) * 2.4; vec3 s = p + n * .03 + (t * cos(a) * sqrt(k) + bt * sin(a) * sqrt(k) + n * (1. - k * .7)) * R * (.25 + .75 * fract(k * 3.7)); vec4 c = uVP * vec4(s, 1.); vec2 q = c.xy / c.w * .5 + .5; vec3 h = worldAt(q, texture2D(tDepth, q).x); float ds = distance(s, uEye), dh = distance(h, uEye); occ += step(dh, ds - .03) * smoothstep(R * 1.6, R * .4, ds - dh); }
      gl_FragColor = vec4(mix(1. - occ / 10., 1., smoothstep(60., 90., D)));
    }`;
  const RESOLVEF = `
    varying vec2 vUv; uniform sampler2D tScene, tVol, tAO, tDepth; uniform vec2 uRes; uniform float uAO, uVolOn, uFogD; uniform vec3 uFogC, uEye; uniform mat4 uPI, uCW;
    float lin(float z){ return .1 * 1600. / (1600. - z * 1599.9); }
    void main(){
      vec3 c = min(texture2D(tScene, vUv).rgb, vec3(60.)); float z0 = texture2D(tDepth, vUv).x, d0 = lin(z0), W = 0., ao = 0.; vec4 v = vec4(0.);
      for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 q = vUv + (vec2(x, y) - .5) / uRes; float d = lin(texture2D(tDepth, q).x), w = 1. / (.02 + abs(d - d0) / d0); w = w * w + 1e-4; if (uVolOn > .5) v += texture2D(tVol, q) * w; if (uAO > .01) ao += texture2D(tAO, q).r * w; W += w; }
      if (uAO > .01) c *= mix(1., pow(clamp(ao / W, 0., 1.), 1.5), uAO * .8);
      if (uVolOn > .5) { v /= W; c = c * v.a + v.rgb; } else if (z0 < .99999) { float a = exp(-uFogD * d0); c = mix(uFogC, c, a); }
      gl_FragColor = vec4(max(c, vec3(0.)), 1.);
    }`;
  const DOWNF = `
    varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uPx; uniform float uFirst, uThr;
    vec3 s(vec2 o){ vec3 c = texture2D(tSrc, vUv + o * uPx).rgb; if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)), k = clamp(l - uThr + .3, 0., .6); k = k * k / 1.2; c *= max(k, l - uThr) / max(l, 1e-4); c /= 1. + max(c.r, max(c.g, c.b)) * .12; } return c; }
    void main(){ vec3 c = s(vec2(0.)) * .125 + (s(vec2(-1, -1)) + s(vec2(1, -1)) + s(vec2(-1, 1)) + s(vec2(1, 1))) * .125 + (s(vec2(-2, 0)) + s(vec2(2, 0)) + s(vec2(0, -2)) + s(vec2(0, 2))) * .0625 + (s(vec2(-2, -2)) + s(vec2(2, -2)) + s(vec2(-2, 2)) + s(vec2(2, 2))) * .03125; gl_FragColor = vec4(c, 1.); }`;
  const UPF = `
    varying vec2 vUv; uniform sampler2D tSrc, tKeep; uniform vec2 uPx; uniform float uMix;
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 4.; c += (texture2D(tSrc, vUv + vec2(uPx.x, 0.)).rgb + texture2D(tSrc, vUv - vec2(uPx.x, 0.)).rgb + texture2D(tSrc, vUv + vec2(0., uPx.y)).rgb + texture2D(tSrc, vUv - vec2(0., uPx.y)).rgb) * 2.;
      c += texture2D(tSrc, vUv + uPx).rgb + texture2D(tSrc, vUv - uPx).rgb + texture2D(tSrc, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tSrc, vUv + vec2(-uPx.x, uPx.y)).rgb; gl_FragColor = vec4(texture2D(tKeep, vUv).rgb + c / 16. * uMix, 1.); }`;
  const GRADEF = `
    precision highp sampler3D; varying vec2 vUv; uniform sampler2D tSrc, tBloom; uniform sampler3D tLut; uniform float uBloom, uExp, uCon, uTemp, uTint, uSat, uVib, uSh, uMid, uHi, uLift, uGamma, uGain, uLutK, uVig, uGrain, uTime; uniform vec2 uRes;
    ${HASH}
    vec3 aces(vec3 v){ v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * v, 0., 1.); }
    void main(){
      vec3 c = texture2D(tSrc, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom;
      c *= uExp * vec3(1. + .16 * uTemp + .06 * uTint, 1. - .1 * uTint, 1. - .2 * uTemp + .06 * uTint);
      float l = dot(c, vec3(.2126, .7152, .0722)), s = clamp(log2(l + 1e-4) / 10. + .75, 0., 1.);              // tone ranges are picked in stops, so highlights keep their range
      c *= exp2(uSh * 1.4 * smoothstep(.55, .2, s) + uMid * .8 * smoothstep(.2, .5, s) * smoothstep(.85, .55, s) + uHi * 1.4 * smoothstep(.6, .9, s));
      c = .18 * pow(max(c, vec3(1e-5)) / .18, vec3(uCon));
      l = dot(c, vec3(.2126, .7152, .0722)); float mx = max(c.r, max(c.g, c.b)), sat = (mx - min(c.r, min(c.g, c.b))) / max(mx, 1e-4); c = max(mix(vec3(l), c, uSat * (1. + uVib * (1. - sat))), vec3(0.));
      c = pow(max(c * uGain + uLift * (1. - clamp(c, 0., 1.)), vec3(0.)), vec3(1. / uGamma));
      c = aces(c * 1.55); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031)), vec3(1. / 2.4)) - .055, step(.0031308, c));
      c = mix(c, texture(tLut, c * (31. / 32.) + .5 / 32.).rgb, uLutK);
      vec2 q = vUv - .5; q.x *= mix(1., uRes.x / uRes.y, .35); c *= 1. - uVig * smoothstep(.16, .75, dot(q, q) * 1.7);
      float g = h21(gl_FragCoord.xy + fract(uTime * 7.13) * 511.) + h21(gl_FragCoord.xy + 91.7 + fract(uTime * 3.71) * 337.) - 1.; c += g * uGrain * .09 * (1. - .6 * dot(c, vec3(.333)));
      gl_FragColor = vec4(c + (h21(gl_FragCoord.xy) - .5) / 255., 1.);
    }`;
  // 32-cubed colour tables, worked out here rather than downloaded
  function makeLut(name) {
    const N = 32, d = new Uint8Array(N * N * N * 4), mixv = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; let i = 0;
    for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
      let c = [r / 31, g / 31, b / 31]; const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, lo = 1 - ss(0, 0.55, l), hi = ss(0.45, 1, l), split = (sh, h) => { c = c.map((v, k) => v + sh[k] * lo + h[k] * hi); }, curve = k => { c = c.map(v => mixv(v, ss(0, 1, v), k)); }, desat = k => { c = c.map(v => mixv(l, v, k)); };
      if (name === 'dusk') { split([-0.012, -0.002, 0.03], [0.04, 0.012, -0.035]); curve(0.25); }
      else if (name === 'teal') { split([-0.035, 0.012, 0.035], [0.055, 0.012, -0.055]); curve(0.35); }
      else if (name === 'gold') { desat(0.35); split([0, -0.004, -0.012], [0.05, 0.015, -0.09]); c = [c[0] * 1.03, c[1] * 0.985, c[2] * 0.86]; curve(0.45); }
      else if (name === 'noir') { desat(0.04); curve(0.65); }
      c.forEach(v => { d[i++] = Math.round(Math.min(1, Math.max(0, v)) * 255); }); d[i++] = 255;
    }
    const t = new T.DataTexture3D(d, N, N, N); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }

  // ------------------------------------------------------------------ the pipeline
  function create(api) {
    const { renderer, scene, camera, sky, sunDisc, sunGlow, sunLight, ground, rider, bulbs, frames, LEN, ROAD_W, RIV, RIVER_HALF, RIVER_LEN, sunDir } = api;
    const gl = renderer.getContext(), ok = renderer.capabilities.isWebGL2 && !!gl.getExtension('EXT_color_buffer_float') && !!(gl.getExtension('OES_texture_float_linear') || true);
    const saved = (() => { try { return JSON.parse(localStorage.getItem('drive-graphics')) || {}; } catch (e) { return {}; } })();
    const S = Object.assign({}, DEFAULTS, saved.v || {}); let look = LOOKS[saved.look] ? saved.look : 'dusk';
    const auto = (() => {
      if (!ok || api.phone || matchMedia('(pointer: coarse)').matches) return 'low';
      let name = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); name = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) {}
      return /swiftshader|llvmpipe|software|basic render/i.test(name) ? 'low' : /intel|mali|adreno|uhd|iris/i.test(name) ? 'medium' : 'high';
    })();
    let picked = ORDER.includes(saved.q), tier = picked ? saved.q : (ORDER.indexOf(saved.auto) >= 0 && ORDER.indexOf(saved.auto) < ORDER.indexOf(auto) ? saved.auto : auto); if (!ok) tier = 'low';
    const save = () => { try { const v = {}; for (const k in S) if (S[k] !== DEFAULTS[k]) v[k] = S[k]; localStorage.setItem('drive-graphics', JSON.stringify(Object.assign({ look, v }, picked ? { q: tier } : { auto: tier }))); } catch (e) {} };

    const V3 = T.Vector3, val = v => ({ value: v }), arr4 = () => Array.from({ length: MAXL }, () => new T.Vector4());
    const u = { tSA: val(null), tSB: val(null), uTile: val(TILE), uTime: val(0), uWet: val(0), uDetail: val(1), uEmit: val(1), uWin: val(1), uMirror: val(0), uFogD: val(0.003), uFogC: val(new T.Color()), uReflK: val(0), uRipple: val(0), uPom: val(0),
      tMask: val(null), uMaskR: val(new T.Vector4()), uRiv: val(new T.Vector4(RIV.p.x, RIV.p.z, RIV.t.x, RIV.t.z)), uRivS: val(new T.Vector2(RIVER_HALF + 1.6, RIVER_LEN / 2)), tRefl: val(null), uReflM: val(new T.Matrix4()), uReflLod: val(5), uLampP: val(arr4()), uLampC: val(arr4()), uLampN: val(0), uHeadP: val(new T.Vector4()), uHeadD: val(new V3()), uHeadC: val(new T.Color(1, 0.9, 0.72)),
      uEye: val(new V3()), uCar: val(new V3()), uVPc: val(new T.Matrix4()), uSun: val(sunDir.clone()), uSunC: val(new T.Color()) };
    const gain = { sign: val(1), lamp: val(5), rain: val(0.17), bill: val(0.5) };
    let built = null, active = false, wet = false, rt = null, frameNo = 0, hemi = null, env = {}, skyBase = sky.material;
    // things made outside this file (vehicles, people) join here: `hi` is the material to use while the pipeline is on
    const guests = [];
    function adopt(o, hi, kind, extra) { if (kind === 'model') patchModel(hi, extra, u); else patchGlow(hi, kind, gain[kind], u); const s = [o, null, hi, 0, null]; o.userData.own = true; guests.push(s); if (built) built.swaps.push(s); if (active) { s[1] = o.material; o.material = hi; } }
    const css = renderer.domElement.style, cssBase = css.filter; const stats = { calls: 0, tris: 0 };

    // --- first use: read the city, bake surfaces, prepare every material
    function build() {
      scene.updateMatrixWorld(true);
      const swaps = guests.slice(), hidden = [], culls = [], glow = new Map(), solid = new Map(), one = new V3(), M4 = new T.Matrix4(), IM = new T.Matrix4(), col = new T.Color(), bs = new T.Sphere();
      const LUM = new Set(['fff4d0', 'ffe2a6', 'ffe7b0', 'ff2a4a', 'f4fbff', 'ffffff', '1e5bff', '5fb0ff', '1a2a55', '0b1a44', '2f6bff', 'ffb02e', '7a4a10', 'f0c94f', '5a4614', '4a0d14', 'ff9d1c', 'dfe6f4']);
      const nRib = frames.length * 2, ribbons = []; let water = null;
      const lens = m => { const e = m.elements; return [Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])]; };
      const sizeOf = (g, m) => { const b = g.boundingBox, s = lens(m), e = m.elements, a = [(b.max.x - b.min.x) * s[0], (b.max.y - b.min.y) * s[1], (b.max.z - b.min.z) * s[2]]; // extents along the object's own axes, with the upright one in y
        const up = [Math.abs(e[1]) / (s[0] || 1), Math.abs(e[5]) / (s[1] || 1), Math.abs(e[9]) / (s[2] || 1)], k = up.indexOf(Math.max(...up)); if (k !== 1) { const t = a[1]; a[1] = a[k]; a[k] = t; } return one.set(a[0], a[1], a[2]); };
      // plan of what stands where: red = open ground, green = height of lawns, blue = pavement and road
      const N = 1536, R = Math.max(...frames.map(f => Math.max(Math.abs(f.p.x - 160), Math.abs(f.p.z + 180)))) + 75, cv = document.createElement('canvas'); cv.width = cv.height = N; const x2 = cv.getContext('2d'), px = x => (x - 160 + R) / (2 * R) * N, pz = z => (z + 180 + R) / (2 * R) * N, foot = [];
      const addFoot = (g, m) => { const b = g.boundingBox, c = [], v = new V3(); let lo = 1e9, hi = -1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); c.push([v.x, v.z]); } if (lo > 1.4 || hi < -0.05) return null; return { c, hi }; };
      const hull = p => { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = []; for (const q of p) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } const t = h.length + 1; for (const q of p.reverse()) { while (h.length >= t && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } return h; };

      const std = (m, kind, surf, flat) => {
        const id = m.uuid + kind + (surf ? surf.toArray().map(v => v.toFixed(2)).join() : '') + flat; if (solid.has(id)) return solid.get(id);
        const s = new T.MeshStandardMaterial({ side: m.side, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, alphaTest: m.alphaTest, map: m.map || null, alphaMap: m.alphaMap || null, emissiveMap: m.emissiveMap || null, flatShading: flat, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, vertexColors: m.vertexColors });
        s.color = m.color; if (m.emissive) { s.emissive = m.emissive; s.emissiveIntensity = m.emissiveIntensity; } if (surf) s.userData.surf = surf; s.userData.from = m; // colours are shared, so blinking lights and repaints carry over
        const defs = {}; if (kind === 'inst' || kind === 'win') defs.S_INST = ''; if (kind === 'win') defs.S_WIN = ''; if (kind === 'road') defs.S_ROAD = ''; if (kind === 'ground') defs.S_GROUND = ''; if (kind === 'water') defs.S_WATER = '';
        patch(s, 'std', defs, u); solid.set(id, s); return s;
      };
      const unlit = (m, g) => { const id = m.uuid + g; if (glow.has(id)) return glow.get(id); const s = new T.MeshBasicMaterial().copy(m); s.color = m.color; s.userData = { from: m }; patchGlow(s, g, gain[g], u); glow.set(id, s); return s; };
      const all = []; scene.traverse(o => { if (o.isMesh) all.push(o); if (o.isHemisphereLight) hemi = o; });
      all.forEach(o => {
        if (o === sky || o.userData.own) return; const g = o.geometry, ms = [].concat(o.material), m0 = ms[0], still = !o.matrixAutoUpdate, dyn = o.isInstancedMesh && o.instanceMatrix.usage === T.DynamicDrawUsage;
        if (o === sunDisc || o === sunGlow || ms.some(m => m.emissive && m.emissive.getHexString() === 'bfaebd')) { hidden.push(o); return; }           // my sky draws its own sun and clouds
        if (m0.blending === T.AdditiveBlending && (!o.userData.bill || (o.parent && o.parent.userData.keepSmooth))) { hidden.push(o); return; }              // painted-on reflections and halos: the real ones replace them
        if (o.isInstancedMesh && m0.color.getHexString() === '1c1d26') { hidden.push(o); return; }
        if (!o.layers.mask) return;
        if (!g.boundingBox) g.computeBoundingBox();
        const count = g.attributes.position.count, boxy = count === 24 || count === 4;
        if (o === ground) { swaps.push([o, null, std(m0, 'ground', new T.Vector4(L.paving, 0.86, 0, 1), true), 3]); return; }
        if (count === nRib) {
          const p = g.attributes.position, r = new Float32Array(count * 2); for (let i = 0; i < count; i += 2) { const h = Math.hypot(p.getX(i) - p.getX(i + 1), p.getZ(i) - p.getZ(i + 1)) / 2, d = i / 2 / (frames.length - 1) * Math.round(LEN / 21) * 21; r.set([h, d, -h, d], i * 2); }
          g.setAttribute('aRoad', new T.BufferAttribute(r, 2)); const hw = Math.abs(r[0]), dry = (api.roads.find(w => w[0] === o) || [])[1] || m0;
          ribbons.push(o); swaps.push([o, null, std(dry, 'road', hw < 1 ? new T.Vector4(L.asphalt, 0.7, 0, 0.55) : hw < ROAD_W + 0.1 ? new T.Vector4(L.asphalt, 0.9, 0, 1) : hw < ROAD_W + 1 ? new T.Vector4(L.ashlar, 0.8, 0, 0.7) : new T.Vector4(L.paving, 0.82, 0, 1), true), 3]); return;
        }
        if (m0.color.getHexString() === '58718a' && g.type === 'PlaneGeometry') { water = o; swaps.push([o, null, std(m0, 'water', new T.Vector4(0, 0.06, 0, 0), true), 3]); return; }
        const lit = m => !(m.isMeshBasicMaterial && (m.map || m.transparent || LUM.has(m.color.getHexString())));
        let shape = null;
        const surfOf = (m, c, size) => {
          if (m.shininess >= 40) { c.getHSL(hsl); const metal = hsl.s < 0.2 && hsl.l > 0.45 && m.shininess >= 90 && !m.transparent; return [L.paint, Math.max(m.transparent ? 0.04 : 0.1, Math.sqrt(2 / (m.shininess + 2)), metal ? 0.24 : 0), metal ? 0.35 : 0, 0]; }
          const s = classify(c, size, !boxy && !m.flatShading, m.emissiveMap ? [L.plaster, 0.85, 0] : null); return [s[0], s[1], s[2], m.map && !m.emissiveMap ? 0.35 : 1]; };
        if (o.isInstancedMesh && !dyn) {
          const n = o.count, a = new Float32Array(n * 4); let dim = 0; const m = ms.find(lit);
          for (let i = 0; i < n; i++) { o.getMatrixAt(i, IM); M4.multiplyMatrices(o.matrixWorld, IM); const s = sizeOf(g, M4); dim = Math.max(dim, s.x, s.y, s.z); if (m) { col.copy(ms.length > 1 ? ms[0].color : m.color); if (o.instanceColor) { const k = i * 3, q = o.instanceColor.array; col.r *= q[k]; col.g *= q[k + 1]; col.b *= q[k + 2]; } a.set(surfOf(m, col, s), i * 4); } if (dim < 900) { const f = addFoot(g, M4); if (f && f.hi > 0.12) foot.push(f); } }
          if (m) { shape = new T.BufferGeometry(); shape.index = g.index; Object.assign(shape.attributes, g.attributes); shape.groups = g.groups; shape.boundingBox = g.boundingBox; shape.boundingSphere = g.boundingSphere; shape.type = g.type; shape.setAttribute('aSurf', new T.InstancedBufferAttribute(a, 4)); }
          if (o.position.lengthSq() > 1 && g.boundingSphere) culls.push({ o, c: o.position.clone(), r: g.boundingSphere.radius, lim: Math.max(110, dim * 60), dim });
        } else if (still && !o.isInstancedMesh) {
          const s = sizeOf(g, o.matrixWorld), dim = Math.max(s.x, s.y, s.z); if (dim < 900 && !(m0.transparent && s.y < 0.3)) { const f = addFoot(g, o.matrixWorld); if (f && f.hi > 0.12) { m0.color.getHSL(hsl); f.lawn = f.hi < 1.2 && hsl.h > 0.2 && hsl.h < 0.45 && hsl.s > 0.12 && Math.min(s.x, s.z) > 1.5; foot.push(f); } }
          if (!g.boundingSphere) g.computeBoundingSphere(); bs.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); culls.push({ o, c: bs.center.clone(), r: bs.radius, lim: Math.max(110, dim * 60), dim });
        }
        const out = ms.map(m => {
          if (!m.color || m.isShaderMaterial) return m;
          if (!lit(m)) return unlit(m, o.userData.bill ? 'bill' : m.map ? 'sign' : m.color.getHexString() === 'dfe6f4' ? 'rain' : m.transparent ? 'sign' : 'lamp');
          const flat = !!m.flatShading || boxy; if (shape) return std(m, m.emissiveMap ? 'win' : 'inst', null, flat);
          const s = surfOf(m, m.color, sizeOf(g, o.matrixWorld)); if (!still || dyn) { if (s[0] !== L.metal && m.shininess < 40) { s[0] = L.paint; s[1] = 0.6; } s[3] = 0; } if (m.emissiveMap) s[3] = 0;
          return std(m, 'one', new T.Vector4(...s), flat);
        });
        swaps.push([o, null, Array.isArray(o.material) ? out : out[0], 0, shape]);
      });
      // draw the plan
      x2.fillStyle = 'rgb(165,0,0)'; x2.fillRect(0, 0, N, N); const line = (w, c) => { x2.strokeStyle = c; x2.lineWidth = w / (2 * R) * N; x2.beginPath(); frames.forEach((f, i) => x2[i ? 'lineTo' : 'moveTo'](px(f.p.x), pz(f.p.z))); x2.closePath(); x2.stroke(); };
      line(2 * (ROAD_W + 3.7), 'rgb(0,0,0)'); { x2.save(); x2.fillStyle = '#000'; x2.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { const w = RIVER_HALF + 2, l = RIVER_LEN / 2; x2[i ? 'lineTo' : 'moveTo'](px(RIV.p.x + RIV.n.x * l * a + RIV.t.x * w * b), pz(RIV.p.z + RIV.n.z * l * a + RIV.t.z * w * b)); }); x2.fill(); x2.restore(); }
      line(2 * (ROAD_W + 3.3), 'rgb(0,0,255)'); line(2 * ROAD_W, 'rgb(0,0,80)');
      foot.sort((a, b) => a.hi - b.hi).forEach(f => { x2.fillStyle = f.lawn ? `rgb(255,${Math.round(Math.max(0, f.hi) / 2 * 255)},0)` : '#000'; const h = hull(f.c); x2.beginPath(); h.forEach((p, i) => x2[i ? 'lineTo' : 'moveTo'](px(p[0]), pz(p[1]))); x2.fill(); });
      const mask = new T.CanvasTexture(cv); mask.flipY = false; mask.generateMipmaps = false; mask.minFilter = T.LinearFilter; u.tMask.value = mask; u.uMaskR.value.set(160 - R, -180 - R, 1 / (2 * R), 1 / (2 * R));

      const skyU = { top: skyBase.uniforms.top, mid: skyBase.uniforms.mid, low: skyBase.uniforms.low, uSun: u.uSun, uSunC: u.uSunC, uWet: u.uWet, uTime: u.uTime, uCity: val(0), uMirror: u.uMirror, uFogK: val(1) };
      const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: SKYV, fragmentShader: SKYF });
      const envScene = new T.Scene(), envSky = new T.Mesh(new T.SphereGeometry(50, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: Object.assign({}, skyU, { uCity: val(1) }), vertexShader: SKYV, fragmentShader: SKYF })); envScene.add(envSky);
      const plants = planted(api, u);

      const fs = new T.Scene(), fcam = new T.Camera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); quad.frustumCulled = false; fs.add(quad); fs.autoUpdate = false;
      const mat = (frag, un) => new T.ShaderMaterial({ uniforms: un, vertexShader: FSQ, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false });
      const view = { uPI: val(null), uCW: val(null), tDepth: val(null), uEye: u.uEye, uVP: u.uVPc, uRes: val(new T.Vector2()) }, half = { uRes: val(new T.Vector2()) };
      const vol = mat(VOLF, Object.assign({}, view, half, { tShadow: val(null), uShM: val(new T.Matrix4()), uHasSh: val(0), uDens: val(1), uTime: u.uTime, uWet: u.uWet, uFogD: u.uFogD, uSun: u.uSun, uSunC: u.uSunC, uFogC: u.uFogC, uSteps: val(20), uLampP: u.uLampP, uLampC: u.uLampC, uLampN: u.uLampN, uHeadP: u.uHeadP, uHeadD: u.uHeadD, uHeadC: u.uHeadC }));
      const ao = mat(AOF, Object.assign({}, view, half)), res = mat(RESOLVEF, Object.assign({}, view, half, { tScene: val(null), tVol: val(null), tAO: val(null), uAO: val(1), uVolOn: val(1), uFogD: u.uFogD, uFogC: u.uFogC }));
      const down = mat(DOWNF, { tSrc: val(null), uPx: val(new T.Vector2()), uFirst: val(0), uThr: val(1) }), up = mat(UPF, { tSrc: val(null), tKeep: val(null), uPx: val(new T.Vector2()), uMix: val(1) });
      const gu = { tSrc: val(null), tBloom: val(null), tLut: val(null), uRes: val(new T.Vector2()), uTime: u.uTime }; ['uBloom', 'uExp', 'uCon', 'uTemp', 'uTint', 'uSat', 'uVib', 'uSh', 'uMid', 'uHi', 'uLift', 'uGamma', 'uGain', 'uLutK', 'uVig', 'uGrain'].forEach(k => { gu[k] = val(0); });
      const grade = mat(GRADEF, gu);
      return { swaps, hidden, culls, solid, glow, water, plants, skyM, envScene, view, half, vol, ao, res, down, up, grade, luts: {}, foot: foot.length,
        pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(fs, fcam); stats.calls++; } };
    }

    // --- switching on and off
    const mirrorCam = new T.PerspectiveCamera(); mirrorCam.matrixAutoUpdate = false; let texSize = 0;
    function takeBase() { built.swaps.forEach(s => { if (s[0].material !== s[2]) s[1] = s[0].material; }); }
    function apply() {
      const q = TIERS[tier];
      if (!q) { if (active) restore(); return; }
      if (!built) built = build(); takeBase();
      if (texSize !== q.tex) { [u.tSA, u.tSB].forEach(t => t.value && t.value.dispose()); [u.tSA.value, u.tSB.value] = bakeSurfaces(renderer, q.tex); texSize = q.tex; }
      if (!active) {
        built.swaps.forEach(s => { const o = s[0]; o.material = s[2]; if (s[4]) o.geometry = s[4]; if (s[3]) o.layers.set(s[3]); }); built.hidden.forEach(o => { o.userData.gfxMask = o.layers.mask; o.layers.mask = 0; });
        sky.material = built.skyM; camera.layers.enable(2); camera.layers.enable(3); renderer.toneMapping = T.NoToneMapping; css.filter = 'none'; if (api.vig) api.vig.style.visibility = 'hidden'; active = true;
      }
      const sh = renderer.shadowMap, L0 = sunLight.shadow; if (!sh.enabled) { sh.enabled = true; sunLight.castShadow = true; }
      if (L0.mapSize.x !== q.shadow) { L0.mapSize.set(q.shadow, q.shadow); if (L0.map) { L0.map.dispose(); L0.map = null; } }
      disposeTargets(); weather(wet); refresh();
    }
    function restore() {
      built.swaps.forEach(s => { if (s[1]) s[0].material = s[1]; if (s[3]) s[0].layers.set(0); }); built.hidden.forEach(o => { o.layers.mask = o.userData.gfxMask; }); built.culls.forEach(c => { if (c.off) { c.o.layers.mask = 1; c.off = false; } });
      sky.material = skyBase; camera.layers.set(0); built.plants.set(null, 0); scene.environment = null; renderer.toneMapping = T.ACESFilmicToneMapping; css.filter = cssBase; if (api.vig) api.vig.style.visibility = '';
      sunLight.shadow.mapSize.set(api.phone ? 1024 : 2048, api.phone ? 1024 : 2048); if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; } if (api.phone) { renderer.shadowMap.enabled = false; sunLight.castShadow = false; }
      disposeTargets(); active = false; renderer.setRenderTarget(null);
    }
    function weather(w) {
      wet = w; if (!active) return;
      built.swaps.forEach(s => { const o = s[0]; if (o.material !== s[2]) { s[1] = o.material; o.material = s[2]; } });
      built.solid.forEach(m => { const f = m.userData.from; if (f && f.emissiveIntensity !== undefined) m.emissiveIntensity = f.emissiveMap ? ('S_WIN' in m.defines ? 1 : 0.6) : f.emissiveIntensity; });
      u.uWet.value = w ? 1 : 0; u.uSunC.value.setRGB(...(w ? [0.16, 0.19, 0.28] : [3.2, 2.3, 1.5])); u.uWin.value = w ? 2.1 : 1.15; gain.sign.value = w ? 1.25 : 0.95; gain.lamp.value = w ? 9 : 4; gain.bill.value = 0.3;
      const lin = api.FOG.clone().convertGammaToLinear(2.2); u.uFogC.value.copy(lin).multiplyScalar(w ? 0.8 : 0.85); fogTint(); u.uFogD.value = w ? 0.0058 : 0.0019;
      const k = w ? 'rain' : 'clear'; if (!env[k]) { const p = new T.PMREMGenerator(renderer); env[k] = p.fromScene(built.envScene, 0, 0.1, 100); p.dispose(); } scene.environment = env[k].texture;
    }
    let fogBase = null; function fogTint() { fogBase = u.uFogC.value.clone(); const h = S.haze * 0.35; u.uFogC.value.setRGB(fogBase.r * (1 + h), fogBase.g, fogBase.b * (1 - h)); }
    function refresh() {
      if (!active) return; const q = TIERS[tier], g = built.grade.uniforms;
      u.uDetail.value = S.pbr; u.uPom.value = q.pom; u.uEmit.value = S.emit; u.uRipple.value = q.ripples; built.plants.set(S.plants ? q : null, S.density);
      if (!S.refl) u.uReflK.value = 0; const h = S.haze * 0.35; if (fogBase) u.uFogC.value.setRGB(fogBase.r * (1 + h), fogBase.g, fogBase.b * (1 - h));
      g.uCon.value = S.contrast; g.uTemp.value = S.temp; g.uTint.value = S.tint; g.uSat.value = S.sat; g.uVib.value = S.vib; g.uSh.value = S.shadows; g.uMid.value = S.mids; g.uHi.value = S.highs; g.uLift.value = S.lift; g.uGamma.value = S.gamma; g.uGain.value = S.gain; g.uLutK.value = look === 'neutral' ? 0 : S.lutK; g.uVig.value = S.vig; g.uGrain.value = S.grain;
      g.tLut.value = built.luts[look] || (built.luts[look] = makeLut(look));
    }

    // --- render targets
    function disposeTargets() { if (!rt) return; [rt.hdr, rt.full, rt.vol, rt.ao, rt.refl, ...rt.bloom, ...rt.up].forEach(t => t && t.dispose()); if (rt.hdr.depthTexture) rt.hdr.depthTexture.dispose(); rt = null; }
    const sz = new T.Vector2();
    function targets() {
      renderer.getDrawingBufferSize(sz); const q = TIERS[tier], w = Math.max(2, sz.x), h = Math.max(2, sz.y); if (rt && rt.w === w && rt.h === h) return; disposeTargets();
      const mk = (a, b, o) => new T.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), Object.assign({ type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }, o));
      const depth = new T.DepthTexture(w, h, T.UnsignedIntType), o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, stencilBuffer: false }; depth.minFilter = depth.magFilter = T.NearestFilter;
      const hdr = q.msaa ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o); hdr.depthTexture = depth; if (q.msaa) hdr.samples = q.msaa;
      const vw = w * q.volScale, vh = h * q.volScale; rt = { w, h, hdr, full: mk(w, h), vol: mk(vw, vh), ao: q.ao ? mk(vw, vh, { type: T.UnsignedByteType }) : null, bloom: [], up: [], refl: mk(w * q.refl, h * q.refl, { depthBuffer: true, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }), fresh: false };
      let bw = w, bh = h; for (let i = 0; i < q.bloom; i++) { bw /= 2; bh /= 2; rt.bloom.push(mk(bw, bh)); if (i < q.bloom - 1) rt.up.push(mk(bw, bh)); }
      u.tRefl.value = rt.refl.texture; u.uReflLod.value = Math.max(1, Math.log2(h * q.refl) - 5);
      built.half.uRes.value.set(rt.vol.width, rt.vol.height); built.view.uRes.value.set(w, h); built.grade.uniforms.uRes.value.set(w, h);
    }

    // --- lights that matter most from here: street lamps, then other cars
    const lampList = [], tmp = new V3(), fwd = new V3();
    function lights() {
      const q = TIERS[tier], e = camera.position, k = wet ? 1 : 0.22; lampList.length = 0; camera.getWorldDirection(fwd);
      const score = (x, y, z) => { tmp.set(x - e.x, y - e.y, z - e.z); const d = tmp.length(); return tmp.dot(fwd) < -14 ? 1e9 : d; };
      bulbs.forEach(b => { const s = score(b.x, b.y, b.z); if (s < 150) lampList.push([s, b.x, b.y, b.z, 1, 0.6, 0.26, 17 * k, 1]); });
      (api.traffic.list || []).forEach(o => { const v = o.v; if (!v.visible) return; const s = score(v.position.x, 1, v.position.z); if (s < 80) { const c = Math.sin(v.rotation.y), d = Math.cos(v.rotation.y), f = fwd.x * c + fwd.z * d < 0 ? 1 : -1; lampList.push([s + 12, v.position.x + c * f * 2.6, 0.9, v.position.z + d * f * 2.6, f > 0 ? 1 : 1, f > 0 ? 0.92 : 0.08, f > 0 ? 0.78 : 0.06, f > 0 ? 5 * k : 2 * k, 0.35]); } });
      lampList.sort((a, b) => a[0] - b[0]); const n = Math.min(lampList.length, q.lamps); u.uLampN.value = n;
      for (let i = 0; i < n; i++) { const l = lampList[i], fade = Math.min(1, Math.max(0, (150 - l[0]) / 40)) * l[7] * S.emit; u.uLampP.value[i].set(l[1], l[2], l[3], 26); u.uLampC.value[i].set(l[4] * fade, l[5] * fade, l[6] * fade, l[8]); }
      const r = rider.rotation.y; u.uHeadD.value.set(Math.sin(r), -0.07, Math.cos(r)).normalize(); u.uHeadP.value.set(rider.position.x + Math.sin(r) * 2.6, 0.95, rider.position.z + Math.cos(r) * 2.6, (wet ? 1 : 0.12) * S.emit);
    }

    // --- one mirror at street level serves the river and the road
    const PLANE = 0.05, mView = new V3(), mTarget = new V3(), clip = new T.Vector4(), plane = new T.Plane(), qv = new T.Vector4(), rotM = new T.Matrix4(), frustum = new T.Frustum(), wbox = new T.Box3(), pvm = new T.Matrix4();
    function needMirror() {
      if (!S.refl || S.reflK <= 0 || camera.position.y < PLANE + 0.1) return false; if (wet) return true;
      const w = built.water; if (!w) return false; const dx = camera.position.x - RIV.p.x, dz = camera.position.z - RIV.p.z; if (Math.abs(dx * RIV.t.x + dz * RIV.t.z) > 170) return false; // far from the river, nothing to reflect
      if (!w.geometry.boundingBox) w.geometry.computeBoundingBox(); return frustum.intersectsBox(wbox.copy(w.geometry.boundingBox).applyMatrix4(w.matrixWorld));
    }
    function mirror() {
      const m = mirrorCam, e = camera.position; rotM.extractRotation(camera.matrixWorld); mView.set(e.x, 2 * PLANE - e.y, e.z); mTarget.set(0, 0, -1).applyMatrix4(rotM).add(e); mTarget.y = 2 * PLANE - mTarget.y;
      m.position.copy(mView); m.up.set(0, 1, 0).applyMatrix4(rotM); m.up.reflect(tmp.set(0, 1, 0)); m.updateMatrix(); m.lookAt(mTarget); m.updateMatrix(); m.matrixWorld.copy(m.matrix); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrix.copy(camera.projectionMatrix); m.near = camera.near; m.far = camera.far;
      u.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
      plane.setFromNormalAndCoplanarPoint(tmp.set(0, 1, 0), mTarget.set(0, PLANE - 0.02, 0)).applyMatrix4(m.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); // clip away everything under the surface
      const p = m.projectionMatrix.elements; qv.x = (Math.sign(clip.x) + p[8]) / p[0]; qv.y = (Math.sign(clip.y) + p[9]) / p[5]; qv.z = -1; qv.w = (1 + p[10]) / p[14]; clip.multiplyScalar(2 / clip.dot(qv)); p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1; p[14] = clip.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      u.uMirror.value = 1; const k = u.uReflK.value; u.uReflK.value = 0; const hold = u.tRefl.value; u.tRefl.value = null; sky.position.copy(m.position);
      const skip = built.culls.filter(c => !c.off && (c.dim < 0.7 || c.c.distanceTo(e) - c.r > 130)); skip.forEach(c => { c.o.layers.mask = 0; }); // small and far things are lost in the ripples anyway
      const bg = scene.background; scene.background = null; renderer.setClearColor(u.uFogC.value, 1); renderer.setRenderTarget(rt.refl); renderer.clear(); renderer.render(scene, m); tally(); scene.background = bg; renderer.setClearColor(0x000000, 1); skip.forEach(c => { c.o.layers.mask = 1; }); u.tRefl.value = hold; u.uReflK.value = k; u.uMirror.value = 0; sky.position.copy(camera.position); sky.updateMatrixWorld();
    }
    const tally = () => { stats.calls += renderer.info.render.calls; stats.tris += renderer.info.render.triangles; };

    // --- slow machines step down a level on their own, unless you chose the level yourself
    const pace = { last: 0, t: 0, n: 0, bad: 0 };
    function watch(now) {
      const d = now - pace.last; pace.last = now; if (picked || d > 400 || d <= 0) return; pace.t += d; if (++pace.n < 60) return; const avg = pace.t / 60; pace.t = pace.n = 0;
      pace.bad = avg > 30 && renderer.getPixelRatio() <= 1.01 ? pace.bad + 1 : 0; if (pace.bad >= 2) { pace.bad = 0; const i = ORDER.indexOf(tier); if (i > 0) { tier = ORDER[i - 1]; save(); apply(); if (ui) ui(); } }
    }

    function render(now) {
      stats.calls = stats.tris = 0;
      if (!active) { renderer.render(scene, camera); tally(); return; }
      watch(now); if (!active) { renderer.render(scene, camera); return; }
      const q = TIERS[tier], B = built, t = now / 1000 % 3600; targets(); frameNo++;
      u.uTime.value = t; u.uEye.value.copy(camera.position); u.uCar.value.copy(rider.position); u.uVPc.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pvm.copy(u.uVPc.value)); lights();
      if (frameNo % 6 === 1) { const k = q.grass / 42; for (const c of B.culls) { const off = c.c.distanceTo(camera.position) - c.r > c.lim * k; if (off !== !!c.off) { c.off = off; c.o.layers.mask = off ? 0 : 1; } } }
      if (frameNo % 90 === 0) B.solid.forEach(m => { const f = m.userData.from; if (f.map && f.map !== m.map) m.map = f.map; if (f.emissiveMap && f.emissiveMap !== m.emissiveMap) m.emissiveMap = f.emissiveMap; });
      const si = sunLight.intensity, hi = hemi.intensity, sc = sunLight.color.clone(), hc = hemi.color.clone(), hg = hemi.groundColor.clone();
      sunLight.color.copy(u.uSunC.value); sunLight.intensity = 1; hemi.intensity = wet ? 0.34 : 0.52; hemi.color.convertGammaToLinear(2.2); hemi.groundColor.convertGammaToLinear(2.2);
      const sm = renderer.shadowMap; sm.autoUpdate = false; sm.needsUpdate = true;
      if (needMirror()) { u.uReflK.value = S.reflK; if (!rt.fresh || frameNo % q.reflEvery === 0) { mirror(); rt.fresh = true; } } else { u.uReflK.value = 0; rt.fresh = false; }
      renderer.setRenderTarget(rt.hdr); renderer.clear(); renderer.render(scene, camera); tally(); sm.autoUpdate = true;
      sunLight.color.copy(sc); sunLight.intensity = si; hemi.intensity = hi; hemi.color.copy(hc); hemi.groundColor.copy(hg);

      B.view.uPI.value = camera.projectionMatrixInverse; B.view.uCW.value = camera.matrixWorld; B.view.tDepth.value = rt.hdr.depthTexture;
      const volOn = S.vol && S.volK > 0, aoOn = rt.ao && S.ao > 0, sh = sunLight.shadow;
      if (volOn) { const v = B.vol.uniforms; v.uDens.value = S.volK; v.uSteps.value = q.vol; v.uHasSh.value = sh.map ? 1 : 0; v.tShadow.value = sh.map ? sh.map.texture : null; v.uShM.value.copy(sh.matrix); B.pass(B.vol, rt.vol); }
      if (aoOn) B.pass(B.ao, rt.ao);
      const r = B.res.uniforms; r.tScene.value = rt.hdr.texture; r.tVol.value = rt.vol.texture; r.tAO.value = rt.ao ? rt.ao.texture : null; r.uVolOn.value = volOn ? 1 : 0; r.uAO.value = aoOn ? S.ao : 0; B.pass(B.res, rt.full);
      const g = B.grade.uniforms; g.uBloom.value = 0;
      if (S.bloom && S.bloomK > 0) {
        let src = rt.full; rt.bloom.forEach((b, i) => { const d = B.down.uniforms; d.tSrc.value = src.texture; d.uPx.value.set(1 / src.width, 1 / src.height); d.uFirst.value = i ? 0 : 1; d.uThr.value = S.bloomT; B.pass(B.down, b); src = b; });
        for (let i = rt.bloom.length - 2; i >= 0; i--) { const d = B.up.uniforms; d.tSrc.value = src.texture; d.tKeep.value = rt.bloom[i].texture; d.uPx.value.set(1 / src.width, 1 / src.height); d.uMix.value = 0.85; B.pass(B.up, rt.up[i]); src = rt.up[i]; }
        g.tBloom.value = src.texture; g.uBloom.value = S.bloomK * 0.16;
      } else g.tBloom.value = rt.full.texture;
      g.tSrc.value = rt.full.texture; g.uExp.value = Math.pow(2, S.exposure) * (wet ? 1.25 : 0.82); B.pass(B.grade, null);
    }

    // ---------------------------------------------------------------- settings panel
    let ui = null;
    (function panel() {
      const before = document.getElementById('wxBtn') || document.getElementById('soundBtn'); if (!before) return;
      const st = document.createElement('style'); st.textContent = `#gfxBtn{margin-right:0}#gfxPanel{position:fixed;z-index:40;right:16px;top:74px;width:320px;max-width:calc(100vw - 32px);max-height:calc(100vh - 100px);overflow:auto;overscroll-behavior:contain;background:rgba(14,14,17,.94);border:1px solid rgba(212,168,58,.45);border-radius:14px;padding:16px;color:#f4efe2;font-size:13px;line-height:1.35;box-shadow:0 18px 50px rgba(0,0,0,.5);pointer-events:auto}#gfxPanel[hidden]{display:none}#gfxPanel h2{margin:0;font-size:15px;color:#e9cf7a}#gfxPanel .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}#gfxPanel button{font:inherit;color:inherit;background:transparent;border:1px solid rgba(212,168,58,.4);border-radius:8px;padding:7px 9px;cursor:pointer}#gfxPanel button:hover{background:rgba(212,168,58,.14)}#gfxPanel button:focus-visible,#gfxPanel input:focus-visible,#gfxPanel select:focus-visible,#gfxPanel summary:focus-visible{outline:2px solid #e9cf7a;outline-offset:2px}#gfxPanel .q{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#gfxPanel .q button[aria-pressed=true]{background:#d4a83a;color:#14120c;font-weight:700}#gfxPanel .note{margin:9px 0 6px;color:#c9c2b0}#gfxPanel details{border-top:1px solid rgba(212,168,58,.2);padding:8px 0}#gfxPanel summary{cursor:pointer;color:#e9cf7a}#gfxPanel label{display:grid;grid-template-columns:118px 1fr 38px;gap:8px;align-items:center;margin-top:8px}#gfxPanel label.sw{grid-template-columns:1fr auto}#gfxPanel input[type=range]{width:100%;accent-color:#d4a83a}#gfxPanel input[type=checkbox]{accent-color:#d4a83a;width:18px;height:18px}#gfxPanel output{text-align:right;font-variant-numeric:tabular-nums;color:#c9c2b0}#gfxPanel select{font:inherit;color:inherit;background:#1b1b20;border:1px solid rgba(212,168,58,.4);border-radius:8px;padding:6px;grid-column:2/4}@media (max-width:480px){.hud-top .draft{font-size:8px;letter-spacing:0;padding:6px 8px;gap:5px;white-space:nowrap}.hud-top .hud-actions{gap:4px}.hud-top .hud-actions .btn{width:34px!important;height:34px!important}}@media (max-width:760px){#soundBtn .bars{display:inline-flex!important}#gfxLabel{display:none}#gfxBtn{width:38px;height:38px;justify-content:center;padding:0}#gfxPanel{top:auto;bottom:12px;left:12px;right:12px;width:auto;max-width:none;max-height:62vh}#gfxPanel button{min-height:40px}}`; document.head.appendChild(st);
      const b = document.createElement('button'); b.className = 'btn'; b.id = 'gfxBtn'; b.type = 'button'; b.title = 'Graphics settings'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'gfxPanel'); b.setAttribute('aria-label', 'Graphics settings'); b.innerHTML = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 4h8M13 4h2M1 12h2M7 12h8"/><circle cx="11" cy="4" r="2"/><circle cx="5" cy="12" r="2"/></svg> <span id="gfxLabel">Graphics</span>'; before.parentNode.insertBefore(b, before);
      const P = document.createElement('section'); P.id = 'gfxPanel'; P.hidden = true; P.setAttribute('aria-label', 'Graphics settings'); document.body.appendChild(P);
      const NAME = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', cinematic: 'Cinematic' };
      P.innerHTML = `<div class="hd"><h2>Graphics</h2><button type="button" data-close>Close</button></div><div class="q">${ORDER.map(k => `<button type="button" data-q="${k}">${NAME[k]}</button>`).join('')}<button type="button" data-q="auto">Auto</button></div><p class="note" aria-live="polite"></p><div class="fx">` + CONTROLS.map(([h, list]) => `<details><summary>${h}</summary>` + (h === 'Colour' ? `<label>Look<select data-look>${Object.keys(LOOKS).map(k => `<option value="${k}">${LOOKS[k]}</option>`).join('')}</select></label>` : '') + list.map(c => c.length === 3 ? `<label class="sw">${c[1]}<input type="checkbox" data-k="${c[0]}"></label>` : `<label>${c[1]}<input type="range" data-k="${c[0]}" min="${c[2]}" max="${c[3]}" step="${c[4]}"><output></output></label>`).join('') + '</details>').join('') + '<button type="button" data-reset style="width:100%;margin-top:8px">Reset sliders</button></div><p class="note" style="font-size:11px;margin-bottom:0">Your car is based on Car Concept, © 2024 Darmstadt Graphics Group (CC BY 4.0). People: Microsoft Rocketbox (MIT). <a href="models/credits.html" target="_blank" rel="noopener" style="color:#e9cf7a">All model credits</a></p>';
      const note = P.querySelector('.note'), show = o => { P.hidden = !o; b.setAttribute('aria-expanded', String(o)); };
      ui = () => { P.querySelectorAll('[data-q]').forEach(e => { const on = e.dataset.q === (picked ? tier : 'auto'); e.setAttribute('aria-pressed', String(on)); e.disabled = !ok && e.dataset.q !== 'low'; }); note.textContent = !ok ? 'This device can only run the Low setting.' : tier === 'low' ? (picked ? '' : 'Auto chose Low for this device. ') + 'Low is the original look, with the effects switched off.' : picked ? 'If the drive feels slow, choose a lower level or Auto.' : 'Auto is using ' + NAME[tier] + ' and lowers it if the drive slows down.'; P.querySelector('.fx').style.display = tier === 'low' ? 'none' : ''; P.querySelector('[data-look]').value = look;
        P.querySelectorAll('[data-k]').forEach(e => { const v = S[e.dataset.k]; if (e.type === 'checkbox') e.checked = v; else { e.value = v; e.nextElementSibling.textContent = (+v).toFixed(2); } }); };
      b.addEventListener('click', () => { ui(); show(P.hidden); });
      P.addEventListener('click', e => { const d = e.target.dataset; if ('close' in d) { show(false); b.focus(); } else if (d.q) setQuality(d.q); else if ('reset' in d) { Object.assign(S, DEFAULTS); look = 'dusk'; refresh(); save(); ui(); } });
      P.addEventListener('input', e => { const k = e.target.dataset.k; if ('look' in e.target.dataset) look = e.target.value; else if (k) S[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; refresh(); save(); ui(); });
      P.addEventListener('change', e => { if (e.target.type === 'range') e.target.blur(); }); // give the arrow keys back to the car
      P.addEventListener('keydown', e => { if (e.key === 'Escape') { show(false); b.focus(); } }); ['wheel', 'touchmove', 'touchstart'].forEach(n => P.addEventListener(n, e => e.stopPropagation(), { passive: true }));
    })();
    function setQuality(q) { if (q === 'auto') { picked = false; tier = auto; } else if (ORDER.includes(q)) { picked = true; tier = ok ? q : 'low'; } save(); apply(); if (ui) ui(); }

    wet = !!api.wet(); try { apply(); } catch (e) { console.error('Graphics pipeline off:', e); tier = 'low'; if (active) restore(); }
    return { adopt, render, weather, setQuality, set(k, v) { S[k] = v; refresh(); }, setLook(l) { look = l; refresh(); }, get tier() { return tier; }, stats, info: () => ({ tier, wet, plants: built ? built.plants.count() : 0, foot: built && built.foot, lamps: u.uLampN.value, reflecting: u.uReflK.value > 0, culled: built ? built.culls.filter(c => c.off).length + '/' + built.culls.length : '', size: rt && [rt.w, rt.h], programs: renderer.info.programs.length, textures: renderer.info.memory.textures }) };
  }
  window.DriveGraphics = { create, TIERS };
})();

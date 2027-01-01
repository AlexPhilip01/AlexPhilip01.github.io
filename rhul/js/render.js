// Rendering pipeline. One high-dynamic-range pass of the scene feeds everything else, so no effect draws the scene again
// (except a pond reflection, and only while a pond is in view):
//   scene (HDR, 4x MSAA, depth) -> contact shading (half size) -> light shafts (quarter size) -> bloom (half size and down) -> composite: exposure, ACES, grading, dither
// Levels: full = everything; light = HDR, bloom and grading; off = draw straight to the screen, as in Phase 4 (phones and slow devices).
import { T } from './util.js';
import * as MT from './materials.js';
import { viewCrowds } from './crowd.js';

// Colour profiles, on top of the look of the hour. They change contrast, warmth and glow a little; Natural adds no tint of its own, so brick, stone and render keep the colours they were given.
export const PROFILES = {
  natural: { warm: 0, shade: 0.15, high: 0.25, expo: 1, sat: 0.95, con: 0.4, tint: 0.35, lo: [1, 1, 1], hi: [1, 1, 1], bloom: 0.8, vol: 0.5 },
  cinematic: { warm: 0.12, shade: -0.10, high: 0.35, expo: 0.95, sat: 1.01, con: 4.2, tint: 1.15, lo: [0.975, 0.995, 1.02], hi: [1.015, 1.0, 0.975], bloom: 1.15, vol: 1.15 },
  evening: { warm: 0.30, shade: 0.20, high: 0.35, expo: 0.93, sat: 1.0, con: 2.0, tint: 1.0, lo: [0.98, 0.985, 1.03], hi: [1.05, 1.0, 0.925], bloom: 1.3, vol: 1.15 }
};
// warm: white balance, from cool to warm; shade: lifts (or deepens) the darkest tones; high: holds back the brightest ones
export const LEVELS = ['full', 'light', 'off']; // shown to visitors as Full, Light and Low
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class Pipeline {
  constructor(renderer, scene, sky, { phone = false } = {}) {
    Object.assign(this, { renderer, scene, sky, on: { bloom: true, shafts: true, grade: true, reflections: true, ao: true }, level: 'off', w: 0, h: 0 });
    this.ok = renderer.capabilities.isWebGL2 && !!renderer.extensions.get('EXT_color_buffer_float'); this.phone = phone; this.ownAA = this.ok && !renderer.getContext().getContextAttributes().antialias;
    renderer.info.autoReset = false;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad);
    const M = (fs, u, extra = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...extra }), tx = () => ({ value: null });
    this.mBright = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float th, src;
      void main(){ vec3 c = vec3(0.0); float ws = 0.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0); vec4 q = texture2D(t, vUv + o * px); vec3 s = min(q.rgb, vec3(24.0)); float l = max(s.r, max(s.g, s.b)), w = 1.0 / (1.0 + l); s *= max(smoothstep(th * 1.7, th * 4.0, l), clamp((q.a - 1.0) * 1.6, 0.0, 1.0) * smoothstep(src, src * 2.5, l)); c += s * w; ws += w; }
        gl_FragColor = vec4(c / ws, 1.0); }`, { t: tx(), px: { value: new T.Vector2() }, th: { value: 1 }, src: { value: 0.22 } }); // light sources pass from a low level, everything else only when far brighter than white
    this.mDown = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, vUv).rgb * 4.0; c += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`, { t: tx(), px: { value: new T.Vector2() } });
    this.mUp = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.0); c += texture2D(t, vUv + vec2(-2.0, 0.0) * px).rgb + texture2D(t, vUv + vec2(2.0, 0.0) * px).rgb + texture2D(t, vUv + vec2(0.0, 2.0) * px).rgb + texture2D(t, vUv + vec2(0.0, -2.0) * px).rgb; c += 2.0 * (texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb); gl_FragColor = vec4(c / 12.0, 1.0); }`, { t: tx(), px: { value: new T.Vector2() } }, { blending: T.AdditiveBlending, transparent: true });
    // contact shading: how much of the space just above a surface is taken up by something nearer. Two rings of samples about 0.35 and 1 m out, turned from pixel to pixel, then smoothed
    this.mAO = M(`varying vec2 vUv; uniform highp sampler2D tDepth; uniform mat4 invP; uniform vec2 px; uniform float focal;
      vec3 at(vec2 uv){ vec4 q = invP * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0); return q.xyz / q.w; }
      void main(){ vec3 p = at(vUv); float z = -p.z; if (z > 130.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
        vec3 l = at(vUv - vec2(px.x, 0.0)), r = at(vUv + vec2(px.x, 0.0)), d = at(vUv - vec2(0.0, px.y)), u = at(vUv + vec2(0.0, px.y));
        vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, dy = abs(d.z - p.z) < abs(u.z - p.z) ? p - d : u - p, n = normalize(cross(dx, dy));
        float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, o = 0.0; const int N = 12;
        for (int i = 0; i < N; i++) { float f = (float(i) + 0.5) / float(N), R = mix(0.18, 1.1, f * f), a = a0 + float(i) * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * vec2(px.x / px.y, 1.0) * min(R * focal / z, 0.12);
          vec3 v = at(uv) - p; float m = length(v); o += max(0.0, dot(v / max(m, 1e-3), n) - 0.12) * smoothstep(1.6, 0.5, m); }
        gl_FragColor = vec4(clamp(1.0 - o * 2.1 / float(N), 0.0, 1.0), clamp(z / 130.0, 0.0, 1.0), 0.0, 1.0); }`, { tDepth: tx(), invP: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, focal: { value: 1 } });
    this.mAOb = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec2 c = texture2D(t, vUv).rg; float s = 0.0, w = 0.0; for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 q = texture2D(t, vUv + vec2(float(x), float(y)) * px).rg; float k = exp(-abs(q.g - c.g) * 130.0 * 2.2 / (0.4 + c.g * 8.0)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`, { t: tx(), px: { value: new T.Vector2() } });
    // light shafts: a short march through the sun's own shadow map, so the beams are where the light really passes between crowns and buildings
    this.mVol = M(`#include <packing>
      varying vec2 vUv; uniform highp sampler2D tDepth, tShadow; uniform mat4 invVP, shadowM; uniform vec3 camPos, sunDir, sunCol; uniform float density, reach, mist, baseY; uniform vec3 mistCol; float mv(vec3 p){ return 0.75 + 0.25 * sin(p.x * 0.11 + 1.7 * sin(p.z * 0.07)) * sin(p.z * 0.13 + p.y * 0.4); }
      void main(){ float d = texture2D(tDepth, vUv).x; vec4 q = invVP * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec3 p = q.xyz / q.w, v = p - camPos; float L = min(length(v), reach); v = normalize(v);
        float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), s = 0.0, sm = 0.0; float dl = L / float(N);
        for (int i = 0; i < N; i++) { vec3 x = camPos + v * (float(i) + n) * dl; vec4 c = shadowM * vec4(x, 1.0); c.xyz /= c.w; vec2 e = abs(c.xy - 0.5); float edge = smoothstep(0.5, 0.42, max(e.x, e.y)); float z = unpackRGBAToDepth(texture2D(tShadow, c.xy)); float lit = step(c.z - 0.0012, z) * edge, m = mist * exp(-max(0.0, x.y - baseY) / 2.6) * mv(x); s += lit * (1.0 + 2.2 * m); sm += m; }
        float cs = dot(v, sunDir), g = 0.62, ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * cs, 1.5) * 0.25 + 0.05; float tr = exp(-sm * dl * 0.0055); gl_FragColor = vec4(sunCol * s * dl * density * ph + mistCol * (1.0 - tr), tr); }`,
    { tDepth: tx(), tShadow: tx(), invVP: { value: new T.Matrix4() }, shadowM: { value: null }, camPos: { value: new T.Vector3() }, sunDir: { value: sky.sunDir }, sunCol: { value: sky.sun.color }, density: { value: 0 }, reach: { value: 90 }, mist: { value: 0 }, baseY: { value: 0 }, mistCol: { value: new T.Color() } }, { defines: { N: 16 } }); // mist: a shallow layer near the ground, early and faintly at dusk
    this.mBlur = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec4 c = vec4(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, vUv + vec2(float(x), float(y)) * px * 1.5); gl_FragColor = c / 9.0; }`, { t: tx(), px: { value: new T.Vector2() } });
    // the eye gets used to the light: the picture's mean brightness (of its logarithm) is followed over about a second, and dark places such as woods are opened up a little. Worked out on the graphics card; nothing is read back
    this.mLum = M(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ float s = 0.0; for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i - (i / 3) * 3) - 1.0, float(i / 3) - 1.0); vec3 c = texture2D(t, vUv + o * px).rgb; s += log(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.004, 1.5)); } gl_FragColor = vec4(s / 9.0, 0.0, 0.0, 1.0); }`, { t: tx(), px: { value: new T.Vector2() } });
    this.mAdapt = M(`uniform sampler2D t, was; uniform float k; void main(){ float l = texture2D(t, vec2(0.5), 12.0).r, w = texture2D(was, vec2(0.5)).r; gl_FragColor = vec4(mix(w, l, k), 0.0, 0.0, 1.0); }`, { t: tx(), was: tx(), k: { value: 1 } });
    this.mOut = M(`varying vec2 vUv; uniform sampler2D t, tBloom, tVol, tAO, tEye; uniform vec3 eye; uniform float ao, expo, bloom, vol, sat, con; uniform vec3 lo, hi, tone;
      vec3 rrt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 aces(vec3 c){ const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777)), O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602)); return clamp(O * rrt(I * c), 0.0, 1.0); }
      void main(){ vec3 c = texture2D(t, vUv).rgb; if (ao > 0.0) { vec2 q = texture2D(tAO, vUv).rg; c *= mix(1.0, q.r, ao * (1.0 - smoothstep(0.35, 0.95, q.g))); } vec4 vs = texture2D(tVol, vUv); c = c * (vol > 0.0 ? vs.a : 1.0) + vs.rgb * (vol > 0.0 ? 1.0 : 0.0) + texture2D(tBloom, vUv).rgb * bloom; float open = clamp(pow(eye.x / exp(texture2D(tEye, vec2(0.5)).r), 0.36), eye.y, eye.z); c *= vec3(1.0 + 0.16 * tone.x, 1.0, 1.0 - 0.22 * tone.x); c = aces(c * expo * open / 0.6);
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(0.41666)) - 0.055, step(vec3(0.0031308), c));
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat); c = (c - 0.45) * con + 0.45; c *= mix(lo, hi, smoothstep(0.15, 0.75, l)); { float d = 1.0 - smoothstep(0.0, 0.38, l), b = smoothstep(0.68, 1.0, l); c += c * d * tone.y * 0.9; c = mix(c, 0.68 + (c - 0.68) * 0.72, b * tone.z); }
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`,
    { t: tx(), tBloom: tx(), tVol: tx(), tAO: tx(), tEye: tx(), eye: { value: new T.Vector3(0.2, 1, 1) }, ao: { value: 0 }, expo: { value: 0.8 }, bloom: { value: 0 }, vol: { value: 0 }, sat: { value: 1 }, con: { value: 1 }, lo: { value: new T.Vector3(1, 1, 1) }, hi: { value: new T.Vector3(1, 1, 1) }, tone: { value: new T.Vector3() } });
    this.black = new T.DataTexture(new Uint8Array(4), 1, 1); this.black.needsUpdate = true; this.mirrors = []; this.profile = 'natural'; this.groundY = 0;
  }
  setLevel(l) {
    if (l !== 'off' && !this.ok) l = 'off'; if (l === this.level) return; const was = this.level; this.level = l; const hdr = l !== 'off';
    this.renderer.toneMapping = hdr ? T.NoToneMapping : T.ACESFilmicToneMapping; this.sky.setLinear(hdr);
    if ((was === 'off') !== (l === 'off')) this.scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
    for (const m of this.mirrors) m.use(this.on.reflections && (l === 'full' || l === 'light' && m instanceof Mirror), l === 'full' ? 3 : 6); if (this.mVol.defines.N !== (l === 'full' ? 16 : 7)) { this.mVol.defines.N = l === 'full' ? 16 : 7; this.mVol.needsUpdate = true; }
    this.shadows(l); MT.RELIEF.k.value = l === 'full' ? 1 : 0; if (!hdr) this.free();
  }
  // shadow map: fine enough in Full for single sprays of leaves, coarser below that
  shadows(l) { const sh = this.sky.sun.shadow, n = this.phone ? 1024 : l === 'full' ? 4096 : l === 'light' ? 2048 : 1024; if (sh.mapSize.x === n) return; sh.mapSize.set(n, n); if (sh.map) { sh.map.dispose(); sh.map = null; } }
  free() { for (const k of ['rt', 'vA', 'vB', 'aA', 'aB', 'lum', 'e0', 'e1']) if (this[k]) { this[k].dispose(); this[k] = null; } (this.mips || []).forEach(m => m.dispose()); this.mips = null; this.w = 0; }
  // on high-density screens the scene is drawn at 82% of the screen's pixels each way and scaled up; antialiasing hides the difference
  size() {
    const s = this.renderer.getDrawingBufferSize(new T.Vector2()), k = this.renderer.getPixelRatio() > 1.4 ? 0.82 : 1, w = s.x * k | 0, h = s.y * k | 0; if (w === this.w && h === this.h && this.rt && (this.level !== 'full') === !this.aA) return; this.free(); this.w = w; this.h = h;
    const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, stencilBuffer: false };
    this.rt = new T.WebGLMultisampleRenderTarget(w, h, o); this.rt.samples = 4; this.rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    const vk = this.level === 'full' ? 4 : 6, f = { ...o, depthBuffer: false }, R = (a, b) => new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), f); this.vA = R(w / vk, h / vk); this.vB = R(w / vk, h / vk); if (this.level === 'full') { this.aA = R(w / 2, h / 2); this.aB = R(w / 2, h / 2); } this.mips = [2, 4, 8, 16, 32].map(k => R(w / k, h / k)); this.lum = new T.WebGLRenderTarget(64, 64, { ...f, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true }); this.e0 = R(1, 1); this.e1 = R(1, 1); this.eyeAt = null;
  }
  pass(m, target, clear = false) { this.quad.material = m; this.renderer.setRenderTarget(target); if (clear) this.renderer.clear(); this.renderer.render(this.qs, this.cam); }
  // effects off on a screen buffer without antialiasing: one antialiased 8-bit pass, already tone mapped, copied to the screen
  plain(camera) {
    const r = this.renderer, s = r.getDrawingBufferSize(new T.Vector2()); if (!this.ldr || this.ldr.width !== s.x || this.ldr.height !== s.y) { if (this.ldr) this.ldr.dispose(); this.ldr = new T.WebGLMultisampleRenderTarget(s.x, s.y, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, stencilBuffer: false }); this.ldr.samples = 4; this.ldr.texture.encoding = T.sRGBEncoding; this.mCopy = this.mCopy || new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vUv); }', uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false }); }
    r.setRenderTarget(this.ldr); r.render(this.scene, camera); this.mCopy.uniforms.t.value = this.ldr.texture; const ac = r.autoClear; r.autoClear = false; this.pass(this.mCopy, null); r.autoClear = ac;
  }
  // build every shader in the form this level uses (three.js compiles for the current render target)
  warm(camera) { this.render(camera); const r = this.renderer; r.setRenderTarget(this.level !== 'off' ? this.rt : this.ownAA ? this.ldr : null); r.compile(this.scene, camera); r.setRenderTarget(null); }
  render(camera) {
    viewCrowds(camera); const r = this.renderer; r.info.reset(); { // the sun's shadow map is drawn on every other frame, and at once after a jump or a change of light
      const p = camera.position, d = this.sky.sunDir, k = !this.shP || this.shP.distanceTo(p) > 2.5 || this.shD.distanceTo(d) > 1e-4 || !this.sky.sun.shadow.map; this.shN = (this.shN || 0) + 1; if (k || this.shN % 2 === 0) { r.shadowMap.autoUpdate = true; this.shP = (this.shP || new T.Vector3()).copy(p); this.shD = (this.shD || new T.Vector3()).copy(d); } else r.shadowMap.autoUpdate = false; } if (this.level === 'off' && this.ownAA) { this.plain(camera); return; } if (this.level === 'off') { r.setRenderTarget(null); r.render(this.scene, camera); return; }
    this.size(); const L = this.sky.look, full = this.level === 'full', ac = r.autoClear;
    if (this.on.reflections) { let best = null; for (const m of this.mirrors) { const d = m.wanted(camera); if (d < 1e8 && (!best || d < best[0])) best = [d, m]; } this.reflecting = best && best[1]; for (const m of this.mirrors) if (m instanceof Mirror) m.mesh.material = m.plain; /* no pond may show the picture that is being drawn */ if (best) best[1].update(r, this.scene, camera);
      // ponds whose water stands at the same height share the picture; the rest show plain water for as long as they are not the one being drawn
      const P = best && best[1] instanceof Mirror ? best[1] : null; for (const m of this.mirrors) if (m instanceof Mirror) { const own = m === P || P && Math.abs(m.level - P.level) < 0.1; m.mesh.material = own ? m.mat : m.plain; if (own && m !== P) { for (const k of ['t', 'time', 'light', 'sunDir', 'sunCol']) m.mat.uniforms[k].value = P.mat.uniforms[k].value; m.mat.uniforms.tm.value.copy(P.mat.uniforms.tm.value); } } }
    r.setRenderTarget(this.rt); r.render(this.scene, camera); r.autoClear = false;
    const ao = full && this.on.ao; if (ao) { const u = this.mAO.uniforms; u.tDepth.value = this.rt.depthTexture; u.invP.value.copy(camera.projectionMatrixInverse); u.px.value.set(1 / this.aA.width, 1 / this.aA.height); u.focal.value = camera.projectionMatrix.elements[5] / 2; this.pass(this.mAO, this.aA); this.mAOb.uniforms.t.value = this.aA.texture; this.mAOb.uniforms.px.value.set(1 / this.aA.width, 1 / this.aA.height); this.pass(this.mAOb, this.aB); }
    const shafts = this.on.shafts && (L.vol > 0.01 || this.sky.mist > 0.02) && this.sky.sun.shadow.map;
    if (shafts) { const u = this.mVol.uniforms, sh = this.sky.sun.shadow; u.tDepth.value = this.rt.depthTexture; u.tShadow.value = sh.map.texture; u.shadowM.value = sh.matrix; u.invVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); u.camPos.value.setFromMatrixPosition(camera.matrixWorld); const mist = this.sky.mist; u.density.value = 0.010 * this.sky.sun.intensity * L.vol * PROFILES[this.profile].vol; u.mist.value = mist * 0.72; u.baseY.value = this.groundY; u.mistCol.value.copy(this.sky.fog).multiplyScalar(0.95); this.pass(this.mVol, this.vA); this.mBlur.uniforms.t.value = this.vA.texture; this.mBlur.uniforms.px.value.set(1 / this.vA.width, 1 / this.vA.height); this.pass(this.mBlur, this.vB); }
    if (this.on.bloom) {
      this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.mBright.uniforms.th.value = L.th; this.pass(this.mBright, this.mips[0]);
      for (let i = 1; i < 5; i++) { this.mDown.uniforms.t.value = this.mips[i - 1].texture; this.mDown.uniforms.px.value.set(0.75 / this.mips[i - 1].width, 0.75 / this.mips[i - 1].height); this.pass(this.mDown, this.mips[i]); }
      for (let i = 4; i > 0; i--) { this.mUp.uniforms.t.value = this.mips[i].texture; this.mUp.uniforms.px.value.set(0.5 / this.mips[i].width, 0.5 / this.mips[i].height); this.pass(this.mUp, this.mips[i - 1]); }
    }
    { const p = camera.position, now = performance.now(), jump = !this.eyeAt || this.eyeAt.distanceTo(p) > 25 || now - this.eyeT > 900 || this.eyeH !== this.sky.hour && Math.abs((this.eyeH || 0) - this.sky.hour) > 0.6, dt = (now - (this.eyeT || now)) / 1000; this.eyeAt = (this.eyeAt || new T.Vector3()).copy(p); this.eyeT = now; this.eyeH = this.sky.hour;
      this.mLum.uniforms.t.value = this.rt.texture; this.mLum.uniforms.px.value.set(1 / 192, 1 / 192); this.pass(this.mLum, this.lum); this.mAdapt.uniforms.t.value = this.lum.texture; this.mAdapt.uniforms.was.value = this.e0.texture; this.mAdapt.uniforms.k.value = jump ? 1 : 1 - Math.exp(-dt * 1.8); this.pass(this.mAdapt, this.e1); [this.e0, this.e1] = [this.e1, this.e0]; }
    const u = this.mOut.uniforms, g = this.on.grade, Q = PROFILES[this.profile], mix = (a, k) => a.map(v => 1 + (v - 1) * k); u.t.value = this.rt.texture; u.tEye.value = this.e0.texture; u.eye.value.set(0.13 - 0.055 * L.night, 0.92, 1.9 - 0.3 * L.night); u.tBloom.value = this.on.bloom ? this.mips[0].texture : this.black; u.tAO.value = ao ? this.aB.texture : this.black; u.ao.value = ao ? 0.8 : 0; u.tVol.value = shafts ? this.vB.texture : this.black; u.expo.value = L.expo * (g ? Q.expo : 1); u.bloom.value = this.on.bloom ? L.bloom * Q.bloom : 0; u.vol.value = shafts ? 1 : 0; u.sat.value = g ? Math.min(1.1, L.sat * Q.sat) : 1; u.con.value = g ? 1 + (L.con - 1) * Q.con : 1; u.tone.value.set(...(g ? [Q.warm, Q.shade, Q.high] : [0, 0, 0])); u.lo.value.set(...(g ? mix(L.lo, Q.tint).map((v, i) => v * Q.lo[i]) : [1, 1, 1])); u.hi.value.set(...(g ? mix(L.hi, Q.tint).map((v, i) => v * Q.hi[i]) : [1, 1, 1]));
    this.pass(this.mOut, null); r.autoClear = ac;
  }
}

// A planar reflection for one level sheet of water. Drawn at a third of the screen, only while the water is near and in view;
// small props are left out of the reflection.
export class Mirror {
  constructor(mesh, level, sky, hide = [], hooks = {}) {
    this.hooks = hooks; // hooks.clear(camera, x, z, y): is anything in the way? hooks.lo(on): simple trees while the reflection is drawn
    Object.assign(this, { mesh, level, hide, plain: mesh.material, cam: new T.PerspectiveCamera(), tm: new T.Matrix4(), fr: new T.Frustum(), rt: null }); mesh.geometry.computeBoundingSphere(); this.sphere = mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
    this.mat = new T.ShaderMaterial({ fog: true, toneMapped: false, transparent: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { t: { value: null }, tm: { value: new T.Matrix4() }, time: { value: 0 }, deep: { value: new T.Color('#10201a') }, sunDir: { value: new T.Vector3() }, sunCol: { value: new T.Color(0, 0, 0) }, light: { value: 1 } }]),
      vertexShader: 'varying vec4 vR; varying vec3 vW; uniform mat4 tm;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vR = tm * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `varying vec4 vR; varying vec3 vW; uniform sampler2D t; uniform float time, light; uniform vec3 deep, sunDir, sunCol;
#include <fog_pars_fragment>
      void main(){ vec2 p = vW.xz; float dist = length(cameraPosition - vW), fine = 1.0 - smoothstep(8.0, 40.0, dist); vec3 n = vec3(0.0); n.xz = 0.009 * vec2(sin(p.x * 2.1 + time * 1.1) + sin(p.x * 3.7 + p.y * 2.9 - time * 1.6), sin(p.y * 2.4 - time * 0.9) + sin(p.y * 4.3 - p.x * 2.2 + time * 1.4));
        n.xz += fine * 0.006 * vec2(sin(p.x * 11.0 + p.y * 7.0 + time * 2.3) + sin(p.x * 17.0 - p.y * 13.0 - time * 3.1), sin(p.y * 12.0 - p.x * 5.0 - time * 2.0) + sin(p.y * 19.0 + p.x * 11.0 + time * 2.7)) * (0.5 + 0.5 * sin(p.x * 0.31 + time * 0.13) * sin(p.y * 0.27 - time * 0.11)); // breaths of wind: ruffled here, smooth there
        n.y = 1.0; n = normalize(n); vec3 v = normalize(cameraPosition - vW);
        float f = 0.03 + 0.97 * pow(1.0 - max(dot(v, n), 0.0), 5.0); vec2 uv = vR.xy / vR.w + n.xz * 0.45; float b = 0.0016 + 0.0030 * (1.0 - fine); // the surface is not a perfect mirror: the picture is drawn out a little up and down
        vec3 r = vec3(0.0); for (int i = -2; i <= 2; i++) r += texture2D(t, clamp(uv + vec2(0.35, 1.0) * b * float(i), 0.002, 0.998)).rgb; r *= 0.2; vec3 c = mix(deep * light, r * 0.92, clamp(f * 1.15 + 0.05, 0.0, 1.0));
        vec3 h = normalize(v + sunDir); c += sunCol * pow(max(dot(n, h), 0.0), 900.0) * 1.6; // glints of the sun
        gl_FragColor = vec4(c, clamp(0.5 + f * 1.8, 0.0, 1.0)); // one can see a little way down when looking steeply into it
#include <fog_fragment>
      }` }); this.sky = sky;
  }
  use(on, div = 3) { this.div = div; this.mesh.material = on ? this.mat : this.plain; if (!on && this.rt) { this.rt.dispose(); this.rt = null; } }
  wanted(camera) { const p = camera.position; if (p.y < this.level + 0.1) return 1e9; let d = p.distanceTo(this.sphere.center) - this.sphere.radius; if (d > 75) return 1e9; if (d < 30) { d = 1e9; for (let i = 0, a = this.mesh.geometry.attributes.position; i < a.count; i++) d = Math.min(d, Math.hypot(a.getX(i) - p.x, a.getZ(i) - p.z)); } this.fr.setFromProjectionMatrix(this.tm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!this.fr.intersectsSphere(this.sphere)) return 1e9; const c = this.sphere.center, R = this.sphere.radius * 0.6; return d < 4 || !this.hooks.clear || [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].some(([a, b]) => this.hooks.clear(p, c.x + a, this.level, c.z + b)) ? Math.max(0, d) : 1e9; }
  update(r, scene, camera) {
    const s = r.getDrawingBufferSize(new T.Vector2()), w = Math.max(64, s.x / this.div | 0), h = Math.max(64, s.y / this.div | 0); this.mat.uniforms.time.value = performance.now() / 1000; const eye = camera.position; if (this.rt && this.rt.width === w && this.from && this.from.distanceTo(eye) < 1.2 && (this.turn = (this.turn || 0) + 1) % (this.div > 3 ? 3 : 2)) return; this.from = eye.clone(); /* renewed every other frame (Light: every third, and a smaller picture); between times the last one is laid on with the matrix it was drawn with */ if (!this.rt || this.rt.width !== w || this.rt.height !== h) { if (this.rt) this.rt.dispose(); this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); }
    const c = this.cam, y = this.level, pos = new T.Vector3().setFromMatrixPosition(camera.matrixWorld), dir = new T.Vector3(); camera.getWorldDirection(dir); const up = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    c.position.set(pos.x, 2 * y - pos.y, pos.z); c.up.set(up.x, -up.y, up.z).negate(); c.up.set(-up.x, up.y, -up.z); c.lookAt(pos.x + dir.x, 2 * y - pos.y - dir.y, pos.z + dir.z); c.near = camera.near; c.far = camera.far; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(camera.projectionMatrix);
    const tm = this.mat.uniforms.tm.value; tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // clip everything below the water (oblique near plane)
    const pl = new T.Plane(new T.Vector3(0, 1, 0), -y + 0.02).applyMatrix4(c.matrixWorldInverse), P = c.projectionMatrix, e = P.elements, cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = new T.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    const seen = this.hide.map(o => o.visible); this.hide.forEach(o => { o.visible = false; }); this.mesh.visible = false; if (this.hooks.lo) this.hooks.lo(true); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.shadowMap.autoUpdate = au; if (this.hooks.lo) this.hooks.lo(false); this.mesh.visible = true; this.hide.forEach((o, i) => { o.visible = seen[i]; });
    this.mat.uniforms.t.value = this.rt.texture; this.mat.uniforms.time.value = performance.now() / 1000; this.mat.uniforms.light.value = 1 - 0.85 * this.sky.look.night; this.mat.uniforms.sunDir.value.copy(this.sky.sunDir); this.mat.uniforms.sunCol.value.copy(this.sky.sun.color).multiplyScalar(this.sky.sun.intensity);
  }
}

// Reflections in large panes of glass. Every big glazed front on campus is a candidate; only the one that matters most is drawn, and only while the
// visitor is near and in front of it. The picture is a third of the screen's size close by and a fifth further off, with simple trees and without small props.
// Nothing reflects inside a reflection. Everything behind the glass is clipped away.
export class WallMirror {
  constructor(planes, hide, hooks) { Object.assign(this, { planes, hide, hooks, cam: new T.PerspectiveCamera(), rts: {}, now: null, fade: 0 }); this.on = false; }
  use(on) { this.on = on; if (!on) { MT.MIRROR.uMirOn.value = 0; for (const k in this.rts) this.rts[k].dispose(); this.rts = {}; this.now = this.drawn = null; MT.MIRROR.uMirT.value = null; } }
  wanted(camera) {
    MT.MIRROR.uMirOn.value = 0; if (!this.on) return 1e9; const p = camera.position, dir = camera.getWorldDirection(this._d || (this._d = new T.Vector3())); let best = null;
    for (const w of this.planes) { const o = p.x * w.nx + p.z * w.nz - w.d; if (o < 0.6 || o > 46 || p.y > w.y1 + 22) continue; const t = Math.min(w.L, Math.max(0, (p.x - w.x) * w.ux + (p.z - w.z) * w.uz)), dx = w.x + w.ux * t - p.x, dz = w.z + w.uz * t - p.z, D = Math.hypot(dx, dz); if (D > 46) continue;
      // some of the wall must be in front of the camera
      let seen = 0; for (let k = 0; k <= 4; k++) { const vx = w.x + w.ux * w.L * k / 4 - p.x, vz = w.z + w.uz * w.L * k / 4 - p.z, vy = (w.y0 + w.y1) / 2 - p.y, l = Math.hypot(vx, vy, vz); if ((vx * dir.x + vy * dir.y + vz * dir.z) / l > 0.62) seen++; } if (!seen) continue;
      const face = o / Math.max(D, 0.1), score = D * (1.4 - Math.min(1, w.L * seen / 60)) - (w === this.now ? 5 : 0) + (w.big ? 0 : 6) + (1 - face) * 4; if (!best || score < best.s) best = { s: score, w, D }; }
    if (!best) { this.now = null; return 1e9; } if (this.hooks.clear && !this.hooks.clear(p, best.w)) { this.now = null; return 1e9; } this.now = best.w; this.D = best.D; return Math.max(3, best.s) + 6; // a pond at one's feet comes first
  }
  update(r, scene, camera) {
    // the picture is renewed every other frame; between times the last one is laid on with the matrix it was drawn with, so it stays in place
    const cp0 = camera.position; if (this.drawn === this.now && MT.MIRROR.uMirT.value && this.at && this.at.distanceTo(cp0) < 1.2 && this.odd) { this.odd = false; MT.MIRROR.uMirOn.value = Math.min(1, (46 - this.D) / 8); return; } this.odd = true; this.drawn = this.now; this.at = cp0.clone();
    const w = this.now, near = this.D < 20, key = near ? 'a' : 'b', s = r.getDrawingBufferSize(new T.Vector2()), k = near ? 3 : 5, W = Math.max(64, s.x / k | 0), H = Math.max(64, s.y / k | 0); let rt = this.rts[key]; if (!rt || rt.width !== W || rt.height !== H) { if (rt) rt.dispose(); rt = this.rts[key] = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); }
    const c = this.cam, n = new T.Vector3(w.nx, 0, w.nz), pos = new T.Vector3().setFromMatrixPosition(camera.matrixWorld), dir = camera.getWorldDirection(new T.Vector3()), up = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), o = pos.dot(n) - w.d;
    c.position.copy(pos).addScaledVector(n, -2 * o); dir.reflect(n); c.up.copy(up.reflect(n)); c.lookAt(c.position.clone().add(dir)); c.near = camera.near; c.far = 280; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(camera.projectionMatrix);
    MT.MIRROR.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); MT.MIRROR.uMirP.value.set(w.nx, 0, w.nz, w.d);
    const pl = new T.Plane(n, -w.d - 0.25).applyMatrix4(c.matrixWorldInverse), e = c.projectionMatrix.elements, cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = new T.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    const seen = this.hide.map(h => h.visible); this.hide.forEach(h => { h.visible = false; }); this.hooks.lo(true); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; MT.RELIEF.k.value = 0; MT.MIRROR.uMirOn.value = 0; MT.MIRROR.uMirT.value = null; r.setRenderTarget(rt); r.clear(); r.render(scene, c); r.shadowMap.autoUpdate = au; MT.RELIEF.k.value = 1; this.hooks.lo(false); this.hide.forEach((h, i) => { h.visible = seen[i]; });
    MT.MIRROR.uMirT.value = rt.texture; MT.MIRROR.uMirOn.value = Math.min(1, (46 - this.D) / 8);
  }
}

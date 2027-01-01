// Sky, sun and image-based light for any time of day.
// Dusk switches on lamps and some windows; which windows are lit is illustrative.
import { T } from './util.js';
import * as MT from './materials.js';

const D = Math.PI / 180;
// The sun follows its real path over Egham (51.4256 N, 0.5630 W) on 10 September, British Summer Time: the leaves are still on and the autumn term is near.
// Colours, brightness and haze are set by hand for a row of sun heights and blended between them; they are a tuned look, not a physical simulation.
const LAT = 51.4256 * D, LON = -0.563, DAY = 253;
export function sunAt(hour) { // clock time to [azimuth, elevation] in degrees; accurate to about half a degree
  const g = 2 * Math.PI / 365 * (DAY - 1 + (hour - 13) / 24), eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)), dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = ((hour - 1) * 60 + eq + 4 * LON) / 4 - 180, H = ha * D, el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT)); return [((az / D + 180) % 360 + 360) % 360, el / D];
}
// one row per height of the sun. sunI: direct light; anti: the horizon opposite the sun; the last block feeds the rendering pipeline (render.js)
const ROWS = [
  { e: -13, sun: '#9db4e6', sunI: 0.36, sky: '#7488b8', ground: '#2e3038', hemiI: 0.36, top: '#0c1736', mid: '#243a63', low: '#6d6a80', anti: '#39425f', fogD: 0.0011, expo: 1.0, c0: '#4c577a', c1: '#1f2944', night: 1, belt: '#15181c', th: 0.42, bloom: 0.14, vol: 0, sat: 0.92, con: 1.03, lo: [0.96, 0.99, 1.05], hi: [1.03, 1.0, 0.96] },
  { e: -7, sun: '#a9b6e0', sunI: 0.16, sky: '#7f90c4', ground: '#34343e', hemiI: 0.46, top: '#152650', mid: '#3d5388', low: '#a8809a', anti: '#4c5880', fogD: 0.0011, expo: 1.0, c0: '#64668a', c1: '#2c3456', night: 0.9, belt: '#1c1f26', th: 0.5, bloom: 0.12, vol: 0, sat: 0.9, con: 1.03, lo: [0.96, 0.98, 1.05], hi: [1.03, 1.0, 0.96] },
  { e: -2.5, sun: '#ff9a68', sunI: 0.0, sky: '#a3a8d2', ground: '#50464a', hemiI: 0.5, top: '#27437f', mid: '#7f86b0', low: '#f0a184', anti: '#8283a8', fogD: 0.001, expo: 0.95, c0: '#d59a96', c1: '#5a587c', night: 0.62, belt: '#39363a', th: 0.75, bloom: 0.09, vol: 0.05, sat: 1.05, con: 1.03, lo: [0.97, 0.98, 1.04], hi: [1.03, 1.0, 0.95] },
  { e: 1.5, sun: '#ff9358', sunI: 1.0, sky: '#bcb7d8', ground: '#66544a', hemiI: 0.44, top: '#335291', mid: '#b29aa6', low: '#ffb478', anti: '#b9a3b4', fogD: 0.00095, expo: 0.88, c0: '#ffc79c', c1: '#80708f', night: 0.4, belt: '#5a4c40', th: 0.95, bloom: 0.08, vol: 0.32, sat: 1.06, con: 1.04, lo: [0.98, 0.98, 1.03], hi: [1.03, 1.0, 0.95] },
  { e: 9, sun: '#ffb277', sunI: 2.0, sky: '#c2c0dc', ground: '#6a5a4a', hemiI: 0.4, top: '#3a5a96', mid: '#b9a5a8', low: '#ffc68c', anti: '#bdb6c6', fogD: 0.0009, expo: 0.84, c0: '#ffd9b4', c1: '#8d7f9a', night: 0.12, belt: '#6a5c48', th: 1.0, bloom: 0.075, vol: 0.34, sat: 1.06, con: 1.04, lo: [0.98, 0.98, 1.03], hi: [1.03, 1.0, 0.95] },
  { e: 22, sun: '#ffdcae', sunI: 2.1, sky: '#cad4ee', ground: '#746a52', hemiI: 0.47, top: '#2f60a6', mid: '#8fabcf', low: '#dcd9d2', anti: '#c4d0df', fogD: 0.0007, expo: 0.81, c0: '#fff3e2', c1: '#9aa3bb', night: 0, belt: '#64634a', th: 1.15, bloom: 0.055, vol: 0.2, sat: 1.05, con: 1.045, lo: [0.985, 0.99, 1.02], hi: [1.02, 1.0, 0.97] },
  { e: 38, sun: '#fff0d9', sunI: 2.05, sky: '#cfe0f6', ground: '#7a7458', hemiI: 0.52, top: '#2a62ad', mid: '#78a9dc', low: '#cbdcea', anti: '#cbdcea', fogD: 0.00062, expo: 0.80, c0: '#ffffff', c1: '#9fb0c6', night: 0, belt: '#5f6a4a', th: 1.25, bloom: 0.045, vol: 0.13, sat: 1.05, con: 1.045, lo: [0.985, 0.995, 1.02], hi: [1.015, 1.0, 0.975] }
].map(r => { const o = { ...r }; for (const k of ['sun', 'sky', 'ground', 'top', 'mid', 'low', 'anti', 'c0', 'c1', 'belt']) o[k] = new T.Color(r[k]).convertSRGBToLinear(); return o; });
function row(e) { // blended look for a height of the sun
  if (e <= ROWS[0].e) return ROWS[0]; const n = ROWS.length; if (e >= ROWS[n - 1].e) return ROWS[n - 1]; let i = 0; while (ROWS[i + 1].e < e) i++; const a = ROWS[i], b = ROWS[i + 1], u = (e - a.e) / (b.e - a.e), t = u * u * (3 - 2 * u), o = {};
  for (const k in a) o[k] = a[k].isColor ? a[k].clone().lerp(b[k], t) : Array.isArray(a[k]) ? a[k].map((v, j) => v + (b[k][j] - v) * t) : a[k] + (b[k] - a[k]) * t; return o;
}
export const PRESETS = { morning: 8, midday: 12.75, afternoon: 14.25, golden: 18.35, sunset: 19.15, dusk: 20, night: 22, day: 14.25, evening: 22 };
export const TIMES = ['morning', 'midday', 'afternoon', 'golden', 'sunset', 'dusk', 'night'];
// three.js r128 mixes fog in after tone mapping, so the fog must be the horizon colour as displayed: the same curve, worked out here
function displayed(c, exposure) {
  const v = [c.r, c.g, c.b].map(x => x * exposure / 0.6), m = (M, a) => M.map(r => r[0] * a[0] + r[1] * a[1] + r[2] * a[2]);
  let a = m([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]], v); a = a.map(x => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.4329510) + 0.238081));
  a = m([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], a).map(x => Math.min(1, Math.max(0, x))); return new T.Color(...a).convertLinearToSRGB();
}

export function buildSky(renderer, scene, { phone = false } = {}) {
  const U = { sunDir: { value: new T.Vector3(0, 1, 0) }, top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, anti: { value: new T.Color() }, c0: { value: new T.Color() }, c1: { value: new T.Color() }, time: { value: 0 }, clouds: { value: 1 }, night: { value: 0 } };
  const mk = u => new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u, defines: { OCT: phone ? 4 : 5 },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 sunDir, top, mid, low, anti, c0, c1; uniform float time, clouds, night; varying vec3 vP;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < OCT; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vP); float h = d.y;
        vec2 az = normalize(d.xz + 1e-5), sz = normalize(sunDir.xz + 1e-5); vec3 hz = mix(anti, low, smoothstep(-0.7, 0.9, dot(az, sz)));
        vec3 c = mix(hz, mid, smoothstep(-0.02, 0.22, h)); c = mix(c, top, smoothstep(0.12, 0.85, h));
        float sd = max(dot(d, sunDir), 0.0), lit = 1.0 - night * 0.85;
        c += vec3(1.0, 0.86, 0.66) * (pow(sd, 1400.0) * 9.0 + pow(sd, 90.0) * 0.22 + pow(sd, 7.0) * 0.12) * lit;
        if (night > 0.6 && h > 0.05) { vec2 g = d.xz / (h + 0.25) * 80.0; float s = h21(floor(g)); c += step(0.988, s) * smoothstep(0.2, 0.02, length(fract(g) - 0.5)) * 0.6 * smoothstep(0.05, 0.4, h); }
        if (h > 0.015 && clouds > 0.5) {
          vec2 uv = d.xz / (h + 0.16) * 1.15 + vec2(time * 0.003, time * 0.0015);
          float n = fbm(uv), big = n2(uv * 0.45 + 7.0), den = n + (big - 0.5) * 0.32, cov = smoothstep(0.54, 0.70, den) * smoothstep(0.015, 0.14, h);
          // shade each cloud by the density a little way towards the sun: bright edges, grey-blue bases
          float s = fbm(uv + normalize(sunDir.xz + 1e-4) * 0.11), sh = clamp(0.62 + (den - s - (big - 0.5) * 0.32) * 2.6 - smoothstep(0.62, 0.95, den) * 0.35, 0.0, 1.0);
          c = mix(c, mix(c1, c0, sh) + pow(sd, 10.0) * 0.25 * lit, cov * 0.93);
        }
        c = mix(c, hz, 0.55 * smoothstep(0.09, 0.0, h));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
  });
  const sky = new T.Mesh(new T.SphereGeometry(1800, 32, 16), mk(U)); sky.frustumCulled = false; sky.renderOrder = 5; sky.name = 'sky'; scene.add(sky); // drawn last among the solid things, so hidden sky costs nothing
  scene.fog = new T.FogExp2('#c3d3df', 0.0006);
  const hemi = new T.HemisphereLight('#fff', '#666', 0.4), sun = new T.DirectionalLight('#fff', 2); sun.castShadow = true; scene.add(hemi, sun, sun.target);
  const sunDir = U.sunDir.value, envs = {}; let PM = null;
  // image-based light for reflections: the same sky over a ground disc, prefiltered once per setting
  function environment(name, M) {
    if (envs[name]) { const t = envs[name]; delete envs[name]; envs[name] = t; return t.texture; } // last used, last dropped
    const old = Object.keys(envs); if (old.length > 7) { envs[old[0]].dispose(); delete envs[old[0]]; }
    const s = new T.Scene(), u = T.UniformsUtils.clone(U); u.clouds.value = 0; const a = new T.Mesh(new T.SphereGeometry(100, 32, 16), mk(u)); s.add(a);
    const gc = M.belt.clone().convertLinearToSRGB(), g = new T.Mesh(new T.CircleGeometry(100, 32), new T.MeshBasicMaterial({ color: gc })); g.rotation.x = -Math.PI / 2; g.position.y = -2; s.add(g);
    // a low belt of trees round the horizon, so that windows reflect more than bare sky
    const belt = new T.Mesh(new T.CylinderGeometry(90, 90, 16, 48, 1, true), new T.MeshBasicMaterial({ color: gc.clone().multiplyScalar(0.55), side: T.BackSide })), bp = belt.geometry.attributes.position; for (let i = 0; i < bp.count; i++) if (bp.getY(i) > 0) bp.setY(i, 5 + 6 * Math.abs(Math.sin(i * 2.3)) + 3 * Math.sin(i * 0.7)); s.add(belt);
    const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; PM = PM || new T.PMREMGenerator(renderer); /* kept: making it anew each time builds its shaders again */ envs[name] = PM.fromScene(s, 0.04); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); renderer.toneMapping = tm; return envs[name].texture;
  }
  let hour = null, now = null, linear = false, elev = 0, azim = 0; const listeners = [], MOON = [236, 34];
  // drawing straight to the screen, fog is mixed in after tone mapping; in the HDR pipeline it is mixed in before
  const fogColour = () => { const M = now, f = U.low.value.clone().lerp(U.anti.value, 0.45); scene.fog.density = M.fogD * (linear ? 0.62 : 1); if (linear) scene.fog.color.copy(f).lerp(U.mid.value, 0.05); else scene.fog.color.copy(displayed(f, M.expo)); };
  const aim = (v, az, el) => v.set(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D)).normalize();
  function setHour(h, { env = true } = {}) {
    h = ((h % 24) + 24) % 24; const M = row((([azim, elev] = sunAt(h)), elev)), before = now ? now.night : -1; hour = h; now = M;
    // the light comes from the sun until it is well down, then from the moon; both are at nothing when they change over. The moon's place is fixed and invented
    if (elev > -4.5) aim(sunDir, azim, Math.max(elev, 1.2)); else aim(sunDir, ...MOON);
    for (const k of ['top', 'mid', 'low', 'anti', 'c0', 'c1']) U[k].value.copy(M[k]).multiplyScalar(1.12 / M.expo); U.night.value = M.night;
    const cut = elev > -4.5 ? Math.min(1, Math.max(0, (elev + 1.2) / 2.4)) : Math.min(1, (-4.5 - elev) / 1.5);
    sun.color.copy(M.sun).convertLinearToSRGB(); sun.intensity = M.sunI * cut; hemi.color.copy(M.sky).convertLinearToSRGB(); hemi.groundColor.copy(M.ground).convertLinearToSRGB(); hemi.intensity = M.hemiI;
    fogColour(); renderer.toneMappingExposure = M.expo; if (env || !scene.environment) scene.environment = environment(elev < -10 ? 'night' : [Math.round(elev < 12 ? elev / 3 : 4 + (elev - 12) / 7), Math.round(sunDir.x * 2), Math.round(sunDir.z * 2)].join(), M);
    MT.NIGHT.value = M.night; if (Math.abs(before - M.night) > 0.002 || before < 0) for (const f of listeners) f(M.night);
  }
  // pass from one time of day to another in about three seconds, forwards round the clock; the light in reflections is worked out again twice on the way and once at the end
  let glide = null; const go = (name, secs = 3) => { const to = PRESETS[name]; if (to === undefined) return; if (hour === null || !secs) { glide = null; setHour(to); return; } glide = { from: hour, len: ((to - hour) % 24 + 24) % 24, t: 0, secs, env: 0 }; };
  function step(dt) { if (!glide) return; const g = glide; g.t = Math.min(1, g.t + Math.min(dt, 0.06) / g.secs); const e = g.t * g.t * (3 - 2 * g.t), q = Math.floor(e * 3); setHour(g.from + g.len * e, { env: q > g.env || g.t >= 1 }); g.env = q; if (g.t >= 1) glide = null; }
  const set = name => { if (PRESETS[name] !== undefined) setHour(PRESETS[name]); };
  return { sky, sun, hemi, sunDir, set, setHour, get hour() { return hour; }, get elevation() { return elev; }, get azimuth() { return azim; }, get look() { return now; }, get fog() { return scene.fog.color; }, get mist() { const f = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; return hour === null ? 0 : f(5.5, 7, hour) * (1 - f(8.6, 10.5, hour)) + 0.3 * f(18.6, 19.6, hour) * (1 - f(20.5, 21.5, hour)); }, get mode() { return hour < 4.5 || hour >= 21 ? 'night' : hour < 10.5 ? 'morning' : hour < 13.5 ? 'midday' : hour < 17.4 ? 'afternoon' : hour < 18.8 ? 'golden' : hour < 19.55 ? 'sunset' : 'dusk'; }, go, step, get gliding() { return !!glide; }, setLinear: v => { linear = v; if (now) fogColour(); }, onChange: f => { listeners.push(f); if (now) f(now.night); }, tick: t => { U.time.value = t; } };
}

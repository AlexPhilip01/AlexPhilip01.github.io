// Sky, sun and image-based light, with three settings: day (default), sunset and evening.
// Evening switches on lamps and some windows; which windows are lit is illustrative.
import { T } from './util.js';
import * as MT from './materials.js';

const D = Math.PI / 180;
const MODES = {
  // clear early afternoon with fair-weather cloud, sun in the south-south-west
  day: { az: 212, el: 41, sun: '#fff0d9', sunI: 2.05, sky: '#cfe0f6', ground: '#7a7458', hemiI: 0.52, top: '#2a62ad', mid: '#78a9dc', low: '#cbdcea', fog: '#c3d3df', fogD: 0.00062, expo: 0.80, envK: 1, cloud: ['#ffffff', '#9fb0c6'], night: 0 },
  sunset: { az: 262, el: 9, sun: '#ffb277', sunI: 2.0, sky: '#c2c0dc', ground: '#6a5a4a', hemiI: 0.4, top: '#3a5a96', mid: '#c0a39f', low: '#ffc68c', fog: '#dcb79a', fogD: 0.0009, expo: 0.84, envK: 1, cloud: ['#ffd9b4', '#8d7f9a'], night: 0.35 },
  evening: { az: 236, el: 34, sun: '#9db4e6', sunI: 0.42, sky: '#7488b8', ground: '#2e3038', hemiI: 0.42, top: '#0c1736', mid: '#243a63', low: '#6d6a80', fog: '#3d4660', fogD: 0.0011, expo: 1.0, envK: 1, cloud: ['#4c577a', '#1f2944'], night: 1 }
};
// three.js r128 mixes fog in after tone mapping, so the fog must be the horizon colour as displayed: the same curve, worked out here
function displayed(c, exposure) {
  const v = [c.r, c.g, c.b].map(x => x * exposure / 0.6), m = (M, a) => M.map(r => r[0] * a[0] + r[1] * a[1] + r[2] * a[2]);
  let a = m([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]], v); a = a.map(x => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.4329510) + 0.238081));
  a = m([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], a).map(x => Math.min(1, Math.max(0, x))); return new T.Color(...a).convertLinearToSRGB();
}
export const TIMES = Object.keys(MODES);

export function buildSky(renderer, scene, { phone = false } = {}) {
  const U = { sunDir: { value: new T.Vector3(0, 1, 0) }, top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, c0: { value: new T.Color() }, c1: { value: new T.Color() }, time: { value: 0 }, clouds: { value: 1 }, night: { value: 0 } };
  const mk = u => new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u, defines: { OCT: phone ? 4 : 5 },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 sunDir, top, mid, low, c0, c1; uniform float time, clouds, night; varying vec3 vP;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < OCT; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vP); float h = d.y;
        vec3 c = mix(low, mid, smoothstep(-0.02, 0.22, h)); c = mix(c, top, smoothstep(0.12, 0.85, h));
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
        c = mix(c, low, 0.55 * smoothstep(0.09, 0.0, h));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
  });
  const sky = new T.Mesh(new T.SphereGeometry(1800, 32, 16), mk(U)); sky.frustumCulled = false; sky.renderOrder = 5; sky.name = 'sky'; scene.add(sky); // drawn last among the solid things, so hidden sky costs nothing
  scene.fog = new T.FogExp2('#c3d3df', 0.0006);
  const hemi = new T.HemisphereLight('#fff', '#666', 0.4), sun = new T.DirectionalLight('#fff', 2); sun.castShadow = true; scene.add(hemi, sun, sun.target);
  const sunDir = U.sunDir.value, envs = {};
  // image-based light for reflections: the same sky over a ground disc, prefiltered once per setting
  function environment(name, M) {
    if (envs[name]) return envs[name];
    const s = new T.Scene(), u = T.UniformsUtils.clone(U); u.clouds.value = 0; const a = new T.Mesh(new T.SphereGeometry(100, 32, 16), mk(u)); s.add(a);
    const gc = new T.Color(name === 'evening' ? '#15181c' : name === 'sunset' ? '#6a5c48' : '#5f6a4a'), g = new T.Mesh(new T.CircleGeometry(100, 32), new T.MeshBasicMaterial({ color: gc })); g.rotation.x = -Math.PI / 2; g.position.y = -2; s.add(g);
    // a low belt of trees round the horizon, so that windows reflect more than bare sky
    const belt = new T.Mesh(new T.CylinderGeometry(90, 90, 16, 48, 1, true), new T.MeshBasicMaterial({ color: gc.clone().multiplyScalar(0.55), side: T.BackSide })), bp = belt.geometry.attributes.position; for (let i = 0; i < bp.count; i++) if (bp.getY(i) > 0) bp.setY(i, 5 + 6 * Math.abs(Math.sin(i * 2.3)) + 3 * Math.sin(i * 0.7)); s.add(belt);
    const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const pm = new T.PMREMGenerator(renderer); envs[name] = pm.fromScene(s, 0.04).texture; pm.dispose(); renderer.toneMapping = tm; return envs[name];
  }
  let current = null, linear = false; const listeners = [];
  // drawing straight to the screen, fog is mixed in after tone mapping; in the HDR pipeline it is mixed in before
  const fogColour = () => { const M = MODES[current]; scene.fog.density = M.fogD * (linear ? 0.62 : 1); if (linear) scene.fog.color.copy(U.low.value).lerp(U.mid.value, 0.05); else scene.fog.color.copy(displayed(U.low.value, M.expo)); };
  function set(name) {
    const M = MODES[name]; if (!M) return; current = name;
    sunDir.set(Math.sin(M.az * D) * Math.cos(M.el * D), Math.sin(M.el * D), -Math.cos(M.az * D) * Math.cos(M.el * D)).normalize();
    U.top.value.set(M.top).convertSRGBToLinear(); U.mid.value.set(M.mid).convertSRGBToLinear(); U.low.value.set(M.low).convertSRGBToLinear(); U.c0.value.set(M.cloud[0]).convertSRGBToLinear(); U.c1.value.set(M.cloud[1]).convertSRGBToLinear(); U.night.value = M.night;
    for (const k of ['top', 'mid', 'low', 'c0', 'c1']) U[k].value.multiplyScalar(1.12 / M.expo);
    sun.color.set(M.sun); sun.intensity = M.sunI; hemi.color.set(M.sky); hemi.groundColor.set(M.ground); hemi.intensity = M.hemiI;
    fogColour();  renderer.toneMappingExposure = M.expo;
    scene.environment = environment(name, M); MT.NIGHT.value = M.night; for (const f of listeners) f(M.night, name);
  }
  return { sky, sun, hemi, sunDir, set, get mode() { return current; }, setLinear: v => { linear = v; if (current) fogColour(); }, onChange: f => { listeners.push(f); if (current) f(MODES[current].night, current); }, tick: t => { U.time.value = t; } };
}

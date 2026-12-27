/* ShipVehicle: vessels on the river, for three.js r128.
 * Everything here is marine: lofted hulls (models/ship-*.glb), hull / deck / glass finishes, buoyancy, rudder steering, bow wave and wake.
 * Nothing is shared with the road vehicles (see drive-bus.js), and a ship can only ever be on the water. */
(function () {
  'use strict';
  const T = window.THREE; if (!T) return;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (k, dt) => 1 - Math.exp(-k * dt), WATER = 0.05;

  const plainNum = a => { const r = a.array || a.data.array; return !a.normalized ? 1 : r instanceof Uint16Array ? 65535 : r instanceof Int16Array ? 32767 : r instanceof Uint8Array ? 255 : r instanceof Int8Array ? 127 : 1; }; // packed numbers back to plain ones

  // ---------------------------------------------------------------- marine finishes
  const HULL = `{ float y = vLp.y, wob = vn(vec2(vLp.z * 1.3 + uTime * .5, uTime * .35)) * .12;
      vec2 pl = vec2(vLp.z / 1.7, y / .62); vec2 e = abs(fract(pl) - .5); float seam = max(smoothstep(.482, .497, e.x), smoothstep(.46, .49, e.y) * .7) * gz; diffuseColor.rgb *= 1. - .22 * seam; sfN.y -= smoothstep(.46, .49, e.y) * .12 * gz;
      sfN += (vec3(vn(vLp.zy * 1.6), vn(vLp.zy * 1.6 + 9.), vn(vLp.zy * 1.6 + 5.)) - .5) * .05;                                      // plates are never quite flat
      float run = smoothstep(.62, .95, vn(vec2(vLp.z * 5.5, y * .55 + 3.))) * smoothstep(-.2, 1.2, y) * .5, chip = smoothstep(.8, .92, vn(vLp.zy * vec2(7., 9.))) * smoothstep(.9, .2, y);
      float rust = clamp(run * .55 + chip * .5, 0., .75) * uWear; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .05, .02), rust); sfR = mix(sfR, .9, rust);
      float slime = smoothstep(.34, .02, y + wob * .5) * (.45 + .55 * vn(vec2(vLp.z * 9., y * 3.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .03, .012), slime * .7);
      float wet = smoothstep(.36, .12, y - wob); diffuseColor.rgb *= 1. - .45 * wet; sfR = mix(sfR, .07, wet * .9);                 // the band the river keeps wet
      sfN += (vec3(vn(vLp.zy * 6. + uTime * .6), 0., vn(vLp.zy * 6. + 4. - uTime * .5)) - .5) * .25 * wet * gz; }`;
  const DECK = `{ float p = vLp.x * 7.5, ed = abs(fract(p) - .5), id = floor(p); float gap = smoothstep(.44, .49, ed) * gz; diffuseColor.rgb *= (.8 + .4 * h21(vec2(id, floor(vLp.z * .35 + h21(vec2(id, 2.)) * 5.)))) * (1. - .6 * gap); sfN.x += (fract(p) - .5) * .1 * gap;
      float damp = smoothstep(.42, .7, vn(vLp.xz * .7) * .7 + vn(vLp.xz * 2.3) * .3 + uWet * .5); diffuseColor.rgb *= 1. - .45 * damp; sfR = mix(.72, .1, damp); }`;
  const PAINT = `{ float r = smoothstep(.78, .95, vn(vec2(vLp.z * 4. + vLp.x * 4., vLp.y * .9))) * uWear * .45; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .07, .03), r); sfR = mix(sfR, .85, r); diffuseColor.rgb *= .93 + .07 * vn(vLp.zy * 1.1 + vLp.x); }`;
  const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t; };
  const lettering = (text, ink, style) => canvas(512, 96, (x, w, h) => { x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 74; do x.font = style.replace('$', s--); while (x.measureText(text).width > w - 20); x.fillText(text, w / 2, h / 2 + 4); });
  let foamTex = null; const foam = () => foamTex || (foamTex = (() => { const t = canvas(256, 256, (x, w, h) => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; x.clearRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const a = r() * w, b = r() * h, q = 1.5 + r() * r() * 11; x.strokeStyle = x.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.5})`; x.lineWidth = 0.7 + r() * 1.4; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { x.beginPath(); x.ellipse(a + dx, b + dy, q, q * (0.5 + r() * 0.1), 0.4, 0, 7); if (i % 3) x.stroke(); else x.fill(); } } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })());

  // the river surface as the hulls feel it: long swell plus chop (metres)
  const wave = (x, z, t) => 0.055 * Math.sin(x * 0.21 + t * 0.95) + 0.035 * Math.sin(x * 0.27 + z * 0.46 - t * 1.32 + 1) + 0.018 * Math.sin(x * 0.85 - z * 0.7 + t * 2.1);

  class ShipVehicle {
    /* spec: model, name, ink, x, lane, cruise, scale, wear, wind   route: the loop of water it may use */
    constructor(spec, route, ctx) {
      Object.assign(this, { spec, route, ctx, s: spec.s, v: spec.cruise, r: 0, sway: 0, rudder: 0, thrust: 0.6, heave: 0, vh: 0, pitch: 0, vp: 0, roll: 0, vr: 0, spin: 0, foamRun: 0, tack: 1, trail: [], ready: false, k: spec.scale || 1 });
      const p = this.point(this.s); this.x = p.x; this.z = p.z; this.h = p.h;
      this.root = new T.Group(); this.root.position.y = -60; ctx.river.add(this.root); // below the bed until its hull has loaded
      this.root.scale.setScalar(this.k); this.nodes = {};
      if (ctx.flag) { this.flag = ctx.flag(1.15); this.flag.userData.live = true; this.root.add(this.flag); }
    }
    // a long loop: out along one side of the river, round, and back along the other
    point(s) {
      const { x0, x1, w, mid } = this.route, len = x1 - x0, arc = Math.PI * w, P = this.route.P; s = ((s % P) + P) % P;
      if (s < len) return { x: x0 + s, z: mid - w, h: 0 }; s -= len;
      if (s < arc) { const a = s / w; return { x: x1 + Math.sin(a) * w, z: mid - Math.cos(a) * w, h: -a, bend: true }; } s -= arc;
      if (s < len) return { x: x1 - s, z: mid + w, h: -Math.PI }; s -= len;
      const a = s / w; return { x: x0 - Math.sin(a) * w, z: mid + Math.cos(a) * w, h: -Math.PI - a, bend: true };
    }
    async load() {
      const { gfx, load, meta } = this.ctx, sp = this.spec, gltf = await load('ship-' + sp.model); this.meta = meta[sp.model]; gltf.scene.updateMatrixWorld(true); const U = { uWear: { value: sp.wear } }, extra = (key, surf) => ({ key: 'ship-' + key, defs: {}, surf, uniforms: U, fragPars: 'uniform float uWear;' });
      const vc = { vertexColors: true }, L = (o = {}) => new T.MeshPhongMaterial(Object.assign({}, vc, o)), H = o => new T.MeshStandardMaterial(Object.assign({}, vc, o)), glow = (c, k = 'lamp') => { const m = new T.MeshBasicMaterial({ color: c }); return [m, m.clone(), k]; };
      const named = lettering(sp.name, sp.ink || '#fff0c4', sp.face || '700 $px Georgia, serif'), P = { map: named, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 };
      const FIN = {
        hull: [L({ shininess: 50, specular: '#555' }), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.3 }), 'model', extra('hull', HULL)], paint: [L({ shininess: 40, specular: '#444' }), H({ roughness: 0.42 }), 'model', extra('paint', PAINT)], deck: [L({ shininess: 30, specular: '#333' }), H({ roughness: 0.7 }), 'model', extra('deck', DECK)],
        metal: [L({ shininess: 90, specular: '#bbb' }), H({ roughness: 0.32, metalness: 0.9 }), 'model', extra('metal', '')], matte: [L({ shininess: 6, specular: '#111' }), H({ roughness: 0.88 }), 'model', extra('metal', '')], varnish: [L({ shininess: 70, specular: '#776' }), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.9, clearcoatRoughness: 0.12 }), 'model', extra('varnish', 'diffuseColor.rgb *= .72 + .5 * vn(vec2(vLp.z * 2. + vLp.x * 2., vLp.y * 26.));')], sail: [L({ shininess: 4, specular: '#111', emissive: '#4a4a46' }), H({ roughness: 0.9, emissive: '#3a3934' }), 'model', extra('sail', 'float sm = abs(fract(vLp.y * .72) - .5); diffuseColor.rgb *= 1. - .16 * smoothstep(.47, .495, sm); sfN += (vec3(vn(vLp.zy * 1.8), 0., vn(vLp.zy * 1.8 + 4.)) - .5) * .12;')],
        pane: [new T.MeshPhongMaterial({ color: '#16202b', shininess: 140, specular: '#fff', emissive: '#4a3517' }), new T.MeshStandardMaterial({ color: '#0f161e', roughness: 0.05, metalness: 0.1, emissive: '#7a5a2a' }), 'model', extra('metal', '')], glass: [new T.MeshPhongMaterial({ color: '#223040', transparent: true, opacity: 0.45, shininess: 160, specular: '#fff', depthWrite: false, side: T.DoubleSide }), new T.MeshStandardMaterial({ color: '#16222c', transparent: true, opacity: 0.4, roughness: 0.03, depthWrite: false, side: T.DoubleSide }), 'model', extra('metal', '')],
        name: [new T.MeshPhongMaterial(P), new T.MeshStandardMaterial(Object.assign({ roughness: 0.4 }, P)), 'model', extra('metal', '')], port: glow('#ff2020'), star: glow('#18f06a'), whitelamp: glow('#fff6e0'), lampwarm: glow('#ffd9a0'), screen: glow('#2c6f96', 'sign') };
      this.lods = [];
      gltf.scene.traverse(o => {
        if (!o.isMesh) return; const [grp, cls, far] = o.name.split('-'), f = FIN[cls]; if (!f) return; const pv = o.userData.pivot || [0, 0, 0];
        const g = new T.BufferGeometry(), src = o.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3), v = new T.Vector3(), sp2 = src.attributes.position, unit = plainNum(sp2); for (let i = 0; i < n; i++) { v.fromBufferAttribute(sp2, i).divideScalar(unit).applyMatrix4(o.matrixWorld); pos[i * 3] = v.x - pv[0]; pos[i * 3 + 1] = v.y - pv[1]; pos[i * 3 + 2] = v.z - pv[2]; } // metres, measured from the part's own pivot
        g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', src.attributes.normal); if (src.attributes.color) g.setAttribute('color', src.attributes.color); if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv); g.setIndex(src.index);
        let holder = this.nodes[grp]; if (!holder) { holder = this.nodes[grp] = new T.Group(); holder.position.fromArray(pv); this.root.add(holder); }
        const m = new T.Mesh(g, f[0]), clear = cls === 'glass' || cls === 'name'; m.castShadow = !clear && f[2] === 'model'; m.receiveShadow = f[2] === 'model'; if (clear) m.renderOrder = cls === 'glass' ? 3 : 2; m.userData.own = m.userData.live = true; holder.add(m); this.lods.push({ m, far: far === 'far', cls: grp + cls }); if (gfx) gfx.adopt(m, f[1], f[2], f[3]);
      });
      const two = new Set(this.lods.filter(q => q.far).map(q => q.cls)); this.lods.forEach(q => { q.two = two.has(q.cls); });
      if (this.flag && this.meta.flag) { const [a, b, c] = this.meta.flag; this.flag.position.set(a, b - 0.52, c - 0.05); this.flag.rotation.y = Math.PI / 2; }
      this.makeWater(); this.ready = true; this.step(0, 0);
    }
    // bow wave and foam round the waterline, propeller wash, and the spreading wake behind
    makeWater() {
      const { gfx, river } = this.ctx, look = { map: foam(), transparent: true, depthWrite: false, vertexColors: true, side: T.DoubleSide }, skin = (g, order) => { const m = new T.Mesh(g, new T.MeshLambertMaterial(look)); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = order; m.userData.own = m.userData.live = true; river.add(m); if (gfx) gfx.adopt(m, new T.MeshStandardMaterial(Object.assign({ roughness: 0.8 }, look)), 'model', { key: 'ship-foam', defs: {} }); return m; };
      const strip = (n, w) => { const g = new T.BufferGeometry(), idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 4]]) { const b = new T.BufferAttribute(new Float32Array(n * w * s).fill(1), s); if (k !== 'normal') b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); g.setIndex(idx); return g; };
      const n = this.meta.line.length / 2; this.collar = [1, -1].map(side => ({ side, g: strip(n, 3) })); this.collar.forEach(c => { c.m = skin(c.g, 1); });
      this.TR = 46; this.wash = { g: strip(this.TR, 3) }; this.wash.m = skin(this.wash.g, 1); this.arms = [1, -1].map(side => ({ side, g: strip(this.TR, 3) })); this.arms.forEach(a => { a.m = skin(a.g, 1); }); this.sheets = [this.wash.m].concat(this.collar.map(c => c.m), this.arms.map(a => a.m));
    }
    // steering and engine: rudder turns the hull through its own inertia, the stern drifts wide, speed changes slowly
    helm(dt) {
      const L = this.meta.L * this.k, P = this.route.P; let best = 1e9, bs = this.s; for (let i = -3; i <= 6; i++) { const q = this.point(this.s + i * 0.5), d = (q.x - this.x) ** 2 + (q.z - this.z) ** 2; if (d < best) { best = d; bs = this.s + i * 0.5; } } this.s = bs;
      const look = 3.2 + this.v * 1.1, aim = this.point(bs + look), want = Math.atan2(-(aim.z - this.z), aim.x - this.x), err = Math.atan2(Math.sin(want - this.h), Math.cos(want - this.h));
      const bend = aim.bend || this.point(bs + L * 0.5).bend || this.point(bs).bend; let v = bend ? Math.min(1.75, this.spec.cruise) : this.spec.cruise; if (this.ahead) { let gap = ((this.ahead.s - bs) % P + P) % P - (L + this.ahead.meta.L * this.ahead.k) / 2; v = Math.min(v, clamp((gap - 9) * 0.22, 0.25, 9)); } // keeps clear of the vessel in front
      const rate = clamp(2 * this.v * Math.sin(err) / look, -0.5, 0.5); this.rudder = lerp(this.rudder, clamp((rate * 1.9 - this.r * 0.55), -0.61, 0.61), ease(3, dt));
      this.r += (rate - this.r) * ease(1.7, dt); this.thrust = lerp(this.thrust, clamp(0.25 + v * 0.13 + (v - this.v) * 0.7, -0.5, 1), ease(1.2, dt)); this.v += clamp((v - this.v) * 0.45, -0.42, 0.24) * dt; this.sway = lerp(this.sway, this.r * this.v * 0.5, ease(0.8, dt));
      this.h += this.r * dt; const c = Math.cos(this.h), s = Math.sin(this.h); this.x += (c * this.v + s * this.sway) * dt; this.z += (-s * this.v + c * this.sway) * dt;
      const reach = Math.abs(s) * L * 0.5 + Math.abs(c) * this.meta.B * this.k, room = this.ctx.half - 0.4 - reach; if (Math.abs(this.z) > room) this.z = Math.sign(this.z) * Math.max(0, room); // the bank is solid
    }
    // buoyancy: the water lifts bow, stern and both sides separately; mass and damping do the rest
    float(dt, t) {
      const L = this.meta.L * this.k * 0.38, B = this.meta.B * this.k * 0.8, c = Math.cos(this.h), s = Math.sin(this.h), at = (f, l) => wave(this.x + c * f + s * l, this.z - s * f + c * l, t), bow = at(L, 0), aft = at(-L, 0), prt = at(0, -B), stb = at(0, B), size = this.k * this.meta.L, w0 = 60 / size + 1.1;
      const lift = (bow + aft + prt + stb) / 4, trim = Math.atan2(aft - bow, 2 * L) * 1.5 - this.v * 0.0016, wind = this.spec.wind ? this.spec.wind * this.tack : 0, heel = Math.atan2(stb - prt, 2 * B) * 1.1 + clamp(this.r * this.v * 0.055, -0.07, 0.07) + wind;
      this.vh += ((lift - this.heave) * w0 * w0 - this.vh * w0 * 0.9) * dt; this.heave += this.vh * dt; this.vp += ((trim - this.pitch) * w0 * w0 * 0.8 - this.vp * w0 * 0.7) * dt; this.pitch += this.vp * dt; const wr = w0 * 0.62; this.vr += ((heel - this.roll) * wr * wr - this.vr * wr * 0.35) * dt; this.roll += this.vr * dt;
    }
    step(dt, now) {
      if (!this.ready) return; const t = now / 1000, R = this.root; if (dt > 0) { this.helm(dt); const n = 2; for (let i = 0; i < n; i++) this.float(dt / n, t); }
      R.position.set(this.x, this.heave, this.z); R.rotation.set(this.pitch, this.h + Math.PI / 2, -this.roll, 'YXZ'); const N = this.nodes; this.spin += this.thrust * 17 * dt; if (N.prop) N.prop.rotation.z = this.spin; if (N.rudder) N.rudder.rotation.y = this.rudder; if (N.radar) N.radar.rotation.y = t * 2.4;
      if (N.rig) { const going = Math.cos(this.h) >= 0 ? 1 : -1; this.tack = lerp(this.tack, going, ease(0.9, dt)); N.rig.scale.x = Math.abs(this.tack) < 0.07 ? 0.07 * Math.sign(this.tack || 1) : this.tack; } if (this.flag) this.flag.rotation.y = Math.PI / 2 + Math.sin(t * 1.7 + this.s) * 0.12;
      this.water(dt, t);
    }
    water(dt, t) {
      const c = Math.cos(this.h), s = Math.sin(this.h), k = this.k, L = this.meta.L * k, line = this.meta.line, n = line.length / 2, sp = clamp(this.v / 4, 0, 1.3), put = (g, i, x, y, z, u, v, a) => { g.attributes.position.setXYZ(i, x, y, z); g.attributes.uv.setXY(i, u, v); g.attributes.color.setXYZW(i, 1, 1, 1, a); }, W = (f, l) => [this.x + c * f + s * l, this.z - s * f + c * l], flush = g => { ['position', 'uv', 'color'].forEach(q => { g.attributes[q].needsUpdate = true; }); }; this.foamRun += this.v * dt;
      this.collar.forEach(q => { for (let i = 0; i < n; i++) { const hw = line[i * 2] * k, f = line[i * 2 + 1] * k, b = L / 2 - f, crest = Math.exp(-(((b - 1.6) / 1.7) ** 2)) * 0.34 * sp * sp + Math.exp(-(b * b) / 0.6) * 0.12 * sp, v = (f + this.foamRun) * 0.22; // the river piles up at the bow
          const w = 0.32 + 0.5 * sp * Math.exp(-b * 0.12) + 0.05 * Math.sin(f * 2.1 + t * 2), a = 0.3 + 0.7 * sp * Math.exp(-b * 0.16); for (let j = 0; j < 3; j++) { const o = [-0.1, w * 0.45, w * 1.7][j], [x, z] = W(f, q.side * (hw + o)); put(q.g, i * 3 + j, x, WATER + 0.012 + [0.75, 1, 0][j] * crest + wave(x, z, t) * 0.15 * (j < 2 ? 1 : 0) + (j < 2 ? 0.02 : 0), z, j * 0.22 + q.side, v, [a, a * 0.8, 0][j]); } } flush(q.g); });
      const last = this.trail[0]; if (!last || Math.hypot(last.x - this.x, last.z - this.z) > 1.5) { this.trail.unshift({ x: this.x, z: this.z, c, s, d: this.foamRun, t, v: this.v, p: Math.max(0, this.thrust) }); if (this.trail.length > this.TR) this.trail.pop(); }
      const live = { x: this.x, z: this.z, c, s, d: this.foamRun, t, v: this.v, p: Math.max(0, this.thrust) }, B = this.meta.B * k, H = this.ctx.half - 0.3, edge = z => clamp(z, -H, H);
      for (let i = 0; i < this.TR; i++) { const q = i === 0 ? live : this.trail[Math.min(i, this.trail.length - 1)] || live, dist = this.foamRun - q.d, end = i >= this.trail.length - 1 ? 0 : 1, fade = Math.exp(-dist / (L * 1.3)) * end * (1 - i / this.TR), hw = B * (0.42 + Math.min(0.75, dist * 0.018));
        for (let j = 0; j < 3; j++) { const l = (j - 1) * hw; put(this.wash.g, i * 3 + j, q.x - q.c * L * 0.47 + q.s * l, WATER + 0.008, edge(q.z + q.s * L * 0.47 + q.c * l), j * hw * 0.16, q.d * 0.16, (j === 1 ? 0.75 : 0) * fade * clamp(0.35 + q.p, 0, 1) * Math.min(1, 0.35 + dist * 0.3)); }
        this.arms.forEach(m => { const out = B * 0.72 + dist * 0.3, wd = 0.45 + dist * 0.035, fa = fade * 0.55 * clamp(q.v / 3.4, 0, 1) * Math.min(1, dist * 0.2); for (let j = 0; j < 3; j++) { const l = m.side * (out + (j - 1) * wd), z = q.z - q.s * L * 0.3 + q.c * l; put(m.g, i * 3 + j, q.x + q.c * L * 0.3 + q.s * l, WATER + 0.01 + (j === 1 ? 0.05 * fa : 0), edge(z), j * 0.3, q.d * 0.2, Math.abs(z) > H ? 0 : j === 1 ? fa : 0); } }); }
      flush(this.wash.g); this.arms.forEach(m => flush(m.g));
    }
    show(eye) { // detail by distance
      if (!this.ready) return; const p = this.at || (this.at = new T.Vector3()); this.root.getWorldPosition(p); const d = p.distanceTo(eye), on = d < 420, far = d > (this.ctx.phone ? 42 : 95); if (on !== this.on || far !== this.far) { this.on = on; this.far = far; this.root.visible = on; this.lods.forEach(q => { q.m.visible = !q.two || q.far === far; if (q.cls.startsWith('body') && q.m.castShadow !== undefined && q.cls !== 'bodyglass' && q.cls !== 'bodyname') q.m.castShadow = !far; }); } const near = d < (this.ctx.phone ? 130 : 220); this.sheets.forEach(m => { m.visible = near; });
    }
    static async fleet(ctx) { // { river, load, gfx, phone, flag, half, camera, spinners }
      const loop = (x0, x1, w, mid) => ({ x0, x1, w, mid, P: 2 * (x1 - x0) + 2 * Math.PI * w }), east = loop(77, 186, 5.2, 2.2), west = loop(-186, -56, 6.4, 0); // the eastern loop keeps clear of the London Eye's pier and pods
      const fleet = [[{ model: 'ferry', name: 'SHIELD I', s: 24, cruise: 4.2, wear: 0.35 }, east], [{ model: 'coaster', name: 'SHIELD TRADER', ink: '#f2ead2', s: 175, cruise: 3.3, wear: 1, scale: 0.9 }, east], [{ model: 'tug', name: 'STURDY', s: 88, cruise: 3.6, wear: 0.8 }, east],
        [{ model: 'ferry', name: 'SHIELD II', s: 196, cruise: 4.0, wear: 0.35 }, west], [{ model: 'yacht', name: 'Golden Hour', ink: '#1c2745', face: 'italic 600 $px Georgia, serif', s: 40, cruise: 3.1, wear: 0.05, wind: 0.13 }, west]].map(([a, b]) => new ShipVehicle(a, b, ctx));
      ctx.meta = await fetch('models/ships.json').then(r => r.json()); fleet.forEach(a => { const mates = fleet.filter(b => b !== a && b.route === a.route), P = a.route.P; a.meta = ctx.meta[a.spec.model]; a.choose = () => { a.ahead = mates.reduce((m, b) => (((b.s - a.s) % P + P) % P) < (m ? ((m.s - a.s) % P + P) % P : 1e9) ? b : m, null); }; });
      ctx.spinners.push((dt, now) => fleet.forEach(q => { if (q.ready) { q.choose(); q.step(dt, now); } })); for (const q of fleet) await q.load().catch(e => console.info('Vessel left out: ' + q.spec.name, e && e.message));
      return fleet;
    }
  }
  window.ShipVehicle = ShipVehicle;
})();

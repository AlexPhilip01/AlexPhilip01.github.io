/* SHIELD drive: real vehicles and people for three.js r128.
 *
 * The game keeps steering every car and walker exactly as before; this file only replaces what is drawn.
 *  - vehicles   detailed GLB models, one GPU-instanced batch per part, with turning wheels, steering, suspension and working lights
 *  - people     rigged GLB characters. Each character's motion is baked into a texture and played back in the vertex shader,
 *               so a whole street of people costs a handful of draw calls. Clips blend, and stride length follows ground speed.
 * Models load after the drive has started; until then (or if one fails) the original figures stay in place.
 * Credits and licences: models/credits.html
 */
(function () {
  'use strict';
  const T = window.THREE; if (!T) return;
  const V3 = T.Vector3, M4 = T.Matrix4, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
  const FEMALE = /^(f|bizf|medicalf|sportsf)/, script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  // ---------------------------------------------------------------- playing baked skeletons on the GPU
  const BONES = `
    attribute vec4 skinIndex, skinWeight, iA, iB; uniform highp sampler2D tBones;
    void boneRows(float row, float k, float w, inout vec4 a, inout vec4 b, inout vec4 c){ int x = int(k + .5) * 3, y = int(row + .5); a += texelFetch(tBones, ivec2(x, y), 0) * w; b += texelFetch(tBones, ivec2(x + 1, y), 0) * w; c += texelFetch(tBones, ivec2(x + 2, y), 0) * w; }
    void clipRows(vec3 clip, float w, inout vec4 a, inout vec4 b, inout vec4 c){ float f = fract(clip.z), r0 = clip.x + floor(clip.z), r1 = clip.x + mod(floor(clip.z) + 1., clip.y);
      for (int i = 0; i < 4; i++) { float s = skinWeight[i] * w; if (s < .004) continue; boneRows(r0, skinIndex[i], s * (1. - f), a, b, c); boneRows(r1, skinIndex[i], s * f, a, b, c); } }
  `;
  const POSE = 'vec4 pa = vec4(0.), pb = vec4(0.), pc = vec4(0.); clipRows(iA.xyz, iA.w, pa, pb, pc); if (iA.w < .995) clipRows(iB.xyz, 1. - iA.w, pa, pb, pc); vec4 lp = vec4(position, 1.); vec3 transformed = vec3(dot(pa, lp), dot(pb, lp), dot(pc, lp));';
  const NORM = ' vec3 objectNormal = vec3(dot(pa.xyz, normal), dot(pb.xyz, normal), dot(pc.xyz, normal));';
  const skinned = (mat, tex, depth) => { const old = mat.onBeforeCompile, key = (mat.customProgramCacheKey ? mat.customProgramCacheKey() : '') + 'bones' + !!depth; mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = s => { s.uniforms.tBones = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BONES); if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', POSE); else s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', POSE + NORM).replace('#include <begin_vertex>', ' '); if (depth !== true && old) old(s); }; return mat; };

  // ---------------------------------------------------------------- little textures drawn in code: lamps, plates, livery
  const tex = (w, h, draw, aniso = 4) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = aniso; return t; };
  const fit = (x, s, w, weight, size, fam) => { do { x.font = `${weight} ${size}px ${fam}`; size -= 2; } while (x.measureText(s).width > w && size > 8); };
  const ART = {
    head: () => tex(128, 64, (x, w, h) => { x.fillStyle = '#5a6068'; x.fillRect(0, 0, w, h); const g = (cx, r) => { const q = x.createRadialGradient(cx, h / 2, 2, cx, h / 2, r); q.addColorStop(0, '#ffffff'); q.addColorStop(0.55, '#e8f0ff'); q.addColorStop(0.8, '#7f8894'); q.addColorStop(1, '#3a3f46'); x.fillStyle = q; x.beginPath(); x.arc(cx, h / 2, r, 0, 7); x.fill(); }; g(42, 27); g(94, 22); x.fillStyle = '#ffffff'; x.fillRect(6, h - 9, w - 12, 4); }),
    tail: () => tex(128, 64, (x, w, h) => { x.fillStyle = '#4a0608'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { const q = x.createLinearGradient(0, 8 + i * 18, 0, 22 + i * 18); q.addColorStop(0, '#c01018'); q.addColorStop(0.5, '#ff5a50'); q.addColorStop(1, '#c01018'); x.fillStyle = q; x.fillRect(7, 8 + i * 18, w - 14, 12); } x.strokeStyle = '#1c0304'; x.lineWidth = 4; x.strokeRect(0, 0, w, h); }),
    ind: () => tex(32, 32, (x, w, h) => { const q = x.createRadialGradient(16, 16, 2, 16, 16, 20); q.addColorStop(0, '#fff'); q.addColorStop(1, '#8a8a8a'); x.fillStyle = q; x.fillRect(0, 0, w, h); }),
    plate: (bg, txt) => tex(256, 56, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 2; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#101010'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, txt, w - 24, 700, 46, 'Arial, sans-serif'); x.fillText(txt, w / 2, h / 2 + 3); }),
    batt: () => tex(1024, 160, (x, w, h) => { x.fillStyle = '#f7f7f2'; x.fillRect(0, 0, w, h); const n = 14, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#e6ea1e' : '#17803a'; x.fillRect(i * s, 8 + j * 72, s, 72); } }),
    ambulance: () => tex(1024, 160, (x, w, h) => { x.fillStyle = '#eceded'; x.fillRect(0, 0, w, h); x.fillStyle = '#17803a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 128px Arial, sans-serif'; x.fillText('AMBULANCE', w / 2, h / 2 + 6); }),
    fire: () => tex(1024, 144, (x, w, h) => { x.fillStyle = '#b3141b'; x.fillRect(0, 0, w, h); x.fillStyle = '#fbf6e8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 104px Arial, sans-serif'; x.fillText('FIRE & RESCUE', w / 2, h / 2 + 6); }),
    chev: () => tex(256, 128, (x, w, h) => { for (let i = -5; i < 12; i++) { x.fillStyle = i % 2 ? '#e8e23a' : '#c3141b'; [[0, 1], [w, -1]].forEach(([o, d]) => { x.save(); x.beginPath(); x.rect(d > 0 ? 0 : w / 2, 0, w / 2, h); x.clip(); x.beginPath(); const a = o + d * i * 32; x.moveTo(a, h); x.lineTo(a + d * 32, h); x.lineTo(a + d * 128, 0); x.lineTo(a + d * 96, 0); x.fill(); x.restore(); }); } }),
    blind: txt => tex(256, 112, (x, w, h) => { x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, w, h); const [n, ...r] = txt.split(/\s+/); x.fillStyle = '#f6e27a'; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, n, w * 0.8, 800, 60, 'Arial, sans-serif'); x.fillText(n, w / 2, 40); fit(x, r.join(' '), w - 16, 700, 32, 'Arial, sans-serif'); x.fillText(r.join(' '), w / 2, 90); }),
    taxi: () => tex(128, 44, (x, w, h) => { x.fillStyle = '#ffa51e'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1600'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 36px Arial, sans-serif'; x.fillText('TAXI', w / 2, h / 2 + 2); }),
    blob: () => tex(64, 64, (x, w, h) => { const q = x.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(0.55, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); })
  };

  function create(api) {
    const { scene, camera, renderer, rider, traffic, actors, gfx, phone, spinners } = api, base = 'models/';
    if (!renderer.capabilities.isWebGL2 || renderer.capabilities.maxVertexTextures < 1 || (navigator.connection && navigator.connection.saveData)) return null;
    const stats = { people: 0, vehicles: 0, loaded: 0, failed: 0 }, frustum = new T.Frustum(), pv = new M4(), sph = new T.Sphere(), tm = new M4(), tq = new T.Quaternion(), tv = new V3(), ts = new V3(1, 1, 1), eul = new T.Euler(0, 0, 0, 'YXZ');
    const add = (geo, lo, n, o = {}) => { const m = new T.InstancedMesh(geo, lo, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; m.userData.own = true; if (o.order) m.renderOrder = o.order; if (o.tint) { m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(T.DynamicDrawUsage); } scene.add(m); if (o.hi && gfx) gfx.adopt(m, o.hi, o.kind || 'model', o.extra); return m; };
    const done = (m, n) => { m.count = n; m.visible = n > 0; if (!n) return; m.instanceMatrix.updateRange.count = n * 16; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.updateRange.count = n * 3; m.instanceColor.needsUpdate = true; } };
    const conceal = o => { o.children.forEach(c => { if (!c.userData.bill && !c.userData.own) c.visible = false; }); };
    const plain = t => { if (t) { t.encoding = T.LinearEncoding; t.anisotropy = 4; t.needsUpdate = true; } return t; };

    // -------------------------------------------------------------- people
    const people = [], casts = new Map(); let clips = null;
    const found = { walker: [], kid: [], kidsit: [], fire: [], guard: [], cyclist: [] }, cars = []; scene.traverse(o => { const u = o.userData; if (u.person && found[u.person]) found[u.person].push(o); if (u.vehicle) cars.push(o); });
    const CLIPS = { walker: ['walk', 'stroll', 'fast', 'run', 'idle', 'look', 'phone', 'talk', 'umb'], kid: ['walk', 'stroll', 'run', 'idle', 'look', 'sit'], fire: ['idle', 'look', 'talk'], guard: ['walk', 'idle', 'fast'], cyclist: ['cycle'], hero: ['drive', 'sit'] };
    const women = phone ? ['f01', 'f08', 'bizf01'] : ['f01', 'f05', 'bizf01', 'f08', 'f13', 'f11', 'bizf03', 'f15', 'f03'], men = phone ? ['m07', 'm10', 'bizm01'] : ['m07', 'm10', 'bizm01', 'm04', 'm02', 'm15', 'm12', 'bizm04', 'm05', 'm08'], kids = phone ? ['mchild01', 'fchild01'] : ['mchild01', 'fchild01', 'mchild02', 'fchild02'];
    const seeded = (() => { let s = 91; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    function role(o, type, k) {
      const u = o.userData, big = o.scale.x > 1.3 && (type === 'kid' || type === 'kidsit');
      if (type === 'walker') { const p = (actors.peds || []).find(q => q.w === o), jog = p && !p.dog && k % 13 === 6; if (jog) { p.speed = 2.7 + seeded() * 0.4; return [k % 2 ? 'sportsf02' : 'sportsm04', 'walker', p]; } if (k % 17 === 4) return ['builderm01', 'walker', p]; return [k % 2 ? women[(k >> 1) % women.length] : men[(k >> 1) % men.length], 'walker', p]; }
      if (big) return u.hivis ? ['builderm01', 'fire'] : [k % 2 ? 'medicalf03' : 'medicalm02', 'fire']; if (type === 'kid' || type === 'kidsit') return [kids[k % kids.length], 'kid'];
      if (type === 'fire') return ['firem03', 'fire']; if (type === 'guard') return ['guard', 'guard']; return [phone ? ['sportsm04', 'sportsf02'][k % 2] : ['sportsm04', 'sportsf02', 'm12', 'f08', 'm05', 'bizm04'][k % 6], 'cyclist', (actors.bikes || []).find(q => q.c === o)];
    }
    let pi = 0; const wanted = new Map(), want = (name, set) => { if (!wanted.has(name)) wanted.set(name, new Set()); CLIPS[set].forEach(c => wanted.get(name).add(c)); };
    Object.keys(found).forEach(type => found[type].forEach((o, k) => { const [name, set, link] = role(o, type, type === 'walker' ? k : pi++); want(name, set);
      people.push({ o, name, type, link, set, on: false, size: type === 'kid' || type === 'kidsit' ? (o.scale.x > 1.3 ? 1 : 0.8 + seeded() * 0.12) : type === 'guard' ? 1.03 : 0.97 + seeded() * 0.06, umb: !!o.userData.umb && set === 'walker' && !(link && link.speed > 2), at: new V3(), was: null, yaw: 0, v: 0, ph: type === 'guard' ? 0 : seeded() * 50, a: null, b: null, mix: 1, hold: 4 + seeded() * 26, rest: ['idle', 'look', 'phone', 'talk'][Math.floor(seeded() * 4)], r: seeded() }); }));
    const crew = [['bizm04', 'drive', 0, 0.42, 0.73], ['bizm01', 'sit', 0.52, 0.4, -0.02], ['bizf01', 'sit', -0.52, 0.4, -0.02]].map(([name, clip, x, y, z]) => { want(name, 'hero'); const p = { name, clip, seat: new V3(x, y, z), hero: true, size: 0.95, ph: seeded() * 40, mix: 1, on: false, at: new V3(), r: seeded() }; people.push(p); return p; });
    const cast = p => casts.get(p.name);

    function bakeMotion(joints, inverses, names) {
      const n = joints.length, index = {}; let rows = 0; names.forEach(k => { const c = clips.get(k); index[k.slice(2)] = { row: rows, n: c.n, T: c.T, travel: c.travel * joints[0].position.y / c.rootY }; rows += c.n; });
      const data = new Uint16Array(n * 3 * 4 * rows), H = T.DataUtils.toHalfFloat, G = joints.map(() => new M4()), par = joints.map(j => joints.indexOf(j.parent)), q = new T.Quaternion(), p = new V3(), s = new V3(1, 1, 1), L = new M4(), O = new M4(); let w = 0;
      names.forEach(k => { const c = clips.get(k), f = joints[0].position.y / c.rootY;
        for (let i = 0; i < c.n; i++) for (let j = 0; j < n; j++) { q.fromArray(c.rot[j], i * 4).normalize(); if (j) p.copy(joints[j].position); else p.fromArray(c.root, i * 3).multiplyScalar(f); L.compose(p, q, s); if (par[j] >= 0) G[j].multiplyMatrices(G[par[j]], L); else G[j].copy(L);
          const e = O.multiplyMatrices(G[j], inverses[j]).elements; for (let r = 0; r < 3; r++) for (let cc = 0; cc < 4; cc++) data[w++] = H(e[cc * 4 + r]); } });
      const t = new T.DataTexture(data, n * 3, rows, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return { t, index };
    }
    function castIn(name, gltf) {
      let joints = null, inv = null; const lods = [], sex = FEMALE.test(name) ? 'f' : 'm'; gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o => { if (o.isSkinnedMesh) { joints = o.skeleton.bones; inv = o.skeleton.boneInverses; lods[o.name.includes('lod2') ? 2 : o.name.includes('lod1') ? 1 : 0] = o; } });
      const list = [...wanted.get(name)].map(c => clips.has(sex + '_' + c) ? sex + '_' + c : 'm_' + c), { t, index } = bakeMotion(joints, inv, list), src = lods[0].material, map = plain(src.map), nor = plain(src.normalMap), n = people.filter(p => p.name === name).length;
      const lo = skinned(new T.MeshLambertMaterial({ map, alphaTest: 0.4 }), t), hi = new T.MeshStandardMaterial({ map, normalMap: nor, alphaTest: 0.4, roughness: 0.85, metalness: 0 }), depth = skinned(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: 0.4 }), t, true);
      const C = { index, meshes: (phone ? [lods[1], lods[1], lods[2]] : lods).map(o => { const g = new T.BufferGeometry(); g.index = o.geometry.index; Object.assign(g.attributes, o.geometry.attributes); const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage), b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b);
        const m = add(g, lo, n, { hi, extra: { key: 'person', defs: { M_PERSON: '' }, pars: BONES, normal: POSE + NORM, begin: ' ', uniforms: { tBones: { value: t } } } }); m.customDepthMaterial = depth; return { m, a, b, n: 0 }; }) };
      casts.set(name, C); people.forEach(p => { if (p.name === name) { p.on = true; if (p.o) conceal(p.o); } }); stats.people++;
    }
    const play = (p, name) => { const c = cast(p).index[name] || cast(p).index.idle; if (p.a && p.a.c === c) return; p.b = p.a; p.a = { c, name, f: p.b && p.b.c.travel && c.travel ? p.b.f / p.b.c.n * c.n : (p.ph * 7) % c.n }; p.mix = p.b ? 0 : 1; }; // keep in step when changing pace
    let umbrellas = null, bike = null, blobs = null;
    const umbCol = ['#111114', '#111114', '#7d1420', '#1b2b4a', '#23402f', '#c9c2b0'].map(c => new T.Color(c));

    function stepPerson(p, dt) {
      const C = cast(p); if (!C) return;
      if (p.hero) { if (!hero) return; p.at.copy(p.seat); hero.body.localToWorld(p.at); p.yaw = hero.yaw; if (!p.a) play(p, p.clip); p.at.y -= 0.59; p.a.f = (p.a.f + dt / p.a.c.T * (p.a.c.n - 1)) % (p.a.c.n - 1); p.dist = p.at.distanceTo(camera.position); return; }
      const e = p.o.matrixWorld.elements; p.at.set(e[12], e[13], e[14]); p.dist = p.at.distanceTo(camera.position);
      if (p.type === 'cyclist') { const d = p.was ? p.was.distanceTo(p.at) : 0; p.was = (p.was || new V3()).copy(p.at); p.yaw = Math.atan2(e[8], e[10]); if (!p.a) play(p, 'cycle'); if (d < 3) { p.a.f = (p.a.f + d / 4.6 * (p.a.c.n - 1)) % (p.a.c.n - 1); p.roll = (p.roll || 0) + d; } return; }
      const yaw = Math.atan2(e[8], e[10]), d = p.was ? Math.hypot(p.at.x - p.was.x, p.at.z - p.was.z) : 0; if (!p.was) { p.was = new V3(); p.yaw = yaw; } p.was.copy(p.at);
      let dy = yaw - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.yaw += dy * ease(5, dt); if (d < 2 && dt > 0) p.v += (d / dt - p.v) * ease(6, dt);
      if (p.link && p.type === 'walker') { // stop now and then to look round, check a phone or chat, then walk on
        const L = p.link; if (p.pace === undefined) { p.pace = L.speed; p.go = 1; } p.hold -= dt; if (p.hold < 0 && !p.umb && p.pace < 2) { p.halt = !p.halt; p.hold = p.halt ? 4 + p.r * 9 : 14 + ((p.r * 7919) % 1) * 40; if (p.halt) p.rest = ['idle', 'look', 'phone', 'talk'][Math.floor((p.r * 104729 + p.at.x) % 4 + 4) % 4]; }
        p.go += ((p.halt ? 0 : 1) - p.go) * ease(p.halt ? 5 : 3, dt); if (p.go < 0.02) p.go = 0; L.speed = p.pace * p.go; }
      const v = p.v, s = p.size, clip = p.type === 'kidsit' ? 'sit' : v < 0.16 ? (p.type === 'walker' ? p.rest : p.type === 'fire' ? (p.r < 0.5 ? 'talk' : 'look') : p.type === 'guard' ? 'idle' : p.r < 0.5 ? 'look' : 'idle')  : p.umb ? 'umb' : p.type === 'guard' ? 'walk' : v < 1.02 * s ? 'stroll' : v < 1.55 ? 'walk' : v < 2.05 ? 'fast' : 'run';
      if (!p.a) play(p, clip); else if (clip !== p.a.name) { p.wait = (p.wait || 0) + dt; if (p.wait > 0.12 && p.mix > 0.6) { play(p, clip); p.a.name = clip; p.wait = 0; } } else p.wait = 0;
      p.mix = Math.min(1, p.mix + dt / 0.35);
      [p.a, p.b].forEach(k => { if (!k) return; const c = k.c, n = c.n - 1; k.f = (k.f + (c.travel ? v * dt / (c.travel * s) * n : dt / c.T * n)) % n; if (k.f < 0) k.f += n; }); // feet cover exactly the ground travelled
    }
    function drawPeople(dt) {
      casts.forEach(C => C.meshes.forEach(k => { k.n = 0; })); let ub = 0, bk = 0;
      for (const p of people) { if (!p.on) continue; stepPerson(p, dt); if (!p.a) continue; if (p.o) { let seen = true; for (let q = p.o; q; q = q.parent) if (!q.visible) { seen = false; break; } if (!seen) continue; }
        if (p.dist > (phone ? 90 : 170)) continue; sph.center.copy(p.at); sph.center.y += 1; sph.radius = 1.6; const near = renderer.shadowMap.enabled && p.dist < 40; if (!near && !frustum.intersectsSphere(sph)) continue;
        const C = cast(p), k = C.meshes[p.dist < 15 || p.hero ? 0 : p.dist < 48 ? 1 : 2], i = k.n++; let y = p.at.y; if (p.type === 'kidsit') y += 0.55 * (p.o.scale.x) - 0.59 * p.size; else if (p.type === 'cyclist') y += 0.06; else if (!p.hero && y < 0.02) y = 0.02;
        const lean = p.hero ? hero.lean : 0; tm.compose(tv.set(p.at.x, y, p.at.z), tq.setFromEuler(eul.set(p.hero ? hero.pitch : 0, p.yaw, lean)), ts.setScalar(p.size)); k.m.setMatrixAt(i, tm); const a = p.a, b = p.b || a; k.a.setXYZW(i, a.c.row, a.c.n - 1, a.f, p.b ? p.mix * p.mix * (3 - 2 * p.mix) : 1); k.b.setXYZW(i, b.c.row, b.c.n - 1, b.f, p.r);
        if (umbrellas && p.umb && p.o) { umbrellas.setMatrixAt(ub, tm); umbrellas.setColorAt(ub++, umbCol[Math.floor(p.r * 6)]); }
        if (!p.hero) blob(p.at.x, p.at.z, p.yaw, 0.6, 0.6); }
      casts.forEach(C => C.meshes.forEach(k => { done(k.m, k.n); if (k.n) { k.a.needsUpdate = k.b.needsUpdate = true; } })); if (umbrellas) done(umbrellas, ub);
      if (bike) { for (const p of people) { if (p.type !== 'cyclist' || !p.on || p.dist > 170) continue; tm.compose(tv.set(p.at.x, p.at.y + 0.06, p.at.z), tq.setFromEuler(eul.set(0, p.yaw, 0)), ts.setScalar(1)); bike.parts.forEach(q => { const m = q.m; pv.copy(tm).multiply(q.at); if (q.name === 'crank') pv.multiply(mx.makeRotationX(p.a ? p.a.f / (p.a.c.n - 1) * Math.PI * 2 : 0)); if (q.fix) pv.multiply(q.fix); m.setMatrixAt(bk, pv); }); bk++; } bike.parts.forEach(q => done(q.m, bk)); }
    }

    // -------------------------------------------------------------- vehicles
    const TYPE = { suv: c => c === '#111114' ? 'suv3' : c === '#e9e9ea' ? 'suv2' : 'suv1', sedan: c => c === '#111114' ? 'saloon1' : c === '#7d1b22' ? 'saloon3' : 'saloon2' }, small = { suv1: 'suv2', suv3: 'suv2', saloon1: 'saloon2', saloon3: 'saloon2' };
    const kinds = new Map(), mx = new M4(), col = new T.Color(), body = new M4(), wheel = new M4();
    cars.forEach(o => { const u = o.userData; if (u.vehicle === 'bus') return; let k = TYPE[u.vehicle] ? TYPE[u.vehicle](u.col) : u.vehicle; if (phone && small[k]) k = small[k]; const link = (traffic.list || []).find(q => q.v === o); const c = { o, k, link, at: new V3(), was: null, yaw: 0, roll: 0, pitch: 0, lean: 0, dive: 0, vd: 0, vl: 0, v: 0, turn: 0, brake: 0, blink: 0, dest: u.dest, r: seeded(), on: false }; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(c); });
    const models = new Map(), shared = {}, art = (k, ...a) => shared[k + a.join()] || (shared[k + a.join()] = ART[k](...a));
    const lamp = map => ({ lo: new T.MeshBasicMaterial({ map }), hi: new T.MeshBasicMaterial({ map }), kind: 'lamp', tint: true, cast: false, recv: false });
    const sign = map => ({ lo: new T.MeshLambertMaterial({ map }), hi: new T.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0 }), extra: { key: 'decal', defs: {} }, cast: false });
    function dress(name, k, src) { // what each named part of a model is made of
      const word = k === 'fire' ? art('fire') : art('ambulance');
      if (name === 'head') return lamp(art('head')); if (name === 'tail') return lamp(art('tail')); if (name.startsWith('ind') || name === 'beacon') return lamp(art('ind')); if (name === 'taxi') return Object.assign(lamp(art('taxi')), { tint: false, kind: 'sign' });
      if (name === 'plate_f') return sign(art('plate', '#f4f4ee', 'AP26 SHD')); if (name === 'plate_b') return sign(art('plate', '#f3c81c', 'AP26 SHD')); if (name === 'batt') return sign(art('batt')); if (name === 'word') return sign(word); if (name === 'chev') return sign(art('chev'));
      if (name === 'blind') return Object.assign(lamp(art('blind', '11 WESTMINSTER')), { tint: false, kind: 'sign' });
      if ((name === 'ad' || name === 'badge') && traffic.mats) { const m = traffic.mats[name].clone(), t = traffic.mats[name].map; m.map = t; m.side = T.DoubleSide; const h = m.clone(); h.map = t; return { lo: m, hi: h, kind: 'sign', cast: false, recv: false, flip: true }; }
      if (name.startsWith('liner')) return { lo: new T.MeshBasicMaterial({ color: '#050506' }), hi: new T.MeshBasicMaterial({ color: '#050506' }), kind: 'sign', cast: false, recv: false };
      const map = plain(src.map), nor = plain(src.normalMap), orm = plain(src.roughnessMap), wheels = name.startsWith('wheel') || name === 'crank' || k === 'bike' || k === 'rickshaw';
      return { lo: new T.MeshPhongMaterial({ map, shininess: wheels ? 12 : 60, specular: wheels ? 0x151515 : 0x555560 }), hi: wheels ? new T.MeshStandardMaterial({ map, normalMap: nor, roughnessMap: orm }) : new T.MeshPhysicalMaterial({ map, normalMap: nor, roughnessMap: orm, clearcoat: /bus|fire|ambul/.test(k) ? 0.4 : 1, clearcoatRoughness: /bus|fire|ambul/.test(k) ? 0.22 : 0.06 }), extra: { key: 'car', defs: { M_DIRT: '' } } };
    }
    // some of the traffic came with wheels fused into the body, which can never spin true: those get properly turned ones, fitted to the same hubs
    const TRUE_WHEELS = { fire: 'truck', cab: 'car', saloon2: 'car', saloon3: 'car' }, plainNum = a => { const t = a.array || a.data.array; return !a.normalized ? 1 : t instanceof Uint16Array ? 65535 : t instanceof Int16Array ? 32767 : 1; }; let turned = null;
    const wheelMat = { metal: { lo: new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0xbbbbbb }), hi: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.32 }), extra: { key: 'car', defs: {} } }, matte: { lo: new T.MeshPhongMaterial({ vertexColors: true, shininess: 6, specular: 0x151515 }), hi: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), extra: { key: 'car', defs: {} } } };
    function trueWheels(gltf) {
      turned = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (!o.isMesh) return; const [kind, cls, far] = o.name.split('-'), a = o.geometry.attributes, n = a.position.count, p = new Float32Array(n * 3), v = new V3(), unit = plainNum(a.position); for (let i = 0; i < n; i++) v.fromBufferAttribute(a.position, i).divideScalar(unit).applyMatrix4(o.matrixWorld).toArray(p, i * 3);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', a.normal); g.setAttribute('color', a.color); g.setIndex(o.geometry.index); (turned[kind] = turned[kind] || []).push({ g, d: wheelMat[cls], lod: far ? 1 : 0 }); });
    }
    let archGeo = null; const arch = () => { if (archGeo) return archGeo; const p = [], idx = [], N = 14; for (let i = 0; i <= N; i++) { const a = Math.PI * (i / N * 1.1 - 0.05), y = Math.sin(a), z = Math.cos(a); p.push(0, y, z, -1, y, z); } for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } const c = p.length / 3; p.push(-1, 0, 0); for (let i = 0; i < N; i++) idx.push(c, i * 2 + 1, i * 2 + 3, c, i * 2 + 3, i * 2 + 1); archGeo = new T.BufferGeometry(); archGeo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); archGeo.setIndex(idx); archGeo.computeVertexNormals(); return archGeo; }; // dark inside of a wheel arch
    const memo = new Map();
    function vehicleIn(k, gltf, n) {
      gltf.scene.updateMatrixWorld(true); const parts = [], by = {}; gltf.scene.traverse(o => { if (o.isMesh) by[o.name] = o; });
      Object.keys(by).forEach(name => { if (name.endsWith('-lod1')) return; const o = by[name];
        if (turned && TRUE_WHEELS[k] && name.startsWith('wheel')) { const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox), q = b.clone().applyMatrix4(o.matrixWorld), z = q.getSize(new V3()), c = q.getCenter(new V3()), kind = TRUE_WHEELS[k], r = z.y / 2 / (kind === 'truck' ? 0.5 : 0.34), at = new M4().makeTranslation(c.x, c.y, c.z), fix = new M4().makeRotationY(c.x > 0 ? 0 : Math.PI).scale(new V3(clamp(z.x / (kind === 'truck' ? 0.29 : 0.225), 0.8 * r, 1.25 * r), r, r)); turned[kind].forEach(t => parts.push({ name, m: add(t.g, t.d.lo, n, t.d), lod: t.lod, n: 0, at, fix }));
          const side = c.x > 0 ? 1 : -1; parts.push({ name: 'liner_arch', m: ((q => add(arch(), q.lo, n, q))(dress('liner'))), lod: 2, n: 0, at: new M4(), fix: new M4().makeTranslation(c.x + side * z.x * 0.22, c.y, c.z).scale(new V3(side * z.x * 1.5, z.y * 0.6, z.y * 0.6)) }); return; }
        const far = by[name + '-lod1'], id = k + (/^(body|wheel|crank)/.test(name) ? name.slice(0, 4) : name); if (!memo.has(id)) memo.set(id, dress(name, k, o.material)); const d = memo.get(id);
        const place = q => { const g = q.geometry, uv = g.attributes.uv; if (d.flip && uv && !g.userData.up) { g.userData.up = true; const arr = uv.array || uv.data.array, full = uv.normalized ? (arr instanceof Uint16Array ? 65535 : arr instanceof Uint8Array ? 255 : arr instanceof Int16Array ? 32767 : 1) : 1, a = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { a[i * 2] = uv.getX(i) / full; a[i * 2 + 1] = 1 - uv.getY(i) / full; } g.setAttribute('uv', new T.BufferAttribute(a, 2)); }
          const at = new M4(), fix = new M4().copy(q.matrixWorld), e = fix.elements, wh = /^(wheel|crank)/.test(name); if (wh) { const c = centre(q); at.makeTranslation(c.x, c.y, c.z); fix.premultiply(mx.makeTranslation(-c.x, -c.y, -c.z)); } return { at, fix }; };
        const make = (q, lod) => { const pl = place(q), m = add(q.geometry, d.lo, n, d); parts.push(Object.assign({ name, m, lod, n: 0 }, pl)); };
        if (far) { make(o, 0); make(far, 1); } else make(o, /^(body|crank|head|tail|beacon|taxi|blind|liner)/.test(name) ? 2 : 0); });
      return parts;
    }
    const centre = q => { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); return q.geometry.boundingBox.getCenter(new V3()).applyMatrix4(q.matrixWorld); };
    function blob(x, z, yaw, w, l) { if (!blobs || blobs.k >= blobs.max) return; tm2.compose(tv2.set(x, 0.092, z), tq2.setFromEuler(eul2.set(0, yaw, 0)), ts2.set(w, 1, l)); blobs.m.setMatrixAt(blobs.k++, tm2); }
    const tm2 = new M4(), tv2 = new V3(), tq2 = new T.Quaternion(), eul2 = new T.Euler(), ts2 = new V3();
    function drawVehicles(dt, now) {
      models.forEach((parts, k) => { parts.forEach(p => { p.n = 0; });
        for (const c of kinds.get(k)) {
          const e = c.o.matrixWorld.elements; c.at.set(e[12], e[13], e[14]); const yaw = Math.atan2(e[8], e[10]); if (!c.was) { c.was = c.at.clone(); c.yaw = yaw; }
          let d = (c.at.x - c.was.x) * Math.sin(yaw) + (c.at.z - c.was.z) * Math.cos(yaw), dy = Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)); if (Math.abs(d) > 4) d = dy = 0; c.was.copy(c.at); c.yaw = yaw;
          if (dt > 0) { const v = d / dt, acc = clamp((v - c.v) / dt, -12, 12); c.v += (v - c.v) * ease(8, dt); c.acc = lerp(c.acc || 0, acc, ease(5, dt)); c.brake = lerp(c.brake, c.acc < -0.6 || (Math.abs(c.v) < 0.25 && c.link) ? 1 : 0, ease(14, dt)); // springs: nose dips under braking, body leans in bends
            const yr = dy / dt, pt = clamp(-c.acc * 0.007, -0.045, 0.045), lt = clamp(yr * c.v * 0.012, -0.05, 0.05); c.vd += ((pt - c.dive) * 90 - c.vd * 9) * dt; c.dive += c.vd * dt; c.vl += ((lt - c.lean) * 70 - c.vl * 8) * dt; c.lean += c.vl * dt; c.turn = lerp(c.turn, Math.abs(d) > 0.004 ? clamp(Math.atan(dy / d * 2.8), -0.6, 0.6) : c.turn, ease(6, dt)); }
          c.roll += d; const dist = c.at.distanceTo(camera.position); if (dist > (phone ? 140 : 260)) continue; sph.center.copy(c.at); sph.center.y += 1.5; sph.radius = 6; if (!(renderer.shadowMap.enabled && dist < 60) && !frustum.intersectsSphere(sph)) continue;
          const far = dist > (phone ? 14 : 34), L = c.link, pull = L && (L.wait > 0 || L.det) ? 1 : L && L.laneT !== undefined && Math.abs(L.laneT - L.lane) > 0.25 ? (L.laneT > L.lane ? 1 : -1) : 0, flash = Math.floor(now / 380) % 2 === 0, u = c.o.userData, emerg = !!u.siren && !u.calm, bf = Math.floor(now / (u.onCall ? 110 : 180)) % 2;
          tv.copy(c.at); tv.y += 0.06; tm.compose(tv, tq.setFromEuler(eul.set(0, yaw, 0)), ts.setScalar(1)); body.copy(tm).multiply(mx.makeRotationFromEuler(eul.set(c.dive, 0, c.lean)));
          for (const p of parts) { if (p.lod === (far ? 0 : 1)) continue; const n = p.name; if (n[0] === 'w' && n[1] === 'h') { wheel.copy(tm).multiply(p.at); if (n[6] === 'F') wheel.multiply(mx.makeRotationY(c.turn)); wheel.multiply(mx.makeRotationX(c.roll / Math.max(0.2, p.at.elements[13]))); } else wheel.copy(body); wheel.multiply(p.fix); p.m.setMatrixAt(p.n, wheel);
            if (p.m.instanceColor) { if (n === 'head') col.setScalar(L ? 0.95 : 0.5); else if (n === 'tail') col.setScalar(lerp(L ? 0.5 : 0.35, 1.15, c.brake)); else if (n === 'beacon') { const t = emerg && bf === (p.n % 2) ? 1 : 0; col.setRGB(0.05 + t * 0.12, 0.12 + t * 0.3, 0.4 + t * 0.9); } else { const on = flash && ((n === 'ind_L' && pull > 0) || (n === 'ind_R' && pull < 0)); col.setRGB(on ? 1.05 : 0.42, on ? 0.6 : 0.2, on ? 0.05 : 0.03); } p.m.setColorAt(p.n, col); } p.n++; }
          const w = c.size || (c.size = (() => { const b = parts.find(q => q.name === 'body'); if (!b.m.geometry.boundingBox) b.m.geometry.computeBoundingBox(); return b.m.geometry.boundingBox.clone().applyMatrix4(b.fix).getSize(new V3()); })()); blob(c.at.x, c.at.z, yaw, w.x * 1.15, w.z * 1.12);
        }
        parts.forEach(p => done(p.m, p.n)); });
    }

    // -------------------------------------------------------------- your car
    let hero = null; const HS = 1.2;
    function heroIn(gltf) {
      const S = o => new T.MeshPhongMaterial(o), H = o => new T.MeshStandardMaterial(o), P = o => new T.MeshPhysicalMaterial(o);
      const mat = { paint: [S({ color: '#15161c', shininess: 110, specular: '#8a8fa0' }), P({ color: '#1b1d26', metalness: 0.75, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03 }), 1], paint2: [S({ color: '#3a3c44', shininess: 100, specular: '#c0c4d0' }), P({ color: '#3d4049', metalness: 0.8, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05 }), 1],
        glass: [S({ color: '#1a2230', transparent: true, opacity: 0.5, shininess: 140, specular: '#ffffff', depthWrite: false }), H({ color: '#10151d', transparent: true, opacity: 0.42, roughness: 0.03, metalness: 0, depthWrite: false })], black: [S({ color: '#131316', shininess: 20 }), H({ color: '#18181b', roughness: 0.6 })], leather: [S({ color: '#b08a34', shininess: 18 }), H({ color: '#b88f36', roughness: 0.52 })], leather2: [S({ color: '#1d1a18', shininess: 14 }), H({ color: '#221e1b', roughness: 0.55 })],
        metal: [S({ color: '#7e828a', shininess: 90, specular: '#fff' }), H({ color: '#9a9ea6', metalness: 1, roughness: 0.35 })], chrome: [S({ color: '#d9dce2', shininess: 140, specular: '#fff' }), H({ color: '#e4e7ec', metalness: 1, roughness: 0.09 })], rim: [S({ color: '#26272c', shininess: 80, specular: '#aaa' }), H({ color: '#33353b', metalness: 0.85, roughness: 0.28 })], disc: [S({ color: '#8d9096', shininess: 60, specular: '#ccc' }), H({ color: '#a4a7ad', metalness: 1, roughness: 0.42 })],
        caliper: [S({ color: '#d4a83a', shininess: 70 }), H({ color: '#d9a92f', metalness: 0.4, roughness: 0.3 })], tyre: [S({ color: '#141417', shininess: 6 }), H({ color: '#1a1a1d', roughness: 0.85 })], tread: [S({ color: '#101012', shininess: 3 }), H({ color: '#151517', roughness: 0.95 })], mirror: [S({ color: '#aab4c4', shininess: 160, specular: '#fff' }), H({ color: '#dfe5ee', metalness: 1, roughness: 0.02 })] };
      const lamps = { head: '#dfe9ff', tail: '#ff1a24', signal: '#ff9a1c', dash: '#ffb052' }, glow = {}; Object.keys(lamps).forEach(k => { const c = new T.Color(lamps[k]); glow[k] = { c, base: c.clone() }; mat[k] = [new T.MeshBasicMaterial({ color: c }), new T.MeshBasicMaterial({ color: c }), 0, k === 'dash' ? 'sign' : 'lamp']; mat[k].forEach(m => { if (m && m.isMaterial) m.color = c; }); });
      const root = new T.Group(), shell = new T.Group(), g = { wheel: {}, brake: {} }; root.userData.own = true; root.add(shell); root.scale.setScalar(HS); gltf.scene.updateMatrixWorld(true); const nodes = {}; gltf.scene.traverse(o => { if (/^(body|steer|(wheel|brake)_..)$/.test(o.name) && !o.isMesh) nodes[o.name] = o; });
      const inst = (o, holder, org) => { const k = o.name.split('-')[1]; if (k === 'plate' || !mat[k]) return; const [lo, hi, paint, kind] = mat[k], m = new T.Mesh(o.geometry, lo); m.applyMatrix4(mx.copy(o.matrixWorld).premultiply(new M4().makeTranslation(-org.x, -org.y, -org.z))); m.castShadow = k !== 'glass' && !kind; m.receiveShadow = !kind; m.userData.own = true; m.userData.live = true; if (k === 'glass') m.renderOrder = 2; holder.add(m); if (gfx) gfx.adopt(m, hi, kind || 'model', kind ? null : { key: paint ? 'paint' : 'car', defs: paint ? { M_PAINT: '', M_DIRT: '' } : {} }); };
      Object.keys(nodes).forEach(name => { const n = nodes[name], org = new V3().setFromMatrixPosition(n.matrixWorld), h = new T.Group(); if (name === 'body') { org.set(0, 0, 0); shell.add(h); } else { h.position.copy(org); (name === 'steer' ? shell : root).add(h); if (name === 'steer') g.steer = h; else { const t = name.split('_'); if (t[0] === 'wheel') { const st = new T.Group(); st.position.copy(org); h.position.set(0, 0, 0); root.add(st); st.add(h); g.wheel[t[1]] = { st, spin: h }; } else g.brake[t[1]] = h; } } n.traverse(o => { if (o.isMesh) inst(o, h, org); }); });
      Object.keys(g.brake).forEach(k => { g.brake[k].position.set(0, 0, 0); g.wheel[k].st.add(g.brake[k]); }); // calipers steer with the wheel but do not spin
      const flat = (w, h, map, x, y, z, ry, tilt = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map })), uv = m.geometry.attributes.uv; if (!map.flipY) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); m.position.set(x, y, z); m.rotation.set(tilt, ry, 0); m.userData.own = true; m.userData.live = true; shell.add(m); if (gfx) gfx.adopt(m, new T.MeshStandardMaterial({ map, roughness: 0.4 }), 'model', { key: 'decal', defs: {} }); return m; };
      const bb = new T.Box3().setFromObject(root); g.len = bb.max.z - bb.min.z; g.back = bb.min.z / HS; g.front = bb.max.z / HS; flat(0.46, 0.1, art('plate', '#f3c81c', 'ALX 01'), 0, 0.3, g.back - 0.012, Math.PI);
      const spot = {}; ['head', 'tail'].forEach(k => { shell.traverse(o => { if (o.isMesh && o.material.color === glow[k].c) { const b = new T.Box3().setFromObject(o); spot[k] = { x: b.max.x * 0.72, y: (b.min.y + b.max.y) / 2, z: k === 'head' ? b.max.z : b.min.z }; } }); });
      conceal(rider); rider.scale.setScalar(1); rider.add(root); rider.children.forEach(c => { if (c.userData.bill) { const f = c.position.z > 0; const q = f ? spot.head : spot.tail; c.position.set(Math.sign(c.position.x) * q.x, q.y, q.z + (f ? 0.12 : -0.12)); c.scale.setScalar(f ? 0.7 : 0.6); } });
      hero = Object.assign(g, { root, body: shell, glow, was: null, yaw: 0, pitch: 0, lean: 0, vp: 0, vl: 0, y: 0, vy: 0, v: 0, acc: 0, turn: 0, spin: 0, brakeOn: 0, bump: 0 });
    }
    function driveHero(dt, now) {
      const h = hero; if (!h) return; const yaw = rider.rotation.y; if (!h.was) { h.was = rider.position.clone(); h.yaw = yaw; }
      let d = (rider.position.x - h.was.x) * Math.sin(yaw) + (rider.position.z - h.was.z) * Math.cos(yaw), dy = Math.atan2(Math.sin(yaw - h.yaw), Math.cos(yaw - h.yaw)); if (Math.abs(d) > 6) d = dy = 0; h.was.copy(rider.position); h.yaw = yaw;
      if (dt > 0) {
        const v = d / dt, a = clamp((v - h.v) / dt, -30, 30); h.v += (v - h.v) * ease(10, dt); h.acc = lerp(h.acc, a, ease(5, dt)); const yr = dy / dt, lat = yr * h.v; h.bump += d;
        const road = Math.min(1, Math.abs(h.v) / 14), rough = (Math.sin(h.bump * 1.9) + Math.sin(h.bump * 4.7 + 1.3) * 0.6 + Math.sin(h.bump * 11.3) * 0.25) * 0.0045 * road; // small unevenness in the road
        const pt = clamp(-h.acc * 0.0045, -0.05, 0.05), lt = clamp(lat * 0.0085, -0.07, 0.07); h.vp += ((pt - h.pitch) * 95 - h.vp * 8.5) * dt; h.pitch += h.vp * dt; h.vl += ((lt - h.lean) * 80 - h.vl * 8) * dt; h.lean += h.vl * dt; h.vy += ((rough - Math.abs(h.acc) * 0.0006 - h.y) * 160 - h.vy * 11) * dt; h.y += h.vy * dt;
        if (Math.abs(d) > 0.003) h.turn = lerp(h.turn, clamp(Math.atan(dy / d * 3.4) * 1.15, -0.42, 0.42), ease(7, dt)); h.spin += d / (0.384 * HS);
        const pedal = api.pedal(); h.brakeOn = lerp(h.brakeOn, pedal.brake || h.acc < -3 ? 1 : 0, ease(18, dt)); h.rev = h.v < -0.3;
      }
      h.root.position.set(0, 0.06 - rider.position.y, 0); h.root.rotation.z = -rider.rotation.z; h.body.position.y = h.y; h.body.rotation.set(h.pitch, 0, h.lean); if (h.steer) h.steer.rotation.set(0, 0, h.turn * -3.2);
      ['FL', 'FR', 'RL', 'RR'].forEach((k, i) => { const w = h.wheel[k]; w.st.rotation.y = i < 2 ? h.turn : 0; w.spin.rotation.x = h.spin; });
      const bend = Math.abs(h.turn) > 0.075 && Math.abs(h.v) > 2, fl = bend && Math.floor(now / 380) % 2 === 0; h.glow.tail.c.copy(h.glow.tail.base).multiplyScalar(lerp(0.5, 1.2, h.brakeOn)); if (h.rev) h.glow.tail.c.setRGB(0.95, 0.75, 0.75); h.glow.signal.c.copy(h.glow.signal.base).multiplyScalar(fl ? 1.15 : 0.32); h.glow.head.c.copy(h.glow.head.base);
    }

    // -------------------------------------------------------------- loading, a few files at a time and nearest needs first
    const load = DriveModels.load, quiet = (f, fn) => load(f).then(g => { fn(g); stats.loaded++; }).catch(e => { stats.failed++; console.info('Model kept simple: ' + f, e && e.message); });
    async function start() {
      { const m = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), max = people.length + cars.length + 2, lo = new T.MeshBasicMaterial({ map: art('blob'), transparent: true, depthWrite: false, opacity: 0.8, color: '#000000' }); blobs = { m: add(m, lo, max, { hi: lo.clone(), kind: 'sign', cast: false, recv: false, order: 1 }), k: 0, max }; }
      const jobs = [() => quiet('hero', heroIn)], order = ['cab', 'saloon2', 'suv2', 'ambulance', 'fire', 'saloon1', 'suv3', 'suv1', 'saloon3', 'rickshaw'].filter(k => kinds.has(k));
      const rims = load('wheels').then(trueWheels).catch(() => {}), vehicleJob = k => () => rims.then(() => quiet('v-' + k, g => { models.set(k, vehicleIn(k, g, kinds.get(k).length)); kinds.get(k).forEach(c => { c.on = true; conceal(c.o); const bb = models.get(k), hd = bb.find(p => p.name === 'head'), bd = bb.find(p => p.name === 'body'); if (!bd.m.geometry.boundingBox) bd.m.geometry.computeBoundingBox(); const b = bd.m.geometry.boundingBox.clone().applyMatrix4(bd.fix), s = c.o.scale.x; let hx = b.max.x * 0.7, hy = 0.8; if (hd) { hd.m.geometry.computeBoundingBox(); const q = hd.m.geometry.boundingBox.clone().applyMatrix4(hd.fix); hx = q.max.x * 0.86; hy = (q.max.y + q.min.y) / 2; } c.o.children.forEach(l => { if (l.userData.bill) { const f = l.position.z > 0; l.position.set(Math.sign(l.position.x) * hx / s, hy / s, (f ? b.max.z + 0.05 : b.min.z - 0.05) / s); l.scale.setScalar((f ? 0.8 : 0.6) / s); } }); }); stats.vehicles++; }));
      const motion = load('people-clips').then(g => { clips = new Map(); g.animations.forEach((a, ai) => { const rot = [], root = a.tracks.find(t => /position$/.test(t.name)); a.tracks.forEach(t => { if (/quaternion$/.test(t.name)) rot.push(t.values); }); const n = root.times.length; clips.set(a.name, { rot, root: root.values, n, T: root.times[n - 1], travel: (g.parser.json.animations[ai].extras || {}).travel || 0, rootY: a.name[0] === 'f' ? 0.92 : 0.9 }); }); });
      const names = [...wanted.keys()].sort((a, b) => people.filter(p => p.name === b).length - people.filter(p => p.name === a).length), who = n => () => motion.then(() => quiet('p-' + n, g => castIn(n, g)));
      for (let i = 0; i < Math.max(order.length, names.length); i++) { if (names[i]) jobs.push(who(names[i])); if (order[i]) jobs.push(vehicleJob(order[i])); }
      jobs.splice(6, 0, () => quiet('v-bike', g => { bike = { parts: vehicleIn('bike', g, found.cyclist.length) }; }));
      { const pos = [], idx = [], N = 8, R = 3; for (let r = 0; r <= R; r++) for (let i = 0; i < N * 2; i++) { const t = r / R, a = i / (N * 2) * Math.PI * 2, sc = i % 2 ? 0.95 : 1; pos.push(Math.cos(a) * 0.56 * t * sc, 0.92 - 0.26 * t * t - (i % 2 ? 0 : 0.02 * t), Math.sin(a) * 0.56 * t * sc); } for (let r = 0; r < R; r++) for (let i = 0; i < N * 2; i++) { const a = r * N * 2 + i, b = r * N * 2 + (i + 1) % (N * 2), c = a + N * 2, d = b + N * 2; idx.push(a, b, c, b, d, c); }
        for (const [y0, y1, w] of [[-0.12, 0.97, 0.008], [-0.14, 0.02, 0.015]]) { const b = pos.length / 3; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; pos.push(Math.cos(a) * w, y0, Math.sin(a) * w, Math.cos(a) * w, y1, Math.sin(a) * w); } for (let i = 0; i < 6; i++) { const a = b + i * 2, c = b + (i + 1) % 6 * 2; idx.push(a, a + 1, c, c, a + 1, c + 1); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.translate(-0.145, 1.24, 0.3); g.computeVertexNormals(); const n = people.filter(p => p.umb).length; if (n) umbrellas = add(g, new T.MeshLambertMaterial({ side: T.DoubleSide }), n, { hi: new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.55 }), tint: true, extra: { key: 'decal', defs: {} } }); }
      let next = 0; const worker = async () => { while (next < jobs.length) { const j = jobs[next++]; if (j) await j(); await new Promise(r => setTimeout(r, 30)); } }; await Promise.all([worker(), worker(), worker()]); stats.ready = true; document.dispatchEvent(new Event('drive-models-ready'));
    }
    let last = 0; const begin = () => start().catch(e => console.info('Detailed models unavailable, keeping the simple ones.', e && e.message)); if (window.__shieldDriveReady) begin(); else document.addEventListener('shield-drive-ready', () => setTimeout(begin, 200), { once: true });
    return { stats, conceal, extras: [], before(now) { const dt = clamp((now - last) / 1000, 0, 0.05); this.dt = dt; last = now; driveHero(dt, now); },
      after(now) { if (!blobs) return; frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); blobs.k = 0; if (hero) blob(rider.position.x, rider.position.z, rider.rotation.y, 2.75, hero.len * 1.12); drawVehicles(this.dt, now); drawPeople(this.dt); this.extras.forEach(q => q.after(this.dt, now, blob)); done(blobs.m, blobs.k); }, debug: () => ({ people, kinds, models, casts, hero, crew }) };
  }
  let ready = null; const loader = () => ready || (ready = (async () => { await script('vendor/GLTFLoader.js'); await script('vendor/meshopt_decoder.js'); const l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); if (window.MeshoptDecoder.ready) await window.MeshoptDecoder.ready; return l; })());
  window.DriveModels = { create, load: f => loader().then(l => new Promise((ok, no) => l.load('models/' + f + '.glb', ok, undefined, no))) }; // one file reader for every kind of model
})();

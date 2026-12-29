// The grass football pitches on Nobles Field, beside the Sports Centre, and a match on the western one.
// Pitches: data/environment.json, football (traced from an aerial photograph; see PHASE4D_EVIDENCE.md). Markings and goals follow the Laws of the Game.
// The match, the teams and their colours are invented for the scene. Everything is instanced and moves only while someone can see it.
import { T, clamp, instanced, mulberry32, heard } from './util.js';
import * as MT from './materials.js';

const GOAL_W = 7.32, GOAL_H = 2.44, POST = 0.12, BALL = 0.11, PEN = 11, R9 = 9.15;

export function buildFootball(env, scene, terrain, phone) {
  const group = new T.Group(); group.name = 'football'; scene.add(group);
  const pitches = (env.football || []).map(p => { const v = [-p.u[1], p.u[0]]; return { ...p, v, at: (a, b) => [p.c[0] + p.u[0] * a + v[0] * b, p.c[1] + p.u[1] * a + v[1] * b] }; }); // a runs from goal to goal, b from touchline to touchline
  if (!pitches.length) return { update() {}, state: null, pitches };

  // ---------------------------------------------------------------- markings: thin boxes that follow the ground, one draw call
  const paint = []; const W = 0.12;
  for (const p of pitches) {
    const seg = (a0, b0, a1, b1, step = 2) => { const n = Math.max(1, Math.ceil(Math.hypot(a1 - a0, b1 - b0) / step)); for (let k = 0; k < n; k++) { const q = p.at(a0 + (a1 - a0) * k / n, b0 + (b1 - b0) * k / n), r = p.at(a0 + (a1 - a0) * (k + 1) / n, b0 + (b1 - b0) * (k + 1) / n), x = (q[0] + r[0]) / 2, z = (q[1] + r[1]) / 2, ry = Math.atan2(r[0] - q[0], r[1] - q[1]); paint.push({ x, z, ry, ...terrain.tilt(x, z, ry, 0.9), y: terrain.surface(x, z) + 0.025, sx: W, sz: Math.hypot(r[0] - q[0], r[1] - q[1]) + 0.05 }); } };
    const arc = (a, b, r, t0, t1) => { const n = Math.max(3, Math.ceil(Math.abs(t1 - t0) * r / 0.7)); for (let k = 0; k < n; k++) { const f = t => [a + Math.cos(t) * r, b + Math.sin(t) * r], q = f(t0 + (t1 - t0) * k / n), s = f(t0 + (t1 - t0) * (k + 1) / n); seg(...q, ...s, 9); } };
    const spot = (a, b) => { const [x, z] = p.at(a, b); for (const ry of [0, Math.PI / 4]) paint.push({ x, z, ry, y: terrain.surface(x, z) + 0.025, sx: 0.22, sz: 0.22 }); };
    const L = p.L / 2, H = p.W / 2;
    for (const s of [-1, 1]) {
      seg(-L, s * H, L, s * H); seg(s * L, -H, s * L, H);                                             // touchline, goal line
      seg(s * L, -20.16, s * (L - 16.5), -20.16); seg(s * L, 20.16, s * (L - 16.5), 20.16); seg(s * (L - 16.5), -20.16, s * (L - 16.5), 20.16); // penalty area
      seg(s * L, -9.16, s * (L - 5.5), -9.16); seg(s * L, 9.16, s * (L - 5.5), 9.16); seg(s * (L - 5.5), -9.16, s * (L - 5.5), 9.16);         // goal area
      spot(s * (L - PEN), 0); const w = Math.acos(5.5 / R9), c = s > 0 ? Math.PI : 0; arc(s * (L - PEN), 0, R9, c - w, c + w);                   // penalty spot and arc
      for (const t of [-1, 1]) { const a0 = Math.atan2(-t, -s); arc(s * L, t * H, 1, a0 - Math.PI / 4, a0 + Math.PI / 4); }                    // corner arcs
    }
    seg(0, -H, 0, H); arc(0, 0, R9, 0, Math.PI * 2); spot(0, 0);
  }
  const white = MT.std('pitch:white', { color: '#eceee8', rough: 0.85, envI: 0.4 }); white.polygonOffset = true; white.polygonOffsetFactor = -3; white.polygonOffsetUnits = -6;
  const lines = instanced(new T.BoxGeometry(1, 0.02, 1), white, paint, { shadow: false }); lines.name = 'football:lines'; group.add(lines);

  // ---------------------------------------------------------------- goals: 7.32 x 2.44 m between the posts; the front of the frame stands on the goal line
  const bars = [], net = [], solid = [];
  for (const p of pitches) for (const s of [-1, 1]) {
    const L = p.L / 2 * s, D = 1.9 * s, w = GOAL_W / 2 + POST / 2, [ox, oz] = p.at(L, 0), y0 = Math.max(...[-w, 0, w].map(b => terrain.surface(...p.at(L, b)))), P = (a, b, y) => { const [x, z] = p.at(L + a, b); return new T.Vector3(x, y0 + y, z); };
    const bar = (A, B, d) => bars.push([A, B, d]), top = GOAL_H + POST / 2;
    for (const t of [-1, 1]) { const f = P(0, t * w, 0); f.y = terrain.surface(f.x, f.z) - 0.05; bar(f, P(0, t * w, top), POST); solid.push([f.x, f.z]); bar(P(0, t * w, top), P(D * 0.42, t * w, top), 0.05); bar(P(D * 0.42, t * w, top), P(D, t * w, 0.03), 0.05); bar(P(0, t * w, 0.03), P(D, t * w, 0.03), 0.05); }
    bar(P(0, -w - POST / 2, top), P(0, w + POST / 2, top), POST); bar(P(D, -w, 0.03), P(D, w, 0.03), 0.05); void ox; void oz;
    const q = (A, B, C, E, u, v) => net.push([A, B, C, E, u, v]);
    q(P(0, -w, top), P(0, w, top), P(D * 0.42, w, top), P(D * 0.42, -w, top), GOAL_W, 0.8); q(P(D * 0.42, -w, top), P(D * 0.42, w, top), P(D, w, 0), P(D, -w, 0), GOAL_W, 2.7);
    for (const t of [-1, 1]) q(P(0, t * w, 0), P(0, t * w, top), P(D * 0.42, t * w, top), P(D, t * w, 0), 2.44, 1.5);
  }
  { const o = new T.Object3D(), im = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, phone ? 6 : 10), MT.std('goal:frame', { color: '#f4f4f1', rough: 0.45, envI: 0.6 }), bars.length), up = new T.Vector3(0, 1, 0), c = new T.Vector3();
    bars.forEach(([A, B, d], i) => { const v = B.clone().sub(A), l = v.length(); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, v.divideScalar(l)); o.scale.set(d, l, d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); c.add(o.position); }); im.castShadow = true; im.frustumCulled = false; im.name = 'football:goals'; group.add(im); }
  { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); x.strokeStyle = 'rgba(245,245,242,.95)'; x.lineWidth = 5; x.strokeRect(0, 0, 64, 64); const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    const pos = [], uv = []; for (const [A, B, C, E, u, v] of net) { const m = 0.12, U = [[0, 0], [u / m, 0], [u / m, v / m], [0, v / m]], V = [A, B, C, E]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(V[i].x, V[i].y, V[i].z); uv.push(...U[i]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false })); o.name = 'football:nets'; group.add(o); }

  const pitch = pitches.find(p => p.match); if (!pitch) return { update() {}, state: null, pitches, solid };
  // ---------------------------------------------------------------- players: jointed figures 1.75 to 1.88 m tall, shared parts, one instanced mesh per part
  const taper = (r0, r1, h, y, sx = 1, sz = 1, n = phone ? 6 : 8) => { const g = new T.CylinderGeometry(r1, r0, h, n); g.scale(sx, 1, sz); g.translate(0, y, 0); return g; };
  const merge = gs => { const a = gs.map(g => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const n = a.reduce((s, g) => s + g.attributes[k].array.length, 0), f = new Float32Array(n); let o = 0; for (const g of a) { f.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(f, 3)); } return out; };
  const ball8 = (r, y, sx = 1, sy = 1, sz = 1, z = 0) => { const g = new T.SphereGeometry(r, phone ? 7 : 10, phone ? 5 : 8); g.scale(sx, sy, sz); g.translate(0, y, z); return g; };
  const boot = new T.BoxGeometry(0.09, 0.075, 0.26); boot.translate(0, -0.445, 0.055);
  const parts = { // each part hangs from its joint, facing +z
    shirt: merge([taper(0.135, 0.185, 0.36, 0.2, 1.12, 0.68), ball8(0.185, 0.38, 1.16, 0.42, 0.68), taper(0.13, 0.135, 0.12, -0.02, 1.12, 0.7)]),
    shorts: merge([taper(0.17, 0.145, 0.2, 0, 1.08, 0.74)]), leg: merge([taper(0.075, 0.095, 0.2, -0.13), taper(0.056, 0.074, 0.24, -0.33)]), hem: taper(0.1, 0.098, 0.2, -0.1),
    sock: merge([taper(0.04, 0.056, 0.4, -0.21)]), boot, sleeve: merge([taper(0.052, 0.06, 0.2, -0.09), ball8(0.062, 0)]), arm: merge([taper(0.036, 0.043, 0.13, -0.24)]), fore: merge([taper(0.029, 0.037, 0.25, -0.13), ball8(0.042, -0.29, 0.8, 1.2, 0.8)]),
    head: merge([ball8(0.105, 0.12, 0.88, 1.16, 1), taper(0.05, 0.05, 0.1, 0)]), hair: ball8(0.112, 0.155, 0.92, 0.98, 1.02, -0.012) };
  const KIT = [{ shirt: '#c8262e', shorts: '#f4f4f0', sock: '#c8262e' }, { shirt: '#1f56b5', shorts: '#12264d', sock: '#1f56b5' }], KEEP = [{ shirt: '#f2c21a', shorts: '#26282c', sock: '#f2c21a' }, { shirt: '#2fae5b', shorts: '#26282c', sock: '#2fae5b' }];
  const SKIN = ['#f0c6a2', '#d8a57c', '#a5704b', '#754829', '#e6b48f'], HAIR = ['#1b1512', '#3a2618', '#6b4a2a', '#0f0f10', '#a7803f'];
  const N = 22, mat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 }), TWO = { leg: 1, hem: 1, sock: 1, boot: 1, sleeve: 1, arm: 1, fore: 1 }, M = {};
  for (const [k, g] of Object.entries(parts)) { const m = new T.InstancedMesh(g, mat, TWO[k] ? N * 2 : N); m.castShadow = !/hair|arm|fore|boot|hem/.test(k); m.receiveShadow = false; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = 'football:' + k; group.add(m); M[k] = m; }
  const ballTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#16181b'; for (const [u, v] of [[10, 32], [42, 18], [42, 46], [74, 32], [106, 18], [106, 46], [20, 4], [84, 4], [52, 62], [116, 62]]) { x.beginPath(); for (let i = 0; i < 5; i++) x.lineTo(u + Math.cos(i * 1.257) * 7, v + Math.sin(i * 1.257) * 6); x.fill(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const ballMesh = new T.Mesh(new T.SphereGeometry(BALL, 16, 12), new T.MeshStandardMaterial({ map: ballTex, roughness: 0.5 })); ballMesh.castShadow = true; ballMesh.frustumCulled = false; ballMesh.name = 'football:ball'; group.add(ballMesh);

  // ---------------------------------------------------------------- the match: a shape for each team that slides with the ball, one carrier, short passes, shots and saves
  const rnd = mulberry32(1893), HL = pitch.L / 2, HW = pitch.W / 2;
  const SHAPE = [[-0.96, 0], [-0.66, -0.62], [-0.72, -0.22], [-0.72, 0.22], [-0.66, 0.62], [-0.3, -0.66], [-0.38, -0.2], [-0.38, 0.2], [-0.3, 0.66], [0.06, -0.18], [0.1, 0.2]]; // 4-4-2, team attacking +a
  const P = [];
  for (let t = 0; t < 2; t++) for (let i = 0; i < 11; i++) { const s = t ? -1 : 1, k = P.length, kit = (i ? KIT : KEEP)[t]; P.push({ t, i, s, gk: !i, a: SHAPE[i][0] * HL * s, b: SHAPE[i][1] * HW * s, va: 0, vb: 0, h: 0, ph: rnd() * 6, wob: rnd() * 6, size: 0.965 + rnd() * 0.07, kick: 0, v: 0 });
    const c = x => new T.Color(x).convertSRGBToLinear(), skin = c(SKIN[(rnd() * 5) | 0]), hair = c(HAIR[(rnd() * 5) | 0]); M.shirt.setColorAt(k, c(kit.shirt)); M.shorts.setColorAt(k, c(kit.shorts)); M.head.setColorAt(k, skin); M.hair.setColorAt(k, hair);
    for (const q of [0, 1]) { const n = k * 2 + q; M.leg.setColorAt(n, skin); M.hem.setColorAt(n, c(kit.shorts)); M.sock.setColorAt(n, c(kit.sock)); M.boot.setColorAt(n, c(k % 3 ? '#17181a' : '#e8e8e4')); M.sleeve.setColorAt(n, c(kit.shirt)); M.arm.setColorAt(n, i ? skin : c(kit.shirt)); M.fore.setColorAt(n, i ? skin : c(kit.shirt)); } }
  for (const m of Object.values(M)) m.instanceColor.needsUpdate = true;
  const B = { a: 0, b: 0, va: 0, vb: 0, owner: 9, to: null, hold: 1.5, shot: false, spin: new T.Quaternion() }, S = { players: P, ball: B, pitch, score: [0, 0], passes: 0, shots: 0, saves: 0, turnovers: 0, time: 0, pause: 0, net: 0, next: 0 };
  P[9].a = -0.6; P[9].b = 0;
  const near = (a, b, f) => { let best = null, d = 1e9; for (const p of P) { if (!f(p)) continue; const q = Math.hypot(p.a - a, p.b - b); if (q < d) { d = q; best = p; } } return [best, d]; };
  const kick = (p, a, b, speed) => { const d = Math.hypot(a - B.a, b - B.b) || 1; heard('kick', p.x || 1e4, p.z || 1e4); B.va = (a - B.a) / d * speed; B.vb = (b - B.b) / d * speed; B.owner = null; p.kick = 0.35; B.last = p; };
  const take = p => { B.owner = P.indexOf(p); B.to = null; B.shot = false; B.tried = null; B.hold = p.gk ? 1.6 + rnd() : 0.7 + rnd() * 1.9; };
  const restart = t => { const p = P[t * 11 + 9]; S.pause = 4; B.a = B.b = B.va = B.vb = 0; B.owner = P.indexOf(p); B.to = null; B.shot = false; B.hold = 5; };
  const GRASS = 2.6; // m/s² the ball loses rolling on grass
  function passFrom(p) {
    let best = null, bs = -1e9;
    for (const q of P) { if (q === p || q.t !== p.t || q.gk) continue; const d = Math.hypot(q.a - p.a, q.b - p.b); if (d < 5 || d > 34) continue; const gap = near(q.a, q.b, o => o.t !== p.t)[1]; let lane = 9; for (const o of P) if (o.t !== p.t) { const f = clamp(((o.a - p.a) * (q.a - p.a) + (o.b - p.b) * (q.b - p.b)) / (d * d), 0, 1); lane = Math.min(lane, Math.hypot(p.a + (q.a - p.a) * f - o.a, p.b + (q.b - p.b) * f - o.b)); } const v = (q.a - p.a) * p.s * 0.09 + Math.min(gap, 8) * 0.5 + Math.min(lane, 4) * 1.1 - d * 0.05 + rnd() * 2.6; if (v > bs) { bs = v; best = q; } }
    if (!best) return false; const d = Math.hypot(best.a - B.a, best.b - B.b), sp = Math.min(19, Math.sqrt(2 * GRASS * d + 25)), tt = d / (sp * 0.8); B.to = best; kick(p, clamp(best.a + best.va * tt * 0.8, 1 - HL, HL - 1), clamp(best.b + best.vb * tt * 0.8, 1 - HW, HW - 1), sp); S.passes++; return true;
  }
  function step(dt) {
    S.time += dt; if (S.pause > 0) S.pause -= dt;
    if (S.net > 0) { S.net -= dt; if (S.net <= 0) restart(S.next); } // a goal: the ball lies in the net for a moment
    const own = B.owner === null ? null : P[B.owner], side = own ? own.t : B.to ? B.to.t : B.last ? B.last.t : 0;
    // the ball
    if (own) {
      B.hold -= dt; const f = own.gk ? 0.3 : 0.55, ta = own.a + Math.sin(own.h) * f, tb = own.b + Math.cos(own.h) * f, dx = ta - B.a, dy = tb - B.b, dd = Math.hypot(dx, dy) || 1, sp = Math.min(dd * 9, 9); B.va = dx / dd * sp; B.vb = dy / dd * sp; B.a += B.va * dt; B.b += B.vb * dt; // drawn to the feet, never faster than a touch
      const [foe, fd] = near(B.a, B.b, o => o.t !== own.t && !o.gk), dg = Math.hypot(own.s * HL - own.a, own.b);
      if (S.pause <= 0) {
        if (!own.gk && dg < 19 && Math.abs(own.b) < 13 && rnd() < dt * 0.55) { S.shots++; B.shot = true; B.to = null; kick(own, own.s * (HL + 0.6), (rnd() - 0.5) * 9.4, 19 + rnd() * 4); }
        else if (B.hold <= 0 || (fd < 1.5 && !own.gk && rnd() < dt * 2.4)) { if (!passFrom(own)) B.hold = 0.4; }
        else if (fd < 0.85 && !own.gk && rnd() < dt * 0.9) { S.turnovers++; take(foe); }
      }
    } else {
      const sp = Math.hypot(B.va, B.vb), ns = Math.max(0, sp - GRASS * dt), k = sp ? ns / sp : 0; B.va *= k; B.vb *= k; B.a += B.va * dt; B.b += B.vb * dt;
      // over a goal line: a goal between the posts, or a goal kick; a touchline just stops it, so the ball never leaves the pitch
      if (Math.abs(B.a) > HL - BALL) { const e = Math.sign(B.a), def = P[(e > 0 ? 1 : 0) * 11]; if (S.net > 0) { if (Math.abs(B.a) > HL + 1.2) { B.a = e * (HL + 1.2); B.va = B.vb = 0; } B.b = clamp(B.b, -3.3, 3.3); } else if (B.shot && Math.abs(B.b) < GOAL_W / 2 - 0.15) { S.score[e > 0 ? 0 : 1]++; S.net = 3; { const [x, z] = pitch.at(B.a, B.b); heard('whistle', x, z); heard('cheer', x, z); } S.next = e > 0 ? 1 : 0; S.pause = 3; B.to = null; } else { B.a = e * (HL - 0.4); B.va = B.vb = 0; B.shot = false; B.to = def; B.last = null; } }
      if (Math.abs(B.b) > HW - BALL) { B.b = Math.sign(B.b) * (HW - BALL); B.vb *= -0.25; B.va *= 0.6; }
      const [p, d] = near(B.a, B.b, o => o !== B.last || sp < 3); const reach = p && p.gk ? 1.45 : B.to && p !== B.to ? 0.62 : 0.95;
      if (S.pause <= 0 && p && d < reach) { if (B.shot && !p.gk && p.t === (B.last || p).t) void 0; else if (B.shot && p.gk && p !== B.tried && rnd() > 0.9) B.tried = p; else if (B.shot && p === B.tried) void 0; else { if (B.shot && p.gk) S.saves++; if (B.last && p.t !== B.last.t) S.turnovers++; take(p); } }
    }
    // where everyone wants to be
    const chase = [0, 1].map(t => near(B.a + B.va * 0.5, B.b + B.vb * 0.5, o => o.t === t && !o.gk)[0]);
    for (const p of P) {
      let ta, tb, v;
      if (p.gk) { const g = -p.s * HL, d = Math.hypot(B.a - g, B.b) || 1, out = clamp(d * 0.11, 0.9, 4.6); ta = g + (B.a - g) / d * out; tb = clamp(B.b / d * out + 0, -4.2, 4.2); v = 2.6; if (B.shot && B.va * p.s < 0) { ta = p.a; tb = clamp(B.b + B.vb * (p.a - B.a) / (B.va || 1), -3.6, 3.6); v = 5.2; } else if (B.to === p) { ta = clamp(B.a, HL * -1 + 0.6, HL - 0.6); ta = p.s > 0 ? Math.min(ta, 5.2 - HL) : Math.max(ta, HL - 5.2); tb = clamp(B.b, -8.6, 8.6); v = 4; } if (own === p) v = 1.2; } // keepers stay inside their goal area
      else {
        const att = p.t === side, sh = SHAPE[p.i]; ta = p.s * HL * (sh[0] + 0.3 + (att ? 0.2 : -0.04)) * 0.92 + B.a * 0.46; tb = p.s * sh[1] * HW * (att ? 1.0 : 0.76) + B.b * (att ? 0.16 : 0.34); ta += Math.sin(S.time * 0.31 + p.wob) * 3.2; tb += Math.cos(S.time * 0.27 + p.wob * 1.7) * 3; v = 5.6;
        if (S.pause > 0) { ta = Math.min(p.s * sh[0] * HL * 0.9 * p.s, -1.2) * p.s; tb = p.s * sh[1] * HW * 0.9; v = 3; if (own === p) { ta = -0.6 * p.s; tb = 0; } }
        else if (own === p) { ta = p.a + p.s * 8; tb = p.b * 0.9 + Math.sin(S.time * 0.8 + p.wob) * 5; v = 4.4; }
        else if (B.to === p || (!own && chase[p.t] === p)) { ta = B.a + B.va * 0.55; tb = B.b + B.vb * 0.55; v = 6.8; }
        else if (own && chase[p.t] === p && p.t !== own.t) { ta = own.a - p.s * 0.2; tb = own.b; v = 5.9; }
      }
      ta = clamp(ta, 1 - HL, HL - 1); tb = clamp(tb, 1 - HW, HW - 1);
      let da = ta - p.a, db = tb - p.b; const d = Math.hypot(da, db), want = d < 0.35 ? 0 : d < 2.5 ? Math.min(v, 1.6) : d < 8 ? Math.min(v, 3.6) : v; // walk, jog, run
      if (d > 1e-3) { da *= want / d; db *= want / d; } for (const o of P) { if (o === p) continue; const x = p.a - o.a, y = p.b - o.b, q = x * x + y * y; if (q < 1.4 && q > 1e-4) { const f = (1.18 - Math.sqrt(q)) * 2.2 / Math.sqrt(q); da += x * f; db += y * f; } }
      const k = Math.min(1, dt * 3.2); p.va += (da - p.va) * k; p.vb += (db - p.vb) * k; p.a = clamp(p.a + p.va * dt, 0.4 - HL, HL - 0.4); p.b = clamp(p.b + p.vb * dt, 0.4 - HW, HW - 0.4); p.v = Math.hypot(p.va, p.vb);
      const face = p.v > 0.6 ? Math.atan2(p.va, p.vb) : Math.atan2(B.a - p.a, B.b - p.b); let dh = face - p.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.h += dh * Math.min(1, dt * 7); p.ph += dt * (2.2 + p.v * 1.75) * (p.v > 0.25 ? 1 : 0); if (p.kick > 0) p.kick -= dt;
    }
  }
  // ---------------------------------------------------------------- pose
  const R = new T.Matrix4(), J = new T.Matrix4(), K = new T.Matrix4(), O = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), yaw0 = Math.atan2(pitch.u[0], pitch.u[1]);
  const joint = (out, parent, x, y, z, rx, rz = 0) => out.makeRotationFromEuler(e.set(rx, 0, rz)).setPosition(x, y, z).premultiply(parent);
  function pose() {
    P.forEach((p, k) => {
      const [x, z] = pitch.at(p.a, p.b); p.x = x; p.z = z; p.y = 0; const run = clamp(p.v / 5.5, 0, 1), sw = Math.sin(p.ph), amp = 0.12 * Math.min(1, p.v) + 0.62 * run, bob = Math.abs(Math.cos(p.ph)) * 0.05 * run, hip = 0.93;
      // heading: p.h is measured in pitch axes (a along the goals, b across); in the scene a runs along u and b along v
      const fx = Math.sin(p.h) * pitch.u[0] + Math.cos(p.h) * pitch.v[0], fz = Math.sin(p.h) * pitch.u[1] + Math.cos(p.h) * pitch.v[1];
      R.compose(v3.set(x, terrain.surface(x, z) + bob * p.size, z), q.setFromEuler(e.set(0, Math.atan2(fx, fz), 0)), s3.set(p.size, p.size, p.size));
      joint(J, R, 0, hip, 0, 0.05 + run * 0.17); M.shorts.setMatrixAt(k, J); joint(K, J, 0, 0.12, 0, 0); M.shirt.setMatrixAt(k, K); joint(O, K, 0, 0.49, 0, -run * 0.12); M.head.setMatrixAt(k, O); M.hair.setMatrixAt(k, O); const T1 = K.clone();
      for (const n of [0, 1]) {
        const sd = n ? 1 : -1, i = k * 2 + n; let th = sd * sw * amp, kn = clamp(0.1 + run * 0.35 + (sd * Math.cos(p.ph) > 0 ? 1 : 0.15) * run * 1.0, 0.04, 1.6); if (p.kick > 0 && n) { th = -Math.sin((0.35 - p.kick) / 0.35 * Math.PI) * 1.0; kn = 0.2; }
        joint(J, R, sd * 0.095, hip - 0.04, 0, -th); M.leg.setMatrixAt(i, J); M.hem.setMatrixAt(i, J); joint(K, J, 0, -0.44, 0, kn); M.sock.setMatrixAt(i, K); M.boot.setMatrixAt(i, K);
        const gk = p.gk ? 0.5 : 0; joint(J, T1, sd * 0.215, 0.37, 0, sd * sw * amp * 0.95 - gk * 0.6, sd * (0.1 + gk * 0.7)); M.sleeve.setMatrixAt(i, J); M.arm.setMatrixAt(i, J); joint(K, J, 0, -0.29, 0, -(0.25 + run * 1.15 + gk)); M.fore.setMatrixAt(i, K);
      }
    });
    for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true;
    const [bx, bz] = pitch.at(B.a, B.b); ballMesh.position.set(bx, terrain.surface(bx, bz) + BALL, bz);
  }
  const box = new T.Sphere(new T.Vector3(pitch.c[0], terrain.surface(...pitch.c), pitch.c[1]), 64), fr = new T.Frustum(), vp = new T.Matrix4(), ax = new T.Vector3(); let seen = false;
  const movers = [...Object.values(M), ballMesh], show = on => { if (on !== seen) { seen = on; for (const m of movers) m.visible = on; } }; for (const m of movers) m.visible = false;
  const RANGE = phone ? 260 : 420, FIELD = new T.Sphere(new T.Vector3(490, box.center.y, 127), 125); // players are under 3 px tall beyond that; the markings and goals show from further off
  function update(dt, camera, still = false) {
    const far = camera.position.distanceTo(box.center) > RANGE; vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(vp); group.visible = camera.position.distanceTo(FIELD.center) < 750 && fr.intersectsSphere(FIELD); const on = !far && fr.intersectsSphere(box); show(on); if (!on) return;
    if (!still) { let t = Math.min(dt, 0.1); while (t > 1e-4) { const h = Math.min(t, 1 / 30); step(h); t -= h; }
      const vx = pitch.u[0] * B.va + pitch.v[0] * B.vb, vz = pitch.u[1] * B.va + pitch.v[1] * B.vb, sp = Math.hypot(vx, vz); if (sp > 0.05) B.spin.premultiply(q.setFromAxisAngle(ax.set(vz / sp, 0, -vx / sp), sp * dt / BALL)); ballMesh.quaternion.copy(B.spin).normalize(); }
    pose();
  }
  for (let i = 0; i < 400; i++) step(1 / 30); // the match is already under way
  pose(); void yaw0;
  return { update, step, pose, state: S, pitches, solid, group };
}

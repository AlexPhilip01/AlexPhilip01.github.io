// The four tennis courts by car park 12 (data/environment.json, tennis_courts: traced from an aerial photograph, see PHASE4E_SPORTS.md), a game of singles and a game of doubles.
// Court sizes follow the rules of tennis. The players and the games are invented. A shot is a pair of exact flights, before and after the bounce, so the ball always meets the racket.
import { T, clamp, instanced, mulberry32, Soup, heard } from './util.js';
import * as MT from './materials.js';
import { buildAthletes, kitParts } from './athletes.js';

const G = 9.81, L = 23.77 / 2, WS = 8.23 / 2, WD = 10.97 / 2, SV = 6.4, R = 0.033, SH = 1.27, ARM = 1.18;
export function buildTennis(env, scene, terrain, phone) {
  const group = new T.Group(); group.name = 'tennis'; scene.add(group); const list = (env.tennis_courts || []).map(c => { const v = [-c.u[1], c.u[0]]; return { ...c, v, at: (a, b) => [c.c[0] + c.u[0] * a + v[0] * b, c.c[1] + c.u[1] * a + v[1] * b] }; }); if (!list.length) return { update() {} };
  { const q = env.tennis, pts = q.map((p, i) => [p, q[(i + 1) % 4]]); for (const c of list) for (const s of [-1, 1]) { let d = 40; for (const [a, b] of pts) { const ex = b[0] - a[0], ez = b[1] - a[1], ux = c.u[0] * s, uz = c.u[1] * s, D = ux * ez - uz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((a[0] - c.c[0]) * ez - (a[1] - c.c[1]) * ex) / D; if (t > 0) d = Math.min(d, t); } c[s > 0 ? 'hi' : 'lo'] = d; } } // room to the fence at each end
  const Y = (x, z) => terrain.surface(x, z) + 0.07, mid = [list.reduce((s, c) => s + c.c[0], 0) / list.length, list.reduce((s, c) => s + c.c[1], 0) / list.length];

  // ---------------------------------------------------------------- nets: 1.07 m at the posts, 0.914 m in the middle, white band and centre strap
  {
    const posts = [], pos = [], uv = [], band = new Soup(), quad = (A, B, C, D, U) => { const V = [A, B, C, D]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...V[i]); uv.push(...U[i]); } };
    for (const c of list) { const w = 6.4, n = 12, top = b => 0.914 + 0.156 * Math.abs(b) / w, P = (b, h, off = 0) => { const [x, z] = c.at(off, b); return [x, Y(x, z) + h, z]; }; for (const s of [-1, 1]) { const [x, z] = c.at(0, s * w); posts.push({ x, y: Y(x, z) + 0.53, z }); }
      for (let i = 0; i < n; i++) { const b0 = -w + 2 * w * i / n, b1 = -w + 2 * w * (i + 1) / n, k = 0.05; quad(P(b0, 0.02), P(b1, 0.02), P(b1, top(b1)), P(b0, top(b0)), [[b0 / k, 0], [b1 / k, 0], [b1 / k, top(b1) / k], [b0 / k, top(b0) / k]]); for (const s of [-1, 1]) { const o = s * 0.012, A = P(b0, top(b0) - 0.055, o), B = P(b1, top(b1) - 0.055, o), C = P(b1, top(b1) + 0.005, o), D = P(b0, top(b0) + 0.005, o), f = [[0, 0], [1, 0], [1, 1], [0, 1]]; if (s > 0) band.quad(A, B, C, D, ...f); else band.quad(B, A, D, C, ...f); } }
      const a = P(-0.025, 0.02, 0.014), b = P(0.025, 0.02, 0.014), d = P(0.025, 0.9, 0.014), e = P(-0.025, 0.9, 0.014); band.quad(a, b, d, e, [0, 0], [1, 0], [1, 1], [0, 1]); }
    const k = document.createElement('canvas'); k.width = k.height = 32; const x = k.getContext('2d'); x.strokeStyle = 'rgba(20,24,24,.95)'; x.lineWidth = 5; x.strokeRect(0, 0, 32, 32); const t = new T.CanvasTexture(k); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); const o = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })); o.name = 'tennis:nets'; group.add(o);
    const w = new T.Mesh(band.geometry(), MT.std('net:band', { color: '#eef0ea', rough: 0.8, side: T.DoubleSide })); w.name = 'tennis:bands'; group.add(w); group.add(instanced(new T.CylinderGeometry(0.04, 0.04, 1.08, 8), MT.std('net:post', { color: '#23402f', rough: 0.5, metal: 0.3 }), posts));
  }
  const solid = list.flatMap(c => [-6.4, 6.4].map(b => c.at(0, b)));

  // ---------------------------------------------------------------- players
  const rnd = mulberry32(1974), SKIN = ['#f0c6a2', '#d8a57c', '#a5704b', '#754829', '#e6b48f'], HAIR = ['#1b1512', '#3a2618', '#6b4a2a', '#a7803f', '#0f0f10'], TOP = ['#f4f4f0', '#2b7fc3', '#f4f4f0', '#d8483f', '#2f3b6b', '#e8d14a'], LOW = ['#22304d', '#f4f4f0', '#1d1f24', '#f4f4f0', '#f4f4f0', '#22304d'];
  const people = []; for (let i = 0; i < 6; i++) { const sk = SKIN[(i * 2 + 1) % 5], cap = i % 3 === 1; people.push({ size: 0.95 + rnd() * 0.08, cap, ph: rnd() * 6, col: { torso: TOP[i], sleeve: TOP[i], hips: LOW[i], hem: LOW[i], thigh: sk, shin: sk, upper: sk, fore: sk, head: sk, hair: HAIR[i % 5], cap: '#f4f4f0', sock: '#f4f4f0', shoe: '#f0f0ec' } }); }
  const kit = buildAthletes(group, kitParts(phone).tennis, people, 'tennis', phone);
  const rk = (() => { const h = new T.TorusGeometry(0.13, 0.011, 5, 18); h.scale(1, 1.25, 1); h.translate(0, -0.62, 0); const a = new T.CylinderGeometry(0.016, 0.018, 0.2, 6); a.translate(0, -0.1, 0); const s = [-1, 1].map(q => { const c = new T.CylinderGeometry(0.008, 0.008, 0.28, 5); c.rotateZ(q * 0.2); c.translate(q * 0.035, -0.32, 0); return c; }); const gs = [h, a, ...s].map(g => g.toNonIndexed()), out = new T.BufferGeometry(); for (const k of ['position', 'normal']) { const f = new Float32Array(gs.reduce((n, g) => n + g.attributes[k].array.length, 0)); let o = 0; for (const g of gs) { f.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(f, 3)); } return out; })();
  const rackets = new T.InstancedMesh(rk, new T.MeshStandardMaterial({ color: '#c33b2f', roughness: 0.4 }), 6), strings = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); x.strokeStyle = 'rgba(245,245,235,.95)'; x.lineWidth = 1.6; for (let i = 0; i <= 64; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } const g = new T.CircleGeometry(0.128, 16); g.scale(1, 1.25, 1); g.translate(0, -0.62, 0); return new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: new T.CanvasTexture(k), transparent: true, side: T.DoubleSide, depthWrite: false }), 6); })();
  for (const m of [rackets, strings]) { m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); group.add(m); } rackets.castShadow = true; rackets.name = 'tennis:rackets';
  const balls = new T.InstancedMesh(new T.SphereGeometry(phone ? 0.05 : 0.042, 10, 8), new T.MeshStandardMaterial({ color: '#d7ee3a', roughness: 0.7, emissive: '#5b6a10', emissiveIntensity: 0.5 }), 2); balls.frustumCulled = false; balls.castShadow = true; balls.name = 'tennis:balls'; group.add(balls); // drawn a little larger than the real 67 mm so that it can be followed

  // ---------------------------------------------------------------- the games. a runs along the court (net at 0), b across it
  const games = [{ court: list[Math.min(1, list.length - 1)], W: WS, who: [[people[0]], [people[1]]] }, { court: list[Math.min(3, list.length - 1)], W: WD, who: [[people[2], people[3]], [people[4], people[5]]] }].slice(0, Math.min(2, list.length));
  const S = { games, bounces: 0, shots: 0, serves: 0, outs: 0, rallies: 0, nets: 0, fore: 0, back: 0, longest: 0, maxRun: 0, minNet: 9, maxGap: 0 };
  games.forEach((g, i) => { g.t = 0; g.server = i; g.first = 0; g.side = 1; g.ball = { a: 0, b: 0, h: 1, live: false }; g.who.forEach((side, k) => side.forEach((p, j) => { p.s = k ? 1 : -1; p.j = j; p.g = g; p.a = p.s * (L + 0.6); p.b = side.length > 1 ? (j ? 2.6 : -2.6) : 0; p.v = 0; p.h = 0; p.va = p.vb = 0; p.swing = null; })); begin(g); });
  function begin(g) { // walk to places for the next point
    g.phase = 'ready'; g.t = 0; const S0 = g.who[g.server], R0 = g.who[1 - g.server], sv = S0[g.first % S0.length]; g.sv = sv; g.shots = 0; g.side = -g.side; const s = sv.s; // court: right or left of the centre mark, seen by the server
    const b0 = s * g.side; sv.ta = s * (L + 0.35); sv.tb = b0 * 1.0; const rc = R0[g.shotsToggle ? 1 : 0] || R0[0]; g.shotsToggle = !g.shotsToggle; g.rc = rc; rc.ta = -s * (L + 0.9); rc.tb = -b0 * (g.W - 0.7); for (const p of S0) if (p !== sv) { p.ta = s * 3.2; p.tb = -b0 * 2.6; } for (const p of R0) if (p !== rc) { p.ta = -s * 6.6; p.tb = b0 * 2.4; }
    g.ball.live = false; g.ball.hold = sv;
  }
  // exact flights: from (a0,b0,h0) at time 0 to a bounce at (a1,b1), then up again until the racket meets it
  function flight(g, a0, b0, h0, a1, b1, speed) {
    const d = Math.hypot(a1 - a0, b1 - b0); let t1 = d / speed, vy; for (let k = 0; k < 40; k++) { vy = (R - h0 + G * t1 * t1 / 2) / t1; const tn = -a0 / (a1 - a0) * t1, hn = h0 + vy * tn - G * tn * tn / 2; if (hn > 1.12) { S.minNet = Math.min(S.minNet, hn); break; } t1 *= 1.04; }
    const up = (G * t1 - vy) * 0.74, ka = (a1 - a0) / t1 * 0.55, kb = (b1 - b0) / t1 * 0.55, peak = up * up / 2 / G + R, hc = Math.min(1.12, peak * 0.985), t2 = (up - Math.sqrt(Math.max(0, up * up - 2 * G * (hc - R)))) / G; // met as it rises or at the top of the bounce, about waist height
    return { a0, b0, h0, a1, b1, vy, t1, up, ka, kb, t2, T: t1 + t2, a2: a1 + ka * t2, b2: b1 + kb * t2, hc };
  }
  const reach = (hc, back) => { const y = (hc - SH) / ARM, c = Math.sqrt(1 - y * y); return { y, c, f: ARM * 0.6 * c, l: back ? ARM * 0.8 * c - 0.215 : ARM * 0.8 * c + 0.215 }; }; // where the middle of the strings is when the arm is out
  const ballAt = (f, t) => { if (t <= f.t1) { const k = t / f.t1; return [f.a0 + (f.a1 - f.a0) * k, f.b0 + (f.b1 - f.b0) * k, f.h0 + f.vy * t - G * t * t / 2]; } const u = t - f.t1; return [f.a1 + f.ka * u, f.b1 + f.kb * u, R + f.up * u - G * u * u / 2]; };
  function send(g, p, h0, serve) { // choose where the ball goes, and who can get there
    const s = p.s, foes = g.who[s < 0 ? 1 : 0], B = g.ball; let best = null; const net = !serve && g.shots > 2 && rnd() < 0.07;
    for (let k = 0; k < 18; k++) {
      let a1, b1, sp; if (serve) { a1 = -s * (SV - 0.4 - rnd() * 1.3); b1 = -s * g.side * (0.5 + rnd() * 3.1); sp = 27 + rnd() * 5; } else { a1 = -s * (L - 0.7 - rnd() * 4.2); b1 = (rnd() * 2 - 1) * (g.W - 0.55); sp = 13 + rnd() * 5; }
      const f = flight(g, B.a, B.b, h0, a1, b1, sp); if (Math.abs(f.a2) > end(g, f.a2) - 1.35 || Math.abs(f.b2) > 6.4) continue;
      let who = null, need = 1e9; for (const o of foes) { if (serve && o !== g.rc) continue; if (Math.abs(o.a) < 5 && !serve) continue; const d = Math.max(0, Math.hypot(f.a2 - o.a, f.b2 - o.b) - 0.8) / f.T; if (d < need) { need = d; who = o; } }
      if (!who) continue; const near = foes.some(o => o !== who && Math.abs(o.b - (f.b0 + (f.b1 - f.b0) * clamp((o.a - f.a0) / (f.a1 - f.a0), 0, 1))) < 1.2 && Math.abs(o.a) < 7); if (near) continue;
      const score = need > 5.4 ? 20 + need : Math.abs(need - 3.2) + rnd(); if (!best || score < best.score) best = { score, f, who, need };
    }
    if (!best) { const f = flight(g, B.a, B.b, h0, -s * (serve ? SV - 1 : L - 3), serve ? -s * g.side * 2 : clamp(foes[0].b, -2, 2), serve ? 26 : 14); const who = serve ? g.rc : foes.reduce((m, o) => Math.hypot(f.a2 - o.a, f.b2 - o.b) < Math.hypot(f.a2 - m.a, f.b2 - m.b) ? o : m); best = { f, who, need: 0 }; }
    g.f = best.f; g.ft = 0; g.hitter = best.who; g.from = p; if (p.x !== undefined) heard('racket', p.x, p.z); g.phase = 'rally'; g.bounced = false; g.shots++; S.shots++; S.longest = Math.max(S.longest, g.shots); g.won = best.need > 5.6 || (!serve && g.shots > 9 && rnd() < 0.4); if (net) { const f = g.f, tn = f.t1 * -f.a0 / (f.a1 - f.a0); g.netAt = tn; f.vy = (0.55 - f.h0 + G * tn * tn / 2) / tn; } else g.netAt = null;
    const o = best.who, f = best.f, fb = f.b2 - o.b, back = (o.j + g.shots) % 3 === 0 ? fb * -o.s < 0.4 : fb * -o.s < -1.4; // right-handed: the forehand side is to the player's right
    o.back = back; S[back ? 'back' : 'fore']++; const right = -o.s; /* facing the net from the +a end, the right hand is towards -b */ const rc = reach(f.hc, back); o.ta = clamp(f.a2 + o.s * rc.f, 0.5 - g.court.lo, g.court.hi - 0.5); o.tb = f.b2 - right * (back ? -rc.l : rc.l); /* where the outstretched racket will be */ o.arrive = f.T - 0.12; if (g.won) { o.ta = o.a + (o.ta - o.a) * 0.6; o.tb = o.b + (o.tb - o.b) * 0.6; }
    for (const k of g.who.flat()) if (k !== o && k !== p) { if (g.who[0].length > 1) { k.tb = clamp(k.b + (f.b1 - k.b) * 0.12, -4, 4); } } p.ta = p.s * (g.who[0].length > 1 && Math.abs(p.a) < 6 ? 4 : L + 0.5); p.tb = g.who[0].length > 1 ? Math.sign(p.b || 1) * 2.4 : 0; if (serve) p.wait = 0.35;
  }
  // the score, kept as in a real game: points, then games. A side is the pair of players at one end
  const point = (g, p) => { const w = g.who[0].includes(p) ? 0 : 1, s = g.score || (g.score = { p: [0, 0], g: [0, 0] }); s.p[w]++; if (s.p[w] > 3 && s.p[w] - s.p[1 - w] > 1) { s.g[w]++; s.p = [0, 0]; if (s.g[w] > 5 && s.g[w] - s.g[1 - w] > 1) s.g = [0, 0]; } };
  const CALL = [0, 15, 30, 40], score = () => games.map(g => { const s = g.score || { p: [0, 0], g: [0, 0] }, [a, b] = s.p; return { games: s.g.slice(), points: a > 2 && b > 2 ? (a === b ? 'deuce' : 'advantage') : CALL[Math.min(3, a)] + '–' + CALL[Math.min(3, b)], doubles: g.who[0].length > 1 }; });
  const end = (g, a) => a > 0 ? g.court.hi : g.court.lo;
  function step(dt) {
    for (const g of games) {
      g.t += dt; const B = g.ball;
      if (g.phase === 'ready') { const all = g.who.flat(), far = Math.max(...all.map(p => Math.hypot(p.ta - p.a, p.tb - p.b))); if (g.t > 3.2 && far < 0.35) { g.phase = 'toss'; g.t = 0; S.serves++; } B.hold = g.sv; }
      else if (g.phase === 'toss') { const p = g.sv; p.serve = g.t; if (g.t > 0.35) { const u = g.t - 0.35; B.hold = null; B.live = true; B.a = p.a - p.s * 0.35; B.b = p.b + p.s * 0.12; B.h = 1.75 + 5.1 * u - G * u * u / 2; } if (g.t >= 1.18) { B.h = 2.5; send(g, p, B.h, true); } }
      else if (g.phase === 'rally') {
        g.ft += dt; const f = g.f; if (g.netAt !== null && g.ft >= g.netAt) { g.phase = 'dead'; g.t = 0; S.nets++; point(g, g.hitter); B.va = Math.sign(-f.a0) * -0.5; B.vb = 0; B.vh = 0; B.a = -Math.sign(-f.a0) * 0.12; B.h = 0.55; }
        else { if (!g.bounced && g.ft >= f.t1) { g.bounced = true; S.bounces++; if (Math.abs(f.a1) > L + 0.05 || Math.abs(f.b1) > g.W + 0.05) S.outs++; const [x, z] = g.court.at(f.a1, f.b1); heard('bounce', x, z); } [B.a, B.b, B.h] = ballAt(f, Math.min(g.ft, f.T)); const o = g.hitter; if (g.ft >= f.T) { if (g.won) { g.phase = 'dead'; g.t = 0; point(g, g.from); B.va = f.ka; B.vb = f.kb; B.vh = f.up - G * f.t2; } else { S.maxGap = Math.max(S.maxGap, Math.abs(Math.hypot(o.a - B.a, o.b - B.b))); B.h = f.hc; o.swing = 0.0001; o.hc = f.hc; o.wasBack = o.back; send(g, o, f.hc, false); } } }
      } else if (g.phase === 'dead') { // it bounces to rest inside the fence; then somebody picks it up
        const st = B.h <= R + 0.001 && Math.abs(B.vh) < 0.4; if (!st) { B.vh -= G * dt; B.h += B.vh * dt; if (B.h < R) { B.h = R; B.vh = Math.abs(B.vh) < 0.8 ? 0 : -B.vh * 0.6; B.va *= 0.75; B.vb *= 0.75; } } else { B.h = R; B.vh = 0; const k = Math.max(0, 1 - 1.4 * dt); B.va *= k; B.vb *= k; } B.a += B.va * dt; B.b += B.vb * dt; { const e = end(g, B.a) - 0.15; if (Math.abs(B.a) > e) { B.a = Math.sign(B.a) * e; B.va *= -0.3; } } if (Math.abs(B.b) > 6.9) { B.b = Math.sign(B.b) * 6.9; B.vb *= -0.3; }
        if (g.t > 1.2) { const all = g.who.flat(); if (!g.fetch) g.fetch = all.filter(p => p.a * B.a > 0 || Math.abs(B.a) < 0.05).reduce((m, p) => !m || Math.hypot(p.a - B.a, p.b - B.b) < Math.hypot(m.a - B.a, m.b - B.b) ? p : m, null) || all[0]; const p = g.fetch, sd = p.s; p.ta = clamp(B.a + sd * 0.35, 0.45 - g.court.lo, g.court.hi - 0.45); p.tb = B.b; if (Math.hypot(p.a - p.ta, p.b - p.tb) < 0.3) { p.stoop = (p.stoop || 0) + dt; if (p.stoop > 0.7) { B.live = false; B.hold = p; p.stoop = 0; g.fetch = null; S.rallies++; if (S.rallies % 3 === 0) { g.server = 1 - g.server; g.first++; } begin(g); } } }
      }
      for (const p of g.who.flat()) {
        let da = p.ta - p.a, db = p.tb - p.b; const d = Math.hypot(da, db); let want = d < 0.06 ? 0 : g.phase === 'rally' ? 3.6 : 1.7; if (g.phase === 'rally' && g.hitter === p) want = Math.min(6.4, d / Math.max(0.12, p.arrive - g.ft)); if (g.phase === 'dead' && g.fetch === p) want = 2.6; if (p.wait > 0) { p.wait -= dt; want = 0; } if (want * dt > d) want = d / dt; if (d > 1e-4) { da *= want / d; db *= want / d; } else da = db = 0;
        for (const o of g.who.flat()) if (o !== p) { const x = p.a - o.a, y = p.b - o.b, q = Math.hypot(x, y); if (q < 1.1 && q > 1e-3) { da += x / q * (1.1 - q) * 5; db += y / q * (1.1 - q) * 5; } }
        const k = g.hitter === p && g.phase === 'rally' ? 1 : Math.min(1, dt * 8); p.va += (da - p.va) * k; p.vb += (db - p.vb) * k; p.a += p.va * dt; p.b += p.vb * dt; if (p.a * p.s < 0.6) p.a = p.s * 0.6; p.a = clamp(p.a, 0.4 - g.court.lo, g.court.hi - 0.4); p.v = Math.hypot(p.va, p.vb); S.maxRun = Math.max(S.maxRun, p.v); p.ph += dt * (2.2 + p.v * 1.75) * (p.v > 0.2 ? 1 : 0);
        const ball = B.live ? Math.atan2(B.a - p.a, B.b - p.b) : Math.atan2(-p.s, 0), play = g.phase === 'rally' || g.phase === 'toss' || g.phase === 'ready' && p.v < 0.3, face = g.phase === 'rally' && g.hitter === p && g.f.T - g.ft < 0.45 ? Math.atan2(-p.s, 0) : play ? Math.atan2(-p.s, 0) + clamp(Math.atan2(Math.sin(ball - Math.atan2(-p.s, 0)), Math.cos(ball - Math.atan2(-p.s, 0))), -0.5, 0.5) : p.v > 0.3 ? Math.atan2(p.va, p.vb) : p.ha ?? 0; let dh = face - (p.ha ?? face); dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.ha = (p.ha ?? face) + dh * Math.min(1, dt * 8);
        if (p.swing) { p.swing += dt; if (p.swing > 0.55) p.swing = null; } if (p !== g.sv || g.phase !== 'toss') { if (p.serve) { p.serve += dt; if (p.serve > 1.75) p.serve = 0; } }
      }
    }
  }

  // ---------------------------------------------------------------- pose: rest, back swing, contact with the ball itself, follow through
  const inv = new T.Matrix4(), V = new T.Vector3(), O = new T.Matrix4(), mix = kit.lerp3, ease = t => t * t * (3 - 2 * t), OFF = new T.Matrix4().makeTranslation(0, -0.27, 0), W = new T.Matrix4(), bend = new T.Matrix4();
  function pose() {
    games.forEach((g, gi) => {
      const c = g.court, B = g.ball, [bx, bz] = c.at(B.a, B.b), by = Y(bx, bz) + B.h;
      for (const p of g.who.flat()) {
        const i = people.indexOf(p), [x, z] = c.at(p.a, p.b), fa = Math.sin(p.ha || 0), fb = Math.cos(p.ha || 0), hx = c.u[0] * fa + c.v[0] * fb, hz = c.u[1] * fa + c.v[1] * fb; p.x = x; p.y = Y(x, z); p.z = z; p.h = Math.atan2(hx, hz); p.twist = 0; p.crouch = 0; p.split = 0; p.lean = 0; p.look = 0;
        const rest = [[[-0.12, -0.9, 0.2], [0.35, 0.05, 1]], [[-0.1, -0.9, 0.15], [0.35, 0.2, 1]]]; let L0 = rest[0], R0 = rest[1], w = 0.55, tilt = 0.3; L0 = [[0.12, -0.9, 0.2], [-0.45, 0.05, 1]];
        if (g.phase === 'rally') { p.crouch = p.v < 1 ? 0.32 : 0.1; }
        const t = g.phase === 'rally' && g.hitter === p ? g.ft - g.f.T : p.swing ? p.swing : null; // seconds from contact
        if (t !== null && t > -0.75 && !(g.hitter === p && g.won)) {
          const bk = p.swing ? p.wasBack : p.back; const sd = bk ? 1 : -1; // the player's right is -x
          const back = bk ? [0.75, -0.25, -0.55] : [-0.8, -0.2, -0.75], rc = reach(p.swing ? p.hc : g.f.hc, bk), hit = [(bk ? 0.8 : -0.8) * rc.c, rc.y, 0.6 * rc.c], foll = bk ? [-0.7, 0.35, 0.7] : [0.55, 0.45, 0.75], d = t < -0.28 ? mix([-0.1, -0.6, 0.6], back, ease(clamp((t + 0.75) / 0.42, 0, 1))) : t < 0 ? mix(back, hit, ease((t + 0.28) / 0.28)) : t < 0.25 ? mix(hit, foll, ease(t / 0.25)) : mix(foll, [-0.1, -0.7, 0.6], ease((t - 0.25) / 0.3));
          R0 = [d, d]; w = 0.05; tilt = 0; p.twist = (t < -0.28 ? -sd * -0.55 * clamp((t + 0.75) / 0.42, 0, 1) : t < 0.25 ? mix([sd * 0.55, 0, 0], [-sd * 0.5, 0, 0], ease((t + 0.28) / 0.53))[0] : -sd * 0.5 * (1 - (t - 0.25) / 0.3)); p.split = 0.8 * clamp(1 - Math.abs(t) / 0.5, 0, 1); p.crouch = 0.22; if (bk) L0 = [[0.1, -0.6, 0.6], [d[0], d[1], d[2]]]; else L0 = [[0.6, -0.2, 0.6], [0.3, 0.2, 0.9]];
        }
        if (p.serve) { const s = p.serve, up = [0.15, 1, 0.35]; p.split = 0.7; if (s < 1.18) { const k = ease(clamp(s / 0.45, 0, 1)); L0 = [mix([0.1, -0.7, 0.6], up, k), mix([0, -0.3, 1], up, k)]; if (s > 0.8) L0 = [mix(up, [0.2, -0.4, 0.6], ease((s - 0.8) / 0.38)), mix(up, [-0.2, 0, 0.8], ease((s - 0.8) / 0.38))]; const cock = [[-0.9, 0.25, -0.35], [0.1, 1, -0.5]], top = [[-0.2, 1, 0.12], [-0.05, 1, 0.2]]; if (s < 0.75) { const q = ease(s / 0.75); R0 = [mix([-0.2, -0.9, 0.2], cock[0], q), mix([-0.2, -0.4, 0.8], cock[1], q)]; } else if (s < 1) { R0 = [cock[0], mix(cock[1], [0.2, -0.5, -0.9], ease((s - 0.75) / 0.25))]; } else { const q = ease((s - 1) / 0.18); R0 = [mix(cock[0], top[0], q), mix([0.2, -0.5, -0.9], top[1], q)]; } w = 0; tilt = 0; p.look = -0.5 * clamp(s * 2, 0, 1); p.lean = s < 0.9 ? -0.12 : 0.05; p.twist = s < 0.9 ? -0.5 : -0.5 + 0.7 * clamp((s - 0.9) / 0.28, 0, 1); }
          else { const q = ease(clamp((s - 1.18) / 0.35, 0, 1)); R0 = [mix([-0.2, 1, 0.12], [0.45, -0.7, 0.5], q), mix([-0.05, 1, 0.2], [0.6, -0.7, 0.4], q)]; p.lean = 0.25 * (1 - Math.abs(q - 0.5) * 2) + 0.1; p.twist = 0.3 * (1 - q); w = 0; tilt = 0; } }
        if (p.stoop > 0 || (g.phase === 'dead' && g.fetch === p && Math.hypot(p.a - p.ta, p.b - p.tb) < 0.5)) { const k = Math.sin(clamp((p.stoop || 0) / 0.7, 0, 1) * Math.PI); p.crouch = 0.9 * k; p.lean = 0.75 * k; L0 = [[0.1, -1, 0.4 * k], [0, -1, 0.35 * k]]; }
        p.arms = [L0, R0]; kit.draw(p, i);
        // the racket carries on from the forearm; at contact its face looks along the shot. While waiting it is held up in front
        W.copy(p.hand[1]).multiply(OFF); if (tilt || w) W.multiply(bend.makeRotationX(-w - tilt)); else W.multiply(bend.makeRotationY(Math.PI / 2 * 0)); rackets.setMatrixAt(i, W); strings.setMatrixAt(i, W);
        if (B.hold === p && !B.live) { V.set(0, -0.31, 0.03).applyMatrix4(p.hand[0]); B.p = [V.x, V.y, V.z]; }
      }
      const at = B.live || !B.p ? [bx, by, bz] : B.p; O.makeTranslation(...at); balls.setMatrixAt(gi, O);
    });
    kit.flush(); for (const m of [rackets, strings, balls]) m.instanceMatrix.needsUpdate = true; void inv;
  }
  const box = new T.Sphere(new T.Vector3(mid[0], terrain.surface(...mid) + 1, mid[1]), 32), fr = new T.Frustum(), vp = new T.Matrix4(), RANGE = phone ? 200 : 330, movers = [rackets, strings, balls]; let seen = null;
  function update(dt, camera, still = false) {
    const D = camera.position.distanceTo(box.center); vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(vp); const inView = fr.intersectsSphere(box); group.visible = D < 600 && inView; const on = D < RANGE && inView; if (on !== seen) { seen = on; kit.show(on); for (const m of movers) m.visible = on; } if (!on) return;
    if (!still) { let t = Math.min(dt, 0.1); while (t > 1e-4) { const h = Math.min(t, 1 / 60); step(h); t -= h; } } pose();
  }
  for (let i = 0; i < 1200; i++) step(1 / 60); pose();
  return { update, step, pose, state: S, courts: list, solid, group, people, score };
}

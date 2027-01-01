// Showing the way: arrows on the ground ahead, a ring and a marker at the destination, and the next turn in words, with the distance and the time that are left.
import { T, clamp, wrapAngle } from './util.js';
const N = 16, GAP = 3.2; // arrows, and metres between them
export class Guide {
  constructor(scene, surface, { onState }) {
    this.surface = surface; this.onState = onState; this.active = null; const g = this.group = new T.Group(); g.name = 'guide'; g.visible = false; scene.add(g);
    const s = new T.Shape(); [[0, 0.62], [0.62, 0], [0.62, -0.36], [0, 0.24], [-0.62, -0.36], [-0.62, 0]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const geo = new T.ShapeGeometry(s); geo.rotateX(Math.PI / 2);
    const mat = this.mat = new T.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.92, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, toneMapped: false });
    this.arrows = new T.InstancedMesh(geo, mat, N); this.arrows.frustumCulled = false; this.arrows.name = 'guide:arrows'; this.arrows.renderOrder = 4; g.add(this.arrows);
    const ring = this.ring = new T.Mesh(new T.RingGeometry(1.15, 1.5, 40), mat); ring.rotation.x = -Math.PI / 2; ring.name = 'guide:ring'; ring.renderOrder = 4; g.add(ring);
    const pin = this.pin = new T.Mesh(new T.ConeGeometry(0.42, 1.0, 4), new T.MeshBasicMaterial({ color: '#ff7a1a', toneMapped: false })); pin.rotation.x = Math.PI; pin.name = 'guide:pin'; g.add(pin); this.t = 0;
  }
  // mode: walk or drive. line: { pts, kind, seconds }. plan(x, z) works the way out again when the visitor leaves it
  start({ mode, name, line, plan, goal, side = null, steps = true }) { this.active = { mode, name, plan, goal, side, steps, again: 0 }; this.take(line); this.group.visible = true; this.emit(); }
  take(l) { const A = this.active, p = l.pts; A.line = l; A.i = 0; A.cum = [0]; for (let k = 1; k < p.length; k++) A.cum.push(A.cum[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); A.total = A.cum[p.length - 1]; A.s = 0; A.off = 0; A.sec = l.seconds || A.total / 6.2; A.moves = turns(p, A.cum, l.kind, A.mode); A.far = 0; }
  stop(why = 'stopped') { if (!this.active) return; const a = this.active; this.active = null; this.group.visible = false; this.onState({ active: null, why, name: a.name, mode: a.mode }); }
  get route() { return this.active && this.active.line.pts; }
  at(s) { const A = this.active, c = A.cum, p = A.line.pts; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; } const l = c[hi] - c[lo] || 1, t = clamp((s - c[lo]) / l, 0, 1); return [p[lo][0] + (p[hi][0] - p[lo][0]) * t, p[lo][1] + (p[hi][1] - p[lo][1]) * t, Math.atan2(p[hi][0] - p[lo][0], p[hi][1] - p[lo][1]), A.line.kind ? A.line.kind[hi] : 0]; }
  update(dt, me, still = false) {
    const A = this.active; if (!A) return; const p = A.line.pts, c = A.cum;
    // where we are along the way: look a little behind and up to sixty metres ahead, so that a way that comes back past itself is not cut short
    let bd = 1e9, bs = A.s; for (let k = Math.max(0, A.i - 3); k + 1 < p.length && c[k] < A.s + 60; k++) { const dx = p[k + 1][0] - p[k][0], dz = p[k + 1][1] - p[k][1], l2 = dx * dx + dz * dz || 1e-9, t = clamp(((me.x - p[k][0]) * dx + (me.z - p[k][1]) * dz) / l2, 0, 1), d = Math.hypot(p[k][0] + dx * t - me.x, p[k][1] + dz * t - me.z) + Math.abs(c[k] - A.s) * 0.01; if (d < bd) { bd = d; bs = c[k] + Math.sqrt(l2) * t; A.i = k; } }
    A.s = bs; A.off = bd; const left = A.total - A.s, near = A.mode === 'walk' ? 2.2 : 8; if (left < near && bd < (A.mode === 'walk' ? 3 : 9)) { this.stop('arrived'); return; }
    // off the way for a couple of seconds: find a new one from here
    const lim = A.mode === 'walk' ? 9 : 16; A.again -= dt; A.far = bd > lim ? A.far + dt : 0; if (A.far > 1.6 && A.again <= 0) { A.again = 4; const l = A.plan(me.x, me.z); if (l && l.pts.length > 1) { this.take(l); A.new = (A.new || 0) + 1; this.emit(); } }
    if (!still) this.t += dt; this.draw(me); if (this.t - (this.told || 0) > 0.25 || still || this.t < (this.told || 0)) { this.told = this.t; this.emit(); }
  }
  draw(me) {
    const A = this.active, O = this.O || (this.O = new T.Object3D()), k = A.mode === 'walk' ? 0.62 : 1.25, gap = A.mode === 'walk' ? GAP * 0.72 : GAP * 1.6, flow = (this.t * 1.4) % gap; let n = 0; const s0 = A.s + (A.mode === 'walk' ? 1.6 : 7);
    for (let i = 0; i < N; i++) { const s = Math.ceil(s0 / gap) * gap + i * gap - gap + flow; if (s < s0 || s > A.total - 1) continue; const [x, z, h, kd] = this.at(s), sd = A.side ? A.side(x, z, h) : 0, X = x - Math.cos(h) * sd, Z = z + Math.sin(h) * sd, y = this.surface(X, Z, kd, me), y2 = this.surface(X + Math.sin(h) * 0.5, Z + Math.cos(h) * 0.5, kd, me); O.position.set(X, y + 0.05, Z); O.rotation.order = 'YXZ'; O.rotation.set(-Math.atan2(y2 - y, 0.5), h, 0); O.scale.setScalar(k * clamp((i + 1) / 2, 0.6, 1) * clamp((N - i) / 5, 0.3, 1)); O.updateMatrix(); this.arrows.setMatrixAt(n++, O.matrix); }
    this.arrows.count = n; this.arrows.instanceMatrix.needsUpdate = true; const e = this.at(A.total), y = this.surface(e[0], e[1], e[3], me); this.ring.position.set(e[0], y + 0.06, e[1]); const q = 1 + Math.sin(this.t * 2.4) * 0.07; this.ring.scale.set(q * (A.mode === 'walk' ? 0.8 : 1.6), q * (A.mode === 'walk' ? 0.8 : 1.6), 1); this.pin.position.set(e[0], y + 3.1 + Math.sin(this.t * 2.4) * 0.15, e[1]); this.pin.rotation.y = this.t;
  }
  // what comes next, in words
  next() { const A = this.active; if (!A) return null; const left = A.total - A.s, m = A.moves.find(q => q.s > A.s + (A.mode === 'walk' ? 1 : 4)); return m && m.s < A.total - 3 ? { in: m.s - A.s, text: m.text, icon: m.icon } : { in: left, text: 'Arrive at ' + A.name, icon: '●' }; }
  emit() { const A = this.active; if (!A) return; const left = Math.max(0, A.total - A.s); this.onState({ active: A, left, seconds: A.sec * left / Math.max(1, A.total), next: this.next(), off: A.off }); }
}
export const metres = m => m > 950 ? (m / 1000).toFixed(1) + ' km' : m > 95 ? Math.round(m / 10) * 10 + ' m' : Math.max(1, Math.round(m / 5) * 5) + ' m';
export const minutes = s => s < 50 ? 'under a minute' : Math.round(s / 60 + 0.05) + ' min';
// the places where the way turns, or where it takes to steps
export function turns(p, cum, kind, mode) {
  const out = [], R = mode === 'walk' ? 4 : 9, pt = s => { let k = 1; while (k < p.length - 1 && cum[k] < s) k++; const t = clamp((s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), 0, 1); return [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t]; }, L = cum[cum.length - 1];
  const raw = []; for (let s = R; s < L - R; s += 1) { const a = pt(s - R), b = pt(s), c = pt(s + R), d = wrapAngle(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1])); raw.push([s, d]); }
  for (let i = 0; i < raw.length; i++) { const [s, d] = raw[i], lim = mode === 'walk' ? 0.62 : 0.7; if (Math.abs(d) < lim) continue; let j = i, best = i; while (j < raw.length && Math.abs(raw[j][1]) >= lim && Math.sign(raw[j][1]) === Math.sign(d)) { if (Math.abs(raw[j][1]) > Math.abs(raw[best][1])) best = j; j++; } const a = raw[best][1], left = a > 0, sharp = Math.abs(a) > 2.1; out.push({ s: raw[best][0], text: Math.abs(a) < 0.95 ? 'Bear ' + (left ? 'left' : 'right') : sharp ? 'Turn sharp ' + (left ? 'left' : 'right') : 'Turn ' + (left ? 'left' : 'right'), icon: Math.abs(a) < 0.95 ? (left ? '↖' : '↗') : left ? '←' : '→' }); i = j; }
  if (kind && mode === 'walk') for (let i = 1; i < kind.length; i++) { if (kind[i] === 1 && kind[i - 1] !== 1) out.push({ s: cum[i - 1], text: 'Take the steps', icon: '☰' }); if (kind[i] === 2 && kind[i - 1] !== 2) { let e = i; while (e + 1 < kind.length && kind[e + 1] === 2) e++; if (cum[e] - cum[i - 1] < 22 && cum[i - 1] > 2) out.push({ s: cum[i - 1], text: 'Cross the road', icon: '⇅' }); } if (kind[i] === 4 && kind[i - 1] !== 4) out.push({ s: cum[i - 1], text: 'Take the steps and the footbridge', icon: '☰' }); if (kind[i] === 3 && kind[i - 1] !== 3) out.push({ s: cum[i - 1], text: 'Go under the road', icon: '⌒' }); }
  return out.sort((a, b) => a.s - b.s).filter((q, i, l) => !i || q.s - l[i - 1].s > 2.5 || q.text !== l[i - 1].text);
}

// Sound, all of it made in the browser: no recordings, so nothing to license. Nothing plays until the visitor switches it on.
//
//   ambience (air under the trees, birds, voices, water) ─┐
//   vehicles (the car, the shuttle, the roads)            ─┼─ master ─ tone (no rumble, softened top) ─ a safety limiter ─ loudspeaker
//   effects  (footsteps, doors, the indicator)            ─┘
//
// The first version was made of loops of filtered noise, and that is what hiss is. Now nothing loops above about 400 Hz: leaves are separate soft rustles, water is drops,
// voices are syllables, engines are harmonics and footsteps are dull thuds. The one deep noise loop left is the rumble of a road and of tyres, twice filtered.
import { clamp } from './util.js';
export const LEVELS = { master: 0.4, ambience: 0.2, vehicles: 0.25, effects: 0.2 }; // what a first visit gets
export class Sound {
  constructor() { this.on = false; this.levels = { ...LEVELS }; this.ctx = null; this.level = {}; this.due = { leaf: 0.5, drop: 0.2, talk: 0.4 }; this.f = {}; }
  start() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, to, g = 0, q = 0.7) => { const l = c.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; l.gain.value = g; l.connect(to); return l; };
    // the limiter is for safety only: at ordinary levels nothing comes near it, so the sound is not squeezed
    const lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.2; lim.connect(c.destination);
    const top = filt('lowpass', 7000, filt('highshelf', 2800, filt('highpass', 62, lim), -5)); this.out = gain(0, top);
    this.bus = { ambience: gain(this.levels.ambience, this.out), vehicles: gain(this.levels.vehicles, this.out), effects: gain(this.levels.effects, this.out) }; this.birdOut = filt('lowpass', 4600, this.bus.ambience, 0, 0.5);
    const n = c.sampleRate * 4, buf = this.noise = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 14; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } // the end runs into the beginning
    const pan = (g, to) => { const p = c.createStereoPanner ? c.createStereoPanner() : null; if (p) { g.connect(p); p.connect(to); } else g.connect(to); return p && p.pan; };
    const bed = (name, bus, f) => { const s = c.createBufferSource(), g = c.createGain(), l2 = filt('lowpass', f, g), l1 = filt('lowpass', f, l2); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(l1); s.start(0, Math.random() * 2); const both = { setTargetAtTime: (...a) => { l1.frequency.setTargetAtTime(...a); l2.frequency.setTargetAtTime(...a); } }; this[name] = { name, f: both, g: g.gain, p: pan(g, this.bus[bus]) }; };
    // an engine is a note with softer and softer harmonics, and a second one a hair out of tune so that it lives
    const wave = c.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.62, 0.3, 0.2, 0.1, 0.06, 0.03, 0.015]));
    const motor = name => { const g = c.createGain(), l = filt('lowpass', 260, g), o = [[1, 0.6], [1.007, 0.35], [0.5, 0.4]].map(([m, v]) => { const q = c.createOscillator(); q.setPeriodicWave(wave); q.frequency.value = 30; q.connect(gain(v, l)); q.start(); return [q.frequency, m]; }); g.gain.value = 0; this[name] = { name, o, f: l.frequency, g: g.gain, p: pan(g, this.bus.vehicles) }; };
    bed('air', 'ambience', 190); bed('road', 'vehicles', 300); bed('tyres', 'vehicles', 240); motor('car'); motor('bus8');
  }
  rest(v) { if (this.ctx) { if (v) this.ctx.suspend(); else if (this.on) this.ctx.resume(); } } // while the page is paused
  toggle(v = !this.on) { if (v && !this.ctx) this.start(); this.on = v; if (this.ctx) { if (v) this.ctx.resume(); this.out.gain.setTargetAtTime(v ? this.levels.master : 0, this.ctx.currentTime, v ? 0.5 : 0.12); if (!v) setTimeout(() => { if (!this.on && this.ctx.state === 'running') this.ctx.suspend(); }, 900); } return this.on; }
  // which: master, ambience, vehicles or effects; v from 0 to 1
  set(which, v) { this.levels[which] = clamp(v, 0, 1); if (!this.ctx) return; if (which === 'master') { if (this.on) this.out.gain.setTargetAtTime(this.levels.master, this.ctx.currentTime, 0.08); } else this.bus[which].gain.setTargetAtTime(this.levels[which], this.ctx.currentTime, 0.08); }
  get volume() { return this.levels.master; }
  setVolume(v) { this.set('master', v); }
  place(a, g, pan, bus, src) { const c = this.ctx, to = this.bus[bus]; a.connect(g); let p = null; if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to); src.onended = () => { try { src.disconnect(); a.disconnect(); g.disconnect(); if (p) p.disconnect(); } catch (e) { /* gone already */ } }; }
  tone(f0, f1, len, vol, { pan = 0, type = 'sine', when = 0, bus = 'effects', low = 0 } = {}) { const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); let a = o; if (low) { a = c.createBiquadFilter(); a.type = 'lowpass'; a.frequency.value = low; o.connect(a); } this.place(a, g, pan, bus, o); o.start(t); o.stop(t + len + 0.03); }
  // a soft knock or rustle: a moment of dull noise with a rounded beginning
  hit(freq, len, vol, { pan = 0, when = 0, bus = 'effects', soft = 0.004 } = {}) { const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; l.type = 'lowpass'; l.frequency.value = freq; l.Q.value = 0.6; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + soft + len); s.connect(l); this.place(l, g, pan, bus, s); s.start(t, Math.random() * 3, soft + len + 0.05); }
  // one footstep: heel, then the ball of the foot, by what is underfoot
  foot(kind, side, fast) { const v = (fast ? 1.25 : 1) * (0.8 + Math.random() * 0.35), [f, len, vol] = { hard: [820, 0.055, 0.45], paving: [740, 0.06, 0.45], gravel: [1300, 0.1, 0.36], grass: [330, 0.1, 0.5], wood: [700, 0.12, 0.42] }[kind] || [600, 0.06, 0.5], r = 0.9 + Math.random() * 0.2, pan = side * 0.12; this.hit(f * r, len, vol * v, { pan }); this.tone(105 * r, 62, 0.07, 0.1 * v, { pan }); this.hit(f * 0.75 * r, len * 1.2, vol * 0.5 * v, { pan, when: fast ? 0.035 : 0.08, soft: 0.01 }); }
  door(kind = 'car') { if (!this.on || !this.ctx) return; if (kind === 'car') { this.hit(340, 0.13, 1.1, { soft: 0.006 }); this.tone(105, 58, 0.16, 0.4); } else { this.hit(300, 0.25, 0.4, { soft: 0.02 }); this.tone(150, 110, 0.1, 0.1, { when: 0.12 }); } }
  tick(hi) { if (this.on && this.ctx) this.tone(hi ? 780 : 620, hi ? 700 : 560, 0.03, 0.12, { type: 'triangle' }); }
  thump(k) { if (this.on && this.ctx) { this.hit(220, 0.14, 0.9 * k, { soft: 0.008 }); this.tone(80, 50, 0.16, 0.3 * k); } }
  // s: what is going on, gathered by main.js once a frame. Every level glides, so that nothing starts or stops with a click
  update(dt, s) {
    if (!this.on || !this.ctx) return; const t = this.ctx.currentTime, set = (p, v, k = 0.3) => { if (p) p.setTargetAtTime(v, t, k); }, vol = (b, v, k = 0.5) => { this.level[b.name] = v; set(b.g, v, k); }, ear = (x, z, r) => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), k = Math.max(0, 1 - d / r); return [k * k, d < 1 ? 0 : clamp((dx * -Math.cos(s.yaw) + dz * Math.sin(s.yaw)) / d, -0.7, 0.7)]; };
    const low = clamp(1 - s.height / 70, 0, 1), ins = this.f.ins = (this.f.ins === undefined ? 1 : this.f.ins) + ((s.cabin ? 0.3 : 1) - (this.f.ins === undefined ? 1 : this.f.ins)) * Math.min(1, dt * 2.5), by = (k, wait) => (this.due[k] -= dt) < 0 && !!(this.due[k] = wait), R = Math.random;
    // ambience: the faintest air, a rustle of leaves now and then, a murmur of voices where people are, drops by the water
    vol(this.air, (0.09 + 0.04 * Math.sin(t * 0.21) * Math.sin(t * 0.08 + 1) + 0.05 * s.wood) * ins, 1.5);
    if (by('leaf', 0.7 + R() * 2.2) && s.wood * low > 0.08) { const p = R() * 1.2 - 0.6, m = 2 + (R() * 3 | 0); for (let i = 0; i < m; i++) this.hit(900 + R() * 700, 0.35 + R() * 0.4, 0.3 * s.wood * low * ins * (0.5 + R()), { pan: p, when: i * (0.12 + R() * 0.2), soft: 0.16, bus: 'ambience' }); }
    const talk = Math.min(1, s.crowd / 9) * low * ins; if (by('talk', 0.13 + R() * 0.32) && talk > 0.05) { const who = R(), f = (who < 0.5 ? 118 : 196) * (0.9 + R() * 0.25); this.tone(f, f * (0.86 + R() * 0.2), 0.1 + R() * 0.13, 0.32 * talk * (0.5 + R() * 0.5), { pan: who * 1.2 - 0.6, type: 'triangle', bus: 'ambience', low: 520 + R() * 420 }); }
    const [wk, wp] = ear(...s.water, 34); if (by('drop', 0.07 + R() * 0.22) && wk > 0.02) { const f = 330 + R() * 620; this.tone(f, f * 1.25, 0.05 + R() * 0.07, 0.26 * wk * ins * (0.3 + R()), { pan: clamp(wp + R() * 0.3 - 0.15, -0.8, 0.8), bus: 'ambience' }); }
    // vehicles
    const [rk, rp] = ear(s.traffic[0], s.traffic[1], 80); vol(this.road, 0.5 * rk * s.traffic[2] * ins, 0.6); set(this.road.p, rp, 0.5); set(this.road.f, 210 + 120 * s.traffic[2], 0.6);
    const v = Math.abs(s.speed), rev = s.engine ? 42 + v % 5.2 * 6 + Math.min(3, v / 5.2) * 6 + s.gas * 7 : 26; for (const [f, m] of this.car.o) set(f, rev * m, 0.16); set(this.car.f, 200 + v * 20 + s.gas * 110, 0.2); const [ck, cp] = s.cabin ? [0.85, 0] : ear(s.car[0], s.car[1], 40); vol(this.car, s.engine ? (0.15 + v * 0.007 + s.gas * 0.07) * ck : 0, 0.3); set(this.car.p, cp); vol(this.tyres, s.engine ? Math.min(0.4, v * (s.rough ? 0.05 : 0.026)) * ck : 0, 0.3); set(this.tyres.f, s.rough ? 200 : 210 + v * 7);
    const [bk, bp] = ear(s.bus[0], s.bus[1], 70), bv = s.bus[2]; for (const [f, m] of this.bus8.o) set(f, (31 + bv % 4.5 * 4 + bv) * m, 0.25); set(this.bus8.f, 170 + bv * 16); vol(this.bus8, 0.42 * bk * ins, 0.6); set(this.bus8.p, bp, 0.4);
    if (s.step) this.foot(s.under, s.step, s.fast);
  }
}

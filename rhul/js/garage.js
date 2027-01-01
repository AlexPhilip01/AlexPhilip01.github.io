// The vehicles the visitor can drive. Each is one of the models that already run about the campus; nothing here is a new design.
// The rest of the page goes on talking to one car: this module stands behind it and changes the body, the size, the axles, the lock and the springs.
import { T, clamp } from './util.js';
import { buildCar } from './vehicle.js';
import { buildCarModel, another, buildBus, carPaint } from './vehicles.js';

const CAR = { pull: 4.2, lock: 0.55, doorAt: [0.1], view: null, springs: {} };
// lock: how far the front wheels turn, in radians; pull: how hard it pulls away, m/s². Sizes come from the model. No make or type is claimed for any of them
export const VEHICLES = [
  { id: 'saloon', name: 'Black saloon', what: 'The car you start with', axles: [1.425, -1.425], len: 4.9, wid: 1.96, R: 0.345, ...CAR },
  { id: 'security', name: 'Security car', what: 'White, with the campus band', kind: 'patrol', ...CAR },
  { id: 'shuttle', name: 'Shuttle bus', what: 'Long and wide: turn late, brake early', kind: 'bus', lock: 0.62, pull: 1.9, doorAt: [3.3, -1], springs: { hz: 1.05, damp: 0.5, pitch: 0.0034, roll: 0.0085 }, view: { dist: 14.5, up: 5.4, eye: [-0.62, 1.66, 3.26] } },
  { id: 'hatch', name: 'Hatchback', what: 'Small, for tight corners', kind: 'hatch', paint: '#8f2a22', ...CAR, lock: 0.60, pull: 3.9 },
  { id: 'suv', name: 'SUV', what: 'Tall, with a wide view', kind: 'suv', paint: '#2f4a55', ...CAR, pull: 3.8, springs: { hz: 1.3, damp: 0.42, pitch: 0.0048, roll: 0.0074 } },
  { id: 'van', name: 'Van', what: 'High seat, no view behind', kind: 'van', paint: '#ecebe5', ...CAR, lock: 0.58, pull: 3.2, springs: { hz: 1.2, damp: 0.44, pitch: 0.0046, roll: 0.0078 } }
];
const GEARS = [0, 4.2, 7.4, 11, 15.5, 99]; // m/s at which the next gear comes in

export function buildGarage({ scene, driver, fleet, sound = null }) {
  const root = new T.Group(); root.name = 'visitor car'; root.rotation.order = 'YXZ'; scene.add(root);
  const saloon = buildCar(), seat = saloon.occ, made = { saloon }; let cur = saloon, spec = VEHICLES[0], night = 0, dials = null, door = 0, want = 0;
  for (const m of Object.values(made)) root.add(m.root);
  function model(q) {
    if (made[q.id]) return made[q.id]; let m;
    if (q.id === 'security') m = another(fleet.cars[0].model, null, false); else if (q.id === 'shuttle') { m = buildBus(); m.occ = m.driver; m.glass = null; } else m = buildCarModel(q.kind, { paint: carPaint(new T.Color(q.paint).convertSRGBToLinear()), badge: false, seat: false });
    m.root.position.set(0, 0, 0); m.root.rotation.set(0, 0, 0); m.root.visible = false; /* seen only once it is taken: a choice refused for want of room must not leave it standing over the present vehicle */ for (const w of m.wheels) { w.hub.rotation.y = 0; w.w.rotation.x = 0; } if (!q.len) { q.len = m.len; q.wid = m.wid; q.axles = m.axles; q.R = m.R; if (!q.view && m.occ) { const p = m.occ.position; q.view = { eye: [p.x, p.y + 0.69, p.z + 0.10] }; } } root.add(m.root); return made[q.id] = m;
  }
  // needles, gear letter: only for the vehicle one sits in, and only seen from the driver's seat
  function instruments() {
    if (dials) { dials.g.parent && dials.g.parent.remove(dials.g); dials = null; } if (!cur.dash) return; const g = new T.Group(); g.position.set(...cur.dash); g.rotation.set(-0.10, Math.PI, 0, 'YXZ'); g.name = 'dials';
    const m = new T.MeshBasicMaterial({ color: new T.Color('#ff7a2e').convertSRGBToLinear() }), hand = x => { const q = new T.Group(), p = new T.PlaneGeometry(0.044, 0.0026); p.translate(0.019, 0, 0); q.add(new T.Mesh(p, m)); const c = new T.Mesh(new T.CircleGeometry(0.0055, 16), new T.MeshBasicMaterial({ color: '#0d1114' })); c.position.z = 0.0006; q.add(c); q.position.set(x, -0.005, 0.0016); g.add(q); return q; };
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const t = new T.CanvasTexture(c), letter = new T.Mesh(new T.PlaneGeometry(0.044, 0.022), new T.MeshBasicMaterial({ map: t, color: '#dfe8ee' })); letter.position.set(0, -0.014, 0.0014); g.add(letter); t.encoding = T.sRGBEncoding;
    dials = { g, mph: hand(-0.085), rev: hand(0.085), c, t, was: '', r: 0.8 }; cur.body.add(g);
  }
  function show() { for (const m of Object.values(made)) m.root.visible = m === cur; cur.occ = seat; }
  function take(id) { // the model and the driving change together
    const q = VEHICLES.find(v => v.id === id); if (!q) return false; const m = model(q); if (m !== cur) { const p = (q.id === 'saloon' ? home : m.occ ? m.occ.position : home); seat.position.copy(p); m.body.add(seat); } cur = m; spec = q; show(); cur.setNight(night); cur.lights(false, false); cur.indicate(false, false); instruments(); return q;
  }
  const home = seat.position.clone(); instruments();
  const car = {
    root, get body() { return cur.body; }, get wheels() { return cur.wheels; }, get occ() { return seat; }, glass: { set visible(v) { if (cur.glass) cur.glass.visible = v; } }, get spec() { return spec; }, get model() { return cur; }, get list() { return VEHICLES; }, made,
    setNight(n) { night = n; cur.setNight(n); }, lights: (a, b) => cur.lights(a, b), indicate: (l, r) => cur.indicate(l, r),
    // change to another vehicle, if there is room for it where this one stands. Returns '' or the reason why not
    choose(id) {
      const q = VEHICLES.find(v => v.id === id); if (!q) return 'There is no such vehicle.'; if (q === spec) return ''; if (Math.abs(driver.v) > 0.4) return 'Stop first, then change the vehicle.'; model(q);
      const was = spec, x = driver.x, z = driver.z, h = driver.h, clear = (X, Z, H) => { if (driver.blockedAt(X, Z, H)) return false; const s = Math.sin(H), c = Math.cos(H); for (const f of [-0.5, -0.17, 0.17, 0.5]) for (const r of [-0.5, 0, 0.5]) if (fleet.hits(X + s * f * q.len - c * r * q.wid, Z + c * f * q.len + s * r * q.wid)) return false; return true; };
      driver.fit(q); let ok = clear(x, z, h); for (const k of [1.5, -1.5, 3, -3, 5, -5]) { if (ok) break; const X = x + Math.sin(h) * k, Z = z + Math.cos(h) * k; if (clear(X, Z, h)) { driver.place(X, Z, h); ok = true; } }
      if (!ok) { driver.resetToRoad(); ok = clear(driver.x, driver.z, driver.h) && Math.hypot(driver.x - x, driver.z - z) < 60; } if (!ok) { driver.fit(was); driver.place(x, z, h); return 'There is no room for it here. Drive on to a road first.'; }
      take(id); return '';
    },
    doors(open) { want = open ? 1 : 0; }, // only the shuttle has doors that move
    // speedometer, rev counter and gear; the shuttle's doors
    tick(dt, inside) {
      if (cur.doors) { door += clamp(want - door, -dt * 0.9, dt * 0.9); cur.doors(door); }
      if (!dials) return; dials.g.visible = inside; if (!inside) return; const v = Math.abs(driver.v), gear = v < 0.1 ? 0 : GEARS.findIndex((g, i) => i && v < g) || 1, lo = gear > 1 ? GEARS[gear - 1] : 0, top = gear ? GEARS[gear] === 99 ? 22 : GEARS[gear] : 1, r = gear ? 1.1 + 2.1 * (v - lo) / (top - lo) + (gear > 1 ? 0.35 : 0) + driver.gas * 0.5 : 0.8 + driver.gas * 0.5; dials.r += (r - dials.r) * Math.min(1, dt * 6);
      const at = k => -(2.3 + 4.82 * clamp(k, 0, 1)); dials.mph.rotation.z = at(v * 2.237 / 140); dials.rev.rotation.z = at(dials.r / 8); const L = driver.v < -0.1 ? 'R' : v < 0.1 && !driver.gas ? 'P' : 'D' + (gear || 1), n = Math.round(v * 2.237) + '|' + L; if (n !== dials.was) { dials.was = n; const x = dials.c.getContext('2d'); x.fillStyle = '#05080b'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 40px Arial'; x.fillText(L, 64, 34); dials.t.needsUpdate = true; }
      dials.shown = { mph: v * 2.237, rev: dials.r * 1000, gear: L };
    },
    get dials() { return dials && dials.shown; }
  };
  void sound; return car;
}

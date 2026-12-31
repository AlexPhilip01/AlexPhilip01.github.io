// Parking: the car parks by number, the bays, and the mark on the ground that shows a free one.
// The bays and the numbers come from the map data (environment.json). How many bays a car park really has is only known where the data says so.
import { T, clamp, wrapAngle } from './util.js';
import { CLS } from './ground.js';

export function buildParking({ scene, driver, env, lc, terrain, hits, router }) {
  const W = 2.4, D = 4.8, bays = (env.bays || []).map((b, i) => ({ i, x: b[0], z: b[1], h: b[2] })), lots = (env.parking_signs || []).map(p => ({ id: 'park:' + p[3], no: String(p[3]).toUpperCase(), x: p[0], z: p[1], name: 'Car park ' + String(p[3]).toUpperCase() }));
  for (const b of bays) { let best = null, bd = 85; for (const l of lots) { const d = Math.hypot(l.x - b.x, l.z - b.z); if (d < bd) { bd = d; best = l; } } b.lot = best; } for (const l of lots) l.bays = bays.filter(b => b.lot === l);
  // free: nothing stands in it, and the vehicle in hand fits between whatever is beside it
  const fits = b => { const s = Math.sin(b.h), c = Math.cos(b.h); for (const f of [-0.42, 0, 0.42]) for (const r of [-0.4, 0, 0.4]) if (hits(b.x + s * f * D - c * r * W, b.z + c * f * D + s * r * W)) return false; const a = driver.autopilot, ru = driver.roadRules; driver.autopilot = false; driver.roadRules = false; const n = Math.min(driver.blockedAt(b.x, b.z, b.h), driver.blockedAt(b.x, b.z, b.h + Math.PI)); driver.autopilot = a; driver.roadRules = ru; return n === 0; };
  const nearest = (x, z, r, list = bays) => list.map(b => [Math.hypot(b.x - x, b.z - z), b]).filter(q => q[0] < r).sort((p, q) => p[0] - q[0]).slice(0, 14).map(q => q[1]).find(fits) || null;
  // where to send somebody who asks for a car park: to a free bay near its sign, or else to the road beside the sign
  const goalOf = l => { const b = nearest(l.x, l.z, 90, l.bays); return b ? { x: b.x, z: b.z, bay: b } : { x: l.x, z: l.z, bay: null }; };
  // the outline on the ground: four strips, laid on the surface under each corner
  const g = new T.BufferGeometry(), P = new Float32Array(4 * 6 * 3), mat = new T.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); g.setAttribute('position', new T.BufferAttribute(P, 3)); const mark = new T.Mesh(g, mat); mark.name = 'parking:mark'; mark.frustumCulled = false; mark.visible = false; mark.renderOrder = 4; scene.add(mark);
  const lay = b => { const s = Math.sin(b.h), c = Math.cos(b.h), w = W / 2 - 0.05, d = D / 2, t = 0.13, at = (r, f) => { const x = b.x + s * f - c * r, z = b.z + c * f + s * r; return [x, terrain.surface(x, z) + 0.035, z]; }, q = [[-w, -d, -w + t, d], [w - t, -d, w, d], [-w, d - t, w, d], [-w, -d, w, -d + t]]; let i = 0; for (const [r0, f0, r1, f1] of q) for (const [r, f] of [[r0, f0], [r1, f0], [r1, f1], [r0, f0], [r1, f1], [r0, f1]]) { P.set(at(r, f), i); i += 3; } g.attributes.position.needsUpdate = true; };
  // how the vehicle stands in a bay: metres off its middle, and how far from straight
  const pose = b => { const dx = driver.x - b.x, dz = driver.z - b.z, s = Math.sin(b.h), c = Math.cos(b.h), a = Math.abs(wrapAngle((driver.h - b.h) * 2)) / 2; return { along: dx * s + dz * c, side: dx * c - dz * s, off: Math.hypot(dx, dz), angle: a }; };
  const inside = b => { const p = pose(b); return Math.abs(p.side) < 0.62 && Math.abs(p.along) < 1.5 && p.angle < 0.17; };
  // the free bay one is heading for: the one closest to the line the vehicle would take, forwards or in reverse
  const facing = r => { const k = driver.v < -0.05 ? -1 : 1, s = Math.sin(driver.h) * k, c = Math.cos(driver.h) * k, L = []; for (const b of bays) { const dx = b.x - driver.x, dz = b.z - driver.z, d = Math.hypot(dx, dz); if (d > r) continue; const f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f < -1.5) continue; L.push([l + d * 0.25 - (b === S.bay ? 0.6 : 0), b]); } return L.sort((p, q) => p[0] - q[0]).slice(0, 8).map(q => q[1]).find(fits) || null; };
  const S = { bay: null, goal: null, ok: false }; let t = 0, red = new T.Color('#ff7a1a'), green = new T.Color('#35c26a');
  function update(dt, on) { // on: the visitor drives by hand
    if (!on || driver.big) { mark.visible = false; S.bay = null; S.ok = false; return; } t -= dt;
    if (t <= 0) { t = 0.35; const slow = Math.abs(driver.v) < 4.2, G = S.goal; let b = null; if (G && Math.hypot(G.x - driver.x, G.z - driver.z) < 45) b = G.bay && fits(G.bay) ? G.bay : nearest(G.x, G.z, 60); else if (slow) b = facing(9);
      const in_ = bays.find(q => Math.abs(q.x - driver.x) < 1.6 && Math.abs(q.z - driver.z) < 1.6 && inside(q)); if (in_) b = in_; if (b !== S.bay) { S.bay = b; if (b) lay(b); } }
    mark.visible = !!S.bay; if (!S.bay) { S.ok = false; return; } S.ok = inside(S.bay); mat.color.copy(S.ok ? green : red); mat.opacity = 0.65 + 0.25 * Math.sin(performance.now() / 260);
  }
  const at = (x, z, h) => { let b = null, bd = 1.7; for (const q of bays) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } const l = b && b.lot || lots.map(p => [Math.hypot(p.x - x, p.z - z), p]).filter(q => q[0] < 60).sort((p, q) => p[0] - q[0]).map(q => q[1])[0] || null, name = l && l.no, e = router.nearest(x, z); if (b) { const a = Math.abs(wrapAngle((h - b.h) * 2)) / 2; return { bay: true, straight: a < 0.2, name }; } if (name && e && e.d > 3.2 && lc.at(x, z) === CLS.ROAD) return { bay: false, name }; return null; };
  void clamp; return { lots, bays, S, mark, update, nearest, goalOf, fits, pose, inside, at };
}

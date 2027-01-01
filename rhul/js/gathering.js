// People who stand about near the busiest doors: small groups talking, and one or two waiting alone. Most are in front of the Students' Union.
// All invented. Nobody stands on a road, on a walking route, in front of a door, on steps or near a wall.
import { mulberry32 } from './util.js';
import { buildFigures } from './figures.js';
import { CLS } from './ground.js';

// building, door, groups, people alone, how far from the door (metres)
const PLACES = [['union', /Main/, 5, 4, 24], ['union', /Second/, 1, 1, 14], ['hub', /Main/, 2, 1, 15], ['hub', /South/, 1, 1, 13], ['international', /Main/, 2, 2, 17], ['sports', /Main/, 2, 2, 15], ['moore', /Main/, 1, 1, 13], ['bedford', /Main/, 1, 1, 13], ['windsor', /Main entrance$/, 1, 1, 13]];

export function buildGathering({ scene, terrain, lc, grid, doors, walk, people = [], phone = false }) {
  const rnd = mulberry32(6021), spots = [], groups = [], report = {};
  const ground = (x, z) => { const c = lc.at(x, z); return c === CLS.PAVING || c === CLS.PATH ? 1 : c === CLS.LAWN ? 2 : 0; };
  const free = (x, z, r) => {
    const kind = ground(x, z), y = terrain.surface(x, z); if (!kind) return 0;
    for (let a = 0; a < 6.28; a += 0.52) for (const q of [r, r + 0.7]) { const X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (grid.isSolid(X, Z) || lc.at(X, Z) === CLS.ROAD || (q === r && (!ground(X, Z) || Math.abs(terrain.surface(X, Z) - y) > 0.12 + r * 0.1))) return 0; }
    for (const d of doors) { const dx = x - d.x, dz = z - d.z, out = dx * d.nx + dz * d.nz, side = Math.abs(dx * d.nz - dz * d.nx); if (out > -1 && out < 10 && side < 1.7 + r) return 0; }
    const q = walk.nearest(x, z); if (q && q.d < r + 0.85) return 0;
    return spots.some(s => Math.hypot(s.x - x, s.z - z) < s.r + r + 0.8) || people.some(p => Math.hypot(p.x - x, p.z - z) < r + 1.2) ? 0 : kind;
  };
  for (const [id, role, many, alone, far] of PLACES) {
    const d = doors.find(q => q.building === id && role.test(q.role || '')); if (!d) continue; const h0 = Math.atan2(d.nx, d.nz); let g = 0, one = 0;
    for (let t = 0; t < 1400 && (g < many || one < alone); t++) {
      if (phone && g + one >= Math.ceil((many + alone) / 2)) break; const group = g < many, n = group ? 2 + ((rnd() * 3.4) | 0) : 1, r = group ? 0.42 + n * 0.1 : 0.3, a = h0 + (rnd() + rnd() - 1) * 1.5, l = 3.2 + Math.sqrt(rnd()) * (far - 3.2), x = d.x + Math.sin(a) * l, z = d.z + Math.cos(a) * l, k = free(x, z, r); if (!k || (k === 2 && t < 500)) continue; // paving first, the grass beside it only when there is no room
      spots.push({ x, z, r, n, id, h: Math.atan2(d.x - x, d.z - z) }); if (group) g++; else one++;
    } report[id] = (report[id] || 0) + g + one;
  }
  const total = spots.reduce((s, q) => s + q.n, 0), fig = buildFigures(scene, total, 733, 'people near the doors'); let i = 0;
  for (const s of spots) { const a0 = rnd() * 6.28, L = []; for (let k = 0; k < s.n; k++) { const p = fig.people[i++], a = a0 + k / s.n * 6.283 + (rnd() - 0.5) * 0.3; p.x = s.x + (s.n > 1 ? Math.sin(a) * s.r : 0); p.z = s.z + (s.n > 1 ? Math.cos(a) * s.r : 0); p.h0 = s.n > 1 ? Math.atan2(s.x - p.x, s.z - p.z) : s.h + Math.PI * (rnd() < 0.5 ? 1 : 0.5); p.h = p.h0; p.y = terrain.surface(p.x, p.z); p.y0 = p.y; p.bag = rnd() < 0.45; p.idle = rnd() * 30; p.late = s.id === 'union' || rnd() < 0.25; L.push(p); } groups.push(L); }
  let time = 0, night = 0, on = true;
  function update(dt, camera, still) {
    if (!still) { time += dt; for (const L of groups) L.forEach((p, k) => { p.idle += dt; const who = L.length > 2 ? Math.sin(time * 0.23 + k * 2.1 + L[0].i) * 0.28 : 0; p.h = p.h0 + who + Math.sin(time * 0.31 + p.i) * (L.length > 1 ? 0.06 : 0.3); }); }
    if (on) fig.pose(camera, undefined, 150);
  }
  function setNight(n) { night = n; for (const p of fig.people) p.y = (p.gone = night > 0.55 && !p.late) ? -99 : p.y0; } // after dark most have gone; some stay at the Students' Union
  return { people: fig.people, spots, groups, report, update, setNight, group: fig.group, show: v => { on = v; if (!v) fig.group.visible = false; } };
}

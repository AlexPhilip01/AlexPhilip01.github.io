// Phase 5A: building entrances and the name signs on the buildings, all from data/entrances.json (written by tools/entrances.py).
// Every part of a door is a stretched copy of one box, tube or pane, so the whole campus takes a handful of draw calls. Doors stand on the surveyed
// ground in front of the wall; a dark recess behind each hides the window pattern of the façade texture.
import { T, Soup, instanced, clamp, distToSegment } from './util.js';
import * as MT from './materials.js';
import { CLS } from './ground.js';

const LEAF = 2.12, FR = 0.07;
export function buildEntrances(cfg, { data, terrain, lc, founders, list, phone = false }) {
  const group = new T.Group(); group.name = 'entrances'; const byId = new Map(list.map(b => [b.id, b])), solid = [], P = { metal: [], paint: [], wood: [], stone: [], glass: [], lamp: [], tube: [], brick: [] }, ramps = new Soup(), roofs = new Soup(), strips = new Soup(), doors = [];
  const col = c => new T.Color(c).convertSRGBToLinear();
  // a door's own axes: X to the right as you face it, Y up from its sill, Z out from the wall
  const frame = d => { const n = [d.nx, d.nz], r = [d.nz, -d.nx], ry = Math.atan2(d.nx, d.nz); return { n, r, ry, at: (X, Z) => { const w = d.wall || 0; return [d.x + r[0] * X + n[0] * (Z + w), d.z + r[1] * X + n[1] * (Z + w)]; } }; }; // wall: how far the drawn wall stands in front of the outline
  const maker = (F, y0) => (kind, X, Y, Z, sx, sy, sz, c, o = {}) => { const [x, z] = F.at(X, Z); P[kind].push({ x, y: y0 + Y, z, sx, sy, sz, ry: F.ry + (o.ry || 0), rx: o.rx || 0, rz: o.rz || 0, color: col(c) }); };
  const quad = (s, F, y0, a, b, c, d, k = 1) => { const p = [a, b, c, d].map(([X, Y, Z]) => { const [x, z] = F.at(X, Z); return [x, y0 + Y, z]; }), L = Math.hypot(...p[0].map((v, i) => v - p[3][i])), H = Math.hypot(...p[0].map((v, i) => v - p[1][i])); s.quad(...p, [0, 0], [0, H * k], [L * k, H * k], [L * k, 0]); };

  for (const d of cfg.doors) {
    if (d.x === undefined) continue; const q = d.look, F = frame(d), W = q.w, side = q.side || 0, sw = q.panel || q.redpanel ? 0.75 : 0.7, TW = W + 2 * FR + side * (sw + FR) + (q.redpanel ? 0.75 : 0), top = q.top ? 0.55 : 0, H = LEAF + FR + top;
    // the sill: the highest ground across the doorway, and a landing where the survey counts steps
    let g = -1e9; for (const X of [-TW / 2, 0, TW / 2]) { const [x, z] = F.at(X, 0.7); g = Math.max(g, terrain.surface(x, z)); }
    const rise = (q.steps || 0) * 0.155, y0 = g + 0.02 + rise, z0 = (q.porch || 0), B = maker(F, y0), x0 = -TW / 2 + (side === 2 ? sw + FR : side === 1 && !q.redpanel ? 0 : 0) + FR + W / 2, cx = side === 2 ? 0 : x0; // middle of the leaves
    d.y = y0; d.cx = cx;
    B('metal', 0, H / 2 - 0.02, z0 + 0.015, TW, H + 0.04, 0.03, '#101417'); // recess
    if (q.surround) B('paint', 0, 1.55, z0 + 0.008, TW + 1.5, 3.3, 0.016, q.surround);
    if (q.boards) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) B('wood', s * (TW / 2 + 0.08 + k * 0.125), 1.12, z0 + 0.03, 0.115, 2.24, 0.05, k % 2 ? q.boards : '#3a2d36');
    const bar = (X, Y, sx, sy, c = q.f, z = 0.06) => B('metal', X, Y, z0 + z, sx, sy, 0.1, c), pane = (X, Y, sx, sy, z = 0.045) => B('glass', X, Y, z0 + z, sx, sy, 0.02, '#ffffff');
    bar(-TW / 2 + FR / 2, H / 2, FR, H); bar(TW / 2 - FR / 2, H / 2, FR, H); bar(0, H - FR / 2, TW, FR);
    if (top) { bar(0, LEAF + FR / 2, TW, FR); pane(0, LEAF + FR + top / 2 - 0.03, TW - 2 * FR, top - FR); }
    for (const s of side === 2 ? [-1, 1] : side === 1 ? [1] : []) { const X = cx + s * (W / 2 + FR + sw / 2); pane(X, LEAF / 2, sw, LEAF); bar(cx + s * (W / 2 + FR / 2), LEAF / 2, FR, LEAF); bar(X, 0.12, sw, 0.24, q.f, 0.055); if (!phone && !q.porch) bar(X, 1.05, sw, 0.05); }
    if (q.panel) { const X = TW / 2 + 0.36; B('paint', X, 1.25, z0 + 0.05, 0.72, 2.5, 0.1, q.panel); }
    if (q.redpanel) { const X = TW / 2 - FR - 0.36; B('paint', X, LEAF / 2, z0 + 0.05, 0.72, LEAF, 0.05, q.c); for (const y of [0.05, 0.72, 1.42, 2.08]) B('metal', X, y, z0 + 0.085, 0.74, 0.07, 0.05, '#f1f1ee'); bar(X - 0.38, LEAF / 2, 0.06, LEAF, '#f1f1ee', 0.09); }
    const n = q.leaves, lw = W / n; for (let i = 0; i < n; i++) {
      const X = cx - W / 2 + (i + 0.5) * lw, st = q.wood ? 0.11 : 0.075, solidLeaf = q.vision || q.solid || q.panes, K = q.wood || q.solid || q.panes ? 'wood' : solidLeaf ? 'paint' : 'metal', hx = n === 1 ? lw / 2 - 0.12 : (i % 2 ? -1 : 1) * (lw / 2 - 0.1);
      if (solidLeaf) { B(K, X, LEAF / 2, z0 + 0.075, lw - 0.012, LEAF - 0.02, 0.05, q.c);
        if (q.vision) { B('glass', X - hx * 0.35, 1.35, z0 + 0.106, 0.14, 0.95, 0.014, '#ffffff'); B('metal', X, 0.14, z0 + 0.104, lw - 0.06, 0.24, 0.012, '#a9aeb1'); }
        if (q.panes) for (const [Y, h] of [[1.55, 0.55], [0.55, 0.45]]) { B('glass', X + 0.14, Y, z0 + 0.106, lw * 0.4, h, 0.014, '#ffffff'); B('wood', X - 0.22, Y, z0 + 0.104, 0.05, h + 0.12, 0.02, q.c); }
        if (q.solid) for (const Y of [0.55, 1.5]) for (const s of [-1, 1]) B('wood', X + s * lw * 0.23, Y, z0 + 0.104, lw * 0.32, 0.72, 0.022, q.c);
      } else {
        for (const s of [-1, 1]) B(K, X + s * (lw / 2 - st / 2 - 0.006), LEAF / 2, z0 + 0.075, st, LEAF - 0.02, 0.055, q.c);
        for (const [y, h] of [[LEAF - 0.06, 0.1], [0.1, q.half ? 0 : 0.18], [q.mid ? 0.98 : -1, 0.11]]) if (h && y > 0) B(K, X, y, z0 + 0.075, lw - 2 * st, h, 0.055, q.c);
        if (q.half) B(K, X, 0.55, z0 + 0.075, lw - 2 * st, 1.08, 0.05, q.c);
        pane(X, q.half ? 1.6 : LEAF / 2, lw - 2 * st + 0.02, q.half ? 1.05 : LEAF - 0.1, 0.075);
      }
      B('tube', X + hx, 1.08, z0 + 0.15, 0.022, q.surround ? 1.6 : 0.55, 0.022, '#d3d6d8'); if (!phone) for (const e of [-1, 1]) B('metal', X + hx, 1.08 + e * (q.surround ? 0.7 : 0.22), z0 + 0.125, 0.018, 0.018, 0.06, '#c4c8ca'); // pull handle on two brackets
    }
    B('stone', 0, -0.2 - rise / 2, z0 + 0.12, TW + 0.1, 0.4 + rise, 0.28, '#9d9a92'); // sill
    if (q.auto) B('metal', cx, LEAF + 0.05, z0 + 0.15, Math.min(0.9, W * 0.5), 0.09, 0.09, '#15181a'); // door operator and sensor
    if (q.porch) { const p = q.porch; for (const s of [-1, 1]) { B('glass', s * (TW / 2 - 0.03), LEAF / 2 + 0.15, p / 2, 0.02, LEAF + 0.2, p, '#ffffff'); for (const z of [0.05, p - 0.05]) B('metal', s * (TW / 2 - 0.03), H / 2, z, 0.08, H, 0.08, q.f); B('metal', s * (TW / 2 - 0.03), 0.12, p / 2, 0.07, 0.24, p, q.f); } }

    // ---------------------------------------------------------------- canopies, as photographed
    const C = q.canopy, zc = 0; let lampY = H + 0.28, lampZ = 0.09;
    if (C) { const w = C.w, D = C.d, y = H + 0.18; d.canopyY = y; lampY = y - 0.09; lampZ = D * 0.55;
      if (C.t === 'flat') { B('metal', 0, y, zc + D / 2, w, 0.16, D, C.c); B('metal', 0, y + 0.1, zc + D / 2, w + 0.06, 0.04, D + 0.04, '#8b8f92'); }
      else if (C.t === 'glass') { B('glass', 0, y + 0.06, D / 2, w, 0.03, D, '#ffffff'); for (let k = 0; k <= 3; k++) B('metal', -w / 2 + k * w / 3, y, D / 2, 0.06, 0.12, D, C.c); B('metal', 0, y, D, w + 0.06, 0.14, 0.06, C.c); }
      else if (C.t === 'fascia') { B('metal', 0, y + 0.18, D / 2, w, 0.52, D, C.c); for (const s of [-1, 1]) B('glass', s * (TW / 2 + (w - TW) / 4), LEAF / 2 + 0.2, 0.06, (w - TW) / 2 - 0.05, LEAF + 0.35, 0.02, '#ffffff'); d.canopyY = y + 0.18; }
      else if (C.t === 'portal') { const e = (w - TW) / 2; for (const s of [-1, 1]) B('paint', s * (TW / 2 + e / 2), 1.75, D / 2, e, 3.5, D, C.c); B('paint', 0, H + (3.5 - H) / 2, D / 2, TW, 3.5 - H, D, C.c); B('paint', 0, 3.6, D / 2 + 0.1, w + 0.5, 0.2, D + 0.3, C.c); d.canopyY = 3.02; for (const s of [-1, 1]) { B('lamp', s * (TW / 2 + e / 2), 2.25, D + 0.05, 0.1, 0.26, 0.09, '#ffd9a0'); solid.push([...F.at(s * (TW / 2 + e / 2), D / 2), 0.45]); } }
      else if (C.t === 'slate') { const h = 0.75, a = w / 2, b = w / 2 - 0.9; quad(roofs, F, y0, [-a, y, D], [-b, y + h, 0.05], [b, y + h, 0.05], [a, y, D]); for (const s of [-1, 1]) { const p = [[s * a, y, 0], [s * b, y + h, 0.05], [s * a, y, D]].map(([X, Y, Z]) => { const [x, z] = F.at(X, Z); return [x, y0 + Y, z]; }); if (s > 0) p.reverse(); roofs.tri(...p, [0, 0], [0.5, 1], [1, 0]); } B('metal', 0, y - 0.07, D - 0.03, w, 0.16, 0.07, C.post); B('metal', 0, y - 0.03, D / 2, w - 0.1, 0.05, D - 0.1, '#d8d9d5'); for (const s of [-1, 1]) { B('tube', s * (a - 0.15), y / 2, D - 0.12, 0.12, y, 0.12, C.post); solid.push([...F.at(s * (a - 0.15), D - 0.12), 0.12]); } }
      else if (C.t === 'hood') { const y = LEAF - 0.06; lampY = y - 0.1; quad(roofs, F, y0, [-w / 2, y - 0.02, D], [-w / 2, y + 0.3, 0], [w / 2, y + 0.3, 0], [w / 2, y - 0.02, D]); B('paint', 0, y - 0.05, D - 0.03, w, 0.12, 0.06, C.c); B('paint', 0, y - 0.02, D / 2, w - 0.06, 0.05, D - 0.06, C.c); for (const s of [-1, 1]) { B('paint', s * (w / 2 - 0.12), y - 0.35, 0.05, 0.09, 0.7, 0.1, C.c); B('paint', s * (w / 2 - 0.12), y - 0.33, D * 0.38, 0.08, 0.08, D * 0.95, C.c, { rx: -0.72 }); } }
      else if (C.t === 'pergola') { for (const s of [-1, 1]) { for (const z of [0.1, D / 2, D - 0.1]) { B('wood', s * w / 2, 1.25, z, 0.12, 2.5, 0.12, C.c); solid.push([...F.at(s * w / 2, z), 0.14]); } B('wood', s * w / 2, 2.55, D / 2, 0.1, 0.2, D, C.c); } for (let k = 0; k < 6; k++) B('wood', 0, 2.72, 0.2 + k * (D - 0.4) / 5, w + 0.4, 0.14, 0.07, C.c); B('glass', 0, 2.82, D / 2, w + 0.3, 0.02, D, '#ffffff'); d.canopyY = 2.9; lampY = 2.6; }
      else if (C.t === 'columns') { B('paint', 0, y + 0.3, D / 2, w, 0.5, D, C.c); B('metal', 0, y + 0.03, D / 2, w - 0.1, 0.05, D - 0.05, '#d9d9d6'); for (const s of [-1, 1]) { B('tube', s * (TW / 2 + 0.25), y / 2, D - 0.3, 0.34, y, 0.34, '#17191b'); solid.push([...F.at(s * (TW / 2 + 0.25), D - 0.3), 0.25]); } }
      else if (C.t === 'portico') { for (const s of [-1, 1]) { B('tube', s * (w / 2 - 0.2), y / 2, D - 0.2, 0.26, y, 0.26, C.c); B('paint', s * (w / 2 - 0.2), 0.09, D - 0.2, 0.4, 0.18, 0.4, C.c); B('paint', s * (w / 2 - 0.2), y - 0.06, D - 0.2, 0.38, 0.12, 0.38, C.c); B('paint', s * (w / 2 - 0.2), y / 2, 0.05, 0.3, y, 0.1, C.c); solid.push([...F.at(s * (w / 2 - 0.2), D - 0.2), 0.22]); } B('paint', 0, y + 0.2, D / 2, w, 0.4, D, C.c); B('paint', 0, y + 0.44, D / 2, w + 0.24, 0.1, D + 0.12, C.c); }
      else if (C.t === 'porch') { for (const s of [-1, 1]) { B('brick', s * (w / 2 - 0.12), 0.45, D / 2 + 0.2, 0.24, 0.9, D - 0.4, '#8e4635'); for (const z of [0.1, D - 0.1]) B('paint', s * (w / 2 - 0.12), 1.55, z, 0.13, 1.4, 0.13, C.c); B('paint', s * (w / 2 - 0.12), y - 0.05, D / 2, 0.12, 0.2, D, C.c); solid.push([...F.at(s * (w / 2 - 0.12), D * 0.7), 0.3]); } const rh = 0.95; for (const s of [-1, 1]) { const e = s * (w / 2 + 0.2), a = [e, y, D + 0.15], b = [e, y, 0], t = [0, y + rh, 0], u = [0, y + rh, D + 0.15]; if (s < 0) quad(roofs, F, y0, b, t, u, a); else quad(roofs, F, y0, a, u, t, b); } B('paint', 0, y + 0.02, D, w, 0.16, 0.08, C.c); for (const s of [-1, 1]) B('paint', s * w / 4, y + rh / 2, D + 0.1, Math.hypot(w / 2 + 0.1, rh), 0.13, 0.05, C.c, { rz: -s * Math.atan2(rh, w / 2 + 0.2) }); lampY = y - 0.15; }
    }
    if (!(C && C.t === 'portal')) { B('metal', C ? 0 : cx, lampY + (C ? 0.03 : 0), zc + lampZ - (C ? 0 : 0.03), C ? 0.26 : 0.2, C ? 0.03 : 0.14, C ? 0.26 : 0.05, '#3a3f43'); B('lamp', C ? 0 : cx, lampY, zc + lampZ + (C ? 0 : 0.03), C ? 0.2 : 0.16, C ? 0.04 : 0.1, C ? 0.2 : 0.07, '#ffd9a0'); }

    // ---------------------------------------------------------------- steps, landing, ramp and rails, only where the survey reports them
    const rc = q.rail || '#8d9498', LD = 1.35, LW = Math.max(TW + 0.5, 1.9), stepK = q.brickstep ? 'brick' : 'stone', sc = q.brickstep ? '#8a4635' : '#b5b1a7';
    const rail = (a, b, y1, y2, posts) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dy = y2 - y1, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = Math.hypot(L, dy); for (const h of [0.95, 0.55]) B('metal', (a[0] + b[0]) / 2, (y1 + y2) / 2 + h, (a[1] + b[1]) / 2, len, 0.045, 0.045, rc, { ry: -ang, rz: Math.atan2(dy, L) }); for (let k = 0; k < posts; k++) { const t = posts === 1 ? 0.5 : k / (posts - 1), X = a[0] + (b[0] - a[0]) * t, Z = a[1] + (b[1] - a[1]) * t; B('metal', X, y1 + dy * t + 0.46, Z, 0.045, 0.95, 0.045, rc); } };
    if (rise) {
      B(stepK, 0, -0.03 - rise / 2 - 0.2, LD / 2, LW, rise + 0.42, LD, sc); B('stone', 0, -0.03, LD / 2, LW + 0.06, 0.06, LD + 0.06, '#c3bfb4'); const N = q.steps; for (let k = 1; k < N; k++) { const h = rise - k * 0.155; B(stepK, 0, -k * 0.155 - h / 2 - 0.15, LD + (k - 0.5) * 0.3, LW - 0.1, h + 0.3, 0.3, sc); B('stone', 0, -k * 0.155 - 0.02, LD + (k - 0.5) * 0.3, LW - 0.06, 0.045, 0.33, '#c3bfb4'); }
      if (N > 1) for (const s of [-1, 1]) { const e = s * (LW / 2 - 0.08), end = LD + (N - 1) * 0.3; if (q.ramp === (s < 0 ? 'left' : 'right')) rail([e, LD + 0.02], [e, end], 0, -rise + 0.155, 2); else { rail([e, 0.15], [e, LD], 0, 0, 2); rail([e, LD], [e, end], 0, -rise + 0.155, 2); } }
      const [sx, sz] = F.at(0, LD * 0.6); solid.push([sx, sz, 0.9]);
      if (q.ramp === 'left' || q.ramp === 'right') { const s = q.ramp === 'left' ? -1 : 1, L0 = LW / 2, run = Math.min(rise * 12, (s < 0 ? 1 : 1) * 7.5), w = 1.2, far = F.at(s * (L0 + run), 0.7), gy = clamp(terrain.surface(...far) - y0, -rise - 0.8, 0) + 0.02; const a = [s * L0, 0, 0.06], b = [s * (L0 + run), gy, 0.06], c = [s * (L0 + run), gy, 0.06 + w], e = [s * L0, 0, 0.06 + w];
        if (s > 0) quad(ramps, F, y0, a, b, c, e, 0.5); else quad(ramps, F, y0, e, c, b, a, 0.5); const lo = -rise - 0.6; if (s > 0) quad(ramps, F, y0, [e[0], lo, e[2]], e, c, [c[0], lo, c[2]], 0.5); else quad(ramps, F, y0, [c[0], lo, c[2]], c, e, [e[0], lo, e[2]], 0.5); rail([s * L0, 0.06 + w], [s * (L0 + run), 0.06 + w], 0, gy, Math.max(2, Math.round(run / 1.4) + 1)); for (let t = 0.4; t < run; t += 0.8) solid.push([...F.at(s * (L0 + t), 0.7), 0.5]); }
    } else if (q.ramp === 'front') { for (const s of [-1, 1]) rail([s * (TW / 2 + 0.25), 0.3], [s * (TW / 2 + 0.25), 1.7], 0, terrain.surface(...F.at(0, 1.7)) - y0, 2); }
    if (q.guard) for (const s of n === 4 ? [-1, 0, 1] : [-1, 1]) { const X = cx + s * (W / 2 + (n === 4 ? 0 : 0.14)); for (const z of [0.25, 1.15]) B('tube', X, 0.48, z0 + z, 0.045, 0.96, 0.045, q.guard); B('metal', X, 0.95, z0 + 0.7, 0.045, 0.045, 0.94, q.guard); B('metal', X, 0.5, z0 + 0.7, 0.03, 0.03, 0.9, q.guard); }

    // ---------------------------------------------------------------- paving from the door to the nearest mapped path, where the ground between is grass
    const p = d.path; if (p && p.clear && p.m > 0.6 && p.m < 24) { const [ax, az] = F.at(0, 0.25 + (rise ? LD + (q.steps - 1) * 0.3 : 0)), L = Math.hypot(p.to[0] - ax, p.to[1] - az), N = Math.max(1, Math.round(L / 0.6)), ux = (p.to[0] - ax) / L, uz = (p.to[1] - az) / L; let soft = 0; for (let k = 0; k <= N; k++) { const c = lc.at(ax + ux * L * k / N, az + uz * L * k / N); if (c === CLS.LAWN || c === 2) soft++; }
      if (soft / (N + 1) > 0.35) { d.strip = true; const hw = Math.min(1.1, Math.max(0.75, TW / 2)), pt = (k, s) => { const x = ax + ux * L * k / N - uz * hw * s, z = az + uz * L * k / N + ux * hw * s; return [x, terrain.surface(x, z) + 0.035, z]; }; for (let k = 0; k < N; k++) strips.quad(pt(k, 1), pt(k, -1), pt(k + 1, -1), pt(k + 1, 1), [0, k * L / N / 1.8], [hw * 2 / 1.8, k * L / N / 1.8], [hw * 2 / 1.8, (k + 1) * L / N / 1.8], [0, (k + 1) * L / N / 1.8]); } }
    const b = byId.get(d.building); doors.push({ ...d, name: (cfg.signs.find(s => s.building === d.building && (s.door === undefined || cfg.doors[s.door] === d)) || cfg.signs.find(s => s.building === d.building) || {}).name || (b && b.data.name), out: F.at(0, 2.2), F });
  }

  // ---------------------------------------------------------------- Founder's: dark green panelled doors with arched heads in a blocked stone surround, and black iron gates standing open at the two arches
  const arch = new Soup(), G = '#1f3d2c';
  for (const p of founders.portals || []) {
    const F = frame(p), y0 = p.y, B = maker(F, y0), w = p.w;
    if (p.kind === 'gate') { const lw = w / 2, a = 1.35; for (const s of [-1, 1]) { const hx = s * lw, ux = -s * Math.cos(a), uz = Math.sin(a), at = t => [hx + ux * t, 0.25 + uz * t], ry = s * a; // leaves swung out against the turrets
        for (let k = 0; k <= 13; k++) { const t = 0.06 + k * (lw - 0.12) / 13, h = 2.35 + 0.55 * Math.sin(t / lw * Math.PI / 2), [X, Z] = at(t); B('metal', X, h / 2 + 0.06, Z, k % 13 ? 0.022 : 0.06, h, k % 13 ? 0.022 : 0.06, '#121416', { ry }); if (k % 13) B('metal', X, h + 0.12, Z, 0.035, 0.12, 0.035, '#121416', { ry: ry + 0.78 }); }
        for (const y of [0.16, 1.05, 1.2, 2.2]) { const [X, Z] = at(lw / 2); B('metal', X, y, Z, lw - 0.1, 0.045, 0.03, '#121416', { ry }); } }
      doors.push({ building: 'B25', name: "Founder's Building", role: p.role, x: p.x, z: p.z, nx: p.nx, nz: p.nz, y: y0, cx: 0, gate: true, look: { w }, confidence: 'medium', evidence: 'AccessAble guide: Founder\'s Building (photograph: black iron gates in the arch). Their pattern is simplified; the passage behind the arch is not modelled', out: F.at(0, 3), F }); continue; }
    const S = p.tall ? 2.2 : p.court ? 1.62 : 1.78, R = w / 2, N = 12; // springing height and radius of the arched head
    for (const e of [-1, 1]) { const X = e * w / 4; B('wood', X, S / 2, 0.03, w / 2 - 0.012, S, 0.06, G); for (const [Y, h] of [[0.45, 0.5], [S * 0.62, S * 0.42]]) for (const q of [-1, 1]) { B('wood', X + q * w * 0.112, Y, 0.066, w * 0.19, h, 0.012, '#16301f'); B('wood', X + q * w * 0.112, Y, 0.074, w * 0.13, h - 0.1, 0.014, G); } B('tube', X - e * (w / 4 - 0.09), 1.05, 0.12, 0.028, 0.3, 0.028, '#8a7440'); }
    for (let k = 0; k < N; k++) { const a = Math.PI * k / N, b = Math.PI * (k + 1) / N, P = (t, z) => { const [x, zz] = F.at(Math.cos(t) * R, z); return [x, y0 + S + Math.sin(t) * R, zz]; }, c = F.at(0, 0.055); arch.tri([c[0], y0 + S, c[1]], P(a, 0.055), P(b, 0.055), [0, 0], [1, 0], [1, 1]); }
    B('wood', 0, S + R / 2, 0.066, 0.05, R - 0.04, 0.02, '#16301f'); B('wood', 0, S, 0.068, w, 0.07, 0.024, '#16301f');
    for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9, q = R + 0.16; B('stone', Math.cos(a) * q, S + Math.sin(a) * q, 0.07, 0.34, 0.3 + 0.06 * (k % 2), 0.16 + 0.05 * (k % 2), k % 2 ? '#cfc3a6' : '#c2b597', { rz: a }); } for (const e of [-1, 1]) for (let k = 0; k * 0.36 < S - 0.1; k++) B('stone', e * (R + 0.16), 0.18 + k * 0.36, 0.07, k % 2 ? 0.3 : 0.38, 0.34, 0.16 + 0.05 * (k % 2), k % 2 ? '#cfc3a6' : '#c2b597');
    B('lamp', R + 0.55, S + 0.1, 0.2, 0.16, 0.24, 0.16, '#ffd9a0'); B('metal', R + 0.55, S + 0.25, 0.14, 0.2, 0.05, 0.28, '#1b1d1f');
    if (p.role.startsWith('Main') && p.west) solid.push([...F.at(0, 1.2), 0.8]);
    const west = p.role.startsWith('Main') && p.nx < 0; // Founder's West: the step-free door in the survey, with a ramp and metal rails
    if (west) { const L0 = 1.0, wd = 1.5, g1 = X => terrain.surface(...F.at(X, 2.9)) - y0, run = clamp(-g1(-L0) * 12, 3, 8), e = -L0 - run, gy = g1(e) + 0.03, z1 = 2.2, z2 = z1 + wd; quad(ramps, F, y0, [e, gy, z2], [-L0, 0.02, z2], [-L0, 0.02, z1], [e, gy, z1], 0.5); quad(ramps, F, y0, [e, gy - 1, z2], [-L0, -1, z2], [-L0, 0.02, z2], [e, gy, z2], 0.5); B('stone', 0.2, -0.24, 1.9, 2.5, 0.52, 3.65, '#b5b1a7');
      for (const z of [z1 + 0.04, z2 - 0.04]) for (const h of [0.95, 0.5]) { const len = Math.hypot(run, gy); B('metal', (e - L0) / 2, (gy + 0.02) / 2 + h, z, len, 0.045, 0.045, '#8d9498', { rz: Math.atan2(-gy, run) }); } for (let k = 0; k <= 4; k++) for (const z of [z1 + 0.04, z2 - 0.04]) { const t = k / 4; B('metal', e + run * t, gy * (1 - t) + 0.47, z, 0.045, 0.96, 0.045, '#8d9498'); } for (let t = 0; t < run; t += 0.8) solid.push([...F.at(e + t, z1 + wd / 2), 0.6]); }
    doors.push({ building: 'B25', name: "Founder's Building", role: west ? "Founder's West entrance" : p.role, x: p.x, z: p.z, nx: p.nx, nz: p.nz, y: y0, cx: 0, look: { w, steps: west ? 0 : p.steps || 0, ramp: west ? 'left' : undefined }, confidence: west ? 'high' : 'medium', evidence: west ? "AccessAble guide: Founder's Building (photographs; dark green arched door with panels in a blocked stone surround, ramp with metal rails). The exact line of the ramp is approximate" : "Doorway position from photographs of the fronts; the green door follows the one photographed at Founder's West", out: F.at(0, 2.2), F });
  }

  // ---------------------------------------------------------------- draw it: one mesh per kind of part
  const M = {
    metal: MT.std('entrance:metal', { color: '#ffffff', rough: 0.42, metal: 0.55, envI: 0.7 }), paint: MT.std('entrance:paint', { color: '#ffffff', rough: 0.62, envI: 0.4 }), stone: MT.std('entrance:stone', { color: '#ffffff', tex: null, rough: 0.9, envI: 0.25 }), brick: MT.std('entrance:brick', { color: '#ffffff', rough: 0.92, envI: 0.25 }),
    wood: MT.std('entrance:wood', { color: '#ffffff', rough: 0.55, envI: 0.35 }), tube: null, lamp: null, glass: null
  }; M.tube = M.metal;
  M.lamp = MT.mat('entrance:lamp', () => { const m = new T.MeshStandardMaterial({ color: '#f3e3c4', roughness: 0.4, emissive: '#ffc983', emissiveIntensity: 0 }); return m; });
  M.glass = MT.mat('entrance:glass', () => { const m = new T.MeshPhysicalMaterial({ color: '#0d1418', roughness: 0.05, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.04, reflectivity: 0.45, envMapIntensity: 0.6 }); m.userData.glass = true; return MT.nightGlass ? MT.nightGlass(m) : m; });
  const box = new T.BoxGeometry(1, 1, 1), tube = new T.CylinderGeometry(0.5, 0.5, 1, 14), O = new T.Object3D(); let count = 0;
  for (const [k, l] of Object.entries(P)) { if (!l.length) continue; count += l.length; const im = new T.InstancedMesh(k === 'tube' ? tube : box, M[k], l.length); l.forEach((o, i) => { O.position.set(o.x, o.y, o.z); O.rotation.set(o.rx, o.ry, o.rz, 'YXZ'); O.scale.set(o.sx, o.sy, o.sz); O.updateMatrix(); im.setMatrixAt(i, O.matrix); if (k !== 'glass') im.setColorAt(i, o.color); }); im.castShadow = !/glass|lamp/.test(k); im.receiveShadow = true; im.frustumCulled = false; im.name = 'entrances:' + k; group.add(im); }
  const add = (s, m, n) => { if (s.empty) return; const o = new T.Mesh(s.geometry(), m); o.receiveShadow = true; o.castShadow = n !== 'strips'; o.name = 'entrances:' + n; group.add(o); };
  add(ramps, MT.std('entrance:ramp', { tex: MT.concrete('ramp', { base: '#b0aca2', tile: 2 }), rough: 0.95, envI: 0.2 }), 'ramps'); { const m = MT.std('roof:slate').clone(); m.side = T.DoubleSide; add(roofs, m, 'roofs'); }
  { const m = MT.std('entrance:strip', { tex: MT.slabs('doorpath', { base: '#b3ada0', tile: 1.8, slab: 0.6, size: 256 }), rough: 0.92, envI: 0.2 }); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; add(strips, m, 'strips'); }
  add(arch, MT.std('entrance:greenarch', { color: '#040c06', rough: 0.5, envI: 0.35 }), 'arches');
  const signs = buildSigns(cfg, { terrain, founders, byId, group, doors, frame });
  const box3 = new T.Vector3(); void box3;
  return { group, doors, signs, parts: count, setNight(n) { M.lamp.emissiveIntensity = n * 2.6; signs.setNight(n); },
    block(grid) { const segs = data.paths.edges.flatMap(({ 4: p }) => p.slice(1).map((q, i) => [p[i], q])); for (const [x, z, r] of solid) if (!segs.some(([a, b]) => distToSegment(x, z, a[0], a[1], b[0], b[1]) < r + 0.55)) grid.fillCircle(x, z, r, false); }, near(x, z, r = 12) { let best = null, bd = r; for (const d of doors) { const e = Math.hypot(d.out[0] - x, d.out[1] - z); if (e < bd) { bd = e; best = d; } } return best; } };
}

// ---------------------------------------------------------------- name signs
// Boards: dark slate, white lettering and an orange edge, like those photographed beside doors all over the campus. The university's crest and logo are not used.
function buildSigns(cfg, { terrain, founders, byId, group, doors, frame }) {
  const boards = cfg.signs.filter(s => s.style === 'board'), other = cfg.signs.filter(s => s.style !== 'board'), CW = 292, CH = 196, COLS = 7, W = 1.2, H = W * CH / CW, rows = Math.ceil(boards.length / COLS), list = [], back = [];
  const cv = document.createElement('canvas'); cv.width = CW * COLS; cv.height = CH * rows; const c = cv.getContext('2d'); c.textBaseline = 'alphabetic';
  const s = new Soup(), put = (sp, p, y, w, h, off, uv) => { const F = frame(p), P = (X, Y) => { const [x, z] = F.at(X, off); return [x, y + Y, z]; }; sp.quad(P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]); };
  boards.forEach((b, i) => {
    if (b.x === undefined && b.building === 'B25') { const e = founders.features.entrance, q = founders.features.lanternTower, L = Math.hypot(e[0] - q[0], e[1] - q[1]), n = [(e[0] - q[0]) / L, (e[1] - q[1]) / L], r = [n[1], -n[0]]; Object.assign(b, { x: e[0] - n[0] * 3.05 + r[0] * 5.4, z: e[1] - n[1] * 3.05 + r[1] * 5.4, nx: n[0], nz: n[1], y: 1.36, size: 0.8 }); }
    const x0 = (i % COLS) * CW, y0 = (i / COLS | 0) * CH; c.fillStyle = '#28313a'; c.fillRect(x0, y0, CW, CH); c.fillStyle = '#e0672c'; c.fillRect(x0, y0, 9, CH); c.fillStyle = '#f6f6f2'; // name in up to four lines
    const words = b.name.replace(/(Block|block|Runnymede) (\w+)$/, '$1\u00a0$2').replace(/, (B|b)lock/, ', $1lock').split(' '), fit = px => { c.font = `700 ${px}px "Helvetica Neue", Arial, sans-serif`; const L = []; let l = ''; for (const w of words) { if (l && c.measureText(l + ' ' + w).width > CW - 44) { L.push(l); l = w; } else l = l ? l + ' ' + w : w; } L.push(l); return L; }; let px = 40, L = fit(px); while ((L.length * px * 1.16 > CH - 44 || L.some(l => c.measureText(l).width > CW - 40)) && px > 18) L = fit(px -= 2);
    L.forEach((l, k) => c.fillText(l, x0 + 26, y0 + 22 + px * 0.86 + k * px * 1.16));
    const y = b.on === 'door' ? null : b.y || 1.75, F = frame(b), g = terrain.surface(...F.at(0, 0.6)); let off = 0.05, w = b.size || W, yy = g + (y || 1.55); const d = b.door !== undefined ? doors.find(q => q.building === b.building && Math.abs(q.x - cfg.doors[b.door].x) < 0.01 && Math.abs(q.z - cfg.doors[b.door].z) < 0.01) : null;
    if (b.on === 'door') { const q = doors.find(q => q.building === b.building), o = F.at(-q.look.w / 4 + q.cx, 0); Object.assign(b, { px: o[0], pz: o[1] }); off = (q.look.porch || 0) + 0.115; w = 0.62; yy = q.y + 1.5; }
    b.height = yy; const at = b.px !== undefined ? { ...b, x: b.px, z: b.pz } : b, h = w * CH / CW;
    put(s, at, yy, w, h, off + 0.034, [x0 / cv.width, 1 - (y0 + CH) / cv.height, (x0 + CW) / cv.width, 1 - y0 / cv.height]); const [bx, bz] = frame(at).at(0, off); back.push({ x: bx, y: yy, z: bz, sx: w, sy: h, sz: 0.05, ry: F.ry }); list.push(b);
  });
  const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; tx.generateMipmaps = true;
  const bm = new T.MeshStandardMaterial({ map: tx, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.5 }), mesh = new T.Mesh(s.geometry(), bm); mesh.name = 'signs:boards'; mesh.receiveShadow = true; group.add(mesh);
  const bk = instanced(new T.BoxGeometry(1, 1, 1), MT.std('sign:back', { color: '#1c232a', rough: 0.5, metal: 0.4 }), back, { shadow: true }); bk.name = 'signs:backs'; group.add(bk);
  // raised lettering: the photographed wording, cut out and stacked in thin layers so that it stands off the wall
  const lc2 = document.createElement('canvas'); lc2.width = 2048; lc2.height = 2048; const q = lc2.getContext('2d'); let y = 0; const ls = new Soup(), glow = [];
  for (const b of other) {
    const text = b.wording || b.name, parts = text.split('|'), px = 104, d = b.door !== undefined ? doors.find(k => k.building === b.building && Math.abs(k.x - cfg.doors[b.door].x) < 0.01 && Math.abs(k.z - cfg.doors[b.door].z) < 0.01) : null, F = frame(b); q.fillStyle = b.color || '#f4f4f0'; q.textBaseline = 'middle'; let tw = 0;
    if (parts.length === 2) { q.font = '700 150px "Helvetica Neue", Arial, sans-serif'; q.fillText(parts[0], 8, y + 80); q.font = '700 70px "Helvetica Neue", Arial, sans-serif'; tw = q.measureText(parts[1]).width; q.fillText(parts[1], 8, y + 190); } else { q.font = `${b.style === 'vertical' ? 700 : 700} ${px}px "Helvetica Neue", Arial, sans-serif`; tw = q.measureText(text).width; q.fillText(text, 8, y + 64); }
    const ph = parts.length === 2 ? 240 : 128, pw = tw + 16, uv = [0, 1 - (y + ph) / 2048, pw / 2048, 1 - y / 2048]; y += ph; const h0 = b.h || 0.4; let h = h0 * ph / (parts.length === 2 ? 150 : 74), w = h * pw / ph, yy, off = 0.03, pos = b;
    const B = byId.get(b.building), g = terrain.surface(...F.at(0, 1));
    if (b.style === 'vertical') { const D = d.look, X = (D.w + 0.14 + (D.side ? 0.77 : 0)) / 2 + 0.36; h = 0.42; w = h * pw / ph; const [x, z] = F.at(0, 0); void x; void z; const o = frame(d).at(X, 0.112), e = d.y + 1.55; b.x = o[0]; b.z = o[1]; b.y = e; // written upwards on the coloured panel
      for (let k = 0; k < 2; k++) { const G = frame(d), P = (X2, Y) => { const p = [o[0] + G.r[0] * X2 + G.n[0] * k * 0.012, o[1] + G.r[1] * X2 + G.n[1] * k * 0.012]; return [p[0], e + Y, p[1]]; }; ls.quad(P(h / 2, -w / 2), P(-h / 2, -w / 2), P(-h / 2, w / 2), P(h / 2, w / 2), [uv[0], uv[1]], [uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]]); } list.push(b); continue; }
    if (b.at === 'canopy' || b.at === 'portal') { yy = d.y + d.canopyY; off = d.look.canopy.d + 0.012; const max = d.look.canopy.w * 0.88; if (w > max) { h *= max / w; w = max; } }
    else { const top = B.y0 + B.height; yy = b.at === 'gable' ? top - (b.building === 'tuke' ? 2.6 : 3.35) : g + clamp((top - g) * 0.62, 4, 9.5); if (b.building === 'union') yy = top - 0.5; if (parts.length === 2) yy = g + clamp((top - g) * 0.5, 4, 7); const max = (b.room || 12) * (b.at === 'gable' ? 0.72 : 0.36); if (w > max) { h *= max / w; w = max; } }
    b.y = yy; for (let k = 0; k < 4; k++) put(ls, pos, yy, w, h, off + k * 0.022, uv); list.push(b); if (b.at === 'portal') glow.push(b);
  }
  const lt = new T.CanvasTexture(lc2); lt.encoding = T.sRGBEncoding; lt.anisotropy = 8; const lm = new T.MeshStandardMaterial({ map: lt, alphaTest: 0.5, roughness: 0.4, metalness: 0.2, envMapIntensity: 0.5, side: T.DoubleSide, emissive: '#fff2dc', emissiveMap: lt, emissiveIntensity: 0 }), lmesh = new T.Mesh(ls.geometry(), lm); lmesh.name = 'signs:letters'; lmesh.receiveShadow = true; group.add(lmesh);
  return { list, setNight(n) { bm.emissive = bm.emissive || new T.Color(); bm.emissiveMap = tx; bm.emissive.set('#fff2dc'); bm.emissiveIntensity = n * 0.16; lm.emissiveIntensity = n * 0.5; } };
}

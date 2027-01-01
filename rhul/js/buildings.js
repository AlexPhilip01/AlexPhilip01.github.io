// Parametric models for every traced campus building except Founder's.
// Footprints come from the campus-map trace (regularised in tools/build_data.py). Façade styles follow the
// original project's observations from a drive round the campus; storey counts and heights are estimates.
import { T, Soup, instanced, mulberry32, obb, offsetRing, ringArea, pointInRing, ringCentroid } from './util.js';
import * as MT from './materials.js';
import { buildTrim } from './trim.js';
import { ARCH2, FULL512, PLAIN2, painters, wallPlan, drawPlan, boxRoof, buildMassing, features } from './facades.js';

// Seated on the terrain: each building has a level floor (y0). Below it a plain plinth runs down to the lowest ground
// along the outline, so nothing floats; on the uphill side the ground rises against the wall, as it does on the real site.
// Roof heights come from the National LIDAR Programme surface model (campus.json, `roof`), where a usable reading exists.

// ------------------------------------------------------------------ archetypes
// bay: width of one façade bay (m); sh: storey height (m); parapet: height above the top storey (m)
export const ARCH = {
  kiosk: { bay: 3.0, sh: 3.0, parapet: 0.35, label: 'Small single-storey building' },
  brick_small: { bay: 3.2, sh: 3.4, parapet: 0.45, label: 'Small brick building' },
  brick_flat: { bay: 3.4, sh: 3.4, parapet: 0.8, label: 'Red-brick building, flat roof' },
  brick_banded: { bay: 3.6, sh: 3.8, parapet: 1.1, label: 'Red-brick building with a pale band at the top' },
  shilling: { bay: 11, sh: 4.0, parapet: 0.6, full: 3, label: 'Silver panels with full-height dark tapering bands' },
  brick_timber: { bay: 4.6, sh: 3.8, parapet: 0.7, label: 'Orange brick with dark timber cladding' },
  panel_block: { bay: 4.2, sh: 4.0, parapet: 0.7, label: 'Teaching block: dark brick piers between pale and dark panel bands' },
  buff_hall: { bay: 3.4, sh: 3.1, parapet: 0.6, label: 'Buff-brick hall of residence' },
  clad_hall: { bay: 3.6, sh: 3.0, parapet: 0.8, label: 'Five-storey hall in rainscreen cladding' },
  gowar: { bay: 4.6, sh: 3.0, parapet: 0.6, label: 'Board-marked concrete hall raised on columns' },
  victorian_pool: { bay: 3.0, sh: 4.4, parapet: 0, label: 'Victorian single-storey pool hall: red brick and pebble-dash, hipped tiled roof with glazing' },
  library: { bay: 3.0, sh: 3.9, parapet: 1.1, label: 'Modern library building with a roof terrace' },
  // drawn from photographs taken in September 2026 (Wikimedia Commons; listed in PHASE3_REPORT.md). `full`: one texture covers the whole wall height
  mccrea: { bay: 6.4, sh: 3.6, parapet: 0, full: 2, roof: { pitch: 0.2, inset: 6.5, over: 1.0, mat: 'brown', clerestory: true }, label: 'Dark brick piers, white panels and black window bands under a low brown roof' },
  wolfson: { bay: 6.0, sh: 3.7, parapet: 0, full: 3, roof: { pitch: 0.62, inset: 3.6, over: 0.3, mat: 'brown' }, label: 'Dark brick piers, white panels and black window bands, three storeys' },
  bedford: { bay: 5.4, sh: 3.7, parapet: 0, full: 2, roof: { pitch: 0.4, inset: 7, over: 0.9, mat: 'slate', plant: true }, label: 'Dark brick with a band of upper windows under a hipped roof' },
  moore: { bay: 4.6, sh: 4.2, parapet: 0.5, full: 2, fins: true, label: 'Glazed building with green and yellow vertical fins on the upper floor' },
  davison: { bay: 6.2, sh: 4.1, parapet: 0.5, full: 3, label: 'Library: striped terracotta and tall windows over a dark glazed ground floor' },
  windsor: { bay: 11, sh: 4.0, parapet: 0, full: 2, roof: { pitch: 0.16, inset: 6, over: 1.3, mat: 'metal' }, label: 'Orange render and full-height glazing under a folded metal roof' },
  horton: { bay: 4.4, sh: 4.0, parapet: 0, full: 2, roof: { pitch: 0.62, inset: 5, over: 0.4, mat: 'tile' }, label: 'Red-brick neo-Georgian building with white sash windows' },
  shingle_hall: { bay: 4.4, sh: 2.9, parapet: 0, full: 4, roof: { pitch: 0.14, inset: 4.5, over: 1.1, mat: 'metal' }, label: 'Curved hall: white ground floor, timber shingles above' },
  low_shed: { bay: 5.0, sh: 4.0, parapet: 0.3, label: 'Low single-storey structure' },
  ...ARCH2
};

const gray = v => `rgb(${v | 0},${v | 0},${v | 0})`;
function brickArea(a, h, x, y, w, hh, base, rnd, course = 7, mortar = 'rgba(235,225,205,0.35)') {
  a.fillStyle = base; a.fillRect(x, y, w, hh);
  for (let yy = y; yy < y + hh; yy += course) {
    a.fillStyle = mortar; a.fillRect(x, yy, w, 1);
    h.fillStyle = '#606060'; h.fillRect(x, yy, w, 1);
    const off = ((yy / course) | 0) % 2 ? 7 : 0;
    for (let xx = x - off; xx < x + w; xx += 14) { a.fillRect(Math.max(x, xx), yy, 1, course); a.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.06 * rnd()})`; a.fillRect(Math.max(x, xx + 1), yy + 1, 13, course - 1); a.fillStyle = mortar; }
  }
}
// glass pane with frame; writes albedo, height (recessed) and roughness (smooth glass)
function pane(a, h, r, x, y, w, hh, { frame = '#f1efe9', fw = 4, glass = '#2b3946', mull = 0, trans = 0, quiet = false } = {}) {
  a.fillStyle = frame; a.fillRect(x, y, w, hh);
  const g = a.createLinearGradient(x, y, x + w * 0.4, y + hh); g.addColorStop(0, '#46596a'); g.addColorStop(0.5, glass); g.addColorStop(1, '#1e2730');
  a.fillStyle = g; a.fillRect(x + fw, y + fw, w - 2 * fw, hh - 2 * fw);
  a.fillStyle = frame;
  for (let i = 1; i <= mull; i++) a.fillRect(x + i * w / (mull + 1) - fw / 3, y, fw * 0.66, hh);
  if (trans) a.fillRect(x, y + hh * trans - fw / 3, w, fw * 0.66);
  h.fillStyle = '#303030'; h.fillRect(x + fw, y + fw, w - 2 * fw, hh - 2 * fw);
  h.fillStyle = '#a0a0a0'; h.fillRect(x, y, w, fw); h.fillRect(x, y + hh - fw, w, fw);
  r.fillStyle = gray(18); r.fillRect(x + fw, y + fw, w - 2 * fw, hh - 2 * fw); if (!quiet) MT.note(a, x, y, w, hh, { mull, trans, frame, metal: MT.isDark(frame) });
}
// The painted bay texture for each archetype. Canvas is 256 x 256 = one bay x one storey.
const BAYS = {
  kiosk: ({ a, h, r, rnd }) => { a.fillStyle = '#c9c4b8'; a.fillRect(0, 0, 256, 256); MTgrain(a, rnd); pane(a, h, r, 70, 60, 116, 120, { frame: '#4a4f55', fw: 5 }); },
  brick_small: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#9e4b38', rnd); pane(a, h, r, 78, 62, 100, 120, { mull: 1 }); a.fillStyle = '#d9d2c4'; a.fillRect(70, 182, 116, 8); },
  brick_flat: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#a2513a', rnd); pane(a, h, r, 56, 70, 144, 120, { mull: 1 }); a.fillStyle = '#e4ddd0'; a.fillRect(50, 190, 156, 8); },
  brick_banded: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#a14d38', rnd); pane(a, h, r, 40, 80, 176, 100, { mull: 2, frame: '#e9e7e1' }); },
  shilling: ({ a, h, r, rnd }) => {
    a.fillStyle = '#c9ccd0'; a.fillRect(0, 0, 256, 256); a.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < 256; y += 32) a.fillRect(0, y, 256, 2); for (let x = 0; x < 256; x += 64) a.fillRect(x, 0, 2, 256);
    a.fillStyle = '#2d323a'; a.beginPath(); a.moveTo(36, 0); a.lineTo(92, 0); a.lineTo(72, 256); a.lineTo(48, 256); a.fill(); a.beginPath(); a.moveTo(168, 0); a.lineTo(208, 0); a.lineTo(236, 256); a.lineTo(184, 256); a.fill();
    r.fillStyle = gray(70); r.beginPath(); r.moveTo(36, 0); r.lineTo(92, 0); r.lineTo(72, 256); r.lineTo(48, 256); r.fill();
    a.fillStyle = '#c94b3c'; for (let i = 0; i < 14; i++) { a.beginPath(); a.arc(104 + (i * 37) % 60, 12 + (i * 23) % 230, 4, 0, 7); a.fill(); }
    pane(a, h, r, 120, 96, 44, 70, { frame: '#3b4048', fw: 4 });
  },
  brick_timber: ({ a, h, r, rnd }) => {
    a.fillStyle = '#5a4434'; a.fillRect(0, 0, 256, 120); for (let x = 0; x < 256; x += 12) { a.fillStyle = `rgba(0,0,0,${0.18 + rnd() * 0.12})`; a.fillRect(x, 0, 2, 120); h.fillStyle = '#505050'; h.fillRect(x, 0, 2, 120); }
    brickArea(a, h, 0, 120, 256, 136, '#c0683f', rnd);
    pane(a, h, r, 28, 26, 200, 70, { mull: 3, frame: '#2b2b2e' }); pane(a, h, r, 50, 160, 72, 70, { frame: '#2b2b2e' });
  },
  panel_block: ({ a, h, r, rnd }) => {
    a.fillStyle = '#efeee8'; a.fillRect(0, 0, 256, 256);
    pane(a, h, r, 40, 40, 216, 130, { frame: '#e9e9e3', fw: 3, mull: 3, glass: '#1d232b' });
    a.fillStyle = '#20262d'; a.fillRect(40, 190, 216, 40); r.fillStyle = gray(90); r.fillRect(40, 190, 216, 40);
    brickArea(a, h, 0, 0, 36, 256, '#4a2f28', rnd, 7, 'rgba(0,0,0,0.25)');
    h.fillStyle = '#c0c0c0'; h.fillRect(0, 0, 36, 256);
  },
  buff_hall: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#cfa877', rnd, 7, 'rgba(255,250,235,0.35)'); a.fillStyle = '#b98b5c'; a.fillRect(0, 222, 256, 10); pane(a, h, r, 40, 64, 78, 110, {}); pane(a, h, r, 138, 64, 78, 110, {}); },
  buff_bay: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#cfa877', rnd, 7, 'rgba(255,250,235,0.35)'); a.fillStyle = '#b98b5c'; a.fillRect(0, 222, 256, 10); pane(a, h, r, 22, 64, 64, 110, {}); a.fillStyle = '#9b2b2e'; a.fillRect(120, 170, 120, 40); pane(a, h, r, 120, 40, 120, 130, { mull: 2 }); },
  clad_beige: ({ a, h, r }) => cladPanel(a, h, r, '#d6c4a6'), clad_terra: ({ a, h, r }) => cladPanel(a, h, r, '#b8583a'), clad_grey: ({ a, h, r }) => cladPanel(a, h, r, '#7d8086'),
  gowar: ({ a, h, r, rnd }) => {
    a.fillStyle = '#a3a39c'; a.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 12) { a.fillStyle = `rgba(60,60,55,${0.08 + rnd() * 0.1})`; a.fillRect(0, y, 256, 2); h.fillStyle = '#707070'; h.fillRect(0, y, 256, 2); }
    pane(a, h, r, 30, 70, 90, 100, { frame: '#e7e7e2' }); pane(a, h, r, 156, 70, 70, 100, { frame: rnd() < 0.5 ? '#e2b432' : '#e7e7e2' });
  },
  victorian_pool: ({ a, h, r, rnd }) => { a.fillStyle = '#d8d0bf'; a.fillRect(0, 0, 256, 256); for (let i = 0; i < 2500; i++) { a.fillStyle = `rgba(${rnd() < 0.5 ? '120,110,95' : '255,250,240'},${0.25 * rnd()})`; a.fillRect(rnd() * 256, rnd() * 160, 2, 2); } brickArea(a, h, 0, 160, 256, 96, '#9e4b38', rnd); a.fillStyle = '#9e4b38'; a.fillRect(0, 70, 256, 14); pane(a, h, r, 84, 92, 88, 60, { mull: 1 }); },
  library: ({ a, h, r, rnd }) => { a.fillStyle = '#c9b999'; a.fillRect(0, 0, 256, 256); MTgrain(a, rnd); pane(a, h, r, 54, 0, 148, 236, { frame: '#3a3f45', fw: 4, trans: 0.72, glass: '#2a3743' }); a.fillStyle = '#c8bda4'; a.fillRect(0, 236, 256, 20); h.fillStyle = '#d0d0d0'; h.fillRect(0, 0, 54, 256); h.fillRect(202, 0, 54, 256); },
  library_ground: ({ a, h, r }) => { a.fillStyle = '#3a3f45'; a.fillRect(0, 0, 256, 256); pane(a, h, r, 6, 6, 244, 244, { frame: '#3a3f45', fw: 3, trans: 0.8, glass: '#33424f' }); },
  // ---- whole-height bays, 512 x 512
  mccrea: ({ a, h, r, rnd }) => { framed(a, h, r, rnd, [['win', 0, 118], ['white', 118, 306], ['win', 306, 436], ['brick', 436, 512]], 118, '#2a3f8f'); },
  wolfson: ({ a, h, r, rnd }) => { framed(a, h, r, rnd, [['win', 0, 92], ['white', 92, 204], ['win', 204, 280], ['white', 280, 384], ['win', 384, 462], ['white', 462, 486], ['brick', 486, 512]], 92, '#6aa3d6'); },
  bedford: ({ a, h, r, rnd }) => {
    brickArea(a, h, 0, 0, 512, 512, '#5b3a32', rnd, 5, 'rgba(0,0,0,0.25)');
    pane(a, h, r, 0, 14, 512, 142, { frame: '#17191c', fw: 9, mull: 3, glass: '#3d4a52' }); a.fillStyle = '#e6e6e2'; a.fillRect(0, 156, 512, 22);
    pane(a, h, r, 170, 318, 84, 120, { frame: '#17191c', fw: 6 }); pane(a, h, r, 290, 318, 84, 120, { frame: '#17191c', fw: 6 }); a.fillStyle = '#2b4aa0'; a.fillRect(0, 0, 9, 512); a.fillRect(0, 0, 512, 10);
  },
  shilling: ({ a, h, r }) => {
    a.fillStyle = '#b4b7bd'; a.fillRect(0, 0, 512, 512); a.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 0; y < 512; y += 73) a.fillRect(0, y, 512, 2); for (const x of [64, 292, 480]) a.fillRect(x, 0, 2, 512); r.fillStyle = gray(110); r.fillRect(0, 0, 512, 512);
    const wedge = (t0, t1, b0, b1) => {
      const P = c => { c.beginPath(); c.moveTo(t0, 0); c.lineTo(t1, 0); c.lineTo(b1, 512); c.lineTo(b0, 512); c.closePath(); };
      a.fillStyle = '#272e39'; P(a); a.fill(); h.fillStyle = '#3c3c3c'; P(h); h.fill(); r.fillStyle = gray(80); P(r); r.fill(); a.save(); P(a); a.clip(); r.save(); P(r); r.clip(); pane(a, h, r, 0, 92, 512, 100, { frame: '#1b2028', fw: 5, mull: 7, glass: '#5b6d78', quiet: true }); r.restore(); a.restore();
    };
    wedge(120, 212, 60, 262); wedge(330, 440, 352, 402);
  },
  davison: ({ a, h, r, rnd }) => {
    const cols = ['#8d5a3b', '#a96f49', '#c39a70', '#6a4430', '#b07c55', '#7a4c34'];
    for (let y = 0; y < 342; y += 7) { a.fillStyle = cols[(rnd() * cols.length) | 0]; a.fillRect(0, y, 512, 6); a.fillStyle = 'rgba(0,0,0,0.45)'; a.fillRect(0, y + 6, 512, 1); h.fillStyle = '#4a4a4a'; h.fillRect(0, y + 6, 512, 1); }
    r.fillStyle = gray(150); r.fillRect(0, 0, 512, 342);
    for (const [x, y] of [[60, 4], [316, 4], [130, 174], [386, 174]]) { pane(a, h, r, x, y, 116, 164, { frame: '#8f8579', fw: 5, trans: 0.32, glass: '#24323b' }); a.fillStyle = '#d9d7d0'; a.fillRect(x + 30, y + 50, 116, 6); }
    a.fillStyle = '#8f8579'; a.fillRect(0, 168, 512, 4); a.fillRect(0, 340, 512, 5);
    pane(a, h, r, 0, 346, 512, 158, { frame: '#23272b', fw: 5, mull: 3, glass: '#2b3840' }); a.fillStyle = '#2c2f33'; a.fillRect(0, 504, 512, 8);
  },
  bronze_panel: ({ a, h, r }) => { a.fillStyle = '#6d4636'; a.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 21) { a.fillStyle = 'rgba(0,0,0,0.35)'; a.fillRect(x, 0, 2, 256); a.fillStyle = `rgba(255,210,180,${0.03 + (x * 7 % 5) * 0.012})`; a.fillRect(x + 2, 0, 19, 256); h.fillStyle = '#3c3c3c'; h.fillRect(x, 0, 2, 256); } r.fillStyle = gray(115); r.fillRect(0, 0, 256, 256); },
  windsor: ({ a, h, r }) => {
    a.fillStyle = '#c8703f'; a.fillRect(0, 0, 512, 512); r.fillStyle = gray(225); r.fillRect(0, 0, 512, 512);
    pane(a, h, r, 196, 0, 316, 512, { frame: '#3a2a26', fw: 7, mull: 4, glass: '#2c3a40' }); a.fillStyle = '#3a2a26'; for (const y of [128, 262, 300]) a.fillRect(196, y, 316, 6); a.fillRect(196, 0, 16, 512); a.fillRect(344, 0, 14, 512); a.fillStyle = '#54362c'; a.fillRect(0, 0, 512, 30);
  },
  horton: ({ a, h, r, rnd }) => {
    brickArea(a, h, 0, 0, 512, 512, '#8d402e', rnd, 5, 'rgba(230,205,185,0.35)');
    const arch = (x, y, w, hh) => { a.fillStyle = '#b4482f'; a.beginPath(); a.ellipse(x + w / 2, y + 18, w / 2 + 12, 34, 0, Math.PI, 0); a.fill(); pane(a, h, r, x, y, w, hh, { frame: '#f2f1ec', fw: 7, mull: 2, trans: 0.5 }); a.fillStyle = '#f2f1ec'; for (const t of [0.17, 0.34, 0.67, 0.84]) a.fillRect(x, y + hh * t, w, 3); };
    arch(196, 74, 120, 178); a.fillStyle = '#c9bfa8'; a.fillRect(0, 278, 512, 13); h.fillStyle = '#d0d0d0'; h.fillRect(0, 278, 512, 13);
    a.fillStyle = '#b4482f'; a.fillRect(182, 322, 148, 16); pane(a, h, r, 192, 338, 128, 128, { frame: '#f2f1ec', fw: 7, mull: 2, trans: 0.5 }); a.fillStyle = '#c9bfa8'; a.fillRect(0, 0, 512, 10);
  },
  moore: ({ a, h, r }) => {
    a.fillStyle = '#5d656d'; a.fillRect(0, 0, 512, 512); pane(a, h, r, 10, 14, 492, 226, { frame: '#5d656d', fw: 6, mull: 3, trans: 0.5, glass: '#27323a' }); pane(a, h, r, 10, 262, 492, 230, { frame: '#555d65', fw: 7, mull: 2, trans: 0.24, glass: '#6f9a90' });
  },
  shingle_hall: ({ a, h, r, rnd }) => {
    for (let y = 0; y < 384; y += 13) for (let x = -((y / 13) % 2) * 6; x < 512; x += 12) { const v = 0.82 + rnd() * 0.32; a.fillStyle = `rgb(${118 * v | 0},${101 * v | 0},${86 * v | 0})`; a.fillRect(x, y, 11, 12); h.fillStyle = gray(120 + rnd() * 50); h.fillRect(x, y, 11, 12); }
    a.fillStyle = '#e4e2dc'; a.fillRect(0, 384, 512, 128); a.fillStyle = '#8d8a82'; a.fillRect(0, 378, 512, 6); a.fillStyle = '#6f7378'; a.fillRect(0, 0, 8, 512);
    for (const y of [30, 158, 286, 404]) { pane(a, h, r, 70, y, 130, 74, { frame: '#e9e8e4', fw: 6, mull: 1 }); pane(a, h, r, 312, y, 130, 74, { frame: '#e9e8e4', fw: 6, mull: 1 }); }
  },
  gowar_rear: ({ a, h, r }) => { // the side facing the access road: pale render, a grey top storey (AccessAble's photographs of Car Park 9)
    a.fillStyle = '#dcdbd2'; a.fillRect(0, 0, 512, 512); a.fillStyle = '#c3c6c4'; a.fillRect(0, 0, 512, 128); a.fillStyle = 'rgba(70,75,78,.55)'; for (const y of [126, 254, 382]) a.fillRect(0, y, 512, 3); a.fillRect(0, 0, 4, 512);
    for (const y of [36, 164, 292, 420]) { pane(a, h, r, 60, y, 160, 60, { frame: '#5c6266', fw: 6, mull: 2 }); pane(a, h, r, 300, y, 160, 60, { frame: '#5c6266', fw: 6, mull: 2 }); }
  },
  low_shed: ({ a, h, r }) => { a.fillStyle = '#7b8077'; a.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 16) { a.fillStyle = 'rgba(0,0,0,0.18)'; a.fillRect(x, 0, 3, 256); h.fillStyle = '#e0e0e0'; h.fillRect(x + 4, 0, 6, 256); } }
};
// the dark-framed panel system shared by McCrea, Queen's and Wolfson: bands of windows and white panels between brick piers
function framed(a, h, r, rnd, bands, pierTop, post) {
  brickArea(a, h, 0, 0, 512, 512, '#50322c', rnd, 5, 'rgba(0,0,0,0.25)');
  for (const [k, y0, y1] of bands) {
    if (k === 'brick') continue;
    const x0 = y0 < pierTop ? 0 : 104, w = 512 - x0;
    if (k === 'win') pane(a, h, r, x0, y0, w, y1 - y0, { frame: '#16181b', fw: 6, mull: x0 ? 5 : 6, glass: '#38454d' });
    else { a.fillStyle = '#e9e9e6'; a.fillRect(x0, y0, w, y1 - y0); a.fillStyle = '#16181b'; for (let i = 0; i <= 6; i++) a.fillRect(x0 + i * (w - 5) / 6, y0, 6, y1 - y0); a.fillRect(x0, y1 - 5, w, 5); h.fillStyle = '#909090'; h.fillRect(x0, y0, w, y1 - y0); }
  }
  a.fillStyle = '#e9e9e6'; a.fillRect(0, pierTop, 104, 10); h.fillStyle = '#c8c8c8'; h.fillRect(0, pierTop + 10, 100, 512);
  a.fillStyle = post; a.fillRect(100, 0, 8, 512);
}
function cladPanel(a, h, r, col) {
  a.fillStyle = col; a.fillRect(0, 0, 256, 256);
  a.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < 256; y += 64) a.fillRect(0, y, 256, 3); a.fillRect(126, 0, 3, 256);
  h.fillStyle = '#505050'; for (let y = 0; y < 256; y += 64) h.fillRect(0, y, 256, 3); h.fillRect(126, 0, 3, 256);
  r.fillStyle = gray(150); r.fillRect(0, 0, 256, 256);
  pane(a, h, r, 64, 64, 128, 120, { frame: '#5b6067', fw: 6, mull: 1 });
}
function MTgrain(a, rnd) { for (let i = 0; i < 3000; i++) { a.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 * rnd()})`; a.fillRect(rnd() * 256, rnd() * 256, 1.5, 1.5); } }

Object.assign(BAYS, painters({ brickArea, pane, cladPanel }));
function bayMaterial(name) {
  return MT.std('bay:' + name, { tex: MT.painted('bay:' + name, (ARCH[name] && ARCH[name].full) || name === 'shilling' || FULL512.has(name) ? 512 : 256, BAYS[name], { normal: 2.2 }), rough: 0.85, metal: 0.05, envI: 0.9 });
}
const PLAIN = {
  kiosk: '#c9c4b8', brick_small: '#9e4b38', brick_flat: '#a2513a', brick_banded: '#ece9e1', shilling: '#c9ccd0', brick_timber: '#5a4434',
  panel_block: '#2a2f36', buff_hall: '#cfa877', clad_hall: '#e2e2de', gowar: '#a3a39c', victorian_pool: '#9e4b38', library: '#c9b999', mccrea: '#50322c', wolfson: '#50322c', bedford: '#5b3a32', moore: '#5d656d', davison: '#3b3f44', windsor: '#7c4a34', horton: '#8d402e', shingle_hall: '#d9d7d0', low_shed: '#7b8077', ...PLAIN2
};
// Plain surfaces (parapets, gables, chimneys) differ only in colour. Each keeps its own material as a label while the geometry is
// collected; mergePlain() then draws them as two meshes, flat and brick, with the colour stored per vertex.
const NEUTRAL = '#c9c0bb';
function plainMaterial(arch) {
  const col = PLAIN[arch], isBrick = /brick|buff|victorian|reid|runnymede|court|villa$|^su$|^arts|wilson|red_|wett_terrace|^emu|^williams|highfield|penrose|woodlands|ge_centre|boil_lodge|boil_range|chestnuts/.test(arch) && arch !== 'brick_banded', m = MT.std('plain:' + (isBrick ? 'b' : 'f') + col, { color: col, rough: isBrick ? 0.9 : 0.8 });
  m.userData.plain = { brick: isBrick, col }; return m;
}
function mergePlain(soups, group) {
  const lin = c => new T.Color(c).convertSRGBToLinear(), n = lin(NEUTRAL);
  for (const brick of [false, true]) {
    const part = [...soups].filter(([m, s]) => m.userData.plain && m.userData.plain.brick === brick && !s.empty); if (!part.length) continue;
    const gs = part.map(([, s]) => s.geometry()), N = gs.reduce((a, g) => a + g.attributes.position.count, 0), geo = new T.BufferGeometry();
    for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(N * w); let o = 0; for (const g of gs) { a.set(g.attributes[k].array.subarray(0, g.attributes.position.count * w), o); o += g.attributes.position.count * w; } geo.setAttribute(k, new T.BufferAttribute(a, w)); }
    const c = new Float32Array(N * 3); let o = 0; part.forEach(([m], i) => { const q = brick ? lin(m.userData.plain.col) : m.color, t = brick ? [q.r / n.r, q.g / n.g, q.b / n.b] : [q.r, q.g, q.b]; for (let k = 0; k < gs[i].attributes.position.count; k++) c.set(t, o + k * 3); o += gs[i].attributes.position.count * 3; }); geo.setAttribute('color', new T.BufferAttribute(c, 3));
    const mat = brick ? MT.std('plainmerged:brick', { tex: MT.brick('plain:neutral', { base: NEUTRAL, tile: 1.2, size: 256, burnt: 0 }), rough: 0.9 }) : MT.std('plainmerged:flat', { color: '#ffffff', rough: 0.8 }); mat.vertexColors = true; mat.needsUpdate = true;
    const mesh = new T.Mesh(geo, mat); mesh.receiveShadow = true; mesh.name = 'buildings:plain'; group.add(mesh);
  }
}

// buildings made of parts with different roof levels (Davison, Sports Centre): outlines and tops from the surface model
function buildParts({ S, b, y0, gLo, plinthM, roofFlat, coping, glassBal, wallM, plainM, bayMaterial, terraceDeck }) {
  let top = 0; const edges = (r, f) => { for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > 0.05) f(a, c, L); } };
  const lid = (r, h) => { const inn = offsetRing(r, -0.3); S(roofFlat).cap(inn, h - 0.35, [], false, 1 / 4); S(coping).cap(r, h, [inn], false, 1); edges(inn, (a, c) => S(plainM).wall(c[0], c[1], a[0], a[1], h - 0.36, h, 0, 1, 1)); };
  const foot = r => edges(r, (a, c) => S(plinthM).wall(a[0], a[1], c[0], c[1], gLo - y0 - 0.6, 0, 0, 1 / 3, 1 / 3));
  if (b.arch === 'davison') {
    const P = Object.fromEntries(b.parts.map(p => [p.name, p])), H = P.body.top - y0, st = H / 3, hb = P.bar.top - y0, ht = P.terrace.top - y0, bz = bayMaterial('bronze_panel'), gl = MT.glass('davison', { color: '#1a262d', envI: 0.45 }), mull = MT.std('davison:frame', { color: '#6f655a', rough: 0.5, metal: 0.3 });
    edges(P.body.o, (a, c, L) => S(wallM).wall(...a, ...c, 0, H, 0, Math.max(1, Math.round(L / 6.2)) / L, 1 / H)); lid(P.body.o, H + 0.4); edges(P.body.o, (a, c) => S(plainM).wall(...a, ...c, H, H + 0.4, 0, 1, 1)); foot(P.body.o);
    // terrace wing: the same wall one storey lower, with a timber roof terrace behind a glass screen
    edges(P.terrace.o, (a, c, L) => S(wallM).wall(...a, ...c, 0, ht, 0, Math.max(1, Math.round(L / 6.2)) / L, (2 / 3) / ht)); S(coping).cap(P.terrace.o, ht, [offsetRing(P.terrace.o, -0.3)], false, 1); S(terraceDeck).cap(offsetRing(P.terrace.o, -0.3), ht - 0.02, [], false, 1 / 2); const gr = offsetRing(P.terrace.o, -0.5); edges(gr, (a, c) => { S(glassBal).wall(...a, ...c, ht, ht + 1.2, 0, 1, 1); S(glassBal).wall(...c, ...a, ht, ht + 1.2, 0, 1, 1); }); foot(P.terrace.o);
    // the bronze-clad bar, raised over a recessed glazed ground floor, its end window facing Founder's Square
    const r = P.bar.o, inr = offsetRing(r, -1.2), g0 = 3.9, sw = b.recess || 0; // the entrance front is set back further (photographs): its glazing and doors are in library.js
    let fi = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], m = r[fi], n = r[(fi + 1) % r.length]; if ((p[1] + q[1]) - (p[0] + q[0]) > (m[1] + n[1]) - (m[0] + n[0])) fi = i; }); if (sw) { const a = r[fi], c = r[(fi + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = -(c[1] - a[1]) / L * (sw - 1.2), dz = (c[0] - a[0]) / L * (sw - 1.2); for (const i of [fi, (fi + 1) % r.length]) inr[i] = [inr[i][0] + dx, inr[i][1] + dz]; }
    edges(inr, (a, c, L) => sw && a === inr[fi] ? 0 : S(gl).wall(...a, ...c, 0, g0, 0, 1 / 3, 1 / 3)); foot(inr); S(coping).cap(r, g0, [], true, 1); edges(r, (a, c, L) => S(bz).wall(...a, ...c, g0, hb, 0, 1 / 4, 1 / (hb - g0))); lid(r, hb + 0.05);
    let e = null; edges(r, (a, c, L) => { const s = (a[0] + c[0]) / 2 * -0.7 + (a[1] + c[1]) / 2 * 0.7; if (!e || s > e.s) e = { a, c, L, s }; }); // the south-west end
    const ux = (e.c[0] - e.a[0]) / e.L, uz = (e.c[1] - e.a[1]) / e.L, nx = uz, nz = -ux, Q = (t, y, o) => [e.a[0] + ux * t + nx * o, y, e.a[1] + uz * t + nz * o], n = 4, y1 = g0 + 1.1, y2 = hb - 0.7, w = (e.L - 1) / n;
    // Phase 5C, from a photograph: a copper surround; four bays between pale mullions; in each a lower pane, a transom, an upper pane parted by a thin mullion, and a pale panel at the foot
    const copper = MT.std('davison:copper', { color: '#6e4231', rough: 0.5, metal: 0.35, envI: 0.45 }), ya = g0 + 0.55, yb = g0 + 1.3, yc = yb + (y2 - yb) * 0.42, z = y => 0.05 + 0.75 * (y - g0) / (hb - g0), pane = (t0, t1, a, c, m, d) => S(m).quad(Q(t0, a, z(a) + d), Q(t0, c, z(c) + d), Q(t1, c, z(c) + d), Q(t1, a, z(a) + d), [0, 0], [0, 1], [1, 1], [1, 0]);
    const bar3 = (t, wd, a, c, m, d) => { const f = 0.0, P = (q, y, o) => Q(t + q, y, z(y) + o); S(m).quad(P(-wd / 2, a, d), P(-wd / 2, c, d), P(wd / 2, c, d), P(wd / 2, a, d), [0, 0], [0, 1], [1, 1], [1, 0]); for (const e of [-1, 1]) { const A = P(e * wd / 2, a, f), B = P(e * wd / 2, c, f), C = P(e * wd / 2, c, d), D = P(e * wd / 2, a, d); e < 0 ? S(m).quad(A, B, C, D, [0, 0], [0, 1], [1, 1], [1, 0]) : S(m).quad(D, C, B, A, [0, 0], [0, 1], [1, 1], [1, 0]); } }, beam3 = (y, h, m, d) => { const P = (t, yy, o) => Q(t, yy, z(yy) + o); S(m).quad(P(0.45, y, d), P(0.45, y + h, d), P(e.L - 0.45, y + h, d), P(e.L - 0.45, y, d), [0, 0], [0, 1], [1, 1], [1, 0]); S(m).quad(P(0.45, y + h, d), P(0.45, y + h, 0), P(e.L - 0.45, y + h, 0), P(e.L - 0.45, y + h, d), [0, 0], [0, 1], [1, 1], [1, 0]); S(m).quad(P(0.45, y, 0), P(0.45, y, d), P(e.L - 0.45, y, d), P(e.L - 0.45, y, 0), [0, 0], [0, 1], [1, 1], [1, 0]); };
    pane(0.4, e.L - 0.4, yb, y2, gl, 0.02); pane(0.4, e.L - 0.4, ya, yb, mull, 0.03);
    for (let i = 0; i <= n; i++) bar3(0.5 + i * w, 0.34, ya - 0.1, hb - 0.45, mull, 0.3); for (let i = 0; i < n; i++) bar3(0.5 + (i + 0.5) * w, 0.07, yc, y2, mull, 0.14); beam3(yb - 0.08, 0.12, mull, 0.2); beam3(yc - 0.06, 0.12, mull, 0.12); beam3(y2 - 0.05, 0.3, mull, 0.26);
    bar3(0.18, 0.44, g0 - 0.02, hb + 0.05, copper, 0.62); bar3(e.L - 0.18, 0.44, g0 - 0.02, hb + 0.05, copper, 0.62); { const P = (t, y, o) => Q(t, y, z(y) + o), L0 = -0.04, L1 = e.L + 0.04; for (const [a, c] of [[g0 - 0.02, ya - 0.08], [hb - 0.42, hb + 0.05]]) { S(copper).quad(P(L0, a, 0.62), P(L0, c, 0.62), P(L1, c, 0.62), P(L1, a, 0.62), [0, 0], [0, 1], [1, 1], [1, 0]); S(copper).quad(P(L0, c, 0.62), P(L0, c, -0.4), P(L1, c, -0.4), P(L1, c, 0.62), [0, 0], [0, 1], [1, 1], [1, 0]); S(copper).quad(P(L0, a, -0.4), P(L0, a, 0.62), P(L1, a, 0.62), P(L1, a, -0.4), [0, 0], [0, 1], [1, 1], [1, 0]); } }
    if (b.overhang) { const o = b.overhang, h0 = o.base, h1 = o.top - y0, k = (2 / 3) / (h1 - h0); edges(o.o, (a, c, L) => S(wallM).wall(...a, ...c, h0, h1, 0, Math.max(1, Math.round(L / 6.2)) / L, k, 1 / 3 - h0 * k)); S(coping).cap(o.o, h0, [], true, 1); edges(o.o, (a, c) => S(plainM).wall(...a, ...c, h1, h1 + 0.3, 0, 1, 1)); lid(o.o, h1 + 0.3); } // the upper floors over the rear ramp
    top = hb + 0.05;
  } else for (const p of b.parts) {
    const h = p.top - y0, PA = ARCH[p.style]; edges(p.o, (a, c, L) => S(bayMaterial(p.style)).wall(...a, ...c, 0, h, 0, Math.max(1, Math.round(L / PA.bay)) / L, 1 / h)); foot(p.o); top = Math.max(top, h + 0.3);
    if (!p.ridge) { edges(p.o, (a, c) => S(plainM).wall(...a, ...c, h, h + 0.3, 0, 1, 1)); lid(p.o, h + 0.3); continue; }
    // shallow curved roof over the hall
    const o = obb(p.o), rise = p.ridge - p.top, px = -o.dz, pz = o.dx, W = o.W / 2 + 0.3, L = o.L / 2 + 0.3, m = S(MT.std('roof:metal')), at = (u, t) => { const q = -1 + 2 * t; return [o.cx + o.dx * u + px * q * W, h + rise * (1 - q * q), o.cz + o.dz * u + pz * q * W]; };
    for (let k = 0; k < 10; k++) { const t0 = k / 10, t1 = (k + 1) / 10; m.quad(at(-L, t0), at(-L, t1), at(L, t1), at(L, t0), [0, t0 * W], [0, t1 * W], [2 * L, t1 * W], [2 * L, t0 * W]); for (const s of [-1, 1]) { const a = at(s * L, t0), c = at(s * L, t1), a0 = [a[0], h, a[2]], c0 = [c[0], h, c[2]]; if (s > 0) S(plainM).quad(a0, a, c, c0, [0, 0], [0, 1], [1, 1], [1, 0]); else S(plainM).quad(c0, c, a, a0, [0, 0], [0, 1], [1, 1], [1, 0]); } }
    top = Math.max(top, h + rise);
  }
  return top;
}

const FIN = ['#5f8f2f', '#7aa53a', '#d9cf2a', '#e4dc3e', '#8a8a2c', '#8fc3a4', '#4c7a33'];
// eaves, a roof slope rising inwards from every side, and a level top: works for any outline, including courts
function skirtRoof(S, mats, bronze, glass, wallM, R, ring, holes, wallTop, box, b) {
  const same = (p, q) => p.every((_, i) => { const j = (i + 1) % p.length; return (p[j][0] - p[i][0]) * (q[j][0] - q[i][0]) + (p[j][1] - p[i][1]) * (q[j][1] - q[i][1]) > 0; });
  let inset = R.inset, I, H; for (let k = 0; k < 8; k++, inset *= 0.75) { I = offsetRing(ring, -inset); H = holes.map(h => offsetRing(h, inset)); if (same(ring, I) && holes.every((h, i) => same(h, H[i]))) break; }
  const rs = S(mats[R.mat]), o = R.over, y0 = wallTop - o * R.pitch, y1 = wallTop + inset * R.pitch, sl = Math.hypot(inset + o, y1 - y0), O = offsetRing(ring, o), HO = holes.map(h => offsetRing(h, -o));
  const slope = (out, inn, base) => { for (let i = 0; i < out.length; i++) { const j = (i + 1) % out.length, a = out[i], c = out[j], d = inn[j], e = inn[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.02) continue;
    rs.quad([a[0], y0, a[1]], [e[0], y1, e[1]], [d[0], y1, d[1]], [c[0], y0, c[1]], [0, 0], [0, sl], [L, sl], [L, 0]);
    // fascia and soffit
    const f = S(bronze); f.quad([a[0], y0 - 0.28, a[1]], [a[0], y0 + 0.02, a[1]], [c[0], y0 + 0.02, c[1]], [c[0], y0 - 0.28, c[1]], [0, 0], [0, 1], [1, 1], [1, 0]);
    const p = base[i], q = base[j]; f.quad([a[0], y0 - 0.28, a[1]], [c[0], y0 - 0.28, c[1]], [q[0], y0 - 0.28, q[1]], [p[0], y0 - 0.28, p[1]], [0, 0], [0, 1], [1, 1], [1, 0]); } };
  slope(O, I, ring); holes.forEach((h, i) => slope(HO[i], H[i], h)); rs.cap(I, y1, H, false, 1 / 4);
  let top = y1; const u = [box.dx, box.dz], v = [-box.dz, box.dx], inA = (x, z) => pointInRing(x, z, I) && !H.some(h => pointInRing(x, z, h));
  if (R.clerestory) { // a long glazed strip along the top of the roof (McCrea, Queen's)
    const w = Math.min(3, box.W * 0.12), L = box.L * 0.5, h = 1.5; let ok = true; for (let t = -1; t <= 1; t += 0.25) for (const s of [-1, 1]) ok = ok && inA(box.cx + u[0] * t * L / 2 + v[0] * s * w / 2, box.cz + u[1] * t * L / 2 + v[1] * s * w / 2);
    if (ok) { const ry = Math.atan2(-u[1], u[0]); S(glass).box(box.cx, y1 + h / 2, box.cz, L, h, w, ry, 1); rs.box(box.cx, y1 + h + 0.12, box.cz, L + 0.6, 0.25, w + 0.6, ry, 1); top += h + 0.25; }
  }
  if (R.plant) { const L = Math.min(16, box.L * 0.35), w = Math.min(7, box.W * 0.25); if (inA(box.cx, box.cz)) { S(MT.std('louvre', { color: '#9a978f', rough: 0.8 })).box(box.cx, y1 + 1.3, box.cz, L, 2.6, w, Math.atan2(-u[1], u[0]), 1); top += 2.6; } }
  void wallM; void b; return top;
}

// ------------------------------------------------------------------ geometry builder
export function buildBuildings(data, founders, terrain, { phone = false } = {}) {
  const group = new T.Group(); group.name = 'campus buildings';
  const soups = new Map(); // material -> Soup
  const S = m => { if (!soups.has(m)) soups.set(m, new Soup()); return soups.get(m); };
  const roofFlat = MT.std('roof:flat', { tex: MT.concrete('roof', { base: '#55585b', tile: 4 }), rough: 0.95, envI: 0.15 });
  const roofTile = MT.std('roof:tile', { tex: MT.roofTiles('halls', { base: '#74402f', tile: 1.0 }), rough: 0.85, envI: 0.2 });
  const roofSlate = MT.std('roof:slate', { tex: MT.roofTiles('slate', { base: '#4a4f57', tile: 1.0 }), rough: 0.7, envI: 0.25 });
  const coping = MT.std('coping', { tex: MT.stone('coping', { base: '#d5d0c6', tile: 1.2 }), rough: 0.7 });
  const glassRoof = MT.glass('rooflight', { color: '#5f7d8c', rough: 0.05 });
  const terraceDeck = MT.std('deck', { tex: MT.timber('deck', { base: '#8d6d4f', tile: 2 }), rough: 0.85 });
  const glassBal = MT.std('glass:balustrade', { color: '#9fb8c4', rough: 0.05, metal: 0.1, transparent: true, opacity: 0.35, envI: 1.4 });
  const roofMats = { white: MT.std('roof:white', { tex: MT.leadRoof('whiteroof', { base: '#dedfdc' }), rough: 0.6, metal: 0.1, envI: 0.5 }), brown: MT.std('roof:brown', { tex: MT.roofTiles('brownroof', { base: '#5f4a3c', tile: 1.4 }), rough: 0.85, envI: 0.2 }), slate: roofSlate, tile: roofTile, green: MT.std('roof:green', { color: '#5d6b45', rough: 1, envI: 0.2 }), pale: MT.std('roof:pale', { tex: MT.leadRoof('paleroof', { base: '#b4b7b6' }), rough: 0.5, metal: 0.35, envI: 0.6 }), copper: MT.std('roof:copper', { tex: MT.leadRoof('copperroof', { base: '#7a5a48' }), rough: 0.5, metal: 0.4, envI: 0.6 }), metal: MT.std('roof:metal', { tex: MT.leadRoof('metalroof', { base: '#6d7072' }), rough: 0.5, metal: 0.4, envI: 0.6 }) };
  for (const m of Object.values(roofMats)) m.side = T.DoubleSide; // the undersides of eaves
  const rims = [], cs = S(coping), cap0 = cs.cap; cs.cap = function (r, h, ho, down, k) { if (!down && ho && ho.length) rims.push([r, this.p.length]); return cap0.call(this, r, h, ho, down, k); }; // roof edges, for trim.js
  const plinthM = MT.std('plinth', { tex: MT.concrete('plinth', { base: '#8b8880', tile: 3 }), rough: 0.95, envI: 0.2 });
  const render9 = MT.std('render:gowar', { color: '#dcdbd2', rough: 0.9, envI: 0.3 }), soffit9 = MT.std('soffit:gowar', { color: '#a9a79f', rough: 0.95, envI: 0.25 }), block9 = MT.std('block:gowar', { tex: MT.blockPaving('block9', { base: '#8b8173', tile: 1.8, vary: 0.12 }), rough: 0.95, envI: 0.25 });
  const bronze = MT.std('bronze', { color: '#3f2a22', rough: 0.5, metal: 0.4, envI: 0.5 }), bigGlass = MT.glass('biggl', { color: '#31424a' });
  const fins = [];
  const lanterns = [], pilotis = [], dormers = [];
  const list = [];
  const rnd = mulberry32(7);
  let cladK = 0, buffK = 0;
  const inFounders = (x, z) => founders && pointInRing(x, z, founders.outline);

  for (const b of data.buildings) {
    if (b.arch === 'founders' || b.arch === 'lodge') continue;
    if (inFounders(b.c[0], b.c[1])) continue; // small items traced inside Founder's courtyards (statue bases)
    let arch = b.arch, A = ARCH[arch];
    if (!A) { console.warn('unknown archetype', arch); arch = 'brick_flat'; A = ARCH[arch]; }
    let storeys = arch === 'library' ? 4 : arch === 'low_shed' ? 1 : (b.storeys || 2);
    const [gLo, gHi] = terrain.range(b.o), y0 = b.floor || gLo + 0.35 * (gHi - gLo);
    // storey height is stretched so that the walls end at the surveyed eaves (kept within a believable range)
    const pitchedRoof = !!A.roof || !!A.gable || arch === 'buff_hall' || arch === 'victorian_pool' || arch === 'brick_small', nSt = A.full || storeys; let sh = b.roof && b.roof.eaves ? Math.min(5.6, Math.max(2.5, ((b.roof.pitch || pitchedRoof ? b.roof.eaves : Math.max(b.roof.eaves, b.roof.median)) - y0 - A.parapet) / nSt)) : b.low_top ? b.low_top : b.published_height ? (b.published_height - A.parapet) / nSt : A.sh;
    const marks = new Map([...soups].map(([m, s]) => [m, s.p.length])), nl = lanterns.length, np = pilotis.length, nf = fins.length, nd = dormers.length;
    let partsTop = 0; const ring = b.o, holes = b.h || [], box = obb(ring), rectFill = Math.abs(ringArea(ring)) / (box.L * box.W);
    // simple pitched and mansard roofs of the newer styles: the surveyed slope is carried out to the wall face to find the eaves
    const own = !b.parts && (A.gable || A.mansard || A.steep) && b.roof && rectFill > 0.8 ? (() => { const g = (b.roof.top - b.roof.eaves) / Math.max(1, box.W / 2 - 2.2), rg = b.roof.top - y0; return A.mansard ? { eave: rg - 3.1, ridge: rg } : { eave: Math.max(2.4, rg - Math.max(A.steep || 0.22, g) * box.W / 2), ridge: rg }; })() : null;
    if (own && !A.full) storeys = Math.max(1, Math.round(own.eave / A.sh));
    const lift = b.pilotis || 0, wallTop = own ? own.eave : lift + nSt * sh, top = wallTop + A.parapet; if (own && !A.full) sh = wallTop / storeys;
    let bayKey = arch;
    if (arch === 'clad_hall') bayKey = ['clad_beige', 'clad_terra', 'clad_grey'][cladK++ % 3];
    if (arch === 'buff_hall') bayKey = (buffK++ % 3) ? 'buff_bay' : 'buff_hall';
    const wallM = bayMaterial(BAYS[bayKey] ? bayKey : 'red_plain'), plainM = plainMaterial(arch);
    const pitched = (arch === 'buff_hall' && rectFill > 0.86 && box.W < 24 && !(b.roof && b.roof.flat)) || arch === 'victorian_pool' || arch === 'brick_small';
    const rings = [ring, ...holes]; // outer ring is counter-clockwise, holes clockwise: walls face away from the solid
    // walls: whole bays per edge, one row of the bay texture per storey
    if (b.block) partsTop = buildMassing({ dormers, S, b, y0, gLo, plinthM, roofFlat, coping, bay: bayMaterial, plain: plainMaterial, roofMats, glassRoof, bronze });
    else if (b.parts) partsTop = buildParts({ S, b, y0, gLo, plinthM, roofFlat, coping, glassBal, wallM, plainM, bayMaterial, terraceDeck });
    for (const rg of b.parts ? [] : rings) {
      for (let i = 0; i < rg.length; i++) {
        const [x0, z0] = rg[i], [x1, z1] = rg[(i + 1) % rg.length], L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 0.05) continue;
        const n = Math.max(1, Math.round(L / A.bay));
        if (b.undercroft && rg === ring && b.rear.includes(i)) { // open at ground level where Car Park 9 runs underneath (tools/car_park9.py)
          const M9 = S(bayMaterial('gowar_rear')), ux = (x1 - x0) / L, uz = (z1 - z0) / L, cuts = b.undercroft.flatMap(u => u.cut.filter(c => c[0] === i).map(c => [c[1] * L, c[2] * L, u.soffit - y0])).sort((p, q) => p[0] - q[0]); let at = 0;
          const piece = (s, e, lo) => { if (e - s < 0.02) return; const p = [x0 + ux * s, z0 + uz * s, x0 + ux * e, z0 + uz * e], up = Math.max(sh, Math.ceil(lo / sh - 0.15) * sh); if (lo > 0) { M9.wall(...p, up, wallTop, s, n / L, 1 / wallTop); S(render9).wall(...p, lo, up, 0, 0.4, 0.4); } else { M9.wall(...p, 0, wallTop, s, n / L, 1 / wallTop); S(plinthM).wall(...p, gLo - y0 - 0.6, 0, 0, 1 / 3, 1 / 3); } };
          for (const [s, e, lo] of cuts) { piece(at, s, 0); piece(s, e, lo); at = e; } piece(at, L, 0); continue;
        }
        const vs = A.full ? 1 / wallTop : 1 / sh, wp = wallPlan(arch, b, L, (z1 - z0) / L, -(x1 - x0) / L, [x0, z0], [x1, z1], wallTop, sh);
        if (wp) drawPlan(S, bayMaterial, wp, [x0, z0], [x1, z1], L, wallTop, vs, sh, A.bay);
        else if (arch === 'library') {
          S(bayMaterial('library_ground')).wall(x0, z0, x1, z1, 0, sh, 0, n / L, 1 / sh);
          S(wallM).wall(x0, z0, x1, z1, sh, wallTop, 0, n / L, 1 / sh, -1);
        } else if (A.full) S(wallM).wall(x0, z0, x1, z1, 0, wallTop, 0, n / L, 1 / wallTop);
        else S(wallM).wall(x0, z0, x1, z1, lift, wallTop, 0, n / L, 1 / sh, -lift / sh);
        S(plinthM).wall(x0, z0, x1, z1, gLo - y0 - 0.6, 0, 0, 1 / 3, 1 / 3);
        if (A.fins) for (let t = 0.4; t < L - 0.2; t += 0.62) { const ux = (x1 - x0) / L, uz = (z1 - z0) / L, c = FIN[(rnd() * FIN.length) | 0]; fins.push({ x: x0 + ux * t + uz * 0.4, z: z0 + uz * t - ux * 0.4, y: wallTop * 0.745, sy: wallTop * 0.47, ry: Math.atan2(ux, uz) + 0.5, color: new T.Color(c) }); }
        if (!pitched && A.parapet > 0) S(plainM).wall(x0, z0, x1, z1, wallTop, top, 0, 1 / 1.2, 1 / 1.2);
      }
    }
    if (b.undercroft) for (const u of b.undercroft) { // soffit, blockwork at the back, side walls
      const y = u.soffit - y0; S(soffit9).cap(u.o, y, [], true, 1 / 3); for (const [ax, az, bx, bz] of u.walls) { S(block9).wall(bx, bz, ax, az, u.ground[0] - y0 - 0.4, y, 0, 1 / 1.8, 1 / 1.8); S(block9).wall(ax, az, bx, bz, u.ground[0] - y0 - 0.4, y, 0, 1 / 1.8, 1 / 1.8); }
    }
    if (lift) { // underside and columns (Gowar is raised over parking)
      S(MT.std('soffit', { color: '#8d8d87', rough: 0.9 })).cap(ring, lift, holes, true, 1 / 3);
      for (const rg of [ring]) for (let i = 0; i < rg.length; i++) { const [x0, z0] = rg[i], [x1, z1] = rg[(i + 1) % rg.length], L = Math.hypot(x1 - x0, z1 - z0); for (let t = 1.2; t < L - 0.8; t += 6.5) pilotis.push({ x: x0 + (x1 - x0) * t / L, y: lift / 2, z: z0 + (z1 - z0) * t / L, sy: lift }); }
    }
    let roofTop = b.parts ? partsTop : top;
    // a slope read off the surface model on a building with no drawn roof of its own
    const RS = own ? null : A.roof || (!pitched && b.roof && b.roof.pitch && b.roof.top - b.roof.eaves > 0.8 && b.roof.top - b.roof.eaves < 5 ? { pitch: Math.min(0.8, Math.max(0.12, b.roof.pitch)), inset: Math.min(9, (b.roof.top - b.roof.eaves) / Math.min(0.8, Math.max(0.12, b.roof.pitch))), over: 0.35, mat: A.roofMat || 'metal' } : null);
    if (b.parts) void 0;
    else if (own) { const q = boxRoof({ S, mat: roofMats[A.roofMat || 'slate'], gableMat: plainM, soffit: bronze }, ring, own.eave, own.ridge, { gable: !!A.gable, over: arch === 'pool' ? 0.8 : 0.45, mansard: A.mansard ? 2.4 : null }); if (q.dorm) dormers.push(...q.dorm); if (rectFill < 0.98) S(roofFlat).cap(ring, own.eave - 0.03, holes, false, 1 / 4); roofTop = own.ridge; if (arch === 'pool') { roofTop += 1.4; const o = box; S(bronze).box(o.cx, own.ridge + 0.35, o.cz, 2.6, 1.3, 1.6, Math.atan2(-o.dz, o.dx), 1); } }
    else if (RS) roofTop = skirtRoof(S, roofMats, bronze, bigGlass, plainM, RS, ring, holes, wallTop, box, b);
    else
    if (pitched) {
      // pitched (gable or hipped) roof over the oriented box of the footprint
      const ov = 0.45, Lr = box.L + ov * 2, Wr = box.W + ov * 2, rh = arch === 'victorian_pool' ? Math.min(4.2, box.W * 0.35) : Math.min(4.8, box.W * 0.34);
      const hip = arch === 'victorian_pool' || arch === 'brick_small' ? Math.min(Wr / 2, Lr / 2) * 0.95 : 0;
      const dx = box.dx, dz = box.dz, px = -dz, pz = dx; // along / across
      const P = (u, v, y) => [box.cx + dx * u + px * v, y, box.cz + dz * u + pz * v];
      const y0 = wallTop, ridgeHalf = Lr / 2 - hip, R = arch === 'victorian_pool' ? roofSlate : roofTile;
      const rs = S(R), sl = Math.hypot(Wr / 2, rh);
      rs.quad(P(-Lr / 2, -Wr / 2, y0), P(-ridgeHalf, 0, y0 + rh), P(ridgeHalf, 0, y0 + rh), P(Lr / 2, -Wr / 2, y0), [0, 0], [hip, sl], [Lr - hip, sl], [Lr, 0]);
      rs.quad(P(Lr / 2, Wr / 2, y0), P(ridgeHalf, 0, y0 + rh), P(-ridgeHalf, 0, y0 + rh), P(-Lr / 2, Wr / 2, y0), [0, 0], [hip, sl], [Lr - hip, sl], [Lr, 0]);
      if (hip > 0) {
        rs.tri(P(Lr / 2, -Wr / 2, y0), P(ridgeHalf, 0, y0 + rh), P(Lr / 2, Wr / 2, y0), [0, 0], [Wr / 2, sl], [Wr, 0]);
        rs.tri(P(-Lr / 2, Wr / 2, y0), P(-ridgeHalf, 0, y0 + rh), P(-Lr / 2, -Wr / 2, y0), [0, 0], [Wr / 2, sl], [Wr, 0]);
      } else {
        const gs = S(plainM);
        gs.tri(P(Lr / 2 - ov, -Wr / 2 + ov, y0), P(Lr / 2 - ov, 0, y0 + rh - 0.1), P(Lr / 2 - ov, Wr / 2 - ov, y0), [0, 0], [box.W / 2, rh], [box.W, 0]);
        gs.tri(P(-Lr / 2 + ov, Wr / 2 - ov, y0), P(-Lr / 2 + ov, 0, y0 + rh - 0.1), P(-Lr / 2 + ov, -Wr / 2 + ov, y0), [0, 0], [box.W / 2, rh], [box.W, 0]);
      }
      if (arch === 'victorian_pool') { // glazed section over the pool (NHLE 1378057)
        const gl = S(glassRoof); gl.quad(P(-ridgeHalf * 0.8, -1.2, y0 + rh - 0.35), P(-ridgeHalf * 0.8, 0, y0 + rh + 0.05), P(ridgeHalf * 0.8, 0, y0 + rh + 0.05), P(ridgeHalf * 0.8, -1.2, y0 + rh - 0.35), [0, 0], [0, 1], [1, 1], [1, 0]);
        gl.quad(P(ridgeHalf * 0.8, 1.2, y0 + rh - 0.35), P(ridgeHalf * 0.8, 0, y0 + rh + 0.05), P(-ridgeHalf * 0.8, 0, y0 + rh + 0.05), P(-ridgeHalf * 0.8, 1.2, y0 + rh - 0.35), [0, 0], [0, 1], [1, 1], [1, 0]);
      }
      // if the footprint is not quite a rectangle, close the gap under the eaves with a flat roof
      if (rectFill < 0.97) S(roofFlat).cap(ring, y0 - 0.02, holes, false, 1 / 4);
      roofTop = y0 + rh;
    } else if (A.parapet > 0) {
      // flat roof inside a parapet with a coping
      const inner = offsetRing(ring, -0.35), innerHoles = holes.map(h => offsetRing(h, 0.35));
      for (const rg of [inner, ...innerHoles]) for (let i = 0; i < rg.length; i++) {
        const [x0, z0] = rg[i], [x1, z1] = rg[(i + 1) % rg.length]; S(plainM).wall(x1, z1, x0, z0, wallTop, top - 0.05, 0, 1 / 1.2, 1 / 1.2);
      }
      S(coping).cap(ring, top, [inner], false, 1 / 1.2);
      for (let k = 0; k < holes.length; k++) S(coping).cap(innerHoles[k], top, [holes[k]], false, 1 / 1.2);
      S(roofFlat).cap(inner, wallTop + 0.05, innerHoles, false, 1 / 4);
      // white band at the top of the Students' Union block, as in the campus video
      if (arch === 'brick_banded') for (let i = 0; i < ring.length; i++) { const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length]; S(coping).wall(x0, z0, x1, z1, top, top + 0.15, 0, 1, 1); }
      if (arch === 'panel_block' && b.area > 700) {
        for (const t of [-0.28, 0.28]) { const x = box.cx + box.dx * box.L * t, z = box.cz + box.dz * box.L * t; if (pointInRing(x, z, inner) && pointInRing(x + 3, z, inner) && pointInRing(x - 3, z, inner) && pointInRing(x, z + 3, inner) && pointInRing(x, z - 3, inner)) lanterns.push({ x, z, y: wallTop, ry: Math.atan2(box.dx, box.dz) }); }
      }
      if (arch === 'library') { // roof terrace (official virtual tour): a timber deck inside the parapet; its extent is an estimate
        const deckRing = offsetRing(ring, -2.2);
        S(terraceDeck).cap(deckRing, wallTop + 0.16, [], false, 1 / 2);
        // glass screen standing just inside the parapet
        for (let i = 0; i < deckRing.length; i++) { const [x0, z0] = deckRing[i], [x1, z1] = deckRing[(i + 1) % deckRing.length]; S(glassBal).wall(x0, z0, x1, z1, wallTop + 0.16, top + 0.9, 0, 1, 1); S(glassBal).wall(x1, z1, x0, z0, wallTop + 0.16, top + 0.9, 0, 1, 1); }
      }
    } else {
      S(roofFlat).cap(ring, wallTop, holes, false, 1 / 4);
    }
    // drawn with its floor at y = 0: lift everything this building added to its floor elevation
    for (const [m, s] of soups) for (let i = (marks.get(m) || 0) + 1; i < s.p.length; i += 3) s.p[i] += y0;
    for (let i = nl; i < lanterns.length; i++) lanterns[i].y += y0; for (let i = nd; i < dormers.length; i++) dormers[i].y += y0; for (let i = np; i < pilotis.length; i++) pilotis[i].y += y0; for (let i = nf; i < fins.length; i++) fins[i].y += y0;
    const height = b.parts || RS ? roofTop : Math.max(roofTop, top);
    list.push({ id: b.id, ring, holes, height, y0, ground: [gLo, gHi], base: lift, arch, storeys: A.full || storeys, label: A.label, data: b, centre: b.c });
  }
  // one merged, invisible mesh casts the shadow of every building: one draw call in the shadow pass instead of one per material
  { const solid = [...soups].filter(([m, s]) => !s.empty && !m.transparent), P = new Float32Array(solid.reduce((n, [, s]) => n + s.p.length, 0)); let o = 0; for (const [, s] of solid) { P.set(s.p, o); o += s.p.length; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); const sm = new T.Mesh(sg, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sm.castShadow = true; sm.name = 'buildings:shadow'; group.add(sm); }
  const trim = buildTrim(soups, { rims: rims.map(([r, i]) => [r, cs.p[i + 1]]), fascia: S(bronze), doors: data.doors || [], signs: data.signs || [], terrain, phone }); group.add(trim.group);
  mergePlain(soups, group);
  for (const [m, s] of soups) { if (s.empty || m.userData.plain) continue; const mesh = new T.Mesh(s.geometry(), m); mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'buildings:' + (m.name || ''); group.add(mesh); }
  if (fins.length) group.add(instanced(new T.BoxGeometry(0.06, 1, 0.42), MT.std('fins', { color: '#ffffff', rough: 0.5 }), fins, { color: true }));
  if (pilotis.length) group.add(instanced(new T.BoxGeometry(0.7, 1, 0.7), MT.std('pilotis', { tex: MT.concrete('pilotis', { base: '#9a9a93' }), rough: 0.9 }), pilotis));
  if (lanterns.length) {
    const frame = MT.std('lantern-frame', { color: '#3a3f46', rough: 0.6, metal: 0.4 });
    group.add(instanced(new T.BoxGeometry(4.4, 0.9, 4.4), frame, lanterns.map(l => ({ ...l, y: l.y + 0.45 }))));
    const pyr = new T.ConeGeometry(3.05, 2.4, 4, 1); pyr.rotateY(Math.PI / 4);
    group.add(instanced(pyr, glassRoof, lanterns.map(l => ({ ...l, y: l.y + 2.1 }))));
  }
  void ringCentroid;
  const blockers = features(group, data, terrain, dormers);
  return { group, list, blockers, trim };
}

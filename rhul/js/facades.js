// Facades and massing added in Phases 3B and 3C. What each one rests on is recorded per building in EVIDENCE_REGISTER.md.
// ARCH2: bay = width covered by one texture (m); sh = storey height; full = one texture covers the whole wall (that many storeys).
// The painters get a 512 px canvas for `full` styles and 256 px for one bay by one storey; y runs downwards from the eaves.
import { T, obb, offsetRing, instanced } from './util.js';
import * as MT from './materials.js';

export const ARCH2 = {
  intl: { bay: 4.4, sh: 3.3, parapet: 0, full: 3, roof: { pitch: 0.09, inset: 4.5, over: 0.9, mat: 'pale' }, label: 'Crescent-shaped building: red-brick ground floor, dark timber boarding above, louvred shutters, pale metal roof' },
  sports_hall: { bay: 4, sh: 4, parapet: 0, full: 2, label: 'Sports hall clad in grey metal under a curved roof, with buff-brick changing rooms and entrance' },
  sports_wing: { bay: 7, sh: 3.5, parapet: 0.25, full: 1, label: 'Buff brick with a dark grey fascia' },
  su: { bay: 2.7, sh: 3.7, parapet: 0.7, label: "Students' Union: curved red-brick front with rows of slim windows" },
  render_white: { bay: 4.6, sh: 3.0, parapet: 0.4, label: 'Cream-rendered five-storey block with small dark windows, beside single-storey dining halls' },
  render_blank: { bay: 4, sh: 4, parapet: 0.3, label: 'Rendered stair tower' },
  render_low: { bay: 6, sh: 4, parapet: 0.2, full: 1, label: 'Low white-rendered building with a grey panelled band' },
  render_grey: { bay: 5, sh: 3.4, parapet: 0.5, label: 'Flat-roofed block with pale grey walls' },
  boil_brick: { bay: 3.8, sh: 4.5, parapet: 0.25, full: 1, roofMat: 'brown', label: 'Victorian boiler house and stables: red brick, brown tiled roofs with glazed tops, two tall octagonal chimneys and a copper-roofed glazed pavilion' },
  boil_lodge: { bay: 5, sh: 3.6, parapet: 0, full: 1, roofMat: 'brown', label: "Engineer's Cottage" },
  boil_range: { bay: 4.6, sh: 3, parapet: 0, full: 1, roofMat: 'brown', label: 'Former stables' },
  boil_link: { bay: 5, sh: 4.5, parapet: 0, full: 1, label: 'Metal-clad link' },
  boil_pav: { bay: 2.6, sh: 4.5, parapet: 0, full: 1, label: 'Glazed pavilion' },
  boil_cover: { bay: 3, sh: 3, parapet: 0, full: 1, roofMat: 'white', label: 'Courtyard cover' },
  chestnuts: { bay: 3.4, sh: 3.2, parapet: 0, roofMat: 'brown', label: 'Victorian house: red brick with dark diamond patterns, white stone window heads and brick gables, and a rear wing clad in larch' },
  larch: { bay: 4.2, sh: 5.6, parapet: 0, full: 1, roofMat: 'brown', label: 'Larch-clad wing' },
  boil_glass: { bay: 2.6, sh: 4.5, parapet: 0.2, full: 1, label: 'Glazed timber-framed pavilion' },
  bourne: { bay: 6.4, sh: 3.4, parapet: 0.3, full: 3, label: 'Exposed concrete frame over an open ground floor, with bands of windows and pale blue panels' },
  bourne_low: { bay: 6.4, sh: 3.4, parapet: 0.3, full: 1, label: 'Glazed infill' },
  concrete_blank: { bay: 6, sh: 5, parapet: 0.1, full: 2, label: 'Windowless concrete lecture theatres' },
  annexe: { bay: 3.6, sh: 3.4, parapet: 0, full: 1, label: 'Single-storey modular building: pale ribbed panels, white fascia, blue window frames' },
  arts: { bay: 4.1, sh: 3.3, parapet: 0.5, full: 3, label: 'Three-storey red-brick building with dark window frames' },
  arts_low: { bay: 4.1, sh: 3.1, parapet: 0.4, label: 'Red-brick wing with dark window frames' },
  tolansky: { bay: 4.8, sh: 3.6, parapet: 0, full: 2, label: 'Laboratory with continuous windows between dark brown metal bands, on a red-brick base' },
  red_plain: { bay: 4, sh: 3.4, parapet: 0.3, label: 'Plain red brick' },
  wilson: { bay: 2.8, sh: 3.5, parapet: 0.6, label: 'Three-storey red-brick laboratory with white-framed windows' },
  reid: { bay: 7, sh: 2.8, parapet: 0, roofMat: 'slate', gable: true, label: 'Brown-brick hall with vertical strips of dark-framed windows under a pitched roof' },
  runnymede: { bay: 3.6, sh: 2.8, parapet: 0, roofMat: 'slate', gable: true, label: 'Buff-brick hall with thin darker bands, white windows and a dark pitched roof' },
  court: { bay: 3.4, sh: 2.7, parapet: 0, roofMat: 'brown', gable: true, label: 'Low buff-brick hall with a brown pitched roof' },
  ge: { bay: 3.3, sh: 2.75, parapet: 0, mansard: true, label: 'Townhouse hall under a slate mansard with dormers; red brick, buff brick or render by block' },
  hall_clad: { bay: 9, sh: 2.8, parapet: 0, roof: { pitch: 0.1, inset: 5, over: 1.3, mat: 'brown' }, label: 'Hall of residence: coloured cladding panels between pale render, under a wide overhanging roof' },
  compc: { bay: 5.2, sh: 3.4, parapet: 0.35, full: 2, label: 'Two-storey brown-brick building with white windows and grey panels' },
  red_villa: { bay: 3.6, sh: 3.3, parapet: 0, roofMat: 'tile', roof: { pitch: 0.6, inset: 3.5, over: 0.5, mat: 'tile' }, label: 'Red-brick building with red tiled roofs' },
  villa: { bay: 3.6, sh: 3.4, parapet: 0.2, roofMat: 'tile', label: 'Victorian house' },
  packhorse: { bay: 3.4, sh: 3.2, parapet: 0, full: 1, roofMat: 'tile', gable: true, steep: 0.95, label: 'Public house: white walls, black windows, tiled roof with dormers and white chimneys' },
  pool: { bay: 2.4, sh: 3.0, parapet: 0, full: 1, roofMat: 'tile', steep: 1.0, label: 'Former swimming pool (1893): white timber framing with pebble-dash panels on a brick base, steep tiled roof' },
  wett_terrace: { bay: 3.4, sh: 3.3, parapet: 0, roofMat: 'slate', label: 'Victorian terrace in red and yellow brick with steep gables, beside a single-storey annexe' },
  wett_annexe: { bay: 4.4, sh: 3.3, parapet: 0.15, full: 1, label: 'Single-storey annexe with pebble-dash panels' },
  villa_white: { bay: 3.6, sh: 3.2, parapet: 0, roofMat: 'tile', label: 'House with white gables and a tiled roof' },
  depot: { bay: 6, sh: 5, parapet: 0.2, full: 1, label: 'Plain clad building; outline and height surveyed, appearance estimated' },
  brick_low: { bay: 3.6, sh: 3.3, parapet: 0.3, label: 'Flat-roofed building; outline and height surveyed, appearance estimated' },
  compc_tower: { bay: 3, sh: 3.4, parapet: 0, full: 1, roofMat: 'glass', label: 'Entrance tower' },
  theatre: { bay: 5, sh: 4.5, parapet: 0.4, full: 2, label: 'Theatre in a curved drum of dark purple-brown brick with tall narrow windows, joined to the white-painted Sutherland House' },
  jbowyer: { bay: 3.6, sh: 2.9, parapet: 0.15, full: 2, label: 'Two-storey modular building: flat pale grey panels and dark window frames' },
  munro: { bay: 3.6, sh: 3.2, parapet: 0.15, full: 1, label: 'Single-storey modular building: pale panels, dark base, white fascia and small windows' },
  emu: { bay: 3.4, sh: 3, parapet: 0, full: 1, label: 'Single-storey red-brick building with a deep grey fascia and narrow windows' },
  glass_link: { bay: 2.4, sh: 3, parapet: 0, full: 1, label: 'Glazed link' },
  omni: { bay: 5, sh: 9.8, parapet: 0.2, full: 1, label: 'Laboratory hall of 2023: pale horizontal panels between grey columns, under a flat roof' },
  woodlands: { bay: 3.4, sh: 3.4, parapet: 0, roofMat: 'tile', label: 'Ornate red-brick Victorian house with steep gables, tall chimneys and white sash windows' },
  brick_cottage: { bay: 3.4, sh: 2.8, parapet: 0, roofMat: 'tile', label: 'Cottage; outline and height surveyed, appearance estimated' },
  sutherland: { bay: 3.6, sh: 4.4, parapet: 0.35, label: 'White-painted house with sash windows' },
  williams: { bay: 4.2, sh: 3.2, parapet: 0, full: 1, roofMat: 'metal', label: 'Single-storey red-brick building with white windows under a dark sheet roof' },
  highfield: { bay: 4.2, sh: 2.8, parapet: 0, full: 3, roofMat: 'slate', gable: true, label: 'Three-storey hall in orange-brown brick with darker bands, white panels at the top storey and a shallow dark roof' },
  penrose: { bay: 3.4, sh: 2.7, parapet: 0, roofMat: 'brown', gable: true, label: 'Low brown-brick houses under a large brown tiled roof' },
  penrose3: { bay: 3.4, sh: 2.8, parapet: 0, full: 3, roofMat: 'brown', gable: true, label: 'Three-storey hall: brown-brick ground floor, buff brick above, brown tiled roof' },
  greenhouse: { bay: 3, sh: 3.6, parapet: 0, full: 1, label: 'Greenhouses; outline and height surveyed, glazing pattern estimated' },
  ge_centre: { bay: 3.4, sh: 2.8, parapet: 0, roofMat: 'slate', label: 'Two-storey red-brick building with pitched roofs, joined to the taller Block E' },
  yard_wall: { bay: 4, sh: 1.6, parapet: 0, label: 'Low flat-roofed service building; its use is not known' }
};

const g8 = v => `rgb(${v},${v},${v})`;
export function painters({ brickArea, pane, cladPanel }) {
  const fill = (a, c, x, y, w, h) => { a.fillStyle = c; a.fillRect(x, y, w, h); };
  const render = (a, rnd, c) => { fill(a, c, 0, 0, 512, 512); for (let i = 0; i < 2500; i++) fill(a, `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 * rnd()})`, rnd() * 512, rnd() * 512, 2, 2); };
  const RED = '#804235', BUFF = '#c9a470', DARK = '#23272c';
  const ge = (base, flat) => ({ a, h, r, rnd }) => { flat || base === 'render' ? render(a, rnd, flat ? base : '#d9d8d2') : brickArea(a, h, 0, 0, 256, 256, base, rnd, 7, 'rgba(240,225,200,0.3)'); const f = { frame: '#5d6368', fw: 5, mull: 1 }; pane(a, h, r, 40, 56, 72, 122, f); pane(a, h, r, 160, 46, 62, 132, f); };
  const diaper = (a, cx, cy, w, hh) => { a.strokeStyle = 'rgba(38,26,26,0.75)'; a.lineWidth = 3; for (let y = cy - hh / 2; y < cy + hh / 2; y += w * 2) { a.beginPath(); a.moveTo(cx, y); a.lineTo(cx + w / 1.6, y + w); a.lineTo(cx, y + 2 * w); a.lineTo(cx - w / 1.6, y + w); a.closePath(); a.stroke(); } };
  const panels = (a, h, c, w, x0) => { fill(a, c, 0, 0, 512, 512); for (let x = x0; x < 512; x += w) { fill(a, 'rgba(0,0,0,0.22)', x, 0, 4, 512); fill(h, '#505050', x, 0, 4, 512); } };
  const clad = col => ({ a, h, r }) => { cladPanel(a, h, r, col); };
  return {
    intl: ({ a, h, r, rnd }) => {
      for (let y = 0; y < 340; y += 9) { const v = 0.8 + rnd() * 0.35; fill(a, `rgb(${92 * v | 0},${72 * v | 0},${58 * v | 0})`, 0, y, 512, 8); fill(a, 'rgba(0,0,0,0.5)', 0, y + 8, 512, 1); fill(h, '#484848', 0, y + 8, 512, 1); }
      brickArea(a, h, 0, 340, 512, 172, '#8d4e3a', rnd, 6, 'rgba(230,205,180,0.4)'); fill(a, '#c9c6be', 0, 334, 512, 8);
      const shut = (x, y, w, hh) => { fill(a, '#c7ccd0', x, y, w, hh); for (let k = y + 4; k < y + hh; k += 8) fill(a, '#7b8388', x + 3, k, w - 6, 3); fill(h, '#d8d8d8', x, y, w, hh); };
      for (const y of [36, 200]) for (const x of [46, 296]) { pane(a, h, r, x, y, 84, 104, { frame: '#e3e4e2', fw: 6, mull: 1 }); shut(x + 92, y, 62, 104); }
      for (const x of [46, 296]) { pane(a, h, r, x, 376, 70, 104, { frame: '#dfe0de', fw: 6 }); shut(x + 76, 376, 70, 104); }
    },
    sports_hall: ({ a, h, r }) => { fill(a, '#7f888e', 0, 0, 512, 512); for (let x = 0; x < 512; x += 16) { fill(a, 'rgba(0,0,0,0.16)', x, 0, 4, 512); fill(h, '#d8d8d8', x + 5, 0, 8, 512); } fill(a, '#c3cbce', 0, 0, 512, 128); for (let x = 0; x < 512; x += 64) fill(a, '#98a2a7', x, 0, 4, 128); fill(a, '#8b949a', 0, 128, 512, 8); fill(r, g8(110), 0, 0, 512, 512); },
    sports_wing: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, BUFF, rnd, 11, 'rgba(255,245,220,0.35)'); fill(a, '#3d444b', 0, 0, 512, 120); pane(a, h, r, 320, 190, 130, 250, { frame: '#1f6f58', fw: 8, mull: 1 }); },
    su: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#843d31', rnd, 6, 'rgba(225,190,170,0.35)'); for (const x of [48, 152]) { pane(a, h, r, x, 74, 48, 112, { frame: '#eceae4', fw: 6, trans: 0.3 }); fill(a, '#c9b8a6', x - 4, 186, 56, 6); } },
    render_white: ({ a, h, r, rnd }) => { render(a, rnd, '#e2ddcf'); pane(a, h, r, 56, 84, 142, 58, { frame: DARK, fw: 6, mull: 1 }); fill(a, 'rgba(90,80,60,0.12)', 60, 142, 4, 70); },
    render_blank: ({ a, rnd }) => render(a, rnd, '#e2ddcf'),
    render_low: ({ a, h, r, rnd }) => { render(a, rnd, '#e4e1d8'); fill(a, '#6d6f78', 0, 0, 512, 150); for (let x = 0; x < 512; x += 57) { fill(a, 'rgba(0,0,0,0.3)', x, 0, 3, 150); fill(h, '#404040', x, 0, 3, 150); } pane(a, h, r, 150, 230, 180, 96, { frame: '#c9c9c4', fw: 7, mull: 2 }); },
    render_grey: ({ a, h, r, rnd }) => { render(a, rnd, '#b9b9b3'); pane(a, h, r, 40, 70, 170, 96, { frame: '#e8e8e4', fw: 6, mull: 2 }); },
    boil_brick: ({ a, h, r, rnd }) => {
      brickArea(a, h, 0, 0, 512, 512, '#844131', rnd, 9, 'rgba(230,200,175,0.35)'); fill(a, '#c5b293', 0, 0, 512, 16); fill(a, '#7d3626', 0, 440, 512, 72);
      const arch = (c, col, g) => { c.fillStyle = col; c.beginPath(); c.moveTo(166 - g, 400); c.lineTo(166 - g, 190); c.arc(256, 190, 90 + g, Math.PI, 0); c.lineTo(346 + g, 400); c.fill(); }; arch(a, '#c7683f', 16); arch(a, '#e6e2d6', 0); arch(a, '#2c3740', -10); arch(h, '#383838', -8); arch(r, g8(28), -10);
      fill(a, '#e6e2d6', 252, 106, 7, 292); for (const y of [190, 290]) fill(a, '#e6e2d6', 176, y, 160, 6); fill(a, '#c5b293', 150, 400, 212, 14);
    },
    boil_lodge: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#8a4030', rnd, 9, 'rgba(230,200,175,0.32)'); fill(a, '#25272a', 0, 0, 512, 12); fill(a, '#c5b8a0', 150, 96, 212, 30); pane(a, h, r, 170, 126, 172, 230, { frame: '#f2f1ec', fw: 12, mull: 1, trans: 0.5 }); fill(a, '#e6e2d8', 150, 356, 212, 20); },
    boil_range: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#95493a', rnd, 11, 'rgba(230,200,175,0.32)'); fill(a, '#c5b8a0', 126, 84, 260, 24); pane(a, h, r, 146, 108, 220, 220, { frame: '#1d2022', fw: 12, mull: 1 }); fill(a, '#c5b8a0', 126, 328, 260, 14); },
    boil_link: ({ a, h, r }) => { fill(a, '#3d2f30', 0, 0, 512, 512); for (let x = 0; x < 512; x += 42) { fill(a, 'rgba(0,0,0,0.4)', x, 0, 4, 320); fill(h, '#e8e8e8', x, 0, 6, 320); } fill(r, g8(110), 0, 0, 512, 320); pane(a, h, r, 0, 320, 512, 192, { frame: '#24272a', fw: 10, mull: 3, glass: '#33434a' }); },
    boil_pav: ({ a, h, r }) => { pane(a, h, r, 0, 0, 512, 512, { frame: '#26231f', fw: 14, mull: 1, trans: 0.5, glass: '#3b4a50' }); for (let x = 6, k = 0; x < 512; x += 34, k++) { fill(a, ['#8d7437', '#3a302b', '#a58a46', '#5b4b3a'][k % 4], x, 0, 20, 250); fill(h, '#f0f0f0', x, 0, 20, 250); } },
    boil_cover: ({ a }) => fill(a, '#e8e8e4', 0, 0, 512, 512),
    chestnuts: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#8c4530', rnd, 7, 'rgba(225,195,170,0.32)'); diaper(a, 20, 128, 24, 120); diaper(a, 236, 128, 24, 120); fill(a, '#eeebe3', 72, 42, 112, 20); pane(a, h, r, 82, 62, 92, 126, { frame: '#f3f2ee', fw: 9, mull: 1, trans: 0.3 }); fill(a, '#eeebe3', 72, 188, 112, 12); },
    // the photographed entrance front, drawn as one wall: from the left a narrow window, a wide window, the arched doorway, the bay window
    chest_front: ({ a, h, r, rnd }) => {
      for (const q of [a, h, r]) { q.save(); q.translate(512, 0); q.scale(-1, 1); } // wall textures run right to left as seen from outside
      brickArea(a, h, 0, 0, 512, 512, '#8c4530', rnd, 5, 'rgba(225,195,170,0.32)'); for (const x of [52, 112, 236, 330, 484]) for (const y of [150, 330]) diaper(a, x, y, 15, 110); const f = { frame: '#f3f2ee', fw: 6 };
      const win = (x, y, w, hh, m) => { fill(a, '#eeebe3', x - 8, y - 14, w + 16, 14); pane(a, h, r, x, y, w, hh, { ...f, mull: m, trans: 0.3 }); fill(a, '#eeebe3', x - 8, y + hh, w + 16, 9); }; win(62, 88, 32, 92, 1); win(140, 78, 72, 104, 2); win(274, 84, 32, 98, 1); win(404, 88, 32, 94, 1); win(140, 306, 72, 140, 2);
      fill(a, '#f0eee8', 254, 300, 72, 212); a.beginPath(); a.arc(290, 300, 36, Math.PI, 0); a.fill(); fill(a, '#d9d7d0', 268, 346, 44, 166); pane(a, h, r, 278, 366, 24, 70, f); fill(a, '#4c4542', 358, 268, 128, 30); pane(a, h, r, 366, 298, 112, 150, { ...f, mull: 4, trans: 0.35 }); fill(a, '#eeebe3', 360, 448, 124, 12); for (const q of [a, h, r]) q.restore();
    },
    larch: ({ a, h, r, rnd }) => { for (let x = 0; x < 512; x += 11) { const v = 0.82 + rnd() * 0.3; fill(a, `rgb(${168 * v | 0},${117 * v | 0},${72 * v | 0})`, x, 0, 10, 512); fill(a, 'rgba(40,24,12,0.6)', x + 9, 0, 2, 512); fill(h, '#404040', x + 9, 0, 2, 512); } fill(a, 'rgba(50,30,16,0.55)', 0, 256, 512, 5); pane(a, h, r, 190, 56, 110, 140, { frame: '#25282a', fw: 9 }); pane(a, h, r, 190, 320, 110, 192, { frame: '#25282a', fw: 9 }); },
    boil_glass: ({ a, h, r }) => { pane(a, h, r, 0, 0, 512, 512, { frame: '#8a6a48', fw: 22, mull: 3, trans: 0.36, glass: '#33444c' }); fill(h, '#cfcfcf', 0, 0, 22, 512); },
    bourne: ({ a, h, r, rnd }) => {
      fill(a, '#8f8a7e', 0, 0, 512, 512); for (let i = 0; i < 5000; i++) fill(a, `rgba(${rnd() < 0.6 ? '40,36,30' : '230,225,210'},${0.12 * rnd()})`, rnd() * 512, rnd() * 512, 2, 5);
      fill(a, '#20262b', 34, 352, 478, 160); pane(a, h, r, 34, 372, 478, 140, { frame: '#3b3f42', fw: 5, mull: 6, trans: 0.4, glass: '#28343b' }); fill(h, '#202020', 34, 352, 478, 160);
      for (const y of [22, 188]) { pane(a, h, r, 34, y, 478, 92, { frame: '#d5d8d6', fw: 5, mull: 6, glass: '#3c4b54' }); fill(a, '#b9ccd6', 34, y + 92, 478, 50); for (let k = 0; k < 7; k++) fill(a, '#8fa3ad', 34 + k * 68, y + 92, 4, 50); }
      for (const y of [164, 330]) { fill(a, '#857f72', 0, y, 512, 24); fill(h, '#e0e0e0', 0, y, 512, 24); } fill(h, '#f0f0f0', 0, 0, 34, 512); fill(h, '#e0e0e0', 0, 0, 512, 22);
    },
    bourne_low: ({ a, h, r }) => { pane(a, h, r, 0, 40, 512, 472, { frame: '#cfd2d0', fw: 10, mull: 5, trans: 0.45, glass: '#3a4850' }); fill(a, '#857f72', 0, 0, 512, 44); },
    concrete_blank: ({ a, h, rnd }) => { fill(a, '#8b8577', 0, 0, 512, 512); for (let x = 0; x < 512; x += 64) { fill(a, `rgba(40,35,28,${0.12 + rnd() * 0.12})`, x, 0, 60, 512); fill(a, '#5d584d', x + 60, 0, 4, 512); fill(h, '#383838', x + 60, 0, 4, 512); } for (let i = 0; i < 160; i++) fill(a, `rgba(40,36,30,${0.05 + rnd() * 0.08})`, rnd() * 512, 0, 2 + rnd() * 5, 80 + rnd() * 400); fill(a, '#20262b', 0, 360, 512, 152); fill(h, '#202020', 0, 360, 512, 152); for (const x of [0, 480]) fill(a, '#8b8577', x, 360, 32, 152); },
    annexe: ({ a, h, r }) => { fill(a, '#d3cdbd', 0, 0, 512, 512); for (let x = 0; x < 512; x += 20) { fill(a, 'rgba(0,0,0,0.1)', x, 80, 4, 432); fill(h, '#a8a8a8', x + 5, 80, 12, 432); } fill(a, '#edece7', 0, 0, 512, 80); fill(a, '#bdb9ae', 0, 78, 512, 5); fill(a, '#2f4f9a', 146, 150, 220, 190); pane(a, h, r, 158, 162, 196, 166, { frame: '#e8e8e4', fw: 5, mull: 1 }); },
    arts: ({ a, h, r, rnd }) => {
      brickArea(a, h, 0, 0, 512, 512, '#864131', rnd, 5, 'rgba(225,195,170,0.3)'); const f = { frame: '#23282d', fw: 8 };
      pane(a, h, r, 180, 52, 124, 104, { ...f, trans: 0.5 }); fill(a, '#703528', 176, 156, 132, 7); for (const y of [212, 372]) { pane(a, h, r, 84, y, 330, 92, { ...f, mull: 2 }); fill(a, '#703528', 78, y + 92, 342, 7); fill(a, '#76392c', 78, y - 14, 342, 12); } fill(h, '#c8c8c8', 0, 180, 40, 332); fill(h, '#c8c8c8', 472, 180, 40, 332);
    },
    arts_low: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#864131', rnd, 7, 'rgba(225,195,170,0.3)'); pane(a, h, r, 44, 84, 168, 100, { frame: '#23282d', fw: 6, mull: 2 }); },
    tolansky: ({ a, h, r, rnd }) => {
      const band = (y, hh) => { fill(a, '#5a3a36', 0, y, 512, hh); fill(a, 'rgba(255,255,255,0.08)', 0, y + 6, 512, 4); for (let x = 0; x < 512; x += 128) fill(a, 'rgba(0,0,0,0.35)', x, y, 3, hh); fill(h, '#d8d8d8', 0, y, 512, hh); fill(r, g8(120), 0, y, 512, hh); };
      band(0, 66); pane(a, h, r, 0, 66, 512, 140, { frame: '#3a2c2b', fw: 5, mull: 7, glass: '#5c676b' }); band(206, 104); pane(a, h, r, 0, 310, 512, 138, { frame: '#3a2c2b', fw: 5, mull: 7, glass: '#5c676b' }); brickArea(a, h, 0, 448, 512, 64, '#863f31', rnd, 6);
    },
    red_plain: ({ a, h, rnd }) => brickArea(a, h, 0, 0, 256, 256, '#7f3e30', rnd),
    wilson: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#863f31', rnd, 6, 'rgba(225,190,170,0.3)'); pane(a, h, r, 74, 72, 112, 112, { frame: '#f0efea', fw: 7, mull: 1, trans: 0.35 }); fill(a, '#c9bda9', 68, 184, 124, 7); },
    reid: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#7d5342', rnd, 8, 'rgba(210,190,170,0.28)'); fill(a, '#33393f', 128, 0, 104, 256); pane(a, h, r, 128, 24, 104, 142, { frame: '#1d2125', fw: 4, mull: 2, trans: 0.18 }); fill(a, '#454c53', 134, 170, 92, 82); fill(h, '#505050', 128, 0, 104, 256); },
    runnymede: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#bd9d78', rnd, 7, 'rgba(255,245,220,0.35)'); for (const y of [60, 176]) fill(a, '#94724f', 0, y, 256, 7); pane(a, h, r, 76, 67, 104, 104, { frame: '#efeeea', fw: 7, mull: 1 }); },
    court: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#a37e5f', rnd, 7, 'rgba(255,240,215,0.3)'); pane(a, h, r, 80, 72, 96, 96, { frame: '#ebe8e0', fw: 6, mull: 1 }); },
    ge_red: ge('#823e31'), ge_buff: ge('#c2a67e'), ge_render: ge('render'), ge_plain: ge('#a89d92', true),
    clad_taupe: clad('#8a7d6b'), clad_beige2: clad('#9f8a69'), clad_terra2: clad('#6b3d32'), clad_grey2: clad('#48484d'),
    hall_end: ({ a, rnd }) => render(a, rnd, '#d6d7d4'),
    hall_plain: ({ a, h, r, rnd }) => { render(a, rnd, '#c9c9c4'); pane(a, h, r, 80, 70, 96, 110, { frame: '#3a3f46', fw: 6, mull: 1 }); },
    hall_strip: ({ a, h, r, rnd }) => { render(a, rnd, '#d6d7d4'); pane(a, h, r, 90, 0, 76, 256, { frame: '#3a3f46', fw: 6, trans: 0.3 }); },
    jbowyer: ({ a, h, r }) => { panels(a, h, '#c3c6c6', 128, 0); fill(a, '#8f9496', 0, 0, 512, 10); fill(a, '#8f9496', 0, 252, 512, 4); fill(a, '#54595c', 0, 494, 512, 18); for (const y of [66, 322]) pane(a, h, r, 150, y, 212, 112, { frame: '#2d3135', fw: 8, mull: 1 }); },
    munro: ({ a, h, r }) => { panels(a, h, '#d6d1c1', 171, 0); fill(a, '#ecebe6', 0, 0, 512, 62); fill(a, '#a9a598', 0, 62, 512, 5); fill(a, '#4c4a46', 0, 462, 512, 50); pane(a, h, r, 186, 150, 140, 150, { frame: '#eeeeea', fw: 11, mull: 1 }); },
    emu: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#85402f', rnd, 11, 'rgba(230,200,180,0.32)'); fill(a, '#666c71', 0, 0, 512, 118); fill(a, '#4b5054', 0, 112, 512, 8); fill(h, '#d0d0d0', 0, 0, 512, 118); pane(a, h, r, 206, 160, 100, 220, { frame: '#efeeea', fw: 12, trans: 0.3 }); },
    glass_link: ({ a, h, r }) => { pane(a, h, r, 0, 0, 512, 512, { frame: '#efeeea', fw: 18, mull: 1, trans: 0.3, glass: '#33444c' }); },
    omni: ({ a, h, r }) => { fill(a, '#d9dbda', 0, 0, 512, 512); for (let y = 0; y < 512; y += 51) { fill(a, 'rgba(0,0,0,0.2)', 0, y, 512, 3); fill(h, '#505050', 0, y, 512, 3); } fill(a, '#787d81', 0, 0, 34, 512); fill(h, '#e8e8e8', 0, 0, 34, 512); fill(a, '#787d81', 0, 0, 512, 12); fill(r, g8(130), 0, 0, 512, 512); },
    woodlands: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#7d3a2b', rnd, 7, 'rgba(230,195,170,0.3)'); fill(a, '#944a35', 70, 44, 116, 14); pane(a, h, r, 80, 58, 96, 132, { frame: '#f1efe9', fw: 8, mull: 1, trans: 0.45 }); fill(a, '#944a35', 0, 236, 256, 8); },
    brick_cottage: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#80503f', rnd, 7, 'rgba(225,200,175,0.3)'); pane(a, h, r, 82, 70, 92, 104, { frame: '#dcdad4', fw: 6, mull: 1 }); },
    sutherland: ({ a, h, r, rnd }) => { render(a, rnd, '#e6e5df'); pane(a, h, r, 82, 54, 92, 134, { frame: '#f6f5f1', fw: 8, mull: 1, trans: 0.5 }); fill(a, '#c9c7bf', 74, 188, 108, 7); },
    williams: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#88402f', rnd, 11, 'rgba(230,200,180,0.32)'); fill(a, '#33383c', 0, 0, 512, 22); pane(a, h, r, 110, 120, 292, 230, { frame: '#f0efea', fw: 12, mull: 3, trans: 0.4 }); fill(a, '#c6b9a4', 100, 350, 312, 12); },
    highfield: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#a5633f', rnd, 6, 'rgba(240,215,190,0.32)'); fill(a, '#deded9', 0, 0, 512, 128); for (const y of [172, 340]) { fill(a, '#774230', 0, y - 8, 512, 9); fill(a, '#774230', 0, y + 112, 512, 9); } for (const y of [22, 188, 356]) for (const x of [70, 312]) pane(a, h, r, x, y, 130, 96, { frame: '#6f757a', fw: 7, mull: 1 }); },
    penrose: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#7f5642', rnd, 7, 'rgba(230,205,180,0.28)'); pane(a, h, r, 78, 72, 100, 96, { frame: '#2f2b29', fw: 6, mull: 1 }); },
    penrose3: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 341, '#bf9f74', rnd, 6, 'rgba(255,245,220,0.32)'); brickArea(a, h, 0, 341, 512, 171, '#7f5642', rnd, 6, 'rgba(230,205,180,0.28)'); for (const y of [44, 214, 386]) pane(a, h, r, 156, y, 200, 84, { frame: '#2f2b29', fw: 8, mull: 1 }); },
    greenhouse: ({ a, h, r }) => { pane(a, h, r, 0, 0, 512, 512, { frame: '#d3d6d4', fw: 12, mull: 3, trans: 0.4, glass: '#6b8288' }); fill(a, '#8b8880', 0, 440, 512, 72); },
    ge_centre: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#823e31', rnd, 7, 'rgba(230,195,170,0.32)'); pane(a, h, r, 72, 66, 112, 112, { frame: '#6b7176', fw: 6, mull: 1 }); },
    yard_wall: ({ a, rnd }) => render(a, rnd, '#8f8a80'),
    compc: ({ a, h, r, rnd }) => {
      brickArea(a, h, 0, 0, 512, 512, '#6c4436', rnd, 7, 'rgba(225,200,175,0.32)'); fill(a, '#dcdcd6', 0, 0, 512, 16); fill(a, '#7e8286', 150, 16, 200, 460); fill(h, '#606060', 150, 16, 200, 460);
      const f = { frame: '#f0f0ec', fw: 8, mull: 1, trans: 0.25 }; pane(a, h, r, 150, 60, 200, 150, f); pane(a, h, r, 150, 330, 200, 146, f);
    },
    red_villa: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#803f31', rnd, 7, 'rgba(230,195,170,0.32)'); pane(a, h, r, 76, 62, 104, 122, { frame: '#efece4', fw: 7, mull: 1, trans: 0.4 }); fill(a, '#cbbda6', 70, 184, 116, 8); },
    villa: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#824738', rnd, 7, 'rgba(230,205,180,0.32)'); pane(a, h, r, 82, 60, 92, 126, { frame: '#efece4', fw: 7, mull: 1, trans: 0.5 }); fill(a, '#d2c6b1', 74, 186, 108, 9); fill(a, '#c5b293', 0, 244, 256, 8); },
    packhorse: ({ a, h, r, rnd }) => { render(a, rnd, '#eeede8'); fill(a, '#26282a', 0, 470, 512, 42); fill(a, '#3a3d40', 0, 0, 512, 18); pane(a, h, r, 166, 122, 180, 270, { frame: '#17191b', fw: 14, mull: 2, trans: 0.42 }); fill(a, '#17191b', 154, 392, 204, 18); },
    pool: ({ a, h, r, rnd }) => {
      fill(a, '#9c8768', 0, 0, 512, 400); for (let i = 0; i < 9000; i++) { const v = rnd(); fill(a, v < 0.4 ? '#6f5d45' : v < 0.7 ? '#c4b397' : '#8a7557', rnd() * 512, rnd() * 400, 4, 4); }
      fill(a, '#e8e6df', 0, 0, 512, 26); fill(a, '#e8e6df', 0, 150, 512, 18); fill(a, '#e8e6df', 0, 384, 512, 20); fill(h, '#d0d0d0', 0, 384, 512, 20); for (const x of [0, 170, 342]) { fill(a, '#e8e6df', x, 0, 22, 400); fill(h, '#d0d0d0', x, 0, 22, 400); }
      pane(a, h, r, 192, 26, 150, 358, { frame: '#ece9e2', fw: 10, mull: 2, trans: 0.3 }); for (const t of [0.52, 0.74]) fill(a, '#ece9e2', 192, 26 + 358 * t, 150, 7); brickArea(a, h, 0, 404, 512, 108, '#794539', rnd, 9);
    },
    wett_terrace: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#904f3a', rnd, 7, 'rgba(235,205,175,0.32)'); fill(a, '#72372b', 0, 238, 256, 10); pane(a, h, r, 78, 60, 100, 128, { frame: '#f2f0ea', fw: 7, mull: 1, trans: 0.45 }); fill(a, '#72372b', 70, 46, 116, 12); },
    wett_annexe: ({ a, h, r, rnd }) => { fill(a, '#b3a596', 0, 0, 512, 512); for (let i = 0; i < 9000; i++) fill(a, rnd() < 0.5 ? 'rgba(80,68,58,0.35)' : 'rgba(235,225,212,0.35)', rnd() * 512, rnd() * 512, 3, 3); fill(a, '#4b3a34', 0, 0, 512, 60); for (const x of [0, 256]) fill(a, 'rgba(50,40,35,0.6)', x, 60, 4, 452); pane(a, h, r, 60, 150, 390, 160, { frame: '#eceae4', fw: 9, mull: 2, trans: 0.65 }); },
    villa_white: ({ a, h, r, rnd }) => { render(a, rnd, '#e6e2d8'); pane(a, h, r, 82, 64, 92, 116, { frame: '#5b4334', fw: 7, mull: 1 }); },
    depot: ({ a, h }) => { fill(a, '#9aa0a2', 0, 0, 512, 512); for (let x = 0; x < 512; x += 24) { fill(a, 'rgba(0,0,0,0.13)', x, 0, 5, 512); fill(h, '#c8c8c8', x + 6, 0, 12, 512); } fill(a, '#7c8386', 0, 0, 512, 22); },
    brick_low: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 256, 256, '#7c4d3f', rnd, 7, 'rgba(225,200,175,0.3)'); pane(a, h, r, 62, 70, 132, 100, { frame: '#dcdad4', fw: 6, mull: 1 }); },
    compc_tower: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#6c4436', rnd, 7, 'rgba(225,200,175,0.32)'); pane(a, h, r, 190, 60, 130, 400, { frame: '#f0f0ec', fw: 8, trans: 0.4 }); },
    theatre: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#523a3a', rnd, 6, 'rgba(0,0,0,0.3)'); for (let y = 0; y < 512; y += 24) for (let x = ((y / 24) % 2) * 28; x < 512; x += 56) { fill(h, '#d8d8d8', x, y, 26, 6); fill(a, 'rgba(255,255,255,0.05)', x, y, 26, 6); } },
    theatre_win: ({ a, h, r, rnd }) => { brickArea(a, h, 0, 0, 512, 512, '#523a3a', rnd, 6, 'rgba(0,0,0,0.3)'); for (const x of [60, 310]) pane(a, h, r, x, 40, 110, 440, { frame: '#23262a', fw: 9, trans: 0.3 }); }
  };
}
export const PLAIN2 = {
  intl: '#5c483a', sports_hall: '#7f888e', sports_wing: '#3d444b', su: '#843d31', render_white: '#e2ddcf', render_blank: '#e2ddcf', render_low: '#6d6f78', render_grey: '#b9b9b3', boil_brick: '#844131', boil_glass: '#8a6a48', bourne: '#857f72', bourne_low: '#857f72',
  concrete_blank: '#857f72', annexe: '#edece7', arts: '#864131', arts_low: '#864131', tolansky: '#5a3a36', red_plain: '#7f3e30', wilson: '#863f31', reid: '#7d5342', runnymede: '#bd9d78', court: '#a37e5f', ge: '#823e31', hall_clad: '#d6d7d4', compc: '#dcdcd6',
  villa_white: '#e6e2d8', depot: '#7c8386', brick_low: '#7c4d3f', compc_tower: '#6c4436', red_villa: '#803f31', villa: '#824738', packhorse: '#eeede8', pool: '#e8e6df', wett_terrace: '#904f3a', wett_annexe: '#4b3a34', theatre: '#523a3a', boil_lodge: '#8a4030', boil_range: '#95493a', boil_link: '#3d2f30', boil_pav: '#26231f', boil_cover: '#e8e8e4', chestnuts: '#8c4530', larch: '#a87548', jbowyer: '#c3c6c6', munro: '#ecebe6', emu: '#666c71', glass_link: '#efeeea', omni: '#787d81', woodlands: '#7d3a2b', brick_cottage: '#80503f', sutherland: '#e6e5df', williams: '#88402f', highfield: '#a5633f', penrose: '#7f5642', penrose3: '#bf9f74', greenhouse: '#d3d6d4', ge_centre: '#823e31', yard_wall: '#8f8a80'
};
export const FULL512 = new Set(['theatre_win', 'chest_front', ...Object.keys(ARCH2).filter(k => ARCH2[k].full)]);
// George Eliot blocks by letter: upper walls, ground floor, accent panels. Blocks missing here (A, H, Q, R, S) have no confirmed finish and
// are drawn in one neutral colour rather than guessed.
const GE = { B: ['red', 0, '#6e211d'], C: ['buff', 0, '#1f5a58'], E: ['red', 0, '#1f5a58'], F: ['buff', 0, '#6e211d', '#823e31'], G: ['red', 0, '#1c3d6b', 0, 'buff'], J: ['buff', 0, '#3d6430'], K: ['red', 0, '#1c3d6b'], L: ['render', 'red', '#8f3f5b'], M: ['render', 'red', '#46305c'],
  N: ['render', 'buff', '#3d6430'], P: ['red', 0, '#a37d1c'], T: ['red', 0, '#1c3d6b'], U: ['render', 'buff', '#1f7187'], V: ['red', 0, '#8f3f5b', 0, 'buff', 0.5] };
// cladding of the three halls on the sides that are photographed: from x (or -z) onwards, in the order seen
const HALL = {
  butler: { side: (nx, nz) => nz > 0.6, at: (x, z) => x, seq: [[0, 'hall_strip'], [211, 'clad_taupe'], [225, 'hall_end'], [227.5, 'clad_grey2'], [239.5, 'clad_terra2'], [251.5, 'hall_strip'], [255.5, 'clad_taupe'], [270.5, 'hall_strip'], [275.5, 'clad_beige2']], end: (nx, x) => nx < -0.6 && x < 215 && '#8a7d6b' },
  tuke: { side: (nx, nz) => nz < -0.6, at: (x, z) => x, seq: [[0, 'clad_grey2'], [245, 'hall_end'], [247, 'clad_beige2'], [260, 'hall_strip'], [263, 'clad_terra2'], [278, 'hall_strip'], [282, 'clad_taupe']], end: (nx, x) => nx < -0.6 && x < 235 && '#48484d',
    side2: (nx, nz) => nz > 0.6, seq2: [[0, 'hall_plain'], [240, 'clad_beige2'], [257, 'hall_strip'], [261, 'clad_terra2'], [276, 'hall_plain']], wing: (nx, x) => nx < -0.6 && x > 270 },
  williamson: { side: (nx, nz) => nx < -0.6, at: (x, z) => -z, seq: [[0, 'hall_strip'], [61.5, 'clad_terra2'], [76, 'hall_end'], [78, 'clad_beige2']], end: (nx, x, nz) => nz > 0.6 && '#7f4234' }
};

// which textures an individual wall takes. Returns null, or { runs: [{ k, w, n?, g? }], over: [{ t0, t1, y0, y1, c }] }: runs along the wall
// from a to c (g = texture of the ground floor), and flat colour panels laid over them
export function wallPlan(arch, b, L, nx, nz, a, c, h, sh, unit = b.unit) {
  if (arch === 'ge') {
    const g = GE[unit]; if (!g) return { runs: [{ k: 'ge_plain', w: L }] };
    const [up, gr, acc, band, other, share] = g, over = [], n = Math.max(1, Math.round(L / 3.3)), w = L / n, tint = { red: '#823e31', buff: '#c2a67e' };
    let runs = [{ k: 'ge_' + up, w: L, g: gr && 'ge_' + gr }]; if (other && L > 15) { const p = L * (share || 0.25), q = [{ k: 'ge_' + up, w: L - p }, { k: 'ge_' + other, w: p }]; runs = c[0] > a[0] ? q : q.reverse(); }
    over.push({ t0: 0, t1: L, y0: sh - 0.14, y1: sh + 0.12, c: band || (up === 'red' ? tint.buff : tint.red) });
    for (let i = 0; i < n; i += 2) for (let y = sh; y + sh < h + 0.3; y += sh) over.push({ t0: (i + 0.62) * w, t1: (i + 0.87) * w, y0: y + 0.14, y1: y + sh * 0.3, c: acc });
    return { runs, over };
  }
  const H = arch === 'hall_clad' && HALL[b.id];
  if (H) {
    const end = H.end(nx, a[0], nz); if (end) return { runs: [{ k: 'hall_end', w: L, n: 1 }], over: [{ t0: L * 0.62, t1: L * 0.62 + 1.6, y0: 0.6, y1: h - 0.6, c: end }] };
    if (H.wing && H.wing(nx, a[0])) return { runs: [{ k: 'clad_grey2', w: L }] };
    const seq = H.side(nx, nz) ? H.seq : H.side2 && H.side2(nx, nz) ? H.seq2 : null; if (!seq) return { runs: [{ k: 'hall_plain', w: L }] };
    const at = (x, z) => (H.at || (x => x))(x, z), p = at(...a), q = at(...c), lo = Math.min(p, q), hi = Math.max(p, q), runs = [];
    seq.forEach(([s0, k], i) => { const x0 = Math.max(lo, s0), x1 = Math.min(hi, i + 1 < seq.length ? seq[i + 1][0] : 1e9); if (x1 - x0 > 0.3) runs.push({ k, w: (x1 - x0) / (hi - lo) * L, ...(/strip|end/.test(k) ? { n: 1 } : {}) }); });
    return runs.length ? { runs: q > p ? runs : runs.reverse() } : { runs: [{ k: 'hall_plain', w: L }] };
  }
  if (arch === 'chestnuts' && L > 11 && nx < -0.5 && nz > 0.4) return { runs: [{ k: 'chest_front', w: L, n: 1, full: true }] };
  if (arch === 'theatre') return { runs: [{ k: nz > 0.35 ? 'theatre_win' : 'theatre', w: L }] };
  if (arch === 'windsor' && nx * 0.7 - nz * 0.7 > 0.3) return { runs: [{ k: 'render_blank', w: L }] }; // white render on the side facing the Arts Building
  return null;
}
export function drawPlan(S, bay, plan, a, c, L, h, vs, sh, bayW) {
  const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, P = (t, o = 0) => [a[0] + ux * t + uz * o, a[1] + uz * t - ux * o], total = plan.runs.reduce((s, r) => s + r.w, 0); let t = 0;
  for (const r of plan.runs) {
    const w = r.w * L / total, q = t + w, ku = (r.n || Math.max(1, Math.round(w / (/^(clad|hall)/.test(r.k) ? 4.2 : bayW)))) / w;
    if (r.g) S(bay(r.g)).wall(...P(t), ...P(q), 0, sh, 0, ku, vs); S(bay(r.k)).wall(...P(t), ...P(q), r.g ? sh : 0, h, 0, ku, r.full ? 1 / h : vs); t = q;
  }
  for (const o of plan.over || []) { const m = MT.std('plain:f' + o.c, { color: o.c, rough: 0.8 }); m.userData.plain = { brick: false, col: o.c }; S(m).wall(...P(o.t0, 0.05), ...P(o.t1, 0.05), o.y0, o.y1, 0, 1, 1); }
}

// ------------------------------------------------------------------ roofs in the frame of a building's oriented box
export function boxRoof({ S, mat, gableMat, soffit }, ring, eave, ridge, { gable = false, over = 0.45, mansard = null } = {}, dormers = null) {
  const o = obb(ring), L = o.L / 2, W = o.W / 2, P = (u, v, y) => [o.cx + o.dx * u - o.dz * v, y, o.cz + o.dz * u + o.dx * v], rs = S(mat), gs = S(gableMat);
  if (mansard) { // steep lower slope, shallow upper slope, slate-hung gable ends; dormers are returned for instancing
    const y1 = eave + mansard, in1 = 0.75, dorm = [];
    for (const s of [1, -1]) {
      const q = (u0, v0, h0, u1, v1, h1) => { const a = P(-u0, s * v0, h0), c = P(-u1, s * v1, h1), d = P(u1, s * v1, h1), e = P(u0, s * v0, h0), sl = Math.hypot(v0 - v1, h1 - h0); if (s < 0) rs.quad(a, c, d, e, [0, 0], [0, sl], [2 * L, sl], [2 * L, 0]); else rs.quad(e, d, c, a, [0, 0], [0, sl], [2 * L, sl], [2 * L, 0]); };
      q(L + 0.1, W + 0.15, eave, L + 0.1, W - in1, y1); q(L + 0.1, W - in1, y1, L + 0.1, 0, ridge);
      const n = Math.max(2, Math.round(2 * L / 3.3)); for (let k = 0; k < n; k++) { const u = -L + (k + 0.5) * 2 * L / n, p = P(u, s * (W - 0.32), eave + mansard * 0.5); dorm.push({ x: p[0], y: p[1], z: p[2], ry: Math.atan2(-o.dz * s, o.dx * s) }); }
    }
    for (const s of [1, -1]) { const pts = [P(s * L, -W, eave), P(s * L, -W + in1, y1), P(s * L, 0, ridge), P(s * L, W - in1, y1), P(s * L, W, eave)]; for (let k = 1; k < 4; k++) s > 0 ? rs.tri(pts[0], pts[k], pts[k + 1], [0, 0], [W, 2], [2 * W, 0]) : rs.tri(pts[k + 1], pts[k], pts[0], [0, 0], [W, 2], [2 * W, 0]); }
    if (dormers) dormers.push(...dorm); return { dorm };
  }
  const rise = ridge - eave, k = over * rise / W, y0 = eave - k, LL = L + over, WW = W + over, hip = gable ? 0 : Math.min(LL, WW) * 0.98, sl = Math.hypot(WW, ridge - y0), H = LL - hip;
  rs.quad(P(-LL, -WW, y0), P(-H, 0, ridge), P(H, 0, ridge), P(LL, -WW, y0), [0, 0], [hip, sl], [2 * LL - hip, sl], [2 * LL, 0]);
  rs.quad(P(LL, WW, y0), P(H, 0, ridge), P(-H, 0, ridge), P(-LL, WW, y0), [0, 0], [hip, sl], [2 * LL - hip, sl], [2 * LL, 0]);
  const so = S(soffit); so.quad(P(-LL, WW, y0 - 0.12), P(-LL, -WW, y0 - 0.12), P(LL, -WW, y0 - 0.12), P(LL, WW, y0 - 0.12), [0, 0], [0, 1], [1, 1], [1, 0]);
  for (const s of [-1, 1]) { const f = [P(-LL, s * WW, y0 - 0.14), P(-LL, s * WW, y0 + 0.04), P(LL, s * WW, y0 + 0.04), P(LL, s * WW, y0 - 0.14)]; s < 0 ? so.quad(...f, [0, 0], [0, 1], [1, 1], [1, 0]) : so.quad(f[3], f[2], f[1], f[0], [0, 0], [0, 1], [1, 1], [1, 0]); }
  if (gable) for (const s of [1, -1]) { const a = P(s * L, -W, eave - 0.05), c = P(s * L, 0, ridge - 0.08), d = P(s * L, W, eave - 0.05); s > 0 ? gs.tri(a, c, d, [0, 0], [W, rise], [2 * W, 0]) : gs.tri(d, c, a, [0, 0], [W, rise], [2 * W, 0]); }
  else { rs.tri(P(LL, -WW, y0), P(H, 0, ridge), P(LL, WW, y0), [0, 0], [WW, sl], [2 * WW, 0]); rs.tri(P(-LL, WW, y0), P(-H, 0, ridge), P(-LL, -WW, y0), [0, 0], [WW, sl], [2 * WW, 0]); }
  return {};
}

// ------------------------------------------------------------------ buildings made of surveyed parts (tools/building_parts.py)
export function buildMassing({ dormers, S, b, y0, gLo, plinthM, roofFlat, coping, bay, plain, roofMats, glassRoof, bronze }) {
  let top = 0; const edges = (r, f) => { for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > 0.05) f(a, c, L, (c[1] - a[1]) / L, -(c[0] - a[0]) / L); } };
  for (const p of b.parts) {
    const A = ARCH2[p.style], r = p.o, pm = plain(p.style), flat = p.roof === 'flat', H = Math.max(0.8, p.top - y0), par = flat ? A.parapet : 0, h = Math.max(0.5, H - par), n = A.full ? 1 : Math.max(1, Math.round(h / A.sh));
    if (!p.open) edges(r, (a, c, L) => S(plinthM).wall(...a, ...c, gLo - y0 - 0.6, 0, 0, 1 / 3, 1 / 3));
    if (p.roof === 'saddle') { // a curved roof hung between four corners at surveyed heights, glazed below
      const C = p.corners.map(v => v - y0), Q = (u, v, k = 1) => { const m = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v], cx = r.reduce((s, q) => s + q[0], 0) / 4, cz = r.reduce((s, q) => s + q[1], 0) / 4; let x = 0, z = 0, y = 0; for (let i = 0; i < 4; i++) { x += m[i] * r[i][0]; z += m[i] * r[i][1]; y += m[i] * C[i]; } return [cx + (x - cx) * k, y, cz + (z - cz) * k]; };
      const rm = S(roofMats[p.mat || 'copper']), N = 10; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [Q(i / N, j / N, 1.1), Q(i / N, (j + 1) / N, 1.1), Q((i + 1) / N, (j + 1) / N, 1.1), Q((i + 1) / N, j / N, 1.1)]; for (const [k, dy] of [[0, 0.25], [1, 0]]) { const w = q.map(v => [v[0], v[1] + dy, v[2]]); const ord = (w[1][0] - w[0][0]) * (w[3][2] - w[0][2]) - (w[1][2] - w[0][2]) * (w[3][0] - w[0][0]) < 0; (ord !== !!k) ? rm.quad(w[0], w[1], w[2], w[3], [i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]) : rm.quad(w[3], w[2], w[1], w[0], [i + 1, j], [i + 1, j + 1], [i, j + 1], [i, j]); } }
      r.forEach((a, i) => { const c = r[(i + 1) % 4], ya = C[i], yc = C[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(2, Math.round(L / A.bay)), g = S(bay(p.style)); for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, X = t => a[0] + (c[0] - a[0]) * t, Z = t => a[1] + (c[1] - a[1]) * t, Y = t => ya + (yc - ya) * t; g.quad([X(t0), 0, Z(t0)], [X(t0), Y(t0), Z(t0)], [X(t1), Y(t1), Z(t1)], [X(t1), 0, Z(t1)], [0, 0], [0, 1], [1, 1], [1, 0]); } });
      top = Math.max(top, ...C); continue;
    }
    if (p.roof === 'mono') { // one slope over brick walls: roof corners at surveyed heights, verge and eaves boards, a gutter along the low side and a rooflight
      const C = p.corners.map(v => v - y0), low = Math.min(...C) - 0.3, cx = r.reduce((s, q) => s + q[0], 0) / 4, cz = r.reduce((s, q) => s + q[1], 0) / 4, ov = 0.38, brickM = S(pm);
      const E = r.map(([x, z], i) => { const l = Math.hypot(x - cx, z - cz), k = 1 + ov * 1.35 / l; return [cx + (x - cx) * k, C[i], cz + (z - cz) * k]; }), up = (q, d) => [q[0], q[1] + d, q[2]], len = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
      edges(r, (a, c, L) => { const i = r.findIndex(q => q === a || (q[0] === a[0] && q[1] === a[1])), ya = C[i], yc = C[(i + 1) % 4]; S(bay(p.style)).wall(...a, ...c, 0, low, 0, Math.max(1, Math.round(L / A.bay)) / L, 1 / low); brickM.quad([a[0], low, a[1]], [a[0], ya, a[1]], [c[0], yc, c[1]], [c[0], low, c[1]], [0, 0], [0, (ya - low) / 1.2], [L / 1.2, (yc - low) / 1.2], [L / 1.2, 0]); });
      const roofS = S(roofMats[p.mat || 'brown']), soff = S(bronze), n = (E[1][0] - E[0][0]) * (E[3][2] - E[0][2]) - (E[1][2] - E[0][2]) * (E[3][0] - E[0][0]), R = n < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0], Lu = len(E[0], E[1]), Lv = len(E[0], E[3]), uv = [[0, 0], [Lu, 0], [Lu, Lv], [0, Lv]];
      roofS.quad(...R.map(i => up(E[i], 0.2)), ...R.map(i => uv[i])); soff.quad(...R.slice().reverse().map(i => up(E[i], 0)), ...R.map(i => uv[i]));
      for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4]; soff.quad(up(a, -0.04), up(a, 0.23), up(b, 0.23), up(b, -0.04), [0, 0], [0, 0.27], [len(a, b), 0.27], [len(a, b), 0]); }
      const lowSide = [0, 1, 2, 3].sort((i, j) => (C[i] + C[(i + 1) % 4]) - (C[j] + C[(j + 1) % 4]))[0], ga = E[lowSide], gb = E[(lowSide + 1) % 4], gl = len(ga, gb), gx = (gb[0] - ga[0]) / gl, gz = (gb[2] - ga[2]) / gl; for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, x = ga[0] + (gb[0] - ga[0]) * t, y = ga[1] + (gb[1] - ga[1]) * t + 0.13, z = ga[2] + (gb[2] - ga[2]) * t; soff.box(x + gz * 0.07, y, z - gx * 0.07, gl / 8 + 0.01, 0.12, 0.13, Math.atan2(-gz, gx), 1); }
      for (const t of [0.04, 0.96]) soff.box(ga[0] + (gb[0] - ga[0]) * t - gz * 0.28, (ga[1] - 0.2) / 2, ga[2] + (gb[2] - ga[2]) * t + gx * 0.28, 0.09, ga[1] + 0.2, 0.09, 0, 1);
      if (p.rooflight) { const [u0, u1, v0, v1] = p.rooflight, Q = (u, v, d) => { const m = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v]; return [0, 1, 2].map(k => m.reduce((s, w, i) => s + w * E[i][k], 0) + (k === 1 ? d : 0)); }, q = [Q(u0, v0, 0.32), Q(u1, v0, 0.32), Q(u1, v1, 0.32), Q(u0, v1, 0.32)], lo = [Q(u0, v0, 0.15), Q(u1, v0, 0.15), Q(u1, v1, 0.15), Q(u0, v1, 0.15)]; S(glassRoof).quad(...R.map(i => q[i]), ...R.map(i => uv[i])); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; soff.quad(lo[i], q[i], q[j], lo[j], [0, 0], [0, 0.2], [1, 0.2], [1, 0]); soff.quad(lo[j], q[j], q[i], lo[i], [0, 0], [0, 0.2], [1, 0.2], [1, 0]); } }
      top = Math.max(top, ...C); continue;
    }
    if (p.open) for (const [x, z] of r) S(pm).box(x, h / 2, z, 0.15, h, 0.15, 0, 1); // a cover on posts, without walls
    else edges(r, (a, c, L, nx, nz) => { const w = wallPlan(p.style, b, L, nx, nz, a, c, h, h / n, p.unit); w ? drawPlan(S, bay, w, a, c, L, h, n / h, h / n, A.bay) : S(bay(p.style)).wall(...a, ...c, 0, h, 0, Math.max(1, Math.round(L / A.bay)) / L, n / h); });
    if (flat) {
      if (par > 0) edges(r, (a, c) => S(pm).wall(...a, ...c, h, h + par, 0, 1 / 1.2, 1 / 1.2));
      const inn = offsetRing(r, -0.3); S(p.green ? roofMats.green : p.mat ? roofMats[p.mat] : roofFlat).cap(inn, h + par - (par > 0.1 ? 0.25 : 0.02), [], false, 1 / 4); S(coping).cap(r, h + par, [inn], false, 1); if (par > 0.1) edges(inn, (a, c) => S(pm).wall(...c, ...a, h + par - 0.26, h + par, 0, 1, 1)); top = Math.max(top, h + par);
    } else {
      const rh = Math.max(h + 0.8, p.ridge - y0); if (!p.glass && !p.open) S(roofFlat).cap(r, h - 0.03, [], false, 1 / 4); boxRoof({ S, mat: p.glass ? glassRoof : roofMats[p.roofmat || A.roofMat || (p.roof === 'mansard' ? 'slate' : 'tile')], gableMat: pm, soffit: bronze }, r, h, rh, { gable: p.roof === 'gable', mansard: p.roof === 'mansard' ? 2.4 : null }, dormers); top = Math.max(top, rh);
      if (p.cap) { // a glazed top flush with the slopes (p.cap = half width)
        const o = obb(r), w = p.cap, l = o.L / 2 - o.W / 2 + w, q = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [o.cx + o.dx * u - o.dz * v, o.cz + o.dz * u + o.dx * v]); boxRoof({ S, mat: glassRoof, gableMat: pm, soffit: bronze }, q, rh - (rh - h) * w / (o.W / 2) + 0.1, rh + 0.12, { over: 0.02 }); }
      if (p.stackAt) for (const [x, z] of p.stackAt) { const ry = Math.atan2(-obb(r).dz, obb(r).dx), k = p.stackH || 2.6; S(pm).box(x, rh, z, 0.8, k, 0.8, ry, 1); S(coping).box(x, rh + k / 2, z, 1.1, 0.25, 1.1, ry, 1); S(pm).box(x, rh + k / 2 + 0.35, z, 0.5, 0.5, 0.5, ry, 1); top = Math.max(top, rh + k / 2 + 0.6); }
      if (p.lantern) { const o = obb(r), g = S(glassRoof), y = rh - 0.9, w = 2.2, P = (u, v, yy) => [o.cx + o.dx * u - o.dz * v, yy, o.cz + o.dz * u + o.dx * v], q = [[-w, -w], [w, -w], [w, w], [-w, w]]; S(coping).box(o.cx, y, o.cz, 2 * w + 0.3, 0.7, 2 * w + 0.3, Math.atan2(-o.dz, o.dx), 1); for (let i = 0; i < 4; i++) { const a = q[i], c = q[(i + 1) % 4]; g.tri(P(...c, y + 0.35), P(...a, y + 0.35), P(0, 0, y + 2.6), [0, 0], [1, 0], [0.5, 1]); g.tri(P(...a, y + 0.35), P(...c, y + 0.35), P(0, 0, y + 2.6), [0, 0], [1, 0], [0.5, 1]); } top = Math.max(top, rh + 1.7); }
      if (p.dormers) { const o = obb(r); for (const s of [1, -1]) for (let k = 0; k < p.dormers; k++) { const u = -o.L / 2 + (k + 0.5) * o.L / p.dormers, v = s * (o.W / 2 - 1.1); dormers.push({ x: o.cx + o.dx * u - o.dz * v, y: h + 1.1, z: o.cz + o.dz * u + o.dx * v, ry: Math.atan2(-o.dz * s, o.dx * s), sx: 0.85, sy: 0.85, sz: 1 }); } }
      if (p.stacks) { const o = obb(r); for (const u of [-o.L / 2 + 0.6, 0, o.L / 2 - 0.6]) S(pm).box(o.cx + o.dx * u, rh + 0.3, o.cz + o.dz * u, 0.8, 3, 1.5, Math.atan2(-o.dz, o.dx), 1); top = Math.max(top, rh + 1.8); }
      if (p.gables) { // steep brick gables with stone copings breaking through the eaves on both long sides
        const o = obb(r), wall = S(bay(p.style)), rf = S(roofMats[A.roofMat]); for (const s of [1, -1]) for (let k = 0; k < p.gables; k++) { const u = -o.L / 2 + (k + 0.5) * o.L / p.gables, w = 2.5, d = o.W / 2 + 0.35, P = (du, v, y) => [o.cx + o.dx * (u + du) - o.dz * v, y, o.cz + o.dz * (u + du) + o.dx * v], gy = Math.min(rh, h + 3.4), T3 = [P(-w * s, s * d, h - 0.4), P(0, s * d, gy + 0.2), P(w * s, s * d, h - 0.4)];
          S(pm).tri(T3[2], T3[1], T3[0], [0, 0], [w, 3.6], [2 * w, 0]); wall.quad(P(w * s, s * d, 0), P(w * s, s * d, h - 0.4), P(-w * s, s * d, h - 0.4), P(-w * s, s * d, 0), [0, 0], [0, n], [1.4, n], [1.4, 0]); for (const e of [1, -1]) { const x = e * w; const q = [P(x, s * o.W / 2, 0), P(x, s * o.W / 2, h - 0.4), P(x, s * d, h - 0.4), P(x, s * d, 0)]; S(pm).quad(q[0], q[1], q[2], q[3], [0, 0], [0, h], [1, h], [1, 0]); S(pm).quad(q[3], q[2], q[1], q[0], [0, 0], [0, h], [1, h], [1, 0]); const f = [P(x * 1.06, s * (d + 0.1), h - 0.5), P(0, s * (d + 0.1), gy + 0.3), P(0, 0, gy + 0.3), P(x * 1.06, 0, h - 0.5)]; rf.quad(f[0], f[1], f[2], f[3], [0, 0], [0, 4], [6, 4], [6, 0]); rf.quad(f[3], f[2], f[1], f[0], [6, 0], [6, 4], [0, 4], [0, 0]); } }
      }
    }
  }
  return top;
}

// ------------------------------------------------------------------ separate features: chimneys, canopy, dormers
export function features(group, data, terrain, dormers) {
  const brickUV = (g, u, v) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * u, t.getY(i) * v); return g; };
  const box = new T.BoxGeometry(1, 1, 1), red = MT.std('bay:chimney', { tex: MT.brick('chimneybrick', { base: '#84402f', tile: 1.1 }), rough: 0.9 }), pale = MT.std('coping', { color: '#d5d0c6', rough: 0.7 }), white = MT.std('white', { color: '#eeede8', rough: 0.8 }), dark = MT.std('dormer', { color: '#191d21', rough: 0.95, envI: 0.12 });
  const small = new T.Group(); small.name = 'chimneys'; group.add(small);
  const out = [], byId = id => data.buildings.find(b => b.id === id);
  for (const c of (byId('boilerhouse') || {}).chimneys || []) {
    // square brick base with stone quoins and cornice, octagonal tapering shaft with iron bands, pale stone cap
    const y = terrain.sample(c.x, c.z), hb = 5.4, ry = Math.PI / 4, mk = (g, m, yy, rot = 0) => { const q = new T.Mesh(g, m); q.position.set(c.x, y + yy, c.z); q.rotation.y = rot; q.castShadow = true; small.add(q); }; out.push({ x: c.x, z: c.z, r: 1.7 });
    mk(brickUV(new T.BoxGeometry(2.7, hb + 0.6, 2.7), 2.4, 5), red, hb / 2 - 0.3, ry); mk(new T.BoxGeometry(3.1, 0.7, 3.1), pale, 0.3, ry); mk(new T.BoxGeometry(3.2, 0.45, 3.2), pale, hb - 0.1, ry); mk(new T.CylinderGeometry(1.25, 1.55, 0.6, 8), pale, hb + 0.4, Math.PI / 8 + ry);
    for (let k = 0; k < 6; k++) { const w = k % 2 ? 0.45 : 0.7; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = a * (1.38 - w / 2), v = b * (1.38 - w / 2), q = new T.Mesh(new T.BoxGeometry(w, 0.42, w), pale); q.position.set(c.x + (u + v) * Math.SQRT1_2, y + 1 + k * 0.72, c.z + (v - u) * Math.SQRT1_2); q.rotation.y = ry; small.add(q); } }
    mk(brickUV(new T.CylinderGeometry(0.88, 1.2, c.h - hb - 1.3, 8), 5, c.h - hb), red, hb + 0.6 + (c.h - hb - 1.3) / 2, Math.PI / 8 + ry); mk(new T.CylinderGeometry(1.05, 0.92, 0.8, 8), pale, c.h - 0.4, Math.PI / 8 + ry); for (const d of [2.2, 4.2]) mk(new T.CylinderGeometry(0.95, 0.95, 0.12, 8), dark, c.h - d, Math.PI / 8 + ry);
  }
  const cv = (byId('union') || {}).canopy;
  if (cv) { // the tensile canopy outside the Students' Union: four low points on masts and a raised centre
    const g = new T.PlaneGeometry(cv.w, cv.w, 12, 12); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / cv.w * 2, z = p.getZ(i) / cv.w * 2, e = Math.max(Math.abs(x), Math.abs(z)), r = Math.hypot(x, z), pull = 1 - 0.16 * (1 - Math.abs(Math.abs(x) - Math.abs(z))) * e; p.setXYZ(i, p.getX(i) * pull, 2.7 + (cv.h - 2.7) * Math.pow(Math.max(0, 1 - r / 1.42), 1.6), p.getZ(i) * pull); } g.computeVertexNormals();
    const y = terrain.sample(cv.x, cv.z), m = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#f4f3ee', roughness: 0.7, side: T.DoubleSide })); m.position.set(cv.x, y, cv.z); m.rotation.y = cv.ry; m.castShadow = true; m.name = 'canopy'; group.add(m);
    const posts = [], k = cv.w / 2; for (const [a, b] of [[-k, -k], [k, -k], [k, k], [-k, k]]) { const x = cv.x + a * Math.cos(cv.ry) + b * Math.sin(cv.ry), z = cv.z - a * Math.sin(cv.ry) + b * Math.cos(cv.ry); posts.push({ x, y: terrain.sample(x, z) + 1.5, z, sx: 0.16, sy: 3, sz: 0.16 }); out.push({ x, z, r: 0.2 }); } group.add(instanced(box, white, posts));
  }
  if (dormers.length) { // slate-cheeked dormers with dark frames
    const g = new T.BoxGeometry(1.5, 1.9, 1.3); group.add(instanced(g, MT.std('dormer', { color: '#191d21', rough: 0.95, envI: 0.12 }), dormers)); const f = new T.PlaneGeometry(1.1, 1.35); f.translate(0, -0.02, 0.67); group.add(instanced(f, MT.std('dormerglass', { color: '#11181d', rough: 0.35, metal: 0.1, envI: 0.35 }), dormers, { shadow: false }));
    const rf = new T.ConeGeometry(1.15, 0.7, 4, 1); rf.rotateY(Math.PI / 4); rf.translate(0, 1.25, 0); group.add(instanced(rf, MT.std('dormer', { color: '#191d21', rough: 0.95, envI: 0.12 }), dormers));
  }
  return out;
}

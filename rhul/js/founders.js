// Founder's Building (Royal Holloway College, W. H. Crossland, 1879-87; Grade I, NHLE 1028946).
//
// MEASURED: main walls 150 x 105 m, 155.5 x 110 m with turrets (OpenStreetMap, confirmed on the laser survey); courtyard
//   size; statue positions (Historic England grid references); heights of parapets, ridges, pavilions and towers and the two
//   courtyard levels (National LIDAR Programme DSM 2023 and Environment Agency DTM 2022; see DIM and PHASE3_REPORT.md).
// FROM PHOTOGRAPHS (Wikimedia Commons and Geograph, listed in PHASE3_REPORT.md) and the list entry: four-storey wings with a
//   stone balustrade, dormers and tall strapwork chimneys; pavilions at the corners and in the middle of each long side, each with
//   four round turrets under conical tiled roofs, a gabled bay between them and a domed roof with a lead bell turret; canted
//   bays and columned doorways between; end ranges with tall arched windows over a colonnade; round windows above them on the
//   south-east range; two matching gatehouse blocks with round turrets, each carrying a square tower with a stone crown
//   (clocks on the north-west one, louvres on the south-east one); the low range between the courts with its glazed
//   cloister, pedimented windows and octagonal lantern tower; pedimented centrepieces on the wings' court fronts.
// COUNTED on photographs of the south-west front: from a corner pavilion inwards three windows, a splayed bay (three), three windows, the
//   doorway bay (no sash windows), two windows, a splayed bay, three windows, the middle pavilion; each pavilion has two in each turret and
//   four between them. That is 58 sash windows on each upper floor. The list entry gives 65; see PHASE3C_REPORT.md, section 3.
// INFERRED: the other half of each front, and the north-east front, repeat the photographed half in mirror image.
// ESTIMATED: exact window sizes and spacing, the windows of the court fronts, chimney positions, storey heights within the measured total, small ornament.
import { T, Soup, instanced, lathe } from './util.js';
import * as MT from './materials.js';
import { buildQueen, buildHolloways, statueStone } from './statue.js';

// ------------------------------------------------------------------ dimensions (metres above the reference floor level)
export const DIM = {
  L: 150, W: 105, Q: 51, WQ: 76,          // main walls and courtyards; campus.json (founders.dims) overrides these
  // below: read off the 1 m surface model, relative to the reference floor level (55.6 m above Ordnance Datum)
  wing: 15.1, wingRidge: 18.7,            // wings: parapet gutter, ridge
  end: 12.8, endRidge: 16.0,              // north-west and south-east ranges
  mid: 9.7, midRidge: 12.5, deck: [5.0, 1.65], // range between the courts; terrace levels on the north and south sides
  pavEaves: 19.3, pavTop: 29.4, cone: 25.2, chimney: 22.4, pavChimney: 26.8,
  gate: 16.3, gateTurret: 20.6, tower: 30.0, crown: 37.8, lantern: 28.7
};
const S = { brickTile: 2.7, stoneTile: 1.2 };

function uvScale(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
function translate(g, x, y, z) { g.translate(x, y, z); return g; }

// a reusable model part instanced many times: parts = { materialKey: geometry }
class Kit {
  constructor(name, parts) { this.name = name; this.parts = parts; this.list = []; }
  add(x, y, z, ry = 0, extra = {}) { this.list.push({ x, y, z, ry, ...extra }); }
  build(group, M) {
    if (!this.list.length) return;
    for (const [k, g] of Object.entries(this.parts)) {
      // fine detail (window frames, glazing, pilasters, balusters) is too small for the shadow map to resolve
      const cast = k !== 'glass' && k !== 'paint' && !/^(sash|sash2|ground|top|arched|arched-big|bullseye|pilaster|baluster)$/.test(this.name);
      const im = instanced(g, M[k], this.list, { shadow: cast, receive: true });
      im.name = 'founders:' + this.name + ':' + k; group.add(im);
    }
  }
}

// ------------------------------------------------------------------ part geometry
function windowParts({ w, h, arched = false, key = true, sill = true, bars = 2, bal = false }) {
  const st = new Soup(), pa = new Soup();
  const jw = 0.22, d = 0.18;
  st.box(-w / 2 - jw / 2, 0, d / 2, jw, h + 0.1, d, 0, 1);
  st.box(w / 2 + jw / 2, 0, d / 2, jw, h + 0.1, d, 0, 1);
  if (arched) {
    const segs = 9, r = w / 2;
    for (let i = 0; i < segs; i++) {
      const a0 = Math.PI * i / segs, a1 = Math.PI * (i + 1) / segs, am = (a0 + a1) / 2;
      const cx = Math.cos(am) * (r + jw / 2), cy = h / 2 + Math.sin(am) * (r + jw / 2);
      st.box(cx, cy, d / 2, jw * 1.05, (a1 - a0) * (r + jw) * 1.08, d, 0, 1);
      // rotate the voussoir: approximate by a box tilted in the plane; Soup.box has no roll, so stack small boxes instead
    }
    if (key) st.box(0, h / 2 + r + 0.12, d / 2 + 0.03, 0.34, 0.5, d + 0.06, 0, 1);
  } else {
    st.box(0, h / 2 + 0.16, d / 2, w + jw * 2 + 0.16, 0.3, d, 0, 1);
    if (key) st.box(0, h / 2 + 0.24, d / 2 + 0.04, 0.32, 0.52, d + 0.08, 0, 1);
    st.box(0, h / 2 + 0.42, d / 2 + 0.02, w + jw * 2 + 0.4, 0.1, d + 0.1, 0, 1); // little entablature
  }
  if (sill) st.box(0, -h / 2 - 0.08, 0.15, w + 0.55, 0.16, 0.3, 0, 1);
  if (bal) { // balustrade panel under the sill (balusters suggested by a recessed panel and rails)
    st.box(0, -h / 2 - 0.95, 0.1, w + 0.4, 0.12, 0.22, 0, 1);
    st.box(0, -h / 2 - 0.55, 0.04, w + 0.2, 0.7, 0.08, 0, 1);
  }
  // white-painted sash frames and glazing bars (four-pane sashes)
  const b = 0.06, z = 0.05;
  pa.box(0, h / 2 - b / 2, z, w, b, 0.05); pa.box(0, -h / 2 + b / 2, z, w, b, 0.05);
  pa.box(-w / 2 + b / 2, 0, z, b, h, 0.05); pa.box(w / 2 - b / 2, 0, z, b, h, 0.05);
  pa.box(0, 0.05 * h, z, w, b * 1.3, 0.06); // meeting rail
  if (bars >= 2) pa.box(0, 0, z + 0.005, b * 0.8, h, 0.04);
  const g = new T.Shape();
  g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2);
  if (arched) g.absarc(0, h / 2, w / 2, 0, Math.PI, false); else g.lineTo(-w / 2, h / 2);
  g.lineTo(-w / 2, -h / 2);
  const glassG = new T.ShapeGeometry(g, 8); glassG.translate(0, 0, 0.03);
  if (arched) { pa.box(0, h / 2, z, w, b, 0.05); }
  return { stone: st.geometry(), paint: pa.geometry(), glass: glassG };
}
function circleWindowParts(r) {
  const ring = new T.TorusGeometry(r + 0.12, 0.16, 6, 20); ring.translate(0, 0, 0.1);
  const g = new T.CircleGeometry(r, 20); g.translate(0, 0, 0.03);
  const pa = new Soup(); pa.box(0, 0, 0.05, 2 * r, 0.06, 0.05); pa.box(0, 0, 0.05, 0.06, 2 * r, 0.05);
  return { stone: ring, glass: g, paint: pa.geometry() };
}
function dormerParts({ w = 1.3, h = 2.0, pediment = 'tri' }) {
  // a stone-framed lucarne standing on the roof slope, with a small pitched roof behind its pediment
  const st = new Soup(), rf = new Soup();
  const W = w + 0.8, D = 2.2;
  st.box(-W / 2 + 0.2, 0, 0, 0.4, h + 0.4, 0.5); st.box(W / 2 - 0.2, 0, 0, 0.4, h + 0.4, 0.5);
  st.box(0, -h / 2 - 0.25, 0, W, 0.3, 0.6);
  st.box(0, h / 2 + 0.25, 0.02, W + 0.2, 0.3, 0.6);
  if (pediment === 'tri') {
    const ph = 0.9; for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; st.box(0, h / 2 + 0.4 + t * ph * 0.9, 0, (W + 0.2) * (1 - t), ph / 5, 0.5); }
  } else {
    for (let i = 0; i < 6; i++) { const a = Math.PI * (i + 0.5) / 6; st.box(Math.cos(a) * W / 2.4, h / 2 + 0.45 + Math.sin(a) * W / 2.6, 0, 0.35, 0.35, 0.5); }
    st.box(0, h / 2 + 0.6, 0, W * 0.75, 0.6, 0.45); st.box(0, h / 2 + 1.35, 0, 0.16, 0.3, 0.16); st.box(0, h / 2 + 1.6, 0, 0.3, 0.3, 0.3); st.box(0, 0, 0.12, 0.12, h, 0.12); // ball finial; the mullion between the two lights
    for (const e of [-1, 1]) { st.box(e * (W / 2 + 0.02), h / 2 + 0.6, 0, 0.3, 0.4, 0.3); st.box(e * (W / 2 + 0.02), h / 2 + 0.95, 0, 0.16, 0.3, 0.16); } // urns
  }
  // cheeks and roof running back into the main slope
  st.box(-W / 2 + 0.1, -0.1, -D / 2, 0.2, h, D); st.box(W / 2 - 0.1, -0.1, -D / 2, 0.2, h, D);
  const y0 = h / 2 + 0.35, rh = 0.9;
  rf.quad([-W / 2 - 0.1, y0, 0.25], [0, y0 + rh, 0.25], [0, y0 + rh, -D], [-W / 2 - 0.1, y0, -D], [0, 0], [1, 0], [1, 2], [0, 2]);
  rf.quad([0, y0 + rh, 0.25], [W / 2 + 0.1, y0, 0.25], [W / 2 + 0.1, y0, -D], [0, y0 + rh, -D], [0, 0], [1, 0], [1, 2], [0, 2]);
  const wp = windowParts({ w, h, key: false, sill: false, bars: 2 });
  return { stone: st.geometry(), roof: rf.geometry(), glass: wp.glass, paint: wp.paint };
}
// a tall brick stack with stone strapwork, a curved stone cap and a row of clay pots
function chimneyParts(h, big = false) {
  const br = new Soup(), st = new Soup(), po = new Soup(), w = big ? 1.7 : 2.0, d = big ? 1.5 : 1.0;
  br.box(0, h / 2, 0, w, h, d, 0, 1 / S.brickTile);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.box(sx * w / 2, h / 2, sz * d / 2, 0.16, h, 0.16, 0, 1);
  for (const y of [h * 0.3, h * 0.62]) for (const sz of [-1, 1]) for (let k = -2; k <= 2; k++) st.box(k * w * 0.17, y + (2 - Math.abs(k)) * 0.42, sz * (d / 2 + 0.02), w * 0.2, 0.14, 0.08, 0, 1); // chevrons
  st.box(0, h + 0.14, 0, w + 0.3, 0.28, d + 0.3, 0, 1); st.box(0, h + 0.4, 0, w + 0.5, 0.24, d + 0.5, 0, 1);
  const cap = new T.CylinderGeometry(w / 2 + 0.12, w / 2 + 0.12, d + 0.3, 10, 1, false, -Math.PI / 2, Math.PI); cap.rotateX(-Math.PI / 2); cap.scale(1, 0.75, 1); cap.translate(0, h + 0.5, 0);
  for (let i = -1.5; i <= 1.5; i++) po.box(i * w * 0.2, h + 1.35, 0, 0.26, 0.75, 0.26, 0, 1);
  return { brick: br.geometry(), stone: mergeStd([st.geometry(), cap]), pots: po.geometry() };
}
function mergeStd(list) { const s = new Soup(); const g = list.map(x => x.index ? x.toNonIndexed() : x); const out = new T.BufferGeometry(); let n = 0; g.forEach(x => n += x.attributes.position.count); const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), u = new Float32Array(n * 2); let o = 0; g.forEach(x => { p.set(x.attributes.position.array, o * 3); nn.set(x.attributes.normal.array, o * 3); if (x.attributes.uv) u.set(x.attributes.uv.array, o * 2); o += x.attributes.position.count; }); out.setAttribute('position', new T.BufferAttribute(p, 3)); out.setAttribute('normal', new T.BufferAttribute(nn, 3)); out.setAttribute('uv', new T.BufferAttribute(u, 2)); out.computeBoundingSphere(); return out; }
function balusterFar() { return lathe([[0.11, 0], [0.065, 0.22], [0.12, 0.42], [0.09, 0.7]], 4); }
function balusterGeo() { return lathe([[0, 0], [0.11, 0], [0.11, 0.08], [0.07, 0.12], [0.06, 0.22], [0.12, 0.42], [0.06, 0.6], [0.08, 0.66], [0.12, 0.7], [0, 0.7]], 6); }
function urnGeo() { return lathe([[0, 0], [0.22, 0], [0.22, 0.1], [0.12, 0.18], [0.3, 0.45], [0.28, 0.65], [0.16, 0.75], [0.2, 0.8], [0.06, 0.95], [0.08, 1.05], [0, 1.15]], 10); }
function finialGeo(h = 2.2) { return lathe([[0, 0], [0.18, 0], [0.18, 0.15], [0.09, 0.3], [0.2, 0.55], [0.08, 0.8], [0.05, h * 0.75], [0.12, h * 0.8], [0.02, h]], 8); }

// square French dome over a rectangular base (half sizes ax, az), rising h; bulge >1 makes it fuller
function squareDome(ax, az, h, { segs = 10, bulge = 0.55, top = 0.18 } = {}) {
  const s = new Soup();
  const r = t => (1 - top) * Math.pow(Math.cos(t * Math.PI / 2), bulge) + top;
  const faces = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (const [fx, fz] of faces) {
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs, r0 = r(t0), r1 = r(t1), y0 = h * t0, y1 = h * t1;
      // corners of this face strip; face normal direction (fx,fz); across direction (-fz, fx)
      const P = (rr, yy, side) => { const ex = fx ? ax : az, ac = fx ? az : ax; return [fx * ex * rr + -fz * side * ac * rr, yy, fz * ex * rr + fx * side * ac * rr]; };
      const a = P(r0, y0, -1), b = P(r0, y0, 1), c = P(r1, y1, 1), d = P(r1, y1, -1);
      const len = (fx ? az : ax) * 2;
      s.quad(a, d, c, b, [0, t0 * h], [0, t1 * h], [len * r1, t1 * h], [len * r0, t0 * h]);
    }
  }
  return s.geometry();
}
// open lead bell turret on slender posts with an ogee cap and a vane
function bellTurret(r, h) {
  const st = new Soup(), parts = { lead: [], gold: [] };
  st.box(0, 0.25, 0, r * 2.3, 0.5, r * 2.3, 0, 1);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; st.box(Math.sin(a) * r, 0.5 + h * 0.3, Math.cos(a) * r, 0.17, h * 0.6, 0.17, a, 1); }
  st.box(0, 0.5 + h * 0.62, 0, r * 2.3, 0.22, r * 2.3, 0, 1); parts.lead.push(st.geometry());
  const cap = lathe([[r * 1.25, 0], [r * 1.2, 0.2], [r * 0.95, h * 0.2], [r * 0.45, h * 0.38], [r * 0.15, h * 0.46], [0, h * 0.52]], 12); cap.translate(0, 0.6 + h * 0.62, 0); parts.lead.push(cap);
  const fin = finialGeo(h * 0.5); fin.scale(0.5, 1, 0.5); fin.translate(0, 0.6 + h * 1.12, 0); parts.gold.push(fin);
  return parts;
}
function clockTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#efe8d6'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill();
  x.strokeStyle = '#1d1d1d'; x.lineWidth = 6; x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.stroke();
  x.fillStyle = '#1d1d1d'; x.font = '700 22px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  R.forEach((n, i) => { const a = i * Math.PI / 6; x.save(); x.translate(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106); x.rotate(a); x.fillText(n, 0, 0); x.restore(); });
  x.strokeStyle = '#1d1d1d'; x.lineCap = 'round'; x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 50, 128 - 18); x.stroke();
  x.lineWidth = 5; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 12, 128 - 82); x.stroke();
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}

// ------------------------------------------------------------------ the building
export function buildFounders(data, terrain) {
  const F = data.founders, D = Object.assign(DIM, F.dims, F.heights || {});
  const g = new T.Group(); g.name = "Founder's Building";
  const [ax, az] = F.axis, ry = Math.atan2(ax, az);
  const toScene = (lx, lz) => [F.centre[0] + lx * az + lz * ax, F.centre[1] - lx * ax + lz * az];
  const { L, W, Q, WQ } = D, HL = L / 2, HW = W / 2, QC = F.quad_spacing / 2, qx = WQ / 2, qz0 = QC - Q / 2, qz1 = QC + Q / 2;
  // the floor is level; the ground falls about two metres from the North Quad to the South Quad
  const y0 = F.floor, FOOT = 5, lvl = (x, z) => terrain.sample(...toScene(x, z)) - y0; // ground relative to the floor
  const court = [-1, 1].map(s => y0 + lvl(14, s * QC)), G0 = [lvl(0, -HL - 5), lvl(0, HL + 5)];
  g.position.set(F.centre[0], y0, F.centre[1]); g.rotation.y = ry;

  const M = {
    brick: MT.std('f:brick', { tex: MT.brick('founders', { size: 1024, base: '#994731', vary: 0.17, burnt: 0.035, mortar: MT.PALETTE.mortar, tile: S.brickTile }), rough: 0.9 }),
    stone: MT.std('f:stone', { tex: MT.stone('founders', { base: MT.PALETTE.foundersStone, tile: S.stoneTile }), rough: 0.78 }),
    roof: MT.std('f:roof', { tex: MT.roofTiles('founders', { base: MT.PALETTE.foundersRoof, tile: 1.0 }), rough: 0.88, envI: 0.2 }),
    lead: MT.std('f:lead', { tex: MT.leadRoof('founders', { base: MT.PALETTE.lead }), rough: 0.6, metal: 0.25, envI: 0.45 }),
    glass: MT.glass('f:glass', { color: '#233038' }), paint: MT.std('f:paint', { color: '#f2efe6', rough: 0.5 }),
    gold: MT.std('f:gold', { color: '#8d8f88', rough: 0.45, metal: 0.6, envI: 0.8 }), marble: MT.std('f:marble', { color: '#ece9e2', rough: 0.45 }),
    dark: MT.std('f:dark', { color: '#1a1714', rough: 1 }), pots: MT.std('f:pots', { color: '#a8472f', rough: 0.85 })
  };
  const brick = new Soup(), stone = new Soup(), roof = new Soup(), dark = new Soup(), rects = [];
  const X = { brick: [], stone: [], roof: [], lead: [], gold: [], marble: [] }; // curved parts, merged at the end
  const bt = 1 / S.brickTile, stt = 1 / S.stoneTile, cs = [[1, -1], [1, 1], [-1, -1], [-1, 1]];
  const faceRy = (nx, nz) => Math.atan2(nx, nz);
  const fl = [-1.8, 2.05, 5.95, 9.85]; // storey lines of the wings; the lowest storey only shows where the ground falls away (south and east)

  // ---- repeated parts
  const K = {
    main: new Kit('sash', windowParts({ w: 1.25, h: 2.25 })), ground: new Kit('ground', windowParts({ w: 1.25, h: 2.1, sill: true })), top: new Kit('top', windowParts({ w: 1.15, h: 1.7, key: false })),
    arch: new Kit('arched', windowParts({ w: 1.1, h: 1.9, arched: true })), tall: new Kit('arched-big', windowParts({ w: 2.0, h: 3.5, arched: true })), ped: new Kit('sash3', windowParts({ w: 1.7, h: 3.2, key: false })),
    bull: new Kit('bullseye', circleWindowParts(0.62)), small: new Kit('bullseye2', circleWindowParts(0.3)),
    dormer: new Kit('lucarne', dormerParts({ w: 1.3, h: 1.35, pediment: 'segmental' })), chim: new Kit('chimney', chimneyParts(1)), big: new Kit('chimney-tall', chimneyParts(1, true)),
    pil: new Kit('pilaster', { stone: (() => { const s = new Soup(); s.box(0, 0.5, 0.07, 0.42, 1, 0.14, 0, 1); return s.geometry(); })() }),
    bal: new Kit('baluster', { stone: balusterGeo() }), ball: new Kit('urn', { stone: urnGeo() }), fin: new Kit('finial', { stone: finialGeo(2.2) }),
    col: new Kit('column', { stone: lathe([[0, 0], [0.34, 0], [0.34, 0.25], [0.24, 0.35], [0.2, 0.42], [0.18, 3.5], [0.27, 3.65], [0.34, 3.85], [0.34, 4.0], [0, 4.0]], 10) })
  };
  const floor = new Soup(), lamps = [], planes = [], portals = [], feet = [], flights = [], // flights: stairs for stairs.js
    passages = [], archways = [], glazed = [], // portals: doorways and gate arches that entrances.js hangs doors and gates in
    dirOut = (nx, nz) => { const o = toScene(0, 0), p = toScene(nx, nz); return [p[0] - o[0], p[1] - o[1]]; }, portal = (kind, lx, lz, nx, nz, y, w, role, o) => { const [x, z] = toScene(lx, lz), n = dirOut(nx, nz); portals.push({ kind, x, z, nx: n[0], nz: n[1], y: y0 + y, w, role, ...o }); };
  const clockMat = new T.MeshStandardMaterial({ map: clockTexture(), roughness: 0.6 });
  const chimH = 6.2, bigH = D.pavChimney - D.pavEaves - 0.4;
  K.chim = new Kit('chimney', chimneyParts(chimH)); K.big = new Kit('chimney-tall', chimneyParts(bigH, true));

  // ---- walls
  function band(x0, x1, z0, z1, y, h, out) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = x1 - x0 + out * 2, sz = z1 - z0;
    stone.box(cx, y, z0 - out / 2, sx, h, out + 0.02, 0, stt); stone.box(cx, y, z1 + out / 2, sx, h, out + 0.02, 0, stt); stone.box(x0 - out / 2, y, cz, out + 0.02, h, sz, 0, stt); stone.box(x1 + out / 2, y, cz, out + 0.02, h, sz, 0, stt);
  }
  function block(x0, x1, z0, z1, h, { strings = fl.slice(1), base = -FOOT, solid = true } = {}) {
    brick.box((x0 + x1) / 2, (h + base) / 2, (z0 + z1) / 2, x1 - x0, h - base, z1 - z0, 0, bt);
    
    for (const y of strings) if (y > base && y < h - 1) { band(x0, x1, z0, z1, y - 0.12, 0.26, 0.12); band(x0, x1, z0, z1, y + 0.42, 0.12, 0.07); }
    band(x0, x1, z0, z1, h - 0.42, 0.62, 0.22); band(x0, x1, z0, z1, h + 0.02, 0.22, 0.45);
    if (solid) rects.push([x0, x1, z0, z1]);
  }
  // stone balustrade with piers along a line at height y
  function balustrade(x0, z0, x1, z1, y, { balls = 0 } = {}) {
    const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.6) return; const tx = (x1 - x0) / len, tz = (z1 - z0) / len, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rot = Math.atan2(tx, tz);
    const n = Math.max(2, Math.floor(len / 0.36)); for (let i = 0; i < n; i++) K.bal.add(x0 + tx * (i + 0.5) * len / n, y + 0.12, z0 + tz * (i + 0.5) * len / n, 0);
    stone.box(cx, y + 0.06, cz, 0.36, 0.12, len, rot, stt); stone.box(cx, y + 0.9, cz, 0.36, 0.14, len, rot, stt);
    const p = Math.max(1, Math.round(len / 5)); for (let i = 0; i <= p; i++) { const s = i * len / p; stone.box(x0 + tx * s, y + 0.5, z0 + tz * s, 0.46, 1.0, 0.46, rot, stt); if (balls && i % balls === 0) K.ball.add(x0 + tx * s, y + 1.0, z0 + tz * s, 0); }
  }
  // a pitched tiled roof over a rectangle, ridge along the longer way unless told otherwise
  function pitched(x0, x1, z0, z1, y, ridge, alongX, hipA = 0, hipB = 0) {
    const P = (a, b, h) => alongX ? [a, h, b] : [b, h, a], A0 = alongX ? x0 : z0, A1 = alongX ? x1 : z1, B0 = alongX ? z0 : x0, B1 = alongX ? z1 : x1, bm = (B0 + B1) / 2, sl = Math.hypot(bm - B0, ridge - y), q = (a, b, c, d, uv) => alongX ? roof.quad(a, b, c, d, ...uv) : roof.quad(d, c, b, a, uv[3], uv[2], uv[1], uv[0]);
    const uv = [[0, 0], [hipA, sl], [A1 - A0 - hipB, sl], [A1 - A0, 0]];
    // steeper lower half, flatter upper half, as the roofs read in the photographs
    q(P(A0, B0, y), P(A0 + hipA, bm, ridge), P(A1 - hipB, bm, ridge), P(A1, B0, y), uv); q(P(A1, B1, y), P(A1 - hipB, bm, ridge), P(A0 + hipA, bm, ridge), P(A0, B1, y), [[0, 0], [hipB, sl], [A1 - A0 - hipA, sl], [A1 - A0, 0]]);
    const t = (a, b, c) => alongX ? roof.tri(a, b, c, [0, 0], [sl, sl], [sl * 2, 0]) : roof.tri(c, b, a, [sl * 2, 0], [sl, sl], [0, 0]);
    t(P(A1, B0, y), P(A1 - hipB, bm, ridge), P(A1, B1, y)); t(P(A0, B1, y), P(A0 + hipA, bm, ridge), P(A0, B0, y));
    stone.box(alongX ? (A0 + hipA + A1 - hipB) / 2 : bm, ridge + 0.05, alongX ? bm : (A0 + hipA + A1 - hipB) / 2, alongX ? A1 - A0 - hipA - hipB : 0.3, 0.2, alongX ? 0.3 : A1 - A0 - hipA - hipB, 0, stt);
  }
  // four rows of sash windows along a wall, pilaster strips between, leaving out the zones in `skip`
  const ROWS = [['ground', fl[0] + 2.2], ['main', fl[1] + 2.05], ['main', fl[2] + 2.05], ['main', fl[3] + 1.95]];
  const rowsAt = (x, z, rot, rows = ROWS) => { for (const [k, y] of rows) K[k].add(x, y, z, rot); };
  // the same rows at the given places along the wall, with pilaster strips midway between neighbours
  function windowsAt(x, nx, zs) {
    const rot = faceRy(nx, 0), q = [...zs].sort((a, b) => a - b); q.forEach((z, i) => { rowsAt(x + nx * 0.02, z, rot); if (i + 1 < q.length && q[i + 1] - z < 3.2) K.pil.add(x + nx * 0.02, fl[1] + 0.4, (z + q[i + 1]) / 2, rot, { sy: fl[3] + 3.6 - fl[1] }); });
  }
  // a canted (three-sided) bay running the full height, with round windows over its sashes
  function canted(x, z, nx, nz, w = 2.2, s = 1.05, d = 1.05) {
    const tx = -nz, tz = nx, P = (a, b) => [x + tx * a + nx * b, z + tz * a + nz * b], pts = [P(-w / 2 - s, 0), P(-w / 2, d), P(w / 2, d), P(w / 2 + s, 0)], ccw = tx * nz - tz * nx > 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const [a, b] = ccw > 0 ? [pts[k], pts[k + 1]] : [pts[k + 1], pts[k]]; for (const [q, r] of [[a, b], [b, a]]) brick.wall(q[0], q[1], r[0], r[1], -FOOT, D.wing, 0, bt, bt);
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[0] - a[0], b[1] - a[1]), fr = k === 1 ? faceRy(nx, nz) : faceRy(nx * 0.75 + tx * (k - 1) * 0.66, nz * 0.75 + tz * (k - 1) * 0.66);
      for (const y of [...fl.slice(1), D.wing - 0.42]) stone.box(mx, y - 0.1, mz, 0.24, 0.3, len + 0.12, rot, stt); stone.box(mx, D.wing + 0.02, mz, 0.7, 0.22, len + 0.2, rot, stt);
      const sm = k !== 1; for (const [kit, y] of ROWS) K[kit].add(mx + Math.sin(fr) * 0.02, y - 0.1, mz + Math.cos(fr) * 0.02, fr, sm ? { sx: 0.62, sy: 0.9, sz: 1 } : { sx: 0.95, sy: 0.9, sz: 1 }); for (const y of [fl[1] + 3.45, fl[2] + 3.4]) K.small.add(mx + Math.sin(fr) * 0.02, y, mz + Math.cos(fr) * 0.02, fr, sm ? { sx: 0.8, sy: 0.9, sz: 1 } : {});
    }
    const top = P(0, d / 2); stone.box(top[0], D.wing + 0.1, top[1], nx ? d : w + s, 0.1, nx ? w + s : d, 0, stt);
    balustrade(...P(-w / 2, d), ...P(w / 2, d), D.wing + 0.12); balustrade(...P(-w / 2 - s, 0), ...P(-w / 2, d), D.wing + 0.12); balustrade(...P(w / 2, d), ...P(w / 2 + s, 0), D.wing + 0.12);
  }

  // a round turret: windows on every floor, a balcony at the parapet, one more storey, then a conical tiled roof
  const tR = 2.35;
  function turret(x, z, out, { r = tR, y1 = D.wing, y2 = D.pavEaves, top = D.cone } = {}) {
    const cyl = (r0, r1, h, y, seg = 20, cap = true) => { const c = new T.CylinderGeometry(r0, r1, h, seg, 1, cap); c.translate(x, y + h / 2, z); return c; };
    const wall = cyl(r, r, y2 + FOOT, -FOOT, 22); uvScale(wall, 2 * Math.PI * r * bt, (y2 + FOOT) * bt); X.brick.push(wall);
    for (const y of [...fl.slice(1), y1 - 0.75]) X.stone.push(cyl(r + 0.12, r + 0.12, 0.3, y - 0.12));
    X.stone.push(cyl(r + 0.55, r + 0.2, 0.55, y1 - 0.45, 20, false), cyl(r + 0.3, r + 0.3, 0.3, y2 - 0.25, 20, false), cyl(r + 0.55, r + 0.55, 0.12, y1 + 0.98, 20, false));
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; K.bal.add(x + Math.sin(a) * (r + 0.42), y1 + 0.1, z + Math.cos(a) * (r + 0.42), a); }
    const ch = top - y2, cone = new T.ConeGeometry(r + 0.3, ch * 0.86, 22, 1, true); uvScale(cone, 14, ch * 0.9); cone.translate(x, y2 + ch * 0.43, z); X.roof.push(cone);
    const fin = finialGeo(ch * 0.28); fin.translate(x, y2 + ch * 0.8, z); X.lead.push(fin);
    for (const a of out) {
      const wx = x + Math.sin(a) * (r + 0.02), wz = z + Math.cos(a) * (r + 0.02); rowsAt(wx, wz, a); K.top.add(wx, y1 + 2.0, wz, a, { sy: 0.85 });
      K.small.add(x + Math.sin(a) * r, y2 - 0.75, z + Math.cos(a) * r, a); // roundels under the roof
      const rr = (r + 0.3) * 0.68; K.small.add(x + Math.sin(a) * rr, y2 + ch * 0.24, z + Math.cos(a) * rr, a, { rx: 0, s: 1.5 }); // lucarnes on the cone
    }
  }
  // a pavilion: four turrets, a gabled bay between them on each open face, a domed tiled roof with a bell turret, tall chimneys
  function pavilion(x0, x1, z0, z1, faces) {
    block(x0, x1, z0, z1, D.pavEaves, { strings: [...fl.slice(1), D.wing] });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = x1 - x0, sz = z1 - z0;
    for (const [a, b] of cs) {
      const px = a > 0 ? x1 - 0.75 : x0 + 0.75, pz = b > 0 ? z1 - 0.75 : z0 + 0.75, dir = faceRy(a, b), open = [];
      for (const d of [-Math.PI / 4, Math.PI / 4]) { const n = [Math.round(Math.sin(dir + d)), Math.round(Math.cos(dir + d))]; if (faces.some(f => f[0] === n[0] && f[1] === n[1])) open.push(dir + d); }
      if (open.length === 2) open.push(dir); else if (open.length) open.splice(0, 1, open[0] - 0.42, open[0] + 0.42); if (open.length) turret(px, pz, open);
    }
    for (const [nx, nz] of faces) {
      const half = nx ? sz / 2 : sx / 2, fx = cx + nx * sx / 2, fz = cz + nz * sz / 2, tx = -nz, tz = nx, rot = faceRy(nx, nz), d = 0.9, bw = 5.2;
      // projecting flat bay with two windows, a narrower window either side of it (round-arched on alternate floors)
      const bx = nx ? d : bw, bz = nx ? bw : d, gx = fx + nx * d / 2, gz = fz + nz * d / 2;
      brick.box(gx, (D.pavEaves - FOOT) / 2, gz, bx, D.pavEaves + FOOT, bz, 0, bt);
      for (const y of [...fl.slice(1), D.wing - 0.3, D.pavEaves - 0.3]) stone.box(gx, y, gz, bx + 0.26, 0.34, bz + 0.26, 0, stt);
      const side = (bw / 2 + half - 0.75 - tR) / 2 + 0.05; for (const o of [-side, side]) for (const [k, y] of [['arch', fl[0] + 1.8], ['main', fl[1] + 2.05], ['arch', fl[2] + 1.8], ['main', fl[3] + 1.95]]) K[k].add(fx + nx * 0.02 + tx * o, y, fz + nz * 0.02 + tz * o, rot, { sx: 0.8, sy: 0.9, sz: 1 });
      for (const o of [-1.25, 1.25]) { rowsAt(fx + nx * (d + 0.02) + tx * o, fz + nz * (d + 0.02) + tz * o, rot); K.top.add(fx + nx * (d + 0.02) + tx * o, D.wing + 2.0, fz + nz * (d + 0.02) + tz * o, rot, { sy: 0.85 }); }
      const e = half - 0.75 - tR; balustrade(fx + nx * 0.35 - tx * e, fz + nz * 0.35 - tz * e, fx + nx * 0.35 - tx * bw / 2, fz + nz * 0.35 - tz * bw / 2, D.wing + 0.1); balustrade(fx + nx * 0.35 + tx * bw / 2, fz + nz * 0.35 + tz * bw / 2, fx + nx * 0.35 + tx * e, fz + nz * 0.35 + tz * e, D.wing + 0.1);
      balustrade(fx + nx * (d + 0.3) - tx * bw / 2, fz + nz * (d + 0.3) - tz * bw / 2, fx + nx * (d + 0.3) + tx * bw / 2, fz + nz * (d + 0.3) + tz * bw / 2, D.wing + 0.1);
      // the gable: a brick and stone aedicule with an arched niche each side of a tall window
      const gy = D.pavEaves, gh = 3.6, gw = 4.4; const at = (o, y, w, h, dd, s, u) => s.box(fx + nx * (d - 0.9) + tx * o, y, fz + nz * (d - 0.9) + tz * o, nx ? dd : w, h, nx ? w : dd, 0, u);
      at(0, gy + gh / 2, gw, gh, 1.7, brick, bt); at(0, gy + gh, gw + 0.4, 0.35, 2.0, stone, stt); at(0, gy + gh + 0.75, 2.2, 1.2, 1.0, stone, stt); at(0, gy + gh + 1.6, 1.2, 0.6, 0.8, stone, stt); for (const o of [-gw / 2, gw / 2, -0.9, 0.9]) at(o, gy + gh / 2, 0.3, gh, 1.85, stone, stt);
      const fo = d - 0.9 + 0.95; K.main.add(fx + nx * fo, gy + 1.75, fz + nz * fo, rot, { sx: 0.95, sy: 1.1, sz: 1 }); for (const o of [-1.55, 1.55]) dark.box(fx + nx * (fo - 0.06) + tx * o, gy + 1.75, fz + nz * (fo - 0.06) + tz * o, nx ? 0.1 : 0.8, 2.6, nx ? 0.8 : 0.1);
      for (const o of [-gw / 2, 0, gw / 2]) K.fin.add(fx + nx * (d - 0.9) + tx * o, gy + gh + (o ? 0.2 : 1.8), fz + nz * (d - 0.9) + tz * o, 0, { s: 0.7 });
    }
    const dh = D.pavTop - D.pavEaves - 4.9, dome = squareDome(sx / 2 - 1.2, sz / 2 - 1.2, dh, { bulge: 0.62, top: 0.16 }); dome.translate(cx, D.pavEaves + 0.1, cz); X.roof.push(dome);
    const bl = bellTurret(1.05, 2.8); for (const k of ['lead', 'gold']) bl[k].forEach(p => { p.translate(cx, D.pavEaves + dh, cz); X[k].push(p); });
    for (const [a, b] of cs) K.big.add(cx + a * sx * 0.27, D.pavEaves - 0.5, cz + b * sz * 0.27, a * b > 0 ? 0 : Math.PI / 2);
  }

  // ================= massing
  const Pv = 16.2, o1 = 0.55, wo = HW - 0.4, eo = HL - 0.8, ei = qz1 + 3.35, mc = -0.4, mh = 5.7; // main wall lines of wings, end ranges and middle range
                                            // pavilion size; how far its walls stand out from the main walls
  // outer front of a wing, measured from its centre towards the corner pavilion: windows, splayed bays, centre of the doorway bay
  const OUT = [-22.41, -19.43, -16.45, -9.17, -6.19, 3.39, 6.37, 9.35, 16.63, 19.61, 22.59], BAY = [-12.81, 12.99], DOOR = -1.4;
  const COURT = [6.99, 9.36, 11.73, 17.7, 20.07, 22.44], CB = 14.7; // court front, either side of its centrepiece
  const zP = HL + o1 - Pv, xP = HW + o1 - Pv, zC = Pv / 2;              // inner edges of the corner pavilions; half length of the middle ones
  for (const sx of [1, -1]) {
    const x0 = sx > 0 ? qx : -wo, x1 = sx > 0 ? wo : -qx;
    for (const sz of [1, -1]) { // wing between a corner and a middle pavilion
      const a = sz > 0 ? zC : -zP, b = sz > 0 ? zP : -zC, zc = (a + b) / 2; block(x0, x1, a, b, D.wing); pitched(x0 + 1.1, x1 - 1.1, a, b, D.wing + 0.1, D.wingRidge, false);
      const X0 = sx * wo, len = b - a;
      // counted on photographs of the south-west front (see the head of this file); u runs towards the corner pavilion
      const at = u => zc + sz * u, X1 = X0 + sx * 0.35, rail = (u0, u1) => balustrade(X1, at(u0), X1, at(u1), D.wing + 0.1);
      { const A = toScene(X0 + sx * 0.05, a), Bq = toScene(X0 + sx * 0.05, b), n = dirOut(sx, 0), L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]); planes.push({ x: A[0], z: A[1], ux: (Bq[0] - A[0]) / L, uz: (Bq[1] - A[1]) / L, nx: n[0], nz: n[1], d: A[0] * n[0] + A[1] * n[1], L, y0: y0, y1: y0 + D.wing, name: "Founder's wing" }); }
      windowsAt(X0, sx, OUT.map(at)); for (const u of BAY) canted(X0, at(u), sx, 0);
      rail(-len / 2, BAY[0] - 2.15); rail(BAY[0] + 2.15, DOOR - 3.3); rail(DOOR + 3.3, BAY[1] - 2.15); rail(BAY[1] + 2.15, len / 2);
      // the doorway bay: two quoined brick piers, each with a small oval opening on every floor; between them an open recess with paired
      // columns, a balustrade and a statue in a niche (no sash window); two brick turret-piers and an attic above the parapet
      { const zd = at(DOOR), w = 6.6, d = 0.7, pw = 1.75, po = (w - pw) / 2, g0 = Math.max(lvl(X0 + sx * 3, zd), -2.2) + 0.45, rot = faceRy(sx, 0);
        for (const e of [-1, 1]) {
          brick.box(X0 + sx * d / 2, (D.wing - FOOT) / 2, zd + e * po, d, D.wing + FOOT, pw, 0, bt);
          for (let k = 0; k * 0.9 < D.wing - 1; k++) for (const q of [-1, 1]) stone.box(X0 + sx * d, 0.6 + k * 0.9, zd + e * po + q * (pw / 2 - 0.2), 0.14, 0.5, k % 2 ? 0.35 : 0.55, 0, stt);
          for (const f of [1, 2, 3]) K.small.add(X0 + sx * (d + 0.02), fl[f] + 1.95, zd + e * po, rot, { sx: 0.75, sy: 1.25, sz: 1 });
          const tb = D.wing + 0.1, th = 5.3; brick.box(X0 - sx * 0.1, tb + th / 2, zd + e * po, 1.5, th, 1.5, 0, bt); for (const y of [tb + 0.2, tb + 2.3, tb + th - 0.9, tb + th]) stone.box(X0 - sx * 0.1, y, zd + e * po, 1.8, 0.24, 1.8, 0, stt);
          const lz = new T.CylinderGeometry(0.42, 0.42, 0.14, 4); lz.rotateZ(Math.PI / 2); lz.translate(X0 + sx * 0.68, tb + 3.3, zd + e * po); X.stone.push(lz); const sh = new T.CylinderGeometry(0.8, 0.8, 0.9, 12, 1, false, 0, Math.PI); sh.rotateZ(Math.PI / 2); sh.translate(X0 - sx * 0.1, tb + th + 0.1, zd + e * po); X.stone.push(sh);
        }
        brick.box(X0 - sx * 0.4, D.wing + 1.7, zd, 0.9, 3.4, w - 2 * pw, 0, bt); stone.box(X0 - sx * 0.4, D.wing + 3.45, zd, 1.2, 0.24, w - 2 * pw, 0, stt); K.top.add(X0 + sx * 0.07, D.wing + 1.9, zd - 0.75, rot, { sx: 0.8, sy: 0.85, sz: 1 }); K.arch.add(X0 + sx * 0.07, D.wing + 1.7, zd + 0.75, rot, { sx: 0.75, sy: 0.75, sz: 1 });
        for (const y of [...fl.slice(1), D.wing - 0.3]) stone.box(X0 + sx * d / 2, y, zd, d + 0.5, 0.36, w + 0.5, 0, stt);
        for (const f of [1, 2, 3]) if (fl[f] > g0 + 2.2) {
          const y = fl[f] + 0.2, h = 3.4; for (const e of [-1.2, 1.2]) K.col.add(X0 + sx * (d - 0.05), y, zd + e, 0, { sx: 0.8, sy: h / 4, sz: 0.8 }); balustrade(X0 + sx * (d - 0.1), zd - 1, X0 + sx * (d - 0.1), zd + 1, y);
          if (f < 2) continue; // the statues are photographed on the upper two floors only
          stone.box(X0 + sx * 0.04, y + 1.75, zd, 0.08, 2.9, 1.7, 0, stt); dark.box(X0 + sx * 0.09, y + 1.75, zd, 0.04, 2.4, 1.05); const fig = lathe([[0, 0], [0.3, 0], [0.26, 0.5], [0.2, 0.95], [0.25, 1.35], [0.09, 1.5], [0.13, 1.65], [0, 1.82]], 8); fig.translate(X0 + sx * 0.3, y + 0.75, zd); X.stone.push(fig); stone.box(X0 + sx * 0.3, y + 0.4, zd, 0.6, 0.7, 0.7, 0, stt);
        }
        portal('door', X0 + sx * 0.08, zd, sx, 0, g0, 1.42, 'Wing doorway', { steps: 4 }); dark.box(X0 + sx * 0.04, g0 + 1.3, zd, 0.06, 2.6, 1.5); stone.box(X0 + sx * (d + 0.1), g0 + 2.85, zd, 1.2, 0.4, 3.2, 0, stt); for (const e of [-1.2, 1.2]) K.col.add(X0 + sx * (d + 0.35), g0, zd + e, 0, { sx: 0.8, sy: 0.67, sz: 0.8 }); }
      // dormers behind the balustrade and chimneys on both slopes
      for (const u of [...OUT, ...BAY]) K.dormer.add(X0 - sx * 1.55, D.wing + 1.25, at(u), faceRy(sx, 0)); for (const e of [-1, 1]) { for (const o of [...COURT, CB]) K.dormer.add(sx * qx + sx * 1.55, D.wing + 1.25, sz * QC + e * o, faceRy(-sx, 0)); }
      // stacks where the survey shows them: eight pairs to each half wing
      for (const q of [-23.3, -16.2, -9.3, -2.5, 2.5, 9.6, 16.7, 23.5]) for (const x of [49.0, 41.5]) K.chim.add(sx * x, D.chimney - chimH - 1.6, sz * QC + q, 0);
      // court front: centrepiece with triple arched windows on three floors under a segmental pediment, canted bays either side
      const xq = sx * qx, zq = sz * QC, n = -sx, w = 11.2, d = 0.8, lq = Q - 1;
      for (const e of [-1, 1]) windowsAt(xq, n, COURT.map(o => zq + e * o));
      for (const e of [-1, 1]) canted(xq, zq + e * CB, n, 0, 1.8, 0.9);
      brick.box(xq + n * d / 2, (D.wing - FOOT) / 2, zq, d, D.wing + FOOT, w, 0, bt); for (const y of [...fl.slice(1), D.wing - 0.35]) stone.box(xq + n * d / 2, y, zq, d + 0.4, 0.4, w + 0.4, 0, stt);
      for (const f of [1, 2, 3]) for (const o of [-1.55, 0, 1.55]) K.arch.add(xq + n * (d + 0.02), fl[f] + 1.7, zq + o, faceRy(n, 0)); for (const o of [-1.55, 0, 1.55]) K.small.add(xq + n * (d + 0.02), D.wing - 0.95, zq + o, faceRy(n, 0)); for (const f of [1, 2, 3]) for (const e of [-4.5, 4.5]) K.small.add(xq + n * (d + 0.02), fl[f] + 1.9, zq + e, faceRy(n, 0), { sx: 0.75, sy: 1.25, sz: 1 });
      { const g0 = lvl(xq + n * 2, zq); portal('door', xq + n * (d + 0.34), zq + 0.9, n, 0, g0 + 0.02, 1.24, 'Quadrangle doorway', { court: true }); dark.box(xq + n * (d + 0.16), g0 + 1.2, zq + 0.9, 0.34, 2.4, 1.3); if (g0 < -1) K.ground.add(xq + n * (d + 0.02), g0 + 1.9, zq - 1.0, faceRy(n, 0)); }
      { const w = 9.2, pw = w / 2 + 0.2, ph = 3.2, sh = new T.Shape(); sh.moveTo(-pw, 0); sh.lineTo(pw, 0); sh.absellipse(0, 0, pw, ph, 0, Math.PI, false); const geo = new T.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: false, curveSegments: 18 }); geo.rotateY(faceRy(n, 0)); geo.translate(xq + n * (d - 0.8), D.wing + 1.3, zq); X.stone.push(geo.index ? geo.toNonIndexed() : geo);
        brick.box(xq + n * (d - 0.4), D.wing + 0.7, zq, 0.9, 1.3, w, 0, bt); for (const o of [-1.4, 0, 1.4]) K.small.add(xq + n * (d + 0.07), D.wing + 0.75, zq + o, faceRy(n, 0)); const rim = new T.TorusGeometry(1, 0.06, 5, 20, Math.PI); rim.scale(pw, ph, 3); rim.rotateY(faceRy(n, 0)); rim.translate(xq + n * (d + 0.25), D.wing + 1.35, zq); X.stone.push(rim); }
      const c = xq + n * 0.35; for (const e of [-1, 1]) for (const [p, q] of [[w / 2, CB - 1.8], [CB + 1.8, lq / 2 - 2.6]]) balustrade(c, zq + e * p, c, zq + e * q, D.wing + 0.1);
    }
    for (const sz of [1, -1]) pavilion(...(sx > 0 ? [xP, HW + o1] : [-HW - o1, -xP]), ...(sz > 0 ? [zP, HL + o1] : [-HL - o1, -zP]), [[sx, 0], [0, sz], [-sx, 0], [0, -sz]].filter((f, i) => i < 2));
    pavilion(...(sx > 0 ? [xP, HW + o1] : [-HW - o1, -xP]), -zC, zC, [[sx, 0]]);
    // the turrets that show in the courts, where the pavilions meet the other ranges
    for (const sz of [1, -1]) { turret(sx * (xP + 0.4), sz * (zP + 0.4), [faceRy(-sx, 0), faceRy(0, -sz), faceRy(-sx, -sz)]); turret(sx * (xP + 0.4), sz * (zC - 0.4), [faceRy(-sx, 0), faceRy(0, sz), faceRy(-sx, sz)]); }
    // main doorway of the middle pavilion
    { const xd = sx * (HW + o1 + 0.9), g0 = lvl(xd + sx * 2, 0) + 0.6; portal('door', xd + sx * 0.4, 0, sx, 0, g0, 1.62, 'Main doorway of the long front', { steps: 4, tall: true }); dark.box(xd + sx * 0.19, g0 + 1.6, 0, 0.4, 3.2, 1.7); stone.box(xd + sx * 0.35, g0 + 3.5, 0, 0.9, 0.5, 4.0, 0, stt); for (const e of [-1.3, 1.3]) K.col.add(xd + sx * 0.45, g0, e, 0, { sx: 1, sy: 0.82, sz: 1 }); }
  }

  // ================= end ranges: tall arched windows over a ground floor (a colonnade on the court side), low tiled roof
  const gW = 7.7;                                                     // half width of the gatehouse blocks
  for (const sz of [-1, 1]) {
    const zo = sz * eo, zi = sz * ei, dk = D.deck[sz < 0 ? 0 : 1], gi = lvl(20, zi - sz * 5), go = lvl(20, zo + sz * 4), a = Math.min(zo, zi), b = Math.max(zo, zi);
    for (const e of [-1, 1]) block(...(e < 0 ? [-xP, -gW + 0.4] : [gW - 0.4, xP]), a, b, D.end, { strings: [dk] }); // the range stops at the gatehouse, so that the passage runs clear pitched(-xP, xP, a + 0.9, b - 0.9, D.end + 0.1, D.endRidge, true);
    for (const sx of [1, -1]) {
      const x0 = gW + 1.2, x1 = xP - 2.4, n = 6, st = (x1 - x0) / n;
      for (const [z, nz] of [[zo, sz], [zi, -sz]]) {
        const rot = faceRy(0, nz), z_ = z + nz * 0.02;
        for (let i = 0; i < n; i++) { const x = sx * (x0 + (i + 0.5) * st); K.tall.add(x, dk + 2.7, z_, rot); if (sz > 0) { K.bull.add(x, D.end - 2.5, z_, rot); stone.box(x, D.end - 2.5, z + nz * 0.03, 2.1, 2.1, 0.06, 0, stt); } if (nz === sz || i % 2) K.ground.add(x, (nz === sz ? go : gi) + 1.9, z_, rot, { sy: 0.9 }); }
        for (let i = 0; i <= n; i++) { const x = sx * (x0 + i * st); K.pil.add(x, dk + 0.2, z_, rot, { sx: 1.25, sy: D.end - dk - 1, sz: 1.6 }); stone.box(x, D.end - 0.3, z + nz * 0.2, 0.8, 0.8, 0.5, 0, stt); }
        balustrade(sx * (gW + 0.8), z + nz * 0.35, sx * x1, z + nz * 0.35, D.end + 0.1, { balls: 1 });
      }
      // colonnade on the court side with a balustraded terrace above
      const zf = zi - sz * 3.0; stone.box(sx * (x0 + x1) / 2, dk - 0.45, zi - sz * 1.7, x1 - x0 + 1.4, 0.7, 3.4, 0, stt); for (let x = x0 + 0.2; x <= x1; x += 2.15) K.col.add(sx * x, gi, zf, 0, { sx: 1, sy: (dk - 0.8 - gi) / 4, sz: 1 });
      stone.box(sx * (x0 - 0.5), (dk - 0.8 + gi) / 2, zf, 0.9, dk - 0.8 - gi, 0.8, 0, stt); balustrade(sx * (x0 - 0.6), zi - sz * 3.25, sx * x1, zi - sz * 3.25, dk - 0.1, { balls: 1 });
    }
    gatehouse(sz, a, b);
  }
  // the gatehouse block and its tower: clocks on the north-west one, louvres on the south-east one
  function gatehouse(sz, a, b) {
    const f0 = a - (sz < 0 ? 0.7 : 1.4), f1 = b + (sz < 0 ? 1.4 : 0.7), cz = (f0 + f1) / 2, dz = f1 - f0;
    // the gatehouse stands on either side of a real passage, 4 m wide under a round vault, through which the statue in the court is seen from the main gate (photographs, PHASE5A_FOUNDERS_STATUE.md)
    const pw = 2.0, gA = Math.max(lvl(0, f0 - 2), lvl(0, f1 + 2)), sy = gA + 2.9, hd = D.gate, mainBox = (x0, x1, y0_, y1_) => brick.box((x0 + x1) / 2, (y0_ + y1_) / 2, cz, x1 - x0, y1_ - y0_, dz, 0, bt); mainBox(-gW, -pw, -FOOT, hd); mainBox(pw, gW, -FOOT, hd); mainBox(-pw, pw, sy + pw + 0.05, hd);
    { const sh = new T.Shape(); sh.moveTo(-pw, 0); sh.lineTo(-pw, pw + 0.06); sh.lineTo(pw, pw + 0.06); sh.lineTo(pw, 0); sh.absarc(0, 0, pw, 0, Math.PI, false); const q = new T.ExtrudeGeometry(sh, { depth: dz, bevelEnabled: false, curveSegments: 20 }); uvScale(q, bt, bt); q.translate(0, sy, f0); X.brick.push(q.index ? q.toNonIndexed() : q); }
    const split = (y, h, out) => { const yb = y - h / 2, cut = yb < sy + pw + 0.95 ? 2.95 : 0, z0 = f0, z1 = f1; for (const e of [-1, 1]) { const x0 = cut, x1 = gW + out, w = x1 - x0; for (const [z, o] of [[z0, -1], [z1, 1]]) stone.box(e * (x0 + x1) / 2, y, z + o * out / 2, w, h, out + 0.02, 0, stt); stone.box(e * (gW + out / 2), y, cz, out + 0.02, h, dz, 0, stt); } };
    for (const y of [...fl.slice(1), D.end]) if (y > -FOOT && y < hd - 1) { split(y - 0.12, 0.26, 0.12); split(y + 0.42, 0.12, 0.07); } split(hd - 0.42, 0.62, 0.22); split(hd + 0.02, 0.22, 0.45); rects.push([-gW, gW, f0, f1]); passages.push([-pw + 0.12, pw - 0.12, f0 - 0.4, f1 + 0.4]);
    // inside: stone skirting, a band at the springing, ribs across the vault, flagged floor laid to the ground, an iron lantern
    for (const e of [-1, 1]) { stone.box(e * (pw - 0.04), gA + 0.2, cz, 0.12, 0.7, dz - 0.2, 0, stt); stone.box(e * (pw - 0.05), sy - 0.02, cz, 0.16, 0.2, dz - 0.2, 0, stt); } for (const u of [0.18, 0.5, 0.82]) { const z = f0 + dz * u; for (const e of [-1, 1]) stone.box(e * (pw - 0.06), gA + 1.5, z, 0.16, 2.9, 0.5, 0, stt); const rb = new T.Shape(); rb.absarc(0, 0, pw + 0.02, 0, Math.PI, false); rb.absarc(0, 0, pw - 0.16, Math.PI, 0, true); const q = new T.ExtrudeGeometry(rb, { depth: 0.5, bevelEnabled: false, curveSegments: 18 }); uvScale(q, stt, stt); q.translate(0, sy, z - 0.25); X.stone.push(q.index ? q.toNonIndexed() : q); }
    { const n = 8, za = f0 - 0.5, zb = f1 + 0.5; for (let k = 0; k < n; k++) { const a = za + (zb - za) * k / n, b_ = za + (zb - za) * (k + 1) / n, P = (x, z) => [x, lvl(x, z) + 0.07, z]; floor.quad(P(-pw, a), P(-pw, b_), P(pw, b_), P(pw, a), [0, a], [0, b_], [2 * pw, b_], [2 * pw, a]); } }
    lamps.push([0, sy + 0.75, cz]);
    for (const [z, nz] of [[f0, -1], [f1, 1]]) {
      const rot = faceRy(0, nz), zz = z + nz * 0.02;
      // archway through the block
      if (nz === sz) portal('gate', 0, z + nz * 0.1, 0, nz, gA, 3.9, sz < 0 ? 'North gate' : 'South gate', { depth: 1.5 });
      const ringOf = (r0, r1, d0, d1) => { const sh = new T.Shape(); sh.absarc(0, 0, r1, 0, Math.PI, false); sh.absarc(0, 0, r0, Math.PI, 0, true); const q = new T.ExtrudeGeometry(sh, { depth: d1 - d0, bevelEnabled: false, curveSegments: 28 }); uvScale(q, stt, stt); if (nz < 0) q.rotateY(Math.PI); q.translate(0, sy, z + nz * d0); X.stone.push(q.index ? q.toNonIndexed() : q); };
      ringOf(pw, 2.32, -0.5, 0.16); ringOf(2.3, 2.62, -0.1, 0.27); ringOf(2.6, 2.86, -0.1, 0.4); // arch in three orders with a hood
      stone.box(0, sy + 2.5, z + nz * 0.3, 0.52, 0.95, 0.66, 0, stt); stone.box(0, sy + 2.98, z + nz * 0.32, 0.7, 0.16, 0.76, 0, stt); { const m = new T.SphereGeometry(0.2, 12, 9); m.scale(0.9, 1.25, 0.8); m.translate(0, sy + 2.45, z + nz * 0.62); X.stone.push(m); } // keystone, carved with a head
      for (const e of [-1, 1]) { const px = e * 2.43; stone.box(px, gA + 1.3, z + nz * 0.08, 0.86, 3.2, 0.4, 0, stt); stone.box(px, gA + 0.12, z + nz * 0.14, 1.02, 0.55, 0.56, 0, stt); stone.box(px, sy - 0.28, z + nz * 0.14, 0.96, 0.42, 0.52, 0, stt); stone.box(px, sy - 0.03, z + nz * 0.16, 1.08, 0.14, 0.62, 0, stt); // pilasters with a carved strip of lozenges and rings
        for (let k = 0; k < 3; k++) { const y = gA + 0.72 + k * 0.72; const t = new T.TorusGeometry(0.2, 0.035, 6, 20); t.translate(px, y, z + nz * 0.29); X.stone.push(t); const d_ = new T.BoxGeometry(0.2, 0.2, 0.06); d_.rotateZ(Math.PI / 4); d_.translate(px, y + 0.36, z + nz * 0.29); X.stone.push(d_); } for (const w of [-0.34, 0.34]) stone.box(px + w, gA + 1.45, z + nz * 0.3, 0.06, 2.1, 0.06, 0, stt); }
      for (const x of [-5.45, 5.45]) { K.ground.add(x, fl[0] + 2.2, zz, rot); K.main.add(x, fl[1] + 2.0, zz, rot, { sx: 0.9, sy: 0.9, sz: 1 }); K.main.add(x, fl[2] + 1.9, zz, rot, { sx: 0.9, sy: 0.9, sz: 1 }); K.arch.add(x, fl[3] + 1.2, zz, rot, { sx: 0.9, sy: 0.75, sz: 1 }); K.top.add(x, D.end + 2.1, zz, rot, { sy: 0.8 }); }
      for (const x of [-1.05, 1.05]) { K.main.add(x, fl[2] + 2.3, zz, rot, { sx: 0.9, sy: 0.8, sz: 1 }); K.arch.add(x, fl[3] + 1.2, zz, rot, { sx: 0.9, sy: 0.75, sz: 1 }); K.top.add(x, D.end + 2.1, zz, rot, { sy: 0.8 }); }
      // four round turrets on each face, ribbed stone caps, balconies at the parapets
      for (const x of [-gW, -3.25, 3.25, gW]) {
        const r = Math.abs(x) > 5 ? 0.95 : 1.15, top = D.gateTurret, c = new T.CylinderGeometry(r, r, top + FOOT, 14, 1, true); uvScale(c, 2 * Math.PI * r * bt, (top + FOOT) * bt); c.translate(x, (top - FOOT) / 2, z); X.brick.push(c);
        for (const y of [...fl.slice(1), D.end - 0.3, D.end + 1.0, D.gate - 0.3, D.gate + 1.0, top - 1.6, top - 0.2]) { const q = new T.CylinderGeometry(r + 0.18, r + 0.14, 0.26, 14); q.translate(x, y, z); X.stone.push(q); }
        const cap = lathe([[r + 0.2, 0], [r + 0.15, 0.4], [r * 0.85, 0.95], [r * 0.45, 1.35], [0.16, 1.55], [0.2, 1.8], [0.08, 2.1], [0, 2.5]], 14); cap.translate(x, top, z); X.stone.push(cap);
        if (r > 1) for (const y of [fl[1] + 1.6, fl[2] + 1.8, fl[3] + 1.2]) K.top.add(x, y, z + nz * (r + 0.02), rot, { sx: 0.55, sy: 1.1, sz: 1 });
      }
      for (const [p, q] of [[-gW + 1, -4.4], [-2.1, 2.1], [4.4, gW - 1]]) { balustrade(p, z + nz * 0.35, q, z + nz * 0.35, D.end + 0.1); balustrade(p, z + nz * 0.3, q, z + nz * 0.3, D.gate + 0.1); }
      // stone aedicule in front of the tower
      stone.box(0, D.gate + 2.1, z - nz * 0.6, 3.2, 4.2, 1.2, 0, stt); K.main.add(0, D.gate + 2.1, z + nz * 0.02, rot); stone.box(0, D.gate + 4.5, z - nz * 0.6, 3.8, 0.5, 1.5, 0, stt); for (let k = 0; k < 6; k++) stone.box(0, D.gate + 4.95 + k * 0.38, z - nz * 0.6, 3.0 * (1 - k / 6) + 0.2, 0.38, 1.0, 0, stt); K.fin.add(0, D.gate + 7.1, z - nz * 0.6, 0, { s: 0.6 });
    }
    for (const x of [-5.9, 5.9]) K.chim.add(x, D.gate - 0.2, cz, Math.PI / 2, { sy: 3.0 / chimH });
    // the tower
    const tw = 3.6, t0 = D.gate, t1 = D.tower, stage = t1 - 5.4;
    brick.box(0, (t0 + t1) / 2, cz, tw * 2, t1 - t0, tw * 2, 0, bt); band(-tw, tw, cz - tw, cz + tw, stage - 0.3, 0.7, 0.35); band(-tw, tw, cz - tw, cz + tw, t1 - 0.3, 0.7, 0.4); band(-tw, tw, cz - tw, cz + tw, t1 + 0.1, 0.25, 0.6);
    for (const [sx, s2] of cs) { // stepped corner buttresses with pinnacles
      const px = sx * (tw + 0.35), pz = cz + s2 * (tw + 0.35); for (const [w, y0_, y1_] of [[1.8, t0, stage + 0.8], [1.35, stage + 0.8, t1 - 1.0], [0.9, t1 - 1.0, t1 + 1.6]]) { stone.box(px, (y0_ + y1_) / 2, pz, w, y1_ - y0_, w, 0, stt); stone.box(px, y1_, pz, w + 0.35, 0.28, w + 0.35, 0, stt); }
      for (let y = t0 + 1; y < stage; y += 1.1) stone.box(px, y, pz, 1.92, 0.5, 1.92, 0, stt); K.fin.add(px, t1 + 1.7, pz, 0, { s: 0.95 }); K.fin.add(px + sx * 0.85, stage + 0.9, pz + s2 * 0.85, 0, { s: 0.75 });
    }
    for (const [nx, nz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
      const px = nx * tw, pz = cz + nz * tw, rot = faceRy(nx, nz), tx = -nz, tz = nx;
      if (sz < 0) { // clock in a stone frame with a gilt square surround
        const cy = (stage + t1) / 2 + 0.2; const fr = new T.BoxGeometry(4.0, 4.0, 0.2); fr.rotateY(rot); fr.translate(px + nx * 0.1, cy, pz + nz * 0.1); X.stone.push(fr); const c = new T.Mesh(new T.CircleGeometry(1.75, 36), clockMat); c.position.set(px + nx * 0.24, cy, pz + nz * 0.24); c.rotation.y = rot; g.add(c); const ring = new T.TorusGeometry(1.85, 0.12, 6, 32); ring.rotateY(rot); ring.translate(px + nx * 0.22, cy, pz + nz * 0.22); X.gold.push(ring);
      } else for (const o of [-1.35, 1.35]) { // paired louvred openings
        const cy = stage + 2.1; stone.box(px + nx * 0.06 + tx * o, cy + 0.4, pz + nz * 0.06 + tz * o, nx ? 0.24 : 2.1, 4.2, nx ? 2.1 : 0.24, 0, stt); dark.box(px + nx * 0.14 + tx * o, cy + 0.3, pz + nz * 0.14 + tz * o, nx ? 0.14 : 1.45, 3.5, nx ? 1.45 : 0.14); for (let k = 0; k < 7; k++) stone.box(px + nx * 0.2 + tx * o, cy - 1.2 + k * 0.5, pz + nz * 0.2 + tz * o, nx ? 0.08 : 1.45, 0.12, nx ? 1.45 : 0.08, 0, stt);
      }
      balustrade(px + nx * 0.4 - tx * 2.4, pz + nz * 0.4 - tz * 2.4, px + nx * 0.4 + tx * 2.4, pz + nz * 0.4 + tz * 2.4, stage + 0.15); balustrade(px + nx * 0.3 - tx * 2.9, pz + nz * 0.3 - tz * 2.9, px + nx * 0.3 + tx * 2.9, pz + nz * 0.3 + tz * 2.9, t1 + 0.3);
    }
    // the open stone crown: eight flying ribs carrying a small dome
    const ch = D.crown - t1 - 3.4;
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, R0 = i % 2 ? tw * 1.32 : tw * 0.98; for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7, r = R0 - (R0 - 1.2) * u, y = t1 + 0.5 + Math.sin(u * Math.PI / 2) * ch * 0.82; stone.box(Math.sin(t) * r, y, cz + Math.cos(t) * r, 0.62, ch * 0.34, 0.75, t, stt); } K.fin.add(Math.sin(t) * R0 * 0.72, t1 + ch * 0.72, cz + Math.cos(t) * R0 * 0.72, 0, { s: 0.85 }); }
    const drum = new T.CylinderGeometry(1.35, 1.5, 1.6, 8); drum.translate(0, t1 + ch * 0.95, cz); X.stone.push(drum); const dm = lathe([[1.75, 0], [1.75, 0.3], [1.5, 1.0], [0.85, 1.7], [0.25, 2.1], [0.3, 2.4], [0.1, 2.9], [0, 3.4]], 12); dm.translate(0, t1 + ch * 0.95 + 0.8, cz); X.stone.push(dm);
  }

  // ================= the low range between the courts: glazed cloister, pedimented windows, octagonal lantern tower
  {
    block(-xP, xP, mc - mh, mc + mh, D.mid, { strings: [] });
    for (const sx of [1, -1]) pitched(...(sx > 0 ? [5.6, xP] : [-xP, -5.6]), mc - mh + 0.8, mc + mh - 0.8, D.mid + 0.1, D.midRidge, true, sx > 0 ? 5 : 0, sx > 0 ? 0 : 5);
    for (const sz of [-1, 1]) {
      const z = mc + sz * mh, rot = faceRy(0, sz), dk = D.deck[sz < 0 ? 0 : 1], zf = z + sz * 3.1, gy = lvl(20, zf + sz * 1.5), oz = z - sz * 1.6;
      for (const sx of [1, -1]) {
        const x0 = 7.6, x1 = xP - 2.2, n = 6, st = (x1 - x0) / n, xm = sx * (x0 + x1) / 2, bay = (x1 - x0) / 12;
        rects.push([Math.min(sx * x0, sx * x1), Math.max(sx * x0, sx * x1), Math.min(z, zf), Math.max(z, zf)]);
        stone.box(xm, dk - 0.42, (z + zf) / 2, x1 - x0 + 0.5, 0.75, 3.5, 0, stt); balustrade(sx * x0, zf, sx * x1, zf, dk - 0.05, { balls: 1 });
        if (sz < 0) { // north side: glazed cloister on a stone basement
          const b1 = gy + 1.5; stone.box(xm, (b1 + gy - 1) / 2, (z + zf) / 2, x1 - x0, b1 - gy + 1, 3.0, 0, stt); const gl = new T.BoxGeometry(x1 - x0, dk - 0.8 - b1, 2.7); gl.translate(xm, (dk - 0.8 + b1) / 2, (z + zf) / 2 - sz * 0.1); glazed.push(gl);
          for (let i = 0; i <= 12; i++) { const x = sx * (x0 + i * bay); K.col.add(x, b1, zf, 0, { sx: 0.9, sy: (dk - 0.8 - b1) / 4, sz: 0.9 }); if (i < 12) { const c = x + sx * bay / 2; stone.box(c, b1 + 0.4, zf - sz * 0.12, bay, 0.8, 0.08, 0, stt); for (const e of [-0.33, 0, 0.33]) K.pil.add(c + e * 1.7, b1 + 0.8, zf - sz * 0.2, rot, { sx: 0.18, sy: dk - 1.6 - b1, sz: 1 }); dark.box(c, gy + 0.85, zf + sz * 0.0, 1.5, 0.8, 0.12); } }
        } else for (let i = 0; i <= 12; i++) K.col.add(sx * (x0 + i * bay), gy, zf - sz * 0.2, 0, { sx: 1, sy: (dk - 0.8 - gy) / 4, sz: 1 }); // south side: open colonnade under the terrace
        const wh = sz < 0 ? 0.72 : 1, wy = dk + (sz < 0 ? 1.85 : 3.2);
        for (let i = 0; i < n; i++) { const x = sx * (x0 + (i + 0.5) * st), py = wy + 1.6 * wh + 0.45; K.ped.add(x, wy, z + sz * 0.02, rot, { sx: 1, sy: wh, sz: 1 }); stone.box(x, py, z + sz * 0.2, 2.9, 0.22, 0.5, 0, stt); if (i % 2) for (let k = 0; k < 4; k++) stone.box(x, py + 0.2 + k * 0.16, z + sz * 0.15, 2.6 * (1 - k / 4) + 0.2, 0.16, 0.35, 0, stt); else for (let k = 0; k < 7; k++) { const t = Math.PI * k / 6; stone.box(x + Math.cos(t) * 1.3, py + 0.15 + Math.sin(t) * 0.5, z + sz * 0.15, 0.55, 0.2, 0.35, 0, stt); } }
        for (let i = 0; i <= n; i++) K.pil.add(sx * (x0 + i * st), dk + 0.1, z + sz * 0.02, rot, { sx: 1.7, sy: D.mid - dk - 0.7, sz: 2.4 });
        balustrade(sx * 6.4, z + sz * 0.35, sx * x1, z + sz * 0.35, D.mid + 0.1, { balls: 1 });
        // steps up from the court beside the centre
        const up = (sz < 0 ? gy + 1.5 : dk) - gy, N = sz < 0 ? 11 : Math.round(up / 0.16), run = N * 0.31 + (N > 14 ? 1.3 : 0), depth = Math.abs(zf - z) - 0.05; flights.push({ id: 'court', kind: 'court', place: "Founder's Building, " + (sz < 0 ? 'North' : 'South') + ' Quadrangle', pts: [toScene(sx * 6.0, zf + sz * run), toScene(sx * 6.0, z + sz * 0.05)], foot: y0 + gy, top: y0 + gy + up, count: N, w: 2.5, style: 'founders', rails: 'none', topDepth: depth, fixed: true, evidence: 'Photographs of the North Quadrangle: two broad flights of about eleven dark steps between raked stone walls' + (sz < 0 ? '' : '; the South Quadrangle follows the same design') }); feet.push([sz, sx, zf + sz * run]); portal('door', sx * 6.0, z + sz * 0.05, 0, sz, gy + up + 0.01, 1.3, (sz < 0 ? 'North' : 'South') + ' Quadrangle, head of the court stairs', { court: true }); rects.push([sx * 6.0 - 1.5, sx * 6.0 + 1.5, Math.min(z, zf + sz * run), Math.max(z, zf + sz * run)]);
      }
      // splayed centrepiece on each court front
      const R_ = 5.2, oc = new T.CylinderGeometry(R_, R_, D.mid + 0.6 + FOOT, 8, 1, true); oc.rotateY(Math.PI / 8); uvScale(oc, 2 * Math.PI * R_ * bt, (D.mid + FOOT) * bt); oc.translate(0, (D.mid + 0.6 - FOOT) / 2, oz); X.brick.push(oc);
      for (const y of [dk - 0.2, D.mid - 0.4, D.mid + 0.55]) { const r = new T.CylinderGeometry(R_ + 0.35, R_ + 0.25, 0.5, 8); r.rotateY(Math.PI / 8); r.translate(0, y, oz); X.stone.push(r); }
      const fz = oz + sz * R_ * Math.cos(Math.PI / 8); dark.box(0, dk + 1.25, fz + sz * 0.03, 1.6, 2.5, 0.08); K.bull.add(0, dk + 3.35, fz + sz * 0.02, rot, { sx: 1.2, sy: 0.9, sz: 1 });
      stone.box(0, dk - 0.42, fz + sz * 1.5, 5.4, 0.7, 3.0, 0, stt); balustrade(-2.7, fz + sz * 2.9, 2.7, fz + sz * 2.9, dk - 0.05); for (const x of [-2.4, -0.9, 0.9, 2.4]) K.col.add(x, gy, fz + sz * 2.8, 0, { sx: 1, sy: (dk - 0.8 - gy) / 4, sz: 1 });
      rects.push([-3, 3, Math.min(z, fz + sz * 3), Math.max(z, fz + sz * 3)]);
    }
    // the lantern tower
    const cyl = (r0, r1, h, y, list, open = false) => { const c = new T.CylinderGeometry(r0, r1, h, 8, 1, open); c.rotateY(Math.PI / 8); c.translate(0, y + h / 2, mc); list.push(c); return c; };
    const H = D.lantern, b0 = D.mid + 0.8, d1 = b0 + (H - b0) * 0.42, d2 = b0 + (H - b0) * 0.72, R = 4.5;
    uvScale(cyl(R, R, d1 - b0, b0, X.brick, true), 2 * Math.PI * R * bt, (d1 - b0) * bt); cyl(R + 0.7, R + 0.3, 0.6, d1 - 0.5, X.stone); cyl(R + 0.35, R + 0.5, 0.7, b0 - 0.2, X.stone);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, m = a + Math.PI / 8, rm = R * Math.cos(Math.PI / 8); K.tall.add(Math.sin(a) * (rm + 0.02), b0 + (d1 - b0) * 0.5, mc + Math.cos(a) * (rm + 0.02), a, { sx: 0.95, sy: (d1 - b0) / 7.4, sz: 1 });
      stone.box(Math.sin(m) * R, (b0 + d1) / 2, mc + Math.cos(m) * R, 0.75, d1 - b0, 0.75, m, stt); // columns at the angles
      // open stage: a pier at each angle, and a scrolled rib curving in to carry the cupola
      stone.box(Math.sin(m) * (R - 0.5), (d1 + d2) / 2, mc + Math.cos(m) * (R - 0.5), 0.8, d2 - d1, 1.1, m, stt); const N = 6; for (let k = 0; k < N; k++) { const u = (k + 0.5) / N, r = (R - 0.6) * (1 - u) + 1.3 * u; stone.box(Math.sin(m) * r, d2 - 0.4 + Math.sin(u * Math.PI / 2) * (H - d2) * 0.3, mc + Math.cos(m) * r, 0.55, 1.3, 0.95, m, stt); }
      K.ball.add(Math.sin(m) * (R - 0.2), d2, mc + Math.cos(m) * (R - 0.2), 0, { s: 1.1 }); const e0 = [Math.sin(m) * (R + 0.35), mc + Math.cos(m) * (R + 0.35)], e1 = [Math.sin(m + Math.PI / 4) * (R + 0.35), mc + Math.cos(m + Math.PI / 4) * (R + 0.35)]; balustrade(e0[0], e0[1], e1[0], e1[1], d1 + 0.1);
    }
    const y3 = d2 + (H - d2) * 0.28; cyl(1.9, 2.4, 0.5, y3, X.stone); cyl(1.35, 1.45, (H - d2) * 0.28, y3 + 0.4, X.stone); const top = lathe([[1.75, 0], [1.7, 0.25], [1.35, 0.9], [0.6, 1.5], [0.3, 1.7], [0.38, 2.0], [0.12, 2.6], [0, 3.0]], 12); top.scale(1, (H - y3 - 0.4 - (H - d2) * 0.28) / 3, 1); top.translate(0, y3 + 0.4 + (H - d2) * 0.28, mc); X.stone.push(top);
  }

  // ================= statues, each on its own courtyard level
  const put = (geo, x, y, z) => { geo.translate(x, y, z); X.marble.push(geo); };
  { // Queen Victoria standing beside a draped chair (NHLE 1189442): one square plinth with a baluster at each corner
    const q = buildQueen(); q.position.set(0, court[0] - y0 + 0.1, -QC); q.rotation.y = Math.PI; g.add(q); // facing the gate; the plinth is centred on the listed grid reference (NHLE 1189442)
  }
  { // Thomas Holloway standing, Jane Holloway seated; plinth with a muse at each corner (NHLE 1028947)
    const h = buildHolloways(statueStone); h.position.set(0, court[1] - y0 + 0.02, QC); h.rotation.y = Math.PI; g.add(h);
  }

  // ================= assemble
  const add = (geo, m, name, cast = true) => { const mesh = new T.Mesh(geo, m); mesh.name = 'founders:' + name; mesh.castShadow = cast; mesh.receiveShadow = true; g.add(mesh); return mesh; };
  add(brick.geometry(), M.brick, 'brick'); add(stone.geometry(), M.stone, 'stone'); add(roof.geometry(), M.roof, 'roof'); add(dark.geometry(), M.dark, 'openings', false); if (archways.length) add(mergeStd(archways), M.dark, 'archways', false); add(floor.geometry(), MT.std('f:flags', { tex: MT.slabs('passage', { base: '#8f887a', tile: 2.4, slab: 0.6, size: 256 }), rough: 0.92, envI: 0.2 }), 'passage floor', false); add(mergeStd(glazed), M.glass, 'cloister glass', false);
  for (const [l, m, n] of [[X.brick, M.brick, 'curved-brick'], [X.stone, M.stone, 'curved-stone'], [X.roof, M.roof, 'cones-domes'], [X.lead, M.lead, 'lead'], [X.gold, M.gold, 'vanes'], [X.marble, M.marble, 'statues']]) if (l.length) add(mergeStd(l), m, n);
  // windows that would be below the ground on the high side are left out
  for (const k of ['ground', 'main', 'arch', 'top', 'small']) K[k].list = K[k].list.filter(o => o.y > 3.4 || lvl(o.x + Math.sin(o.ry) * 0.8, o.z + Math.cos(o.ry) * 0.8) < o.y - 0.75);
  for (const k of Object.values(K)) k.build(g, M);
  // small repeated parts are only drawn when the camera is near enough to see them
  const centre = new T.Vector3(...[F.centre[0], y0, F.centre[1]]), fine = [], mid_ = [];
  for (const o of g.children) if (o.isInstancedMesh) { if (/baluster|finial|bullseye2|:paint|pilaster|urn/.test(o.name)) fine.push(o); else if (/column|lucarne/.test(o.name)) mid_.push(o); }
  // the balusters: thousands of small turned posts. Those more than 75 m from the eye are drawn with a tenth of the triangles; at that distance one is about four pixels wide
  const bal = g.children.find(o => o.isInstancedMesh && /baluster/.test(o.name)), far_ = bal && new T.InstancedMesh(balusterFar(), bal.material, bal.count), balM = bal && bal.instanceMatrix.array.slice(), balP = new T.Vector3(1e9, 0, 0);
  if (bal) { far_.name = bal.name + ':far'; far_.castShadow = false; far_.receiveShadow = true; far_.frustumCulled = false; far_.count = 0; far_.userData = bal.userData; g.add(far_); fine.push(far_); }
  const sortBal = cam => { if (balP.distanceToSquared(cam) < 25) return; balP.copy(cam); g.updateMatrixWorld(); const q = g.worldToLocal(balP.clone()), A = bal.instanceMatrix.array, B = far_.instanceMatrix.array, n = balM.length / 16; let a = 0, b = 0; for (let i = 0; i < n; i++) { const o = i * 16, dx = balM[o + 12] - q.x, dy = balM[o + 13] - q.y, dz = balM[o + 14] - q.z, near = dx * dx + dy * dy + dz * dz < 5625, D = near ? A : B, t = (near ? a++ : b++) * 16; for (let k = 0; k < 16; k++) D[t + k] = balM[o + k]; } bal.count = a; far_.count = b; bal.instanceMatrix.needsUpdate = far_.instanceMatrix.needsUpdate = true; };
  const update = cam => { if (bal) sortBal(cam); const d = Math.hypot(cam.x - centre.x, cam.z - centre.z); for (const o of fine) o.visible = d < 330; for (const o of mid_) o.visible = d < 620; };

  // courtyard ground: grass quarters, pale paths with red bands and a circle round each statue (as photographed)
  const quadGround = new T.Group(); quadGround.name = 'founders:courtyards'; g.add(quadGround);
  const lawnM = MT.std('f:lawn', { tex: MT.grass('quad', { base: '#4a5c30', tile: 3, dry: 0.2 }), rough: 0.95, envI: 0.2 }), pathM = MT.std('f:path', { tex: MT.concrete('quadpath', { base: '#8f8b82', tile: 3 }), rough: 0.95 }), redM = MT.std('f:pathred', { color: '#7a3528', rough: 0.95 });
  for (const sz of [-1, 1]) {
    const zc = sz * QC, za = zc - 17, zb = zc + 17, ya = lvl(14, za), yb = lvl(14, zb), Y = z => ya + (yb - ya) * (z - za) / (zb - za) + 0.07, w = WQ, d = Q - 0.6, ps = new Soup(), ls = new Soup(), rs = new Soup(), sl = Math.atan2(ya - yb, zb - za);
    const q = (s, x0, x1, z0, z1, up) => s.quad([x0, Y(z0) + up, z0], [x0, Y(z1) + up, z1], [x1, Y(z1) + up, z1], [x1, Y(z0) + up, z0], [x0 / 3, z0 / 3], [x0 / 3, z1 / 3], [x1 / 3, z1 / 3], [x1 / 3, z0 / 3]);
    q(ps, -w / 2, w / 2, zc - d / 2, zc + d / 2, 0); const ex = w / 2 - 2.2, ez = d / 2 - 4, px = 2.4, pz = 1.6;
    for (const [a, b] of cs) q(ls, a > 0 ? px : -ex, a > 0 ? ex : -px, zc + (b > 0 ? pz : -ez), zc + (b > 0 ? ez : -pz), 0.05);
    for (const [Z, X, f] of feet) if (Z === sz) { const a = [f - sz * 0.6, f + sz * 1.3].sort((m, n) => m - n); q(ps, X > 0 ? px - 0.05 : -7.9, X > 0 ? 7.9 : -px + 0.05, a[0], a[1], 0.055); } // paving from the foot of the court stairs to the middle path (inferred)
    for (const e of [-1.9, -0.65, 0.65, 1.9]) q(rs, e - 0.22, e + 0.22, zc - d / 2 + 4, zc + d / 2 - 4, 0.03);
    const disc = (r0, r1, m, up) => { const c = new T.Mesh(r0 ? new T.RingGeometry(r0, r1, 40) : new T.CircleGeometry(r1, 40), m); c.rotation.x = -Math.PI / 2 + sl; c.position.set(0, Y(zc) + up, zc); c.receiveShadow = true; quadGround.add(c); };
    disc(0, 7.2, pathM, 0.08); disc(6.2, 6.7, redM, 0.1); disc(4.4, 4.8, redM, 0.1);
    for (const [s, m] of [[ps, pathM], [ls, lawnM], [rs, redM]]) { const o = new T.Mesh(s.geometry(), m); o.receiveShadow = true; quadGround.add(o); }
  }

  // ---- outputs in scene coordinates
  const rectToScene = ([x0, x1, z0, z1]) => [toScene(x0, z0), toScene(x1, z0), toScene(x1, z1), toScene(x0, z1)];
  for (const [a, b] of cs) rects.push([a * HW - 2.4, a * HW + 2.4, b * HL - 2.4, b * HL + 2.4]);
  const blockers = rects.map(rectToScene), outline = rectToScene([-HW - 2.5, HW + 2.5, -HL - 2.75, HL + 2.75]), quads = [-1, 1].map(sz => rectToScene([-qx, qx, sz * QC - Q / 2, sz * QC + Q / 2]));
  const features = { entrance: toScene(0, -HL - 4), clockTower: toScene(0, -HL + 6.5), northQuad: toScene(0, -QC), southQuad: toScene(0, QC), lanternTower: toScene(0, 0), chapel: toScene(21, 0), gallery: toScene(-21, 0), diningHall: toScene(0, 5), dragonTower: toScene(0, HL - 7), foundersSquareFront: toScene(HW + 2, 0), southFront: toScene(0, HL + 4) };
  g.updateMatrixWorld(true);
  return { group: g, blockers, passages: passages.map(rectToScene), outline, quads, features, portals, planes, flights, lamps: lamps.map(([x, y, z]) => { const p = toScene(x, z); return [p[0], y0 + y, p[1]]; }), queen: (([x, z]) => [x, court[0], z, dirOut(0, -1)])(toScene(0, -QC)), toScene, update, y0, court, H: D.wing, dims: D };
}

// RHUL Campus Drive: entry point. Builds the scene from rhul/data/campus.json and runs the app loop.
import { PREP } from './crowd.js';
import { dataFile, T, clamp, distToSegment, nextFrame, ringCentroid, pointInPoly, ringArea, flatten } from './util.js';
import * as MT from './materials.js';
import { makeLandcover, buildGround, buildKerbs, buildIronwork, buildMarkings, buildPonds, CLS } from './ground.js';
import { buildFounders } from './founders.js';
import { buildBuildings, ARCH } from './buildings.js';
import { buildFurniture, buildEntrance, buildExtras } from './landscape.js';
import { buildTrees, campusTrees } from './trees.js';
import { buildSky, TIMES } from './sky.js';
import { Pipeline, Mirror, WallMirror, LEVELS, PROFILES } from './render.js';
import { buildDetail } from './detail.js';
import { buildEntrances } from './entrances.js';
import { buildStairs } from './stairs.js';
import { buildEnvironment } from './environment.js';
import { Grid } from './collision.js';
import { Terrain } from './terrain.js';
import { buildCar, Driver } from './vehicle.js';
import { CameraRig, MODES, MODE_LABEL } from './cameras.js';
import { Underpass } from './underpass.js';
import { Square } from './square.js';
import { buildWildlife } from './wildlife.js';
import { buildLibrary } from './library.js';
import { buildBear } from './bear.js';
import { buildTraffic, buildWalkers } from './traffic.js';
import { buildFleet } from './fleet.js';
import { buildStudents } from './students.js';
import { buildJunction } from './junction.js';
import { buildFootball } from './football.js';
import { buildTennis } from './tennis.js';
import { buildGridiron } from './gridiron.js';
import { buildOnlookers } from './onlookers.js';
import { Router } from './router.js';
import { Tour } from './tour.js';
import { CampusMap } from './map.js';
import { ENTRIES, SRC, CONF_LABEL } from './info.js';

const $ = id => document.getElementById(id);
const isPhone = matchMedia('(max-width: 760px)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = new URL('../', import.meta.url).href; // rhul/

function progress(label, f) { performance.mark('rhul:' + label); const el = $('loadingBar'); if (el) el.style.width = Math.round(f * 100) + '%'; const t = $('loadingText'); if (t) t.textContent = label; }
// The land-cover image is read back pixel by pixel, so it must not taint the canvas. Some hosts (for example preview
// services) redirect images to another origin; fetching the bytes and decoding them from a local blob URL keeps the
// image same-origin wherever it is served from.
async function loadImage(src) {
  const r = await dataFile(BASE, src);
  const url = URL.createObjectURL(await r.blob());
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(url); res(i); }; i.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not decode ' + src)); }; i.src = url; });
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function main() {
  progress('Loading campus data…', 0.03);
  let data, img, terrain, env, doorCfg;
  try {
    [data, img, terrain, env, doorCfg] = await Promise.all([dataFile(BASE, 'campus.json').then(r => r.json()), loadImage('landcover.png'), Terrain.load(BASE), dataFile(BASE, 'environment.json').then(r => r.json()), dataFile(BASE, 'entrances.json').then(r => r.json())]); data.doors = doorCfg.doors; data.signs = doorCfg.signs;
  } catch (e) { fail('The campus data could not be loaded (' + e.message + '). Please reload the page.'); return; }

  const square = env.square ? new Square(env.square, terrain) : null; // before anything is stood on the ground

  // Phase 4B (environment.json): access register entries replace or join the ones in campus.json
  data.access = (data.access || []).filter(a => !env.access.some(b => b.id === a.id)).concat(env.access);

  // ---------------------------------------------------------------- renderer and scene
  const canvas = $('scene');
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: isPhone, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]capture/.test(location.search) }); }
  catch (e) { document.body.classList.add('no-webgl'); fail('Your browser could not start WebGL, which this 3D campus needs.'); return; }
  const maxPR = Math.min(devicePixelRatio || 1, 2);
  let pr = isPhone ? Math.min(maxPR, 1.5) : maxPR;
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; 
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  MT.setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(isPhone ? 62 : 50, innerWidth / innerHeight, 0.3, 4000);

  // ---------------------------------------------------------------- sky, sun and environment (sky.js)
  const sky = buildSky(renderer, scene, { phone: isPhone }), sun = sky.sun, sunDir = sky.sunDir; sky.set('day');
  const SH = isPhone ? 1024 : 2048, SHR = isPhone ? 60 : 95;
  sun.shadow.mapSize.set(SH, SH); Object.assign(sun.shadow.camera, { left: -SHR, right: SHR, top: SHR, bottom: -SHR, near: 1, far: 700 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;

  // ---------------------------------------------------------------- campus
  progress('Laying out the grounds…', 0.12); await nextFrame();
  const lc = makeLandcover(data, img);
  const under = env.underpass ? new Underpass(env.underpass, terrain) : null; // before the ground is drawn: it leaves out the cells over the path
  if (square) square.attach();
  const ground = buildGround(data, lc, terrain, env); scene.add(ground.group); if (under) { let gm = null; ground.group.traverse(o => { if (o.name === 'terrain:near') gm = gm || o.material; }); scene.add(under.build(gm)); ground.near = gm; }
  scene.add(buildKerbs(data, terrain, env)); if (!isPhone) scene.add(buildIronwork(data, terrain, lc)); const markings = buildMarkings(data, terrain, env); scene.add(markings);
  const nearby = () => { for (const [o, x, z, d] of markings.userData.near || []) o.visible = Math.hypot(camera.position.x - x, camera.position.y - terrain.surface(x, z), camera.position.z - z) < d; };
  const ponds = buildPonds(data, terrain); scene.add(ponds);
  progress("Building Founder's Building…", 0.25); await nextFrame();
  const founders = buildFounders(data, terrain); founders.features.foundersSquare = founders.toScene(data.founders.dims.W / 2 + 24, 0); scene.add(founders.group);
  progress('Building the campus…', 0.45); await nextFrame();
  const blds = buildBuildings(data, founders, terrain, { phone: isPhone }); scene.add(blds.group);
  progress('Hanging the doors…', 0.55); await nextFrame();
  const stairs = buildStairs(terrain, { data, lc, phone: isPhone });
  const entrances = buildEntrances(doorCfg, { data, terrain, lc, founders, list: blds.list, stairs, phone: isPhone }); scene.add(entrances.group); const library = buildLibrary(data, entrances, terrain, { stairs, phone: isPhone }); if (library) { scene.add(library.group); sky.onChange(n => library.setNight(n)); } sky.onChange(n => entrances.setNight(n));
  progress('Planting trees…', 0.6); await nextFrame();
  const trees = buildTrees(data, env, lc, founders, terrain, { phone: isPhone }); scene.add(trees.group);
  progress('Street furniture…', 0.72); await nextFrame();
  const furniture = buildFurniture(data, lc, founders, terrain); scene.add(furniture);
  const entrance = buildEntrance(data, lc, terrain); scene.add(entrance.group);
  const extras = buildExtras(data, terrain); scene.add(extras);
  progress('Beds, walls and neighbours…', 0.76); await nextFrame();
  const surroundings = buildEnvironment(env, data, lc, founders, terrain, { phone: isPhone, stairs }); scene.add(surroundings.group); if (square) scene.add(square.build(ground.near, stairs, isPhone)); for (const f of founders.flights) stairs.flight(f); scene.add(stairs.finish());
  sky.onChange(n => surroundings.setNight(n)); const bear = env.colossus ? await buildBear(BASE, env.colossus, terrain).catch(e => { console.warn('bear', e); return null; }) : null; if (bear) scene.add(bear.group);

  // ---------------------------------------------------------------- rendering pipeline (render.js) and ground cover near the camera (detail.js)
  const look = new Pipeline(renderer, scene, sky, { phone: isPhone }); scene.updateMatrixWorld(true);
  const T4 = env.tennis, detail = isPhone ? null : buildDetail(lc, terrain, founders, env, (x, z) => (under && under.near(x, z, 0.8)) || (env.colossus && (Math.hypot(x - env.colossus.x, z - env.colossus.z) < 2.9 || (Math.abs(z - env.colossus.z) < 1.6 && x > env.colossus.x && x < env.colossus.x + 5))) || pointInPoly(x, z, founders.outline) || pointInPoly(x, z, T4) || (env.pitches.artificial || []).concat(env.pitches.courts || []).some(p => pointInPoly(x, z, p)) || env.beds.some(b => pointInPoly(x, z, b.p)) || (env.football || []).concat(env.american_football ? [{ ...env.american_football, L: 118, W: 57 }] : []).some(f => { const dx = x - f.c[0], dz = z - f.c[1]; return Math.abs(dx * f.u[0] + dz * f.u[1]) < f.L / 2 + 3 && Math.abs(-dx * f.u[1] + dz * f.u[0]) < f.W / 2 + 2; }) || (env.car_park9 ? env.car_park9.strips : []).some(p => pointInPoly(x, z, p)) || (data.ponds || []).some(p => Math.hypot(x - p.o[0][0], z - p.o[0][1]) < 60 && pointInPoly(x, z, p.o)) || env.service_roads.some(r => r.p.some((q, i) => i && distToSegment(x, z, ...r.p[i - 1], ...q) < r.w / 2)));
  if (detail) scene.add(detail.group);
  if (look.ok && !isPhone) ponds.children.forEach(m => look.mirrors.push(new Mirror(m, m.userData.level, sky, [detail.group, surroundings.group, furniture], { lo: trees.simple, clear: (p, x, y, z) => grid.rayHeight(p.x, p.y, p.z, x, y + 0.6, z, 2) > 0.93 })));
  if (look.ok && !isPhone) { // the glass of the nearest large front: glazed façades, Founder's long fronts and wide glazed entrances
    const wide = entrances.doors.filter(d => !d.gate && d.look.w + (d.look.side || 0) * 1.4 >= 3 && d.building !== 'B25').map(d => { const o = d.F.at(0, (d.look.porch || 0) + 0.1), W = 5; return { x: o[0] - d.F.r[0] * W / 2, z: o[1] - d.F.r[1] * W / 2, ux: d.F.r[0], uz: d.F.r[1], nx: d.nx, nz: d.nz, d: o[0] * d.nx + o[1] * d.nz, L: W, y0: d.y, y1: d.y + 3, name: d.building + ' entrance' }; });
    const fine = []; founders.group.traverse(o => { if (o.isInstancedMesh && /baluster|urn|finial|bullseye|column/.test(o.name)) fine.push(o); });
    look.mirrors.push(new WallMirror([...blds.trim.planes, ...founders.planes, ...wide, ...(library ? [library.plane] : [])], [detail.group, blds.trim.group, furniture, ...fine], { lo: trees.simple, clear: (p, w) => [0.2, 0.5, 0.8].some(t => { const x = w.x + w.ux * w.L * t + w.nx * 0.8, z = w.z + w.uz * w.L * t + w.nz * 0.8; return grid.rayHeight(p.x, p.y, p.z, x, (w.y0 + w.y1) / 2, z, 1) > 0.9; }) }));
  }
  look.setLevel(isPhone ? 'off' : coarse ? 'light' : 'full');

  // ---------------------------------------------------------------- map items (shared by the map, picking, search and the info panel)
  const entryByRef = {}; ENTRIES.forEach(e => { if (e.ref.building) entryByRef[e.ref.building] = e; });
  const items = [];
  const catOf = b => entryByRef[b.id] ? entryByRef[b.id].category : /hall|gowar|reid|runnymede|court|highfield|penrose|^ge$|wett_/.test(b.arch) ? 'residential' : ['academic', 'residential', 'social'].includes(b.data.map_class) ? b.data.map_class : 'unknown';
  items.push({ key: 'B25', kind: 'founders', rings: [founders.outline, ...founders.quads.map(q => q.slice().reverse())], category: 'historic', entry: ENTRIES.find(e => e.id === 'founders'), height: 30, y0: founders.y0, centre: founders.features.lanternTower, label: "Founder's Building" });
  const labelled = new Set(); // halls made of several blocks get one label
  for (const b of blds.list) {
    const e = entryByRef[b.id];
    items.push({ key: b.id, kind: 'building', rings: [b.ring, ...b.holes], category: catOf(b), entry: e || null, height: b.height, y0: b.y0, base: b.base, centre: b.centre, b, label: e ? (e.conf === 'candidate' ? e.name + '?' : e.name.replace(/ \(.*\)$/, '').replace(' halls', '')) : b.data.identities ? null : b.data.name && !labelled.has(b.data.group || b.data.name) ? (labelled.add(b.data.group || b.data.name), b.data.group || b.data.name) : null });
  }
  for (const it of items) { const c = it.centre || ringCentroid(it.rings[0]); it.lx = c[0]; it.lz = c[1]; }
  const placeXZ = id => { const p = data.places.find(q => q.id === id); if (p) return [p.x, p.z]; if (id === 'gate') return [entrance.gate.x, entrance.gate.z]; if (id === 'tennis') return ringCentroid(env.tennis); return null; };
  const entryPos = e => e.ref.building ? (items.find(i => i.key === e.ref.building) || {}).centre : e.ref.feature ? founders.features[e.ref.feature] : e.ref.place ? placeXZ(e.ref.place) : e.ref.xz;
  const points = ENTRIES.filter(e => !e.ref.building).map(e => { const p = entryPos(e); return p ? { label: e.name.replace(' (entrance front)', ''), lx: p[0], lz: p[1], area: e.conf === 'area', entry: e, minK: e.ref.feature ? 1.6 : e.ref.xz ? 1.3 : 0 } : null; }).filter(Boolean);

  // the public streets, named on the map and in the search
  const streets = (env.streets || []).map(([name, x, z]) => ({ id: 'street:' + name, name, ref: { xz: [x, z] }, conf: 'map', category: 'area', func: 'Public road outside the campus.', text: ['Position and name from OpenStreetMap. The streets are modelled as far as the fine ground survey reaches, about 250 m beyond the campus.'], sig: 'The widths are usual ones for this kind of road unless OpenStreetMap gives one.', sources: ['osm'] }));
  for (const e of streets) points.push({ label: e.name, lx: e.ref.xz[0], lz: e.ref.xz[1], area: true, entry: e, minK: 0.9 });
  // two buildings modelled as one object keep their own names on the map and in the search
  const identities = items.filter(i => i.b && i.b.data.identities).flatMap(i => i.b.data.identities.map(d => ({ name: d.name, at: d.at, item: i })));
  for (const d of identities) points.push({ label: d.name, lx: d.at[0], lz: d.at[1], area: false, entry: null, minK: 0 });
  // ---------------------------------------------------------------- collision grid
  progress('Working out where you can drive…', 0.8); await nextFrame();
  const xs = data.outline.map(p => p[0]), zs = data.outline.map(p => p[1]);
  const grid = new Grid(Math.min(...xs) - 250, Math.min(...zs) - 250, Math.max(...xs) + 250, Math.max(...zs) + 250, 0.5, terrain);
  items.forEach((it, idx) => {
    if (it.kind === 'founders') { for (const r of founders.blockers) grid.fillPolygon([r], { height: founders.y0 + founders.H + 6, owner: idx }); for (const r of founders.passages) grid.fillPolygon([r], { solid: 2, height: founders.y0 + founders.H + 6, owner: idx }); /* the two gate passages: open to people, not to cars */ return; }
    if (it.base > 0.5) { grid.fillPolygon(it.rings, { solid: 0, height: it.y0 + it.height, owner: idx }); return; } // raised on columns: drive underneath
    grid.fillPolygon(it.rings, { height: it.y0 + it.height, owner: idx });
  });
  for (const b of blds.list) for (const u of b.data.undercroft || []) grid.openUnder(u); // Car Park 9, at ground level under Gowar
  if (env.car_park9) for (const [x, z] of env.car_park9.piers) grid.fillCircle(x, z, 0.3);
  for (const c of blds.blockers) grid.fillCircle(c.x, c.z, c.r, true);
  for (const p of data.ponds || []) grid.fillPolygon([p.o], { height: 0 });
  // columns under raised buildings, tree trunks, lamp posts, bollards and walls
  for (const g2 of [blds.group]) g2.traverse(o => { if (o.isInstancedMesh && /pilotis/.test(o.material.name || '') ) void 0; });
  // obstacles use exactly the same filters as the visible props (nothing invisible blocks the car)
  const offRoad = (x, z) => { const c = lc.at(x, z); return c !== CLS.ROAD; };
  for (const [x, z, s] of campusTrees(data, env, lc, founders, isPhone)) grid.fillCircle(x, z, 0.3 * s, true);
  for (const [x, z] of data.furniture.lamps) if (offRoad(x, z) && !pointInPoly(x, z, founders.outline)) grid.fillCircle(x, z, 0.18, true);
  for (const [x, z] of data.furniture.bollards) if (offRoad(x, z) && !pointInPoly(x, z, founders.outline)) grid.fillCircle(x, z, 0.14, true);
  surroundings.block(grid); entrances.block(grid); if (under) under.block(grid); if (square) square.block(grid); if (library) library.block(grid); if (bear) bear.block(grid);
  scene.updateMatrixWorld(true);
  const box = new T.Box3();
  for (const g2 of [entrance.group, extras]) g2.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; if (o.material && o.material.transparent) return;
    for (let q = o; q; q = q.parent) if (q.userData.noCollide) return; // gates stand open against the piers
    box.setFromObject(o); const gy = terrain.sample((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2); if (box.max.y - gy < 0.9 || box.min.y - gy > 1.0) return; if (box.max.x - box.min.x > 20 || box.max.z - box.min.z > 20) return;
    grid.fillPolygon([[[box.min.x, box.min.z], [box.max.x, box.min.z], [box.max.x, box.max.z], [box.min.x, box.max.z]]], { height: Math.max(0, box.max.y) });
  });
  // bake small static props into one mesh per material (fewer draw calls)
  flatten(entrance.group); flatten(extras); flatten(furniture); flatten(surroundings.group, { keep: o => surroundings.arms.includes(o) || o.isPoints || !!(o.userData && o.userData.keep) }); flatten(founders.group, { keep: o => /^statue:|Queen/.test(o.name) }); flatten(blds.group.getObjectByName('chimneys'));

  // ---------------------------------------------------------------- car, traffic, people
  const car = buildCar(); scene.add(car.root);
  const router = new Router(data.roads, data.access, { oneway: env.oneway, permit: env.permit_gates });
  // pedestrian-only zones (campus.json, access register) are closed to the car in every mode, and so are the two quads
  const walkOnly = (data.access || []).filter(a => a.status === 'pedestrian' && a.pts.length > 1);
  const noEntry = (x, z) => {
    for (const a of walkOnly) for (let i = 0; i < a.pts.length - 1; i++) if (distToSegment(x, z, a.pts[i][0], a.pts[i][1], a.pts[i + 1][0], a.pts[i + 1][1]) < a.w / 2) return lc.at(x, z) !== CLS.ROAD;
    return founders.quads.some(q => pointInPoly(x, z, q));
  };
  const driver = new Driver({ grid, lc, a30: data.routes.A30, roadEdges: data.roads.edges, terrain, noEntry, noEntryLines: env.no_entry });
  driver.under = under;
  driver.place(entrance.start.x, entrance.start.z, entrance.start.h);
  const junction = buildJunction(env, scene, terrain, grid, { phone: isPhone }), traffic = buildTraffic(data, scene, terrain, { env, junction, router, lc, grid, phone: isPhone });
  const walkers = buildWalkers(data, scene, { surface: (x, z, e) => under && e && [].concat(e[6] || []).includes(env.underpass.way) && under.inside(x, z) ? under.floor(x, z) : stairs.surface(x, z) }, isPhone ? 14 : 40, grid, [30, 32, 781, env.underpass ? env.underpass.way : -1], (x, z) => lc.at(x, z) === 3 && !(under && under.inside(x, z))); { const own = junction.walkers; junction.walkers = () => own().concat(walkers.onRoad()); const step = junction.update; junction.update = (dt, cam, cars = []) => { step(dt, cam, cars); walkers.update(dt, cars.concat(driver)); }; } // everybody on foot moves together, so that nobody stands still in a road
  const tennis = buildTennis(env, scene, terrain, isPhone), gridiron = buildGridiron(env, scene, terrain, isPhone), onlookers = buildOnlookers(env, data, scene, terrain, { lc, grid, phone: isPhone, gridiron }); for (const [x, z] of (tennis.solid || []).concat(gridiron.solid || [])) grid.fillCircle(x, z, 0.15, true);
  const football = buildFootball(env, scene, terrain, isPhone); for (const [x, z] of football.solid || []) grid.fillCircle(x, z, 0.15, true);

  const students = buildStudents({ env, data, scene, terrain, lc, grid, stairs, founders, square, phone: isPhone });
  const wild = buildWildlife({ env, data, scene, terrain, lc, grid, stairs, trees, founders, students, phone: isPhone }); wild.block(grid); sky.onChange(n => wild.setNight(n));

  // the shuttle bus and the security cars. The logo is only shown if the owner has added the university's file (assets/README.md)
  const logo = await fetch('rhul/assets/vehicles.json').then(r => r.json()).then(c => c.securityLogo ? new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'rhul/assets/' + c.securityLogo; }) : null).catch(() => null);
  const fleet = buildFleet({ data, env, scene, terrain, router, lc, grid, junction, phone: isPhone, logo }); fleet.share(traffic.vehicles); for (const c of fleet.cars) c.gives = c.gives.concat(traffic.sideRoads(c.path)); /* the security cars give way at the same side roads as everybody else */ driver.dyn = (x, z) => fleet.hits(x, z) || junction.onIsland(x, z);
  sky.onChange(n => { car.setNight(n); fleet.setNight(n); traffic.setNight(n); students.setNight(n); if (sky.hour !== null) traffic.setHour(sky.hour); }); if (sky.hour !== null) traffic.setHour(sky.hour);
  // ---------------------------------------------------------------- cameras, map, tour
  const rig = new CameraRig(camera, canvas, grid, terrain);
  rig.under = under;
  rig.pos.set(driver.x - 260, 270, driver.z + 160); rig.target.set(founders.features.lanternTower[0], founders.y0, founders.features.lanternTower[1]);
  camera.position.copy(rig.pos); camera.lookAt(rig.target);
  rig.setMode('chase', { force: true }); rig.blend = reduceMotion ? 1 : 0;
  const map = new CampusMap({ env, doors: entrances.doors, bus8: traffic.buses.map(b => b.r.path.pts),  mini: $('minimap'), big: $('bigmap'), bigWrap: $('mapPanel'), data, lc, items, onSelect: (it, o) => selectItem(it, o), getCar: () => driver, getRoute: () => tour.route, getTraffic: () => traffic.vehicles.filter(v => v.mode !== 'away').map(v => v.isBus ? { x: v.x, z: v.z, c: '#7b3fb0', r: 1.5 } : { x: v.x, z: v.z }).concat(fleet.agents.filter(a => a.mode !== 'away').map((a, i) => ({ x: a.x, z: a.z, c: a === fleet.bus ? '#1f5fd0' : '#ffffff', r: a === fleet.bus ? 1.5 : 1.2 }))) });
  map.points = points;
  const tour = new Tour({ router, driver, rig, foliage: trees.foliage, junction, onStop: s => { showEntry(s.entry, { auto: true }); highlight(s.item || null); }, onState: st => tourUI(st) });
  const F = founders.features;
  const near = (p, d = 1) => p;
  const stop = (id, focus, approach, view, dwell = 12, opts = {}) => ({ entry: ENTRIES.find(e => e.id === id), focus, approach, view, dwell, ...opts, title: ENTRIES.find(e => e.id === id).name });
  const itemFor = key => items.find(i => i.key === key);
  // stops follow the campus from the main gate, round Founder's, through the academic heart, north, east and south, and back
  tour.setStops([
    stop('gates', [entrance.gate.x, entrance.gate.z], null, { r: 32, h: 14, ty: 3, spin: 0.08 }, 9, { stay: true }),
    stop('clock-tower', F.clockTower, near(F.entrance), { r: 85, h: 42, ty: 18, spin: 0.07 }, 12),
    stop('north-quad', F.northQuad, null, { r: 48, h: 46, ty: 4, spin: 0.1 }, 11, { stay: true }),
    stop('chapel', F.chapel, null, { r: 60, h: 40, ty: 12, spin: 0.08 }, 10, { stay: true }),
    stop('south-quad', F.southQuad, null, { r: 48, h: 46, ty: 4, spin: 0.1 }, 10, { stay: true }),
    stop('founders-square', F.foundersSquare, F.foundersSquare, { r: 70, h: 30, ty: 8, spin: 0.06 }, 12, { item: itemFor('davison') }),
    stop('academic', placeXZ('academic'), placeXZ('academic'), { r: 90, h: 50, ty: 8 }, 11),
    stop('north', placeXZ('north'), itemFor('tolansky').centre, { r: 80, h: 45, ty: 6 }, 10),
    stop('union', itemFor('union').centre, itemFor('union').centre, { r: 70, h: 35, ty: 6 }, 11, { item: itemFor('union') }),
    stop('shilling', itemFor('shilling').centre, itemFor('shilling').centre, { r: 65, h: 32, ty: 8 }, 10, { item: itemFor('shilling') }),
    stop('hub', itemFor('hub').centre, itemFor('hub').centre, { r: 90, h: 45, ty: 8 }, 10, { item: itemFor('hub') }),
    stop('gowar', itemFor('B66').centre, itemFor('B66').centre, { r: 90, h: 45, ty: 8 }, 10, { item: itemFor('B66') }),
    stop('sports', itemFor('sports').centre, null, { r: 100, h: 50, ty: 4 }, 9, { stay: true, item: itemFor('sports') }),
    stop('woodland', placeXZ('woodland'), [148, 88], { r: 90, h: 40, ty: 4 }, 10),
    stop('pool', itemFor('B28').centre, [148, 88], { r: 40, h: 22, ty: 3 }, 9, { item: itemFor('B28') }),
    stop('dragon-tower', F.dragonTower, F.southFront, { r: 90, h: 40, ty: 18, spin: 0.06 }, 12, { item: itemFor('B25') }),
    stop('founders', F.lanternTower, null, { r: 210, h: 120, ty: 10, spin: 0.05 }, 12, { stay: true, item: itemFor('B25') })
  ]);

  // ---------------------------------------------------------------- selection, highlight and the info panel
  const hl = new T.Group(); hl.name = 'highlight'; scene.add(hl);
  const hlMat = new T.LineBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.95, depthTest: false });
  const beacon = new T.Mesh(new T.ConeGeometry(1.6, 3.4, 4), new T.MeshBasicMaterial({ color: '#ff7a1a' })); beacon.rotation.x = Math.PI; beacon.visible = false; scene.add(beacon);
  let selected = null;
  function highlight(it) {
    while (hl.children.length) { const c = hl.children.pop(); c.geometry.dispose(); }
    selected = it || null; beacon.visible = !!it; map.selected = it || null;
    if (!it) return;
    const pos = [];
    for (const r of it.rings) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; for (const y of [it.y0 + 0.15, it.y0 + it.height]) pos.push(a[0], y, a[1], b[0], y, b[1]); pos.push(a[0], it.y0 + 0.15, a[1], a[0], it.y0 + it.height, a[1]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const lines = new T.LineSegments(g, hlMat); lines.renderOrder = 5; hl.add(lines);
    beacon.position.set(it.centre[0], it.y0 + it.height + 6, it.centre[1]);
  }
  const card = $('card'), cardBody = $('cardBody');
  let shownKey = null, dismissed = null;
  function sourcesHTML(list) { return '<p class="sources">Sources: ' + list.map(k => SRC[k]).filter(Boolean).map(s => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join(' · ') + '</p>'; }
  // where its outline comes from, from the alignment record
  function outlineNote(d) {
    const m = (d.align && d.align.matched_to) || '';
    return /^centre and direction/.test(m) ? 'published size, placed from the campus map; newer than the laser survey' : !m ? 'campus map outline, not confirmed by the survey' : /^OpenStreetMap/.test(m) ? (d.outline === 'survey' ? 'OpenStreetMap outline, fitted to the laser survey' : 'campus map outline, moved to match OpenStreetMap') : d.outline === 'survey' ? 'outline read from the laser survey' : 'campus map outline, fitted to survey data';
  }
  // what the model of this building rests on, from its evidence record
  function evidenceNote(d) {
    const v = d.evidence || {}, h = /^surveyed/.test(v.height || ''), f = v.facade;
    return (h ? 'Height from the 2023 national laser survey' : d.published_height ? 'Height as published by Royal Holloway' : 'Height is an estimate') + (f === 'photographs' ? '; façade modelled from public photographs, simplified.' : f === 'aerial' ? '; colour and roof form from an aerial photograph or published description, windows and details estimated.' : '; the façade is a generic estimate.') + (v.uncertain ? ' Not confirmed: ' + v.uncertain + '.' : '');
  }
  function showEntry(e, { auto = false, item = null } = {}) {
    if (!e && !item) { hideCard(); return; }
    const key = e ? e.id : item.key; if (auto && dismissed === key) return; shownKey = key;
    let html;
    if (e) {
      html = `<p class="eyebrow"><span class="conf conf-${e.conf}">${esc(CONF_LABEL[e.conf])}</span></p><h2>${esc(e.name)}</h2>` +
        `<p class="func">${esc(e.func)}</p>` + e.text.map(t => `<p>${esc(t)}</p>`).join('') + (e.sig ? `<p class="sig">${esc(e.sig)}</p>` : '') + (e.ref.building && itemFor(e.ref.building) && itemFor(e.ref.building).b ? `<p class="sig">${esc(evidenceNote(itemFor(e.ref.building).b.data))}</p>` : '') + sourcesHTML(e.sources);
    } else {
      const b = item.b, A = ARCH[b.arch] || {}, area = Math.round(Math.abs(ringArea(item.rings[0])));
      const named = b.data.name, src = (b.data.evidence || {}).name || '';
      html = `<p class="eyebrow"><span class="conf ${named ? 'conf-map' : 'conf-unnamed'}">${named ? (/^OpenStreetMap/.test(src) ? 'Named on OpenStreetMap' : esc(CONF_LABEL.map)) : 'Name unverified'}</span></p><h2>${named ? esc(named) : 'Building ' + esc(item.key)}</h2>` +
        `<p class="func">${esc(A.label || 'Campus building')}</p><p>Footprint about ${area.toLocaleString()} m² (${outlineNote(b.data)}); modelled as ${b.storeys} storey${b.storeys > 1 ? 's' : ''}, about ${Math.round(item.height)} m tall.</p>` +
        `<p class="sig">${named ? (/^OpenStreetMap/.test(src) ? 'Name from OpenStreetMap only: the university maps do not print one.' : 'Name from the university\'s ' + src + '.') : 'The campus map shows this building but does not name it.'} ${esc(evidenceNote(b.data))}</p>` + (named ? sourcesHTML(['rh_map26']) : '');
    }
    html += `<div class="card-actions"><button class="btn small" data-act="focus">Focus camera</button><button class="btn small" data-act="drive">Drive there</button><button class="btn small ghost" data-act="close" aria-label="Close panel">Close</button></div>`;
    cardBody.innerHTML = html; card.classList.add('on'); card.dataset.key = key;
    cardBody.querySelector('[data-act="focus"]').onclick = () => focusOn(e, item);
    cardBody.querySelector('[data-act="drive"]').onclick = () => { const p = item ? item.centre : entryPos(e); if (p && tour.driveTo(p[0], p[1], e ? e.name : item.b.data.name || item.key)) { rig.setMode('chase'); toast('Driving to ' + (e ? e.name : item.b.data.name || 'building ' + item.key) + ' by road. Press any driving key to take over.'); } };
    cardBody.querySelector('[data-act="close"]').onclick = () => { dismissed = key; hideCard(); highlight(null); };
  }
  // an entrance: what is known about the door itself. No interiors are modelled, so ENTER opens this panel instead
  function showEntrance(d) {
    const it = itemFor(d.building), q = d.look || {}, seen = /^AccessAble/.test(d.evidence || ''), access = d.gate ? 'Way through to the quadrangles.' : q.ramp && (q.ramp !== 'front' || q.rampfront) ? `Ramp${q.steps ? ` and ${q.steps} steps` : ''} at this door.` : q.steps ? `${q.steps} step${q.steps > 1 ? 's' : ''} up to this door${seen ? '' : ', as drawn; not confirmed'}.` : seen ? 'No steps reported at this door.' : 'Step-free access is not confirmed here.';
    shownKey = 'door'; dismissed = null; cardBody.innerHTML = `<p class="eyebrow"><span class="conf ${d.confidence === 'high' ? 'conf-map' : 'conf-unnamed'}">${{ high: 'Entrance photographed', medium: 'Entrance partly confirmed', low: 'Entrance place inferred' }[d.confidence] || 'Entrance'}</span></p><h2>${esc(d.name || '')}</h2><p class="func">${esc(d.role || 'Entrance')}</p><p>${esc(access)}${q.auto ? ' Automatic doors.' : ''}</p><p>The inside of this building is not modelled.</p><p class="sig">${esc(d.evidence || '')}.</p><div class="card-actions"><button class="btn small" data-act="about">About the building</button><button class="btn small ghost" data-act="close" aria-label="Close panel">Close</button></div>`;
    card.classList.add('on'); card.dataset.key = 'door'; cardBody.querySelector('[data-act="about"]').onclick = () => { const e = ENTRIES.find(e => e.ref.building === d.building); if (it) selectItem(it); else if (e) showEntry(e); }; cardBody.querySelector('[data-act="close"]').onclick = () => hideCard();
  }
  const enterEl = $('enter'); let atDoor = null; $('enterBtn').onclick = () => { if (atDoor) showEntrance(atDoor); };
  function doorPrompt() {
    const fly = rig.mode === 'drone', x = fly ? camera.position.x : driver.x, z = fly ? camera.position.z : driver.z, busy = !hasStarted || map.open || tour.active || (!fly && (Math.abs(driver.v) > 7 || rig.mode === 'orbit')) || (fly && camera.position.y - terrain.sample(x, z) > 14);
    const d = busy ? null : entrances.near(x, z, fly ? 14 : 20); if (d === atDoor) return; atDoor = d; enterEl.hidden = !d; if (d) $('enterName').textContent = d.name; else if (shownKey === 'door') hideCard();
  }
  function hideCard() { card.classList.remove('on'); shownKey = null; }
  function focusOn(e, item) {
    const it = item || (e && e.ref.building ? itemFor(e.ref.building) : null);
    const p = it ? it.centre : entryPos(e); if (!p) return;
    const rad = it ? Math.sqrt(Math.abs(ringArea(it.rings[0]))) * 0.7 : 25;
    rig.focus(p[0], p[1], Math.max(18, rad), it ? Math.min(it.height * 0.4, 14) : 4);
    setCamButton();
  }
  function selectItem(it, opts = {}) {
    if (!it) { highlight(null); return; }
    if (it.entry && !it.kind) { const e = it.entry; showEntry(e); const bi = e.ref.building ? itemFor(e.ref.building) : null; highlight(bi); if (opts.fromSearch) focusOn(e, bi); return; }
    highlight(it); showEntry(it.entry, { item: it.entry ? null : it }); if (it.entry) dismissed = null;
    if (opts.fromSearch) focusOn(it.entry, it);
  }
  // tap/click on a building in the 3D view selects it
  // (the camera rig's own pointerup handler is registered first, so lastTap is already set; it is read now, not after a
  // timeout, so that a slow frame cannot make a genuine tap look stale)
  canvas.addEventListener('pointerup', () => { const tap = rig.lastTap; rig.lastTap = null; if (tap) setTimeout(() => pickAt(tap), 0); });
  function pickAt(tap) {
    const r = canvas.getBoundingClientRect(), ndc = new T.Vector2((tap.x - r.left) / r.width * 2 - 1, -((tap.y - r.top) / r.height * 2 - 1));
    const ray = new T.Raycaster(); ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    for (let s = 1; s < 900; s += 0.6) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s; const own = grid.ownerAt(x, z); if (own < 0 && y < terrain.sample(x, z)) break; if (own >= 0 && y <= items[own].y0 + items[own].height + 0.5) { selectItem(items[own]); return; } }
  }

  // ---------------------------------------------------------------- input
  const keys = {};
  const isTyping = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); };
  const DRIVE = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'space', shift: 'shift', q: 'q', e: 'e' };
  addEventListener('keydown', e => {
    if (isTyping(e)) { if (e.key === 'Escape') e.target.blur(); return; }
    const k = e.key.toLowerCase();
    if (DRIVE[k]) {
      keys[DRIVE[k]] = true; if (k !== 'shift') e.preventDefault();
      if (['up', 'down', 'left', 'right', 'space'].includes(DRIVE[k]) && rig.mode !== 'drone') takeOver();
      started();
    }
    if (e.repeat) return;
    if (k === 'e' && atDoor && rig.mode !== 'drone') showEntrance(atDoor); else if (k === 'enter' && atDoor && document.activeElement === document.body) showEntrance(atDoor);
    else if (k === 'c') { cycleCam(); }
    else if (k >= '1' && k <= '4') { rig.setMode(MODES[+k - 1]); setCamButton(); }
    else if (k === 'm') { map.setOpen(!map.open); }
    else if (k === 'escape') { if (map.open) map.setOpen(false); else if ($('help').hidden === false) $('help').hidden = true; else { hideCard(); highlight(null); } }
    else if (k === 'r') { tour.stop(); driver.resetToRoad(); toast('Car moved to the nearest road.'); }
    else if (k === 't') { toggleTour(); }
    else if (k === 'p' && tour.active) { tour.pause(); }
    else if (k === 'n' && tour.active) { tour.skip(); }
    else if (k === 'l') { timeBtn.click(); }
    else if (k === 'k') { if (look.ok) $('gradeBtn').click(); }
    else if (k === 'g') { if (look.ok) lookBtn.click(); }
    else if (k === 'f') { setRoadRules(!driver.roadRules); }
    else if (k === 'h' || k === '?') { $('help').hidden = !$('help').hidden; }
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (DRIVE[k]) keys[DRIVE[k]] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const touch = { up: false, down: false, left: false, right: false };
  document.querySelectorAll('[data-pad]').forEach(b => {
    const k = b.dataset.pad;
    const on = e => { e.preventDefault(); touch[k] = true; b.classList.add('on'); if (rig.mode !== 'drone') takeOver(); started(); };
    const off = e => { e.preventDefault(); touch[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
  function takeOver() { if (tour.active || tour.autopilot) { tour.stop('takeover'); toast('You have the wheel.'); } }
  let hasStarted = false;
  function started() { if (!hasStarted) { hasStarted = true; $('hint').classList.add('hide'); if (shownKey === 'start') hideCard(); } }

  // ---------------------------------------------------------------- HUD controls
  const camBtn = $('camBtn');
  function setCamButton() { camBtn.textContent = (isPhone ? '' : 'View: ') + MODE_LABEL[rig.mode]; camBtn.setAttribute('aria-label', 'Camera view: ' + MODE_LABEL[rig.mode] + '. Press to change.'); }
  function cycleCam() { const i = MODES.indexOf(rig.mode); const m = MODES[(i + 1) % MODES.length]; if (m === 'orbit') rig.setMode('orbit', { target: [driver.x, 1.5, driver.z], dist: 30 }); else rig.setMode(m); setCamButton(); toast(MODE_LABEL[m] + ' view' + (m === 'drone' ? ': arrows or WASD to fly, Q/E down/up, drag to look' : m === 'orbit' ? ': drag to orbit, scroll or pinch to zoom' : '')); }
  camBtn.addEventListener('click', () => { cycleCam(); started(); });
  setCamButton();
  const tourBtn = $('tourBtn');
  function toggleTour() { started(); if (tour.active) tour.stop(); else { tour.start(0); toast('Guided tour: the car drives itself along campus roads. Use the arrow keys or WASD to take over at any time.'); } }
  tourBtn.addEventListener('click', toggleTour);
  $('tourPause').addEventListener('click', () => tour.pause());
  $('tourSkip').addEventListener('click', () => tour.skip());
  $('tourStop').addEventListener('click', () => tour.stop());
  function tourUI(st) {
    const bar = $('tourBar'), on = st.active || !!st.autopilot;
    bar.hidden = !on; tourBtn.setAttribute('aria-pressed', String(st.active)); tourBtn.textContent = st.active ? (isPhone ? 'Stop' : 'Stop tour') : (isPhone ? 'Tour' : 'Auto tour');
    $('tourPause').hidden = !st.active; $('tourSkip').hidden = !st.active;
    $('tourPause').textContent = st.paused ? 'Resume' : 'Pause';
    if (st.autopilot) $('tourTitle').textContent = 'Driving to ' + st.autopilot.label;
    else if (st.active) $('tourTitle').textContent = `Stop ${st.k + 1} of ${st.n}: ${st.stop.title}`;
    if (st.reason && st.reason.startsWith('arrived:')) toast('Arrived: ' + st.reason.slice(8));
    if (st.reason === 'finished') toast('That was the tour. The car is yours.');
    if (!on) { setCamButton(); }
  }
  // tell the driver why the car stops at a pedestrian zone
  let lastZone = 0; const zoneNote = () => { if (driver.atNoEntry) { driver.atNoEntry = false; if (performance.now() - lastZone > 8000 && !tour.active && !tour.autopilot) toast(driver.noEntryText || 'Pedestrians only beyond this point.'); driver.noEntryText = null; lastZone = performance.now(); } };
  $('mapBtn').addEventListener('click', () => { map.setOpen(!map.open); started(); });
  $('mapClose').addEventListener('click', () => map.setOpen(false));
  $('mapFit').addEventListener('click', () => map.fitCampus());
  $('mapMe').addEventListener('click', () => map.centreOn(driver.x, driver.z, 2.4));
  $('mapIn').addEventListener('click', () => { const r = $('bigmap').getBoundingClientRect(); map.zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.4); });
  $('mapOut').addEventListener('click', () => { const r = $('bigmap').getBoundingClientRect(); map.zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.4); });
  $('minimap').addEventListener('click', () => { map.setOpen(true); started(); });
  $('minimap').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); map.setOpen(true); } });
  $('helpBtn').addEventListener('click', () => { $('help').hidden = !$('help').hidden; closeMore(); });
  const moreBtn = $('moreBtn'); function closeMore() { document.body.classList.remove('more-open'); moreBtn.setAttribute('aria-expanded', 'false'); }
  moreBtn.addEventListener('click', () => { const o = document.body.classList.toggle('more-open'); moreBtn.setAttribute('aria-expanded', String(o)); });
  for (const id of ['timeBtn', 'lookBtn', 'gradeBtn', 'rulesBtn', 'resetBtn', 'soundBtn']) $(id).addEventListener('click', () => setTimeout(closeMore, 400));
  if (isPhone) tourBtn.textContent = 'Tour';
  $('helpClose').addEventListener('click', () => { $('help').hidden = true; });
  $('resetBtn').addEventListener('click', () => { tour.stop(); driver.resetToRoad(); toast('Car moved to the nearest road.'); });
  function setRoadRules(v) { driver.roadRules = v; const b = $('rulesBtn'); b.setAttribute('aria-pressed', String(!v)); b.textContent = v ? 'Roads only' : 'Free roam'; toast(v ? 'Roads only: the car stays on campus roads and car parks.' : 'Free roam: footpaths, lawns and woods at walking pace.'); }
  $('rulesBtn').addEventListener('click', () => setRoadRules(!driver.roadRules));
  // time of day
  const timeBtn = $('timeBtn'), TIME_LABEL = { morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', golden: 'Golden hour', sunset: 'Sunset', dusk: 'Dusk', night: 'Night' }, ALIAS = { day: 'afternoon', evening: 'night' };
  let timeNow = 'afternoon';
  function setTime(name, glide = 0) { name = ALIAS[name] || name; if (TIME_LABEL[name] === undefined) return; timeNow = name; sky.go(name, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : glide); timeBtn.textContent = TIME_LABEL[name]; timeBtn.setAttribute('aria-label', 'Time of day: ' + TIME_LABEL[name] + '. Press to change.'); }
  timeBtn.addEventListener('click', () => { setTime(TIMES[(TIMES.indexOf(timeNow) + 1) % TIMES.length], 3); toast(TIME_LABEL[timeNow] + (timeNow === 'dusk' || timeNow === 'night' ? ': lamps on; which windows are lit is illustrative.' : '.')); });
  // effects: full, light or off; stepped down by itself on slow devices until the visitor chooses
  // colour profiles, on top of the light of the hour
  const gradeBtn = $('gradeBtn'), GRADES = Object.keys(PROFILES), GRADE_LABEL = { natural: 'Natural', cinematic: 'Cinematic', evening: 'Evening' };
  function setGrade(k) { look.profile = k; gradeBtn.textContent = 'Colour: ' + GRADE_LABEL[k].toLowerCase(); } setGrade('natural'); if (!look.ok) gradeBtn.hidden = true;
  gradeBtn.addEventListener('click', () => { setGrade(GRADES[(GRADES.indexOf(look.profile) + 1) % GRADES.length]); toast(look.level === 'off' ? 'Colour profiles need effects set to full or light.' : 'Colour: ' + GRADE_LABEL[look.profile] + '.'); });
  const lookBtn = $('lookBtn'), LOOK_LABEL = { full: 'Effects: full', light: 'Effects: light', off: 'Effects: off' }; let autoLook = true;
  function setLook(l, auto = false) { if (!auto) autoLook = false; look.setLevel(l); if (detail) detail.set(look.level !== 'off'); lookBtn.textContent = LOOK_LABEL[look.level]; }
  lookBtn.textContent = LOOK_LABEL[look.level]; if (!look.ok) lookBtn.hidden = true;
  lookBtn.addEventListener('click', () => { setLook(LEVELS[(LEVELS.indexOf(look.level) + 1) % LEVELS.length]); toast(LOOK_LABEL[look.level] + (look.level === 'off' ? ' (fastest).' : look.level === 'light' ? ': smaller reflections and softer shafts.' : ': reflections, light shafts, glow and colour.')); });
  // how much traffic
  const trafBtn = $('trafBtn'), LEVEL = ['low', 'normal', 'high']; const setTraffic = n => { traffic.density(n); junction.density(n); trafBtn.textContent = 'Traffic: ' + n; trafBtn.setAttribute('aria-label', 'Traffic: ' + n + '. Press to change.'); };
  trafBtn.addEventListener('click', () => { setTraffic(LEVEL[(LEVEL.indexOf(traffic.level) + 1) % 3]); toast('Traffic: ' + traffic.level + '. Cars already on the road finish their journeys.'); }); setTraffic('normal');
  // shuttle panel
  const busPanel = $('busPanel'), busBtn = $('busBtn'), busList = $('busStops');
  busList.innerHTML = ['<li>Egham Station <i>off the map</i></li>', ...fleet.stops.map(s => `<li>${s.name} <i>${s.where}</i></li>`), '<li>Egham Station <i>off the map</i></li>'].join('');
  const openBus = v => { busPanel.hidden = !v; busBtn.setAttribute('aria-pressed', String(v)); if (v && innerWidth < 1061) hideCard(); busStatus(); };
  function busStatus() {
    if (busPanel.hidden) return; const s = fleet.status(), i = s.mode === 'away' ? 0 : s.index < 0 || s.index >= fleet.stops.length ? fleet.stops.length + 1 : s.index + 1;
    $('busNow').textContent = s.text + (s.mode === 'drive' ? ` · ${s.next} in ${s.metres > 950 ? (s.metres / 1000).toFixed(1) + ' km' : Math.round(s.metres / 10) * 10 + ' m'}` : ''); $('bus8Now').innerHTML = traffic.busStatus().map(b => `<li><b>To ${b.to}</b> ${b.text}</li>`).join(''); $('busWho').textContent = `${s.aboard} on board · ${s.waiting} waiting at the next stop`;
    [...busList.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'next' : ''; });
  }
  busBtn.addEventListener('click', () => { openBus(busPanel.hidden); setTimeout(closeMore, 400); }); $('busClose').addEventListener('click', () => openBus(false));
  $('busWatch').addEventListener('click', () => { if (tour.active) tour.stop(); if (fleet.bus.mode === 'away') { toast('The shuttle is off the map, at Egham Station. It will be back in a few seconds.'); return; } rig.setMode('orbit', { target: [fleet.bus.x, 1.4, fleet.bus.z], dist: 19, yaw: fleet.bus.h + 0.9, force: true }); rig.orbit.pitch = 0.24; watching = true; setCamButton(); });
  $('bus8Watch').addEventListener('click', () => { if (tour.active) tour.stop(); const b = traffic.buses.find(q => q.mode !== 'away'); if (!b) { toast('No number 8 is on the map at the moment. The next one comes within two minutes.'); return; } rig.setMode('orbit', { target: [b.x, 1.4, b.z], dist: 21, yaw: b.h + 0.9, force: true }); rig.orbit.pitch = 0.24; watching = b; setCamButton(); });
  const belowBar = () => document.body.style.setProperty('--below-bar', Math.ceil(document.querySelector('.hud-top .tools').getBoundingClientRect().bottom + 12) + 'px'); belowBar(); addEventListener('resize', belowBar); if (document.fonts && document.fonts.ready) document.fonts.ready.then(belowBar);
  if (innerWidth > 1060) openBus(true);
  // search
  const searchIn = $('mapSearch'), results = $('mapResults');
  const searchables = ENTRIES.concat(streets).map(e => ({ name: e.name, sub: e.id.startsWith('street:') ? 'Public road' : CONF_LABEL[e.conf], entry: e })).concat(items.filter(i => !i.entry && i.kind === 'building' && !i.b.data.identities && (!i.b.data.name || i.label || i.b.data.group)).map(i => ({ name: i.b.data.name || 'Building ' + i.key, sub: (ARCH[i.b.arch] || {}).label || '', item: i })), identities.map(d => ({ name: d.name, sub: (ARCH[d.item.b.arch] || {}).label || '', item: d.item })));
  function runSearch() {
    const q = searchIn.value.trim().toLowerCase(); results.innerHTML = '';
    if (!q) { results.hidden = true; return; }
    const hits = searchables.filter(s => s.name.toLowerCase().includes(q) || (s.entry && (s.entry.func + ' ' + s.entry.text.join(' ')).toLowerCase().includes(q))).sort((x, y) => y.name.toLowerCase().includes(q) - x.name.toLowerCase().includes(q)).slice(0, 8);
    results.hidden = false;
    if (!hits.length) { results.innerHTML = '<li class="none">No match. Try part of the name, such as “Bourne” or “Reid”.</li>'; return; }
    hits.forEach((h, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button"><b>${esc(h.name)}</b><span>${esc(h.sub)}</span></button>`; li.firstChild.onclick = () => choose(h); results.appendChild(li); if (!i) results.dataset.first = ''; });
    results._hits = hits;
  }
  function choose(h) {
    results.hidden = true; searchIn.value = h.name;
    const it = h.item || (h.entry.ref.building ? itemFor(h.entry.ref.building) : null), p = it ? it.centre : entryPos(h.entry);
    if (p) map.centreOn(p[0], p[1], 2.2);
    if (it) selectItem(it, { fromSearch: true }); else { selectItem({ entry: h.entry }, { fromSearch: true }); }
  }
  searchIn.addEventListener('input', runSearch);
  searchIn.addEventListener('keydown', e => { if (e.key === 'Enter' && results._hits && results._hits.length) { choose(results._hits[0]); } });
  // sound (off until switched on)
  let audio = null; const soundBtn = $('soundBtn');
  soundBtn.addEventListener('click', () => {
    if (!audio) { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(ctx.destination); o1.start(); o2.start(); audio = { ctx, o1, o2, f, g, on: false }; }
    audio.on = !audio.on; if (audio.on) audio.ctx.resume(); soundBtn.setAttribute('aria-pressed', String(audio.on)); soundBtn.textContent = audio.on ? 'Sound on' : 'Sound off';
  });
  // birdsong and wind in the trees: its own switch, off until asked for (browsers allow no sound before a press)
  const birdBtn = $('birdBtn'); birdBtn.addEventListener('click', () => { const on = wild.sound(!wild.sounding()); birdBtn.setAttribute('aria-pressed', String(on)); birdBtn.textContent = on ? 'Birdsong on' : 'Birdsong off'; });
  function engineSound() { if (!audio) return; const t = audio.ctx.currentTime, v = Math.abs(driver.v), rpm = 38 + v * 6.5; audio.o1.frequency.setTargetAtTime(rpm, t, 0.08); audio.o2.frequency.setTargetAtTime(rpm * 0.5, t, 0.08); audio.f.frequency.setTargetAtTime(300 + v * 60, t, 0.1); audio.g.gain.setTargetAtTime(audio.on ? 0.05 + v * 0.004 : 0, t, 0.1); }
  let toastT = 0; function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); toastT = performance.now(); setTimeout(() => { if (performance.now() - toastT >= 3900) el.classList.remove('on'); }, 4000); }

  // start card
  cardBody.innerHTML = $('tpl-start').innerHTML; card.classList.add('on'); shownKey = 'start';
  // proximity: show the card for the nearest landmark you drive up to (as in the original project)
  const prox = ENTRIES.filter(e => e.tour || e.ref.building).map(e => { const p = entryPos(e); const it = e.ref.building ? itemFor(e.ref.building) : null; const rad = it ? Math.sqrt(Math.abs(ringArea(it.rings[0]))) * 0.75 + 18 : e.ref.place ? ((data.places.find(q => q.id === e.ref.place) || {}).r || 60) : 40; return p ? { e, p, rad, it } : null; }).filter(Boolean);
  // a word when the visitor drives past a permit gate or on to a private road; these are not blocked, so that authorised use stays possible
  const notices = [...env.permit_gates.map(g => ({ near: (x, z) => Math.hypot(g.x - x, g.z - z) < 7, text: 'Permit holders and deliveries only beyond this gate.' })), ...data.access.filter(a => a.status === 'restricted' && a.pts.length > 1).map(a => ({ near: (x, z) => a.pts.some((q, i) => i && distToSegment(x, z, ...a.pts[i - 1], ...q) < a.w / 2), text: 'Private road: authorised vehicles only.' }))]; let inNotice = null;
  function permitNote() { const n = tour.active || tour.autopilot ? null : notices.find(q => q.near(driver.x, driver.z)) || null; if (n && n !== inNotice) toast(n.text); inNotice = n; }
  let proxCheck = 0;
  function proximity() {
    doorPrompt(); if (!hasStarted || tour.active || map.open || selected || shownKey === 'door') return;
    let best = null, bd = 1e9; for (const q of prox) { const d = Math.hypot(q.p[0] - driver.x, q.p[1] - driver.z); if (d < q.rad && d < bd) { bd = d; best = q; } }
    if (best && shownKey !== best.e.id) { if (dismissed !== best.e.id) showEntry(best.e, { auto: true }); }
    else if (!best && shownKey && shownKey !== 'start' && !selected && card.dataset.auto !== 'pinned') { hideCard(); dismissed = null; }
  }

  // ---------------------------------------------------------------- loop
  const speedEl = $('speed');
  // when the car drives itself: stay behind the shuttle or a security car, and wait while it waits
  function keepDistance(auto) {
    driver.heldBy = null;
    if (!auto || auto.steer === undefined) return auto;
    for (const l of tour.lights) { // red lights
      const dx = l.x - driver.x, dz = l.z - driver.z, s = Math.sin(driver.h), c = Math.cos(driver.h), f = dx * s + dz * c - driver.len / 2 - 0.6; if (f < -1.5 || f > 40 || Math.abs(dx * c - dz * s) > 6 || driver.v < 0) continue; const st = l.state(); if (st === 'green' || (st === 'amber' && f < driver.v * driver.v / 6)) continue;
      if (driver.v > Math.sqrt(2 * 2.4 * Math.max(0, f)) - 0.2) { const w = tour.autopilot ? tour.autopilot.follow : tour.follow; if (w) w.stuckT = 0; if (tour._q) tour._q.t = 0; return driver.v < 0.4 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0.85 }; }
    }
    if (driver.manoeuvring && fleet.approaching(driver, 26)) { const w = tour.autopilot ? tour.autopilot.follow : tour.follow; if (w) w.stuckT = 0; if (tour._q) tour._q.t = 0; return Math.abs(driver.v) < 0.4 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0, handbrake: true }; } // turning round in the road: let the traffic pass
    const near = driver.v > 1 ? fleet.oncoming(driver) : 0; if (near) auto = { ...auto, steer: clamp(auto.steer + 0.35 + 0.35 * Math.min(1, near), -1, 1), throttle: driver.v > 3 ? 0 : auto.throttle, brake: driver.v > 4 ? 0.4 : auto.brake }; const fl = tour.autopilot ? tour.autopilot.follow : tour.follow, g1 = fleet.ahead(driver, 18), g2 = fl && !driver.manoeuvring ? fleet.aheadOn(driver, fl, 18) : 18, g = Math.min(g1, g2); if (g >= 18 || driver.v < 0 || driver.v <= Math.sqrt(4 * Math.max(0, g - 3)) - 0.2) return auto;
    driver.heldBy = g1 <= g2 ? driver.inFront : driver.waitsOn; /* so that a vehicle that is waiting for us in its turn can tell, and go first */ const f = tour.autopilot ? tour.autopilot.follow : tour.follow; if (f) f.stuckT = 0; if (tour._q) tour._q.t = 0; return driver.v < 0.3 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0.8 };
  }
  let vWas = 0, watching = false;
  let slow = 0; // sustained slow frames: shorten the range of the leaf sprays as well
  let last = performance.now(), frameAvg = 16, lastAdapt = performance.now() + 5000, time = 0; // give the page five seconds to settle before judging its speed
  const fsun = new T.Vector3();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
    frameAvg = frameAvg * 0.95 + (dt * 1000) * 0.05;
    // driving
    let auto = tour.update(dt);
    auto = keepDistance(auto);
    if (rig.mode === 'drone' && !auto) { rig.droneMove(dt, { ...keys, up: keys.up || touch.up, down: keys.down || touch.down, left: keys.left || touch.left, right: keys.right || touch.right }); driver.update(dt, { brake: 1 }); }
    else if (auto) driver.update(dt, auto);
    else driver.update(dt, { throttle: (keys.up || touch.up) ? 1 : 0, brake: (keys.down || touch.down) ? 1 : 0, steer: ((keys.left || touch.left) ? 1 : 0) - ((keys.right || touch.right) ? 1 : 0), handbrake: keys.space });
    car.root.position.set(driver.x, driver.y, driver.z); car.root.rotation.set(driver.pitch, driver.h, driver.roll, 'YXZ');
    car.body.rotation.z = clamp(-driver.steer * driver.v * 0.012, -0.05, 0.05);
    for (const w of car.wheels) { w.w.rotation.x = driver.wheelRot; if (w.front) w.hub.rotation.y = driver.steer; }
    car.lights(driver.v < vWas - 0.6 * dt && driver.v > -0.1 && (keys.down || touch.down || keys.space || !!(auto && (auto.brake || auto.handbrake))), driver.v < -0.15); vWas = driver.v; car.occ.visible = car.glass.visible = rig.mode !== 'driver';
    if (!reduceMotion) { junction.update(dt, camera, traffic.vehicles.concat(fleet.agents)); traffic.update(dt, driver, camera, fleet.agents); fleet.update(dt, driver, camera, traffic.vehicles); sky.tick(time); } else { fleet.show(camera); traffic.show(camera); junction.view(camera); }
    if (watching) { if (rig.mode !== 'orbit') watching = false; else { const w = watching === true ? fleet.bus : watching; rig.orbit.target.set(w.x, w.y + 1.4, w.z); if (w.mode === 'away') watching = false; } } football.update(dt, camera, reduceMotion); if (library) library.update(dt, camera, reduceMotion); tennis.update(dt, camera, reduceMotion); gridiron.update(dt, camera, reduceMotion); onlookers.update(dt, camera, reduceMotion); students.update(dt, camera, reduceMotion); wild.update(dt, camera, driver, reduceMotion); nearby(); surroundings.update(driver, dt);
    rig.update(dt, driver);
    trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position);
    if (selected) beacon.position.y = selected.y0 + selected.height + 6 + Math.sin(now / 300) * 0.8, beacon.rotation.y += dt;
    // shadows follow what the camera looks at; snap to texels to stop shimmering
    const focus = rig.mode === 'chase' || rig.mode === 'driver' ? new T.Vector3(driver.x, driver.y, driver.z) : rig.target.clone().setY(terrain.sample(rig.target.x, rig.target.z));
    const texel = (2 * SHR) / SH; focus.x = Math.round(focus.x / texel) * texel; focus.z = Math.round(focus.z / texel) * texel;
    fsun.copy(sunDir).multiplyScalar(300).add(focus); sun.position.copy(fsun); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    sky.step(dt); sky.sky.position.copy(camera.position);
    if (now - proxCheck > 250) { proxCheck = now; proximity(); permitNote(); busStatus(); }
    map.draw(); engineSound(); zoneNote();
    speedEl.textContent = Math.round(Math.abs(driver.v) * 2.237) + ' mph';
    if (tour.active || tour.autopilot) $('tourDist').textContent = tour.phase === 'drive' ? tour.remainingLabel() : 'Looking around';
    if (detail) detail.update(camera.position); look.groundY = terrain.sample(camera.position.x, camera.position.z); look.render(camera);
    // adaptive resolution: keep frames under ~33 ms on slower devices
    if (now - lastAdapt > 1500) { lastAdapt = now; const target = isPhone ? 30 : 22; if (frameAvg > target && autoLook && look.level === 'full' && pr > maxPR * 0.72) { pr = Math.max(maxPR * 0.72, pr - 0.2); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); frameAvg = 17; /* fewer pixels first, simpler effects only after that */ } else if (frameAvg > target && autoLook && look.level !== 'off') { setLook(look.level === 'full' ? 'light' : 'off', true); frameAvg = 16; } else if (frameAvg > target && pr > maxPR * 0.55) { pr = Math.max(maxPR * 0.55, pr - 0.15); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); if (++slow === 2) trees.setNear(50); else if (slow === 4) trees.setNear(28); } else if (frameAvg < 13 && pr < (isPhone ? Math.min(maxPR, 1.5) : maxPR)) { pr = Math.min(maxPR, pr + 0.1); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); } }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (map.open) map.resizeBig(); });
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  progress('Planning the traffic…', 0.93); await nextFrame(); for (let t0 = performance.now(); traffic.prepare();) if (performance.now() - t0 > 60) { await nextFrame(); t0 = performance.now(); } // every route is worked out now, so that no frame waits for one later
  progress('Preparing the view…', 0.95); await nextFrame();
  { // build every shader and upload the textures now, so that new areas do not stutter when first seen
    trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position); look.warm(camera); { const off = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); const shy = [], open = o => { for (; o; o = o.parent) if (!o.visible) { o.visible = true; shy.push(o); } }; scene.traverse(o => { if (o.isMesh && (/:(near|middle|far)$/.test(o.name) || o.parent && /^traffic:/.test(o.parent.name))) open(o); }); PREP.on = true; /* people, players and traffic of every level of detail too, although nobody of that kind is in view */ look.render(camera); PREP.on = false; for (const o of shy) o.visible = false; for (const o of off) o.frustumCulled = true; } /* and send every shape to the graphics card */ const seen = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k] && m[k].image && !seen.has(m[k])) { seen.add(m[k]); renderer.initTexture(m[k]); } });
  }
  progress('Ready', 1);
  $('loading').classList.add('done'); setTimeout(() => { $('loading').hidden = true; }, 600);
  const readyAt = performance.now();
  requestAnimationFrame(frame);
  if (coarse) document.body.classList.add('touch');

  // hooks used by the automated tests (harmless in normal use)
  // render one frame from a given pose and return it as an image (used by the automated visual checks)
  function view(pos, target, { hideCar = false } = {}) {
    camera.position.set(...pos); camera.lookAt(new T.Vector3(...target));
    const f = new T.Vector3(target[0], terrain.sample(target[0], target[2]), target[2]), texel = (2 * SHR) / SH; f.x = Math.round(f.x / texel) * texel; f.z = Math.round(f.z / texel) * texel;
    sun.position.copy(sunDir).multiplyScalar(300).add(f); sun.target.position.copy(f); sun.target.updateMatrixWorld();
    sky.sky.position.copy(camera.position); trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position); if (detail) detail.update(camera.position, true); camera.updateMatrixWorld(); football.update(0, camera); tennis.update(0, camera); gridiron.update(0, camera); onlookers.update(0, camera); students.update(0.02, camera); wild.update(0.02, camera, driver); fleet.show(camera); traffic.show(camera); junction.view(camera); nearby(); car.root.visible = !hideCar;
    look.groundY = terrain.sample(camera.position.x, camera.position.z); look.render(camera); const url = canvas.toDataURL('image/jpeg', 0.88); car.root.visible = true; return url;
  }
  window.__rhul = { wild, square, library, stairs, under, prompt: { check: doorPrompt, start: () => { hasStarted = true; } }, trim: blds.trim, entrances, doorCfg, tennis, gridiron, onlookers, students, walkers, junction, fleet, keepDistance, car, traffic, football, env, start: entrance.start, THREE: T, renderer, scene, camera, driver, rig, tour, map, items, grid, lc, terrain, data, founders, keys, select: k => selectItem(itemFor(k)), entries: ENTRIES, frameAvg: () => frameAvg, trees, view, sun, sky, setTime, setGrade, look, setLook, detail, lights: MT };
  if (/[?&]test\b/.test(location.search)) import('./devicetest.js').then(m => m.deviceTest(window.__rhul, setLook, readyAt)); // self-test for real devices
  void pointInPoly; void near;
}
function fail(msg) { const t = $('loadingText'); if (t) t.textContent = msg; const b = $('loadingBar'); if (b) b.style.background = '#c0392b'; }
main().catch(e => { console.error(e); fail('Something went wrong while building the campus: ' + e.message); });

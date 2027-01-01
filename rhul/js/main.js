// RHUL Digital Campus: entry point. Builds the scene from rhul/data/campus.json and runs the app loop.
import { PREP } from './crowd.js';
import { dataFile, T, clamp, distToSegment, nextFrame, ringCentroid, pointInPoly, ringArea, flatten } from './util.js';
import * as MT from './materials.js';
import { makeLandcover, buildGround, buildKerbs, buildIronwork, buildFootways, buildMarkings, buildPonds, CLS } from './ground.js';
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
import { Driver } from './vehicle.js';
import { buildGarage, VEHICLES } from './garage.js';
import { CameraRig, MODES, FOOT_MODES, MODE_LABEL } from './cameras.js';
import { Underpass } from './underpass.js';
import { Footbridge, WAYS as BRIDGE } from './footbridge.js';
import { Square } from './square.js';
import { buildWildlife } from './wildlife.js';
import { buildLibrary } from './library.js';
import { buildBear } from './bear.js';
import { buildTraffic, buildWalkers } from './traffic.js';
import { buildFleet } from './fleet.js';
import { buildStudents } from './students.js';
import { buildJunction } from './junction.js';
import { settleSigns, buildCrossingSigns } from './roadsigns.js';
import { buildFootball } from './football.js';
import { buildTennis } from './tennis.js';
import { buildGridiron } from './gridiron.js';
import { buildOnlookers } from './onlookers.js';
import { Router } from './router.js';
import { Tour } from './tour.js';
import { CampusMap } from './map.js';
import { ENTRIES, SRC, CONF_LABEL } from './info.js';
import { WalkRouter } from './walkroute.js';
import { metres, minutes } from './guide.js';
import { buildLandmarks } from './landmarks.js';
import { buildComings } from './comings.js';
import { buildGathering } from './gathering.js';
import { Sound, LEVELS as LEVELS_OF } from './audio.js';
import { segments, faders } from './panel.js';
import { buildProfessor, TOPICS, TITLE as PROF, ROLE as PROF_ROLE } from './professor.js';
import { buildPlay } from './play.js';
import { FACTS, FACT_SRC } from './facts.js';
import { Intro } from './intro.js';
import { isPhone, coarse, gpuName, profileFor, kept as remembered, place } from './device.js';
import { setUpOffline, offlineState } from './offline.js';

const $ = id => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = new URL('../', import.meta.url).href; // rhul/

// The loading screen shows the stage that is running and how many of the six are finished. The stages take different times, so there is no percentage: it would be a guess.
const STAGES = ['Preparing the campus', 'Loading buildings', 'Preparing the campus environment', 'Preparing roads and pathways', 'Loading vehicles and people', 'Finalising the experience'];
function progress(n) { // the stage that begins now, from 1; 7 means that everything is done
  const done = n - 1, all = STAGES.length, label = STAGES[done] || 'The campus is ready', t = $('loadingText'), m = $('loadingMeter'), o = $('loadingStep'), l = $('loading'); performance.mark('rhul:' + label);
  if (t) t.textContent = label; if (o) o.textContent = done < all ? `${n} of ${all}` : ''; if (l) l.style.setProperty('--done', done / all);
  if (m) { [...m.querySelectorAll('.steps i')].forEach((e, i) => { e.className = i < done ? 'done' : i === done ? 'now' : ''; }); m.setAttribute('aria-valuenow', done); m.setAttribute('aria-valuetext', done < all ? `Stage ${n} of ${all}: ${label}` : label); }
}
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
  progress(1);
  let data, img, terrain, env, doorCfg, walkNet;
  const logoLater = fetch('rhul/assets/vehicles.json').then(r => r.json()).then(c => c.securityLogo ? fetch('rhul/assets/' + c.securityLogo).then(r => r.ok ? r.blob() : null).then(b => b && new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = URL.createObjectURL(b); /* a local copy: some hosts send these files from another address, and the graphics card refuses pictures from elsewhere */ })) : null).catch(() => null); // asked for now, used when the security cars are built
  try {
    [data, img, terrain, env, doorCfg, walkNet] = await Promise.all([dataFile(BASE, 'campus.json').then(r => r.json()), loadImage('landcover.png'), Terrain.load(BASE), dataFile(BASE, 'environment.json').then(r => r.json()), dataFile(BASE, 'entrances.json').then(r => r.json()), dataFile(BASE, 'walk.json').then(r => r.json())]); data.doors = doorCfg.doors; data.signs = doorCfg.signs;
  } catch (e) { fail('The campus data could not be loaded (' + e.message + '). Please reload the page.'); return; }

  const square = env.square ? new Square(env.square, terrain) : null; // before anything is stood on the ground

  // Phase 4B (environment.json): access register entries replace or join the ones in campus.json
  data.access = (data.access || []).filter(a => !env.access.some(b => b.id === a.id)).concat(env.access);

  // ---------------------------------------------------------------- renderer and scene
  const canvas = $('scene');
  let renderer;
  const tries = again.count();
  try { renderer = new T.WebGLRenderer({ canvas, antialias: isPhone && !tries, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]capture/.test(location.search) }); }
  catch (e) { document.body.classList.add('no-webgl'); fail('Your browser could not start WebGL, which this 3D campus needs.'); return; }
  const device = profileFor({ gpu: gpuName(renderer.getContext()) }); if (/[?&]capture/.test(location.search)) Object.assign(device, { maxPR: isPhone ? 1.5 : 2, shadow: isPhone ? 1024 : 2048, look: isPhone ? 'off' : coarse ? 'light' : 'full' }); // pictures for the tests are always made the same way
  gfx = renderer.getContext(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!window.__rhul) again(); }); // taken away while the campus is still being built: once more, with less
  if (tries) Object.assign(device, { maxPR: 1, shadow: 512, look: 'off' });
  const maxPR = Math.min(devicePixelRatio || 1, device.maxPR);
  let pr = maxPR;
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; 
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  MT.setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(isPhone ? 62 : 50, innerWidth / innerHeight, 0.3, 4000);

  // ---------------------------------------------------------------- sky, sun and environment (sky.js)
  const sky = buildSky(renderer, scene, { phone: isPhone }), sun = sky.sun, sunDir = sky.sunDir; sky.set('day');
  const SH = device.shadow, SHR = isPhone ? 60 : 95;
  sun.shadow.mapSize.set(SH, SH); Object.assign(sun.shadow.camera, { left: -SHR, right: SHR, top: SHR, bottom: -SHR, near: 1, far: 700 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;

  // ---------------------------------------------------------------- campus
  await nextFrame();
  const lc = makeLandcover(data, img), movedSigns = settleSigns(env, data, lc);
  const under = env.underpass ? new Underpass(env.underpass, terrain) : null; // before the ground is drawn: it leaves out the cells over the path
  if (square) square.attach();
  const ground = buildGround(data, lc, terrain, env); scene.add(ground.group); if (under) { let gm = null; ground.group.traverse(o => { if (o.name === 'terrain:near') gm = gm || o.material; }); scene.add(under.build(gm)); ground.near = gm; }
  scene.add(buildKerbs(data, terrain, env)); if (!isPhone) scene.add(buildIronwork(data, terrain, lc)); scene.add(buildFootways(data, terrain, lc)); const markings = buildMarkings(data, terrain, env); scene.add(markings);
  const nearby = () => { for (const [o, x, z, d] of markings.userData.near || []) o.visible = Math.hypot(camera.position.x - x, camera.position.y - terrain.surface(x, z), camera.position.z - z) < d; };
  const ponds = buildPonds(data, terrain); scene.add(ponds);
  progress(2); await nextFrame();
  const founders = buildFounders(data, terrain); founders.features.foundersSquare = founders.toScene(data.founders.dims.W / 2 + 24, 0); scene.add(founders.group);
  await nextFrame();
  const blds = buildBuildings(data, founders, terrain, { phone: isPhone }); scene.add(blds.group);
  await nextFrame();
  const stairs = buildStairs(terrain, { data, lc, phone: isPhone });
  const entrances = buildEntrances(doorCfg, { data, terrain, lc, founders, list: blds.list, stairs, phone: isPhone }); scene.add(entrances.group); const library = buildLibrary(data, entrances, terrain, { stairs, phone: isPhone }); if (library) { scene.add(library.group); sky.onChange(n => library.setNight(n)); } sky.onChange(n => entrances.setNight(n));
  progress(3); await nextFrame();
  const trees = buildTrees(data, env, lc, founders, terrain, { phone: isPhone }); scene.add(trees.group);
  await nextFrame();
  const furniture = buildFurniture(data, lc, founders, terrain); scene.add(furniture);
  const entrance = buildEntrance(data, lc, terrain); scene.add(entrance.group);
  const extras = buildExtras(data, terrain); scene.add(extras);
  await nextFrame();
  const bridge = env.footbridge ? new Footbridge(env.footbridge, terrain) : null;
  const surroundings = buildEnvironment(env, data, lc, founders, terrain, { bridge, phone: isPhone, stairs }); scene.add(surroundings.group); if (square) scene.add(square.build(ground.near, stairs, isPhone)); for (const f of founders.flights) stairs.flight(f); scene.add(stairs.finish());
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
  const chosen = remembered.get('rhul-view'), resume = place.take(); look.setLevel(['full', 'light', 'off'].includes(chosen.look) ? chosen.look : chosen.less ? (device.look === 'full' ? 'light' : 'off') : device.look); // less: the graphics processor gave up once with more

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
  progress(4); await nextFrame();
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
  const roadSigns = buildCrossingSigns({ env, data, terrain, lc, grid, trees }); scene.add(roadSigns);
  scene.updateMatrixWorld(true);
  const box = new T.Box3();
  for (const g2 of [entrance.group, extras]) g2.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; if (o.material && o.material.transparent) return;
    for (let q = o; q; q = q.parent) if (q.userData.noCollide) return; // gates stand open against the piers
    box.setFromObject(o); const gy = terrain.sample((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2); if (box.max.y - gy < 0.9 || box.min.y - gy > 1.0) return; if (box.max.x - box.min.x > 20 || box.max.z - box.min.z > 20) return;
    grid.fillPolygon([[[box.min.x, box.min.z], [box.max.x, box.min.z], [box.max.x, box.max.z], [box.min.x, box.max.z]]], { height: Math.max(0, box.max.y) });
  });
  // bake small static props into one mesh per material (fewer draw calls)
  grid.walls(founders.group); grid.walls(blds.group);
  flatten(entrance.group); flatten(extras); flatten(furniture); flatten(surroundings.group, { keep: o => surroundings.arms.includes(o) || o.isPoints || !!(o.userData && o.userData.keep) }); flatten(founders.group, { keep: o => /^statue:|Queen/.test(o.name) }); flatten(blds.group.getObjectByName('chimneys'));

  // ---------------------------------------------------------------- car, traffic, people
  let car = null; // the visitor's vehicle, chosen in garage.js once the driver and the fleet exist
  const router = new Router(data.roads, data.access, { oneway: env.oneway, permit: env.permit_gates });
  // pedestrian-only zones (campus.json, access register) are closed to the car in every mode, and so are the two quads
  const walkOnly = (data.access || []).filter(a => a.status === 'pedestrian' && a.pts.length > 1);
  const noEntry = (x, z) => {
    for (const a of walkOnly) for (let i = 0; i < a.pts.length - 1; i++) if (distToSegment(x, z, a.pts[i][0], a.pts[i][1], a.pts[i + 1][0], a.pts[i + 1][1]) < a.w / 2) return lc.at(x, z) !== CLS.ROAD;
    return founders.quads.some(q => pointInPoly(x, z, q));
  };
  const driver = new Driver({ grid, lc, a30: data.routes.A30, roadEdges: data.roads.edges, terrain, noEntry, noEntryLines: env.no_entry });
  driver.under = under;
  driver.place(entrance.start.x, entrance.start.z, entrance.start.h); if (resume && resume.h !== undefined) { const q = [driver.x, driver.z, driver.h]; driver.place(resume.x, resume.z, +resume.h || 0); if (grid.isSolid(driver.x, driver.z)) driver.place(...q); }
  progress(5); await nextFrame();
  let play = null, comings = null; const movers = () => play && play.foot ? [play.mover] : [driver]; // what people on the paths have to look out for: the visitor, in the car or on foot
  const junction = buildJunction(env, scene, terrain, grid, { phone: isPhone }), traffic = buildTraffic(data, scene, terrain, { env, junction, router, lc, grid, phone: isPhone });
  const walkers = buildWalkers(data, scene, { surface: (x, z, e) => under && e && [].concat(e[6] || []).includes(env.underpass.way) && under.inside(x, z) ? under.floor(x, z) : (bridge && e && BRIDGE.includes(e[6]) && bridge.height(x, z)) || stairs.surface(x, z) }, isPhone ? 14 : 40, grid, [...BRIDGE, 781, env.underpass ? env.underpass.way : -1], (x, z) => lc.at(x, z) === 3 && !(under && under.inside(x, z))); { const own = junction.walkers; junction.walkers = () => own().concat(walkers.onRoad(), comings ? comings.onRoad() : [], play ? play.onRoad() : []); const step = junction.update; junction.update = (dt, cam, cars = []) => { step(dt, cam, cars); const all = cars.concat(driver), about = movers(); walkers.update(dt, all, about); if (comings) comings.update(dt, all, about); }; } // everybody on foot moves together, so that nobody stands still in a road
  const football = buildFootball(env, scene, terrain, isPhone), tennis = buildTennis(env, scene, terrain, isPhone), gridiron = buildGridiron(env, scene, terrain, isPhone), onlookers = buildOnlookers(env, data, scene, terrain, { lc, grid, phone: isPhone, gridiron, football, tennis }); for (const [x, z] of (tennis.solid || []).concat(gridiron.solid || [])) grid.fillCircle(x, z, 0.15, true);
  for (const [x, z] of football.solid || []) grid.fillCircle(x, z, 0.15, true);

  const students = buildStudents({ env, data, scene, terrain, lc, grid, stairs, founders, square, phone: isPhone });
  const walk = new WalkRouter(walkNet); comings = buildComings({ bridge, fields: [env.american_football && { ...env.american_football, L: 110, W: 49 }, ...(env.football || [])].filter(Boolean), scene, walk, entrances, lc, grid, stairs, under, terrain, phone: isPhone, clear: l => { for (let i = 1; i < l.pts.length; i++) { const [a, b] = [l.pts[i - 1], l.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l.kind[i] === 3) continue; for (let q = 0; q < L; q += 0.5) if (i > 2 && i < l.pts.length - 2 && grid.isSolid(a[0] + (b[0] - a[0]) * q / L, a[1] + (b[1] - a[1]) * q / L, true)) return false; } return true; } }); sky.onChange(n => comings.setShare(n > 0.55 ? 0.35 : 1));
  const gathering = buildGathering({ scene, terrain, lc, grid, doors: entrances.doors, walk, people: students.people, phone: isPhone }); sky.onChange(n => gathering.setNight(n));
  const wild = buildWildlife({ env, data, scene, terrain, lc, grid, stairs, trees, founders, students, phone: isPhone }); wild.block(grid); sky.onChange(n => wild.setNight(n));

  // the shuttle bus and the security cars. The logo is only shown if the owner has added the university's file (assets/README.md)
  const logo = await logoLater;
  const fleet = buildFleet({ data, env, scene, terrain, router, lc, grid, junction, phone: isPhone, logo }); fleet.share(traffic.vehicles); for (const c of fleet.cars) c.gives = c.gives.concat(traffic.sideRoads(c.path)); /* the security cars give way at the same side roads as everybody else */ driver.dyn = (x, z) => fleet.hits(x, z) || junction.onIsland(x, z);
  car = buildGarage({ scene, driver, fleet });
  sky.onChange(n => { car.setNight(play ? play.lamps(n) : n); fleet.setNight(n); traffic.setNight(n); students.setNight(n); if (sky.hour !== null) traffic.setHour(sky.hour); }); if (sky.hour !== null) traffic.setHour(sky.hour);
  // ---------------------------------------------------------------- cameras, map, tour
  const rig = new CameraRig(camera, canvas, grid, terrain);
  rig.under = under; rig.still = reduceMotion;
  let professor = null;
  const sound = new Sound(), nearPeople = (x, z, r) => { const o = []; for (const l of [walkers.walkers, students.people, comings.people, gathering.people, professor ? [professor] : []]) for (const q of l) if (!q.away && !q.gone && Math.abs(q.x - x) < r && Math.abs(q.z - z) < r) o.push(q); return o; };
  rig.pos.set(driver.x - 260, 270, driver.z + 160); rig.target.set(founders.features.lanternTower[0], founders.y0, founders.features.lanternTower[1]);
  camera.position.copy(rig.pos); camera.lookAt(rig.target);
  rig.setMode('chase', { force: true }); rig.blend = reduceMotion ? 1 : 0;
  const map = new CampusMap({ env, doors: entrances.doors, bus8: traffic.buses.map(b => b.r.path.pts),  mini: $('minimap'), big: $('bigmap'), bigWrap: $('mapPanel'), data, lc, items, onSelect: (it, o) => { selectItem(it, o); const g = it && goalOf(it.entry || null, it.kind ? it : null); pick(g, g ? g.name : '', () => { map.setOpen(false); selectItem(it, { fromSearch: true }); }); }, getCar: () => rig.mode === 'drone' ? { x: rig.drone.pos.x, z: rig.drone.pos.z, h: rig.drone.yaw } : play && play.foot ? play.walker : driver, getParked: () => rig.mode === 'drone' || (play && play.foot) ? driver : null, getGoal: () => play && play.guide.active ? play.guide.at(play.guide.active.total) : null, getRoute: () => (play && play.guide.route) || tour.route, getTraffic: () => traffic.vehicles.filter(v => v.mode !== 'away').map(v => v.isBus ? { x: v.x, z: v.z, c: '#7b3fb0', r: 1.5 } : { x: v.x, z: v.z }).concat(fleet.agents.filter(a => a.mode !== 'away').map((a, i) => ({ x: a.x, z: a.z, c: a === fleet.bus ? '#1f5fd0' : '#ffffff', r: a === fleet.bus ? 1.5 : 1.2 }))) });
  map.points = points;
  const tour = new Tour({ router, driver, rig, foliage: trees.foliage, junction, onStop: s => { showEntry(s.entry, { auto: true }); highlight(s.item || null); }, onState: st => tourUI(st) });
  play = buildPlay({ bridge, scene, driver, car, rig, tour, router, walk, grid, lc, terrain, stairs, under, env, phone: isPhone, near: nearPeople, vehicles: fleet, sound, square, games: { tennis, football, gridiron }, landmarks: buildLandmarks({ founders, entrance, env, data, entrances, scene, ground: terrain }), say: m => toast(m), onChange: () => modeUI(), onGuide: (st, S) => guideUI(st, S) });
  // Professor Chris Mitchell, outside the Bedford Building, where the university gives the office of the Information Security Group. A simulated character (professor.js)
  { const d = entrances.doors.find(q => q.building === 'bedford' && /Main/.test(q.role || '')); if (d) { const w = play.walker; professor = buildProfessor({ scene, door: d, walker: w, surface: (x, z) => terrain.surface(x, z), phone: isPhone, near: nearPeople }); play.landmarks.push(Object.defineProperties({ id: 'professor', name: PROF, talk: true, r: 4.6, up: 1.50, dist: 1.75, pitch: 0.03, brief: '' }, { at: { get: () => professor.at }, yaw: { get: () => professor.h + 0.42 }, y: { get: () => professor.y } })); } }
  rig.walker = play.walker; const here = () => play.foot ? play.walker : driver;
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
  // ---- going somewhere: walking or driving, by oneself or shown the way
  const goalOf = (e, item) => { const it = item || (e && e.ref.building ? itemFor(e.ref.building) : null), p = it ? it.centre : e && entryPos(e); if (!p) return null; return { name: e ? e.name : it.b.data.name || 'Building ' + it.key, building: it ? it.key : undefined, x: p[0], z: p[1] }; };
  const timeText = m => m ? metres(m.metres) + ' · ' + minutes(m.seconds) : 'no way found';
  function travel(goal, box) { const m = play.estimate(goal), w = box.querySelector('[data-act="walk"] i'), d = box.querySelector('[data-act="drive"] i'); if (w) w.textContent = timeText(m.walk) + (m.walk && m.walk.steps ? ' · steps' : ''); if (d) d.textContent = timeText(m.drive) + (m.drive && m.drive.short > 60 ? ', then ' + metres(m.drive.short) + ' on foot' : ''); return m; }
  function go(goal, mode) { map.setOpen(false); started(); if (!play.lead(goal, mode)) { toast(mode === 'walk' ? (play.S.noSteps ? 'No way without steps is known. Allow steps to see the way.' : 'No way on foot is known.') : 'No road leads there.'); return false; } hideCard(); toast((mode === 'walk' ? 'Follow the arrows on foot to ' : 'Follow the arrows by road to ') + goal.name + '.'); return true; }
  let lastMile = null; function driveThere(x, z, name) { map.setOpen(false); started(); if (!shortOnes()) return; play.guide.stop(); if (play.foot) play.getIn(true); const run = () => { if (tour.driveTo(x, z, name)) { rig.setMode('chase'); modeUI(); lastMile = goalNow(x, z, name); toast('Driving to ' + name + ' by road. Press any driving key to take over.'); } else toast('No road leads there.'); }; if (play.foot) { play.seated(); } run(); }
  const goalNow = (x, z, name) => { const it = items.find(i => i.centre && Math.hypot(i.centre[0] - x, i.centre[1] - z) < 0.5); return { name, building: it ? it.key : undefined, x, z }; };
  // what is known about a building from published lists, its entrances, and what stands next to it
  const list = a => '<ul class="plain">' + a.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>', src = q => `<a href="${q.url}" target="_blank" rel="noopener">${esc(q.label)}</a>`;
  const accessOf = d => { const q = d.look || {}; return d.gate ? 'way through to the quads' : q.ramp && (q.ramp !== 'front' || q.rampfront) ? 'ramp' + (q.steps ? ' and steps' : '') : q.steps ? q.steps + (q.steps > 1 ? ' steps' : ' step') + (/^AccessAble/.test(d.evidence || '') ? '' : ', not confirmed') : /^AccessAble/.test(d.evidence || '') ? (/step|ramp/i.test(d.evidence) ? 'steps or ramp, see the survey' : 'no steps reported') : 'access not confirmed'; };
  function factsHTML(it) {
    if (!it) return ''; const f = FACTS[it.key] || {}, seen = {}, D = entrances.doors.filter(d => d.building === it.key && d.role); D.forEach(d => { const k = d.role.replace(/^(.)/, c => c.toUpperCase()) + ' (' + accessOf(d) + ')'; seen[k] = (seen[k] || 0) + 1; }); const dl = Object.entries(seen).map(([k, n]) => n > 1 ? n + ' × ' + k : k); let h = '';
    if (f.F) h += `<details open><summary>Facilities</summary>${list(f.F)}<p class="sources">${src(FACT_SRC.F)}</p></details>`; if (f.D) h += `<details><summary>Departments</summary>${list(f.D)}<p class="sources">${src(FACT_SRC.D)}</p></details>`;
    if (dl.length || f.A) h += `<details><summary>Entrances and access</summary>${dl.length ? list(dl) : ''}${f.A ? (f.A.text.length ? list(f.A.text) : '') + `<p class="sources">${src({ url: f.A.url, label: /accessable/.test(f.A.url) ? 'Full AccessAble guide' : 'University access page' })}</p>` : ''}<p>Check before you travel: published access details can change.</p></details>`;
    const by = items.filter(i => i !== it && i.kind !== 'sport' && i.centre && (i.entry || (i.b && i.b.data.name)) && i.label).map(i => [Math.hypot(i.centre[0] - it.centre[0], i.centre[1] - it.centre[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 4); if (by.length) h += `<details><summary>Nearby</summary><div class="near">${by.map(([, i]) => `<button class="btn small ghost" data-near="${esc(i.key)}">${esc(i.entry ? i.entry.name : i.b.data.name)}</button>`).join('')}</div></details>`;
    return h;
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
    const it = item || (e && e.ref.building ? itemFor(e.ref.building) : null), goal = goalOf(e, item), title = e ? e.name : item.b.data.name || 'Building ' + item.key;
    html = html.replace('<p class="sources">', factsHTML(it) + '<p class="sources">'); if (!/class="sources"/.test(html)) html += factsHTML(it);
    html = `<button class="btn small ghost x" data-act="close" aria-label="Close panel">Close</button>` + html + `<div class="go">${goal ? '<button class="btn small" data-act="walk">Walk there <i></i></button><button class="btn small" data-act="drive">Drive there <i></i></button><button class="btn small ghost" data-act="steer">Drive it myself</button>' : ''}<button class="btn small ghost" data-act="focus">Focus camera</button></div>`;
    cardBody.innerHTML = html; card.classList.remove('brief'); card.classList.add('on'); card.dataset.key = key; card.scrollTop = 0; if (goal) travel(goal, cardBody);
    cardBody.querySelectorAll('[data-near]').forEach(b => { b.onclick = () => { const q = itemFor(b.dataset.near); if (q) selectItem(q); }; }); if (goal) { cardBody.querySelector('[data-act="walk"]').onclick = () => go(goal, 'walk'); cardBody.querySelector('[data-act="steer"]').onclick = () => go(goal, 'drive'); }
    cardBody.querySelector('[data-act="focus"]').onclick = () => focusOn(e, item);
    cardBody.querySelector('[data-act="drive"]').onclick = () => { const p = item ? item.centre : entryPos(e); if (p) driveThere(p[0], p[1], title); };
    cardBody.querySelector('[data-act="close"]').onclick = () => { dismissed = key; hideCard(); highlight(null); };
  }
  // an entrance: what is known about the door itself. No interiors are modelled, so ENTER opens this panel instead
  function showEntrance(d) {
    const it = itemFor(d.building), q = d.look || {}, seen = /^AccessAble/.test(d.evidence || ''), access = d.gate ? 'Way through to the quadrangles.' : q.ramp && (q.ramp !== 'front' || q.rampfront) ? `Ramp${q.steps ? ` and ${q.steps} steps` : ''} at this door.` : q.steps ? `${q.steps} step${q.steps > 1 ? 's' : ''} up to this door${seen ? '' : ', as drawn; not confirmed'}.` : seen && /step|ramp/i.test(d.evidence) ? 'The access survey mentions steps or a ramp at this entrance; see the note below.' : seen ? 'No steps reported at this door.' : 'Step-free access is not confirmed here.';
    shownKey = 'door'; dismissed = null; cardBody.innerHTML = `<p class="eyebrow"><span class="conf ${d.confidence === 'high' ? 'conf-map' : 'conf-unnamed'}">${{ high: 'Entrance photographed', medium: 'Entrance partly confirmed', low: 'Entrance place inferred' }[d.confidence] || 'Entrance'}</span></p><h2>${esc(d.name || '')}</h2><p class="func">${esc(d.role || 'Entrance')}</p><p>${esc(access)}${q.auto ? ' Automatic doors.' : ''}</p><p>You are at the door. The inside of this building is not modelled, so this is as far as you can go; the panel tells you what is known.</p><p class="sig">${esc(d.evidence || '')}.</p><div class="card-actions"><button class="btn small" data-act="about">About the building</button><button class="btn small ghost" data-act="close" aria-label="Close panel">Close</button></div>`;
    card.classList.add('on'); card.dataset.key = 'door'; cardBody.querySelector('[data-act="about"]').onclick = () => { const e = ENTRIES.find(e => e.ref.building === d.building); if (it) selectItem(it); else if (e) showEntry(e); }; cardBody.querySelector('[data-act="close"]').onclick = () => hideCard();
  }
  // one line at the bottom of the picture: what can be done here
  const enterEl = $('enter'), eBtn = $('enterBtn'), xBtn = $('carHere'); let atDoor = null, atMark = null, promptKey = '';
  let atSeat = null, atHouse = null;
  const act = () => { if (play.S.seat) { play.stand(); return; } if (play.S.inspecting) { if (professor && professor.talking) endTalk(); else { play.leave(); if (shownKey && String(shownKey).startsWith('mark:')) hideCard(); } return; } if (atSeat) { play.sit(atSeat); return; } if (atDoor && !(atMark && play.foot && atMark.closer)) showEntrance(atDoor); else if (atMark) lookAt(atMark); else if (atHouse) { const it = atHouse; map.selected = null; selectItem(it); } else if (lastMile && lastMile.ready) { const g = lastMile; lastMile = null; go(g, 'walk'); } };
  eBtn.onclick = act; xBtn.onclick = () => carKey();
  // talking: a panel with subjects to choose from. The answers are facts about him with their sources, told in the third person; he is never given words of his own
  function talk() {
    const P = professor; started(); map.setOpen(false); if (play.guide.active) play.guide.stop(); shownKey = 'mark:professor'; dismissed = null; const asked = new Set(['real']);
    const show = id => { const q = TOPICS.find(t => t.id === id); asked.add(id); if (q) P.answer(); $('talkText').innerHTML = q ? `<h3>${esc(q.ask)}</h3>${q.text.map(t => `<p>${esc(t)}</p>`).join('')}${q.src.length ? `<p class="sources">Sources: ${q.src.map(u => `<a href="${u.url}" target="_blank" rel="noopener">${esc(u.label)}</a>`).join(' · ')}</p>` : ''}` : '<p>The professor turns to you and nods. What would you like to know?</p>'; for (const b of cardBody.querySelectorAll('[data-topic]')) { b.setAttribute('aria-pressed', String(b.dataset.topic === id)); b.classList.toggle('seen', asked.has(b.dataset.topic) && b.dataset.topic !== id); } };
    cardBody.innerHTML = `<button class="btn small ghost x" data-act="close" aria-label="End the conversation">Close</button><h2>${esc(PROF)}</h2><p class="func">${esc(PROF_ROLE)}</p><div id="talkText" aria-live="polite"></div><div class="topics" role="group" aria-label="Ask about">${TOPICS.map(t => `<button class="btn small" type="button" data-topic="${t.id}" aria-pressed="false">${esc(t.ask)}</button>`).join('')}</div><p class="fine">Simulated character in an independent project. Professor Mitchell has not taken part in it or endorsed it, and this is not an official university service.</p>`;
    card.classList.add('on', 'talk'); card.classList.remove('brief'); card.dataset.key = shownKey; card.scrollTop = 0; for (const b of cardBody.querySelectorAll('[data-topic]')) b.onclick = () => show(b.dataset.topic); cardBody.querySelector('[data-act="close"]').onclick = endTalk; show(null); P.start(); play.inspect(play.landmarks.find(l => l.talk)); const f = cardBody.querySelector('[data-topic]'); if (f && !isPhone) f.focus({ preventScroll: true });
  }
  function endTalk() { if (professor) professor.stop(); play.leave(); hideCard(); }
  function lookAt(l) {
    if (l.talk) return talk(); started(); map.setOpen(false); if (play.S.seat) play.stand(); const e = l.entry, game = l.sport && play.sport.has(l.sport); shownKey = 'mark:' + l.id; dismissed = null; const by = nearMarks(l);
    cardBody.innerHTML = `<h2>${esc(l.name)}</h2>` + (game ? '<div class="score" id="score"><small></small><b></b><span></span></div>' + `<div class="card-actions" role="group" aria-label="Where to watch from">${Object.entries(play.sport.names).map(([k, n]) => `<button class="btn small" data-from="${k}" type="button">${n}</button>`).join('')}${l.sport === 'tennis' ? '<button class="btn small ghost" data-act="other" type="button">Other court</button>' : ''}</div>` : '') + `<p>${esc(l.brief)}</p>${l.func ? `<p class="sig">${esc(l.func)}</p>` : ''}` + (l.photo ? `<p class="sources">Real photographs: <a href="${l.photo[1]}" target="_blank" rel="noopener">${esc(l.photo[0])}</a></p>` : '') +
      `<div class="card-actions">${e ? '<button class="btn small" data-act="more">More about it</button>' : ''}<button class="btn small ghost" data-act="back">Go back</button></div>` + (by.length ? `<details open><summary>Nearby</summary><div class="near">${by.map(([d, q]) => `<button class="btn small ghost" data-mark="${esc(q.id)}">${esc(q.name)} <i>${metres(d)}</i></button>`).join('')}</div></details>` : '');
    card.classList.remove('talk'); card.classList.add('on', 'brief'); card.dataset.key = shownKey; const on = (a, f) => { const b = cardBody.querySelector(`[data-act="${a}"]`); if (b) b.onclick = f; }; on('more', () => { card.classList.remove('brief'); showEntry(e); }); on('back', () => { play.leave(); hideCard(); });
    cardBody.querySelectorAll('[data-mark]').forEach(b => { b.onclick = () => { const q = play.landmarks.find(m => m.id === b.dataset.mark); play.leave(); hideCard(); go({ name: q.name, x: q.at[0], z: q.at[1] }, play.foot ? 'walk' : 'drive'); }; });
    play.inspect(l); if (!game) return; const from = v => { play.sport.look(v, rig.orbit); cardBody.querySelectorAll('[data-from]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.from === v))); }; cardBody.querySelectorAll('[data-from]').forEach(b => { b.onclick = () => from(b.dataset.from); }); from(play.sport.S.view); on('other', () => { play.sport.next(); play.sport.look(play.sport.S.view, rig.orbit); scoreLine(); }); scoreLine();
  }
  function scoreLine() { const l = play.S.inspecting, b = $('score'); if (!b || !l || !l.sport) return; const t = play.sport.text(l.sport), h = t.title + '|' + t.score + '|' + t.more; if (b.dataset.h === h) return; b.dataset.h = h; b.children[0].textContent = t.title; b.children[1].textContent = t.score; b.children[2].textContent = t.more; }
  // the building one stands beside, by its walls and not by its middle. Only buildings whose name is known
  function houseBy(x, z) { for (const r of [2, 5, 8]) for (let a = 0; a < 6.28; a += 0.524) { const o = grid.ownerAt(x + Math.cos(a) * r, z + Math.sin(a) * r); if (o >= 0 && items[o] && (items[o].entry || (items[o].b && items[o].b.data.name))) return items[o]; } return null; }
  // what else is near a landmark, and how far it is
  const nearMarks = l => play.landmarks.filter(q => q !== l && !q.talk).map(q => [Math.hypot(q.at[0] - l.at[0], q.at[1] - l.at[1]), q]).filter(q => q[0] > 12).sort((a, b) => a[0] - b[0]).slice(0, 3);
  function doorPrompt() {
    const fly = rig.mode === 'drone', m = here(), x = fly ? camera.position.x : m.x, z = fly ? camera.position.z : m.z, look = !!play.S.inspecting, busy = !hasStarted || map.open || tour.active || !!tour.autopilot || play.S.boarding || (!fly && !look && ((!play.foot && Math.abs(driver.v) > 7) || rig.mode === 'orbit')) || (fly && camera.position.y - terrain.sample(x, z) > 14);
    const d = busy || look ? null : entrances.near(x, z, fly ? 14 : play.foot ? 5 : 20); let l = busy || look || fly ? null : play.landmark(); if (l) { l.closer = !d || Math.hypot(l.at[0] - x, l.at[1] - z) < Math.hypot(d.out[0] - x, d.out[1] - z); } const c = play.foot && !busy && !look && !fly && play.inCar(x, z, 2.2); if (d !== atDoor && shownKey === 'door' && !d) hideCard(); atDoor = d; atMark = l; const seated = play.S.seat; atSeat = busy || look || fly || seated ? null : play.seatNear();
    atHouse = busy || look || fly || d || l || seated || atSeat || c || !play.foot || selected || play.guide.active || card.classList.contains('on') ? null : houseBy(x, z);
    const end = lastMile && lastMile.ready && !busy && !look && !d && !l, useDoor = d && !(l && play.foot && l.closer), key = seated ? 'seated' : atSeat ? 'seat' + atSeat.on : look ? 'look' : end ? 'end' : (useDoor ? 'd' + d.name + d.x : l ? 'l' + l.id : atHouse ? 'h' + atHouse.key : '') + (c ? '|c' : ''); if (key === promptKey) return; promptKey = key; enterEl.hidden = !key; if (!key) return;
    const say = (n, b) => { $('enterName').textContent = n; eBtn.hidden = !b; if (b) eBtn.innerHTML = b + ' <kbd>E</kbd>'; }; if (seated) say('Sitting down', 'Stand up'); else if (atSeat) say(atSeat.on, 'Sit down'); else if (look) say(play.S.inspecting.name, professor && professor.talking ? 'Goodbye' : 'Go back'); else if (end) say(lastMile.name + ': the last ' + metres(lastMile.left) + ' are on foot', 'Walk there'); else if (useDoor) say(d.name + (d.role && !/^Main/.test(d.role) ? ' · ' + d.role : ''), 'Enter'); else if (l) say(l.name, l.talk ? 'Talk' : l.sport && play.sport.has(l.sport) ? 'Watch' : 'Look closer'); else if (atHouse) say(atHouse.entry ? atHouse.entry.name : atHouse.b.data.name, 'About it'); else say('Your car', ''); xBtn.hidden = !c;
  }
  function hideCard() { if (play && play.S.inspecting && play.S.inspecting.sport && shownKey === 'mark:' + play.S.inspecting.id) play.leave(); card.classList.remove('on', 'brief', 'talk'); shownKey = null; }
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
  const isTyping = e => { const t = e.target; return t && ((t.tagName === 'INPUT' && t.type !== 'checkbox' && t.type !== 'range') || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); };
  const DRIVE = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'space', shift: 'shift', q: 'q', e: 'e' };
  addEventListener('keydown', e => {
    if (paused && !isTyping(e)) { if (!$('garage').hidden) { if (e.key === 'Escape') openGarage(false); return; } if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { e.preventDefault(); if ($('help').hidden) pause(false); else $('help').hidden = true; } return; }
    if (isTyping(e)) { if (e.key === 'Escape') e.target.blur(); return; }
    const k = e.key.toLowerCase();
    if (DRIVE[k]) {
      keys[DRIVE[k]] = true; if (['up', 'down', 'left', 'right'].includes(DRIVE[k])) keys.arrows = k.startsWith('arrow'); if (k !== 'shift') e.preventDefault();
      if (['up', 'down', 'left', 'right', 'space'].includes(DRIVE[k]) && rig.mode !== 'drone' && !play.foot) { takeOver(); if (play.S.inspecting) { play.leave(); hideCard(); } }
      started();
    }
    if (e.repeat) return;
    if ((k === 'e' && rig.mode !== 'drone') || (k === 'enter' && document.activeElement === document.body)) { if (!enterEl.hidden) act(); }
    else if (k === 'x') carKey();
    else if (k === ',' || k === '<') blink(1); else if (k === '.' || k === '>') blink(-1); else if (k === '/') blink(0);
    else if (k === 'j') { setLamps(LAMPS[(LAMPS.indexOf(play.S.lamps) + 1) % 3]); toast('Headlights: ' + play.S.lamps + '.'); } else if (k === 'u') setSound(!sound.on); else if (k === 'v') { if (play.guide.active) play.guide.stop(); else if (atMark || atDoor) act(); }
    else if (k === 'b' && play.guide.active) $('guideAuto').click();
    else if (k === 'c') { cycleCam(); }
    else if (k >= '1' && k <= '4') { const m = views()[+k - 1]; play.S.inspecting = null; if (m === 'orbit') rig.setMode('orbit', { target: [here().x, 1.5, here().z], dist: play.foot ? 14 : 30 }); else rig.setMode(m); keepView(m); setCamButton(); }
    else if (k === 'm') { map.setOpen(!map.open); }
    else if (k === 'p' && tour.active) { tour.pause(); }
    else if (k === 'y') openGarage($('garage').hidden);
    else if (k === 'p') pause(true);
    else if (k === 'escape') { if (!$('garage').hidden) openGarage(false); else if (map.open) map.setOpen(false); else if ($('help').hidden === false) $('help').hidden = true; else if (document.body.classList.contains('more-open')) closeMore(); else if (professor && professor.talking) endTalk(); else if (play.S.inspecting) { play.leave(); hideCard(); } else if (card.classList.contains('on') || selected) { hideCard(); highlight(null); } else pause(true); }
    else if (k === 'r') $('resetBtn').click();
    else if (k === 't') { toggleTour(); }
    else if (k === 'n' && tour.active) { tour.skip(); }
    else if (k === 'l') { nextTime(); }
    else if (k === 'k') { if (look.ok) nextGrade(); }
    else if (k === 'g') { if (look.ok) nextLook(); }
    else if (k === 'f') { setRoadRules(!driver.roadRules); }
    else if (k === 'h' || k === '?') { $('help').hidden = !$('help').hidden; }
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (DRIVE[k]) keys[DRIVE[k]] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const touch = { up: false, down: false, left: false, right: false };
  document.querySelectorAll('[data-pad]').forEach(b => {
    const k = b.dataset.pad;
    const on = e => { e.preventDefault(); touch[k] = true; b.classList.add('on'); if (rig.mode !== 'drone' && !play.foot) takeOver(); started(); };
    const off = e => { e.preventDefault(); touch[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
  function takeOver() { if (tour.active || tour.autopilot) { tour.stop('takeover'); toast('You have the wheel.'); lastMile = null; } }
  let hasStarted = false;
  function started() { if (!hasStarted) { hasStarted = true; $('hint').classList.add('hide'); if (shownKey === 'start') hideCard(); } }

  // ---------------------------------------------------------------- HUD controls
  const camBtn = $('camBtn');
  function setCamButton() { camBtn.textContent = (isPhone ? '' : 'View: ') + MODE_LABEL[rig.mode]; camBtn.setAttribute('aria-label', 'Camera view: ' + MODE_LABEL[rig.mode] + '. Press to change.'); }
  const views = () => play.foot ? FOOT_MODES : MODES, VIEW_HELP = { drone: ': arrows or WASD to fly, Q/E down/up, drag to look', orbit: ': drag to orbit, scroll or pinch to zoom', walk: ': drag to look round, scroll to come nearer', eyes: ': drag or use the left and right arrows to look round' };
  const keepView = m => { if (m === 'walk' || m === 'eyes') play.S.footMode = m; if (m === 'chase' || m === 'driver') play.S.carMode = m; };
  function cycleCam() { const V = views(), m = V[(V.indexOf(rig.mode) + 1) % V.length]; if (play.S.inspecting) { play.S.inspecting = null; hideCard(); } if (m === 'orbit') rig.setMode('orbit', { target: [here().x, 1.5, here().z], dist: play.foot ? 14 : 30 }); else rig.setMode(m); keepView(m); setCamButton(); toast(MODE_LABEL[m] + ' view' + (VIEW_HELP[m] || '')); }
  // in the car or on foot
  const footBtn = $('footBtn'), runBtn = $('runBtn');
  function carKey() { started(); if (tour.active) { exploreStop(); return; } if (!play.foot) { play.getOut(() => toast(coarse ? 'On foot. Walk with the pads, drag to look round.' : 'On foot. Walk with the arrow keys or WASD, hold Shift to run, X to get back in the car.')); return; } if (play.getIn()) return; const d = play.fetchCar(); toast(d === null ? 'There is no road near enough to bring the car to.' : 'Your car is now on the nearest road, ' + metres(d) + ' away.'); }
  footBtn.addEventListener('click', carKey); runBtn.addEventListener('click', () => { play.S.run = !play.S.run; runBtn.setAttribute('aria-pressed', String(play.S.run)); });
  function modeUI() { const f = play.foot; document.body.classList.toggle('on-foot', f); footBtn.textContent = f ? (isPhone ? 'Car' : 'Back to the car') : (isPhone ? 'Walk' : 'Get out and walk'); footBtn.title = f ? 'Get back in, or bring the car here if it is far away (X)' : 'Stop and get out of the car (X)'; runBtn.hidden = !f; setCamButton(); promptKey = '-'; }
  function exploreStop() { const s = tour.stops[tour.k]; if (play.foot) { play.getIn(true); play.seated(); tour.away(false); toast('Back to the tour.'); return; } const p = s.approach || s.focus; tour.away(true); if (play.standAt(p[0], p[1], s.focus)) toast('Look round on foot. The tour waits; press “Resume tour” to go on.'); else { tour.away(false); toast('There is no room to stand here.'); } }
  // ---- a pause: the campus stands still, the sound stops, and the way on is one press away
  let paused = false, pauseShot = 0; const pauseEl = $('pause'), garageEl = $('garage');
  function pause(v) {
    if (v === paused) return; if (v && !$('loading').hidden && !$('loading').classList.contains('done')) return; paused = v; pauseEl.hidden = !v; document.body.classList.toggle('paused', v); sound.rest(v); for (const k in keys) keys[k] = false; for (const k in touch) touch[k] = false; if (!v) { openGarage(false); canvas.focus({ preventScroll: true }); return; } started(); closeMore();
    const m = here(), h = houseBy(m.x, m.z), A = play.guide.active; $('pauseWhere').textContent = [play.foot ? 'On foot' : 'In the ' + car.spec.name.toLowerCase(), h ? 'beside ' + (h.entry ? h.entry.name : h.b.data.name) : '', tour.active ? `on the tour, stop ${tour.k + 1} of ${tour.stops.length}` : A ? 'on the way to ' + A.name : '', TIME_LABEL[timeNow].toLowerCase()].filter(Boolean).join(', ') + '.';
    $('pauseTour').textContent = tour.active ? 'End the tour' : 'Guided tour'; $('pauseGuide').hidden = !A; $('pauseGo').focus({ preventScroll: true });
  }
  const after = f => () => { pause(false); f(); };
  $('pauseGo').onclick = () => pause(false); $('pauseMap').onclick = after(() => map.setOpen(true)); $('pauseTour').onclick = after(toggleTour); $('pauseGate').onclick = after(toGate); $('pauseSet').onclick = after(() => { if (!document.body.classList.contains('more-open')) $('moreBtn').click(); }); $('pauseHelp').onclick = () => { $('help').hidden = false; }; $('pauseCar').onclick = () => openGarage(true); $('pauseGuide').onclick = after(() => play.guide.stop());
  pauseEl.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const L = [...pauseEl.querySelectorAll('button:not([hidden])')], i = L.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } });
  // ---- which vehicle
  const carList = $('carList'); carList.innerHTML = VEHICLES.map(q => `<button type="button" role="radio" data-car="${q.id}" aria-checked="false"><b>${q.name}</b><span>${q.what}</span></button>`).join('');
  function openGarage(v) { if (v && tour.active && !paused) { toast('End the tour first, then change the vehicle.'); return; } garageEl.hidden = !v; if (!v) { if (paused) $('pauseCar').focus({ preventScroll: true }); return; } closeMore(); started(); garageUI(); const b = carList.querySelector('[aria-checked="true"]'); if (b) b.focus({ preventScroll: true }); }
  function garageUI() { for (const b of carList.children) b.setAttribute('aria-checked', String(b.dataset.car === car.spec.id)); $('carNow').textContent = car.spec.name; }
  function chooseCar(id) { if (tour.active || tour.autopilot) tour.stop('vehicle'); const why = car.choose(id); garageUI(); if (why) { toast(why); return false; } car.root.position.set(driver.x, driver.y, driver.z); car.root.rotation.set(driver.pitch, driver.h, driver.roll, 'YXZ'); openGarage(false); if (paused) pause(false); toast(car.spec.name + '. ' + car.spec.what + '.'); return true; }
  for (const b of carList.children) b.onclick = () => chooseCar(b.dataset.car);
  carList.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const L = [...carList.children]; L[(L.indexOf(document.activeElement) + d + L.length) % L.length].focus(); });
  $('garageClose').onclick = () => openGarage(false); $('carBtn').onclick = () => openGarage(true); garageEl.addEventListener('pointerdown', e => { if (e.target === garageEl) openGarage(false); }); garageUI();
  // indicators and lamps
  const blink = side => { if (play.foot) return; if (side === 0) { play.signals.hazard = !play.signals.hazard; play.signals.side = 0; } else play.signals.set(side); };
  $('sigL').addEventListener('click', () => blink(1)); $('sigR').addEventListener('click', () => blink(-1)); const LAMPS = ['auto', 'on', 'off'];
  const setLamps = v => { play.S.lamps = v; car.setNight(play.lamps(sky.look ? sky.look.night : 0)); lampSeg.set(v); }, lampSeg = segments($('lampSeg'), [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']], setLamps, 'lampLab'); lampSeg.set(play.S.lamps);
  // being shown the way
  const gBar = $('guideBar'); function guideUI(st, S) { const A = st.active; gBar.hidden = !A; document.body.classList.toggle('guiding', !!A); if (!A) { if (st.why === 'near') toast('This is as near to ' + st.name + ' as one can get on foot here.'); if (st.why === 'arrived') { toast('You have arrived: ' + st.name + '.'); if (st.mode === 'drive') { const g = S.goal || lastGoal; if (g) { const e = play.estimate(g); if (e.walk && e.walk.metres > 25) lastMile = { ...g, ready: true, left: e.walk.metres }; } } } return; } lastGoal = A.goal; $('guideIcon').textContent = st.next ? st.next.icon : ''; $('guideNext').textContent = st.next ? (st.next.in > 8 ? 'In ' + metres(st.next.in) + ': ' : '') + st.next.text : ''; $('guideLeft').textContent = metres(st.left) + ' · ' + minutes(st.seconds) + ' to ' + A.name; const a = $('guideAuto'); a.textContent = A.mode === 'walk' ? (S.auto ? 'I will walk' : 'Walk for me') : 'Drive for me'; a.setAttribute('aria-pressed', String(!!S.auto)); const n = $('guideSteps'); n.hidden = A.mode !== 'walk'; n.setAttribute('aria-pressed', String(S.noSteps)); }
  let lastGoal = null; $('guideAuto').addEventListener('click', () => { const A = play.guide.active; if (!A) return; if (A.mode === 'walk') { play.S.auto = !play.S.auto; play.guide.emit(); } else driveThere(A.goal.x, A.goal.z, A.name); });
  $('guideSteps').addEventListener('click', () => { if (!play.noSteps(!play.S.noSteps)) toast('No way without steps is known from here.'); else toast(play.S.noSteps ? 'Ways without steps only.' : 'Ways with steps are allowed again.'); if (play.guide.active) play.guide.emit(); }); $('guideStop').addEventListener('click', () => play.guide.stop());
  // back to the main entrance, at once
  function toGate() { started(); tour.stop(); play.guide.stop(); play.S.inspecting = null; closeMore(); hideCard(); highlight(null); if (play.foot) play.standAt(entrance.start.x, entrance.start.z, [entrance.gate.x, entrance.gate.z]); else { driver.place(entrance.start.x, entrance.start.z, entrance.start.h); rig.setMode('chase', { force: true }); setCamButton(); } toast('Back at the main entrance.'); } $('gateBtn').addEventListener('click', toGate);
  camBtn.addEventListener('click', () => { cycleCam(); started(); });
  setCamButton();
  const tourBtn = $('tourBtn');
  // the tour and Drive There were proved with an ordinary car. A long vehicle cannot take every one of those corners
  const shortOnes = () => { if (!driver.big) return true; const was = driver.v; driver.v = 0; const why = car.choose('saloon'); if (why) { driver.v = was; toast(why); return false; } toast('The shuttle is too long for some of these corners, so the black saloon takes over.'); return true; };
  function toggleTour() { started(); if (!tour.active && !shortOnes()) return; play.guide.stop(); if (tour.active) tour.stop(); else { if (play.foot) { play.getIn(true); play.seated(); } hideCard(); tour.start(0); toast('Guided tour: the car drives itself along campus roads. Use the arrow keys or WASD to take over at any time.'); } }
  tourBtn.addEventListener('click', toggleTour);
  $('tourPause').addEventListener('click', () => tour.pause());
  $('tourSkip').addEventListener('click', () => tour.skip());
  $('tourStop').addEventListener('click', () => tour.stop()); $('tourBack').addEventListener('click', () => tour.back()); $('tourWalk').addEventListener('click', exploreStop); const tourPick = $('tourPick'); tour.stops.forEach((q, i) => { const o = document.createElement('option'); o.value = i; o.textContent = (i + 1) + '. ' + q.title; tourPick.appendChild(o); }); tourPick.addEventListener('change', () => { if (play.foot) { play.getIn(true); play.seated(); } tour.jump(+tourPick.value); tourPick.blur(); });
  function tourUI(st) {
    const bar = $('tourBar'), on = st.active || !!st.autopilot;
    bar.hidden = !on; tourBtn.setAttribute('aria-pressed', String(st.active)); tourBtn.textContent = st.active ? (isPhone ? 'Stop' : 'Stop tour') : (isPhone ? 'Tour' : 'Guided tour');
    for (const id of ['tourPause', 'tourSkip', 'tourBack', 'tourWalk', 'tourPick']) $(id).hidden = !st.active; if (st.active) tourPick.value = st.k; $('tourWalk').textContent = play && play.foot ? 'Resume tour' : 'Look round on foot'; if (st.active && play && play.foot) $('tourPause').hidden = true;
    $('tourPause').textContent = st.paused ? 'Resume' : 'Pause'; $('tourPause').classList.toggle('paused', !!st.paused); $('tourPause').title = (st.paused ? 'Resume' : 'Pause') + ' (P)';
    if (st.autopilot) $('tourTitle').textContent = 'Driving to ' + st.autopilot.label;
    else if (st.active) $('tourTitle').textContent = `Stop ${st.k + 1} of ${st.n}: ${st.stop.title}`;
    if (st.reason && st.reason.startsWith('arrived:')) { toast('Arrived: ' + st.reason.slice(8)); if (lastMile) { const e = play.estimate(lastMile); if (e.walk && e.walk.metres > 25) { lastMile.ready = true; lastMile.left = e.walk.metres; } } } else if (st.reason && !st.active) lastMile = null;
    if (st.reason === 'finished') toast('That was the tour. The car is yours.');
    if (!on) { setCamButton(); }
  }
  // tell the driver why the car stops at a pedestrian zone
  let lastZone = 0; const zoneNote = () => { if (driver.atNoEntry) { driver.atNoEntry = false; if (performance.now() - lastZone > 8000 && !tour.active && !tour.autopilot) toast(driver.noEntryText || 'Pedestrians only beyond this point.'); driver.noEntryText = null; lastZone = performance.now(); } };
  $('mapBtn').addEventListener('click', () => { map.setOpen(!map.open); started(); });
  $('mapClose').addEventListener('click', () => map.setOpen(false));
  $('mapFit').addEventListener('click', () => map.fitCampus());
  $('mapMe').addEventListener('click', () => map.centreOn(here().x, here().z, 2.4));
  $('mapIn').addEventListener('click', () => { const r = $('bigmap').getBoundingClientRect(); map.zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.4); });
  $('mapOut').addEventListener('click', () => { const r = $('bigmap').getBoundingClientRect(); map.zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.4); });
  $('minimap').addEventListener('click', () => { map.setOpen(true); started(); });
  $('minimap').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); map.setOpen(true); } });
  $('helpBtn').addEventListener('click', () => { $('help').hidden = !$('help').hidden; closeMore(); });
  const moreBtn = $('moreBtn'); $('moreClose').addEventListener('click', () => { closeMore(); moreBtn.focus(); }); const openSearch = () => { closeMore(); map.setOpen(true); searchIn.focus(); }; $('findBtn').addEventListener('click', openSearch); function closeMore() { document.body.classList.remove('more-open'); moreBtn.setAttribute('aria-expanded', 'false'); }
  moreBtn.addEventListener('click', () => { const o = document.body.classList.toggle('more-open'); moreBtn.setAttribute('aria-expanded', String(o)); });
  for (const id of ['resetBtn']) $(id).addEventListener('click', () => setTimeout(closeMore, 400)); canvas.addEventListener('pointerdown', closeMore);
  if (isPhone) tourBtn.textContent = 'Tour';
  $('helpClose').addEventListener('click', () => { $('help').hidden = true; });
  $('resetBtn').addEventListener('click', () => { tour.stop(); if (play.foot) { const d = play.fetchCar(); toast(d === null ? 'There is no road near enough to bring the car to.' : 'Your car is now on the nearest road, ' + metres(d) + ' away.'); } else { driver.resetToRoad(); toast('Car moved to the nearest road.'); } });
  function setRoadRules(v) { driver.roadRules = v; $('rulesBtn').checked = !v; toast(v ? 'Roads only: the car stays on campus roads and car parks.' : 'Free roam: footpaths, lawns and woods at walking pace.'); }
  $('rulesBtn').addEventListener('change', () => setRoadRules(!$('rulesBtn').checked));
  // time of day
  const TIME_LABEL = { morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', golden: 'Golden hour', sunset: 'Sunset', dusk: 'Dusk', night: 'Night' }, ALIAS = { day: 'afternoon', evening: 'night' };
  let timeNow = 'afternoon';
  const timeSeg = segments($('timeSeg'), Object.entries(TIME_LABEL), n => pickTime(n)); timeSeg.set(timeNow);
  function setTime(name, glide = 0) { name = ALIAS[name] || name; if (TIME_LABEL[name] === undefined) return; timeNow = name; sky.go(name, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : glide); timeSeg.set(name); }
  const pickTime = n => { setTime(n, 3); toast(TIME_LABEL[timeNow] + (timeNow === 'dusk' || timeNow === 'night' ? ': lamps on; which windows are lit is illustrative.' : '.')); }, nextTime = () => pickTime(TIMES[(TIMES.indexOf(timeNow) + 1) % TIMES.length]);
  // effects: full, light or off; stepped down by itself on slow devices until the visitor chooses
  // colour profiles, on top of the light of the hour
  const GRADES = Object.keys(PROFILES), GRADE_LABEL = { natural: 'Natural', cinematic: 'Cinematic', evening: 'Evening' }, LOOK_LABEL = { full: 'Full', light: 'Light', off: 'Off' }; let autoLook = !chosen.look;
  const pickGrade = k => { setGrade(k); remembered.put('rhul-view', { colour: k }); toast(look.level === 'off' ? 'Colour profiles need effects set to full or light.' : 'Colour: ' + GRADE_LABEL[k].toLowerCase() + '.'); }, nextGrade = () => pickGrade(GRADES[(GRADES.indexOf(look.profile) + 1) % GRADES.length]), gradeSeg = segments($('gradeSeg'), GRADES.map(k => [k, GRADE_LABEL[k]]), pickGrade, 'gradeLab');
  function setGrade(k) { look.profile = k; gradeSeg.set(k); }
  // blurred glass costs a little on every frame, so it goes with the effects: with them off, or on a phone, panels are plain and nearly solid
  const showLook = () => { lookSeg.set(look.level); gradeSeg.disable(!look.ok || look.level === 'off'); document.body.classList.toggle('no-blur', isPhone || look.level === 'off'); };
  const pickLook = l => { setLook(l); remembered.put('rhul-view', { look: look.level }); toast('Effects: ' + LOOK_LABEL[look.level].toLowerCase() + (look.level === 'off' ? ' (fastest).' : look.level === 'light' ? ': smaller reflections and softer shafts.' : ': reflections, light shafts, glow and colour.')); }, nextLook = () => pickLook(LEVELS[(LEVELS.indexOf(look.level) + 1) % LEVELS.length]), lookSeg = segments($('lookSeg'), LEVELS.map(k => [k, LOOK_LABEL[k]]), pickLook, 'lookLab'); if (!look.ok) lookSeg.disable(true);
  function setLook(l, auto = false) { if (!auto) autoLook = false; look.setLevel(l); if (detail) detail.set(look.level !== 'off'); showLook(); }
  setGrade(GRADES.includes(chosen.colour) ? chosen.colour : 'natural'); showLook(); if (detail) detail.set(look.level !== 'off');
  // how much traffic
  const trafSeg = segments($('trafSeg'), [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']], n => { setTraffic(n); toast('Traffic: ' + n + '. Cars already on the road finish their journeys.'); }, 'trafLab'), setTraffic = n => { traffic.density(n); junction.density(n); trafSeg.set(n); };
  setTraffic('normal');
  // shuttle panel
  const busPanel = $('busPanel'), busBtn = $('busBtn'), busList = $('busStops');
  busList.innerHTML = ['<li>Egham Station <i>off the map</i></li>', ...fleet.stops.map(s => `<li>${s.name} <i>${s.where}</i></li>`), '<li>Egham Station <i>off the map</i></li>'].join('');
  const openBus = v => { busPanel.hidden = !v; busBtn.setAttribute('aria-pressed', String(v)); if (v && innerWidth < 1061) hideCard(); busStatus(); };
  function busStatus() {
    if (busPanel.hidden) return; const s = fleet.status(), i = s.mode === 'away' ? 0 : s.index < 0 || s.index >= fleet.stops.length ? fleet.stops.length + 1 : s.index + 1;
    $('busNow').textContent = s.text + (s.mode === 'drive' ? ` · ${s.next} in ${s.metres > 950 ? (s.metres / 1000).toFixed(1) + ' km' : Math.round(s.metres / 10) * 10 + ' m'}` : ''); $('bus8Now').innerHTML = traffic.busStatus().map(b => `<li><b>To ${b.to}</b> ${b.text}</li>`).join(''); $('busWho').textContent = `${s.aboard} on board · ${s.waiting} waiting at the next stop`;
    [...busList.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'next' : ''; });
  }
  busBtn.addEventListener('click', () => { openBus(busPanel.hidden); setTimeout(closeMore, 150); }); $('busClose').addEventListener('click', () => openBus(false));
  $('busWatch').addEventListener('click', () => { if (tour.active) tour.stop(); if (fleet.bus.mode === 'away') { toast('The shuttle is off the map, at Egham Station. It will be back in a few seconds.'); return; } rig.setMode('orbit', { target: [fleet.bus.x, 1.4, fleet.bus.z], dist: 19, yaw: fleet.bus.h + 0.9, force: true }); rig.orbit.pitch = 0.24; watching = true; setCamButton(); });
  $('bus8Watch').addEventListener('click', () => { if (tour.active) tour.stop(); const b = traffic.buses.find(q => q.mode !== 'away'); if (!b) { toast('No number 8 is on the map at the moment. The next one comes within two minutes.'); return; } rig.setMode('orbit', { target: [b.x, 1.4, b.z], dist: 21, yaw: b.h + 0.9, force: true }); rig.orbit.pitch = 0.24; watching = b; setCamButton(); });
  const belowBar = () => document.body.style.setProperty('--below-bar', Math.ceil(document.querySelector('.hud-top .tools').getBoundingClientRect().bottom + 12) + 'px'); belowBar(); addEventListener('resize', belowBar); if (document.fonts && document.fonts.ready) document.fonts.ready.then(belowBar);
  // search
  const searchIn = $('mapSearch'), results = $('mapResults');
  const searchables = ENTRIES.concat(streets).map(e => ({ name: e.name, sub: e.id.startsWith('street:') ? 'Public road' : CONF_LABEL[e.conf], entry: e })).concat(items.filter(i => !i.entry && i.kind === 'building' && !i.b.data.identities && (!i.b.data.name || i.label || i.b.data.group)).map(i => ({ name: i.b.data.name || 'Building ' + i.key, sub: (ARCH[i.b.arch] || {}).label || '', item: i })), identities.map(d => ({ name: d.name, sub: (ARCH[d.item.b.arch] || {}).label || '', item: d.item })));
  for (const l of play.park.lots) if (!['9', '17'].includes(l.no)) searchables.push({ name: l.name, sub: l.bays.length ? l.bays.length + ' bays drawn here' : 'Sign on the map', lot: l, w0: ['parking', 'car park', 'cp' + l.no.toLowerCase(), 'cp ' + l.no.toLowerCase()] });
  if (professor) searchables.push({ name: PROF, sub: 'Simulated character, outside the Bedford Building', person: true, w0: ['isg', 'information security group', 'professor', 'prof'] });
  function runSearch() {
    const q = searchIn.value.trim().toLowerCase(); results.innerHTML = '';
    const known = s => { const f = FACTS[s.item ? s.item.key : s.entry && s.entry.ref.building] || {}; return (f.F || []).concat(f.D || []); };
    if (!q) { const hits = OFTEN.map(n => searchables.find(s => s.name === n)).filter(Boolean); results.hidden = !hits.length; fill(hits); return; }
    const ask = ALSO[q] || [q], hits = searchables.map(s => { const n = s.name.toLowerCase(), f = known(s).find(t => ask.some(w => t.toLowerCase().includes(w))); return s.person || s.lot ? (n.includes(q) || (q.length > 2 && s.w0.some(w => w.startsWith(q))) ? { ...s, w: 2.6 } : null) : f && f.toLowerCase() === q ? { ...s, sub: f, w: 4 } : n.includes(q) ? { ...s, w: n.startsWith(q) ? 3 : 2.5 } : f ? { ...s, sub: f, w: 2 } : s.entry && (s.entry.func + ' ' + s.entry.text.join(' ')).toLowerCase().includes(q) ? { ...s, w: 1 } : null; }).filter(Boolean).sort((x, y) => y.w - x.w).slice(0, 8);
    results.hidden = false;
    if (!hits.length) { results.innerHTML = '<li class="none">No match. Try part of the name, such as “Bourne” or “Reid”.</li>'; return; }
    fill(hits);
  }
  const OFTEN = ["Founder's Building", 'Emily Wilding Davison Building', "Founder's Square", 'International Building', 'Sports Centre', "Students' Union", 'The Hub', 'Main entrance gates and Gate Lodge'], ALSO = { food: ['dining', 'kitchen', 'caf', 'pub'], eat: ['dining', 'kitchen', 'caf'], coffee: ['caf'], cafe: ['caf'], doctor: ['gp surgery'], gym: ['fitness'], maths: ['mathematics'], shop: ['union shop'],  library: ['library'], careers: ['careers'], computing: ['computer science'] };
  function fill(hits) {
    results.innerHTML = ''; hits.forEach((h, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button"><b>${esc(h.name)}</b><span>${esc(h.sub)}</span></button>`; li.firstChild.onclick = () => choose(h); results.appendChild(li); if (!i) results.dataset.first = ''; });
    results._hits = hits;
  }
  // a car park: only what the maps say about it
  function parkCard(l, goal) { selectItem(null); shownKey = 'park'; cardBody.innerHTML = `<button class="btn small ghost x" data-act="close" aria-label="Close panel">Close</button><p class="eyebrow"><span class="conf conf-map">${esc(CONF_LABEL.map)}</span></p><h2>${esc(l.name)}</h2><p class="func">${l.bays.length ? l.bays.length + ' marked bays are drawn here, from OpenStreetMap. The real number may differ.' : 'The sign is on the map. No separate bays are drawn.'}</p><p>Who may park, and when, is not modelled. See the university’s own car park map before you travel.</p>${sourcesHTML(['rh_parking', 'osm'])}<div class="go"><button class="btn small" data-act="walk">Walk there <i></i></button><button class="btn small" data-act="drive">Drive there <i></i></button><button class="btn small ghost" data-act="steer">Drive it myself</button></div>`; card.classList.remove('brief', 'talk'); card.classList.add('on'); card.dataset.key = 'park'; card.scrollTop = 0; travel(goal, cardBody); const on = (a, f) => { cardBody.querySelector(`[data-act="${a}"]`).onclick = f; }; on('walk', () => go(goal, 'walk')); on('steer', () => go(goal, 'drive')); on('drive', () => driveThere(goal.x, goal.z, goal.name)); on('close', () => hideCard()); }
  // the place chosen on the map, and the ways there
  const goBar = $('mapGo'); let picked = null; function pick(goal, name, more) { picked = goal; goBar.hidden = !goal; if (!goal) return; $('mapGoName').textContent = name; travel(goal, goBar); goBar.querySelector('[data-act="walk"]').onclick = () => go(goal, 'walk'); goBar.querySelector('[data-act="drive"]').onclick = () => driveThere(goal.x, goal.z, goal.name); goBar.querySelector('[data-act="steer"]').onclick = () => go(goal, 'drive'); goBar.querySelector('[data-act="info"]').onclick = more; }
  function choose(h) {
    if (h.lot) { const l = h.lot, g = play.park.goalOf(l), goal = { name: l.name, x: g.x, z: g.z, bay: g.bay, park: true }; results.hidden = true; searchIn.value = l.name; map.setOpen(true); map.centreOn(l.x, l.z, 2.6); map.selected = null; pick(goal, l.name, () => { map.setOpen(false); parkCard(l, goal); }); return; }
    if (h.person) { results.hidden = true; searchIn.value = h.name; const b = itemFor('bedford'); map.centreOn(professor.x, professor.z, 3); map.selected = b || null; if (b) selectItem(b); pick({ name: h.name, x: professor.x, z: professor.z }, h.name, () => { map.setOpen(false); if (b) selectItem(b, { fromSearch: true }); }); return; }
    results.hidden = true; searchIn.value = h.name;
    const it = h.item || (h.entry.ref.building ? itemFor(h.entry.ref.building) : null), p = it ? it.centre : entryPos(h.entry);
    if (p) map.centreOn(p[0], p[1], 2.2); map.selected = it || null; const open = () => { map.setOpen(false); if (it) selectItem(it, { fromSearch: true }); else selectItem({ entry: h.entry }, { fromSearch: true }); };
    if (p && map.open) { selectItem(it || { entry: h.entry }); pick({ name: h.name, building: it ? it.key : undefined, x: p[0], z: p[1] }, h.name, open); } else open();
  }
  searchIn.addEventListener('input', runSearch); searchIn.addEventListener('focus', runSearch); $('bigmap').addEventListener('pointerdown', () => { results.hidden = true; });
  searchIn.addEventListener('keydown', e => { if (e.key === 'Enter' && results._hits && results._hits.length) { choose(results._hits[0]); } });
  // sound: off until switched on, because browsers allow none before a press. One switch, a master volume, and separate ones for ambience, vehicles and effects; all remembered
  const soundBtn = $('soundBtn'), birdBtn = $('birdBtn'), kept = (() => { try { return JSON.parse(localStorage.getItem('rhul-sound2')) || {}; } catch (e) { return {}; } })(), keep = o => { Object.assign(kept, o); try { localStorage.setItem('rhul-sound2', JSON.stringify(kept)); } catch (e) { /* not allowed here */ } }; let birds = kept.birds !== false;
  const mix = faders($('mix'), [['master', 'Master'], ['ambience', 'Ambience'], ['vehicles', 'Vehicles'], ['effects', 'Effects']], (which, v) => { sound.set(which, v); keep({ [which]: v }); if (!sound.on && v > 0) setSound(true); });
  for (const k in LEVELS_OF) { if (kept[k] !== undefined && isFinite(kept[k])) sound.set(k, +kept[k]); mix.set(k, sound.levels[k]); }
  const birdsNow = () => { wild.sound(sound.on && birds, sound); birdBtn.checked = birds; };
  function setSound(v) { try { sound.toggle(v); } catch (e) { toast('This browser would not start sound.'); return; } soundBtn.setAttribute('aria-pressed', String(sound.on)); soundBtn.textContent = sound.on ? 'Sound on' : 'Sound off'; birdsNow(); }
  $('introAgain').addEventListener('click', () => { closeMore(); if (map.open) map.setOpen(false); intro.replay(); });
  soundBtn.addEventListener('click', () => { setSound(!sound.on); toast(sound.on ? 'Sound on. Volumes are in Settings.' : 'Sound off.'); }); birdBtn.addEventListener('change', () => { birds = birdBtn.checked; keep({ birds }); if (birds && !sound.on) setSound(true); else birdsNow(); }); birdsNow();
  const ear = new T.Vector3(), waters = (data.ponds || []).map(q => ringCentroid(q.o)), hearing = { t: 0, crowd: 0, wood: 0, near: null, k: 0, water: [1e5, 1e5] };
  function hear(dt) {
    if (!sound.on) return; const q = camera.position; camera.getWorldDirection(ear); const g = terrain.sample(q.x, q.z), h = Math.max(0, q.y - g), H = hearing;
    if ((H.t -= dt) < 0) { H.t = 0.4; H.crowd = h > 40 ? 0 : nearPeople(q.x, q.z, 22).length + (onlookers.people || []).filter(p => Math.abs(p.x - q.x) < 24 && Math.abs(p.z - q.z) < 24).length * 1.5; let n = 0; for (let a = 0; a < 6.3; a += 0.7) for (const r of [6, 18]) if (lc.at(q.x + Math.cos(a) * r, q.z + Math.sin(a) * r) === CLS.WOOD) n++; H.wood = n / 18; let bd = 1e9; H.near = null; n = 0; for (const v of traffic.vehicles) if (v.mode !== 'away') { const d = Math.hypot(v.x - q.x, v.z - q.z); if (d < bd) { bd = d; H.near = v; } if (d < 90) n++; } H.k = Math.min(1, 0.4 + n * 0.12); bd = 1e9; for (const w of waters) { const d = Math.hypot(w[0] - q.x, w[1] - q.z); if (d < bd) { bd = d; H.water = w; } } }
    const b = H.near, w = play.walker, c = lc.at(w.x, w.z), engine = !play.foot || Math.abs(driver.v) > 0.1, B = fleet.bus.mode === 'away' ? null : fleet.bus;
    sound.update(dt, { x: q.x, z: q.z, yaw: Math.atan2(ear.x, ear.z), height: h, crowd: H.crowd, wood: H.wood, water: H.water, traffic: b ? [b.x, b.z, H.k * (0.35 + Math.min(1, Math.abs(b.v || 0) / 9))] : [1e5, 1e5, 0], speed: driver.v, gas: driver.gas || 0, engine, rough: driver.rough, cabin: rig.mode === 'driver', car: [driver.x, driver.z], bus: B ? [B.x, B.z, B.v] : [1e5, 1e5, 0], step: play.foot ? w.step : 0, fast: w.run, under: c === CLS.WOOD ? 'wood' : c === CLS.LAWN ? 'grass' : c === CLS.PAVING ? 'paving' : c === CLS.PATH ? 'gravel' : 'hard' });
  }
  let toastT = 0; function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); toastT = performance.now(); setTimeout(() => { if (performance.now() - toastT >= 3900) el.classList.remove('on'); }, 4000); }

  // start card
  cardBody.innerHTML = $('tpl-start').innerHTML; card.classList.add('on'); shownKey = 'start'; cardBody.querySelector('[data-act="tour"]').onclick = toggleTour; cardBody.querySelector('[data-act="foot"]').onclick = carKey; cardBody.querySelector('[data-act="wheel"]').onclick = started; modeUI();
  // proximity: show the card for the nearest landmark you drive up to (as in the original project)
  const prox = ENTRIES.filter(e => e.tour || e.ref.building).map(e => { const p = entryPos(e); const it = e.ref.building ? itemFor(e.ref.building) : null; const rad = it ? Math.sqrt(Math.abs(ringArea(it.rings[0]))) * 0.75 + 18 : e.ref.place ? ((data.places.find(q => q.id === e.ref.place) || {}).r || 60) : 40; return p ? { e, p, rad, it } : null; }).filter(Boolean);
  // a word when the visitor drives past a permit gate or on to a private road; these are not blocked, so that authorised use stays possible
  const notices = [...env.permit_gates.map(g => ({ near: (x, z) => Math.hypot(g.x - x, g.z - z) < 7, text: 'Permit holders and deliveries only beyond this gate.' })), ...data.access.filter(a => a.status === 'restricted' && a.pts.length > 1).map(a => ({ near: (x, z) => a.pts.some((q, i) => i && distToSegment(x, z, ...a.pts[i - 1], ...q) < a.w / 2), text: 'Private road: authorised vehicles only.' }))]; let inNotice = null;
  function permitNote() { const n = tour.active || tour.autopilot || play.foot ? null : notices.find(q => q.near(driver.x, driver.z)) || null; if (n && n !== inNotice) toast(n.text); inNotice = n; }
  let proxCheck = 0;
  function proximity() {
    doorPrompt(); if (!hasStarted || tour.active || map.open || selected || shownKey === 'door' || play.guide.active || play.S.inspecting || (shownKey && String(shownKey).startsWith('mark:'))) return;
    let best = null, bd = 1e9; for (const q of prox) { const d = Math.hypot(q.p[0] - here().x, q.p[1] - here().z); if (d < q.rad && d < bd) { bd = d; best = q; } }
    if (best && shownKey !== best.e.id) { if (dismissed !== best.e.id) showEntry(best.e, { auto: true }); }
    else if (!best && shownKey && shownKey !== 'start' && !selected && card.dataset.auto !== 'pinned') { hideCard(); dismissed = null; }
  }

  // ---------------------------------------------------------------- loop
  const speedEl = $('speed'), sigL = $('sigL'), sigR = $('sigR'), dash = { l: false, r: false };
  // when the car drives itself: stay behind the shuttle or a security car, and wait while it waits
  function keepDistance(auto) {
    driver.heldBy = null;
    if (!auto || auto.steer === undefined) return auto;
    for (const l of tour.lights) { // red lights
      const dx = l.x - driver.x, dz = l.z - driver.z, s = Math.sin(driver.h), c = Math.cos(driver.h), f = dx * s + dz * c - driver.len / 2 - 0.6; if (f < -1.5 || f > 40 || Math.abs(dx * c - dz * s) > 6 || driver.v < 0) continue; const st = l.state(); if (st === 'green' || (st === 'amber' && f < driver.v * driver.v / 6)) continue;
      if (driver.v > Math.sqrt(2 * 2.4 * Math.max(0, f)) - 0.2) { const w = tour.autopilot ? tour.autopilot.follow : tour.follow; if (w) w.stuckT = 0; if (tour._q) tour._q.t = tour._q.p = 0; return driver.v < 0.4 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0.85 }; }
    }
    if (driver.manoeuvring && fleet.approaching(driver, 26)) { const w = tour.autopilot ? tour.autopilot.follow : tour.follow; if (w) w.stuckT = 0; if (tour._q) tour._q.t = tour._q.p = 0; return Math.abs(driver.v) < 0.4 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0, handbrake: true }; } // turning round in the road: let the traffic pass
    const near = driver.v > 1 ? fleet.oncoming(driver) : 0; if (near) auto = { ...auto, steer: clamp(auto.steer + 0.35 + 0.35 * Math.min(1, near), -1, 1), throttle: driver.v > 3 ? 0 : auto.throttle, brake: driver.v > 4 ? 0.4 : auto.brake }; const fl = tour.autopilot ? tour.autopilot.follow : tour.follow, g1 = fleet.ahead(driver, 18), g2 = fl && !driver.manoeuvring ? fleet.aheadOn(driver, fl, 18) : 18, g = Math.min(g1, g2); if (g >= 18 || driver.v < 0 || driver.v <= Math.sqrt(4 * Math.max(0, g - 3)) - 0.2) return auto;
    driver.heldBy = g1 <= g2 ? driver.inFront : driver.waitsOn; /* so that a vehicle that is waiting for us in its turn can tell, and go first */ const f = tour.autopilot ? tour.autopilot.follow : tour.follow; if (f) f.stuckT = 0; if (tour._q) tour._q.t = tour._q.p = 0; return driver.v < 0.3 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0.8 };
  }
  let vWas = 0, watching = false;
  let slow = 0; // sustained slow frames: shorten the range of the leaf sprays as well
  let last = performance.now(), frameAvg = 16, lastAdapt = performance.now() + 5000, time = 0; // give the page five seconds to settle before judging its speed
  // How often the browser offers a frame at all, in milliseconds, measured with nothing drawn: 16.7 on most screens, 33.3 while Chrome or the system saves energy.
  // Without this a page held at 30 frames a second by a low battery looks like a page on a slow computer, and would throw its effects away for nothing.
  let cap = 16.7, capAt = 0, probe = null; const middle = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const fsun = new T.Vector3();
  function shade(focus) { // snap to texels to stop shimmering
    const texel = (2 * SHR) / SH; focus.x = Math.round(focus.x / texel) * texel; focus.z = Math.round(focus.z / texel) * texel;
    fsun.copy(sunDir).multiplyScalar(300).add(focus); sun.position.copy(fsun); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
  }
  // everything in the campus that moves by itself
  function world(dt) {
    if (!reduceMotion) { junction.update(dt, camera, traffic.vehicles.concat(fleet.agents)); traffic.update(dt, driver, camera, fleet.agents); fleet.update(dt, driver, camera, traffic.vehicles); sky.tick(time); } else { fleet.show(camera); traffic.show(camera); junction.view(camera); }
    football.update(dt, camera, reduceMotion); if (library) library.update(dt, camera, reduceMotion); tennis.update(dt, camera, reduceMotion); gridiron.update(dt, camera, reduceMotion); onlookers.update(dt, camera, reduceMotion); students.update(dt, camera, reduceMotion, movers()); gathering.update(dt, camera, reduceMotion); wild.update(dt, camera, here(), reduceMotion);
  }
  // ---- the introduction (intro.js) is played over the finished campus by this same loop. The visitor's car, place and camera wait untouched
  const withIntro = !resume && !/[?&](capture|test|nointro)\b/.test(location.search), stageAt = new T.Vector3(), shot = { pos: new T.Vector3(), at: new T.Vector3() };
  const intro = new Intro({ base: BASE, still: reduceMotion, hold: v => sound.rest(v), shots: introShot, onEnter: first => { if (first && rig.blend === 0) { rig.fromPos.copy(camera.position); rig.fromTarget.copy(shot.at); } for (const k in keys) keys[k] = false; for (const k in touch) touch[k] = false; } });
  function introShot(id, u, o) { // where the camera is, u from 0 to 1. Heights are above the ground
    const F = founders.features, G = entrance.gate, S = entrance.start, L = itemFor('davison').centre, Q = F.foundersSquare, e = u * u * (3 - 2 * u), put = (v, x, z, h) => v.set(x, terrain.sample(x, z) + h, z);
    const round = (c, a, d, h, ty) => { put(o.at, c[0], c[1], ty); o.pos.set(c[0] + Math.sin(a) * d, o.at.y - ty + h, c[1] + Math.cos(a) * d); };
    if (id === 'drive') { const s = Math.sin(S.h), c = Math.cos(S.h), b = 15 - 5 * u; put(o.pos, S.x - s * b + c * 3.4, S.z - c * b - s * 3.4, 2.5 + 0.5 * u); put(o.at, S.x + s * 14, S.z + c * 14, 2.2); }
    else if (id === 'union') { put(o.pos, 56 + 5 * u, -303 + 2.5 * u, 5 - 0.8 * u); put(o.at, 90, -293, 3.4); } // the main entrance, from the plaza
    else if (id === 'library') { const dx = L[0] - Q[0], dz = L[1] - Q[1], d = Math.hypot(dx, dz), k = -14 + 9 * u; put(o.pos, Q[0] + dx / d * k + dz / d * 6, Q[1] + dz / d * k - dx / d * 6, 1.75); put(o.at, L[0], L[1], 6); }
    else if (id === 'founders') round(F.clockTower, Math.PI + 0.35 - 0.12 * u, 112 - 8 * u, 30, 16);
    else if (id === 'creator') round(F.lanternTower, Math.PI + 0.75 - 0.1 * u, 205 - 10 * u, 92, 8);
    else if (id === 'enter') round(F.lanternTower, Math.PI + 0.62 - 0.2 * e, 190 - 20 * e, 84 - 6 * e, 10);
    else round(F.lanternTower, Math.PI - 0.5 + 0.12 * u, 185 - 12 * u, 62, 14);
  }
  function stage(now, dt, only) { // only: draw this shot once, before the introduction begins
    if (only) introShot(only, 0.05, shot); else { intro.update(now); lastAdapt = now; frameAvg = 16; if (intro.covered) return; /* behind a photograph nothing needs drawing */ intro.pose(shot); }
    camera.position.copy(shot.pos); camera.lookAt(shot.at);
    car.root.position.set(driver.x, driver.y, driver.z); car.root.rotation.set(driver.pitch, driver.h, driver.roll, 'YXZ'); car.root.visible = true;
    world(dt); nearby(); trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position); shade(stageAt.set(shot.at.x, terrain.sample(shot.at.x, shot.at.z), shot.at.z));
    sky.step(dt); sky.sky.position.copy(camera.position); if (detail) detail.update(camera.position); look.groundY = terrain.sample(camera.position.x, camera.position.z); look.render(camera);
  }
  function frame(now) {
    if (probe) { probe.push(now - last); last = now; if (probe.length < 9) { requestAnimationFrame(frame); return; } cap = clamp(middle(probe.slice(2)), 4, 50); probe = null; capAt = lastAdapt = now; }
    if (paused) { last = now; lastAdapt = now; if (now - pauseShot > 160) { pauseShot = now; look.groundY = terrain.sample(camera.position.x, camera.position.z); look.render(camera); } requestAnimationFrame(frame); return; } // nothing moves; the picture is drawn a few times a second, in case the window or the effects change
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
    if (intro.active) { stage(now, dt); requestAnimationFrame(frame); return; } if (intro.state !== 'off') intro.update(now); // the second: the overlay is still fading after the visitor has gone in
    frameAvg = frameAvg * 0.95 + (dt * 1000) * 0.05;
    // driving
    let auto = tour.update(dt);
    auto = keepDistance(auto); if (auto && auto.steer !== undefined && play.mustStop(true)) auto = { steer: auto.steer, throttle: 0, brake: 0.9 };
    const pushed = { up: keys.up || touch.up, down: keys.down || touch.down, left: keys.left || touch.left, right: keys.right || touch.right, shift: keys.shift, arrows: keys.arrows || touch.left || touch.right };
    if (play.foot || play.S.stopping) { if (rig.mode === 'drone') rig.droneMove(dt, { ...keys, ...pushed }); driver.update(dt, { handbrake: true, hands: true }); }
    else if (rig.mode === 'drone' && !auto) { rig.droneMove(dt, { ...keys, up: keys.up || touch.up, down: keys.down || touch.down, left: keys.left || touch.left, right: keys.right || touch.right }); driver.update(dt, { brake: 1 }); }
    else if (auto) driver.update(dt, auto);
    else if (play.mustStop(false, pushed.up ? 1 : pushed.down ? -1 : 0)) { driver.update(dt, { steer: (pushed.left ? 1 : 0) - (pushed.right ? 1 : 0), handbrake: true, hands: true }); if (time - (play.S.toldStop ?? -99) > 15) { play.S.toldStop = time; toast('The car stops for somebody in front of it.'); } }
    else driver.update(dt, { throttle: pushed.up ? 1 : 0, brake: pushed.down ? 1 : 0, steer: (pushed.left ? 1 : 0) - (pushed.right ? 1 : 0), handbrake: keys.space, hands: true });
    play.update(dt, pushed, { auto: auto && !play.foot ? auto : null, dead: map.open }); if (professor) professor.update(dt, { x: here().x, z: here().z, foot: play.foot }, camera);
    car.root.position.set(driver.x, driver.y, driver.z); car.root.rotation.set(driver.pitch, driver.h, driver.roll, 'YXZ');
    driver.springs.apply(car.body, car.wheels);
    for (const w of car.wheels) { w.w.rotation.x = driver.wheelRot; if (w.front) w.hub.rotation.y = driver.steer; }
    car.lights(driver.v < vWas - 0.6 * dt && driver.v > -0.1 && (keys.down || touch.down || keys.space || !!(auto && (auto.brake || auto.handbrake))), driver.v < -0.15); vWas = driver.v; car.occ.visible = rig.mode !== 'driver' && !play.foot; car.glass.visible = rig.mode !== 'driver';
    world(dt);
    if (watching) { if (rig.mode !== 'orbit') watching = false; else { const w = watching === true ? fleet.bus : watching; rig.orbit.target.set(w.x, w.y + 1.4, w.z); if (w.mode === 'away') watching = false; } }
    nearby(); surroundings.update(driver, dt);
    rig.update(dt, driver);
    trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position);
    if (selected) beacon.position.y = selected.y0 + selected.height + 6 + Math.sin(now / 300) * 0.8, beacon.rotation.y += dt;
    shade(rig.mode === 'chase' || rig.mode === 'driver' ? new T.Vector3(driver.x, driver.y, driver.z) : rig.mode === 'walk' || rig.mode === 'eyes' ? new T.Vector3(play.walker.x, play.walker.y, play.walker.z) : rig.target.clone().setY(terrain.sample(rig.target.x, rig.target.z))); // shadows follow what the camera looks at
    sky.step(dt); sky.sky.position.copy(camera.position);
    if (now - proxCheck > 250) { proxCheck = now; proximity(); permitNote(); scoreLine(); busStatus(); }
    map.draw(); hear(dt); zoneNote();
    { const w = play.walker, t = play.foot ? w.v > 2.4 ? 'Running' : w.v > 0.15 ? 'Walking' : 'On foot' : Math.round(Math.abs(driver.v) * 2.237) + ' mph'; if (speedEl.textContent !== t) speedEl.textContent = t; const L = play.signals.left, R = play.signals.right; if (L !== dash.l) sigL.classList.toggle('on', dash.l = L); if (R !== dash.r) sigR.classList.toggle('on', dash.r = R); }
    if (tour.active || tour.autopilot) $('tourDist').textContent = tour.phase === 'drive' ? tour.remainingLabel() : 'Looking around';
    // adaptive resolution: keep frames under ~33 ms on slower devices. Done before the picture is drawn: a change of size empties the canvas, and doing it afterwards showed one black frame
    if (now - lastAdapt > 1500) { lastAdapt = now; const target = Math.max(isPhone ? 30 : 22, cap * 1.14); if (frameAvg > target && now - capAt > 60000 && (look.level !== 'off' || pr > maxPR * 0.55)) { probe = []; /* before giving anything up: has the browser itself slowed down? */ } else if (frameAvg > target && autoLook && look.level === 'full' && pr > maxPR * 0.72) { pr = Math.max(maxPR * 0.72, pr - 0.2); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); frameAvg = 17; /* fewer pixels first, simpler effects only after that */ } else if (frameAvg > target && autoLook && look.level !== 'off') { setLook(look.level === 'full' ? 'light' : 'off', true); frameAvg = 16; } else if (frameAvg > target && pr > maxPR * 0.55) { pr = Math.max(maxPR * 0.55, pr - 0.15); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); if (++slow === 2) trees.setNear(50); else if (slow === 4) trees.setNear(28); } else if (frameAvg < 13 && pr < (isPhone ? Math.min(maxPR, 1.5) : maxPR)) { pr = Math.min(maxPR, pr + 0.1); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); } }
    if (detail) detail.update(camera.position); look.groundY = terrain.sample(camera.position.x, camera.position.z); look.render(camera);
    requestAnimationFrame(frame);
  }
  const fit = () => { if (!innerWidth || !innerHeight) return; /* a window that is being minimised */ renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (map.open) map.resizeBig(); };
  addEventListener('resize', fit); addEventListener('orientationchange', () => { fit(); setTimeout(fit, 350); }); // some phones report the new size a little late
  // in the background: no sound, no key or finger still held down; and the place is noted, in case the device throws the page away meanwhile
  const noteWhere = () => { const d = driver; place.save({ x: d.x, z: d.z, h: d.h }); };
  document.addEventListener('visibilitychange', () => { for (const k in keys) keys[k] = false; for (const k in touch) touch[k] = false; if (document.hidden) { sound.rest(true); } else { if (!paused && !intro.active) sound.rest(false); fit(); lastAdapt = performance.now(); frameAvg = 16; } });
  // the graphics processor was reset, or a phone has taken its memory away: say so, and start again at the same place
  let lostAt = 0; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (lostAt) return; lostAt = performance.now(); noteWhere(); sound.rest(true); if (!document.hidden && autoLook && look.level !== 'off') remembered.put('rhul-view', { less: true }); $('lost').hidden = false; $('lostGo').focus({ preventScroll: true }); });
  canvas.addEventListener('webglcontextrestored', () => { if (lostAt) { noteWhere(); location.reload(); } }); $('lostGo').onclick = () => { noteWhere(); location.reload(); };
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  await nextFrame(); for (let t0 = performance.now(); traffic.prepare();) if (performance.now() - t0 > 60) { await nextFrame(); t0 = performance.now(); } // every route is worked out now, so that no frame waits for one later
  progress(6); await nextFrame();
  { // build every shader and upload the textures now, so that new areas do not stutter when first seen
    trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position); look.warm(camera); { const off = []; scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); const shy = [], open = o => { for (; o; o = o.parent) if (!o.visible) { o.visible = true; shy.push(o); } }; scene.traverse(o => { if (o.isMesh && (/:(near|middle|far)$/.test(o.name) || o.parent && /^traffic:/.test(o.parent.name))) open(o); }); PREP.on = true; /* people, players and traffic of every level of detail too, although nobody of that kind is in view */ look.render(camera); PREP.on = false; for (const o of shy) o.visible = false; for (const o of off) o.frustumCulled = true; } /* and send every shape to the graphics card */ const seen = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k] && m[k].image && !seen.has(m[k])) { seen.add(m[k]); renderer.initTexture(m[k]); } });
  }
  { const a = []; let was = 0; await Promise.race([new Promise(ok => { const f = n => { if (was) a.push(n - was); was = n; if (a.length < 9) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }), new Promise(ok => setTimeout(ok, 700))]); if (a.length > 6) { cap = clamp(middle(a.slice(2)), 4, 50); capAt = performance.now(); } }
  if (withIntro) for (const id of intro.seen ? ['welcome'] : ['union', 'drive', 'creator', 'welcome']) { await nextFrame(); stage(performance.now(), 0, id); } // a rehearsal: the first picture of a new place takes up to a second to prepare, and must not hold up the film
  if (withIntro) await Promise.race([intro.begin(), new Promise(ok => setTimeout(ok, 2500))]); // the narration is fetched and the browser is asked whether it may speak; the welcome waits if either takes long
  progress(7);
  $('loading').classList.add('done'); setTimeout(() => { $('loading').hidden = true; }, 1150);
  const readyAt = performance.now(); setUpOffline({ toast, closeMore }); if (resume) toast('The campus has started again where you were.');
  requestAnimationFrame(frame);
  if (coarse) document.body.classList.add('touch');

  // hooks used by the automated tests (harmless in normal use)
  // render one frame from a given pose and return it as an image (used by the automated visual checks)
  function view(pos, target, { hideCar = false } = {}) {
    camera.position.set(...pos); camera.lookAt(new T.Vector3(...target));
    const f = new T.Vector3(target[0], terrain.sample(target[0], target[2]), target[2]), texel = (2 * SHR) / SH; f.x = Math.round(f.x / texel) * texel; f.z = Math.round(f.z / texel) * texel;
    sun.position.copy(sunDir).multiplyScalar(300).add(f); sun.target.position.copy(f); sun.target.updateMatrixWorld();
    sky.sky.position.copy(camera.position); trees.update(camera.position); founders.update(camera.position); blds.trim.update(camera.position); if (detail) detail.update(camera.position, true); camera.updateMatrixWorld(); football.update(0, camera); tennis.update(0, camera); gridiron.update(0, camera); onlookers.update(0, camera); students.update(0.02, camera); gathering.update(0.02, camera); wild.update(0.02, camera, driver); fleet.show(camera); traffic.show(camera); junction.view(camera); nearby(); car.root.visible = !hideCar;
    look.groundY = terrain.sample(camera.position.x, camera.position.z); look.render(camera); const url = canvas.toDataURL('image/jpeg', 0.88); car.root.visible = true; return url;
  }
  window.__rhul = { device, offline: offlineState, intro, get professor() { return professor; }, talk, endTalk, bridge, play, comings, walk, walker: play.walker, guide: play.guide, sound, setSound, go, goalOf, driveThere, toGate, carKey, lookAt, act, modeUI, hear, facts: FACTS, wild, square, library, stairs, under, prompt: { check: doorPrompt, start: () => { hasStarted = true; } }, trim: blds.trim, entrances, doorCfg, tennis, gridiron, onlookers, students, gathering, walkers, junction, fleet, keepDistance, car, chooseCar, openGarage, pause, get paused() { return paused; }, houseBy, roadSigns, movedSigns, search: q => { searchIn.value = q; runSearch(); return (results._hits || []).map(h => h.name); }, chooseHit: i => choose(results._hits[i]), searchables, traffic, football, env, start: entrance.start, THREE: T, renderer, scene, camera, driver, rig, tour, map, items, grid, lc, terrain, data, founders, keys, select: k => selectItem(itemFor(k)), entries: ENTRIES, frameAvg: () => frameAvg, frameCap: () => cap, pixelRatio: () => pr, trees, view, sun, sky, setTime, setGrade, look, setLook, detail, lights: MT };
  if (/[?&]test\b/.test(location.search)) import('./devicetest.js').then(m => m.deviceTest(window.__rhul, setLook, readyAt)); // self-test for real devices
  void pointInPoly; void near;
}
function fail(msg) { const t = $('loadingText'), l = $('loading'); if (l) l.classList.add('failed'); if (t) t.textContent = msg; }
// the graphics processor was taken away while the campus was being built (phones do that when memory is short). Starts again by itself, twice at most, with a simpler picture
let gfx = null, restarting = false;
function again() {
  if (restarting) return; restarting = true; const n = again.count();
  if (n >= 2) { try { sessionStorage.removeItem('rhul-again'); } catch (e) { /* not allowed here */ } window.rhulFailed = 'graphics processor lost while building'; fail('This device took the graphics processor away while the campus was being built. Close other tabs and apps, then load the page again.'); return; }
  try { sessionStorage.setItem('rhul-again', n + 1); } catch (e) { window.rhulFailed = 'graphics processor lost while building'; fail('The graphics processor stopped. Please load the page again.'); return; }
  fail('Starting again with a simpler picture…'); setTimeout(() => location.reload(), 600);
}
again.count = () => { try { return +sessionStorage.getItem('rhul-again') || 0; } catch (e) { return 0; } };
main().then(() => setTimeout(() => { try { sessionStorage.removeItem('rhul-again'); } catch (e) { /* not allowed here */ } }, 20000)).catch(e => { if (gfx && gfx.isContextLost()) { again(); return; } console.error(e); window.rhulFailed = e.name + ': ' + e.message + '\n' + e.stack; fail('Something went wrong while building the campus: ' + e.message); });

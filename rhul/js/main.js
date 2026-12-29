// RHUL Campus Drive: entry point. Builds the scene from rhul/data/campus.json and runs the app loop.
import { dataFile, HEARD, T, clamp, distToSegment, nextFrame, ringCentroid, pointInPoly, ringArea, flatten, wrapAngle } from './util.js';
import * as MT from './materials.js';
import { makeLandcover, buildGround, buildKerbs, buildMarkings, buildPonds, CLS } from './ground.js';
import { buildFounders } from './founders.js';
import { buildBuildings, ARCH } from './buildings.js';
import { buildFurniture, buildEntrance, buildExtras } from './landscape.js';
import { buildTrees, campusTrees } from './trees.js';
import { buildSky, PRESETS } from './sky.js';
import { Pipeline, Mirror, LEVELS } from './render.js';
import { buildDetail } from './detail.js';
import { buildEnvironment } from './environment.js';
import { Grid } from './collision.js';
import { Terrain } from './terrain.js';
import { buildCar, Driver } from './vehicle.js';
import { CameraRig, MODES, MODE_LABEL } from './cameras.js';
import { Walker } from './walk.js';
import { Sound } from './audio.js';
import { cardHTML, placesFrom, fillList, buildIndex, bindSearch, esc, icon } from './panels.js';
import { buildTraffic } from './traffic.js';
import { buildPeople } from './people.js';
import { buildFleet } from './fleet.js';
import { buildJunction } from './junction.js';
import { buildFootball } from './football.js';
import { buildTennis } from './tennis.js';
import { buildGridiron } from './gridiron.js';
import { buildOnlookers } from './onlookers.js';
import { Router } from './router.js';
import { Tour } from './tour.js';
import { CampusMap } from './map.js';
import { ENTRIES } from './info.js';

const $ = id => document.getElementById(id);
const isPhone = matchMedia('(max-width: 760px)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
// what the visitor chose last time, on this device only; missing or blocked storage changes nothing
const saved = (() => { try { return JSON.parse(localStorage.getItem('rhul-drive') || '{}'); } catch (e) { return {}; } })(), save = o => { Object.assign(saved, o); try { localStorage.setItem('rhul-drive', JSON.stringify(saved)); } catch (e) { /* private browsing */ } };
let reduceMotion = saved.still ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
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

async function main() {
  progress('Loading campus data…', 0.03);
  let data, img, terrain, env;
  try {
    [data, img, terrain, env] = await Promise.all([dataFile(BASE, 'campus.json').then(r => r.json()), loadImage('landcover.png'), Terrain.load(BASE), dataFile(BASE, 'environment.json').then(r => r.json())]);
  } catch (e) { fail('The campus data could not be loaded (' + e.message + '). Please reload the page.'); return; }
  const places = placesFrom(data); // the list of places works without the 3D view

  // Phase 4B (environment.json): access register entries replace or join the ones in campus.json
  data.access = (data.access || []).filter(a => !env.access.some(b => b.id === a.id)).concat(env.access);

  // ---------------------------------------------------------------- renderer and scene
  const canvas = $('scene');
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: isPhone, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]capture/.test(location.search) }); }
  catch (e) { document.body.classList.add('no-webgl'); textOnly(places); return; }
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
  let SH = isPhone ? 1024 : 2048; const SHR = isPhone ? 60 : 95;
  sun.shadow.mapSize.set(SH, SH); Object.assign(sun.shadow.camera, { left: -SHR, right: SHR, top: SHR, bottom: -SHR, near: 1, far: 700 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;

  // ---------------------------------------------------------------- campus
  progress('Laying out the grounds…', 0.12); await nextFrame();
  const lc = makeLandcover(data, img);
  const ground = buildGround(data, lc, terrain, env); scene.add(ground.group);
  scene.add(buildKerbs(data, terrain, env)); const markings = buildMarkings(data, terrain, env); scene.add(markings);
  const nearby = () => { for (const [o, x, z, d] of markings.userData.near || []) o.visible = Math.hypot(camera.position.x - x, camera.position.y - terrain.surface(x, z), camera.position.z - z) < d; };
  const ponds = buildPonds(data); scene.add(ponds);
  progress("Building Founder's Building…", 0.25); await nextFrame();
  const founders = buildFounders(data, terrain); founders.features.foundersSquare = founders.toScene(data.founders.dims.W / 2 + 24, 0); scene.add(founders.group);
  progress('Building the campus…', 0.45); await nextFrame();
  const blds = buildBuildings(data, founders, terrain); scene.add(blds.group);
  progress('Planting trees…', 0.6); await nextFrame();
  const trees = buildTrees(data, env, lc, founders, terrain, { phone: isPhone }); scene.add(trees.group);
  progress('Street furniture…', 0.72); await nextFrame();
  const furniture = buildFurniture(data, lc, founders, terrain); scene.add(furniture);
  const entrance = buildEntrance(data, lc, terrain); scene.add(entrance.group);
  const extras = buildExtras(data, terrain); scene.add(extras);
  progress('Beds, walls and neighbours…', 0.76); await nextFrame();
  const surroundings = buildEnvironment(env, data, lc, founders, terrain, { phone: isPhone }); scene.add(surroundings.group);
  sky.onChange(n => surroundings.setNight(n));

  // ---------------------------------------------------------------- rendering pipeline (render.js) and ground cover near the camera (detail.js)
  const look = new Pipeline(renderer, scene, sky, { phone: isPhone }); scene.updateMatrixWorld(true);
  const T4 = env.tennis, detail = isPhone ? null : buildDetail(lc, terrain, founders, env, (x, z) => pointInPoly(x, z, founders.outline) || pointInPoly(x, z, T4) || (env.pitches.artificial || []).concat(env.pitches.courts || []).some(p => pointInPoly(x, z, p)) || env.beds.some(b => pointInPoly(x, z, b.p)) || (env.football || []).concat(env.american_football ? [{ ...env.american_football, L: 118, W: 57 }] : []).some(f => { const dx = x - f.c[0], dz = z - f.c[1]; return Math.abs(dx * f.u[0] + dz * f.u[1]) < f.L / 2 + 3 && Math.abs(-dx * f.u[1] + dz * f.u[0]) < f.W / 2 + 2; }) || (env.car_park9 ? env.car_park9.strips : []).some(p => pointInPoly(x, z, p)) || (data.ponds || []).some(p => Math.hypot(x - p.o[0][0], z - p.o[0][1]) < 60 && pointInPoly(x, z, p.o)) || env.service_roads.some(r => r.p.some((q, i) => i && distToSegment(x, z, ...r.p[i - 1], ...q) < r.w / 2)));
  if (detail) scene.add(detail.group);
  if (look.ok && !isPhone) ponds.children.forEach(m => look.mirrors.push(new Mirror(m, m.userData.level, sky, [detail.group, surroundings.group, furniture], { lo: trees.simple, clear: (p, x, y, z) => grid.rayHeight(p.x, p.y, p.z, x, y + 0.6, z, 2) > 0.93 })));
  // Full, Light or Low: a suggestion from what the browser reveals about the device; the visitor can choose another in Settings
  const gpu = (() => { try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
  const advised = isPhone || !look.ok ? 'off' : coarse || /Intel(?!.*(Arc|Iris Xe))|Mali|Adreno|PowerVR/i.test(gpu) || (navigator.deviceMemory || 8) < 4 ? 'light' : 'full';
  const firstLevel = LEVELS.includes(saved.gfx) && (look.ok || saved.gfx === 'off') ? saved.gfx : advised; look.setLevel(firstLevel);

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

  // two buildings modelled as one object keep their own names on the map and in the search
  const identities = items.filter(i => i.b && i.b.data.identities).flatMap(i => i.b.data.identities.map(d => ({ name: d.name, at: d.at, item: i })));
  for (const d of identities) points.push({ label: d.name, lx: d.at[0], lz: d.at[1], area: false, entry: null, minK: 0 });
  // ---------------------------------------------------------------- collision grid
  progress('Working out where you can drive…', 0.8); await nextFrame();
  const xs = data.outline.map(p => p[0]), zs = data.outline.map(p => p[1]);
  const grid = new Grid(Math.min(...xs) - 250, Math.min(...zs) - 250, Math.max(...xs) + 250, Math.max(...zs) + 250, 0.5, terrain);
  items.forEach((it, idx) => {
    if (it.kind === 'founders') { for (const r of founders.blockers) grid.fillPolygon([r], { height: founders.y0 + founders.H + 6, owner: idx }); return; }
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
  surroundings.block(grid);
  scene.updateMatrixWorld(true);
  const box = new T.Box3();
  for (const g2 of [entrance.group, extras]) g2.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; if (o.material && o.material.transparent) return;
    for (let q = o; q; q = q.parent) if (q.userData.noCollide) return; // gates stand open against the piers
    box.setFromObject(o); const gy = terrain.sample((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2); if (box.max.y - gy < 0.9 || box.min.y - gy > 1.0) return; if (box.max.x - box.min.x > 20 || box.max.z - box.min.z > 20) return;
    grid.fillPolygon([[[box.min.x, box.min.z], [box.max.x, box.min.z], [box.max.x, box.max.z], [box.min.x, box.max.z]]], { height: Math.max(0, box.max.y) });
  });
  // bake small static props into one mesh per material (fewer draw calls)
  flatten(entrance.group); flatten(extras); flatten(furniture); flatten(blds.group.getObjectByName('chimneys'));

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
  driver.place(entrance.start.x, entrance.start.z, entrance.start.h);
  const junction = buildJunction(env, scene, terrain, grid, { phone: isPhone }), traffic = buildTraffic(data, scene, terrain, { env, junction, router, lc, phone: isPhone });
  const tennis = buildTennis(env, scene, terrain, isPhone), gridiron = buildGridiron(env, scene, terrain, isPhone), onlookers = buildOnlookers(env, data, scene, terrain, { lc, grid, phone: isPhone, gridiron }); for (const [x, z] of (tennis.solid || []).concat(gridiron.solid || [])) grid.fillCircle(x, z, 0.15, true);
  const football = buildFootball(env, scene, terrain, isPhone); for (const [x, z] of football.solid || []) grid.fillCircle(x, z, 0.15, true);

  const people = buildPeople(data, env, scene, terrain, { lc, grid, phone: isPhone });
  // the shuttle bus and the security cars. The logo is only shown if the owner has added the university's file (assets/README.md)
  const logo = await fetch('rhul/assets/vehicles.json').then(r => r.json()).then(c => c.securityLogo ? new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'rhul/assets/' + c.securityLogo; }) : null).catch(() => null);
  const fleet = buildFleet({ data, env, scene, terrain, router, lc, grid, junction, phone: isPhone, logo }); fleet.share(traffic.vehicles); driver.dyn = (x, z) => fleet.hits(x, z) || junction.onIsland(x, z) || onFoot(x, z);
  const walker = new Walker({ grid, lc, terrain, blocked: (x, z) => { if (fleet.hits(x, z) || onFoot(x, z)) return true; const dx = x - driver.x, dz = z - driver.z; if (dx * dx + dz * dz > 9) return false; const s = Math.sin(driver.h), c = Math.cos(driver.h); return Math.abs(dx * s + dz * c) < driver.len / 2 && Math.abs(dx * c - dz * s) < 1; } });
  // traffic, the shuttle and the security cars stop for people on the road, and for the visitor on foot
  junction.share(() => { const o = people.onRoad(); if (rig.mode === 'walk' && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => lc.at(walker.x + a, walker.z + b) === CLS.ROAD)) o.push({ x: walker.x, z: walker.z, h: walker.h, person: walker }); return o; });
  // nobody is driven through: people on campus, at the signals, watching or playing are solid to the visitor's car
  const crowds = [people.all, junction.people, onlookers.people, fleet.people.people, tennis.people || [], gridiron.players || [], (football.state || {}).players || []], onFoot = (x, z) => { for (const c of crowds) for (const p of c) if (p.x !== undefined && !(p.y < -50) && Math.abs(p.x - x) < 0.34 && Math.abs(p.z - z) < 0.34 && p.state !== 'ride') return p.away !== true; return false; };
  sky.onChange(n => { people.night(n); car.setNight(n); fleet.setNight(n); traffic.setNight(n); });
  // ---------------------------------------------------------------- cameras, map, tour
  const rig = new CameraRig(camera, canvas, grid, terrain);
  rig.pos.set(driver.x - 260, 270, driver.z + 160); rig.target.set(founders.features.lanternTower[0], founders.y0, founders.features.lanternTower[1]);
  camera.position.copy(rig.pos); camera.lookAt(rig.target);
  rig.walker = walker; rig.still = reduceMotion; rig.setMode('chase', { force: true }); rig.blend = reduceMotion ? 1 : 0;
  const map = new CampusMap({ env, mini: $('minimap'), big: $('bigmap'), bigWrap: $('mapPanel'), data, lc, items, onSelect: (it, o) => selectItem(it, o), onMark: m => showMark(m), getCar: () => rig.mode === 'walk' ? walker : rig.mode === 'drone' ? { x: rig.drone.pos.x, z: rig.drone.pos.z, h: rig.drone.yaw } : driver, getParked: () => rig.mode === 'walk' || rig.mode === 'drone' ? driver : null, getRoute: () => tour.route, getTraffic: () => traffic.vehicles.filter(v => v.mode !== 'away').map(v => ({ x: v.x, z: v.z })).concat(fleet.agents.filter(a => a.mode !== 'away').map((a, i) => ({ x: a.x, z: a.z, c: a === fleet.bus ? '#1f5fd0' : '#ffffff', r: a === fleet.bus ? 1.5 : 1.2 }))) });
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
  // the badges on the map, which the search also finds
  const EXIT = [-378.5, 86], marks = [
    ...env.car_parks.map(([x, z, name]) => ({ kind: 'parking', x, z, name, short: name.replace(/ \(.*/, '').replace('Car Park ', ''), sub: 'Car park', about: 'Named on the university\'s car park map or on OpenStreetMap. Permits and charges are set by the university; check before you travel.' })),
    { kind: 'parking', x: 211, z: 136.9, name: 'Car Park 9 (Gowar)', short: '9', entry: ENTRIES.find(e => e.id === 'cp9') },
    ...fleet.stops.map(q => ({ kind: 'bus', x: q.x, z: q.z, name: 'Bus stop: ' + q.name + (fleet.stops.filter(o => o.name === q.name).length > 1 ? ', ' + q.where.charAt(0).toLowerCase() + q.where.slice(1) : ''), short: q.name, sub: 'Bus stop', about: q.where + '. A mapped stop, used here by the simulated shuttle. Times shown in this model are invented; real times are published by the university and the bus companies.' })),
    { kind: 'gate', x: entrance.gate.x, z: entrance.gate.z, name: 'Main entrance', entry: ENTRIES.find(e => e.id === 'gates') },
    { kind: 'gate', out: true, x: EXIT[0], z: EXIT[1], name: 'Bakeham Lane exit', sub: 'Way out for vehicles', about: 'Exit only. Vehicles come in by the main entrance on Egham Hill and leave here.' },
    ...tour.stops.map((q, i) => ({ kind: 'stop', n: i + 1, x: q.focus[0], z: q.focus[1], name: q.title, entry: q.entry }))];
  map.marks = marks;
  const metres = d => d < 95 ? 'under 100 m' : 'about ' + Math.round(d / 50) * 50 + ' m', closest = (kind, x, z) => marks.filter(m => m.kind === kind).map(m => ({ m, d: Math.hypot(m.x - x, m.z - z) })).sort((p, q) => p.d - q.d)[0];
  const nearText = (x, z) => { const a = closest('parking', x, z), b = closest('bus', x, z); return [a && `${a.m.name.replace(/ \(.*/, '')} is ${metres(a.d)} away`, b && `the ${b.m.short} bus stop ${metres(b.d)}`].filter(Boolean).join(' and ') + ', in a straight line.'; };
  // what is happening on a pitch or court, while it is shown
  function liveText(id) {
    if (id === 'tennis' && tennis.score) return '<b>Being played (simulated)</b><br>' + tennis.score().map((g, i) => `${g.doubles ? 'Doubles' : 'Singles'}, court ${i + 1}: ${g.games.join('–')}, ${g.points}`).join('<br>');
    if (id === 'nobles' && football.state) return `<b>Football (simulated)</b><br>Red ${football.state.score[0]}–${football.state.score[1]} Blue`;
    if (id === 'gridiron' && gridiron.state) { const q = gridiron.state; return `<b>American football (simulated)</b><br>${q.scores[0]}–${q.scores[1]} in touchdowns. ${['1st', '2nd', '3rd', '4th'][Math.min(3, q.down - 1)]} down.`; } return '';
  }
  let shownFor = null;
  function showEntry(e, { auto = false, item = null, pt = null, as = null } = {}) {
    if (!e && !item && !pt) { hideCard(); return; }
    const key = e ? e.id : pt ? 'pt:' + pt.name : item.key; if (auto && dismissed === key) return; shownKey = key;
    const it = item || (e && e.ref.building ? itemFor(e.ref.building) : null), p = it ? it.centre : pt ? [pt.x, pt.z] : entryPos(e), name = as || (e ? e.name : pt ? pt.name : item.b.data.name || 'Building ' + item.key), liveId = e ? e.id : pt && /American/.test(pt.name) ? 'gridiron' : '';
    cardBody.innerHTML = cardHTML({ e, item: it, pt, as, near: p ? nearText(p[0], p[1]) : '', live: liveText(liveId), archLabel: it && it.b ? (ARCH[it.b.arch] || {}).label : '' }); card.classList.add('on'); card.dataset.key = key; card.scrollTop = 0; shownFor = { live: liveId, p, name };
    if (p) map.locate(cardBody.querySelector('.locator canvas'), p[0], p[1]);
    const act = { focus: () => { map.setOpen(false); focusOn(e, it, p); }, drive: () => driveTo(p, name), walk: () => walkAt(it, p, name), map: () => { if (dialog !== 'mapPanel') openDialog('mapPanel', true); map.centreOn(p[0], p[1], 2.2); if (it) map.selected = it; }, close: () => { dismissed = key; hideCard(); highlight(null); } };
    cardBody.querySelectorAll('[data-act]').forEach(b => { b.onclick = () => act[b.dataset.act](); });
  }
  function showMark(m) { highlight(m.entry && m.entry.ref.building ? itemFor(m.entry.ref.building) : null); if (m.entry) showEntry(m.entry); else showEntry(null, { pt: m }); }
  function driveTo(p, name) { if (!p) return; if (rig.mode === 'walk') toast('Back to the car. '); if (tour.driveTo(p[0], p[1], name)) { map.setOpen(false); setMode('chase'); toast('Driving to ' + name + ' by road. Press any movement key to take over.'); } else toast('No road leads there. Try “Walk from here”.'); }
  // on foot at the nearest mapped door that opens on to a path, or at the nearest place to stand
  function walkAt(it, p, name) {
    let at = null, face = p; if (it) { const ring = it.rings[0], door = env.entrances.map(([x, z, kind]) => { let d = 1e9; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; d = Math.min(d, distToSegment(x, z, a[0], a[1], b[0], b[1])); }); return { x, z, d: d + (kind === 'main' ? -2 : 0) }; }).filter(q => q.d < 1.6).sort((a, b) => a.d - b.d); for (const q of door) { at = walker.spot(q.x, q.z, { from: 2.5, to: 9, ok: (x, z) => grid.ownerAt(x, z) < 0 }); if (at) { face = [q.x, q.z]; break; } } }
    if (!at) at = walker.spot(p[0], p[1], { ok: (x, z) => grid.ownerAt(x, z) < 0 }); if (!at) { toast('There is no room to stand there.'); return; }
    map.setOpen(false); closeSide(); tour.stop(); walker.place(at[0], at[1], Math.atan2(face[0] - at[0], face[1] - at[1])); setMode('walk', { placed: true }); highlight(null); started(); toast('On foot at ' + name + '.');
  }
  function hideCard() { if (card.contains(document.activeElement)) canvas.focus({ preventScroll: true }); card.classList.remove('on'); shownKey = null; shownFor = null; }
  function focusOn(e, item, at = null) {
    const it = item || (e && e.ref.building ? itemFor(e.ref.building) : null);
    const p = it ? it.centre : e ? entryPos(e) : at; if (!p) return; if (tour.active) tour.stop();
    const rad = it ? Math.sqrt(Math.abs(ringArea(it.rings[0]))) * 0.7 : 25;
    rig.focus(p[0], p[1], Math.max(18, rad), it ? Math.min(it.height * 0.4, 14) : 4);
    setCamButton();
  }
  function selectItem(it, opts = {}) {
    if (!it) { highlight(null); return; }
    if (it.entry && !it.kind) { const e = it.entry; showEntry(e); const bi = e.ref.building ? itemFor(e.ref.building) : null; highlight(bi); if (opts.fromSearch && !map.open) focusOn(e, bi); return; }
    highlight(it); showEntry(it.entry, { item: it.entry ? null : it, as: opts.as }); if (it.entry) dismissed = null;
    if (opts.fromSearch && !map.open) focusOn(it.entry, it);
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
  const free = () => rig.mode === 'drone' || rig.mode === 'walk', onButton = e => e.target.closest && e.target.closest('button, a, summary, [role="button"]');
  addEventListener('keydown', e => {
    if (isTyping(e) && (e.key !== 'Escape' || e.target.type === 'search')) { if (e.key === 'Escape') { if (!dialog) canvas.focus({ preventScroll: true }); else if (!e.target.dataset.had) closeDialog(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave the browser's own shortcuts alone
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (dialog) closeDialog(); else if (side) closeSide(); else if (document.body.classList.contains('more-open')) closeMore(); else { hideCard(); highlight(null); } return; }
    if (dialog) return; // a dialog has the keyboard
    if (DRIVE[k] && !(k === ' ' && onButton(e))) {
      keys[DRIVE[k]] = true; keys.arrows = /^arrow/.test(k); if (k !== 'shift') e.preventDefault();
      if (['up', 'down', 'left', 'right', 'space'].includes(DRIVE[k])) { if (!free()) takeOver(); started(); }
    }
    if (e.repeat) return;
    if (/^[mbh?]$/.test(k)) e.preventDefault(); // or the letter would land in the search field that opens
    if (k === 'c') cycleCam();
    else if (k >= '1' && k <= '5') setMode(MODES[+k - 1]);
    else if (k === 'm') openDialog('mapPanel');
    else if (k === 'b') openDialog('places');
    else if (k === '/') { e.preventDefault(); $('search').focus(); }
    else if (k === 'r') resetCar();
    else if (k === 'home') toGate();
    else if (k === 't') toggleTour();
    else if (k === 'p' && tour.active) tour.pause();
    else if (k === 'n' && tour.active) tour.skip();
    else if (k === 'l') nextTime();
    else if (k === 'g') { if (look.ok) { setLook(LEVELS[(LEVELS.indexOf(look.level) + 1) % LEVELS.length]); toast('Graphics: ' + LOOK_LABEL[look.level]); } }
    else if (k === 'f') setRoadRules(!driver.roadRules);
    else if (k === 'u') { document.body.classList.toggle('clean'); }
    else if (k === 'h' || k === '?') openDialog('help');
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (DRIVE[k]) keys[DRIVE[k]] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  const touch = { up: false, down: false, left: false, right: false };
  document.querySelectorAll('[data-pad]').forEach(b => {
    const k = b.dataset.pad;
    const on = e => { e.preventDefault(); touch[k] = true; b.classList.add('on'); if (!free()) takeOver(); started(); };
    const off = e => { e.preventDefault(); touch[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); b.addEventListener('contextmenu', e => e.preventDefault());
  });
  function takeOver() { if (tour.active || tour.autopilot) { tour.stop('takeover'); toast('You have the wheel.'); } }
  let hasStarted = false;
  function started() { if (!hasStarted) { hasStarted = true; $('hint').classList.add('hide'); if (shownKey === 'start') hideCard(); } }

  // ---------------------------------------------------------------- panels and dialogs: one of each at a time
  let dialog = null, side = null, opener = null; const SIDES = { timePanel: 'timeBtn', setPanel: 'setBtn', busPanel: 'busBtn' };
  function openDialog(id, keep = false) { if (!keep) hideCard(); if (dialog === id) { closeDialog(); return; } if (dialog) closeDialog(false); closeSide(); closeMore(); opener = document.activeElement; dialog = id; started(); for (const k in keys) keys[k] = false; if (id === 'mapPanel') { map.setOpen(true); document.body.classList.add('map-open'); } else $(id).hidden = false; const f = $(id).querySelector(coarse || id === 'help' ? '.box-head > button' : 'input, .box-head > button'); if (f) f.focus(); }
  function closeDialog(back = true) { if (!dialog) return; const id = dialog; dialog = null; if (id === 'mapPanel') { if (map.open) map.setOpen(false); document.body.classList.remove('map-open'); } else $(id).hidden = true; if (back) (opener && opener.isConnected && opener !== document.body && opener.offsetParent ? opener : canvas).focus({ preventScroll: true }); }
  map.onClose = () => { if (dialog === 'mapPanel') closeDialog(); };
  // Tab stays inside a dialog; the information panel belongs to the map while the map is open
  document.addEventListener('keydown', e => { if (e.key !== 'Tab' || !dialog) return; const f = [$(dialog), ...(dialog === 'mapPanel' && card.classList.contains('on') ? [card] : [])].flatMap(q => [...q.querySelectorAll('button, input, a[href], summary')]).filter(q => (q.checkVisibility ? q.checkVisibility() : q.offsetParent) && !q.disabled), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); });
  document.querySelectorAll('.dialog').forEach(d => {
    d.addEventListener('pointerdown', e => { if (e.target === d) closeDialog(); });
  });
  for (const b of ['mapClose', 'placesClose', 'helpClose']) $(b).addEventListener('click', () => closeDialog());
  // after a click or a touch the keyboard goes back to driving
  document.querySelectorAll('.side input').forEach(i => i.addEventListener('pointerup', () => setTimeout(() => i.blur(), 0)));
  $('mapBtn').addEventListener('click', () => openDialog('mapPanel')); $('placesBtn').addEventListener('click', () => openDialog('places')); $('helpBtn').addEventListener('click', () => openDialog('help'));
  function openSide(id) { const was = side; closeSide(); if (was === id) return; side = id; $(id).hidden = false; $(SIDES[id]).setAttribute('aria-expanded', 'true'); document.body.classList.add('side-open'); closeMore(); busStatus(); $(id).querySelector('.panel-head button').focus({ preventScroll: true }); }
  function closeSide() { if (!side) return; const b = $(SIDES[side]); if ($(side).contains(document.activeElement)) (b.offsetParent ? b : $('moreBtn').offsetParent ? $('moreBtn') : canvas).focus({ preventScroll: true }); $(side).hidden = true; b.setAttribute('aria-expanded', 'false'); side = null; document.body.classList.remove('side-open'); }
  for (const [id, b] of Object.entries(SIDES)) { $(b).addEventListener('click', () => openSide(id)); $(id).querySelector('.panel-head button').addEventListener('click', closeSide); }
  const moreBtn = $('moreBtn'); function closeMore() { document.body.classList.remove('more-open'); moreBtn.setAttribute('aria-expanded', 'false'); }
  moreBtn.addEventListener('click', () => { const o = document.body.classList.toggle('more-open'); moreBtn.setAttribute('aria-expanded', String(o)); });

  // ---------------------------------------------------------------- how you are exploring
  const camBtn = $('camBtn'), modeBtns = [...document.querySelectorAll('[data-mode]')], HOW = { chase: 'Driving', driver: "Driver's view", walk: 'On foot. Drag or use the left and right arrows to look round; hold Shift to run', drone: 'Flying. Q and E go down and up', orbit: 'Orbiting. Drag to turn, scroll or pinch to zoom' };
  function setCamButton() { const m = rig.mode, g = m === 'driver' ? 'chase' : m; modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === g))); camBtn.setAttribute('aria-pressed', String(m === 'driver')); }
  function setMode(m, { placed = false } = {}) {
    if (m === 'walk') { if (tour.active || tour.autopilot) tour.stop(); if (!placed && rig.mode !== 'walk') { const s = rig.mode === 'chase' || rig.mode === 'driver', x0 = s ? driver.x - Math.cos(driver.h) * 1.7 : rig.mode === 'orbit' ? rig.orbit.target.x : camera.position.x, z0 = s ? driver.z + Math.sin(driver.h) * 1.7 : rig.mode === 'orbit' ? rig.orbit.target.z : camera.position.z, at = walker.free(x0, z0) && s ? [x0, z0] : walker.spot(x0, z0, { ok: (x, z) => grid.ownerAt(x, z) < 0 }); if (!at) { toast('There is no room to stand here.'); return; } const d = rig.target, far = Math.hypot(d.x - at[0], d.z - at[1]); walker.place(at[0], at[1], s ? driver.h : far > 2 ? Math.atan2(d.x - at[0], d.z - at[1]) : 0); } rig.walkPitch = 0; rig.setMode('walk', { force: placed }); }
    else if (m === 'orbit') { const on = rig.mode === 'walk' ? walker : driver; rig.setMode('orbit', { target: [on.x, 1.5, on.z], dist: 30 }); }
    else rig.setMode(m);
    setCamButton();
  }
  function cycleCam() { const m = MODES[(MODES.indexOf(rig.mode) + 1) % MODES.length]; setMode(m); toast(HOW[m] + '.'); }
  modeBtns.forEach(b => b.addEventListener('click', () => { setMode(b.dataset.mode); if (!coarse || b.dataset.mode !== 'chase') toast(HOW[b.dataset.mode] + '.'); started(); }));
  camBtn.addEventListener('click', () => { setMode(rig.mode === 'driver' ? 'chase' : 'driver'); started(); });
  setCamButton();
  function resetCar() { tour.stop(); driver.resetToRoad(); toast('Car moved to the nearest road.'); }
  function toGate() { tour.stop(); closeSide(); if (rig.mode === 'walk') { const at = walker.spot(entrance.start.x, entrance.start.z); if (at) walker.place(at[0], at[1], entrance.start.h); setMode('walk', { placed: true }); } else { driver.place(entrance.start.x, entrance.start.z, entrance.start.h); if (rig.mode !== 'driver') rig.setMode('chase', { force: true }); setCamButton(); } highlight(null); toast('Back at the main gate.'); }
  $('gateBtn').addEventListener('click', () => { toGate(); started(); }); $('resetBtn').addEventListener('click', resetCar);
  const tourBtn = $('tourBtn');
  function toggleTour() { started(); if (tour.active) tour.stop(); else { closeSide(); tour.start(0); toast('The car drives itself round 17 stops. Press any movement key to take over.'); } }
  tourBtn.addEventListener('click', toggleTour);
  $('tourPause').addEventListener('click', () => tour.pause());
  $('tourSkip').addEventListener('click', () => tour.skip());
  $('tourStop').addEventListener('click', () => tour.stop());
  function tourUI(st) {
    const bar = $('tourBar'), on = st.active || !!st.autopilot;
    bar.hidden = !on; tourBtn.setAttribute('aria-pressed', String(st.active)); { const t = st.active ? 'Stop tour' : 'Guided tour'; tourBtn.querySelector('.t').textContent = t; tourBtn.title = t; }
    $('tourPause').hidden = !st.active; $('tourSkip').hidden = !st.active;
    $('tourPause').textContent = st.paused ? 'Resume' : 'Pause';
    if (st.autopilot) $('tourTitle').textContent = 'Driving to ' + st.autopilot.label;
    else if (st.active) $('tourTitle').textContent = `Stop ${st.k + 1} of ${st.n}: ${st.stop.title}`;
    if (st.reason && st.reason.startsWith('arrived:')) toast('Arrived: ' + st.reason.slice(8));
    if (st.reason === 'finished') toast('That was the tour. The car is yours.');
    setCamButton();
  }
  // tell the driver why the car stops at a pedestrian zone
  let lastZone = 0; const zoneNote = () => { if (driver.atNoEntry) { driver.atNoEntry = false; if (performance.now() - lastZone > 8000 && !tour.active && !tour.autopilot) toast(driver.noEntryText || 'Pedestrians only beyond this point.'); driver.noEntryText = null; lastZone = performance.now(); } };
  $('mapFit').addEventListener('click', () => map.fitCampus());
  $('mapMe').addEventListener('click', () => { const p = map.getCar(); map.centreOn(p.x, p.z, 2.4); });
  $('mapIn').addEventListener('click', () => { const r = $('bigmap').getBoundingClientRect(); map.zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1.4); });
  $('mapOut').addEventListener('click', () => { const r = $('bigmap').getBoundingClientRect(); map.zoomAt(r.left + r.width / 2, r.top + r.height / 2, 1 / 1.4); });
  document.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.layer, v = map.show[k] = !map.show[k]; b.setAttribute('aria-pressed', String(v)); }));
  $('minimap').addEventListener('click', () => openDialog('mapPanel'));
  $('minimap').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openDialog('mapPanel'); } });
  function setRoadRules(v) { driver.roadRules = v; $('roadsOnly').checked = v; toast(v ? 'The car stays on roads and car parks.' : 'The car can use paths, lawns and woods at walking pace.'); }
  $('roadsOnly').addEventListener('change', e => setRoadRules(e.target.checked));
  // time of day
  const range = $('timeRange'); let running = false, clockAt = 0;
  function showTime() { const h = sky.hour, m = Math.round(h * 60) % 1440, t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), e = sky.elevation; $('clock').textContent = t; range.value = h; const w = e < -12 ? 'Night' : e < -4 ? (h < 12 ? 'Before dawn' : 'Dusk') : e < 2 ? (h < 12 ? 'Sunrise' : 'Sunset') : e < 12 ? (h < 12 ? 'Early morning' : 'Golden hour') : h < 12 ? 'Morning' : 'Afternoon'; $('clockWord').textContent = w; range.setAttribute('aria-valuetext', t + ', ' + w); document.querySelectorAll('[data-time]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(PRESETS[b.dataset.time] - h) < 0.03))); }
  function setHour(h, keep = false) { sky.setHour(((h % 24) + 24) % 24); if (!keep) { running = false; $('timeRun').checked = false; } showTime(); }
  const setTime = n => setHour(PRESETS[n]);
  const ORDER = ['morning', 'day', 'golden', 'sunset', 'dusk', 'evening'], NAMES = { morning: 'Morning', day: 'Day', golden: 'Golden hour', sunset: 'Sunset', dusk: 'Dusk', evening: 'Night' }; function nextTime() { const n = ORDER.find(o => PRESETS[o] > sky.hour + 0.03) || ORDER[0]; setTime(n); toast(NAMES[n]); }
  showTime();
  range.addEventListener('input', () => setHour(+range.value)); document.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => setTime(b.dataset.time))); $('timeRun').addEventListener('change', e => { running = e.target.checked; });
  // graphics: Full, Light or Low. Stepped down by itself on slow devices until the visitor chooses
  const LOOK_LABEL = { full: 'Full', light: 'Light', off: 'Low' }, NEAR = trees.near; let autoLook = !saved.gfx, basePR = maxPR;
  function shadows(n) { n = Math.min(n, renderer.capabilities.maxTextureSize); if (sun.shadow.mapSize.x === n && SH === n) return; SH = n; sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  function setLook(l, auto = false) {
    if (!auto) { autoLook = false; save({ gfx: l }); } look.setLevel(l); l = look.level; if (detail) detail.set(l !== 'off');
    shadows(isPhone ? 1024 : { full: 4096, light: 2048, off: 1024 }[l]); trees.setNear(isPhone ? NEAR : { full: NEAR, light: NEAR * 0.75, off: 32 }[l]);
    basePR = isPhone ? Math.min(maxPR, 1.5) : l === 'off' ? Math.min(maxPR, 1.25) : maxPR; pr = basePR; renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); showLook(auto);
  }
  function showLook(auto) { document.querySelectorAll('[name="gfx"]').forEach(i => { i.checked = i.value === look.level; i.disabled = !look.ok && i.value !== 'off'; }); $('gfxNote').textContent = { full: 'Reflections, light shafts, soft shading and the sharpest shadows.', light: 'Glow and colour, without reflections or soft shading.', off: 'The fastest: plain lighting, fewer leaves, smaller shadows.' }[look.level] + ' Suggested for this device: ' + LOOK_LABEL[advised] + '.' + (auto && look.level !== advised ? ' Lowered because the picture was slow.' : ''); }
  document.querySelectorAll('[name="gfx"]').forEach(i => i.addEventListener('change', () => setLook(i.value))); setLook(look.level, true); autoLook = !saved.gfx;
  // how much traffic
  const setTraffic = n => { traffic.density(n); junction.density(n); document.querySelectorAll('[name="traf"]').forEach(i => { i.checked = i.value === n; }); };
  document.querySelectorAll('[name="traf"]').forEach(i => i.addEventListener('change', () => { setTraffic(i.value); save({ traf: i.value }); })); setTraffic(['low', 'normal', 'high'].includes(saved.traf) ? saved.traf : 'normal');
  function setStill(v) { reduceMotion = v; rig.still = v; $('lessMotion').checked = v; document.body.classList.toggle('still', v); } setStill(reduceMotion);
  $('lessMotion').addEventListener('change', e => { setStill(e.target.checked); save({ still: e.target.checked }); });
  // shuttle panel
  const busList = $('busStops');
  busList.innerHTML = ['<li>Egham Station <i>off the map</i></li>', ...fleet.stops.map(s => `<li>${s.name} <i>${s.where}</i></li>`), '<li>Egham Station <i>off the map</i></li>'].join('');
  function busStatus() {
    if (side !== 'busPanel') return; const s = fleet.status(), i = s.mode === 'away' ? 0 : s.index < 0 || s.index >= fleet.stops.length ? fleet.stops.length + 1 : s.index + 1;
    const now = s.text + (s.mode === 'drive' ? `. ${s.next} in ${s.metres > 950 ? (s.metres / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(s.metres / 10) * 10) + ' m'}` : ''); if ($('busNow').textContent !== now) $('busNow').textContent = now; $('busWho').textContent = `${s.aboard} on board, ${s.waiting} waiting at the next stop`;
    [...busList.children].forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'next' : ''; });
  }
  $('busWatch').addEventListener('click', () => { if (tour.active) tour.stop(); if (fleet.bus.mode === 'away') { toast('The shuttle is off the map, at Egham Station. It will be back in a few seconds.'); return; } rig.setMode('orbit', { target: [fleet.bus.x, 1.4, fleet.bus.z], dist: 19, yaw: fleet.bus.h + 0.9, force: true }); rig.orbit.pitch = 0.24; watching = true; setCamButton(); });
  // one search for buildings, departments, facilities, car parks and bus stops: in the toolbar, on the map and in the list
  for (const [id, name] of [['tennis', 'Tennis courts'], ['nobles', 'Football pitches']]) { const e = ENTRIES.find(q => q.id === id), p = entryPos(e); if (p) marks.push({ kind: 'sport', x: p[0], z: p[1], name, short: name, entry: e }); }
  if (env.american_football) marks.push({ kind: 'sport', x: env.american_football.c[0], z: env.american_football.c[1], name: 'American football field', short: 'American football', sub: 'Sports ground', about: 'Marked out on the ground beside Eastfield. The game, teams and spectators are simulated.' });
  places.push(...marks.filter(m => !m.entry || (m.kind === 'gate' && !m.out)).map(m => ({ id: 'pt:' + m.name, name: m.name, sub: m.sub || 'Entrance', about: m.about, alt: [], text: '', mark: m })), ...items.filter(i => i.kind === 'building' && !i.entry && !i.b.data.name && !i.b.data.identities).map(i => ({ id: i.key, name: 'Building ' + i.key, sub: 'Name not published', alt: [], text: '', item: i, quiet: true })));
  const index = buildIndex(places), choose = p => { if (p.mark) { showMark(p.mark); if (map.open) map.centreOn(p.mark.x, p.mark.z, 2.2); else focusOn(p.mark.entry || null, null, [p.mark.x, p.mark.z]); return; } const e = p.entry, it = p.item || (e ? (e.ref.building ? itemFor(e.ref.building) : null) : itemFor(p.id)), at = it ? it.centre : entryPos(e); if (map.open && at) map.centreOn(at[0], at[1], 2.2); started(); selectItem(it || { entry: e }, { fromSearch: true, as: it && it.b && it.b.data.identities ? p.name : null }); };
  bindSearch($('search'), $('searchHits'), index, choose); bindSearch($('mapSearch'), $('mapResults'), index, choose);
  fillList(places.filter(p => !p.quiet), (k, p) => { closeDialog(false); choose(p); if (k !== 'show') setTimeout(() => { const b = cardBody.querySelector(`[data-act="${k}"]`); if (b) b.click(); }, 0); });
  // sound: off until switched on
  const audio = new Sound(), soundBtn = $('soundBtn'); audio.volume = saved.vol ?? 0.6; $('volume').value = audio.volume;
  soundBtn.addEventListener('click', () => { try { audio.toggle(); } catch (e) { toast('This browser would not start sound.'); return; } const t = audio.on ? 'Sound on' : 'Sound off'; soundBtn.setAttribute('aria-pressed', String(audio.on)); soundBtn.title = t; soundBtn.innerHTML = icon(audio.on ? 'sound' : 'mute') + `<span class="t">${t}</span>`; });
  $('volume').addEventListener('input', e => { audio.setVolume(+e.target.value); save({ vol: +e.target.value }); });
  const ear = new T.Vector3(); function hear(dt) {
    const ev = HEARD.splice(0); if (!audio.on) return; const p = camera.position; camera.getWorldDirection(ear); const g = terrain.sample(p.x, p.z), nearPeople = c => { let n = 0; for (const q of c) if (q.x !== undefined && !(q.y < -50) && Math.abs(q.x - p.x) < 24 && Math.abs(q.z - p.z) < 24) n++; return n; };
    if (hear.t === undefined || (hear.t -= dt) < 0) { hear.t = 0.5; hear.n = p.y - g > 40 ? 0 : nearPeople(people.all) + nearPeople(onlookers.people) * 1.5 + nearPeople(junction.people); let bd = 1e9, b = null, n = 0; for (const v of traffic.vehicles) if (v.mode !== 'away') { const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; b = v; } if (d < 90) n++; } hear.b = b; hear.k = Math.min(1, 0.4 + n * 0.12); }
    const b = hear.b, c = lc.at(walker.x, walker.z); audio.update(dt, { x: p.x, z: p.z, yaw: Math.atan2(ear.x, ear.z), height: Math.max(0, p.y - g), crowd: hear.n, traffic: b ? [b.x, b.z, hear.k * (0.35 + Math.min(1, Math.abs(b.v || 0) / 9))] : [1e5, 1e5, 0], speed: driver.v, driving: rig.mode !== 'walk' && rig.mode !== 'drone', bus: fleet.bus.mode === 'away' ? [1e5, 1e5, 0] : [fleet.bus.x, fleet.bus.z, fleet.bus.v], night: sky.look.night, hour: sky.hour, step: rig.mode === 'walk' ? walker.step : 0, soft: c === 1 || c === 2, events: ev });
  }
  let toastT = 0; function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); toastT = performance.now(); setTimeout(() => { if (performance.now() - toastT >= 3900) el.classList.remove('on'); }, 4000); }

  // start card
  cardBody.innerHTML = $('tpl-start').innerHTML; card.classList.add('on'); shownKey = 'start'; cardBody.querySelector('[data-act="tour"]').onclick = toggleTour; cardBody.querySelector('[data-act="walk"]').onclick = () => { started(); hideCard(); setMode('walk'); toast(HOW.walk + '.'); }; $('startClose').onclick = () => { started(); hideCard(); };
  // proximity: show the card for the nearest landmark you drive up to (as in the original project)
  const prox = ENTRIES.filter(e => e.tour || e.ref.building).map(e => { const p = entryPos(e); const it = e.ref.building ? itemFor(e.ref.building) : null; const rad = it ? Math.sqrt(Math.abs(ringArea(it.rings[0]))) * 0.75 + 18 : e.ref.place ? ((data.places.find(q => q.id === e.ref.place) || {}).r || 60) : 40; return p ? { e, p, rad, it } : null; }).filter(Boolean);
  // a word when the visitor drives past a permit gate or on to a private road; these are not blocked, so that authorised use stays possible
  const notices = [...env.permit_gates.map(g => ({ near: (x, z) => Math.hypot(g.x - x, g.z - z) < 7, text: 'Permit holders and deliveries only beyond this gate.' })), ...data.access.filter(a => a.status === 'restricted' && a.pts.length > 1).map(a => ({ near: (x, z) => a.pts.some((q, i) => i && distToSegment(x, z, ...a.pts[i - 1], ...q) < a.w / 2), text: 'Private road: authorised vehicles only.' }))]; let inNotice = null;
  function permitNote() { const n = tour.active || tour.autopilot ? null : notices.find(q => q.near(driver.x, driver.z)) || null; if (n && n !== inNotice) toast(n.text); inNotice = n; }
  let proxCheck = 0;
  function proximity() {
    if (!hasStarted || tour.active || dialog || side || selected || rig.mode === 'orbit' || rig.mode === 'drone' || (shownKey && String(shownKey).startsWith('pt:'))) return; const me = rig.mode === 'walk' ? walker : driver;
    let best = null, bd = 1e9; for (const q of prox) { const d = Math.hypot(q.p[0] - me.x, q.p[1] - me.z); if (d < q.rad && d < bd) { bd = d; best = q; } }
    if (best && shownKey !== best.e.id) { if (dismissed !== best.e.id) showEntry(best.e, { auto: true }); }
    else if (!best && shownKey && shownKey !== 'start' && !selected && card.dataset.auto !== 'pinned') { hideCard(); dismissed = null; }
  }

  // ---------------------------------------------------------------- loop
  const speedEl = $('speed');
  // when the car drives itself: stay behind the shuttle or a security car, and wait while it waits
  function keepDistance(auto) {
    if (!auto || auto.steer === undefined) return auto;
    for (const l of tour.lights) { // red lights
      const dx = l.x - driver.x, dz = l.z - driver.z, s = Math.sin(driver.h), c = Math.cos(driver.h), f = dx * s + dz * c - driver.len / 2 - 0.6; if (f < -1.5 || f > 40 || Math.abs(dx * c - dz * s) > 6 || driver.v < 0) continue; const st = l.state(); if (st === 'green' || (st === 'amber' && f < driver.v * driver.v / 6)) continue;
      if (driver.v > Math.sqrt(2 * 2.4 * Math.max(0, f)) - 0.2) { const w = tour.autopilot ? tour.autopilot.follow : tour.follow; if (w) w.stuckT = 0; if (tour._q) tour._q.t = 0; return driver.v < 0.4 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0.85 }; }
    }
    if (driver.manoeuvring && fleet.approaching(driver, 26)) { const w = tour.autopilot ? tour.autopilot.follow : tour.follow; if (w) w.stuckT = 0; if (tour._q) tour._q.t = 0; return Math.abs(driver.v) < 0.4 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0, handbrake: true }; } // turning round in the road: let the traffic pass
    const near = driver.v > 1 ? fleet.oncoming(driver) : 0; if (near) auto = { ...auto, steer: clamp(auto.steer + 0.35 + 0.35 * Math.min(1, near), -1, 1), throttle: driver.v > 3 ? 0 : auto.throttle, brake: driver.v > 4 ? 0.4 : auto.brake }; const fl = tour.autopilot ? tour.autopilot.follow : tour.follow, g = Math.min(fleet.ahead(driver, 18), fl && !driver.manoeuvring ? fleet.aheadOn(driver, fl, 18, junction.foot().map(p => ({ x: p.x, z: p.z, h: p.h, v: 0, len: 0.8, wid: 0.8 }))) : 18); if (g >= 18 || driver.v < 0 || driver.v <= Math.sqrt(4 * Math.max(0, g - 3)) - 0.2) return auto;
    const f = tour.autopilot ? tour.autopilot.follow : tour.follow; if (f) f.stuckT = 0; if (tour._q) tour._q.t = 0; return driver.v < 0.3 ? { brake: 0, handbrake: true } : { steer: auto.steer, throttle: 0, brake: 0.8 };
  }
  // a car left in the road must not hold up the shuttle or the patrols for ever: a word first, then it is parked out of the way
  let held = 0, heldTold = false, heldWho = null, heldCheck = 0;
  const inWay = () => { if (tour.active || tour.autopilot || Math.abs(driver.v) > 0.3) return null; for (const a of fleet.agents.concat(traffic.vehicles)) { if (a.mode === 'away' || Math.abs(a.v) > 0.35 || (a.mode !== undefined && a.mode !== 'drive')) continue; const dx = driver.x - a.x, dz = driver.z - a.z, s = Math.sin(a.h), c = Math.cos(a.h), f = dx * s + dz * c - a.len / 2; if (f > -1 && f < 9.5 && Math.abs(dx * c - dz * s) < 3.4) return a; } return null; };
  function parkClear() { // the nearest space where a car fits, off every line that the fleet and the traffic drive
    const lines = fleet.agents.map(a => a.path || a.p).filter(Boolean).concat(Object.values(traffic.paths)).map(p => (p.path || p).pts).filter(Array.isArray), fits = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h); for (const f of [-2.4, -1.2, 0, 1.2, 2.4]) for (const r of [-1, 0, 1]) { const X = x + s * f + c * r, Z = z + c * f - s * r; if (grid.isSolid(X, Z) || driver.dyn(X, Z) || noEntry(X, Z) || lc.at(X, Z) !== CLS.ROAD) return false; } return true; };
    const clear = (x, z) => { for (const l of lines) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (Math.abs(a[0] - x) > 30 || Math.abs(a[1] - z) > 30) continue; if (distToSegment(x, z, a[0], a[1], b[0], b[1]) < 3.6) return false; } return true; };
    for (let r = 4; r < 420; r += 2) for (let k = 0, n = Math.ceil(r * 1.6); k < n; k++) { const q = k / n * 6.2832, x = driver.x + Math.cos(q) * r, z = driver.z + Math.sin(q) * r; if (lc.at(x, z) !== CLS.ROAD || !clear(x, z)) continue; for (const h of [driver.h, driver.h + 0.785, driver.h + 1.571, driver.h - 0.785]) if (fits(x, z, h)) { driver.place(x, z, h); return r; } } return 0;
  }
  function clearWay(dt) {
    if ((heldCheck += dt) < 0.5) return; const step = heldCheck; heldCheck = 0; if (reduceMotion) return; const w = inWay(); if (w) heldWho = w; if (keys.up || keys.down || touch.up || touch.down) { if (!free()) held = Math.min(held, 8); } held = w ? held + step : Math.max(0, held - step * 1.5); if (!held) heldTold = false;
    const who = heldWho === fleet.bus ? 'the shuttle' : fleet.agents.includes(heldWho) ? 'a security car' : 'traffic';
    if (held > 8 && !heldTold) { heldTold = true; toast(`Your car is holding up ${who}. Please move it, or it will be parked for you.`); }
    if (held > 30) { held = 0; heldTold = false; const far = parkClear(); if (far) { if (rig.mode === 'chase') rig.setMode('chase', { force: true }); toast(`Your car was in the way of ${who}, so it has been parked ${far < 50 ? 'close by' : 'about ' + Math.round(far / 10) * 10 + ' m away'}.`); } }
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
    const pushed = { up: keys.up || touch.up, down: keys.down || touch.down, shift: keys.shift, q: keys.q, e: keys.e }, L = keys.left, Rr = keys.right, turn = (Rr && keys.arrows || touch.right ? 1 : 0) - (L && keys.arrows || touch.left ? 1 : 0); // on foot and in the air the arrows (and the touch pads) turn, A and D step sideways
    if (free()) { pushed.left = L && !keys.arrows; pushed.right = Rr && !keys.arrows; pushed.turn = turn; }
    if (rig.mode === 'walk' && !auto) { if (rig.blend >= 0.98) walker.update(dt, pushed, { fast: coarse ? 1.4 : 1 }); if (fleet.hits(walker.x, walker.z)) { const at = walker.spot(walker.x, walker.z, { from: 0.75, to: 8 }), v = walker.v; if (at) { walker.place(at[0], at[1], walker.h); walker.v = v; toast('You step out of the way.'); } } /* walked out too close for a vehicle to stop */ driver.update(dt, { brake: 0, handbrake: true }); }
    else if (rig.mode === 'drone' && !auto) { rig.droneMove(dt, pushed); driver.update(dt, { brake: 0, handbrake: true }); }
    else if (auto) driver.update(dt, auto);
    else driver.update(dt, { throttle: (keys.up || touch.up) ? 1 : 0, brake: (keys.down || touch.down) ? 1 : 0, steer: ((keys.left || touch.left) ? 1 : 0) - ((keys.right || touch.right) ? 1 : 0), handbrake: keys.space });
    car.root.position.set(driver.x, driver.y, driver.z); car.root.rotation.set(driver.pitch, driver.h, driver.roll, 'YXZ');
    car.body.rotation.z = clamp(-driver.steer * driver.v * 0.012, -0.05, 0.05);
    for (const w of car.wheels) { w.w.rotation.x = driver.wheelRot; if (w.front) w.hub.rotation.y = driver.steer; }
    car.lights(driver.v < vWas - 0.6 * dt && driver.v > -0.1 && (keys.down || touch.down || keys.space || !!(auto && (auto.brake || auto.handbrake))), driver.v < -0.15); vWas = driver.v; car.occ.visible = car.glass.visible = rig.mode !== 'driver';
    if (!reduceMotion) { junction.update(dt, camera, traffic.vehicles.concat(fleet.agents)); traffic.update(dt, driver, camera, fleet.agents); fleet.update(dt, driver, camera, traffic.vehicles); people.update(dt, camera, [driver, ...traffic.vehicles, ...fleet.agents]); sky.tick(time); } else { fleet.show(camera); traffic.show(camera); junction.view(camera); people.update(0, camera, [], true); }
    if (watching) { if (rig.mode !== 'orbit') watching = false; else rig.orbit.target.set(fleet.bus.x, fleet.bus.y + 1.4, fleet.bus.z); } football.update(dt, camera, reduceMotion); tennis.update(dt, camera, reduceMotion); gridiron.update(dt, camera, reduceMotion); onlookers.update(dt, camera, reduceMotion); nearby(); surroundings.update(driver, dt);
    if (running) { sky.setHour((sky.hour + dt * 0.1) % 24); if ((clockAt += dt) > 0.25) { clockAt = 0; if (side === 'timePanel') showTime(); } }
    clearWay(dt); rig.update(dt, driver);
    trees.update(camera.position); founders.update(camera.position);
    if (selected) beacon.position.y = selected.y0 + selected.height + 6 + Math.sin(now / 300) * 0.8, beacon.rotation.y += dt;
    // shadows follow what the camera looks at; snap to texels to stop shimmering
    const focus = rig.mode === 'chase' || rig.mode === 'driver' ? new T.Vector3(driver.x, driver.y, driver.z) : rig.mode === 'walk' ? new T.Vector3(walker.x, walker.y, walker.z) : rig.target.clone().setY(terrain.sample(rig.target.x, rig.target.z));
    const texel = (2 * SHR) / SH; focus.x = Math.round(focus.x / texel) * texel; focus.z = Math.round(focus.z / texel) * texel;
    fsun.copy(sunDir).multiplyScalar(300).add(focus); sun.position.copy(fsun); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    sky.sky.position.copy(camera.position);
    if (now - proxCheck > 250) { proxCheck = now; proximity(); permitNote(); busStatus(); if (shownFor && shownFor.live) { const l = cardBody.querySelector('.live'); if (l) l.innerHTML = liveText(shownFor.live); } }
    map.draw(); hear(dt); zoneNote();
    { const t = rig.mode === 'walk' ? walker.v > 2.6 ? 'Running' : walker.v > 0.2 ? 'Walking' : 'On foot' : Math.round(Math.abs(driver.v) * 2.237) + ' mph'; if (speedEl.textContent !== t) speedEl.textContent = t; }
    if (tour.active || tour.autopilot) $('tourDist').textContent = tour.phase === 'drive' ? tour.remainingLabel() : 'Looking around';
    if (detail) detail.update(camera.position); look.render(camera);
    // adaptive resolution: keep frames under ~33 ms on slower devices
    if (now - lastAdapt > 1500) { lastAdapt = now; const target = isPhone ? 30 : 22; if (frameAvg > target && autoLook && look.level !== 'off') { setLook(look.level === 'full' ? 'light' : 'off', true); frameAvg = 16; } else if (frameAvg > target && pr > basePR * 0.55) { pr = Math.max(basePR * 0.55, pr - 0.15); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); if (++slow === 2) trees.setNear(50); else if (slow === 4) trees.setNear(28); } else if (frameAvg < 13 && pr < basePR) { pr = Math.min(basePR, pr + 0.1); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); } }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (map.open) map.resizeBig(); });
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  progress('Preparing the view…', 0.95); await nextFrame();
  { // build every shader and upload the textures now, so that new areas do not stutter when first seen
    trees.update(camera.position); founders.update(camera.position); look.warm(camera); const seen = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k] && m[k].image && !seen.has(m[k])) { seen.add(m[k]); renderer.initTexture(m[k]); } });
  }
  progress('Ready', 1);
  $('loading').classList.add('done'); setTimeout(() => { $('loading').hidden = true; }, 600); const warm = () => { if (traffic.prepare()) setTimeout(warm, 120); }; setTimeout(warm, 300);
  const readyAt = performance.now();
  requestAnimationFrame(frame);
  if (coarse) document.body.classList.add('touch');

  // hooks used by the automated tests (harmless in normal use)
  // render one frame from a given pose and return it as an image (used by the automated visual checks)
  function view(pos, target, { hideCar = false } = {}) {
    camera.position.set(...pos); camera.lookAt(new T.Vector3(...target));
    const f = new T.Vector3(target[0], terrain.sample(target[0], target[2]), target[2]), texel = (2 * SHR) / SH; f.x = Math.round(f.x / texel) * texel; f.z = Math.round(f.z / texel) * texel;
    sun.position.copy(sunDir).multiplyScalar(300).add(f); sun.target.position.copy(f); sun.target.updateMatrixWorld();
    sky.sky.position.copy(camera.position); trees.update(camera.position); founders.update(camera.position); if (detail) detail.update(camera.position, true); camera.updateMatrixWorld(); football.update(0, camera); tennis.update(0, camera); gridiron.update(0, camera); onlookers.update(0, camera); people.update(0, camera, [], true); fleet.show(camera); traffic.show(camera); junction.view(camera); nearby(); car.root.visible = !hideCar;
    look.render(camera); const url = canvas.toDataURL('image/jpeg', 0.88); car.root.visible = true; return url;
  }
  window.__rhul = { walker, setMode, toGate, walkAt, inWay, parkClear, clearWay, audio, setHour, marks, places, index, openDialog, openSide, advised, setStill, people, tennis, gridiron, onlookers, junction, fleet, keepDistance, car, traffic, football, env, start: entrance.start, THREE: T, renderer, scene, camera, driver, rig, tour, map, items, grid, lc, terrain, data, founders, keys, select: k => selectItem(itemFor(k)), entries: ENTRIES, frameAvg: () => frameAvg, trees, view, sun, sky, setTime, look, setLook, detail, lights: MT };
  if (/[?&]test\b/.test(location.search)) import('./devicetest.js').then(m => m.deviceTest(window.__rhul, setLook, readyAt)); // self-test for real devices
  void pointInPoly; void near;
}
// no WebGL: the campus as text
function textOnly(places) { document.body.classList.add('no-webgl'); $('loading').hidden = true; fillList(places, null); $('places').hidden = false; $('placesClose').hidden = true; const p = document.createElement('p'); p.innerHTML = '<b>This browser could not start 3D graphics, so here is the campus as a list.</b>'; $('places').querySelector('.box-body').prepend(p); }
function fail(msg) { const t = $('loadingText'); if (t) t.textContent = msg; const b = $('loadingBar'); if (b) b.style.background = '#c0392b'; }
main().catch(e => { console.error(e); fail('Something went wrong while building the campus: ' + e.message); });

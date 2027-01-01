# RHUL Digital Campus: reconstruction notes

`rhul.html` is a drivable 3D model of Royal Holloway's Egham campus. This folder holds its code, data and the
pipeline that builds the data. The page before this rebuild is kept unchanged as
[`rhul-classic.html`](../rhul-classic.html), so the previous version can still be opened and restored.

This is an unofficial tribute by Alex Philip (MSc Information Security, 2022–2024). It is not affiliated with or
endorsed by Royal Holloway, University of London.

---

## 1. Running it

The site is static. It needs no build step, no API keys and no server code.

```bash
# from the repository root
python3 -m http.server 8000
# open http://localhost:8000/rhul.html
```

GitHub Pages serves the same files. All paths are relative (`rhul/js/main.js` resolves `../data/` from its own
URL). Since Phase 6C nothing comes from another server: Three.js r128 and the typeface are in `vendor/`. The same files
can be installed as an app on a phone, tablet or computer and run without a connection, and are packed as a desktop
application for macOS, Windows and Linux. See the [installation guide](PHASE6C_INSTALLATION_GUIDE.md) and the
[release guide](PHASE6C_RELEASE_GUIDE.md).

**After every change of a file the campus needs, run `python3 rhul/tools/make_precache.py`.** It writes the list of files
with their checksums that the offline copy and the desktop application are made from. The build stops if it is out of date.

Regenerating the data (only needed after editing the pipeline; run all of them, in this order):

```bash
pip install numpy scipy opencv-python-headless scikit-image shapely pyproj
python3 rhul/tools/build_data.py      # writes rhul/data/campus.json and rhul/data/landcover.png
python3 rhul/tools/build_terrain.py   # writes rhul/data/terrain.json, terrain_near.bin and terrain_far.bin
python3 rhul/tools/build_environment.py   # writes rhul/data/environment.json (planting, furniture, walls, neighbours)
python3 rhul/tools/entrances.py       # writes rhul/data/entrances.json
python3 rhul/tools/walkways.py        # adds the path links; writes the walkway audit
python3 rhul/tools/direction_boards.py    # works out the finger posts
```

The pipeline is deterministic: running it again produces a byte-identical `campus.json`.

## 2. Controls

| Input | Action |
|---|---|
| ↑ / W, ↓ / S | Accelerate; brake, then reverse |
| ← / A, → / D | Steer |
| Space | Handbrake |
| C, or 1–4 | Camera: chase, driver (first person), drone (free-look: arrows/WASD, Q/E down/up, Shift faster), orbit |
| Drag, scroll, pinch | Look around and zoom (orbit and drone) |
| Tap or click a building | Information panel with sources, *Focus camera* and *Drive there* |
| M | Campus map with search |
| T, P, N | Start or stop the guided tour, pause, skip to the next stop. Any driving key takes over. |
| F | Roads only / free roam (footpaths and lawns at walking pace) |
| R | Move the car back to the nearest road |
| U | Sound on or off |
| H or ? | Help |
| Esc | Close the map, panel or help |

On touch screens the page shows on-screen pedals and steering. The toolbar shows icons; the rest is in Settings.

## 3. Code layout

| File | Purpose |
|---|---|
| `rhul.html` | Page shell, HUD, map panel, help dialog and loading screen. Style and markup were redesigned in Phase 5E. |
| `js/main.js` | Start-up, renderer, sky and lighting, scene assembly, collision fill, HUD wiring, picking, keyboard and touch input, frame loop. Exposes `window.__rhul` for automated tests. |
| `js/device.js` | Recognises phone, tablet, laptop, desktop or a computer without graphics hardware and chooses the starting quality; remembers settings on the device. |
| `js/offline.js`, `js/offlinestore.js`, `../rhul-sw.js` | Installable app: saving all files with checksums, updates, full screen; the worker that downloads; the service worker that answers without a connection. |
| `precache.json`, `version.json`, `manifest.json`, `offline.html`, `icons/`, `vendor/` | File list with checksums, version, app manifest, fallback page, icons, Three.js and typeface. |
| `desktop/` | The desktop application (Electron): window, rules, build settings. |
| `js/terrain.js` | Ground heights: loading, sampling, the terrain mesh, and helpers that seat objects on it. |
| `js/founders.js` | Parametric Founder's Building (section 6). |
| `js/buildings.js` | All other buildings, extruded from surveyed footprints and dressed by architectural archetype. |
| `js/facades.js` | Façades from Phases 3B and 3C, pitched and mansard roofs, buildings made of surveyed parts, chimneys and dormers. |
| `js/materials.js` | Procedurally painted PBR textures (brick, stone, roof tiles, lead, asphalt, paving, grass and others). Colour, normal and roughness maps. |
| `js/ground.js` | Land-cover raster, splat-shaded ground, kerbs, road markings. |
| `js/landscape.js` | Trees (five species, level of detail), lamps, bollards, barriers, benches, boundary walls, entrance gates, lodges, footbridge, tennis courts. |
| `js/collision.js` | 0.5 m occupancy grid: hard and soft obstacles, building heights and owners. Used for collisions, camera avoidance and picking. |
| `js/vehicle.js` | The visitor's car and the kinematic driving model. |
| `js/cameras.js` | Chase, driver, drone, orbit and cinematic cameras with smooth blending and building avoidance. |
| `js/router.js` | Road-graph routing (Dijkstra) with path smoothing and a path follower (speed profile, multi-point turns, recovery). |
| `js/tour.js` | Guided tour and *Drive there*. |
| `js/map.js` | Vector minimap and full campus map: search, legend, zoom and pan, selection, route line, north arrow, scale bar. |
| `js/info.js` | Information-panel text with confidence levels and source links. |
| `js/traffic.js` | A30 buses and cars, and pedestrians on the footpath network. |
| `tools/build_data.py` | Data pipeline (section 5). |
| `tools/building_parts.py` | Surveyed outlines, building parts, and the evidence class of each façade. |
| `tools/build_terrain.py` | Terrain pipeline ([`PHASE3_TERRAIN_DATA.md`](PHASE3_TERRAIN_DATA.md)). |
| `tools/build_environment.py`, `js/environment.js`, `js/trees.js`, `js/sky.js` | Phase 4 grounds, surroundings, trees and light ([`PHASE4_REPORT.md`](PHASE4_REPORT.md)). |
| `js/render.js`, `js/detail.js`, `tools/source/osm2026b.json` | Phase 4B rendering pipeline, ground cover, and mapped walls, paths, crossings and access ([`PHASE4B_REPORT.md`](PHASE4B_REPORT.md)). |
| `tools/source/osm2026c.json`, `js/devicetest.js` | Phase 4C one-way system, gates, signs and signals, and the self-test for real devices: add `?test` to the address ([`PHASE4C_REPORT.md`](PHASE4C_REPORT.md), [`PHASE4C_EVIDENCE.md`](PHASE4C_EVIDENCE.md)). |
| `tools/road_network.py`, `tools/source/osm2026d.txt.gz`, `tools/audit_connectivity.py`, `tools/tests/` | Phase 4D road, path, wall and gate network from mapped lines, the spatial audit and the route tests ([`PHASE4D_REPORT.md`](PHASE4D_REPORT.md), [`PHASE4D_EVIDENCE.md`](PHASE4D_EVIDENCE.md), [`PHASE4D_DEFECTS.md`](PHASE4D_DEFECTS.md), [`PHASE4D_NETWORK.md`](PHASE4D_NETWORK.md)). |
| `js/junction.js`, `js/drive.js`, `js/traffic.js`, `js/figures.js`, `tools/junction.py` | Phase 4E crossroads: traced layout, signals, shared driving rules, traffic and people. |
| `js/entrances.js`, `js/trim.js`, `tools/entrances.py`, `tools/fit_walls.js`, `tools/write_5a_registers.py` | Phase 5A: doors, name signs and raised façade parts ([`PHASE5A_REPORT.md`](PHASE5A_REPORT.md)). Run `fit_walls.js` in the page after changing walls or doors, then `entrances.py` again. |
| `js/stairs.js`, `js/statue.js`, `tools/stairs.py`, `tools/write_stairs_register.py` | Phase 5A: every staircase ([`PHASE5A_STAIRCASE_AUDIT.md`](PHASE5A_STAIRCASE_AUDIT.md)) and Queen Victoria's statue ([`PHASE5A_FOUNDERS_STATUE.md`](PHASE5A_FOUNDERS_STATUE.md)). |
| `js/underpass.js`, `js/bear.js`, `js/bus8.js`, `js/students.js`, `tools/build_bear.py`, `tools/walkways.py`, `tools/direction_boards.py`, `tools/write_5b.py` | Phase 5B: underpass, Colossus, route 8, students, walkway graph, direction boards ([`PHASE5B_REPORT.md`](PHASE5B_REPORT.md)) |
| `js/square.js`, `js/library.js`, `js/wildlife.js`, `tools/founders_square.py`, `tools/pondside.py`, `tools/library_routes.json`, `tools/tests/library.js`, `tools/tests/wildlife.js` | Phase 5C: Founder's Square, library entrances and ramps, animals, dog walkers, pond edge ([`PHASE5C_REPORT.md`](PHASE5C_REPORT.md)) |
| `js/trees.js`, `js/detail.js`, `js/render.js`, `js/materials.js`, `js/sky.js`, `tools/tests/perf.js` | Phase 5D: leaf-spray trees, ground relief, reflections, light and seven times of day ([`PHASE5D_REPORT.md`](PHASE5D_REPORT.md)) |
| `js/play.js`, `walk.js`, `walkroute.js`, `guide.js`, `comings.js`, `react.js`, `ride.js`, `landmarks.js`, `footbridge.js`, `audio.js`, `facts.js`, `data/walk.json` | Phase 5E: the visitor on foot, being shown the way, people at doors, car handling, landmarks, sound ([`PHASE5E_GAMEPLAY_REPORT.md`](PHASE5E_GAMEPLAY_REPORT.md)) |
| `tools/tests/interface.py`, `accuracy.py`, `bench.js` | Phase 5G: the final audit ([`PHASE5G_FINAL_REPORT.md`](PHASE5G_FINAL_REPORT.md)) |
| `js/gathering.js` | Phase 6B: groups of people near the Students' Union and other busy doors ([`PHASE6B_FINAL_REPORT.md`](PHASE6B_FINAL_REPORT.md)) |
| `js/intro.js`, `intro.css`, `assets/intro/`, `tools/make_narration.py`, `tools/tests/intro.py` | Phase 6A: the loading screen and the narrated introduction ([`PHASE6A_REPORT.md`](PHASE6A_REPORT.md)) |
| `js/garage.js`, `parking.js`, `sport.js`, `roadsigns.js` | Phase 5F: six vehicles to choose from, parking, watching the games ([`PHASE5F_GAMEPLAY_REPORT.md`](PHASE5F_GAMEPLAY_REPORT.md)); the faces and places of the road signs, and the defects corrected ([`PHASE5F_REPORT.md`](PHASE5F_REPORT.md)) |
| `js/carbody.js`, `cars.js`, `professor.js`, `panel.js`, `assets/` | Phase 5E, visual and audio upgrade: car bodies and their assembly, Professor Chris Mitchell as a simulated character, the settings controls, the supplied crest and the contour lines of the opening screen. Report: `PHASE5E_REPORT.md`. |
| `js/crowd.js`, `js/vehicles.js`, `js/bus8.js`, `js/wildlife.js` | Phase 5D: bodies of people, vehicles and animals ([`PHASE5D_ASSETS.md`](PHASE5D_ASSETS.md)) |
| `js/tennis.js`, `js/gridiron.js`, `js/onlookers.js`, `js/athletes.js`, `tools/sports.py` | Phase 4E sports: the four tennis courts, American football on Eastfield, and people watching ([`PHASE4E_SPORTS.md`](PHASE4E_SPORTS.md)). |
| `js/fleet.js`, `js/passengers.js`, `js/vehicles.js`, `assets/` | Phase 4E shuttle bus, passengers, security cars and the visitor's saloon ([`PHASE4E_REPORT.md`](PHASE4E_REPORT.md), [`PHASE4E_EVIDENCE.md`](PHASE4E_EVIDENCE.md)). |
| `tools/car_park9.py`, `tools/building_names.py`, `tools/write_name_register.py`, `js/football.js` | Phase 4D Car Park 9 behind Gowar, the name of every building ([`BUILDING_NAME_REGISTER.md`](BUILDING_NAME_REGISTER.md)), and the football pitches with their match. |
| `tools/source/` | The original project's traced map data, the 2026 map tracing, survey control points and the laser-survey crops. |

## 4. Coordinate system and geographic anchoring

Scene units are metres. `x = Easting − 499900` and `z = 170500 − Northing` on the Ordnance Survey National Grid
(OSGB36, EPSG:27700), so grid north is −z. `y` is metres above Ordnance Datum Newlyn, with no offset. The scene origin is at WGS84 51.424715, −0.564547.

**Phase 3 adds a second step.** After the fit below, positions are corrected against 131 points matched on OpenStreetMap and the laser survey,
because the campus map is a drawing. Typical error is now 1.4 m (it was about 35 m). See [`PHASE3_REPORT.md`](PHASE3_REPORT.md).

The original project's layout was traced from the campus map in an arbitrary pixel frame. The pipeline fits a
least-squares similarity transform (scale, rotation and translation) from that frame to the National Grid. The
control points are Historic England list-entry grid references for features that can be found unambiguously in
the trace:

| Anchor | List entry | Grid reference | Matched in the trace by | Use | Residual |
|---|---|---|---|---|---|
| Queen Victoria statue, North Quad | 1189442 | SU 99725 70529 | Centroid of the north-west courtyard of Founder's | fit | 0.3 m |
| Thomas and Jane Holloway statue, South Quad | 1028947 | SU 99772 70480 | Centroid of the south-east courtyard | fit | 0.4 m |
| Swimming pool, 1893 | 1378057 | SU 99864 70373 | Traced building B28, found where a statues-only fit predicted the pool | fit | 0.1 m |
| Entrance gates and lodge | 1294234 | SU 99644 70594 | The main gate in the original project | check | 13.9 m |
| Founder's Building | 1028946 | SU 99748 70506 | Listing point, midway between the statues | check | (consistent) |

The fitted scale is **1.110** and the rotation **0.02°**. In other words, the original project was about 11% too
small but correctly oriented. The 13.9 m check residual at the gates is most likely because the listing point
marks the lodge beside the gateway rather than the gateway itself. This has not been verified.

After rescaling, the campus outline encloses 143.9 acres. The university describes the campus as about 135 acres.
The 6.6% difference probably comes from the traced boundary, which includes verges and woodland edges, and has not
been resolved.

## 5. Data pipeline (`tools/build_data.py`)

Input is the original project's trace of the campus map, plus `tools/source/map2026.json`: buildings, ponds, car parks and
road links read off the university's June 2026 open-day campus map.

**Correction to earlier versions of this file.** They said road widths came from the trace. That was wrong: the data had
been taken after the original project tripled its road widths and turned footpaths into lanes for easier driving, which left
about 2.2 times the traced road area. The pipeline now starts from the first trace (commit
`f45b8b8`, `landcover_original.png`).

* **Roads.** Original widths restored. Gaps in the trace are closed only where the 2026 map shows a through road
  (the `roads` list in `map2026.json`, each with its source; their widths are estimates). The boundary wall on Egham Hill is closed
  to cars except at the gates. The Sports Centre is reached by public road (Bakeham Lane and Prune Hill, from OpenStreetMap); no vehicle road joins it directly to the campus. Two footpaths do (Phase 4B).
* **Buildings.** 83 outlines traced from the 2026 map replace the older merged or changed ones; 23 older outlines are kept.
  Six older "buildings" were map symbols and are removed (B22, B24, B34, B51, B53, B65).
* **Fitting the 2026 map.** A cubic fit to the older footprints plus a smooth local correction, holding the quads and the 1893 pool at their
  listed grid references. The campus map is a drawing, not a survey: against OpenStreetMap and the Environment Agency laser survey, buildings are about 15 m
  out near Founder's and up to 69 m out at the far end of the campus (`PHASE2_REPORT.md`). Phase 3 corrects this, using
  `tools/source/alignment.json`.
* **By-eye adjustments.** One service building beside Queen's was moved about 14 m to stand clear of the road, and the ends of
  several links were placed by eye.
* **Ponds** from the 2026 map: Founder's Pond, Canada Copse Pond, one by Ripley Springs and one at Woodlands.
* **Founder's Square** is paved over an estimated 45 m x 52 m.
* **Street furniture** had been placed along the widened roads. Lamps, bollards, barriers and lines that no longer sit beside a
  road are dropped. 2,790 trees that the widening had removed are restored; trees under buildings and ponds are removed.

## 6. Founder's Building

Founder's Building is the highest-priority structure. It is built in code (`founders.js`) from the Historic England
list description (entry **1028946**, Grade I) and fitted to the surveyed positions of the two quad statues.

### What the model takes from the listing (verified)

* Red brick with stone bands and dressings; tiled roofs.
* Four storeys plus an attic, built round two courtyards: the North Quad and the South Quad.
* **North-west entrance front**: a central archway in a three-storey centre section with a clock face. The tower over
  it is modelled as the Clock Tower.
* **North-east and south-west long fronts**, each with:
  * primary pavilions at the ends and centre, with semicircular bays, conical roofs, lucarnes (dormer windows), and
    domed roofs carrying lead bell turrets;
  * a centre bay that is flat, three windows wide, and one storey taller;
  * secondary flat pavilions with paired columns;
  * tertiary splayed bays.
* **South-east front**: a central pavilion with four circular turrets and a louvred bell turret, modelled as the
  Dragon Tower.
* **Middle range** between the courts: the dining hall under an octagonal turret (the Lantern Tower), with the chapel
  to the east of the entrance and the picture gallery to the west.
* Colonnades in the courtyards, and statues in both quads.

### Measured, estimated and approximated

| Quantity | Value | Status |
|---|---|---|
| Quad centres (statues) | see section 4 | **Measured** (grid references; 0.3–0.4 m fit residual) |
| Long-axis bearing (North Quad to South Quad) | 136.2° | **Measured** from the two statues |
| Quad centre spacing | 67.9 m | **Measured** |
| Main walls, length × width | 150 m × 105 m | **Measured** on OpenStreetMap, confirmed on the Environment Agency 1 m laser survey; within about 1.5 m |
| Courtyard size | 51 m × 76 m | **Measured** for the North Quad; the South Quad is assumed to match |
| Overall size with turrets and bays | 155.4 m × 110.4 m | **Measured** on the built model; target 155.5 m × 110 m |
| Ridge, pavilion, tower and lantern heights | in `founders.js`, `DIM` | **Measured** on the 2023 surface model |
| Floor lines, parapets and mouldings | | **Estimated** from photographs between those heights |
| Windows on the long fronts | 59 per floor | **Counted** where photographs and the listing allow; the listing gives 65, and six are unexplained. Exact spacing is approximated |
| Roof, brick and stone colours | | **Estimated** from photographs |
| Interiors (chapel, picture gallery, dining hall) | | **Not modelled**: exterior only |

## 7. Other buildings

Names come from the June 2026 campus map and are shown as "Named on the campus map". Unnamed outlines keep a short id.
Earlier versions had two wrong names: "Shilling Building" was on the John Bowyer Building, and "Students' Union" was on a
footprint near car park 3.

Outlines of 59 blocks and heights of 107 come from the 2023 laser survey. Buildings with several roof levels are described part by part in
`tools/building_parts.py`. Façades rest on photographs for 78 of the 119 buildings, on an aerial photograph or published description for 20, and **are estimated for 21**. The information panel
says which. Lists, sources and remaining assumptions are in [`EVIDENCE_REGISTER.md`](EVIDENCE_REGISTER.md) and [`PHASE3C_REPORT.md`](PHASE3C_REPORT.md).

## 8. Driving, collisions, cameras, map, tour and info panels

* **Driving.** The car uses a kinematic bicycle model about the rear axle, sub-stepped at 1/120 s so it behaves the
  same at any frame rate. Collisions are tested at 12 points round the car against the occupancy grid, and the car
  slides along walls instead of sticking.
  * In *roads only* mode the car keeps to roads and car parks, with a 0.75 m inset from the kerb.
  * *Free roam* allows lawns and footpaths at walking pace.
  * Speed limits are illustrative: A30 40 mph, campus 20 mph.
* **Collisions.** Buildings, walls and Founder's ranges are hard obstacles. Trees, lamp posts and bollards are soft
  obstacles. Only objects that are actually drawn are collidable; the original's invisible discs are gone.
* **Cameras.** Five modes: chase, driver (right-hand drive), drone (free look), orbit and the tour's cinematic
  camera. All of them avoid entering buildings.
* **Map.** The map is vector-drawn from the same data: roads and footpaths in different styles, buildings coloured by
  category, labels with collision avoidance, a north arrow and a scale bar. Search covers named entries and every
  "Building Bxx". The map supports zoom and pan (wheel, buttons, pinch), *Find me*, *Whole campus*, selection, and a
  route line while driving.
* **Guided tour.** The tour has 17 stops. Between stops the car drives real routes along the road graph, with a speed
  profile that slows for bends and multi-point turns where needed. It never teleports. Pedestrian-only places (the
  quads, Founder's Square) are shown by a camera move while the car waits on the nearest road. Pause, resume, skip
  and stop are available, and any driving key takes over.
* **Info panels** show a confidence badge, the function, a short history and source links.
  * Facts used include: Founder's opened by Queen Victoria in 1886 (designed by William Henry Crossland and
    modelled on Chambord); the Shilling Building opened in 2018 (Electronic Engineering, with a 268-seat
    auditorium and a rooftop field laboratory with solar panels and a wind turbine); the world's first MSc in Information Security, run by the ISG from October 1992;
    and the Emily Wilding Davison Building opened in 2017 (£57m).
  * Where sources disagree, the fact is left out. For example, the date of the EWD building's formal opening by the
    Princess Royal varies between sources, so it is omitted.

## 9. Sources

Consulted and used:

* Historic England list entries
  [1028946](https://historicengland.org.uk/listing/the-list/list-entry/1028946) (Founder's Building),
  1189442 and 1028947 (statues), 1378057 (swimming pool) and 1294234 (gates and lodge). Grid references were read
  via [British Listed Buildings](https://britishlistedbuildings.co.uk/).
* Royal Holloway: history of the college, *Our campus*, *How to find us*, the campus map (August 2025 PDF), news
  about the Emily Wilding Davison Building, the Shilling Building page, the ISG history PDF, and the virtual-tour
  pages.
* AccessAble guides for the Students' Union and Bedford buildings; Wikipedia; the Victorian Web page on Royal
  Holloway College.
* The original RHUL Campus Drive project (`rhul-classic.html`), for the traced layout and archetypes.

Added in Phase 3: Environment Agency LIDAR Composite DTM 2022 and National LIDAR Programme DSM 2023 (Open Government Licence v3.0), OpenStreetMap (ODbL), and
public photographs viewed on Wikimedia Commons and Geograph as reference only (listed in `PHASE3_REPORT.md`).

Not accessible when the first rebuild was made, and since resolved as above:

* **OpenStreetMap, Overpass and Nominatim.** The fetch tool was refused by these sites' robots rules, and the build
  machine's network does not reach them. No OSM geometry was used.
* **Images.** The campus-map PDF could only be read as text. Its drawing, photographs and the virtual-tour imagery
  could not be viewed or analysed, so façade details for modern buildings (EWD, Shilling, halls) follow the original
  project's archetypes, not photographs.
* **Terrain.** No elevation data (OS Terrain 50 or LIDAR) was available, so the ground is flat.

## 10. Testing performed

**Current results are in [`PHASE3_REPORT.md`](PHASE3_REPORT.md), sections 8 and 9.** The rest of this section records earlier versions.

Testing used headless Chromium (Playwright) with SwiftShader software WebGL, at 1366×768 desktop and at 390×844
with touch emulation. The test scripts live outside the repository. They drive the app through `window.__rhul`.
It was also opened in desktop Chrome on a real GPU (Apple M4 Pro), through the raw.githack.com branch preview. It
loaded with no console errors, ran at 120 frames per second, and the guided tour drove off from the gates.
**No testing was done on a real phone**, so phone frame rates are not known.

**Geography update (December 2026), same software-rendered setup:** no script errors; the tour finished all 17 stops in 11.2
simulated minutes with no jumps and no time inside a building; *Drive there* arrived for all 104 map items. Full results are in
[`PHASE2_REPORT.md`](PHASE2_REPORT.md); views use 219 to 309 draw calls
and 1.2M to 1.9M triangles. Mobile layout was not re-tested.

The table below is the run from before the geography update. There were no console errors, page errors or failed requests.

| Test | Result |
|---|---|
| Load | 7.7 s under software rendering; desktop start view 347 draw calls and 1.20M triangles (including the shadow pass); touch layout 255 calls and 0.87M triangles |
| Drive in from the gate (12 s full throttle) | Moves 40 m; top speed 19.2 mph (campus limit); 0 collisions |
| Full throttle into Founder's north-west wall | 0 penetration samples; stops at the wall |
| Frame-rate independence (3 s at 20 fps vs 144 fps) | 12.86 m vs 12.51 m |
| Free roam on lawn | Limited to 8.9 mph |
| Reset to road | Car lands on a road cell, not blocked |
| **Full guided tour, simulated end to end** | Finished all 17 stops in 18.2 simulated minutes. No position jumps (no teleporting); longest stop-start 2.1 s. During one multi-point turn the car's corner briefly overlapped a soft obstacle cell (5 samples, 0.17 s, no buildings). |
| *Drive there* to the Davison Building | Arrived in 133 s by road |
| Cameras (chase, driver, drone, orbit) | All stay above ground and outside buildings |
| Map search "Founder" | 8 results; selecting one opens the panel with 4 sources and highlights B25 |
| Typing in the search box | Does not drive the car; the same key outside the box does |
| Tap-to-select in the 3D view | Selects the Davison Building and opens its panel |
| UI screenshots | Map, search, info panel, tour bar and help on desktop; start, map and info panel on mobile; reviewed by eye |

Two bugs found during testing have been fixed:

* Tap selection was discarded if the frame after the tap took longer than 400 ms. Taps are now read immediately.
* On hosts that redirect images to another origin (raw.githack.com sends them to raw.githubusercontent.com), the
  land-cover image tainted the canvas and loading stopped with a `getImageData` security error. The image is now
  fetched and decoded from a blob URL. This was reproduced and checked with a simulated cross-origin redirect, and
  confirmed in Chrome.

## 11. Stage 1 audit of the original page (before this rebuild)

* **Working:** driving with chase and orbit-drag cameras, raster minimap and campus map, info cards, a looping tour,
  sound, A30 traffic, walkers, touch pads, and the detailed entrance (gates, lodges, footbridge), tennis courts and
  street furniture.
* **Broken or incomplete:**
  * leftover code from the London drive page;
  * a texture warning in the console;
  * the tour could not be paused or skipped;
  * only two camera modes;
  * the minimap was a raster with no search;
  * invisible collision discs on roads, left by map symbols;
  * a voxel render pass that worked against a realistic look.
* **Geographic:** the whole layout was about 11% too small (section 4). Founder's Square was drawn as road.
* **Architectural:** most buildings, including Founder's, were extruded outlines with painted façades.

## 12. Known differences from the real campus

1. 21 façades are estimates (section 7), and the photo-based ones are simplified.
2. Positions are typically within 1–3 m; a few small buildings may be further out.
3. Road widths are estimates. About 940 m of the eastern boundary is unresolved (`PHASE4D_REPORT.md`, section 6).
4. Eight buildings have no mapped footpath.
5. The last 26 m of the Estates yard is shown as hard standing, behind a locked gate.
6. Tree species, lamps, bollards, traffic and pedestrians are illustrative. Tree heights are surveyed where a canopy was found.
7. Every building record in `campus.json` has an `evidence` block saying what its position, name, height and façade rest on.

## 13. Next implementation task

Photographs for the 21 estimated façades, and a test on a real phone. The full list is in `PHASE3C_REPORT.md`, section 7.

# Route tests

Each script is one expression that returns JSON. Open `rhul.html`, wait for it to load, and paste it into the browser console.

| File | What it does |
|---|---|
| `drv.js` | Drives every road segment in each permitted direction, and every permitted turn |
| `ret.js` | Drives from the main gate to all 117 buildings, and from each one out to Bakeham Lane |
| `rounds.js` | Drives every movement through both roundabouts, the roads from the main gate, and checks the two footpaths beside it |
| `gates.js` | Pushes the car at every gate from both sides |
| `walk.js` | Follows every mapped footpath and lists anything solid on it |
| `acc.js` | Walking distance from every building to the Sports Centre, with and without steps |
| `cp9.js` | Drives in and out of every bay line of Car Park 9, there from the main gate and on to the exit; checks headroom, walls and that Car Park 17 is separate |
| `football.js` | Plays ten minutes of the match and checks players, ball and boundaries |
| `fleet.js` | An hour of shuttle, security cars and traffic: stops, doors, passengers, clearances |
| `people.js` | Everybody on foot against every moving vehicle, and every pair of vehicles; 40 minutes unless `window.__minutes` says otherwise. Runs differ a little from each other, so repeat it |
| `kerbs.js` | The body of every vehicle that drives by itself against the edge of the carriageway, along its whole track |
| `gathering.js` | The groups near the doors: not on a road, in a wall or a door, and nobody walks through them |
| `tourskip.js` | The tour with "next" pressed every few seconds: the car stays on the road when it has to turn round |
| `steady.js` | Nobody who walks jumps sideways |
| `junction.js` | Every turn at the crossroads, then 100 minutes of traffic at three densities: red lights, overlaps, people |
| `sports.js` | 30 minutes each of tennis and American football: sizes, ball, rackets, overlaps; 20 minutes of people nearby |
| `player.js` | The visitor's car at the crossroads, driving itself and driven into a waiting car |
| `together.js` | The tour and 30 Drive There journeys with every vehicle moving, and driving into the bus |
| `doors.js` | Stands at every entrance, looks at every name sign, tries the Enter prompt and compares names everywhere |
| `stairs.js` | Measures every staircase (risers, treads, gaps, buried or blocked steps) and sends rays to Founder's statue from the main approach |
| `underpass.js` | Takes the car's body through the underpass both ways, and over the road above it both ways |
| `walkways.js` | Walks every route from the main gate (`../walkway_routes.json`) in the scene and lists anything nobody could pass |
| `walkblocked.js` | Finds pieces of mapped path that run through something solid; its output is `../walkway_blocked.json` |
| `streets.js` | Drives from the main gate to each public street and back, then from street to street |
| `traffic.js` | Twenty minutes of traffic: overlaps, vehicles that never move on, red lights, bus stops |
| `students.js` | Ten minutes of the people round Founder's: roads, walls, buildings, height |
| `foot.js` | Phase 5E: the visitor walks by himself from the main entrance to all 182 destinations |
| `play.js` | Phase 5E: pace, getting in and out, camera, landmarks, car, indicators, people at doors and in front of a car, ways to every place |
| `camera.js` | Phase 5E: rays from the visitor to the camera all round Founder's |
| `soak.js` | Phase 5E: 200 rounds of everything a visitor does, counting shapes, textures, elements and memory |
| `keyboard.py` | Phase 5E: thirty actions with real keys and mouse |
| `hit.js` | Names whatever is solid within a car's width of each road |
| `offline_web.py` | Phase 6C: the installable web app with the server stopped: first visit, installing, starting, reloading, using it, update, broken download, too little room |
| `desktop.js` | Phase 6C: the installed desktop application without a connection (`node desktop.js <program> <picture prefix>`) |
| `browsers.py` | Phase 6C: a real Chrome, Edge, Firefox or Safari: loads, drives, walks, search, effects, size of buttons, offline copy |
| `lost_early.py` | Phase 6C: the graphics processor is taken away while the campus is being built |
| `simulator.py` | Phase 6C: the page tests itself in the simulated iPhone, iPad and Android of Apple and Google. A simulator is not a device |

`../audit_connectivity.py` checks the data itself. Its results are `audit_phase4c.json` and `audit_phase4d.json`.

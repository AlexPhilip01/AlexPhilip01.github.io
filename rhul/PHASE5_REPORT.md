# Phase 5 report: a virtual campus to drive, walk and read about

Each item carries one of five words. **Verified**: tested, or checked against a published source. **Implemented**: built and working, not measured further. **Simulated**: invented behaviour. **Estimated**: a judgement, not a measurement. **Unresolved**: not done, or not known.

| | |
|---|---|
| Branch | `rhul-phase5-production-experience` |
| Starting commit | `8aed48b75f12445f4dfb0f30e80399f1c6b88eab`, the end of Phase 4E |
| Final code commit | `38d83033a027ac29b861c2f18f876b3262f03ce0` |
| Untouched | `main` and every earlier branch |

See also: [evidence](PHASE5_EVIDENCE.md), [performance](PHASE5_PERFORMANCE.md), [defects](PHASE5_DEFECTS.md).

## 1. What is not met

* **It is not photorealistic.** Light, foliage, shading and materials are better, but it still reads as a detailed model. Real photorealism needs photographs or scans of each building, which are not available here. **Unresolved.**
* **There is no Senate House screenshot.** No building of that name appears among the Egham campus names. The Davison Building is shown in its place. **Unresolved.**
* **There are no building photographs in the panels.** None could be confirmed as free to use. Each panel links to the university's own virtual tour instead. **Unresolved.**
* **Full graphics cost more than in Phase 4E**: 1.4 to 3.1 ms a frame on the Mac tested. Low is faster than Phase 4E was. **Verified.**
* **Safari, phones and tablets were not tested.** Phone and tablet layouts were checked by emulation only. **Unresolved.**
* **The last code changes were not measured on the Mac**, which went out of reach. They passed the simulated tests. Frames per second while driving were not measured either. **Unresolved.**

## 2. New for visitors

| Feature | Status |
|---|---|
| **Time of day**: any hour, six presets, or a day passing in four minutes. The sun follows its path over Egham on 10 September | Implemented |
| **Walking** at eye height, with running, turning by keys, drag or touch, and stops at anything solid | Verified; touch by emulation only |
| **Walk from here** puts you at a building's mapped door where there is one, or at the nearest place to stand | Verified for all 117 buildings |
| **Main gate** button, and `Home` on the keyboard | Verified |
| **One search** for buildings, departments, facilities, car parks and bus stops | Verified |
| **Building panels**: departments, facilities, access, place on the map, nearest car park and bus stop, sources | Implemented |
| **Places**: the same information as a list, which also opens when a browser cannot start 3D | Verified |
| **Map**: car parks, bus stops, sports grounds, main entrance, Bakeham Lane exit and tour stops, each selectable | Implemented |
| **Sound**: birds, wind, voices, footsteps, engines and sport, made in the browser. Off until switched on; volume in Settings | Implemented; it starts, but nobody has judged it by ear |
| **Settings**: Full, Light or Low graphics with a suggestion for the device; traffic; reduced motion | Implemented |
| **New interface** throughout | Verified in seven window sizes |

Camera changes now take longer over longer distances, pass over roofs and turn the short way round. With reduced motion they cut.

![Interface](docs/phase5/16-interface.jpg)

## 3. The campus

* **Light.** Seven hand-tuned looks are blended by the height of the sun: Estimated. Lamps and vehicle lights come on at dusk. Which windows are lit is Simulated.
* **Shading.** Full graphics add soft shading in corners and sharper shadows.
* **Trees.** Crowns have rounder shapes and a leaf pattern at true scale, with ragged edges. Most species remain Estimated.
* **Buildings.** No façade, name or position was changed. Where two buildings are modelled as one, each keeps its own name in the search, the list and its panel.
* **Correction.** The Academic quarter panel placed Mathematics, Physics and Electronic Engineering in Bedford. It now follows the June 2026 map.

## 4. People

90 people replace the earlier walkers. They are Simulated.

* 40 parties of one to three walk between 44 mapped doors along mapped paths. 14 people sit on benches and 6 groups stand talking.
* They cross roads at mapped crossings, or straight over narrow campus roads after waiting. They never cross the A30.
* The shuttle, security cars and traffic stop for them, and for you on foot. Your own car cannot drive through anyone, players and spectators included.
* Fewer are out at night.

## 5. Vehicles

* **The two contacts from Phase 4E are resolved.** The car driving itself used the middle of the road and met oncoming vehicles. It now keeps left on two-way roads. **Verified**: no contact in the same test.
* **A parked car no longer traps the shuttle.** After 8 seconds you are told. After about 30 it is parked in the nearest free space off every route. **Verified** in three places: the shuttle was well past within 48 to 54 seconds and touched nothing.
* Controls, cameras, routes, stops, patrols and signals are unchanged.

## 6. Sports

The football pitch, four tennis courts and Eastfield stay as they were. New: tennis is scored as in a real game, live scores show in the panels, some spectators jump for a touchdown, and players are solid. All Simulated.

## 7. Accessibility

* The map, search, panels and camera modes work from the keyboard. Focus is visible, stays inside an open dialog and returns when it closes. **Verified** in Chrome with real key presses.
* Every control is at least 44 px in both directions. The main text colours have a contrast of at least 6.3 to 1. **Verified** by measurement. Not tested with a screen reader.
* Access notes come only from AccessAble and the university. Steep ramps are called steep. A building without a survey says so.

## 8. Tests

Scripts are in [tools/tests](tools/tests/README.md). Most ran in a browser that steps the simulation without a graphics chip.

| Test | Result |
|---|---|
| Drive There from the main gate, and out again | 117 of 117 each way; 5 of the ways out needed one recovery move near Bakeham Lane |
| Guided tour, all 17 stops, with everything moving | Finished in 9.9 minutes, no contact |
| 30 Drive There journeys with everything moving | 30 of 30, no contact |
| Crossroads, visitor's car | 12 of 12 turns, no red light run, no contact |
| Crossroads, traffic | 100 minutes at three densities: no red light run, overlap or person hit |
| People, 20 minutes | 169 journeys, 633 crossings, nobody hit; 0.12% of positions touch a wall edge and 0.12% a road edge |
| You on foot in front of 14 moving vehicles | All stopped; closest 2.5 m |
| You on foot, 10 minutes against walls | Never inside anything solid |
| Every road segment and permitted turn | 279 segments and 384 turns, none blocked |
| Main entrance, Bakeham Lane exit and other gates | As before: entry only and exit only |
| Car Park 9 | 33 of 33 bays; 11 edge contacts on the way out remain |
| Shuttle and patrols, 60 minutes | 7 laps, stops and doors working |
| Tennis and American football, 30 minutes each; football, 10 | Balls and players stay in |
| Search | All 140 names open the right panel |
| Keyboard, map, sound, settings, text-only list | Passed |
| Seven window sizes, 320 to 1440 px wide | No small, overlapping or off-screen control in the states checked, except as listed in the defects |
| Memory, 30 minutes | Level, after a fix |
| Data rebuild | Identical files |

## 9. Screenshots

These come from the model itself, drawn at Full graphics.

| | | |
|---|---|---|
| ![1](docs/phase5/01-main-gate.jpg) Main gate | ![2](docs/phase5/02-founders.jpg) Founder's Building | ![3](docs/phase5/03-central-campus.jpg) Central campus |
| ![4](docs/phase5/04-sports-centre.jpg) Sports Centre | ![5](docs/phase5/05-tennis-courts.jpg) Tennis courts | ![6](docs/phase5/06-eastfield.jpg) Eastfield |
| ![7](docs/phase5/07-gowar-car-park-9.jpg) Gowar and Car Park 9 | ![8](docs/phase5/08-davison-building.jpg) Davison Building, in place of Senate House | ![9](docs/phase5/09-contribution-wall.jpg) Contribution Wall |
| ![10](docs/phase5/10-live-junction.jpg) Junction | ![11](docs/phase5/11-shuttle.jpg) Shuttle | ![12](docs/phase5/12-security-vehicles.jpg) Security car |
| ![13](docs/phase5/13-day.jpg) Day | ![14](docs/phase5/14-sunset.jpg) Sunset | ![15](docs/phase5/15-night.jpg) Night |

## 10. Outstanding

* Tests on a real phone, a real tablet and Safari. Opening `rhul.html?test` on a device runs a 90-second self-test.
* Licensed photographs of the buildings.
* From earlier phases: a licensed saloon model, the university's logo file and permission, permission to show the security phone number, and the bay count of Car Park 9.

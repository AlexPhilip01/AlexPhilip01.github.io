# Phase 5D: photorealistic graphics

Branch `rhul-phase5d-photorealistic-rendering`, started from the end of Phase 5C (`b5ecd36`). `main` was not modified, merged or deployed.

## Result
The biggest change is the vegetation: trees, bushes, ferns and lawns no longer look like solid shapes, and light falls through leaves. Six rendering systems are in place; four of them existed since Phases 4B and 5A and were improved, not built twice.

| System | Status | What changed |
|---|---|---|
| 1. Procedural instancing | Working | 15,427 trees rebuilt from leaf sprays in four levels of detail; instanced meshes cut from 1,375 to 527 |
| 2. PBR materials | Working | Relief on all ground surfaces, larger brick pattern, bark, leaf litter, fine grain close by |
| 3. Planar reflections | Working | The nearest pond now always reflects; finer moving ripples and sun glints; ponds reflect in Light |
| 4. Light sources and glow | Working | Each window lit or dark by itself, with a room, lamp, curtains or blinds behind it |
| 5. Volumetric light | Working | Shafts between leaves, thinner morning mist |
| 6. Colour grading | Working | Three profiles with their own white balance, shadows and highlights; the eye adapts to dark places |
| Time of day | Working | Seven steps with a smooth change, the first one included |

**It is not a photograph.** Seen from close by, people, cars and animals still look computer-made, and everything is painted by the program. Limits and open points: [defects](PHASE5D_DEFECTS.md).

## Before and after
**Daylight**
![Daylight](docs/phase5d-daylight-1.jpg)
![Daylight](docs/phase5d-daylight-2.jpg)
**Evening**
![Evening](docs/phase5d-evening.jpg)
**Night**
![Night](docs/phase5d-night.jpg)
**Pond**
![Pond](docs/phase5d-pond-reflections.jpg)
**Statue of Thomas and Jane Holloway** (it was a placeholder until now)
![Statue](docs/phase5d-statue.jpg)

## Examples
![Materials](docs/phase5d-materials.jpg)
![Reflections](docs/phase5d-reflections.jpg)
![Glow](docs/phase5d-bloom.jpg)
![Light shafts and mist](docs/phase5d-light-shafts.jpg)
![Colour profiles](docs/phase5d-colour-profiles.jpg)
![Times of day](docs/phase5d-times-of-day.jpg)
![Settings](docs/phase5d-settings.jpg)

How it works: [PHASE5D_RENDERING.md](PHASE5D_RENDERING.md). Sources: [PHASE5D_EVIDENCE.md](PHASE5D_EVIDENCE.md).

## Second round
The brief came a second time, so the same branch was continued from `d10c9f3`. New since then:
- **Traffic standstill solved.** The visitor's car and a car from another lane could each wait for the other for ever where lanes join. Each now knows whom it waits for, and the one in front goes. A staged test (`tools/tests/jam.js`) got stuck in 2 of 12 cases with the old code and in none with the new.
- **Lit windows** show simple rooms instead of plain bright rectangles.
- **Water** has fine ripples, patches of wind, a softer mirror picture and glints.
- **White balance, shadows and highlights** belong to each colour profile.
- **The pause at the first change of time** is gone: 29 ms instead of 756 ms for the longest frame.
- **The Light setting** had drawn glass reflections although it should not; it no longer does.
- Surfaces painted in a single colour have a fine grain.
- **Measurements were repeated with a better method**, with the Sports Centre, night, driving and the cost of each effect. The first comparison had been too favourable.

## Third round: people, vehicles, roads and wildlife
Asked for on 31 December. People, players, cars, buses, foxes and dogs were rebuilt; birds, fish, roads, kerbs and lines were improved. Which is which, and what is still simple: [PHASE5D_ASSETS.md](PHASE5D_ASSETS.md).
![People](docs/phase5d-assets-people.jpg)
![Vehicles](docs/phase5d-assets-vehicles.jpg)

## Performance on the owner's Mac (M4 Pro), hosted page
**Mixed.** With the same picture size, built-up areas draw 4 to 12% faster than Phase 5C, and the woods, pond, sports grounds and the view from above 5 to 8% slower. In ordinary use at Full this version runs at 47 to 82 frames a second and Phase 5C at 54 to 85; while driving 72 against 87. Reflections cost about 3 to 4 ms a frame, all post-processing about 1 ms. Details: [PHASE5D_PERFORMANCE.md](PHASE5D_PERFORMANCE.md).

## Regression
| Test | Result |
|---|---|
| Drive There, 117 buildings and back | 117 of 117 both ways |
| Guided tour | 17 of 17 stops, 8.8 minutes |
| Tour and 30 journeys among the traffic | 30 of 30 in both runs |
| Staged meetings where lanes join | 12 of 12 resolved, longest stand 10 s |
| Road segments and turns; gates; Car Park 9 | 353 and 508 without failure; as before; 33 of 33 bays |
| Founder's to library on foot | 16 of 18 routes clear, as in 5C |
| Walkways | 172 of 182 clear; the same four height faults |
| Staircases | 83 flights, 558 steps, no fault |
| Doors and signs | 131 doors, 104 signs, same known exceptions |
| Underpass; streets | Both ways; 17 of 17 |
| Crossroads, 100 minutes | No red light passed; 6 brief overlaps (5C had 5 and 3); a vehicle came close to somebody on a crossing in a few half-seconds, as before |
| Shuttle, security cars, bus 8 | As before |
| Tennis, football, American football | As before |
| Students, animals, pond, fences | 177 people without fault; no animal in a wrong place |
| Search and panels | 86 names, same three double names as before |
| Layouts, 320 to 1180 px | No button off the screen or overlapping |

The suite ran in Chrome with software rendering on the code of the third round. Later changes affect only the shape of clothes and a telephone in the hand. The hosted page was then opened in Chrome on the Mac and wrote nothing to the console.

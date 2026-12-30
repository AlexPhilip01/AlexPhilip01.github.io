# Phase 5D: photorealistic graphics

Branch `rhul-phase5d-photorealistic-rendering`, started from the end of Phase 5C (`b5ecd36`). `main` was not modified, merged or deployed.

## Result
The biggest change is the vegetation: trees, bushes, ferns and lawns no longer look like solid shapes, and light falls through leaves. Six rendering systems are in place; four of them existed since Phases 4B and 5A and were improved, not built twice.

| System | Status | What changed |
|---|---|---|
| 1. Procedural instancing | Working | 15,427 trees rebuilt from leaf sprays in four levels of detail; instanced meshes cut from 1,375 to 527 |
| 2. PBR materials | Working | Relief on all ground surfaces, larger brick pattern, bark, leaf litter, fine grain close by |
| 3. Planar reflections | Working | The nearest pond now always reflects; reflections in Light |
| 4. Light sources and glow | Working | Each window lit or dark by itself, warm light |
| 5. Volumetric light | Working | Shafts between leaves, thinner morning mist |
| 6. Colour grading | Working | Three profiles, more distinct; the eye adapts to dark places |
| Time of day | Working | Seven steps with a smooth change |

**It is not a photograph.** People, vehicles and animals are still simple figures, and everything is painted by the program. Limits and open points: [defects](PHASE5D_DEFECTS.md).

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

## Performance on the owner's Mac (M4 Pro), hosted page
Full, one frame at a time, middle value in ms: square 37.3 before, 29.5 after; woodland 45.0 and 40.8; pond 49.0 and 46.6; gate 24.8 and 14.8. In ordinary use Full ran at 46 to 65 frames a second at four places, with the resolution lowered by the page itself. Everything else: [PHASE5D_PERFORMANCE.md](PHASE5D_PERFORMANCE.md).

## Regression
| Test | Result |
|---|---|
| Drive There, 117 buildings and back | 117 of 117 both ways |
| Guided tour | 17 of 17 stops, 8.8 minutes |
| Tour and 30 journeys among the traffic | 30 of 30 in two runs, 22 of 30 in one ([defect 3](PHASE5D_DEFECTS.md)) |
| Road segments and turns; gates; Car Park 9 | 353 and 508 without failure; as before; 33 of 33 bays |
| Founder's to library on foot | 16 of 18 routes clear, as in 5C |
| Walkways | 172 of 182 clear; the same four height faults |
| Staircases | 83 flights, 558 steps, no fault |
| Doors and signs | 131 doors, 104 signs, same known exceptions |
| Underpass; streets | Both ways; 17 of 17 |
| Crossroads, 100 minutes | No red light passed; 9 brief overlaps (5C had 5 and 3, 5B had 7 and 8) |
| Shuttle, security cars, bus 8 | As before |
| Tennis, football, American football | As before |
| Students, animals, pond, fences | 177 people without fault; no animal in a wrong place |
| Search and panels | 86 names, same three double names as before |
| Layouts, 320 to 1180 px | No button off the screen or overlapping |

The suite ran in Chrome with software rendering on the code of this phase. The last changes after it affect only the picture (brick pattern, grass, water, exposure at night, profiles).

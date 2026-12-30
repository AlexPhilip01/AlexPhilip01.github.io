# Phase 5A: graphics, building entrances and signage

Branch `rhul-phase5a-graphics-architecture`, started from `rhul-phase4e-sports-activities` at `8aed48b`. `main` was not touched. The branch does not contain Phase 5's walking mode or its new interface; it reuses Phase 5's sky, rendering pipeline and tree code.

This is an unofficial tribute, not a Royal Holloway product.

| | |
|---|---|
| Entrances | [`PHASE5A_BUILDING_ENTRANCES.md`](PHASE5A_BUILDING_ENTRANCES.md) |
| Name signs | [`PHASE5A_BUILDING_SIGNAGE.md`](PHASE5A_BUILDING_SIGNAGE.md) |
| What is verified, photographed, inferred or approximate | [`PHASE5A_EVIDENCE.md`](PHASE5A_EVIDENCE.md) |
| Staircases | [`PHASE5A_STAIRCASE_AUDIT.md`](PHASE5A_STAIRCASE_AUDIT.md) |
| Founder's statue | [`PHASE5A_FOUNDERS_STATUE.md`](PHASE5A_FOUNDERS_STATUE.md) |
| Measurements | [`PHASE5A_PERFORMANCE.md`](PHASE5A_PERFORMANCE.md) |
| Defects and open points | [`PHASE5A_DEFECTS.md`](PHASE5A_DEFECTS.md) |

![Before and after](docs/phase5a-before-after.jpg)

## 1. Instancing
Trees, planting, street furniture, road markings, people and Founder's windows were already instanced. New in this phase:

| New parts | Copies |
|---|---|
| Window sills | 7,517 |
| Mullions and glazing bars | 8,600 |
| Window heads | 344 |
| Gutters, downpipes and their offsets | 1,308 |
| Roof-edge copings | 385 |
| Door parts (frames, leaves, glass, handles, canopies, steps, rails, lamps) | 3,269 |
| **Total** | **21,423 parts in 194 instanced meshes** |

Façade parts are held in 64 m squares and drawn only within 110 m (roof edges 420 m). Positions come from the painted façades, so the same part is always in the same place. A further 63 separate meshes were merged. Trees no longer stand within about 3 to 5 m of a doorway or sign unless they were individually surveyed.

Draw calls are in the performance document. In short: they went up slightly, because more is drawn; the parts above would need thousands more calls if drawn singly.

## 2. Materials
Every painted surface now has colour, normal, roughness and shading (ambient occlusion) maps, the last worked out from its height layer; dark metal frames have a metalness map. Windows in the façades are sunk with a height map (relief mapping, within 44 m, Full only), so reveals open and close as one passes. Rain streaks below windows and damp at the foot of walls are faint and illustrative. Door and separate glass is a physical material with a clear coat. Base colours of brick, stone, render and cladding were not changed.

![Materials and reflections](docs/phase5a-materials-reflections.jpg)

## 3. Reflections
Ponds keep their planar reflections. New: 109 large glazed fronts, all of Founder's long wings and the wide glazed entrances are candidates for one shared planar reflection. Only the most relevant front within 46 m is drawn, at a third of the screen's size nearby and a fifth further off, every other frame, with simple trees and nothing behind the glass. Reflections contain no reflections. Water keeps a Fresnel mix and is not a mirror.

## 4. Glow
Bloom is selective and is this project's own equivalent of EffectComposer with UnrealBloomPass. Light sources mark themselves in the picture's spare channel; only they, and glints far brighter than white, glow. Lit windows, lamps, door lights, signals, vehicle lights and signs take part. No floodlights were found in evidence for the sports grounds, so none were added.

## 5. Air and light
Shafts follow the sun's real shadow map. A shallow mist lies near the ground early in the morning and very faintly at dusk, and is absent the rest of the day. A Morning setting joins Day, Sunset and Evening.

![Light](docs/phase5a-light.jpg)

## 6. Colour
ACES filmic tone mapping with three profiles, on the new **Colour** button or the K key: **Natural** (the default, no tint of its own), **Cinematic** and **Evening**.

## 7. Entrances
94 doors on 60 buildings, plus sixteen doorways and gates at Founder's Building, built from access surveys and their photographs. Within about 20 m the building's name and an **Enter** button (E) appear; it opens a panel saying what is known about that door, because interiors are not modelled.

![Entrances](docs/phase5a-entrances.jpg)
![Founder's Building](docs/phase5a-founders.jpg)

## 8. Names on buildings
105 signs; every building with a verified name carries it. 14 follow photographed signs. 83 are the standard campus board in a place that is a judgement. Sixteen small buildings that no source names carry no sign.

![Signs](docs/phase5a-signs.jpg)

## 9. Staircases
All 84 flights (573 steps) were rebuilt with even steps, landings at both ends, side walls or kerbs, and handrails where recorded or needed on longer flights. Positions come from maps and access surveys. **Most step counts are worked out from the surveyed height, not counted**; the audit says which. No staircase is called accessible; ramps are listed separately.

![Staircases before and after](docs/phase5a-stairs-before-after.jpg)
![Staircases](docs/phase5a-stairs.jpg)

## 10. The statue in Founder's Building
Queen Victoria (Count Gleichen, 1887) is modelled in white marble at her listed position in the North Quadrangle. The gatehouse arch, a dark panel before, is now a real passage, so she can be seen from the main gate, from the driving camera and on foot, by day and in the evening.

![Statue before and after](docs/phase5a-statue-before-after.jpg)
![Statue](docs/phase5a-statue.jpg)

## 11. Tests
All run in desktop Chrome with software rendering, against this branch and, where marked, Phase 4E as well.

| Check | Result |
|---|---|
| Drive There | 117 of 117 reached, and 117 of 117 back |
| Tour | 17 of 17 stops, 8.8 minutes |
| Roads | 279 segments and 384 turns driven, no failures |
| Gates and one-way roads | 12 gates behave as before; wrong-way entry and exit are stopped |
| Crossroads | 100 simulated minutes: no red-light running, no overlaps, nobody hit |
| Shuttle and security vehicles | 60 minutes, 7 laps; same result as 4E |
| Car Park 9 | 33 of 33 bays; both routes arrive |
| Tennis, American football, football | Same results as 4E; no ball or player out of bounds |
| Footpaths | 58.5 m of 15.3 km touches something solid; 58.75 m in 4E |
| Road edges | The same six contacts as 4E |
| Search and panels | 86 of 86 entries open the right panel |
| Entrances and signs (`tools/tests/doors.js`, new) | 107 of 107 prompts and panels correct; no sign buried, hidden or facing inwards; names agree in all places. Two doors have a wall close in front and one has no mapped path (see defects). Founder's West and the four court doors are closed to vehicles by their ramp or steps |
| Staircases and statue (`tools/tests/stairs.js`, new) | 84 flights: no uneven, buried or floating step, no gap at a landing, nothing solid standing on a flight. Statue in clear view from seven eye points on the approach |
| Layouts | Five sizes from 320 x 640 to 1180 x 820: nothing off screen or overlapping. Emulated, not real devices |
| Page errors | None |
| Rebuilding the data | Identical files |

# Phase 4C evidence register

Every correction made in Phase 4C, what it rests on, and how sure it is. Coordinates are scene metres: x = Easting − 499900, z = 170500 − Northing (British National Grid). The building-by-building register is [`EVIDENCE_REGISTER.md`](EVIDENCE_REGISTER.md).

**Confidence.** *High*: two independent sources agree, or one direct measurement. *Medium*: one good source, or an older photograph. *Low*: inferred. *Unresolved*: no evidence; nothing was added.

## Corrections

| # | Correction | Where | Source | Confidence |
|---|---|---|---|---|
| 1 | Main gate is one way, in only | (−251, −110) | OSM one-way road and blue one-way signs both sides (Mar 2026) [O]; travel plan counts vehicles in here and out at Bakeham Lane [T] | High |
| 2 | The road from the main gate past car park 12 is one way | (−234, −83) to (−362, 64) | OSM [O]; June 2026 map marks the far end "exit only" [M] | High |
| 3 | **Exit road to Bakeham Lane added.** Phase 4B had no road here | (−362, 64) to (−378, 87) | OSM, edited Feb 2026 [O]; [T]; [M]; photograph, 2009 [P1] | High for route and direction; medium for width (6 m is an estimate from two mapped lanes) |
| 4 | Brick gate piers with stone caps and balls, no-entry signs, give-way line across the exit with two triangles | (−376.5, 80), (−373, 87.5) | Photograph, June 2009 [P1] | Medium: the photograph is 17 years old |
| 5 | Phase 4B's give-way line, painted along Bakeham Lane, moved across the exit | (−378, 86) | OSM [O]; [P1] | High |
| 6 | The north-east gate is **Piggery Gate**, not "East Gate" as the Phase 4B report called it | (200, −427) | OSM names the bollards [O]; estate plan [E] | High |
| 7 | Piggery Gate closed to vehicles by rising bollards | (195, −423) to (206, −431) | OSM, Aug 2026 [O]; [E] | High that it is normally closed. It was opened for a time in 2025, during works |
| 8 | Lift gate by the Davison Building: permit only, not used as a through route | (−34.5, −133) | OSM, Oct 2026 [O] | Medium |
| 9 | Lift gate near Queen's: permit only | (196, −100.5) | OSM, Feb 2026 [O] | Medium |
| 10 | Locked estates gate shown, and the road extended to it | (219, −416.5) | OSM, Aug 2026 [O] | Medium |
| 11 | Traffic signals at the A30 and Bakeham Lane crossroads, and at the crossing by George Eliot | four positions | OSM [O]; travel plan [T]; photographs [P2] | High that they exist; medium for each pole position |
| 12 | Seven road signs: one way (two), mini-roundabout, 15 mph, pedestrian crossing, no entry (two). A mapped "no through road" sign at (−212, −55.5) could not be placed clear of the model's road and is left out | mapped points | OSM [O]; [P1] for no entry | Medium |
| 13 | Tactile paving removed from 11 of 30 crossings | crossings | OSM records it at the other 19 and records none at three of these [O] | High for the three; medium for the other eight, which have no record either way |
| 14 | Road beside Runnymede 2 widened from 0.5–2.75 m to 3.4 m | (302, −47) | 2023 laser survey: 3 to 3.5 m clear between the buildings [L] | High |
| 15 | `service-5`: flat roof at 55.0 m, 2.0 m above the yard | (79.5, −189) | Laser survey [L]; OSM outline [O] | High for shape and height; use unknown |
| 16 | `service-6`: a solid low building with a flat roof at 55.0 m, not a walled yard | (75, −172) | Laser survey [L]; OSM outline [O] | High for shape and height; use unknown |
| 17 | Ground under `service-6` lowered: the survey's bare-ground layer had taken part of its roof for ground | the same | Laser survey, both layers compared [L] | High |
| 18 | Small building between them added, about 1.7 m high | (81.5, −181) | Laser survey [L]; OSM outline, 2 m to the east [O] | Medium |
| 19 | Fence beside the path from Prune Hill: green steel, about 2 m | (540, 333) to (619, 174) | Photographs, 2014 and 2016 [P3] | Medium |
| 20 | Bakeham Lane wall confirmed as brick with a coping | (−377, 80) towards the A30 | Four photographs, 2009 [P1] [P2] | High |

## Looked at and left as it was

| # | Question | Finding | Confidence |
|---|---|---|---|
| 21 | Is the Prune Hill wall brick? | One continuous mapped wall with the Bakeham Lane part, but no photograph shows it. Kept as brick | **Low, inferred** |
| 22 | Height of both walls | About 1.3 m where the survey shows them | Medium |
| 23 | Barrier from (270, −408) to (414, −45), about 640 m | None mapped, none visible in photographs | **Unresolved, nothing added** |
| 24 | Barrier from (457, 27) to (576, 222), about 300 m | None mapped, none visible in photographs | **Unresolved, nothing added** |
| 25 | Gardeners Lodge gate (−157.5, −175) | OSM says no access (Mar 2026); the owner says it is open both ways (28 Dec 2026). Kept open | **Conflict, the owner's statement used** |
| 26 | Car park road at (279, −376) | Not on OSM; 2.25 m wide in the model | **Unresolved, left** |
| 27 | Speed limit | The parking policy sets 15 mph, lower in places [S]; the 15 mph sign is shown. The model car can go faster | High. The car was not slowed: the owner's choice |
| 28 | Road widths elsewhere | OSM gives none for these roads | Estimated |

## Sources

* **[O]** [OpenStreetMap](https://www.openstreetmap.org/#map=17/51.4257/-0.5650), read 29 December 2026. © OpenStreetMap contributors, Open Database Licence. The extract used is `tools/source/osm2026c.json`.
* **[L]** Environment Agency National LIDAR Programme, 1 m surface and terrain models, 2023. Open Government Licence.
* **[T]** [Royal Holloway green travel plan](https://www.royalholloway.ac.uk/media/bazfw1xk/green-travel-plan_final.pdf), sections 3.7.2 and 4.2.1.
* **[M]** [June 2026 campus map](https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf).
* **[E]** [Royal Holloway estate plan](https://royalholloway-estateplan.co.uk/).
* **[S]** Royal Holloway Traffic and Car Parking Policy, section 3.2.
* **[P1]** [Geograph 1362395](https://www.geograph.org.uk/photo/1362395), 14 June 2009.
* **[P2]** Geograph [1362400](https://www.geograph.org.uk/photo/1362400), [1362409](https://www.geograph.org.uk/photo/1362409), [1362413](https://www.geograph.org.uk/photo/1362413) (2009), [3319209](https://www.geograph.org.uk/photo/3319209) (2013), [8244070](https://www.geograph.org.uk/photo/8244070).
* **[P3]** Geograph [4278608](https://www.geograph.org.uk/photo/4278608) (2014), [5916092](https://www.geograph.org.uk/photo/5916092) (2016).

Photographs were looked at, not copied into the project.

# Phase 4B report: infrastructure, accessibility and rendering

Branch `rhul-phase4b-access-rendering`, started from the verified Phase 4 commit `059f7b5`. Phase 4 is preserved on its own branch. Nothing has been merged or deployed.

![Infrastructure, before and after](docs/phase4b-infrastructure.jpg)
![Rendering, before and after](docs/phase4b-rendering.jpg)

"Before" is Phase 4, from the same camera positions.

## 1. Gowar and the Sports Centre

| Question | Finding | Evidence |
|---|---|---|
| Can you walk from Gowar or Runnymede to the Sports Centre? | **Yes, by two paths. Phase 4 had neither**, and its Sports Centre could not be reached on foot | OpenStreetMap; AccessAble route guide |
| Step-free path | From the far end of Runnymede 1 to the Sports Centre car park, ending at a zebra crossing. Tarmac, steep, about 90 m | AccessAble, OpenStreetMap |
| Stepped path | From the east end of Gowar to the Sports Centre road. Compacted surface, ten steps | OpenStreetMap |
| Can you drive there directly? | **No.** Drivers go by Egham Hill, Bakeham Lane and Prune Hill | Royal Holloway Sport's directions, OpenStreetMap |
| What about the Southern Link Road? | A restricted service road was approved in December 2020. No source shows it built, so it is **not modelled** | Royal Holloway estate plan; June 2026 campus map |

Tested in the model:

| Route | Phase 4 | Phase 4B |
|---|---|---|
| Gowar to the Sports Centre, on foot | not connected | 93 m, falling 9.6 m |
| Runnymede 1 to the Sports Centre, on foot | not connected | 121 m, falling 10.1 m |
| The Hub to the Sports Centre, on foot | not connected | 357 m |
| Gowar to the Sports Centre, by car, and back | 2.3 km by public road | the same |
| Car forced on to either footpath | – | stopped where the path begins |

The mapped gate behind Gowar, closed to motor vehicles, is modelled closed.

## 2. Boundary wall

* **2,144 m of the 2,220 m of wall on OpenStreetMap is built**, in continuous runs. Phase 4 had 36 fragments, plus a guessed line along Egham Hill that is now removed.
* The remaining 76 m is where a road passes through or a building stands in the way. The main entrance keeps its own balustrades.
* The Egham Hill, Harvest Road and north-side walls are mapped as brick. The material of the Prune Hill and Bakeham Lane walls is not mapped; they are **shown in brick as an assumption**.
* Heights of 1.0 to 1.5 m come from the 2023 surface model where it shows the wall, otherwise 1.5 m.
* Where the model's road and the mapped wall overlapped, the wall was moved to the road edge. This affects most of Prune Hill, by up to 5.5 m; the largest shift anywhere is 6.9 m, on a short wall by Chestnut Drive.
* **The wall is not a closed loop.** No wall is recorded along most of the eastern side, from the East Gate to the Sports Centre, so that side is left open apart from the mapped fences.

## 3. Roads, crossings and paths

* **Missing service roads added:** the gated road north of The Hub, the car park 6a road, and the gravel overflow car park at the Sports Centre. Their widths are estimated, and they are not used by "Drive There".
* **Crossings corrected.** Thirteen of the 17 zebra crossings from the original project were nowhere near a mapped crossing. All 17 are replaced by 30 at mapped positions: 7 zebras, 10 marked crossings, 9 courtesy crossings and 4 at traffic signals.
* Added at mapped points: 9 give-way lines, 10 speed humps (appearance only), cycle barriers and railings.
* **Access register** extended with the two footpaths, the service roads, and notes on which roads are private.

Road audit, driving every segment both ways and every turn at every junction:

| Check | Phase 4 | Phase 4B |
|---|---|---|
| Road segments driven | 200 of 200 | 200 of 200 |
| Junction turns driven | 284 of 284 | 284 of 284 |
| Separate road networks | 1 | 1 |
| Road metres blocked | 0 of 6,391 | 0 of 6,391 |
| Steepest road | 17.3% | 17.3% |
| Floating foundations | 0 | 0 |

## 4. Rendering

The scene is drawn once in high dynamic range, and every effect works from that single picture.

| Feature | What it does |
|---|---|
| Procedural instancing | Ferns, ivy and long grass near the camera, placed by a fixed rule and worked out about a millisecond at a time |
| PBR materials | Slow weathering across walls and roofs, soot variation in brick, tree-lined horizon in window reflections, bump-textured tactile paving |
| Textures | All generated in code; no photographs or downloaded textures |
| Planar reflections | Ponds only, and only when one is near, in view and not hidden |
| Bloom | Only the brightest light, faint by day, stronger round lamps and windows in the evening |
| Volumetric light | Marched through the sun's own shadow map, so beams appear where light really passes. Off in the evening |
| Colour grading | Slight warmth in highlights and coolness in shadows, set for each time of day |

**Fallbacks:** "Effects: full, light, off" (button, or `G`). Phones start at off, which is the Phase 4 way of drawing; tablets start at light. A slow computer steps down by itself before its resolution is lowered.

## 5. Performance

**Real computer:** Chrome on the owner's Apple M4 Pro, 1728 × 962 at double resolution, both versions measured in the same session.

| Frames per second | Phase 4 | Phase 4B, full effects |
|---|---|---|
| Main gate | 101 | 100 |
| Founder's Square | 93 | 90 |
| Woodland | 102 | 96 |
| Harvest Road | 90 | 91 |
| Evening | 89 | 88 |
| Real drive, 25 seconds | 91 to 96 | 82 to 85 |
| Frames over 34 ms during that drive | 4 | 0 |

So Phase 4B costs up to about 6% standing still and about 11% on the move. All these figures, including Phase 4's, are lower than the 101 to 117 recorded for Phase 4 the night before; only figures from the same session are compared here.

**Each feature alone**, in milliseconds per frame, over five views on the same computer:

| Feature | Added time |
|---|---|
| Ground cover | 0.0 |
| Light shafts | 0.0 |
| Colour grading | 0.0 |
| Bloom | 0.3 to 0.6 |
| Pond reflection | 1.0 at the pond, 0 elsewhere |
| All together | 0.5 to 0.6, and 1.5 at the pond |
| Whole frame, full effects | 6.0 to 7.4 |
| Whole frame, Phase 4 | 5.0 to 6.5 |

The base high-dynamic-range pass takes 5.6 to 6.5 ms. On high-density screens it is drawn at 82% of full resolution each way, which is what makes room for the effects. An early build stuttered by up to half a second in new areas; the causes were found and fixed. The frames-per-second table was measured after those fixes (commit `8eefdc9`), the feature table just before them (`a217c43`); only text has changed since.

**Loading:** the first visit to the hosted preview took 11.5 s to be ready on the same computer, download included. Phase 4 was not timed the same way, so no comparison is claimed; in the emulated browser, loading rose from about 5 s to between 5 and 12 s, because shaders are now prepared before the start.

**Emulated workload** (counts, not speed), over seven fixed positions, shadows included:

| | Phase 4 | Phase 4B |
|---|---|---|
| Phone layout, triangles | 1.56 to 2.38 million | 1.60 to 2.43 million |
| Phone layout, draw calls | 349 to 454 | 359 to 464 |

## 6. Regression tests (emulated browser)

| Check | Result |
|---|---|
| Guided tour | 17 of 17, no view blocked by trees |
| Drive There | 117 of 117 |
| Collision detection | no gaps |
| Car entering pedestrian zones | 0 |
| Gardeners Lodge, in and out | pass |
| Ten-minute random drive | pass |
| Search and information panels | 61 of 61 |
| Page errors | none, desktop and phone layouts, and none in Chrome on the M4 Pro |
| Controls off screen | none, desktop and phone layouts |
| Terrain, control points, Founder's size | unchanged |

## 7. Known limitations and evidence gaps

* **No phone or tablet was tested.** The phone results are workload counts in a phone-sized window.
* **Eastern boundary:** no wall evidence found. Photographs would settle it, and the material of the Prune Hill wall.
* **Two small service buildings** (`service-5`, `service-6`) sit almost level with the ground around them. The survey heights are kept; what they are is unknown.
* **Three road pinch points** are 2.0 to 2.75 m wide, near Runnymede 2 and the East Gate car park. The car passes all of them.
* **Permit-only and one-way roads are recorded, not enforced**, so that every hall can still be reached.
* Ten crossings mapped only as "marked" are drawn as zebras, the one marking recorded elsewhere on campus. Six mapped crossings and one give-way line fall where the model has no matching road and are left out.
* The spacing of the ten steps, the ground plants and the strength of the weathering are illustrative.
* Signal crossings have road studs but no traffic lights.

## 8. Sources

* OpenStreetMap, read 29 December 2026, © OpenStreetMap contributors, ODbL 1.0; extract in `tools/source/osm2026b.json`
* [AccessAble: Founder's Square to the Sports Centre](https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-founders-square-to-sports-centre-via-accommodation-blocks-and-the-hub) and the [return route](https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-sports-centre-via-accommodation-blocks-and-the-hub-to-the-founders-square)
* [Royal Holloway Sport: directions and parking](https://www.royalholloway.ac.uk/student-life/being-a-student/sport/contact-us-and-frequently-asked-questions/)
* [Royal Holloway estate plan: Southern Link Road](https://royalholloway-estateplan.co.uk/projects/southern-link-road/)
* [June 2026 campus map](https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf)
* Environment Agency terrain and surface models (Open Government Licence v3.0)

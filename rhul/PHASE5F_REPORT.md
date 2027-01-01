# Phase 5F: campus defects, report

31 December 2026. Branch `rhul-phase5f-campus-defect-correction`, from `db63d36`. Not merged; `main` is untouched.

**Preview:** https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/9b001b6f9a166719c42c2f3e142e79c86f49cbcf/rhul.html (commit `9b001b6`; the only later commit adds the reports)

## The five pictures

| | Reported | Cause | Now | |
|---|---|---|---|---|
| 1 | Vehicles incomplete at night | The list of colours for each batch of cars had no room in it, so the paint was read from nothing | Complete: body, colour, red tail lamps, headlamps, plate | [before and after](docs/phase5f-vehicles-traffic-before-after.jpg) |
| 2 | Buildings run into each other at Queen's | A store drawn 4 m too long; Queen's outline skewed | Both follow the laser survey. No shared ground | [before and after](docs/phase5f-picture-2.jpg) |
| 3 | No footway at Geochronology | It was mapped, but the road was drawn over it | Surface, kerb and edging on both sides | [before and after](docs/phase5f-picture-3.jpg) |
| 4 | Signs at the Students' Union crossing | They stood beyond the crossing, with a mirrored back | Before the crossing, on the left, facing the driver | [before and after](docs/phase5f-picture-4.jpg) |
| 5 | Sign hidden at McCrea | It stood inside the wall | On the footway, readable from the approach | [before and after](docs/phase5f-picture-5.jpg) |

All five were seen corrected in the running application, on the hosted page too.

## Counts

| Found | Corrected | Partly | Not corrected |
|---|---|---|---|
| 31 | 23 | 3 | 5 |

The whole list: [Defects](PHASE5F_DEFECTS.md). By subject: [Vehicles](PHASE5F_VEHICLE_DEFECTS.md), [Buildings](PHASE5F_BUILDING_GEOMETRY.md), [Pedestrians](PHASE5F_PEDESTRIAN_ACCESS.md), [Signs](PHASE5F_ROAD_SIGNAGE.md). Also [Evidence](PHASE5F_EVIDENCE.md), [Performance](PHASE5F_PERFORMANCE.md).

**Partly:** plates without lettering in the traffic; 580 m of mapped footway still under a road or shared surface, of 1,587 m; one bollard at the kerb line.
**Not:** three links and a low block that nobody has named; outlines newer or blurrier than the survey; a footway that narrows to 0.3 m at two corners.

## Tests

| Test | Result |
|---|---|
| Vehicles, part by part | 10 vehicles and 6 kinds of traffic, 0 loose parts, 0 empty colour lists |
| Buildings sharing ground | 0 pairs, 4 real overlaps before |
| Signs | 36, of which 0 on a road, in a wall, turned away or hidden |
| Walking routes | 182 of 183 destinations joined, as before; 182 of 182 walked |
| Car Park 9 and the way out | 33 of 33 bays; 0 touches, 11 before |
| Guided tour | 17 of 17 stops |
| Drive There | 117 of 117 |
| There and back | 117 of 117 |
| Traffic lights, 100 simulated minutes | 0 runs at red |
| Endurance | Nothing piles up |
| Console | Empty |

Tennis, football, American football, Founder's Square, library and ramp, the bear, pond, wildlife, shuttle, security cars, search and map ran through their earlier tests. What those tests still find, as they did before, is listed under [Defects](PHASE5F_DEFECTS.md).

## Changed beyond the five

- The road between the service buildings lies 0.5 to 0.9 m, and the one-way road past the tennis courts 0.75 m, from its mapped line, each in the middle of its gap.
- Campus roads are narrower where a footway is mapped beside them.
- New vehicles, parking and sport from the [gameplay part](PHASE5F_GAMEPLAY_REPORT.md) are on this branch. No new feature was added while the defects were open.

## Not tested

Phones, tablets, touchscreens, Safari and Firefox. **No route is claimed to suit a wheelchair.**

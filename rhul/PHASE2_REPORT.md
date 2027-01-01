# Phase 2 report: geographic reconstruction

**Status: provisionally approved. One decision is open: whether to realign the layout (see "Layout error").**

**Correction.** The first version of this report said positions were good to a few metres. That was wrong. It compared two editions of the
same campus map, which share the same distortions. Against independent sources, buildings away from Founder's are typically 35 m out.

## Git

| Item | Value |
|---|---|
| Development branch | `rhul-phase2-geography`, from `rhul-reconstruction` (`0207559`) |
| Rollback | `rhul-reconstruction` (unchanged) and `backup/rhul-reconstruction-2026-12-28` |
| Phase 2 commits | `677f5d9`, `5f06009`, `f64c038`, and the commit that adds this version of the report |
| Live site | `main` at `66661d3`, deployed to GitHub Pages on 28 December 2026 at 08:58 India time |

`66661d3` contains the older rebuild (`rhul-reconstruction` with small page changes). It has none of the Phase 2 work, so the road and naming
errors listed below are on the live site.

## Sources

| Source | Used for |
|---|---|
| Historic England list entries 1189442, 1028947, 1378057, 1028946 | Grid references of the two quad statues, the 1893 pool and Founder's |
| [Royal Holloway campus map, June 2026](https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf) | Which buildings exist, their names and shapes; ponds, car parks, road links |
| First trace of the campus map, commit `f45b8b8` | Road and footpath layout, land cover, 23 building outlines |
| Commit `0cac1c0` (from Street View) | Main entrance road and the road along the front of Founder's |
| [OpenStreetMap](https://www.openstreetmap.org/relation/3485140), viewed 28 December 2026 | Independent check of positions; Founder's footprint; road access. (c) OpenStreetMap contributors, ODbL |
| [Environment Agency LIDAR Composite, 1 m](https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc) (terrain and surface models) | Independent check of Founder's and of OpenStreetMap. (c) Environment Agency copyright and/or database right 2022, Open Government Licence |

## Corrections made

* **Roads:** back to the `f45b8b8` trace; the earlier data had 2.2 times too much road (194,431 cells against 88,652). Fifteen road links were added or
  closed (one is hard standing only) and one path added, each listed with its source in `campus.json` (`sources.road_links`).
* **Names:** "Shilling" had been on the John Bowyer Building; "Students' Union" had been on a footprint near car park 3.
* **Buildings:** 83 outlines traced from the 2026 map split the merged blocks and add George Eliot halls, the Sports Centre, the Shilling Building and others.
  Six map symbols that had been modelled as buildings are removed.
* **Ponds:** Founder's Pond, Canada Copse Pond, one by Ripley Springs, one at Woodlands.
* **Founder's footprint:** resized from 158 x 120 m to 150 x 105 m (below).
* **Pedestrian route:** the south corner and south-east side of Founder's is no longer a road.

![Before and after](docs/before-after.jpg)
![Campus map](docs/campus-map.jpg)

## Founder's Building: size

| Source | Length x width | Notes |
|---|---|---|
| Earlier model | 158 x 120 m main walls; about 168 x 130 m with bays | Estimated from the campus-map trace, whose north-east edge took in paving |
| Campus map, June 2026 | about 135 x 119 to 136 m | Rough reading from corner points on a schematic map; not reliable |
| [Surrey Hills Society](https://www.surreyhillssociety.org/events/a-visit-to-the-royal-holloway-college-egham/) | 550 x 376 ft (167.6 x 114.6 m) | No source given; does not fit the laser survey |
| [British Numismatic Journal, 1967](https://www.britnumsoc.org/publications/Digital%20BNJ/pdfs/1967_BNJ_36_25.pdf) | 500 x 350 ft (152.4 x 106.7 m) | No source given; close to the surveyed size |
| OpenStreetMap | 149.7 x 105.0 m main walls; 155.5 x 110.1 m with bays and turrets | Measured on the map at a known scale |
| Laser survey, 1 m grid | about 151 x 107 m main walls | Median wall edge on each side; includes roughly 0.5 to 1 m of blur per end |

**Adopted: 150 x 105 m main walls, 155.5 x 110 m overall, within about 1.5 m. Confidence: high.** Two independent sources agree.

* **Does 158 m include wings or extensions?** No. It was a trace error. The building is one block round two courtyards; neither source shows an attached extension.
* **Scale check:** the statues are 67.7 m apart on OpenStreetMap and 67.9 m by their listed grid references.
* **Courtyards:** the North Quad measures 51 x 76 m (it was modelled as 48 x 78 m). The South Quad is assumed to match.
* **Heights** are still estimates. One laser sample at the south-west wall puts the roof edge about 15.6 m above the ground; the model has 17.6 m. More samples are needed.
* **Known remainder:** the modelled corner bays project too far, so the built model measures 160 x 115 m overall. This belongs to the Phase 3 remodel.

![Founder's on the laser survey](docs/founders-laser-survey.jpg)

## Layout error

The campus map is a drawing, not a survey. The original project set its scale from three points close to Founder's, so errors grow with distance.
OpenStreetMap agrees with the laser survey to about 3 m (median best shift, 15 buildings; recent buildings are missing from the survey). Against it:

| Distance from Founder's | Example | Error |
|---|---|---|
| about 150 m | Windsor, Davison | 15 m |
| 290 to 420 m | Bedford, Bourne, Wedderburn, Shilling | 22 to 35 m |
| 410 to 470 m | International, Students' Union, Queen's | 42 to 46 m |
| 540 to 630 m | Futures Studio, Omnidrome, Theatre, Estates | 59 to 69 m |

Across 17 buildings with matching sizes the median error is 35 m and the largest 69 m. The Sports Centre is an exception at 26 m despite its distance.

![Layout on the laser survey](docs/layout-laser-survey.jpg)

**Proposed fix (not applied; needs approval).** Keep the official map for what exists, names and shapes, and use OpenStreetMap positions as control
points to bend the whole layout into place. In a trial that predicted each building from the others, the median error fell to 3.3 m (largest 11.1 m).
A simple rescale is not enough: it leaves 17 m.

## Vehicle access

| Route | Finding | In the model |
|---|---|---|
| McCrea to Students' Union | **Open to vehicles.** The student intranet calls it the [Spine Road](https://intranet.royalholloway.ac.uk/students/news-events/news-articles/2025/may/spine-road-closure-for-summer-ball.aspx), the main road through the campus. The [Students' Union](https://www.su.rhul.ac.uk/venues/accessibility/) directs arrivals along it to the Boilerhouse Cafe; OpenStreetMap shows it unrestricted to the Union | Drivable |
| Highfield Road | **Vehicle road, permit parking.** [AccessAble](https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/penrose-court) describes the residents' car park off it; OpenStreetMap shows one-way arrows | Drivable; one-way not modelled |
| Gardeners Lodge entrance | **Uncertain, probably a vehicle exit.** OpenStreetMap shows a road joining Egham Hill with a one-way arrow towards it; [AccessAble](https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-egham-station-to-founders-square) describes a zebra crossing over a university access road near here. No official statement found | Closed to cars |
| Founder's, south-west side | **Restricted** on OpenStreetMap | Dashed amber on the map; automatic routes avoid it |
| Founder's, south corner and south-east side | **Pedestrian** on OpenStreetMap | Paving, not a road |
| Main campus to Sports Centre | **No open vehicle link found.** A restricted [Southern Link Road](https://royalholloway-estateplan.co.uk/portfolios/) was granted permission in 2020; neither map shows it built | Not connected |
| Piggery Gate | Opened during a 2025 Spine Road closure, so probably not normally open. A 2023 plan to reopen it is unconfirmed | Open in the model |
| Main gate | [Official directions](https://royalholloway.ac.uk/studying-here/international-students/campus-tour-instructions): first right to car park 12, then one-way out to Bakeham Lane; first left past Founder's for drop-off | One-way not modelled |

The intranet page could only be read as a search extract. The register is stored in `campus.json` under `access`.

## Terrain and external data

* **OpenStreetMap:** detailed and recently edited. Read here from the published map at a known scale. A data export would be more exact.
* **LIDAR terrain model:** covers the campus at 1 m, openly licensed. The live service answers single points (North Quad ground: 55.7 m above sea level) but
  limits requests, so it cannot supply a full height grid here. The download page provides it as 5 km GeoTIFF tiles; the campus is around grid reference SU 997 705.
* **Contours:** not needed separately; they can be made from the terrain model.

Terrain therefore stays flat until the tile is supplied.

## Test results

| Check | Result |
|---|---|
| Road network | 5.2 km of centreline, 0 m blocked by buildings or walls |
| Collision boundaries | 103 buildings: at least 96% of each outline solid (0.5 m grid rounding); none reaches noticeably beyond its walls |
| Drive to every map item | 104 of 104 arrived at the nearest reachable road |
| Random driving, 10 simulated minutes | Never inside a building; never off-road in roads-only mode |
| Guided tour | 17 of 17 stops, 11.2 simulated minutes, no jumps |
| Cameras, search, info cards | No faults; all 55 building names found |
| Script errors | None |

Software rendering at desktop size only. Not tested on a phone or a real graphics card.

## Unresolved

1. Layout error (above): needs a decision.
2. Gardeners Lodge: direction and use. Piggery Gate: normal status.
3. Terrain and building heights.
4. Some outlines are part-hidden by labels on the campus map (Davison, Shilling, McCrea, Moore, Horton, one Runnymede block).
5. One service building was moved about 14 m by eye to clear the road. Realignment would remove the need.
6. On the campus map but not separate here: Williams Annexe, Electron Microscopy Unit, Woodlands Cottage, Union Plaza building; Penrose Court and Highfield Court share one outline.
7. Not modelled: sports pitches, some minor footpaths, George Eliot service road (shown as hard standing), one-way working.

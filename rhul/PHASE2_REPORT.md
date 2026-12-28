# Phase 2 report: geographic reconstruction

Branch `rhul-phase2-geography`, created from `rhul-reconstruction` (`0207559`). That branch is unchanged, with a copy at
`backup/rhul-reconstruction-2026-12-28`. Nothing from this phase is merged into `main`.

Coordinates: British National Grid (EPSG:27700), metres. Scene x = Easting - 499900, z = 170500 - Northing.

## Sources

| Source | Used for |
|---|---|
| Historic England list entries 1189442, 1028947, 1378057, 1028946 | Fixed reference points: the two quad statues, the 1893 pool, Founder's |
| [Royal Holloway campus map, June 2026 open day](https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf) | Building outlines and names, ponds, car parks, road links |
| First trace of the campus map, commit `f45b8b8` | Road and footpath geometry, land cover, 23 building outlines |
| Commit `0cac1c0` (from Street View) | Main entrance road and the road along the front of Founder's |
| [Royal Holloway walking tour leaflet](https://www.bam.ac.uk/asset/20B09DCF%2DB5CB%2D4B59%2DA739AB60EF49625E/) | Calls the road outside the Moore Building the main road through campus |

Each road link in `campus.json` (`sources.road_links`) and each building (`evidence`) records its own basis.

## Corrections

* **Roads.** The previous data had 2.2 times the traced road area (194,431 cells against 88,652). Widths are back to `f45b8b8`.
  Sixteen road links were added or closed (one of them hard standing only) and one path added; all are on the 2026 map and listed with their sources.
* **Students' Union.** Was on B04, near car park 3. The map shows it on the old B30 footprint, south-east of the International Building.
* **Shilling Building.** Was on B20, which is the John Bowyer Building. Shilling is the longer building south of it and had no correct footprint.
* **Merged blocks split.** B07 is Boilerhouse, Moore, Moore Annexe, Williams and Computer Centre. B08 is McCrea, Horton, Arts,
  Lamarr Lab, Tolansky, Wilson and one unnamed building. B10 and neighbours are Bourne, Bourne Annexe, Munro Fox and Munro Fox Lab.
* **Added.** George Eliot halls, Sports Centre, Gym, The Hub, Omnidrome, Futures Studio, Estates, Greenhouses, The Packhorse, Reid, Butler, Tuke,
  Williamson and Runnymede blocks, and others.
* **Removed.** Six map symbols that had been modelled as buildings (B22, B24, B34, B51, B53, B65).
* **Ponds.** Founder's Pond, Canada Copse Pond, a pond by Ripley Springs and one at Woodlands.

## Validation

| Check | Result |
|---|---|
| Listed reference points after fitting the 2026 map | 0.6 m (Founder's) and 1.2 m (pool) |
| Agreement of the two map editions | median 2.8 m, 75% within 5.7 m, 95% within 12.8 m |
| Building areas on the 2026 map covered by the model (Founder's excluded) | 95.8%; 98.9% within 3 m; 99.6% within 6 m |
| Road centrelines on a road or car park of the 2026 map | 53.9%; 79.2% within 3 m; 92.4% within 6 m; worst 17.5 m (labels on the map hide some roads, which count as misses) |
| Road network | 5.4 km of centreline, 0 m blocked by a building or wall; one connected network plus the separate Sports Centre road |
| Collision boundaries | 103 buildings: at least 96% of each outline solid (0.5 m grid rounding); none reaches noticeably beyond its walls |
| Drive to every item on the map | 104 of 104 arrived at the nearest reachable road; the car never entered a building |
| Random driving, 10 simulated minutes | 0 frames inside a building; 0 frames off-road in roads-only mode |
| Guided tour | 17 of 17 stops, 15.3 simulated minutes, no jumps |
| Cameras (chase, driver, drone, orbit) | None went underground or into a building |
| Search and info card | All 55 building names found, each opening the right card |
| Script errors | None |

The building figure mostly shows that the outlines were transferred correctly, because 83 of them were traced from the same map. It is not
an independent survey. Tests used software rendering, desktop size only: no real graphics card, phone or touch test.

## What is verified, estimated and missing

* **Verified** (Historic England): the positions of the two quads and the 1893 pool, and the identity of Founder's and the pool.
* **From the official map, not surveyed:** names, outlines, ponds, car parks, road links.
* **Estimated:** all heights, storey counts and façades; widths of added road links; the paved extent of Founder's Square; tree
  species; lamps, bollards and markings; Founder's overall size.
* **Missing:** terrain heights (the ground is flat), sports pitches, some minor footpaths, building entrances.

## Unresolved

1. **Founder's size.** The model is 158 m x 120 m. Its corners on the 2026 map suggest a long side nearer 135 m, but the reading is rough. Needs a surveyed footprint.
2. **Entrance past Gardeners Lodge.** The map draws it at road width. Vehicle use is unconfirmed, so it is a footpath here.
3. **Campus spine and Highfield access road.** Drivable here on the evidence above; actual vehicle restrictions were not checked.
4. **Hidden by labels on the map:** the road join west of the Windsor Building, one Runnymede block (size copied from its neighbours) and corners of Davison, Shilling, McCrea, Moore and Horton.
5. **Moved by eye:** the service building `service-3`, about 14 m, to clear the road.
6. **On the map but not separate here:** Williams Annexe, Electron Microscopy Unit, Woodlands Cottage, Union Plaza building; Penrose Court and Highfield Court share one outline. Gate Lodge uses the original project's lodge model.
7. **Roads 6 m or more from the 2026 map** in places: the Highfield access road, Egham Hill near the Boilerhouse and near Woodlands, the road east of Davison, and near car park 4.

## Data that would settle these

* Building and road footprints from OpenStreetMap or Ordnance Survey (item 1, 6, 7 and general accuracy).
* Environment Agency LIDAR terrain data for the campus (slopes).
* Local knowledge or photographs for items 2, 3 and 4.

## Files changed

`rhul.html`; `rhul/README.md`, `rhul/PHASE2_REPORT.md`; `rhul/data/campus.json`, `landcover.png`; `rhul/js/buildings.js`, `ground.js`, `info.js`,
`main.js`, `map.js`, `router.js`, `tour.js`; `rhul/tools/build_data.py`; new in `rhul/tools/source/`: `map2026.json`, `landcover_original.png`,
`furniture_original.json`, `trees_removed_by_widening.json`.

No architectural modelling, vehicle, pedestrian or post-processing work was done. New buildings use the project's existing generic
façades, and ponds use a plain water material.

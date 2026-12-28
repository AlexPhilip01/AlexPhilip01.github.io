# Phase 3 completion report

28 December 2026 · branch `rhul-phase3-architecture` · not merged, not deployed. The live `main` branch is unchanged.

**Overall: the terrain, layout, access rules and Founder's Building are done. The architecture of the other buildings is
partly done.** Twelve buildings are modelled from photographs. The other 94 have surveyed positions and mostly surveyed heights, but
generic façades. Section 11 lists what would close that gap.

![Founder's Building](docs/phase3-founders.jpg)
![Other buildings](docs/phase3-campus.jpg)

## 1. Work completed and outstanding

| Brief | Status | Note |
|---|---|---|
| Coordinate system kept | Done | `x = Easting − 499900`, `z = 170500 − Northing`, `y` = metres above Ordnance Datum Newlyn, no offset |
| Full-campus terrain | Done | 3 m grid over 1,500 × 1,140 m, 25 m grid over the surroundings |
| Everything placed on the terrain | Done, one exception | A corner of Bourne Annexe meets a bank at roof height (section 10) |
| Layout realigned to survey control | Done | Buildings moved 30.8 m (median), 70.5 m (largest) |
| Founder's Building | Done, simplified | Built 155.4 × 110.4 m. Checked by eye against photographs, not measured from them |
| Davison, Shilling, Windsor, McCrea, Moore, Bedford | Done, simplified | Main visible fronts follow photographs; other sides repeat the same pattern |
| Sports Centre | Partly done | Form and heights from the survey; façade generic, no photograph found |
| International Building | **Outstanding** | Position and height only; façade generic, no photograph found |
| Remaining buildings | Partly done | Queen's, Horton, Wolfson, Gowar and Wedderburn from photographs; the rest have generic façades |
| Gardeners Lodge entry and exit | Done | Driven both ways in simulation |
| Restricted and pedestrian areas | Done | South and south-east of Founder's blocked to cars; south-west side avoided by routing |
| Desktop and phone layouts | Tested in emulation | **Not tested on a real phone** |
| Blender/GLB models | Not used | The plan proposed them. Models stay in code, which kept the download small and needed no new library |

## 2. Files

* **New:** `js/terrain.js`, `tools/build_terrain.py`, `data/terrain.json`, `data/terrain_near.bin`, `data/terrain_far.bin`,
  `tools/source/alignment.json`, `tools/source/dtm_1m.png`, `dsm_1m.png`, `dtm_far.png`, this report and its two images.
* **Rewritten:** `js/founders.js`.
* **Changed:** `js/buildings.js`, `ground.js`, `landscape.js`, `collision.js`, `vehicle.js`, `cameras.js`, `traffic.js`, `tour.js`,
  `main.js`, `materials.js`, `info.js`, `tools/build_data.py`, `tools/source/map2026.json`, `data/campus.json`, `data/landcover.png`,
  `../rhul.html`, `README.md`, `PHASE3_PLAN.md`, `PHASE3_TERRAIN_DATA.md`.

## 3. Terrain source and coverage

* **Ground:** Environment Agency LIDAR Composite DTM 2022, 1 m, tiles SU97se and TQ07sw. Bare earth only.
* **Roofs and trees:** Environment Agency National LIDAR Programme DSM 2023, 1 m, tiles SU9570 (flown April 2023) and TQ0070 (January
  2023). Kept separate. It enters the ground in one place only, the bridge below.
* **Coverage:** E 499,200–500,700, N 170,060–171,200. The 1 m source has no missing cells there, and every campus feature lies inside it.
* **Fallback:** more than about 2 km out, the nearest surveyed edge height is repeated. No campus feature is there.
* **Bridge:** a bare-earth model removes bridge decks, so the road over the stream south of the Medicine building fell to 27.0 m.
  The deck is restored at 31.6 m from the 2023 surface model (75% of cells; the rest is a straight line between the banks).

## 4. Resolution and elevation

| | Campus grid | Surroundings |
|---|---|---|
| Spacing | 3 m | 25 m |
| Posts | 501 × 381 | 161 × 121 |
| Lowest / highest | 15.21 / 67.18 m | 12.97 / 86.63 m |
| Mean | 42.31 m | – |
| File | 382 KB | 39 KB |

Going from 1 m to 3 m changes heights by 6 mm (median) and 5 cm (95th percentile). Heights are read by bilinear interpolation. Kerbs, markings
and wheels use the exact drawn triangles.

**Deliberate changes to surveyed ground:** easing under roads (median 3.7 cm, 95th percentile 27 cm, largest 3.06 m, which includes blending at steep
edges beside the carriageway); levelling the tennis courts; removing cross-fall from the two courtyards while keeping their real slope; sinking the ponds.

## 5. Coordinate validation

| Point | Survey (1 m) | Prepared earlier | In the website |
|---|---|---|---|
| Founder's listing point | 54.47 | 54.43 | 54.48 |
| Queen Victoria statue | 55.74 | 55.70 | 55.69 |
| Holloway statues | 53.67 | 53.69 | 53.42 (courtyard levelling) |
| Main gate and lodge | 58.77 | 58.78 | 58.77 |
| 1893 swimming pool | 38.96 | 38.97 | 38.96 |

**Horizontal.** The campus map is a drawing, so a smooth correction was fitted through 131 matched points (OpenStreetMap and the laser survey).
Predicting each point from all the others gives a typical error of 1.4 m (median), 2.9 m (75%), 7.3 m (95%) and 22 m (largest). These are
estimates of the correction's error between control points; matched buildings were then also fitted to their own outline.
Eleven small buildings had no reliable individual match and rely on the correction alone: B26, B27, B36, B38, B39, B40, B42, B46, B59, service-2 and service-3.

## 6. Architecture

**Founder's Building** (`js/founders.js`). Main walls 150 × 105 m; built overall size 155.4 × 110.4 m (was 160 × 115). Tower, ridge, wing and turret heights
are read from the 2023 survey. New: corner and centre pavilions with round turrets, bay windows, gatehouse towers with
stone crowns, arched and round windows, colonnades, the octagonal lantern, chimneys, dormers, balustrades, courtyard centrepieces and statues.
Fine parts hide beyond 330 m and 620 m.

**Others.** Roof heights were read for 95 of the 106 buildings; the rest are estimates (some were built after the survey). Floors are level, with foundations
down to the lowest ground. Each building's record in `campus.json` says whether its position, height and façade are surveyed, photographed or estimated.

**Photographs.** Viewed on Wikimedia Commons and Geograph as reference only; none is copied into the project. The main ones:

* Founder's: "Founder's Building, Royal Holloway… Diliff", "West elevation of Founders Building", "…in early morning sun", "…south quad",
  and Geograph 2609714, 4359434, 3892277, 3670143, 3670145, 7408823, 3614099, 7408829, 7408830, 2580629 and 3015613.
* Others: Commons, September 2026 series (Shilling, Windsor, McCrea, Moore, Bedford, Queen's, Horton, Wolfson, Gowar and Wedderburn);
  Geograph 7408825 (Davison); "Royal Holloway Library".
* Written descriptions: [Associated Architects](https://associated-architects.co.uk/?p=2165) and [Proteus](https://proteusfacades.com/?p=2178)
  (Davison), [Stride Treglown](https://stridetreglown.com/?p=19115) (Shilling).

## 7. Roads and access

| Place | Now |
|---|---|
| Gardeners Lodge | Open for entry and exit; the wall on Egham Hill has an opening there |
| McCrea to Students' Union | The Spine Road, open |
| Highfield Road | Vehicle road. Permit parking is recorded in the data but not signed or enforced; one-way working is not modelled |
| Founder's, south-west side | Restricted; routes avoid it |
| Founder's, south and south-east | Pedestrians only; the car is stopped in every driving mode |
| Sports Centre | Its own road, not joined to the campus, as on the 2026 map |

Five short links were placed from OpenStreetMap positions because the map trace was broken or squeezed there: the Gardeners Lodge entrance and its
two arms, the road between the Davison and Arts buildings, and the way into car park 8. Their widths (5–6 m) are estimates.

## 8. Functional tests

Headless Chrome with software rendering, on the final code and data, driven through the page itself.

| Test | Result |
|---|---|
| Script errors, failed local files, JavaScript syntax | None (23 files loaded) |
| Data build repeated | Byte-identical |
| Guided tour, start to finish | All 17 stops in 8.5 simulated minutes; largest single-step move 0.29 m; never inside a building |
| *Drive there*, every map item | 104 of 104 reached the nearest road open to the car. That is 32 m from the building's centre (median); the furthest are the 1893 pool (189 m), B39 (121 m) and B36 (115 m) |
| Gardeners Lodge | In: 14 s. Out: 13 s. No contact |
| Driving at the pedestrian zone from all around | 0 entries, in roads-only and free-roam modes |
| Random driving, 10 minutes | Never inside a building; never off the road in roads-only mode |
| Road centre lines blocked by an obstacle | 0 of 4,823 m |
| Road centre lines in a pedestrian zone | 0 |
| Building collision | 76 of 103 outlines at least 98.5% solid; the other 27 are 96.8–98.5%, with the gaps at their edges |
| Foundations | None floating |
| Tree trunks | 8,677 checked; all set 0.25 m into the ground |
| Wheels / kerbs against the drawn road | Within 0.07 m / 0.21 m |
| Road gradient | Median 1.8%, 95th percentile 8.8%, steepest 17.2% |
| Road cross-fall | Median 0.9%, 95th percentile 6.8%, steepest 18.7% (a few edges on slopes) |
| Cameras (chase, driver, drone, orbit) | None below ground or in a building |
| Tour views against tree crowns | All 17 stops clear; 1% of driving time has a crown between camera and car |
| Map search | 55 of 55 names open the right panel |
| Desktop, 1366 × 768 | W key drives (20.6 m in 4 s); map, help, Escape and tour keys work; nothing off screen |
| Phone, 390 × 844, touch emulated | Touch pedal drives (20.6 m); menu and tour work; nothing off screen. Two long map labels are cut at the edge |

Problems found and fixed during testing: two car parks cut off from the road network, the tour getting stuck near stop 8, the road dropping into the
stream, several roads lying 3–5 m from their surveyed line, and tree crowns
hiding some tour views (found in desktop Chrome).

## 9. Performance

| | Desktop | Phone layout |
|---|---|---|
| Load, local files | 1.9–2.0 s | 1.9–2.4 s |
| Draw calls | 388–395 | 280–329 |
| Triangles | 1.15–1.34 million | 0.78–0.81 million |
| Trees | All | Half |

Close views of the campus use 218–354 draw calls and up to 2.35 million triangles. Before Phase 3 they used 219–309 and up to 1.9 million, so the scene is
somewhat heavier. Windows, columns, balusters and trees are instanced, distant trees and Founder's details simplify, and resolution drops if frames are slow.
These figures come from runs without a graphics card.

**On a real graphics card:** the branch preview, opened in desktop Chrome on an Apple M4 Pro (1728 × 962 at double resolution), ran at 119 frames per
second standing still and during the tour's opening shot, with a slowest frame of 25 ms and no console errors. That was commit `13e734c`, before the tour-camera fix.
**No phone or slower computer has been measured.**

## 10. Known limitations

1. 94 façades are generic, including International and the Sports Centre.
2. The photo-based façades are simplified; unseen sides repeat the seen ones. Window counts on Founder's long fronts were not checked one by one.
3. Bourne Annexe: its map outline runs into a bank, so one corner of the roof is about 0.1 m below the ground. The Boilerhouse's lowest eave clears the bank by
   1.1 m. The outlines need checking.
4. Some road edges look uneven close up, because they come from a map trace.
5. The Sports Centre road is not joined to the campus, so *Drive there* stops about 88 m from the building.
6. Sports pitches are not modelled. Tree species, lamps, bollards, traffic and pedestrians are illustrative.
7. Buildings and trees outside the campus are not modelled.

## 11. Evidence still needed

**Founder's Building:** square-on views of the north-east and south-west fronts in full (for window counts); all four sides of each courtyard; close-ups of a
typical window on each floor, a dormer, a chimney stack and the balustrade; the Dragon Tower louvres; the middle range from both courts.

**Other buildings, all sides:** International, Sports Centre, Students' Union, Boilerhouse, The Hub, Bourne and Bourne Annexe, Arts, Tolansky, Wilson,
John Bowyer, Omnidrome, Caryl Churchill Theatre, Gardeners Lodge, and one block from each hall (Butler, Tuke, Williamson, Runnymede, Reid, George Eliot,
Penrose, Highfield). Also the backs of Shilling, Windsor, Moore and Bedford.

**On the ground:** widths and kerb lines at Gardeners Lodge, the Davison–Arts road and car park 8; whether the Highfield Road permit area has a barrier; and
the outline of Bourne Annexe.

## Licences

Contains Environment Agency information © Environment Agency and database right 2022 and 2023 (Open Government Licence v3.0). Contains OpenStreetMap data
© OpenStreetMap contributors (ODbL).

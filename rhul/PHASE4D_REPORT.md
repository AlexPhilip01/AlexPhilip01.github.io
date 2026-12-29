# Phase 4D report: roads, walls and connectivity

## 1. Summary

* **The Sports Centre road was blocked by a wall, and earlier tests missed it.** In Phase 4C a wall was drawn across the road at (301, 266) and (322, 262). The collision code switched walls off wherever they met tarmac, so the wall could be seen but not felt, and the tests passed.
* **The cause was the position of the roads.** Many had been traced from the illustrated campus map and lay 3 to 11 m out of place. The walls had then been shifted to suit them.
* **Roads, footpaths, walls, fences and gates are now rebuilt from their mapped lines.** Walls, fences and closed gates are solid everywhere.
* **Every permitted route passes by car:** 256 of 256 road runs, 365 of 365 turns, and journeys to and from all 117 buildings, with no collision and no wrong-way driving.
* **On foot, 109 of 117 buildings connect to the Sports Centre** (81 in Phase 4C). No mapped path reaches the other eight.
* **About 940 m of the eastern boundary is still unresolved.** Nothing was added there.

This corrects the Phase 4C report, which said that the wall openings had been checked and were right. They were not.

## 2. Commits

| | |
|---|---|
| Starting commit | `c75de313ecdcb15d3e57c61285ca6807eb4f7b40` (Phase 4C) |
| Final code commit | `0c6ad6366430aafaafffe0de84dfdc4b1453f4bb` |
| Branch | `rhul-phase4d-campus-connectivity`. Its latest commit adds this report |
| Untouched | `main`, and the branches of every earlier phase |

## 3. Totals

| Item | Result |
|---|---|
| Road segments audited | 117 mapped roads, 162 segments in the model, 8.3 km (Phase 4C had 6.2 km) |
| Junctions audited | 83 |
| Wall, fence and hedge segments audited | 67 mapped barriers, built as 83 pieces, 4.38 km |
| Openings and gates audited | 15 openings cut in barriers, and 17 gates |
| Footpaths audited | 485 mapped paths, 15.3 km |
| Defects logged | 443: 434 grouped from 548 automated findings, and 9 found by driving and looking |
| Corrected | 440 |
| Needed no change | 1 (D434, a steep ramp that the laser survey confirms) |
| Partly corrected | 2 (D079, D089) |
| Open items | 12 (U01 to U12), including D079 and D089 |
| Automated findings now | 5, down from 548 |

* [Defect register](PHASE4D_DEFECTS.md): every defect with its location, evidence, correction and test result.
* [Network register](PHASE4D_NETWORK.md): every road, wall and gate with its coordinates, size, elevation and access.

### What was wrong in Phase 4C

| Class | Entries |
|---|---|
| Mapped footpath missing | 251 (8.8 km) |
| Mapped road missing | 96 (2.5 km) |
| Barrier missing or out of place | 61 (1.3 km) |
| Road out of place | 34 |
| Road not on any map | 31 |
| Barrier not on any map | 27 |
| One-way direction missing | 17 |
| Wall on a road surface | 8 (55 m) |
| Wall across a footpath | 8 |
| Wall across a road | 7 |

The counts are automated findings before grouping. Smaller classes make up the rest of the 548.

![Defect map](docs/phase4d-defects.jpg)

## 4. Sports Centre, Gowar and Runnymede

**By car, the only way in is Prune Hill.** The university's directions put the car park entrance directly off Prune Hill, and OpenStreetMap maps a gate there at (326, 262). No source shows a road from the campus to the Sports Centre, so none was made.

| Journey | By car | On foot |
|---|---|---|
| Gowar to Sports Centre | 2,175 m by Bakeham Lane and Prune Hill, arrives | 90 m, with steps |
| Sports Centre to Gowar | 2,282 m, arrives | 90 m, with steps |
| Runnymede 1 | – | 117 m, no steps |
| The Hub | – | 267 m, or 326 m without steps |
| Spring Rise Gate | – | 185 m, no steps, by a path missing from Phase 4C |
| Prune Hill | – | 134 m, no steps |
| Students' Union | – | 591 m, or 650 m without steps |
| Founder's Building | – | 733 m, or 833 m without steps |
| Main gate | – | 778 m, or 873 m without steps |

* AccessAble gives about 700 m from Founder's to the Sports Centre. Phase 4D measures 733 m; Phase 4C measured 1,073 m.
* A car pushed at either footpath is stopped.
* "Without steps" means that no mapped steps lie on the route. It does not mean accessible: gradient, surface and width have not been checked on site.
* The north-east gate is Piggery Gate. It has bollards and is closed to cars. It does not lead to the Sports Centre by road.

![Sports Centre, before and after](docs/phase4d-sports.jpg)
![Gowar and Runnymede, before and after](docs/phase4d-gowar-runnymede.jpg)

## 5. Roads

* Positions, junctions, one-way directions and access come from the map. Elevations come from the 2023 laser survey.
* All 18 mapped speed humps and all 34 mapped crossings now fall on tarmac. In Phase 4C it was 10 and 30. They were not used to place the roads, so this is an independent check.
* The Founder's south-west road is clear of obstructions in the laser survey. The old line crossed them for 19% of its length.
* **Widths are estimates.** No source gives them, except two areas whose tarmac outline is mapped.
* Some lines were eased by up to 2.9 m to keep a car clear of a wall or building. The network register marks each one.

![Roads](docs/phase4d-roads.jpg)

## 6. Walls, fences and hedges

* No mapped road crosses a campus wall except at a mapped gate. The Bakeham Lane exit is a gap between two walls, with no gate mapped.
* No wall was removed to make a connection. Pieces were removed only where no map shows them, and openings were cut only where a mapped way passes through.
* Positions are mapped. Heights and materials are from photographs where available, and otherwise estimated. The network register says which.

![Walls](docs/phase4d-walls.jpg)
![Where walls and roads overlapped](docs/phase4d-wall-clash.jpg)

## 7. Eastern boundary

| From | To | Length | Finding |
|---|---|---|---|
| (270, −408) | (414, −37) | about 640 m | **Unresolved** |
| (457, 27) | (576, 222) | about 300 m | **Unresolved**. A mapped fence runs 19 m outside the last 110 m |

* No map, photograph or university plan shows a barrier on either stretch.
* The laser survey cannot settle it. Known fences score 18 to 29% on a thin-feature test, and the unknown stretches score 19 to 35%, with one part at 60%. Undergrowth gives the same reading as a fence.
* Photographs from a walk along either side would settle it.

![Eastern boundary](docs/phase4d-east.jpg)

## 8. Gates

All were pushed from both sides by car.

| Result | Gates |
|---|---|
| One way | Main gate (in only), Bakeham Lane (out only) |
| Both ways | Sports Centre, Gardeners Lodge |
| Both ways, with a permit notice | Davison, Queen's, George Eliot west and north |
| Closed to cars | Piggery Gate, Estates, pitches drive on Prune Hill, swing gate behind Gowar |

Five more gates are on footpaths only. Where the gate's design is not known, a plain one is shown and the register says so. The map marks Gardeners Lodge "no access"; it stays open because the owner said that it is.

## 9. Test results

Run on the final code commit in an emulated browser unless marked otherwise.

| Vehicle test | Result |
|---|---|
| Every road, each permitted direction | 256 of 256 |
| Every permitted turn | 365 of 365. Three hairpins cut the corner (U11) |
| Main gate to every building | 117 of 117 |
| Every building to the exit | 117 of 117 |
| Collisions, wrong-way driving | 0 and 0, over 170 km |
| Hesitations | 4, all while leaving by Bakeham Lane; each cleared by itself |

| Pedestrian test | Result |
|---|---|
| Paths followed | 808 path segments, 15.3 km |
| Metres touching something solid | 58.75: posts and trunks to step round 34, the footbridge's own structure 23, a wall at the footbridge steps 1 (U12), a locked gate 0.75 |
| Buildings linked to the Sports Centre | 109 of 117 |
| Not linked | B39, B39-2, B43, B57, B59, Moore annexe, greenhouses, service-1 |
| Linked by steps only | Munro Fox, Munro Fox laboratory, Bourne annexe |

| Regression | Result |
|---|---|
| Auto Tour | 17 of 17 stops |
| Drive There | 117 of 117 |
| Search and information cards | No mismatch |
| Random driving, 10 minutes | Never inside a building or off the road |
| Layouts | Pass on five emulated screens, 320 to 1180 px wide |

| On the owner's Mac (Apple M4 Pro, Chrome, full effects) | Result |
|---|---|
| Frame rate | Main gate 92, Founder's Square 86, woodland 104, Harvest Road 88, driving to the Sports Centre 108 |
| Prune Hill to the Sports Centre car park | Arrives |
| Script errors | None |
| First load | 8.1 s, one measurement. Phase 4C was typically 6.7 s; in the emulated browser the two are level |

**No phone or tablet was tested.** None was available.

## 10. Evidence

| Class | What it covers |
|---|---|
| Verified | Position and existence of roads, paths, barriers and gates (OpenStreetMap, read 29 December 2026); ground levels (Environment Agency laser survey, 2023); Sports Centre vehicle entrance (university directions) |
| Photograph-based | Main gate, Gardeners Lodge, the Bakeham Lane exit, and the walls marked so in the register |
| Estimated | Road widths, gate widths, most fence heights, the design of the plain gates |
| Unresolved | Eastern boundary, and the open items below |

"Verified" means checked against a published source. No one has checked it on site. OpenStreetMap is made by volunteers and may itself be out of date.

© OpenStreetMap contributors (ODbL). Contains Environment Agency information licensed under the Open Government Licence v3.0.

## 11. Remaining limitations

1. The eastern boundary, about 940 m (U07, U08).
2. Eight buildings have no mapped path (U09).
3. Road widths are estimates (U10).
4. Three hairpin turns are too tight for the car to stay wholly on the tarmac (U11).
5. It is not known how the footbridge steps pass the Egham Hill wall (U12).
6. Five small overlaps or stubs where sources disagree (U01, U02, U03, U05, U06), and one 18% ramp (U04).
7. The comparison images were made just before the last small changes to gates and passing traffic.

## 12. How to repeat the checks

`tools/audit_connectivity.py` checks the data. The scripts in [`tools/tests/`](tools/tests/README.md) drive and walk the routes. The network is built by `tools/road_network.py`.

# Phase 4D report: entrance, roundabout, roads, walls and connectivity

## 1. Executive summary

* **The roundabout in front of Founder's was missing and is now built.** Its centre is (−208.9, −64.8), from the map; an aerial photograph agrees to 0.2 m. Cars go round it clockwise, and all six movements through it pass.
* **The two ways that branch left inside the main gate were missing in Phase 4C and are now there. Both are footpaths.** No source shows a second road for vehicles on the left, so none was made. The road to the left starts at the roundabout.
* **A second mini-roundabout, behind the Students' Union, was also missing** and has been added.
* **The Sports Centre road was blocked by a wall, and earlier tests missed it.** Phase 4C switched walls off wherever they met tarmac, so a wall across the road at (301, 266) and (322, 262) could be seen but not felt. Walls are now solid everywhere.
* **The whole network was rebuilt from mapped lines.** Many roads had been traced from the illustrated campus map and lay 3 to 11 m out of place.
* **Every permitted route passes by car:** 273 of 273 road runs, 370 of 370 turns, and journeys to and from all 117 buildings, with no collision and no wrong-way driving.
* **About 940 m of the eastern boundary is still unresolved.** Nothing was added there.

This corrects the Phase 4C report, which said that the wall openings had been checked and were right. They were not.

| Commit | |
|---|---|
| Starting commit | `c75de313ecdcb15d3e57c61285ca6807eb4f7b40` (Phase 4C) |
| Final code commit | `39c25d4f690c24ec2748b12140e1f012d8efa9a9` |
| Branch | `rhul-phase4d-campus-connectivity`. Its latest commit adds this report |
| Untouched | `main`, and the branches of every earlier phase |

Registers: [evidence](PHASE4D_EVIDENCE.md), [defects](PHASE4D_DEFECTS.md), [every road, wall and gate](PHASE4D_NETWORK.md).

## 2. Main entrance

The gate is one way in, at (−251.3, −110.4). Just inside, at (−241.5, −98.3), the road divides round a small kerbed island:

* **Straight on:** to the roundabout in front of Founder's.
* **Right:** past the lodge to car park 12 and the Bakeham Lane exit.

Corrected here: the red surface with its stone edges, the island (almost lost before), the lane arrows, and the tall planting that hid the footpaths.

![Main entrance, before and after](docs/phase4d-entrance.jpg)

## 3. The two ways on the left

| Way | Use | From | To | Length | Width |
|---|---|---|---|---|---|
| Red-brown block path along the wood | On foot | (−240, −106) | (−180, −102) | 60 m | 2.5 m, image-derived |
| Grey path beside the road | On foot | (−246, −115) | (−208, −75) | 56 m | 2.0 m, image-derived |
| Road along the front of Founder's | Vehicles, two-way | (−209, −65) | (−167, −107) | 59 m | 7 m, estimated |

* Photographs and the map agree that the first two are separate paved ways, behind rails, and for walkers. From the gate they look like small roads.
* The university's own sign inside the gate sends cars left for car park 4. That left turn is at the roundabout.
* Cars are therefore not routed along the two paths. Both are clear for walkers from end to end.
* **If you remember a second road for cars there, a photograph or a mark on a map would settle it.** It is open item U13.

## 4. Roundabout in front of Founder's

| Measurement | Value | Kind |
|---|---|---|
| Centre | (−208.9, −64.8) | Map-derived |
| Coloured disc | 12 m across, ± 0.5 m | Image-derived |
| Centre circle | About 1.5 m across, stone, low | Image-derived |
| Clear tarmac | To 7.6 m from the centre, ± 0.5 m | Image-derived |
| Circle the car follows | 5 m radius | Set by the car's turning circle |

It is a mini-roundabout: the centre is a low stone circle, not a raised island with planting. Three roads meet there, from the gate, from the north-east and from the south-west. The south-west road is private, so automatic routes do not use it, but the movements were tested.

Neighbouring corrections: grass along the front of Founder's instead of paving, the verge between the road and the red path, and a zebra crossing removed because no photograph shows its stripes.

![Roundabouts, before and after](docs/phase4d-roundabouts.jpg)

## 5. Full campus road audit

| Item | Result |
|---|---|
| Road segments | 117 mapped roads, 186 segments in the model, 8.4 km (Phase 4C had 6.2 km) |
| Junctions | 99, including the entries and exits of two roundabouts |
| Defects logged | 453: 434 grouped from 548 automated findings, and 19 found by driving, looking and comparing with photographs |
| Corrected | 450 |
| Needed no change | 1 (D434, a steep ramp that the laser survey confirms) |
| Partly corrected | 2 (D079, D089) |
| Open items | 14 (U01 to U14), including the 2 partly corrected |
| Automated findings now | 5, down from 548 |

* Positions, junctions, one-way directions and access come from the map. Elevations come from the 2023 laser survey.
* All 18 mapped speed humps and all 34 mapped crossings fall on tarmac. In Phase 4C it was 10 and 30.
* **Most road widths are estimates.** No source publishes them.
* Some lines were eased by up to 2.9 m to keep a car clear of a wall or building. The network register marks each one.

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

![Roads](docs/phase4d-roads.jpg)
![Defect map](docs/phase4d-defects.jpg)

## 6. Compound walls and gates

* 67 mapped barriers are built as 83 pieces, 4.38 km. 15 openings are cut in them, and 17 gates are listed.
* No mapped road crosses a campus wall except at a mapped gate. The Bakeham Lane exit is a gap between two walls, with no gate mapped.
* No wall was removed to make a connection. Pieces were removed only where no map shows them, and openings were cut only where a mapped way passes through.

All were pushed from both sides by car.

| Result | Gates |
|---|---|
| One way | Main gate (in only), Bakeham Lane (out only) |
| Both ways | Sports Centre, Gardeners Lodge |
| Both ways, with a permit notice | Davison, Queen's, George Eliot west and north |
| Closed to cars | Piggery Gate, Estates, pitches drive on Prune Hill, swing gate behind Gowar |

Five more gates are on footpaths only. Where the gate's design is not known, a plain one is shown and the register says so. The map marks Gardeners Lodge "no access"; it stays open because the owner said that it is.

### Eastern boundary

| From | To | Length | Finding |
|---|---|---|---|
| (270, −408) | (414, −37) | about 640 m | **Unresolved** |
| (457, 27) | (576, 222) | about 300 m | **Unresolved**. A mapped fence runs 19 m outside the last 110 m |

* No map, photograph or university plan shows a barrier on either stretch.
* The laser survey cannot settle it. Known fences score 18 to 29% on a thin-feature test, and the unknown stretches score 19 to 35%, with one part at 60%. Undergrowth gives the same reading as a fence.
* Photographs from a walk along either side would settle it.

![Eastern boundary](docs/phase4d-east.jpg)
![Walls](docs/phase4d-walls.jpg)
![Where walls and roads overlapped](docs/phase4d-wall-clash.jpg)

## 7. Sports Centre connectivity

**By car, the only way in is Prune Hill.** The university's directions put the car park entrance directly off Prune Hill, and OpenStreetMap maps a gate there at (326, 262). No source shows a road from the campus to the Sports Centre, so none was made.

| Journey | By car | On foot |
|---|---|---|
| Gowar to Sports Centre | 2,158 m by Bakeham Lane and Prune Hill, arrives | 90 m, with steps |
| Sports Centre to Gowar | 2,276 m, arrives | 90 m, with steps |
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

## 8. Navigation and accessibility tests

Run on the final code commit in an emulated browser.

| Roundabouts and entrance | Result |
|---|---|
| Founder's, every arm to every other | 6 of 6, clockwise. The car stays at least 1.8 m clear of the centre stone |
| Students' Union, every arm to every other | 6 of 6, clockwise. At least 0.8 m clear of the painted circle |
| Main gate to the road on the left | Arrives, 17 s |
| Main gate to car park 12 | Arrives, 14 s |
| Road on the left back to the exit, round the roundabout | Arrives, 26 s |
| The two footpaths on the left | Clear. The grey one has 1 m that touches the edge of the gateway |

| Vehicles | Result |
|---|---|
| Every road, each permitted direction | 273 of 273 |
| Every permitted turn | 370 of 370. Three hairpins cut the corner (U11) |
| Main gate to every building | 117 of 117 |
| Every building to the exit | 117 of 117 |
| Collisions, wrong-way driving | 0 and 0, over 170 km |
| Hesitations | 2, both near the Bakeham Lane exit; each cleared by itself |

| On foot | Result |
|---|---|
| Paths followed | 808 path segments, 15.3 km |
| Metres touching something solid | 58.75: posts and trunks to step round 34, the footbridge's own structure 23, a wall at the footbridge steps 1 (U12), a locked gate 0.75 |
| Buildings linked to the Sports Centre | 109 of 117 (81 in Phase 4C) |
| Not linked | B39, B39-2, B43, B57, B59, Moore annexe, greenhouses, service-1 |
| Linked by steps only | Munro Fox, Munro Fox laboratory, Bourne annexe |

## 9. Performance

On the owner's Mac (Apple M4 Pro, Chrome, full effects):

| | Final build | Phase 4D before the roundabouts |
|---|---|---|
| Main gate | 95 frames a second | 92 |
| Founder's Square | 92 | 86 |
| Woodland | 98 | 104 |
| Harvest Road | 87 | 88 |
| Driving | 93 | 108, on a different road |
| First load | 15.4 s, of which about 6 s was the preview host sending the program files | 8.1 s |
| Repeat load | 3.4 s | not measured |

Each figure is one measurement. The roundabouts and paving are drawn by the ground material itself, so they add one draw call and about 600 triangles at the main gate. All Phase 4B effects and the Full, Light and Off settings are unchanged.

## 10. Remaining inaccuracies and limitations

1. No second vehicle road on the left of the gate could be found (U13).
2. The eastern boundary, about 940 m (U07, U08).
3. Eight buildings have no mapped path (U09).
4. Most road and gate widths are estimates (U10). Sizes from the aerial photograph are good to about half a metre, and its date is not shown.
5. Three hairpin turns are too tight for the car to stay wholly on the tarmac (U11).
6. It is not known how the footbridge steps pass the Egham Hill wall (U12).
7. Two turning circles could not be measured (U14).
8. Small overlaps or stubs where sources disagree (U01, U02, U03, U05, U06), and one 18% ramp (U04).
9. **No phone, tablet or touchscreen was tested.** None was available.
10. Nothing has been checked on site. "Without steps" does not mean accessible.

## 11. Before and after

[Entrance](docs/phase4d-entrance.jpg) · [roundabouts](docs/phase4d-roundabouts.jpg) · [Sports Centre](docs/phase4d-sports.jpg) · [Gowar and Runnymede](docs/phase4d-gowar-runnymede.jpg) · [roads](docs/phase4d-roads.jpg) · [walls](docs/phase4d-walls.jpg) · [wall clash](docs/phase4d-wall-clash.jpg) · [eastern boundary](docs/phase4d-east.jpg) · [defects](docs/phase4d-defects.jpg)

## 12. Final validation

| Requirement | Result |
|---|---|
| Two separate roads on the left of the entrance | **Partly.** Two separate paved ways are there, but they are footpaths. The evidence shows one road for vehicles on the left |
| Roundabout in front of Founder's | Met |
| Entrance roads connected to the network | Met |
| Vehicles go round the roundabout correctly | Met, 6 of 6 |
| Complete road network audited | Met |
| Walls and gates do not wrongly block roads | Met |
| 117 Drive There destinations | Met, 117 of 117 |
| 17 tour stops | Met, 17 of 17 |
| Sports Centre connectivity | Met |
| Corrections documented with evidence and confidence | Met |
| Search and information cards | No mismatch |
| Random driving, 10 minutes | Never inside a building or off the road |
| Script errors | None, emulated or on the owner's Mac |
| Layouts | No overlap on five emulated screens, 320 to 1180 px wide. The Help button is 48 by 48 px |

To repeat the checks, see [`tools/tests/`](tools/tests/README.md) and `tools/audit_connectivity.py`.

© OpenStreetMap contributors (ODbL). Contains Environment Agency information licensed under the Open Government Licence v3.0.

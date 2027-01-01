# Phase 4C report: campus accuracy, accessibility and device validation

## 1. Executive summary

* **The campus one-way system now works.** Cars enter by the main gate and leave by Bakeham Lane. That exit road was missing from Phase 4B and has been added.
* **Restrictions are enforced without cutting anything off.** All 117 destinations can still be reached from the main gate, and left again, without driving the wrong way.
* **It loads faster.** On the owner's Mac a typical first visit fell from 10.0 s to 6.7 s, and a repeat visit from about 7 s to about 2 s. The visual effects are all kept.
* **No regression was found** in the tour, Drive There, driving, walking routes, search or layouts.
* **About 940 m of the eastern boundary is still unresolved.** No source shows a wall, fence or hedge there, so none was added.
* **No phone or tablet was tested.** None was available. A self-test page is ready for the owner to run.
* **It runs no slower than Phase 4B:** 64 to 120 frames a second on the owner's Mac with full effects.

Every correction, its source and its confidence are in the [evidence register](PHASE4C_EVIDENCE.md).

## 2. Commits

| | |
|---|---|
| Starting commit | `f32a65ff3d8e6a8c1a01827f270393d3123341c4` (Phase 4B) |
| Final code commit | `2c306e5b3e930418da5f8fc31492a89635651b61` |
| Branch | `rhul-phase4c-accuracy-validation`. Its latest commit adds this report |
| Untouched | `main`, and the branches of every earlier phase |

## 3. Eastern boundary

From Piggery Gate to the Sports Centre. Coordinates are scene metres: x = Easting − 499900, z = 170500 − Northing. The line is the university boundary on OpenStreetMap.

| From | To | Length | What is there | Status |
|---|---|---|---|---|
| (210, −454) | (242, −456) | 32 m | Brick wall | Mapped, modelled |
| (242, −456) | (270, −408) | 56 m | Fence round the Estates yard | Mapped, modelled |
| **(270, −408)** | **(414, −45)** | **about 640 m** | Woodland on both sides. The laser survey shows vegetation 0.6 to 3 m high along the first part, which could hide a fence | **Unresolved** |
| (414, −37) | (457, 27) | 93 m | Fences, beside the Spring Rise play area | Mapped, modelled |
| **(457, 27)** | **(576, 222)** | **about 300 m** | Woodland, by way of (623, 127) and (599, 174) | **Unresolved** |
| (576, 222) | Sports Centre | – | Sports ground fence | Mapped, modelled |

The boundary was not closed. A walk along these two stretches, or photographs of them, would settle it.

**Name corrected.** The Phase 4B report called the north-east gate "East Gate". It is Piggery Gate.

## 4. Device testing

| Device | Result |
|---|---|
| Real phone | **Not tested: none available** |
| Real tablet | **Not tested: none available** |
| MacBook, Apple M4 Pro, Chrome | Real load times and frame rates (section 9) |
| Emulated: 320, 390 and 844 px phones; 820 and 1180 px tablets | Layout, button size and overlaps checked. All pass |

Emulation shows layout. It says nothing about speed, touch feel, memory or heat.

**Faults found by emulation and fixed.** All were there before this phase:

* A phone held sideways had its driving buttons on top of the menu and the information card.
* On an upright tablet the information card covered part of the toolbar.
* On a small phone the card covered the open menu.
* The top buttons were 30 px tall. On touch screens they are now 44 px.

**Self-test.** Open the page with `?test` on the end of the address and leave it in front for about 90 seconds. It measures load time, frame rate standing and driving, each effects level, slowing over time and memory, counts touches, then offers a Copy button. Nothing is sent anywhere.

## 5. Restrictions and access

| Place | Rule in the model | Driving by hand | Automatic routes |
|---|---|---|---|
| Main gate | One way, in | Stopped going out, with a message | Inward only |
| Road past car park 12 | One way | Free (no line to cross) | One way only |
| Bakeham Lane exit | One way, out | Stopped coming in, with a message | Outward only |
| Piggery Gate | Closed by bollards | Stopped both ways | Never used |
| Lift gates by Davison and Queen's | Permit | A notice; can pass | Davison avoided unless needed |
| Estates gate | Locked, shown closed | Stopped | Not on a route |
| Private road south-west of Founder's | Private | A notice; can pass | Never used |
| Two Sports Centre footpaths | Walkers only | Stopped | Never used |

* **Permit and private roads show a notice and do not block**, so deliveries, staff and emergency vehicles are not wrongly shut out.
* **Pedestrians are unaffected** by any vehicle rule.
* **Gardeners Lodge gate: the sources conflict.** OpenStreetMap says no access (March 2026). The owner says it is open both ways, so it stays open.
* **Speed.** The university limit is 15 mph, and the sign is now shown. The car was not slowed; that is the owner's choice.

## 6. Roads and safety

| Item | Result |
|---|---|
| Runnymede 2 | Was as narrow as 0.5 m. Now 3.4 m, matching the gap the laser survey shows between the buildings |
| Estates gate | The road now reaches the mapped gate |
| Car park road at (279, −376) | **Unverified.** No source maps it, so its 2.25 m width was left |
| Bakeham Lane exit | Give-way line and triangles now lie across the exit, as photographed. Phase 4B had them along Bakeham Lane |
| Traffic signals | Four placed where mapped. They show steady green; their timing is not modelled. Two more are on arms the model has no road for |
| Crossings | Phase 4B put tactile paving at all 30. Now only at the 19 where it is mapped |
| Terrain | Steepest road 17.3%, largest kerb gap 0.21 m |

No widths, signals or other markings were invented. OpenStreetMap gives no width for these roads, so the exit's 6 m and the estates road's 3.4 m are estimates.

## 7. Service buildings

| | Phase 4B | Phase 4C |
|---|---|---|
| `service-5` (79, −189) | Low building | Flat roof at 55.0 m, 2.0 m above the yard |
| `service-6` (75, −172) | An open yard behind a wall | A solid low building, flat roof at 55.0 m, cut into the slope |
| Between them (81.5, −181) | Missing | A small building about 1.7 m high |

The positions, outlines and heights agree with OpenStreetMap and the laser survey. **What they are for is unknown.** No source names them, and the information panel says so.

## 8. Walls

| Wall | Material | Height | Confidence |
|---|---|---|---|
| Bakeham Lane | Brick with a coping, seen in four photographs from 2009 | About 1.3 m | High |
| Prune Hill | Brick **inferred**: it is the same continuous mapped wall, but no photograph shows it | About 1.3 m | Low |

The Prune Hill wall was moved to the road edge in Phase 4B, by up to 5.5 m, because the model's road overlaps it. That is unchanged.

## 9. Loading and rendering

**Real Chrome, Apple M4 Pro, hosted preview**, seconds until the page is ready:

| | Phase 4B | Phase 4C |
|---|---|---|
| First visit | 10.0, 10.0, 10.6, 7.8 (median 10.0) | 7.4, 6.7, 7.5, 6.4, 3.3 (median 6.7) |
| Repeat visit | 7.1, 7.0 | 1.6, 2.4 |

An earlier Phase 4B first visit took 11.5 s. Two sessions, 29 December 2026. The preview host's own speed varies, so single loads differ widely. The last three first visits used the final code (`0d7a3af`); the others used `cfb6bb0`, and repeat visits `ec23d41`.

**Where the time went**, in the first 4C build before the loading work (12.3 s):

| Stage | Before | After first fixes |
|---|---|---|
| Files arriving | 4.2 s | 4.8 s, one slow file from the host |
| Ground | 1.76 s | 0.26 s |
| Buildings | 2.87 s | 0.46 s |
| Shader preparation | 0.50 s | 0.33 s |

**Causes and fixes:**

* **Textures were painted on the graphics card and copied back**, stalling it each time. They are now painted in ordinary memory. This was the main cause.
* **Files were fetched in sequence.** They are now requested together.
* **Tree positions were worked out twice.** Now once, and faster. All 8,572 trees are in the same places.
* **Shader preparation is usually small**, at half a second or less, but it took 3.4 s in one of the final loads. The cause of that one delay was not found.

**A fault found and fixed.** One test load failed when the preview host redirected some files. Downloads now start from the page itself, and a failed one is retried up to three times. Tested with one and two failures of every data file.

**Emulated, five loads each, median:** desktop 4.5 s to 4.1 s, phone 4.5 s to 4.0 s.

**Rendering workload** at seven fixed positions: triangles up by at most 0.3%, draw calls up by 1 to 4%. Full, Light and Off are kept. Two views compared before and after the last texture change differed by 0.01 levels in 255.

**Frame rate**, same Mac and Chrome, full effects, 1728 by 906 at 2x, in the order run:

| Place | Phase 4C, first run | Phase 4B | Phase 4C, second run |
|---|---|---|---|
| Main gate | 111 | 75 | 66 |
| Founder's Square | 105 | 68 | 64 |
| Woodland | 103 | 67 | 106 |
| Harvest Road | 120 | 80 | 120 |
| Evening light | 120 | 78 | 120 |
| Driving | 110 | 72 | 114 |

The same version ran at 111 and then 66 at the main gate, so the Mac's own state matters more than the version. **This shows Phase 4C is no slower. It does not show that it is faster.**

## 10. Regression

Run in emulated Chrome on the final code. The hosted final version was also opened in real Chrome, where it loaded and drove part of a Drive There route.

| Test | Result |
|---|---|
| Guided tour | 17 of 17 stops, 8.8 minutes |
| Drive There | 117 of 117. Stops a median 25 m away, 102 m at most, as before |
| Road segments, both ways | 202 of 202 (Phase 4B: 200; the exit adds two) |
| Junction turns | 288 of 288 (Phase 4B: 284) |
| Gowar to the Sports Centre, on foot | 93 m |
| Runnymede 1 to the Sports Centre, step-free | 121 m |
| Gowar to the Sports Centre by car, and back | Both arrive |
| Destinations reachable and returnable under the new rules | 117 of 117, no wrong-way driving |
| Gates | Main gate, exit, Piggery and lift gates all behave as section 5 says |
| Random driving, 10 minutes | Never inside a building or off the road |
| Search and information panels | 61 of 61 |
| Desktop, phone and tablet layouts | Pass |
| Script errors | None |
| Data rebuilt twice | Identical files |

The only blocked road points are the two at the Piggery bollards, as intended.

## 11. Before and after

![Gates, signals and the exit](docs/phase4c-access.jpg)
![Buildings, narrow road and fences](docs/phase4c-geometry.jpg)

Left is Phase 4B, right is Phase 4C, from the same positions.

## 12. Remaining uncertainties

1. Eastern boundary: two stretches, about 940 m.
2. Real phones and tablets: speed, touch, memory and heat.
3. Prune Hill wall material.
4. Gardeners Lodge: open, or no access?
5. What the service buildings are for.
6. The car park road at (279, −376).
7. The exit's appearance today: the photograph is from 2009.
8. Road widths generally.

## 13. Recommendations for Phase 5

1. Run the self-test on one iPhone and one Android phone first, and set quality levels from the results.
2. Take photographs of the two unresolved boundary stretches, the Prune Hill wall and the exit.
3. Confirm Gardeners Lodge with the university.
4. Decide whether the car should keep to 15 mph.
5. Paint textures in a background thread, which should shorten the first visit further.

Phase 5 has not been started.

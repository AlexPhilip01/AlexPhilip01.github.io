# Phase 5C: Founder's Square, library access, woodland life

Branch `rhul-phase5c-founders-square-living-campus`, started from Phase 5B (`a18a7fc`). `main` was not modified, merged or deployed.

## Result
| Part | Before | Now | More |
|---|---|---|---|
| Founder's Square | One sheet of brick paving with benches scattered on it | Stone square with bench seating on three sides, tiered stone seats on the north side, picnic tables, lawn and cedar | [Square](PHASE5C_FOUNDERS_SQUARE.md) |
| The large ramp | Missing | It belongs to the **main** entrance: twelve wide steps with a switchback ramp cut through them. Two legs of 22 m at 1 in 23.4 and 1 in 23.5, turning on a level landing | [Library](PHASE5C_LIBRARY_ACCESS.md) |
| Library main entrance | One double door in a blank wall | Level glazed front under the copper-framed window: two revolving doors, a separate automatic door | [Library](PHASE5C_LIBRARY_ACCESS.md) |
| Library rear entrance | A door at ground level | Four steps with a central handrail, a separate ramp with railings, slate wall and louvres | [Library](PHASE5C_LIBRARY_ACCESS.md) |
| Founder's to library on foot | Not a tested route | Nine pairs of places, tested with and without steps, both directions | [Walkways](PHASE5C_WALKWAY_AUDIT.md) |
| Woodland | Trees and paths only | Two foxes, 34 birds of nine kinds with calls, six dog walkers, more people in the woods | [Ecology](PHASE5C_WOODLAND_ECOLOGY.md) |
| Founder's Pond | A plain sheet of water | See-through shallows, pond plants, duckweed, minnow, knee rail, footbridge and cascade | [Ecology](PHASE5C_WOODLAND_ECOLOGY.md) |

**Not complete:** the points where no evidence was found are left out or marked as inferred, and one walking route still runs into the shut leaf of a gate. See [defects](PHASE5C_DEFECTS.md).

## Pictures
All are renders of the model.

**Founder's Square**
![Founder's Square](docs/phase5c-founders-square-before-after.jpg)
**Founder's Building approach**
![Founder's approach](docs/phase5c-founders-approach-before-after.jpg)
**Library main entrance**
![Library main entrance](docs/phase5c-library-main-before-after.jpg)
**Large ramp, steps and the landing at the turn**
![Ramp](docs/phase5c-ramp-before-after.jpg)
**Library rear entrance**
![Library rear entrance](docs/phase5c-library-rear-before-after.jpg)
**Benches and tiered seating**
![Seating](docs/phase5c-seating-before-after.jpg)
**Woodland routes**
![Woodland paths](docs/phase5c-woodland-paths-before-after.jpg)
![Woodland walks and pond-side seating](docs/phase5c-woodland-walks.jpg)
**Founder's Pond**
![Pond](docs/phase5c-pond-before-after.jpg)
![Minnow, bridge, cascade, knee rail](docs/phase5c-pond-life.jpg)
**Foxes, birds and dog walkers** (none existed before; the camera, and some animals, were placed for these pictures)
![Foxes](docs/phase5c-foxes.jpg)
![Birds](docs/phase5c-birds.jpg)
![Dog walkers](docs/phase5c-dog-walkers.jpg)
**The four ways of looking**
![Cameras](docs/phase5c-cameras.jpg)

This line of branches has no walking camera (Phase 5 has one, on its own branch). "On foot" above is the view from eye height.

## Verified, inferred, simulated
| Verified by a source | Inferred | Simulated |
|---|---|---|
| Twelve steps; the ramp's course; no handrail on it; benches on three sides; tiers on the north side; level main entrance with revolving and automatic doors; rear steps and ramp; levels of the square; foxes, heron, kingfisher, goldcrest, egret, peregrine and minnow on or near the campus; dogs on leads | Tread depth and ramp width (from mapped handrails); number of tiers; length of the rear ramp; exact table and bench positions (aerial photograph); line of the knee rail; which pond holds the minnow; robin, blackbird, wood pigeon and blue tit | Where each animal is, its movements and calls; dog breeds; people, clothes and pauses |

Sources: [PHASE5C_EVIDENCE.md](PHASE5C_EVIDENCE.md).

## Regression
| Test | Result |
|---|---|
| Drive There, 117 buildings and back | 117 of 117 both ways |
| Guided tour | 17 of 17 stops, 8.8 minutes |
| Tour and 30 journeys among the traffic | Finished; 30 of 30 |
| Founder's to library, 18 routes, both ways | 16 clear. The two from the north gate pass through its shut leaf ([defect 1](PHASE5C_DEFECTS.md)) |
| Main ramp | 22 m and 22 m; 0.94 m each; 1 in 23.4 and 1 in 23.5; landing 3.9 by 5 m, level |
| Rear ramp | 7.6 m, 0.37 m, 1 in 20.1, 1.9 m wide |
| Staircases | 83 flights, 558 steps, no fault |
| Doors and signs | 131 doors, 104 signs. The same seven doors with something close in front, and the same sign check, as in Phase 5B |
| Walkways | 172 of 182 destinations clear by the strict test; the four height faults of Phase 5B remain |
| Students, 20 minutes | 177 people, 23 seated on the square, nobody inside a wall, table or water |
| Animals, 20 minutes | No fox on a road or near people (nearest 6.4 m), no dog in a solid or in water, no bird through a roof, no fish out of the water |
| Underpass, streets | Both ways; 17 of 17 linked streets |
| Crossroads, 100 minutes | No red light passed. Brief overlaps 5 and 3 in two runs; Phase 5B gave 7 and 8 |
| Shuttle, security cars, tennis, football, American football, Car Park 9 | As before |
| Layouts, 320 to 1180 px | No button off the screen or overlapping |

The full suite ran in Chrome with software rendering. The library, staircase, student, animal and layout tests were run again after the last changes to their parts. "20 minutes" is simulated time.

## Performance
Chrome on the owner's Mac, middle of the frame times in ms, Full / Light, an earlier build of this phase (`a941573`) against 5B:

| Place | 5B | 5C |
|---|---|---|
| Square | 19.2 / 8.9 | 12.0 / 11.3 |
| Library | 17.2 / 8.8 | 12.3 / 10.6 |
| Ramp | 15.7 / 10.3 | 13.5 / 11.1 |
| Founder's Pond | 11.9 / 12.5 | **18.0** / 14.0 |
| Woods | 11.2 / 13.0 | **16.7** / 13.0 |
| Main gate | 9.4 / 12.3 | 12.7 / 11.8 |

The final code (`929346c`) was opened from the hosted address on the same Mac: it loaded, the console showed no messages, and at Full the middle frame took 15.0 ms at the square, 12.5 at the pond, 13.5 in the woods and 9.4 at the main gate. The camera stood in other places than for the table, so the two sets cannot be compared directly.

The readings are noisy (Light sometimes reads slower than Full), so small differences mean nothing. The pond and woods may cost more than before; the readings do not settle it. The animals take under 1 ms of calculation per frame. **No phone, tablet or touchscreen was used**, so nothing is claimed for them.

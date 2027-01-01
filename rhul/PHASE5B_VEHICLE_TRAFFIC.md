# Phase 5B: vehicles and traffic

**All traffic is simulated.** The roads, one-way rules, signals and gates are the modelled ones; the journeys, numbers and hours are invented. No traffic count was found.

## Vehicles
| Kind | Notes |
|---|---|
| Saloon, estate, hatchback, tall estate (SUV) | Four body shapes, 4.0 to 4.7 m long, 14 colours, small differences in size |
| Panel van | 5.1 to 5.7 m long, mostly white |
| Taxi | Estate with a plain roof sign |
| Route 8 bus | One each way; see [the evidence](PHASE5B_EVIDENCE.md) |
| Campus shuttle, three security cars, the visitor's car | Kept as they were |

No maker's badges are drawn.

## Where they go
| Group | Journeys |
|---|---|
| Main road | Twelve ways through the signalled crossroads on Egham Hill, St Jude's Road and Bakeham Lane |
| Streets | Eight routes through South Road, Harvest Road, Armstrong Road, Victoria Street, St Jude's Road, Prune Hill, Bakeham Lane and Simons Walk |
| Campus | In at the main gate, out at Bakeham Lane: past Car Park 12, round Founder's roundabout, along the academic roads, or to The Hub |

## Settings
| Traffic button | Main road | Streets | Campus |
|---|---|---|---|
| Low | 7 | 4 | 3 |
| Normal | 15 | 8 | 6 |
| High | 26 | 15 | 7 |

Phones get about 40% of these. The numbers are for midday; they follow the time of day, with a morning and an evening peak on the main road and very little at night. Phase 5A had 7, 14 and 24 in all.

## Rules they follow
Keep left; stop at red; wait at the stop line; give way at side roads, on right turns and on leaving the campus; do not pull out into a queue; one at a time through the mini-roundabouts and the narrow place on Prune Hill; keep a gap from the vehicle in front; stop for people on crossings and for the visitor's car. If two vehicles still block each other for six seconds, one is let through.

## Route 8 in the model
Both buses keep to the public road, draw in at Royal Holloway College and Chestnut Drive, open the doors for about 12 seconds and go on. They return after about a minute and a half, which is far more often than the real half-hourly service. The bus panel says so and shows where each one is. The shuttle is separate and unchanged.

## Tests
| Test | Result |
|---|---|
| `traffic.js`: 20 minutes at Normal | 184 journeys, no red light passed, no overlap, nobody stuck. Both route 8 buses made every stop |
| `junction.js`: 20 minutes at Low, 60 at Normal, 20 at High | No red light passed. Overlaps: 2 at Low, 0 at Normal, 1 at High, all where the campus road meets Bakeham Lane |
| `fleet.js`: one hour with the shuttle and security cars | Shuttle doors never open while moving; six brief overlaps (each under two seconds of checks), all at the campus exit |
| `player.js`: the visitor's car through all 12 turns at the crossroads | 12 of 12, no red light, no contact |
| `together.js`: the tour and 30 journeys among the traffic | Tour finished in 8.8 minutes; 30 of 30 arrived; two brief touches |
| Cost | About 0.4 ms for each step of the simulation in the test browser |

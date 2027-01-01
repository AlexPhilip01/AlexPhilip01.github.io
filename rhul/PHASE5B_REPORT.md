# Phase 5B: campus connectivity, accuracy and activity

Branch `rhul-phase5b-campus-connectivity`, started from Phase 5A (`88a3433`). `main` was not modified, merged or deployed.

## The two problem areas
| | Before | Now |
|---|---|---|
| **Building over the road** | A copy of a small service building stood 18 m from its real place with its roof over the campus road | The real building stands where the laser survey and aerial photograph show it, set back from the road, with its one-slope tiled roof, rooflight, door, forecourt and yard. A long store beside it, missing until now, was added |
| **Path behind Medicine that stopped at the road** | The path ran up the bank and ended at the railings | It is an underpass: the map and the ground survey show the path passing about 4 m below the road. It works in both directions, on foot and for a car body, and the road runs over it |

![Building](docs/phase5b-building-before-after.jpg)
![Underpass](docs/phase5b-underpass-before-after.jpg)

What the building is used for, and the look of its walls, were not found. The underpass walls, width and lights are assumed. Details: [evidence](PHASE5B_EVIDENCE.md).

## Everything else
| Part | Result | More |
|---|---|---|
| Direction boards | Seven finger posts had blank arms. Each now names real places and points along the real walking route. Seven map boards show their own surroundings. **The real wording is unknown** | [Register](PHASE5B_SIGNAGE_REGISTER.md) |
| Bus route 8 | The real First Bus service, both ways on Egham Hill, stopping at Royal Holloway College and Chestnut Drive. It is not a London bus, so the two red buses are gone. On the map and in the bus panel | [Evidence](PHASE5B_EVIDENCE.md) |
| Bear | Colossus, the carved polar bear, at its mapped place on the woodland path | [Evidence](PHASE5B_EVIDENCE.md) |
| Walkways | 18.4 km checked; 180 of 181 destinations reached on foot | [Audit](PHASE5B_WALKWAY_AUDIT.md) |
| George Eliot | Main entrance and reception, rear doors, 16 house doors. They open the information panel | [Evidence](PHASE5B_EVIDENCE.md) |
| Streets behind the campus | 6.1 km joined; 17 of 25 named streets can be driven to. The other eight have no road link inside the modelled area | [Roads](PHASE5B_ROAD_CONNECTIVITY.md) |
| Students | 149 people round Founder's: sitting, lying, reading, talking, playing, walking, running | [Students](PHASE5B_STUDENT_ACTIVITY.md) |
| Traffic | Six body shapes, three settings, busier at peak hours | [Traffic](PHASE5B_VEHICLE_TRAFFIC.md) |
| Map and search | Entrances, bus stops, route 8, underpass, direction boards, the bear and 25 street names, with the same names as in the scene | |

![Direction boards](docs/phase5b-direction-boards.jpg)
![Route 8](docs/phase5b-bus-8.jpg)
![Bear and walkway](docs/phase5b-bear-walkway.jpg)
![George Eliot](docs/phase5b-george-eliot.jpg)
![Streets](docs/phase5b-streets.jpg)
![Students](docs/phase5b-students.jpg)
![Traffic](docs/phase5b-traffic.jpg)
![Inside the underpass, and the service building](docs/phase5b-underpass-building.jpg)

## Verified, estimated, simulated
| Verified by a source | Estimated or inferred | Simulated |
|---|---|---|
| Places of the service buildings, underpass, bear, bus stops, posts and boards; heights; street lines, names and rules; operator and route of bus 8; George Eliot main and rear doors | Underpass finishes; service building walls; arrows and minutes on the boards; bus sizes; street widths; 18 path links; some house doors | Traffic, bus times, students, games |

## Regression
| Test | Result |
|---|---|
| Drive There, 117 buildings and back to Bakeham Lane | 117 of 117 both ways |
| Guided tour | 17 of 17 stops, 8.8 minutes |
| Road segments and turns | 353 and 508, no failure |
| Gates and one-way points | As before |
| Tour and 30 journeys among the traffic | Finished; 30 of 30 |
| Crossroads, visitor's car | 12 of 12 turns, no red light, no contact |
| Traffic, 100 minutes | No red light passed, 3 brief overlaps |
| Shuttle, one hour | 6 laps, doors never open while moving |
| Tennis, American football, football | As before |
| Staircases | 84 flights, no fault; the statue is in view from 54 to 100% as before |
| Doors and signs | 131 doors, 105 signs; one board fails one check ([defect 15](PHASE5B_DEFECTS.md)) |
| Underpass | Both ways below, both ways above; 3.06 m headroom |
| Street routes | 17 of 17 linked streets, both ways |
| Layouts from 320 to 1180 px | No button off the screen or overlapping |

These ran in Chrome with software rendering. **No phone or tablet was used.** The hosted page was opened on the owner's Mac in Chrome: it loaded without errors, and at Full the middle frame took 11.3 to 13.4 ms at three places, against 10.9 to 12.5 ms for Phase 5A at the same places a minute later.

Open points: [PHASE5B_DEFECTS.md](PHASE5B_DEFECTS.md).

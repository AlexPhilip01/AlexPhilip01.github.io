# Phase 5G: defect register

| Severity | Found or carried over | Corrected | Open |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 13 | 6 | 7 |
| Low | 17 | 8 | 9 |

The major defects of Phase 5F (vehicles without body, buildings overlapping, footways under roads, signs) were checked again and stay corrected.

## Corrected in Phase 5G

| ID | Severity | Defect | Cause | Evidence that it is gone |
|---|---|---|---|---|
| G1 | Medium | Block of Highfield Court 4 m past its roof | Map outline snapped wrongly | [Picture](docs/phase5g-highfield-court.jpg), `accuracy.py` |
| G2 | Medium | Name board of Queen's inside its wall | Its measured place was older than the new outline of 5F | `doors.js`: none hidden |
| G3 | Medium | Walkers through a corner of Windsor | The check of a path left out its last half metre | `students.js`: 0, was 3 |
| G4 | Medium | On a phone, "Goodbye", "Run", the pads and the map's zoom were covered | Panels grown since the layout was made | [Picture](docs/phase5g-phone-before-after.jpg), `interface.py` |
| G5 | Medium | On 761 to 1,060 px the tour's bar covered the panel's close button; the bus panel ran out of the window | The same | `interface.py` |
| G6 | Medium | Distances on orange buttons hard to read, 3.96 to 1 | Tinted text | Now 4.6 to 1 |
| G7 | Low | Marks in the map's legend, 4.17 to 1 | Orange too dark | Above 4.5 |
| G8 | Low | Black saloon with blank plates | Overlooked in 5F | Picture on the Mac |
| G9 | Low | 3D library loaded without a check of its contents | | Integrity value added; the hosted page loads with it |
| G10 | Low | Three copies of a preload list, 17 files missing from it, two files asked for late | Grown by hand | Request list |
| G11 | Low | Six unused names, eight unused imports | | Removed |
| G12 | Low | Old name and text when the page is shared; 106 buildings in the help instead of 119 | Not kept up | Corrected |
| G13 | Low | More triangles than needed on distant balusters | | 6.3 to 5.6 million at the Square |
| G14 | Low | The test of doors reported 90 false faults | It expected the prompts of Phase 5A | 0 now |

## Open

| ID | Severity | Defect | Why it is open |
|---|---|---|---|
| O1 | Medium | A vehicle touches a person, 16 times in 100 minutes; vehicles overlap for some seconds | Several rules meet at the junction. A change here endangers the traffic, which now never stops for good |
| O2 | Medium | 580 m of mapped footway under a road or shared surface | Road widths are unknown |
| O3 | Medium | Footway of 0.3 m at two corners of the service buildings | The same |
| O4 | Medium | 21 façades estimated | No photograph |
| O5 | Medium | Three links at Bourne and a block south of Queen's missing | On no map |
| O6 | Medium | Three walking routes end with a step in height | Door and ground surveys disagree |
| O7 | Medium | Pictures of 60 to 75 ms now and then at the gate and the pond | Graphics card |
| O8 | Low | George Eliot G and a wing of Penrose Court 2.5 to 3 m from the survey | Edge unclear |
| O9 | Low | 31 doors and most name boards at guessed places | No photograph |
| O10 | Low | Blank plates in the traffic | An invented registration may be somebody's |
| O11 | Low | Camera a little inside a wall, 4 of 1,512 views | |
| O12 | Low | A blackbird clips a roof edge | |
| O13 | Low | Two parking bays blocked by a tree or wall | |
| O14 | Low | A bollard and a cycle on the kerb line | |
| O15 | Low | The underpass brushes the car from the east; the way from Founder's north gate brushes the arch | |
| O16 | Low | Small crest file | A larger one is needed from the owner |

## Not defects but not known

The sound has not been heard. No phone, tablet, Safari or Firefox has been tried.

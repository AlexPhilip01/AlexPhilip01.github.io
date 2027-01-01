# Phase 5F: pedestrian access

Checked by `tools/tests/footways.py`, `walkways.js` (walks the routes in the running scene) and `acc.js`.

![Geochronology and the service buildings](docs/phase5f-picture-3.jpg)

## P1. Footways covered by the road (reported, picture 3)

| | |
|---|---|
| Where | Geochronology and the service buildings, and many campus roads |
| Severity | Major |
| Cause | OpenStreetMap has the footways on both sides. The road's width is an estimate, 7 m, and it was laid over them |
| Correction | The road gives way to a mapped footway beside it. Between the service buildings its middle moves 0.5 to 0.9 m so that two lanes and both footways fit. 2.0 km of footway now has a tarmac surface, kerb and edging of its own |
| Evidence | Mapped ways 611 and 755, among others. No route was made up |
| Result | Mapped footway under a carriageway: **1,587 m before, 580 m after**, of 17.8 km |

**What is left of the 580 m:** cycleways at the A30 junction, car park aprons and paved areas shared with vehicles; 82 m of footway near (228, 152), behind Gowar Hall, is the longest on the campus.

## Other obstructions

| ID | What | Severity | State |
|---|---|---|---|
| P2 | 64 bollards and a lamp stood on the road side of the kerb or in the middle of a footway | Medium | Corrected; one bollard near (−151, −128) still stands at the kerb line |
| P3 | A flower bed lay over the footway in front of Queen's Building | Medium | Corrected |
| P4 | A tree stood in the footway near (−126, −147) | Minor | Corrected |
| P5 | Double yellow lines crossed the mouths of side roads | Minor | Corrected. They follow a kerb or are gone: 281 to 181 m |
| P6 | Six bins and a map board at or over the kerb, or in a wall | Minor | Corrected |
| P7 | The new wall of Wolfson cut its step-free way in | Medium | Found and corrected before release |
| P8 | The footway narrows to about 0.3 m at two corners of the service buildings | Medium | **Not corrected.** The gap between the walls is surveyed; the road's true width there is not known |

## Access without steps

**No route here is said to be suitable for a wheelchair.** Widths have not been surveyed, and 164 stretches of path are steeper than 1 in 12 in the ground model.

| | Before | After |
|---|---|---|
| Destinations joined to the walking network | 182 of 183 | 182 of 183 |
| Joined without steps | 173 | 173 |

The one not joined is Bourne Annexe, whose door is not known. In the mapped network these are reached only with steps: Bedford (second entrance), McCrea (both wings), Munro Fox and Munro Fox Lab, The Hub (north), three doors of Runnymede 1. The AccessAble guide calls the wing entrances of McCrea step-free, so a path there is missing from the map or wrongly marked. It was not invented.

Kerbs have no modelled dropped sections except the tactile paving at crossings.

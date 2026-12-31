# Phase 5F: evidence

## Pictures

| Picture sent | Before and after |
|---|---|
| 1, vehicles at night | [traffic](docs/phase5f-vehicles-traffic-before-after.jpg), [every vehicle to drive, six views](docs/phase5f-vehicles-own.jpg) |
| 2, buildings at Queen's | [picture](docs/phase5f-picture-2.jpg) |
| 3, footway at Geochronology | [picture](docs/phase5f-picture-3.jpg) |
| 4, signs at the Students' Union | [picture](docs/phase5f-picture-4.jpg) |
| 5, sign in McCrea's wall | [picture](docs/phase5f-picture-5.jpg) |

These are pictures of the running application, taken from the same places as the five sent, in a software-drawn Chrome. The view of picture 1 cannot be repeated exactly, because the traffic moves. The same five corrections were also looked at on the hosted page on the owner's Mac.

## Sources

| Source | Used for | Status |
|---|---|---|
| National laser survey, 2023 (Environment Agency) | Edges of roofs, ground levels | Measured |
| OpenStreetMap, 2026 | Footways, roads, fences, mapped signs, crossings | Mapped by volunteers |
| Royal Holloway campus map, 2026 | Names, car park numbers, outlines | Published by the university |
| AccessAble guides | Doors, steps, ramps | Published survey |
| Traffic Signs Regulations and General Directions 2016; "Know Your Traffic Signs" | Faces of the signs | Law and official guide |

## Estimated, not known

- Widths of campus roads, and so the exact width of the footways beside them. The footways are drawn about 1.7 m wide where there is room.
- The shift of 0.5 to 0.9 m of the road between the service buildings, and of 0.75 m of the one-way road past the tennis courts. Both put the road in the middle of a gap between surveyed or mapped edges.
- Places of car park signs, bollards and the warning signs before crossings.

## Tests to repeat

In `tools/tests/`: `vehicles.js`, `signs.js` (in the page), `overlaps.py`, `footways.py` (on the data). New in this phase.

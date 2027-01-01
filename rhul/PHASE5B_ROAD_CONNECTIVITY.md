# Phase 5B: roads round the campus

Lines, names, one-way rules and access restrictions come from OpenStreetMap, heights from the 2022 ground survey. Widths are usual ones for the kind of road unless the map gives one. Kerbs are drawn along every street.

## What was wrong
The streets behind the campus were drawn as plain strips that no vehicle could use, and South Road, Egham Hill, Bakeham Lane and Prune Hill stopped at the edge of the campus map.
The houses beside them were also **black**: a merging step added in Phase 5 dropped their colours, and I had not noticed. Both are fixed.

## Now
- 6.1 km of public street joined the driven network, as far as the fine survey reaches (about 250 m beyond the campus).
- Every street has its name on the map and in the search, with *Drive there*.
- Traffic uses the streets, gives way where a side road meets a through road, and keeps left.

| Street | Length modelled | Width | One way in part | Reached from the campus | Added in 5B |
|---|---|---|---|---|---|
| Albert Road | 220 m | 6.0 m | no | yes | yes |
| Alexandra Court | 61 m | 6.0 m | no | yes | yes |
| Alexandra Road | 275 m | 6.0 m | no | yes | yes |
| Armstrong Road | 247 m | 6.0 m | no | yes | yes |
| Bakeham Lane | 492 m | 6.0 to 8.0 m | no | yes | extended or unchanged |
| Chestnut Drive | 68 m | 7.0 m | no | yes | extended or unchanged |
| Egham Hill | 1119 m | 8.0 to 9.5 m | yes | yes | extended or unchanged |
| Greenacre Court | 52 m | 6.0 m | no | yes | yes |
| Harvest Road | 571 m | 5.5 to 6.0 m | yes | yes | yes |
| London Road | 233 m | 8.0 to 10.0 m | yes | yes | extended or unchanged |
| Lynwood Avenue | 191 m | 6.0 m | no | no, see below | yes |
| Moore Grove Crescent | 246 m | 6.0 m | no | no, see below | yes |
| Nightingale Shott | 53 m | 6.0 m | no | no, see below | yes |
| Nobles Way | 281 m | 6.0 m | no | no, see below | yes |
| Prune Hill | 969 m | 4.5 to 7.0 m | yes | yes | yes |
| Ripley Avenue | 244 m | 6.0 m | no | no, see below | yes |
| Simons Walk | 436 m | 6.0 m | no | yes | yes |
| South Road | 368 m | 6.5 m | no | yes | extended or unchanged |
| Spring Avenue | 284 m | 6.0 m | no | no, see below | yes |
| Spring Rise | 757 m | 4.9 m | no | no, see below | yes |
| St Jude's Road | 253 m | 8.0 to 10.0 m | yes | yes | yes |
| St. Cuthbert's Close | 172 m | 5.0 m | no | yes | yes |
| The Crescent | 424 m | 4.7 m | no | no, see below | yes |
| Victoria Mews | 49 m | 6.0 m | no | yes | yes |
| Victoria Street | 326 m | 7.0 m | no | yes | yes |

## Not joined, and why
- **Spring Rise and seven streets beside it** (Lynwood Avenue, Moore Grove Crescent, Nightingale Shott, Nobles Way, Ripley Avenue, Spring Avenue, The Crescent). Their only road link leaves the modelled area. From the campus there is a path for walkers at Spring Rise Gate, not a road. *Drive there* stops at the nearest point the car can reach. No link was invented.
- **Private roads** (Camellia Mews, Danehurst Close, Furzedown Close, the end of Chestnut Drive) and driveways: drawn, not driven.
- Streets end at the edge of the survey. Vehicles appear and leave there.

## Tests (`tools/tests/streets.js`, `drv.js`, `gates.js`)
| Test | Result |
|---|---|
| Main gate to each of the 25 named streets | 17 reached; the other 8 are the separate streets above, where the car stops 176 to 348 m short |
| Each reached street back to the main gate | 17 of 17 |
| Street to street, in turn | 17 of 17, 39 km driven, no contact, never the wrong way |
| Every segment of the driven network in each legal direction, and every legal turn | 353 segments and 508 turns, no failure |
| Main gate to all 117 buildings and out to Bakeham Lane | 117 of 117 both ways |
| Gates and no-entry points | All as before |

## The campus boundary
Unchanged. The main gate is still entry only, Bakeham Lane is still the way out, and Piggery Gate, the Estates gate and the pitches gate are still shut to cars.

## One change to a campus road
The service road beside the two buildings of the first screenshot (way 636) clipped the corner of one of them. Its line now runs midway between the two surveyed outlines, up to 4 m from the mapped line.

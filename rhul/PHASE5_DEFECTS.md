# Phase 5 defect register

## Resolved

| Defect | Cause | Fix and check |
|---|---|---|
| Two contacts between the visitor's self-driving car and other vehicles (Phase 4E) | It drove in the middle of the road | It keeps left on two-way roads. None in the same test |
| The shuttle could wait for ever behind a parked car (Phase 4E) | Nothing moved the car | A warning, then the car is parked off the route. Tested in three places |
| Walkers crossed roads anywhere and could be driven through | The first walkers had no map of paths | Replaced by people who use mapped paths and crossings, and are solid |
| Graphics memory grew with every change of hour | Reflection images were not released | Released. Level over 30 minutes |
| Departments placed in the wrong building in one panel | An older source | Follows the June 2026 map |
| First Phase 5 trees doubled the drawing work | Too much detail far away | Four levels of detail |
| The bus was pink | A colour set too light | Red |

## Open

| Defect | Effect | Status |
|---|---|---|
| Full graphics slower than Phase 4E by 1.4 to 3.1 ms a frame | Slower devices step down by themselves | Accepted; choose Light or Low |
| Self-driving from Car Park 9 to the exit brushes the edge of the narrow road by car park 12 | 11 brief contacts with an edge that is not a building; the car arrives | Open since Phase 4D |
| Five of 117 ways out need one recovery move near Bakeham Lane | A pause of a few seconds | Open since an earlier phase |
| People's paths touch a wall edge or a road edge, each in 0.12% of positions | Barely visible | Open |
| 58.75 m of 15.3 km of mapped paths have something solid on them | Mostly posts and trees | Open since an earlier phase |
| American football players crowd closely in play | Limbs can overlap in a tackle | Open since Phase 4E |
| On a phone held sideways, an open right-hand panel covers two driving buttons | Close the panel to drive | Accepted |
| Lit windows are plain glowing panes with no rooms behind | Visible close up at night | Open |
| Leaf sprays hang in clumps on some trees | Visible close up | Open |

## Unresolved

Senate House, licensed photographs, Safari and physical phones or tablets: see the [report](PHASE5_REPORT.md).

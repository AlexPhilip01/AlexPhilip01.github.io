# Phase 5A: performance

Measured in Chrome on the owner's MacBook (Apple M4 Pro), window 1728 x 906 at 2x. Each figure is the median of 24 frames, waiting for the graphics card to finish each one. **No phone or tablet was measured, and nothing here says anything about mobile speed.**

## Frame time, milliseconds
| View | 4E `8aed48b` | 5A Full | 5A Light | 5A Off |
|---|---|---|---|---|
| Main gate | 12.4 | 13.8 | 13.3 | 14.0 |
| Founder's Square | 12.7 | 18.9 | 13.3 | 14.2 |
| Academic quarter | 11.1 | 12.1 | 11.4 | 11.9 |
| Tennis courts | 10.7 | 12.0 | 11.4 | 12.2 |
| The Hub | 12.3 | 12.9 | 12.4 | 13.1 |
| From above | 15.7 | 16.1 | 15.7 | 17.3 |

**Which build:** the 5A figures are from commit `6d90dd1`, before the last changes. The Mac could not be reached afterwards, so **the final commit has not been timed on it**. The changes since then draw the façade reflection every other frame, shorten its range and leave small ornament out of it. That was done because of the Founder's Square figure, where the reflection added about 6 ms; the improvement has not been measured. Everything else since is small.

60 frames a second needs 16.7 ms. In that build Full held it in five of the six views and missed it in Founder's Square while the Davison Building's glass was reflecting; Light held it in all six. The page still steps down by itself when frames stay slow. The 4E figures were taken earlier, not in the same sitting. The first pass after loading was about twice as slow in every view and was not used; the machine's speed varies.

Loading from a warm cache: about 2.4 s to the page's load event.

## Draw calls and triangles
Counted on the final code and on 4E in the same way (thousands of triangles in brackets).

| View | 4E Full | 5A Full | 5A Light |
|---|---|---|---|
| Main gate | 786 (5,018) | 812 (5,478) | 808 (5,478) |
| Founder's Square | 780 (5,721) | 1,139 (7,595) | 770 (6,055) |
| Davison glass, close | 723 (5,514) | 1,048 (6,357) | 715 (4,836) |
| Academic quarter | 582 (4,881) | 655 (4,800) | 651 (4,800) |
| Tennis courts | 618 (4,934) | 608 (5,158) | 604 (5,158) |
| The Hub | 580 (5,510) | 626 (5,356) | 622 (5,356) |
| From above | 848 (4,934) | 777 (4,211) | 773 (4,211) |

The higher figures in two Full views include the reflection, drawn every other frame.

**Instancing did not lower the total number of draw calls**; it kept them about level while 21,423 parts were added. In Founder's Square, 49,047 copies are drawn from 383 instanced meshes; one by one they would take 49,047 calls. Across the campus the instanced total rose from 72,191 copies in 778 meshes to 121,356 in 1,310, which includes about 27,800 extra tree parts for the extra level of detail brought over from Phase 5.

## Settings
| | Relief | Reflections | Shafts, mist | Contact shading | Bloom, colour |
|---|---|---|---|---|---|
| Full | yes | ponds, façades | yes | yes | yes |
| Light | - | - | - | - | yes |
| Off | - | - | - | - | - |

Doors, signs, façade parts and surface maps are present in all three.

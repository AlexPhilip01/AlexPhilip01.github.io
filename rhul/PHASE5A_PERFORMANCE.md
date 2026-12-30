# Phase 5A: performance

Measured in Chrome on the owner's MacBook (Apple M4 Pro), window 1728 x 906 at 2x, waiting for the graphics card to finish each frame. **No phone or tablet was measured, and nothing here says anything about mobile speed.**

## Staircases and statue build, `cc44402`, 30 December 2026
The Mac switched between two speeds, about two times apart, during this sitting, for reasons outside the page: 4E did the same. Comparing single passes would therefore mislead. Two results are given.

**A. Settings against each other.** Full, Light and Off were drawn in turn, a few frames at a time, so that all three met the same conditions. Median of 60 frames, milliseconds. These were mostly taken at the slow speed, so only the differences matter.

| View | Full | Light | Off |
|---|---|---|---|
| Main gate | 24.9 | 24.1 | 25.1 |
| Founder's Square | 29.3 | 23.0 | 24.2 |
| Davison glass, close | 25.2 | 22.5 | 24.0 |
| Academic quarter | 21.9 | 22.9 | 21.2 |
| Tennis courts | 21.0 | 22.1 | 21.5 |
| The Hub | 22.9 | 22.2 | 21.8 |
| From above | 33.7 | 33.5 | 35.9 |
| Statue through the arch | 23.6 | 24.2 | 24.4 |
| Statue in the quadrangle | 23.2 | 23.9 | 23.3 |

Full costs about the same as Light except where a large glass front reflects: about 6 ms more in Founder's Square.

**B. Against Phase 4E, at the fast speed.** One pass each, median of 24 frames, milliseconds.

| View | 4E Full | 5A Light | 5A Full |
|---|---|---|---|
| Main gate | 12.1 | 13.3 | - |
| Founder's Square | 11.5 | 13.0 | - |
| Davison glass, close | 11.7 | 13.0 | - |
| Academic quarter | 10.0 | 10.9 | - |
| Tennis courts | 10.1 | 11.7 | - |
| The Hub | 10.9 | 11.8 | 12.3 |
| From above | 16.8 | 19.0 | 19.6 |
| Statue through the arch | 10.5 | 11.7 | 12.5 |
| Statue in the quadrangle | 9.9 | 11.9 | 12.3 |

"-": the Mac was at its slow speed when that view was drawn. 60 frames a second needs 16.7 ms: at the fast speed Light held it in every view except from high above. **At the slow speed neither 5A nor 4E holds 60 in any view.** The page lowers its own settings when frames stay slow. After this build a few doors, some paving and one shortened flight changed; that was not timed again.

An earlier 5A build (`6d90dd1`), timed at the fast speed, gave Full 13.8, 18.9, 12.1, 12.0, 12.9 and 16.1 ms for the gate, square, academic quarter, tennis, Hub and view from above.

## Draw calls and triangles
Thousands of triangles in brackets. "5A" includes the staircases and statue.

| View | 4E Full | 5A Full before this work | 5A Full | 5A Light |
|---|---|---|---|---|
| Main gate | 786 (5,018) | 812 (5,478) | 829 (5,934) | 825 (5,934) |
| Founder's Square | 780 (5,721) | 1,139 (7,595) | 1,161 (8,146) | 787 (6,508) |
| Davison glass, close | 723 (5,514) | 1,048 (6,357) | 1,071 (6,922) | 729 (5,174) |
| Academic quarter | 582 (4,881) | 655 (4,800) | 660 (5,001) | 656 (5,001) |
| Tennis courts | 618 (4,934) | 608 (5,158) | 613 (5,361) | 609 (5,361) |
| The Hub | 580 (5,510) | 626 (5,356) | 628 (5,540) | 624 (5,540) |
| From above | 848 (4,934) | 777 (4,211) | 795 (4,666) | 791 (4,666) |

The higher Full figures in two views include the reflection, drawn every other frame. All 1,985 rail and post pieces of the staircases are one instanced mesh; treads, walls and landings are one mesh per material.

**Instancing did not lower the total number of draw calls**; it kept them about level while many thousands of parts were added. In Founder's Square 51,449 copies are drawn from 383 instanced meshes.

## Settings
| | Relief | Reflections | Shafts, mist | Contact shading | Bloom, colour |
|---|---|---|---|---|---|
| Full | yes | ponds, façades | yes | yes | yes |
| Light | - | - | - | - | yes |
| Off | - | - | - | - | - |

Doors, signs, staircases, the statue, façade parts and surface maps are present in all three.

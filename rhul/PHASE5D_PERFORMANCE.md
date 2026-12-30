# Phase 5D: performance

All figures are measurements unless marked as an estimate. Hosted pages, Chrome on the owner's MacBook (Apple M4 Pro), window 1728 x 962 at double density, 30 December 2026. "Before" is Phase 5C (`b5ecd36`), "after" is `a3989b3`. **No phone, tablet or touchscreen was measured, and nothing here says anything about mobile speed.**

## Time to draw one frame, Full
Milliseconds, middle of 40 frames / slowest one in twenty. The page waits for the graphics card after every frame, so these are longer than in ordinary use and good only for comparison. The two pages were timed one after the other.

| View | Before, day | After, day | Before, night | After, night |
|---|---|---|---|---|
| Main gate | 24.8 / 35 | **14.8 / 31.6** | 32 | **29.1** |
| Founder's Square | 37.3 / 50.9 | **29.5 / 43.6** | 40.1 | **31.1** |
| Founder's Building | 37.3 / 49.9 | **32.6 / 42.7** | 40.6 | **33.2** |
| Library | 34.3 / 52.1 | **30 / 40** | 38.8 | **31** |
| Woodland | 45 / 57.1 | **40.8 / 50.9** | 45.4 | **41.1** |
| Founder's Pond | 49 / 61.7 | **46.6 / 60.3** | 50.9 | **47.3** |
| Campus road behind the library | 26.2 / 44.2 | **22.8 / 31.4** | 27.4 | **22.8** |
| From above | 34.2 / 39.3 | **32.3 / 40.1** | not reached | **32.7** |

After is quicker in all eight day views. The Mac's speed varied during the sitting: in an earlier pair of runs, before the shadow map was changed to every other frame, the woodland took 43.6 after against 39.3 before. Treat differences under about 5 ms as level.

## Draw calls and triangles, Full, day
| View | Draw calls before | after | Million triangles before | after |
|---|---|---|---|---|
| Main gate | 947 | **596** | 6.6 | **4.7** |
| Founder's Square | 978 | **793** | 5.9 | **4.9** |
| Founder's Building | 1,070 | **857** | 6.8 | **5.6** |
| Library | 993 | **780** | 6.4 | **4.9** |
| Woodland | 1,372 | **1,126** | 9.7 | **9.7** |
| Founder's Pond | 1,652 | **1,291** | 9.9 | **10.1** |
| Campus road behind the library | 837 | **656** | 6.4 | **4.7** |
| From above | 1,085 | **857** | 5.9 | **5.8** |

Counts include shadows and reflections and are of the last frame drawn, which may or may not have included a shadow or glass update. The lower counts "after" partly come from that.

## Light and Off
| View | Light before | Light after | Off before | Off after |
|---|---|---|---|---|
| Main gate | 29.1 | **26** | 30.3 | **26.8** |
| Founder's Square | 28.8 | **29.6** | 28 | **24.1** |
| Founder's Building | 32.5 | **28.9** | 31.5 | **27.5** |
| Library | 29.7 | **28.7** | 28.2 | **24.1** |
| Woodland | 30.8 | **29.6** | 31.2 | **28.2** |
| Founder's Pond | 33.5 | **33.3** | 35.6 | **30.1** |
| Campus road behind the library | 25.6 | **21.7** | 25.5 | **21.3** |
| From above | 33.7 | **31.4** | 34.6 | **31.9** |

## In ordinary use
Frames per second over 240 frames with the camera circling at 32 m, the whole campus running, Full. The page had lowered its own resolution from 2.0 to 1.6.

| Place | Average | Slowest 1% | Longest frame |
|---|---|---|---|
| Founder's Square | 53.5 | 29.7 | 38 ms |
| Founder's Pond | 51.1 | 32.7 | 34 ms |
| Woodland | 46.2 | 16.7 | **148 ms**, once |
| Founder's Building | 65.3 | 38.3 | 27 ms |

Phase 5C at the same places gave 53.6, 58.3, 62.8 and 58.2, but it **had switched itself down to Light** by then, so the two rows are not alike.

## Loading
| | Before | After |
|---|---|---|
| First load of a new address | not timed today | 13.5 s and 11.8 s |
| Repeat load | 7.0 s and 9.6 s | 7.1 s |

## Memory
| | Before | After |
|---|---|---|
| Textures in the scene | 561, about 548 MB (estimate from their sizes) | 561, about 600 MB (same method) |
| JavaScript memory after use | 912 MB | 753 MB |
| JavaScript memory right after loading | not read | 1,753 MB, before the browser cleared up |
| Same, in a test browser at Founder's Square | 317 MB | 537 MB |

The readings depend on when the browser clears up, so they do not show which version needs more. The larger sun shadow map in Full adds about 128 MB (estimate).

## Instancing
Counted at Founder's Square.

| | Before | After |
|---|---|---|
| Instanced meshes in the scene | 1,375 | **527** |
| Of these, for trees and in use | 584 | **57** |
| Copies drawn from instanced meshes | 51,640 | 52,171 |
| Trees | 15,427 | 15,427, and 712 bushes |

## Cost of single effects
Earlier measurements of each effect are in [Phase 5A](PHASE5A_PERFORMANCE.md). From the tables here, Full costs about 13 ms more than Light at the pond and 11 ms in the woods, mostly for the larger reflection and shadow map, and under 4 ms elsewhere. Reflections were not timed alone in this phase.

## Changing the time of day
Seven changes in a row: each took about three seconds. The longest frame was 33 to 45 ms, except in the first change, 756 ms, started as soon as the page had loaded.

The test is `tools/tests/perf.js`.

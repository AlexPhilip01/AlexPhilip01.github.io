# Phase 5D: performance

All figures are measurements unless marked as an estimate. Hosted pages in Chrome on the owner's MacBook (Apple M4 Pro), night of 30 to 31 December 2026. "Before" is the end of Phase 5C (`b5ecd36`), "after" is `d6ed69c`; later commits change no picture or simulation code. The people, vehicles, animals and roads of the third round have their own section at the end. **No phone, tablet or touchscreen was measured, and nothing here says anything about mobile speed.**

## In short
- **Built-up areas draw 4 to 12% faster than before. The woods, the pond, the sports grounds and the view from above are 5 to 8% slower.**
- **In ordinary use this version runs at 47 to 82 frames a second, Phase 5C at 54 to 85.** The better picture costs up to about 10 frames a second at the places tested, and about 15 while driving.
- Fewer draw calls at every place; triangles fewer everywhere but the overview, where they are level.

## Correction to the first report of this phase
The first version of this page said that every view had become quicker, for example the gate from 24.8 to 14.8 ms. **That comparison was not sound.** The Mac's graphics chip changes its clock speed, which alone doubles the time of a frame, and the window did not always have the same size. The test (`tools/tests/perf.js`) now draws a fixed picture of 2560 x 1440 pixels, goes round all views three times and keeps the fastest round of each. The figures below replace the old ones.

## Time to draw one frame
Milliseconds, average of the fastest round. The page waits for the graphics card after each frame, so these are good for comparison and not a frame rate.

| View | Full, day: before | after | Full, night: before | after | Light: before | after | Off: before | after |
|---|---|---|---|---|---|---|---|---|
| Main gate | 12.9 | **12.4** | 12.8 | **12.4** | 12.5 | **11.8** | 13.3 | **12.7** |
| Founder's Square | 14.4 | **13.5** | 14.4 | **13.4** | 11.1 | **10.0** | 11.4 | **10.4** |
| Founder's Building | 15.5 | **14.5** | 15.5 | **14.7** | 12.6 | **11.5** | 13.1 | **11.6** |
| Library | 14.7 | **13.7** | 14.7 | **13.5** | 11.4 | **10.0** | 11.7 | **10.3** |
| Woodland | **17.4** | 18.4 | **17.4** | 18.0 | **13.9** | 15.3 | 14.7 | **13.7** |
| Founder's Pond | **18.6** | 20.1 | **18.5** | 19.7 | **14.9** | 16.8 | 16.0 | **15.4** |
| Sports Centre | **12.3** | 13.1 | **12.2** | 13.2 | **12.0** | 12.5 | **12.7** | 13.9 |
| Campus road (driving view) | 11.4 | **10.0** | 11.5 | **10.1** | 10.9 | **9.4** | 11.2 | **9.7** |
| From above | **15.1** | 15.8 | **15.1** | 16.1 | **14.8** | 15.3 | **15.9** | 17.1 |

## Draw calls and triangles, Full, day
Of the most expensive frame, the one that renews shadows and reflections.

| View | Draw calls: before | after | Million triangles: before | after |
|---|---|---|---|---|
| Main gate | 939 | **821** | 6.7 | **5.6** |
| Founder's Square | 1,437 | **1,024** | 8.3 | **6.5** |
| Founder's Building | 1,431 | **1,022** | 9.0 | **7.0** |
| Library | 1,545 | **1,067** | 8.8 | **6.6** |
| Woodland | 1,305 | **1,016** | 9.7 | **8.0** |
| Founder's Pond | 1,485 | **1,184** | 9.9 | **8.3** |
| Sports Centre | 873 | **839** | 4.3 | **4.0** |
| Campus road | 819 | **707** | 6.4 | **4.7** |
| From above | 996 | **897** | 5.9 | 5.8 |

## Frame rate in ordinary use
The page as a visitor has it: Full, double density (3456 x 1812 pixels), people and traffic running, 3.5 seconds at each place, then 25 seconds of the automatic tour from the main gate. Neither version lowered its resolution or effects. After: two runs, which agreed within 4 frames a second; the second is shown. Test: `tools/tests/fps.js`.

| Place | Average: before | after | Slowest 1%: before | after | Longest frame: before | after |
|---|---|---|---|---|---|---|
| Main gate | 67 | 60 | 53 | 40 | 21 ms | 25 ms |
| Founder's Square | 84 | 81 | 60 | 60 | 17 ms | 17 ms |
| Founder's Building | 76 | 79 | 33 | 60 | 33 ms | 17 ms |
| Library | 82 | 82 | 45 | 60 | 25 ms | 17 ms |
| Woodland | 54 | 47 | 37 | 30 | 29 ms | 33 ms |
| Founder's Pond | 54 | 49 | 40 | 30 | 25 ms | 33 ms |
| Sports Centre | 85 | 80 | 60 | 60 | 17 ms | 17 ms |
| Main gate, night | 68 | 60 | 60 | 40 | 17 ms | 25 ms |
| Founder's Square, night | 85 | 75 | 48 | 51 | 21 ms | 25 ms |
| Founder's Building, night | 76 | 78 | 40 | 60 | 25 ms | 17 ms |
| Library, night | 82 | 80 | 55 | 60 | 21 ms | 17 ms |
| Woodland, night | 54 | 47 | 40 | 34 | 25 ms | 33 ms |
| Founder's Pond, night | 54 | 49 | 40 | 40 | 25 ms | 25 ms |
| Sports Centre, night | 85 | 80 | 60 | 60 | 17 ms | 17 ms |
| **Driving (tour)** | 87 | 72 | 54 | 42 | 42 ms | 30 ms |

In the first of the two runs one frame in the woods took 58 ms.

## What each effect costs, Full, day
Milliseconds saved when one effect is switched off, timed in turn with the full picture. Differences under about 0.3 ms are within the scatter.

| View | Whole frame | Reflections | Light shafts | Contact shading | Glow | All post-processing |
|---|---|---|---|---|---|---|
| Founder's Square | 13.4 | **2.8** | under 0.3 | under 0.3 | under 0.3 | **0.7** |
| Library | 13.7 | **3.1** | under 0.3 | under 0.3 | under 0.3 | **0.8** |
| Woodland | 18.6 | **3.6** | under 0.3 | 0.6 | under 0.3 | **1.1** |
| Founder's Pond | 20.2 | **3.9** | under 0.3 | 0.4 | under 0.3 | **1.0** |
| Sports Centre | 13.4 | 0 | under 0.3 | 0.3 | 0.3 | **0.7** |

Reflections at the pond took 7.6 to 8.2 ms until they were changed to every other frame.

## Changing the time of day
The first change after loading, afternoon to golden hour: longest frame **29 ms**; it was 756 ms in the first delivery of this phase. The next three changes: 25 to 35 ms.

## Loading
Time until the page is ready. It depends strongly on the speed the Mac is running at.

| | Before | After |
|---|---|---|
| Repeat load, Mac at full speed | 3.7 s | 3.8 s |
| First load of a new address, Mac at full speed | not measured | 6.6 s, of which 2.1 s for the first files |
| First load, Mac slowed down | not measured | 14.6 s |
| Repeat load, Mac slowed down | 11.4 s | 9.5 s |

All traffic routes are now worked out while loading (about 0.5 s) instead of during the visit.

## Memory
| | Before | After |
|---|---|---|
| Geometries on the graphics card | 1,308 to 1,356 | **1,060** |
| Textures on the graphics card | 653 | 659 |
| Texture memory (estimate from their sizes) | about 548 MB | about 600 MB |
| JavaScript memory after a test run | 264 to 295 MB | 409 to 783 MB |

The JavaScript readings depend on when the browser clears up, but this version probably uses more. The larger sun shadow map in Full adds about 128 MB (estimate).

## Instancing
Counted at Founder's Square.

| | Before | After |
|---|---|---|
| Instanced meshes in the scene | 1,375 | **527** |
| Of these, for trees and in use | 584 | **57** |
| Copies drawn from instanced meshes | 51,640 | 52,171 |
| Trees | 15,427 | 15,427, and 712 bushes |

## Third round: people, vehicles, roads and wildlife
Same test and picture size, `d739f53`, fastest round, Full, milliseconds. "Second round" is the version above.

| View | Second round, day | Third round, day | Night | Thousand triangles, day: second | third |
|---|---|---|---|---|---|
| Main gate | 12.4 | 12.5 | 12.3 | 5,555 | 5,325 |
| Founder's Square | 13.5 | 13.3 | 13.3 | 6,525 | 6,362 |
| Founder's Building | 14.5 | 14.5 | 14.6 | 6,970 | 6,672 |
| Library | 13.7 | 13.4 | 13.6 | 6,640 | 6,451 |
| Woodland | 18.4 | 18.1 | 17.9 | 8,007 | 7,087 |
| Founder's Pond | 20.1 | 20.1 | 19.7 | 8,317 | 7,664 |
| Sports Centre | 13.1 | 12.8 | 12.8 | 4,003 | 3,320 |
| Campus road | 10.0 | 9.5 | 9.6 | 4,678 | 4,007 |
| From above | 15.8 | 15.7 | 15.8 | 5,801 | 5,515 |

**Drawing time is the same within the scatter.** Levels of detail pay for the better models.

Work outside drawing rose a little: at the main gate the page's own script took 17.6 ms a frame against 15.7 ms before, both measured while the Mac ran slowly. Distant traffic was then merged into fewer pieces and distant people are moved less often; after that it was 12.9 ms, with the Mac in a faster state, so the two cannot be compared exactly.

**Ordinary use could not be measured in the Mac's fast state.** One pair of runs, one after the other while the Mac ran slowly:

| Place | Second round | Third round |
|---|---|---|
| Main gate | 47 (Full) | 45 (Full) |
| Founder's Square | 41 (Full) | 46 (Light) |
| Founder's Building | 49 (Light) | 46 (Light) |
| Library | 53 (Off) | 51 (Off) |
| Woodland | 62 (Off) | 60 (Off) |
| Founder's Pond | 56 (Off) | 55 (Off) |
| Sports Centre | 59 (Off) | 53 (Off) |
| Driving | 58 (Off) | 60 (Off) |

In that state **both versions lowered their own quality**, so the Mac does not hold Full at double density when it is slowed down. A frame of 121 ms at the sports ground, seen once, came from shapes sent to the graphics card on first sight; they are now prepared while loading. This last change was not timed again, because the Mac's display was asleep.

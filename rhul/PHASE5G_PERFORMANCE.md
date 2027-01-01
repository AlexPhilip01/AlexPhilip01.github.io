# Phase 5G: performance

**Computer:** MacBook with Apple M4 Pro (14 threads), on battery at 45 to 48%. Chrome 158, macOS, window 1728 × 962, pixel ratio 2. Hosted page. Test: `tools/tests/bench.js`.

## Frames per second, by effects

Average, and in brackets the slowest 1%. Commit `fd778f9`.

| Place | Full, day | Light, day | Off, day | Full, night |
|---|---|---|---|---|
| Main Gate | 46 (15) | 61 (29) | 72 (59) | 49 (40) |
| Founder's Square | 56 (40) | 73 (60) | 89 (60) | 53 (25) |
| Founder's Building | 54 (34) | 73 (14) | 86 (60) | 53 (40) |
| Library | 55 (40) | 72 (60) | 89 (60) | 50 (40) |
| Pond | 47 (15) | 53 (30) | 65 (27) | 46 (15) |
| Woodland | 54 (34) | 52 (40) | 60 (60) | 49 (40) |
| Sports Centre | 79 (32) | 73 (60) | 83 (60) | 70 (60) |
| Gowar | 72 (60) | 73 (60) | 84 (60) | not read |
| Academic quarter | 64 (40) | 81 (29) | 102 (60) | not read |
| The Hub | 60 (40) | 70 (48) | 85 (34) | not read |

All three modes work and differ as they should. The page also lowers its own resolution when it falls behind; it stood between 1.4 and 2.0.

**Not measured:** driving and walking after this phase, and three places at night. The Mac went off line before the results were read. In Phase 5F driving gave 51 fps, with one pause of 483 ms.

## What was made lighter

| | Before, `3081c94` | After, `fd778f9` |
|---|---|---|
| Triangles in a picture, Founder's Square | 6.3 million | 5.6 million |
| Library | 6.2 million | 5.3 million |
| Woodland | 5.4 million | 4.4 million |
| Pieces drawn (draw calls), Square | 832 | 814 |
| Frames per second, Square | 53 | 56 |
| Main Gate | 47 | 46 |

The saving is 3,800 stone balusters on Founder's Building: beyond 75 m they are drawn with a quarter of the triangles. No effect was removed. The gain in speed is small, and part of it is scatter.

**Where the time goes:** at the Square the program needs 5.4 ms of each picture, the graphics card the rest. The heaviest parts are Founder's Building, people within 13 m, trees and the shadows.

## Loading

| | Until the campus shows |
|---|---|
| `3081c94` | 27.4 s, of which 7 s waiting for the 3D library |
| `fd778f9` | 5.9 s |

**These two must not be compared.** Minutes apart, every step of the same work ran four times faster, so the Mac had changed its power state. Phase 5E and 5F measured 8 to 21 s. What did change: 17 program files, the bear's shape and the crest are now asked for at the start, and three copies of the same preload list are one.

1.25 MB is downloaded in 83 requests. Nothing is fetched twice from the network; the crest is read twice from the cache.

## Memory

| | |
|---|---|
| Script memory on the Mac | 450 MB |
| Shapes, pictures on the graphics card | 1,184 and 666 |
| Endurance test, start and end | 472 and 470 MB; 1,124 shapes and 682 pictures at both ends |

Nothing piles up. How much memory the pictures take on the graphics card cannot be read from a page.

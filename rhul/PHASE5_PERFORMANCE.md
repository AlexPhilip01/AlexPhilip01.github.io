# Phase 5 performance

## 1. How it was measured

* **Device:** the owner's Mac (Apple M4 Pro), Chrome 158, window 1728 by 962 at 2x density. This is the only physical device tested.
* **Method:** median time to draw one frame, waiting for the graphics chip to finish. Full and Phase 4E used 44 frames a view; Light and Low used 24. The builds were loaded one after the other in the same tab.
* **Builds:** Phase 4E `8aed48b` and Phase 5 `1dec291`. The final code, `38d8303`, switches to simple trees sooner but was not measured, because the Mac went out of reach.
* The Mac sometimes ran at about half speed for minutes at a time. Those runs were left out.

## 2. Frame time against Phase 4E

Milliseconds per frame. Lower is better; 16.7 is 60 frames a second.

| View | Phase 4E, full | Phase 5 Full | Phase 5 Light | Phase 5 Low |
|---|---|---|---|---|
| Main gate | 12.4 | 15.0 | 13.6 | 10.6 |
| Founder's Square | 12.7 | 15.6 | 13.1 | 9.0 |
| Academic quarter | 11.1 | 14.2 | 12.1 | 8.6 |
| Tennis courts | 10.7 | 13.2 | 11.9 | 8.5 |
| The Hub | 12.3 | 13.8 | 12.3 | 9.5 |
| Above the campus | 15.7 | 17.1 | 15.8 | 13.0 |

* **Full is 1.4 to 3.1 ms slower than Phase 4E.** A second pass read 0.2 to 1.3 ms lower.
* **Light is level to 1.2 ms slower. Low is 1.8 to 3.7 ms faster.**
* Trees are the largest single cost, at about 4 ms. Soft shading takes 0.3 to 0.9 ms. Larger shadow maps cost too little to measure.
* These are drawing times. Frames per second while driving were not measured for Phase 5.

## 3. Work per frame

| | Phase 4E | Phase 5 Full |
|---|---|---|
| Draw calls, main gate | 758 | 786 |
| Draw calls, above | 930 | 903 |
| Triangles, main gate | 5.0 million | 5.5 million |
| Triangles, above | 5.0 million | 4.4 million |

The first Phase 5 build drew 9 to 11 million triangles. Trees now have four levels of detail, and the finest crowns cast the shadow of the simpler shape.

## 4. Loading

| | Phase 4E | Phase 5 |
|---|---|---|
| Ready, second or later visit | 4.4 s | 4.4 s |
| Ready, first visit to a new preview address | not measured | 14.2 s, of which 8.6 s passed before the campus data loaded |

These are single loads from the preview host and vary by several seconds.

## 5. Memory

* **A leak was found and fixed.** Each change of hour left a reflection image behind.
* After the fix, 30 simulated minutes with 30 changes of hour held textures at 487 and geometries at 969 from the fifteenth minute. Script memory moved between 203 and 252 MB with no trend. This ran in a test browser without a graphics chip.
* On the Mac, script memory after loading read 355 MB for Phase 5 and 722 MB for Phase 4E. The browser clears memory when it chooses, so this is not a fair comparison.

## 6. Settings

| | Full | Light | Low |
|---|---|---|---|
| Reflections, light shafts, soft shading | Yes | No | No |
| Glow and colour | Yes | Yes | No |
| Shadow map | 4096 | 2048 | 1024 |
| Leaf sprays | to 84 m | to 63 m | to 32 m |
| Screen density | up to 2x | up to 2x | up to 1.25x |

Phones start on Low, other touch devices and older built-in graphics on Light, and the rest on Full. If frames stay slow, the page steps down by itself until you choose. Building shapes, windows and positions are the same in all three.

## 7. Devices

| Device | How | Result |
|---|---|---|
| Mac, Chrome | Physical | Measured above |
| Window widths of 320, 390, 820, 844, 1180, 1280 and 1440 px | Emulation | Layout only; no speed claimed |
| Safari, any phone, any tablet | Not tested | Unresolved |

# Phase 5E: performance

Measured on the owner's MacBook in Chrome (the machine used for every earlier phase), at a fixed picture of 2560 x 1440.

## What could not be measured

**No frame rate in ordinary use was measured in this phase.** The Mac's display was asleep the whole time, and Chrome draws no frames then. The last measured rates are those of Phase 5D. What follows is the time to draw one picture, forced and waited for, which does not need the display.

## Time to draw one picture, milliseconds

Phase 5D (`dc008d0`) → Phase 5E (`daf7534`), each on a fresh page, in the same way, one after the other; the faster of two rounds. The Mac was in its slow state (about half its usual clock, as in Phase 5D), so compare the two numbers with each other and not with earlier reports.

| View | Full, day | Full, night | Light, day | Off, day |
|---|---|---|---|---|
| Main gate | 18.7 → 19 | 24.8 → 24.1 | 21.1 → 24.2 | 24.4 → 24.8 |
| Founder's Square | 24.7 → 22.2 | 28.1 → 29 | 23.7 → 23.1 | 22.5 → 23 |
| Founder's Building | 29.2 → 31 | 30.6 → 31.1 | 23.6 → 26.1 | 25.2 → 25.5 |
| Library | 27.9 → 28.9 | 29 → 29.7 | 24.5 → 23.8 | 22.9 → 23.4 |
| Woodland | 30.3 → 30.4 | 29.9 → 30.5 | 27.5 → 27.8 | 25 → 24.6 |
| Pond | 33.3 → 32.5 | 33.6 → 34.5 | 30.5 → 30.6 | 26.6 → 26.9 |
| Driving | 20.9 → 21.1 | 20.3 → 21 | 20.3 → 18.3 | 20.1 → 20.1 |
| Sports | 25.5 → 26.1 | 26.1 → 25.9 | 26.2 → 26.1 | 25.7 → 26.3 |
| Overview | 22.2 → 24.2 | 29.6 → 29.3 | 28.4 → 28.4 | 29.7 → 30.1 |

On average 5E takes 1% longer with Full effects by day, 1% by night, 1% with Light and 1% with Off. Single views differ by up to 15% either way, which is as much as two rounds of the same version differ. **The change is about 1 to 2%, near the limit of what this method can show.**

Three earlier comparisons were thrown away. Two set moving traffic against traffic that stood still, and in one the page's program had been started twice, which broke the ground's shader.

## Draw calls

In one identical view and moment: 802 in 5D, 807 in 5E. In the timed views the highest count is up to 200 above 5D in five views; runs of the same version differ by as much, depending on whether a reflection falls into a frame that also redraws the shadows.

## New work per frame

Measured in the page on the Mac, in milliseconds: people between buildings 0.014, visitor on foot 0.025, camera 0.016, car and springs 0.08. Working out the ways and times to a place takes about 1 ms, once.

## Loading

- One more file, `walk.json`, 133 kB (compressed by the host).
- Loading used to stop when the window was not being drawn, with another tab in front or the display asleep. It now goes on. This was seen on the Mac: with the display asleep 5D stayed at "Laying out the grounds" and 5E finished.

## Memory

After 200 rounds of getting out, being led, looking closely, choosing on the map and getting back in: shapes 1,084 before and after, textures 671 and 671, scene objects 1,536 and 1,536, page elements 436 and 436, memory 475 and 468 MB in one run, 460 and 486 MB in another (automated test, software graphics).

## Settings

Full, Light and Off work as before, and the page still steps down by itself on slow machines. All of Phase 5E works with effects off.

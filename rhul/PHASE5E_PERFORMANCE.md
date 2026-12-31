# Phase 5E: performance

Measured on the owner's MacBook in Chrome (the machine used for every earlier phase), at a fixed picture of 2560 x 1440.

## What could not be measured

**No frame rate in ordinary use was measured in this phase.** The Mac's display was asleep the whole time, and Chrome draws no frames then. The last measured rates are those of Phase 5D. What follows is the time to draw one picture, forced and waited for, which does not need the display.

## Time to draw one picture, milliseconds

Both versions were loaded in the same way and timed one after the other. The Mac was in its slow state (about half its usual clock, as in Phase 5D), so compare the two columns with each other and not with earlier reports.

| View, Full effects, day | 5D | 5E |
|---|---|---|
| Main gate | 18.7 | 20.0 |
| Founder's Square | 29.9 | 30.1 |
| Founder's Building | 32.2 | 31.5 |
| Library | 30.6 | 30.2 |
| Woodland | 33.3 | 34.4 |
| Pond | 29.5 | 36.7 |
| Driving | 21.3 | 20.7 |
| Sports | 27.3 | 26.1 |
| Overview | 29.8 | 28.6 |

At night the nine views took 0 to 9% less time than in 5D, the pond included (38.0 and 37.1). In 5D the pond's own two rounds gave 29.5 and 38.4, so its difference by day is within what the Mac varies by itself. With Light and Off the two versions lie on either side of each other. **There is no measurable difference in drawing time.**

Two earlier runs showed 5E 2 to 40% slower. They compared unlike scenes: 5D's traffic was moving and 5E's stood where it starts, because no frames ran. They are not used.

## Draw calls

In one identical view and moment: 802 in 5D, 807 in 5E. In the timed views 5E draws 5 to 8 more; some views show about 200 more because a reflection pass fell into the counted frame.

## New work per frame

Measured in the page on the Mac, in milliseconds: people between buildings 0.014, visitor on foot 0.025, camera 0.016, car and springs 0.08. Working out the ways and times to a place takes about 1 ms, once.

## Loading

- One more file, `walk.json`, 133 kB (compressed by the host).
- Loading used to stop when the window was not being drawn, with another tab in front or the display asleep. It now goes on. This was seen on the Mac: with the display asleep 5D stayed at "Laying out the grounds" and 5E finished.

## Memory

After 200 rounds of getting out, being led, looking closely, choosing on the map and getting back in: shapes 1,084 before and after, textures 671 and 671, scene objects 1,536 and 1,536, page elements 436 and 436, memory 475 and 468 MB in one run, 460 and 486 MB in another (automated test, software graphics).

## Settings

Full, Light and Off work as before, and the page still steps down by itself on slow machines. All of Phase 5E works with effects off.

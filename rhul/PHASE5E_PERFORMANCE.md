# Phase 5E, visual and audio upgrade: performance

Measured on 31 December 2026 on the owner's MacBook, in Chrome, on the hosted preview, window 1728 by 906, unless it says otherwise. The gameplay part of Phase 5E has [its own report](PHASE5E_GAMEPLAY_PERFORMANCE.md).

## Frame rate in ordinary use

| | On battery at 18%, Chrome saving energy | Plugged in |
|---|---|---|
| Gate, day / night | 30 / 30 | 48 / 63 |
| Founder's Square | 30 / 30 | 53 / 56 |
| Founder's Building | 30 / 30 | 52 / 49 |
| Library | 30 / 30 | 46 / 59 |
| Woodland | 30 / 30 | 45 / 53 |
| Pond | 30 / 30 | 46 / 61 |
| Sports Centre | 30 / 30 | 61 / 68 |
| Driving, guided tour | 30 | 56 |
| Sharpness and effects | 2.0, full, throughout | started at 2.0 and full; the page lowered itself to 1.44 and effects off during the run |

On battery, 30 is the most the browser offers; it was held without one long frame (99th percentile 33.5 ms). Plugged in, single long frames of up to 133 ms occurred when a new area came into view or the time of day was changed.

## A fault found and mended: energy saving taken for a slow computer

With a low battery Chrome offers 30 frames a second to every page. The page judged itself slow, and threw away its effects and nearly half its sharpness, for nothing: **on the owner's Mac it was running with effects off at 1.1 instead of full at 2.0.** Earlier phases had this fault too. The page now measures, with nothing drawn, how often it is offered a frame, while the opening screen is up and once more before it gives anything up. Same Mac, same battery, before and after: effects off at 1.1 → full at 2.0, both at 30 frames a second.

## Time to draw one picture

The previous build (`a357f72`) against this one, same view, effects off, 1600 by 900 at 1.6, eleven groups of ten pictures, one build straight after the other: **24.9 ms → 24.4 ms** in the middle.

A longer comparison over nine views was thrown away. The Mac's charger was plugged in between the runs, and the same build differed by a factor of two. The counts of that run do not depend on the clock: at the gate 773 draw calls before and 708 to 803 now, depending on who is about.

## What it costs, by part

- **Traffic is lighter:** 19 to 26% fewer triangles for each car near the eye, the same further off ([vehicles](PHASE5E_VEHICLES.md)).
- **The visitor's car and each security car** have about 23,000 triangles more, close by.
- **Professor Mitchell:** about 100,000 triangles within 14 m, most of them hair and beard, a much lighter head to 110 m, not drawn beyond 170 m.
- **Blurred glass** is dropped with effects off and on phones.
- **Memory** after loading, in the automated test: 584 → 525 MB in use, shapes 1,008 → 1,034, textures 670 → 676.
- **Downloads:** crest 51 kB, two contour drawings of 24 kB, four small modules. Two typefaces fewer.

## Soak

After 200 rounds of getting out, being led, looking closely, choosing on the map and getting back in: shapes 1,110 before and after, textures 677 and 677, scene objects 1,680 and 1,680, page elements 520 and 520, memory 492 → 460 MB. Nothing piles up.

Phones and tablets were not measured.

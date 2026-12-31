# Phase 5E: advanced gameplay and interactive campus experience

Branch `rhul-phase5e-interactive-gameplay`, from the finished Phase 5D (`dc008d0`). `main` was not touched and nothing was merged. The commit and preview are at the end of [PHASE5E_GAMEPLAY_EVIDENCE.md](PHASE5E_GAMEPLAY_EVIDENCE.md).

![Before and after](docs/phase5e-before-after.jpg)

## New

- **On foot**: getting out of the car and back in, walking and running with weight, third and first person, a camera that keeps out of walls, all mapped paths, steps, the underpass and the footbridge.
- **Being shown the way**, on foot or by road: arrows on the ground, the next turn in words, distance and time, a way without steps, a new way when one strays, and "Walk for me".
- **People who go in and out of buildings** at 27 real entrances whose doors open and close; nine runners round the sports fields; people who look at, stop for and step aside from vehicles and the visitor.
- **Seventeen landmarks** to look at closely.
- **Indicators** on the visitor's car and on all other vehicles, sprung bodies, kerb jolts, headlight switch, parking and keep-left messages, and a car that stops for people.
- **Sound** for wind, water, voices, traffic, car, footsteps by surface and doors, with one volume.

## Improved

- Building panels: facilities, departments, entrances with their access, neighbours, and the ways there. Each list names its source.
- Search: by department or by need ("food", "library", "maths"), with suggestions.
- Tour: back a stop, any stop from a list, a break on foot. The 17 stops are the same.
- Drive There: all 117 destinations as before, now with the walk for the last part.
- Settings in one panel instead of a two-row toolbar; every button at least 44 by 44 CSS pixels. The shuttle panel no longer opens by itself.
- Footbridge: all four mapped flights, and it is walked on.
- Loading goes on when the window is not being drawn.

![The interface before and after](docs/phase5e-interface.jpg)

## Kept

The black saloon, the security cars, the shuttle and the number 8 keep their look and identity. Rendering, the Full, Light and Off settings, times of day and wildlife are as in Phase 5D. No library, engine, model, texture or recording was added.

## Not completed

Tests on real phones or tablets, frame rate in ordinary use, and listening to the sound. Interiors are not modelled, on purpose. See [PHASE5E_GAMEPLAY_DEFECTS.md](PHASE5E_GAMEPLAY_DEFECTS.md).

## Before Phase 5F

1. Try the preview on a real phone and tablet (`?test` runs the device test).
2. Measure the frame rate with the Mac's display awake.
3. Listen to the sound and say what is too loud, too quiet or wrong.
4. Look at the two destinations that cannot be reached to the door (Munro Fox Lab, Tuke Hall).
5. Decide whether the older random walkers should be replaced by the new people who go somewhere; that would also end most contacts with vehicles in the road.

## Documents

[Gameplay](PHASE5E_GAMEPLAY.md) · [Interactions](PHASE5E_INTERACTIONS.md) · [Performance](PHASE5E_GAMEPLAY_PERFORMANCE.md) · [Defects](PHASE5E_GAMEPLAY_DEFECTS.md) · [Evidence](PHASE5E_GAMEPLAY_EVIDENCE.md)

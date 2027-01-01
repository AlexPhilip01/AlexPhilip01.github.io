# Phase 5E, visual and audio upgrade: report

31 December 2026. Branch `rhul-phase5e-visual-audio-ui`. Not merged; `main` is untouched.

**Preview:** https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/37177dcc71166c3a7cd586601e8b259b49e863a8/rhul.html (commit `37177dc`; the only later commit adds this line)

## Where it starts

From `a357f72`, the finished gameplay part of Phase 5E, which contains all of Phase 5D (`dc008d0`). Starting from 5D alone would have thrown the walking and guidance away. The reports of that part keep their text under new names, `PHASE5E_GAMEPLAY_….md`. Before anything was changed, the running page and its source were inspected; what was found is in the [defects](PHASE5E_DEFECTS.md).

## Built

1. **Sound** written anew. Seven endless noise loops, and an eighth among the birds, were the hiss. 10 to 18 dB quieter, four volumes, mute, remembered. [Audio](PHASE5E_AUDIO.md)
2. **Opening screen** with the supplied crest, unaltered, over the campus's own contour lines. [Interface](PHASE5E_UI.md)
3. **Interface** redesigned as one system: bar, settings, panels, map, guidance, tour, help.
4. **Vehicle bodies** rebuilt from nothing: visitor's saloon, security cars, all cars, taxi and van in the traffic, with a real interior. [Vehicles](PHASE5E_VEHICLES.md)
5. **Professor Chris Mitchell** as a simulated character outside the Bedford Building. [Character](PHASE5E_CHRIS_MITCHELL_NPC.md)
6. **Unasked, but it spoilt all the rest:** the page took a battery-saving browser for a slow computer and switched its own effects off. Mended. [Performance](PHASE5E_PERFORMANCE.md)

## Not complete

- **Nobody has heard the sound.**
- The crest file is small; the likeness rests on one small photograph.
- Shuttle and number 8 bus keep their earlier bodies.
- No real phone, tablet, Safari or Firefox.

## For the owner to decide

1. Ask Professor Mitchell before publishing his likeness and name.
2. Listen, and say which of the four volumes is wrong.
3. Send a larger crest, or an SVG.

## Files

New: `js/carbody.js`, `js/cars.js`, `js/professor.js`, `js/panel.js`, `tools/build_contours.py`, `tools/tests/audio.js`, `assets/Royal-Holloway-RHUL-logo.png`, `assets/contours*.svg`. Written anew: `js/audio.js`, the style and markup of `rhul.html`. Changed: `main.js`, `vehicles.js`, `vehicle.js`, `fleet.js`, `wildlife.js`, `play.js`, `cameras.js`. No new library, no downloaded model, no recording.

Evidence: [PHASE5E_EVIDENCE.md](PHASE5E_EVIDENCE.md)

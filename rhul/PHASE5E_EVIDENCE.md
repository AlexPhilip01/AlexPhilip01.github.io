# Phase 5E, visual and audio upgrade: evidence

The checks of the gameplay part are in [PHASE5E_GAMEPLAY_EVIDENCE.md](PHASE5E_GAMEPLAY_EVIDENCE.md).

## The eight points of acceptance

| # | Asked | Result | Evidence |
|---|---|---|---|
| 1 | Audio quieter and more comfortable | **Quieter and without hiss by measurement; not heard by anybody** | [Audio](PHASE5E_AUDIO.md) |
| 2 | Official crest correct on the opening screen | Yes, the owner's file unaltered | [Picture](docs/phase5e2-loading.jpg), and seen on the hosted page |
| 3 | Interface modernised | Yes | [Interface](PHASE5E_UI.md) |
| 4 | Vehicle geometry demonstrably better | Yes, new bodies for all cars, taxi and van | [Before and after](docs/phase5e2-vehicle-saloon-before-after.jpg) |
| 5 | Professor Mitchell based on the photograph | Yes, recognisable by its features; a small photograph | [Model](docs/phase5e2-professor-model.jpg) |
| 6 | He can be approached and spoken to | Yes | [Conversation](docs/phase5e2-professor-talk.jpg) |
| 7 | Everything before still works | Yes, see below | below |
| 8 | Performance and console checked in the running page | Yes, on the owner's MacBook | [Performance](PHASE5E_PERFORMANCE.md) |

## Regression, on the finished models (`b050f7c`)

Later commits changed the frame-rate fault, the crest's loading, the search entry for the professor and shades of grey; the keyboard test, the pictures and the hosted check were made after them.

| Test | Result |
|---|---|
| On foot to 182 destinations | 182 reached; Munro Fox Lab and Tuke Hall as near as possible, as before |
| Getting in and out | 24 of 24 |
| Camera on foot, never in a wall | 1,572 of 1,572; 1,508 of 1,512 standing views |
| Drive There, out and back | 117 of 117 |
| Guided tour | 17 stops, 8.8 minutes |
| All traffic together with 30 drives | 30 of 30 |
| Traffic jams dissolve | 12 of 12 |
| Red lights | None run in 100 minutes |
| Vehicles overlapping, people touching vehicles | 6 and 17 brief moments in 100 minutes; earlier runs 3 to 12 and 2 to 23 |
| Walkways, library routes | 172 of 182 and 17 of 18 free of faults, the same as before |
| Doors, stairs, underpass, streets, sports, students, wildlife, parking bays | As before |
| Search and collisions | 86 names found with the right panel; 116 buildings solid, as before |
| Soak | Nothing piles up |
| Script errors in any test | None |

## Keyboard and mouse, real key presses

40 of 41 real actions passed in the first full run, on a slow software-drawn browser: driving, indicators, hazard lights, headlights, getting out, walking, running, stopping, first person, looking round, a landmark and back, the map, finding the library and the professor, both ways there, being walked, stopping, sound on, volume, mute (button and U), choosing effects by mouse and by arrow key, main entrance, back to the car, the professor offered, talking, his turning round, an answer, ending with Esc, and the guided tour with choosing, going back, looking round on foot and going on. No script error.

The one that did not pass was "night chosen": the three-second change to dusk needs 60 pictures, and that browser drew about one a second, so the test's minute ran out. Checked by itself, the button starts the change and night is reached. The test now waits longer; it was not run again in full.

## Day, evening and night, with effects full, light and off

![Car and professor in nine settings](docs/phase5e2-light-and-effects.jpg)

## On the owner's MacBook, hosted page

The opening screen, start panel, conversation, car by day and by night were seen there. After the crest's loading was mended the console showed no new message.

## Pictures

[Opening screen](docs/phase5e2-loading.jpg) · [interface before and after](docs/phase5e2-interface-before-after.jpg) · [interface](docs/phase5e2-interface.jpg) · [phone sizes](docs/phase5e2-phone.jpg) · [visitor's car](docs/phase5e2-vehicle-saloon-before-after.jpg) · [security car](docs/phase5e2-vehicle-security-before-after.jpg) · [in the campus](docs/phase5e2-vehicle-campus.jpg) · [traffic](docs/phase5e2-vehicle-traffic.jpg) · [professor](docs/phase5e2-professor-model.jpg) · [conversation](docs/phase5e2-professor-talk.jpg) · [sound](docs/phase5e2-audio.jpg)

## Not tested

Sound by ear. Any real phone, tablet or touchscreen. Safari, Firefox, Windows. A screen reader.

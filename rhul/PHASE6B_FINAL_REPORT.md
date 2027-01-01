# Phase 6B: final report

1 January 2027. Branch `rhul-phase6b-final-release`. Application commit `43fa6a4f5cae15822fe9d3c5c568f633f370cd61`.

Preview: <https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/43fa6a4f5cae15822fe9d3c5c568f633f370cd61/rhul.html>

**In short.** The whole program was audited from the corrected Phase 6A build. Nine defects were found and corrected, four of them serious, and the Students' Union plaza now has people. It is ready to be **shown on a desktop computer with Chrome**. It is **not** ready to be called finished everywhere: no phone, tablet, Safari, Firefox, Edge or Windows computer has been tried, nobody has listened to the sound, and several facts about the campus cannot be known from public sources.

Other reports: [tests](PHASE6B_TEST_RESULTS.md) · [evidence](PHASE6B_EVIDENCE_REGISTER.md) · [buildings](PHASE6B_BUILDING_REGISTER.md) · [limitations](PHASE6B_KNOWN_LIMITATIONS.md) · [release guide](PHASE6B_RELEASE_GUIDE.md) · [baseline audit](PHASE6B_BASELINE_AUDIT.md)

## 1. What was found and corrected

| No. | Priority | Defect | Cause | Now |
|---|---|---|---|---|
| B1 | P1 | People waited in the carriageway at the north crossing and were driven through | The waiting place was mapped 2 m off the refuge island | They wait on the island. People also look at the track a vehicle will take, not only at where its bonnet points |
| B2 | P1 | Vehicles ran with their wheels over the kerb: 800 m of 38.7 km, by up to 1.2 m | The mapped line of a road is not always in its middle | Every track finds both kerbs and stays between them: 182 m, mostly by 10 to 30 cm |
| B3 | P1 | Drivers saw people on foot as standing still | They were given to the drivers without their speed | Drivers brake for someone who is about to step out |
| B7 | P1 | A car that drives itself reversed over the lawn, up to 10 m, when it had to turn round, for example when *next* was pressed in the guided tour. Found on the Mac | The brake pedal also means "backwards", so "brake, then go forwards" went on backwards | It turns in three or four moves on the road. [Before and after](docs/phase6b-turning.jpg) |
| B8 | P1 | In another browser engine the visitor had no hair | The table with everybody's clothes was read at half precision on systems that save it. Phones do that too | Read at full precision, as is the depth of the picture. [Before and after](docs/phase6b-webkit-person.jpg) |
| B4 | P2 | Cars wedged themselves at the Founder's roundabout and at the Bakeham Lane exit | They waited where the way out has to pass; they pulled out into a queue | They wait further back, and look further |
| B5 | P2 | Nobody at the Students' Union | No people were planned there | 60 people in 30 places near busy doors, 11 places of them at the Union. [Before and after](docs/phase6b-students-union.jpg) |
| B6 | P2 | The slowest frames at the main gate | Looked at the gate before everything had been drawn once | Not a fault of the place: on later visits the slowest 1 % is 27 to 40 frames a second |
| B11 | P2 | People on foot jumped sideways by up to 0.7 m beside roads and at corners: 1,969 times in ten minutes | The edge of the road on the surface map is ragged | They move over gradually: 34 times, by at most 0.22 m in a twentieth of a second |

## 2. How it is built

Plain HTML, CSS and JavaScript modules; Three.js r128 from cdnjs with a checksum; no build step, no server, no account, no cookies. Ground, roads, paths, buildings, doors, trees and walking routes are data files made by Python tools in `tools/` from open sources. Shapes and textures are made by the program; only the crest, two photographs in the introduction and the narration are files. Coordinates are British National Grid, shifted.

## 3. Accuracy of the campus

Measured in Phase 5G, and the data have not changed since, apart from one waiting point at the junction: ground right to 0.03 m in the middle case, 111 of 116 outlines at least 90 % covered by a surveyed roof, roof heights to 0.08 m, 95 % of roads within 0.01 m of OpenStreetMap, no two buildings on the same ground.

**Buildings.** All 87 named buildings are classed in the [building register](PHASE6B_BUILDING_REGISTER.md) by position, height and front. 63 are supported by photographs at their weakest point, 14 by a description or an aerial picture, 10 are approximate. 33 views of the named buildings were looked at in this phase: none floats, none is broken, no wrong name was seen. No outline was changed, because nothing was found that the sources contradict. *Senate House*, named in the brief, is on no source for this campus and was not invented.

**Students' Union.** Its model follows the photographs in the AccessAble guide (looked at, not copied). The one free photograph that was found is about twenty years old, shows a film poster and the Union's logo, and was not used.

**Roads and paths.** Checked again by test: gates and one-way roads, both mini-roundabouts (15 ways through, all clean), car park 9 (33 of 33 bays), 17 public streets there and back, 182 walking destinations reached. Looked at: library front and rear entrance with its ramp, underpass, bear, pond, eastern side, main entrance, Gowar. Open: widths, three missing links, parts of fences. **No claim about accessibility is made.**

## 4. Vehicles and traffic

The black four-door saloon, three white security cars with the supplied crest and their numbers, the shuttle with its stops and boarding, and public traffic are as before; none has a maker's badge. All complete in the test: nothing loose, lights, plates and wheels present. What changed is how they drive, see section 1. In 180 simulated minutes just before the last corrections: no vehicle touched a person, 1 pair of vehicles overlapped for half a second, nobody ran a red light, in 1,605 trips and 654 crossings. **That is not a promise of no collisions**: other runs had a few. The table of all runs is in the test results.

## 5. Campus life, sport, wildlife

Walking, running, sitting, studying, talking, dog walkers, people from door to door (186 left a building and 155 entered one in the test), spectators, and now the groups near the doors. They keep off roads, routes and doorways; of 50 people who passed them in half an hour nobody walked through one. After dark about half remain, most at the Union.

Four tennis courts, two football pitches and the American football field behind Gowar play by their rules. Fox, 34 birds of eight kinds, fish, trees and water are unchanged and passed their test.

## 6. Picture, sound, interface

Light and shadow, materials, reflections, glow, light shafts and colour work together in three modes, *Full*, *Light* and *Off*. Switching was tried on the Mac.

Sound was measured, not heard: nothing clips, and there is almost nothing above 5 kHz. Starting levels are low (master 40 %, others 20 to 25 %; narration 60 %). The introduction starts by itself only on a first visit; after that nothing plays until it is asked for.

Search, map, tour, *Walk there*, *Drive there*, settings and help work with mouse and keyboard.

## 7. Performance

See the [test results](PHASE6B_TEST_RESULTS.md#performance). On the M4 Pro Mac in Chrome, full effects by day: 39 to 62 frames a second, much the same as the baseline. The first visit takes about 10 to 14 seconds.

## 8. Browsers

Tried on a real computer: **Chrome 158 on macOS** and the built-in browser of the Claude app (also Chromium). Tried as an engine only: **WebKitGTK 2.52** on Linux, which shares its engine with Safari but is not Safari. Everything else: not tried.

## 9. Code and security

No keys or passwords. No script errors in any run. All external links use `https` and `noopener`. Three.js is protected by a checksum. No unused program files; no leftover debugging. What people type into the search is only compared, never written into the page. Not done: a check that every external link still opens; splitting the two largest files, which would risk more than it gains.

## 10. Regression

Everything that was checked before still passes, except the points that failed before as well. Three runs were needed, because the first two each uncovered a defect; all three are in the [test results](PHASE6B_TEST_RESULTS.md).

## 11. Recommendation

**Show it on a desktop computer, in Chrome, as an independent project.** Do not publish it as the final version until the owner has: the university's permission for the crest in writing; decided about the character of Professor Mitchell in the campus; listened to it; and tried it on a phone and in Safari, or decided that it is for desktop computers only.

Nothing was merged into `main` (`66661d3`) and nothing was deployed.

## 12. Release checklist

| Item | State |
|---|---|
| Correct Phase 6A baseline | Yes |
| Professor Mitchell removed from the introduction | Yes |
| Students' Union scene retained | Yes |
| Campus visual audit | Done for the named buildings, from pictures of the model and the sources; not on the spot |
| Major building defects resolved or documented | Yes |
| Roads and pedestrian paths verified | Partly: lines and connections yes, widths and three links not |
| Vehicle models and traffic checked | Yes, with rare contacts left |
| Campus life implemented and tested | Yes |
| Sports facilities checked | Yes |
| Wildlife and environment checked | Yes |
| Rendering systems integrated | Yes |
| Audio checked | Partly: measured, not heard |
| Navigation regression | Passed, failures documented |
| Performance measured | On one computer |
| Browser compatibility documented | Yes; most browsers and all phones untested |
| Security and code review | Yes, except opening every external link |
| Reports, evidence register | Yes |
| Hosted preview matches the final commit | Yes, by checksum |
| No changes to `main` | Yes |

Three items are only partly met, so Phase 6B is **not complete in full**.

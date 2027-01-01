# Phase 6B: test results

1 January 2027. Nothing is left out: runs that failed, and the same test passing later, are both listed.

## Where

| Mark | Place | Kind of test |
|---|---|---|
| **M** | MacBook Pro, M4 Pro, macOS, Chrome 158, window 1728 x 962 at double density, hosted page | Physical computer, desktop browser, real graphics card |
| **B** | The same Mac, built-in browser of the Claude app (Chromium), 1440 x 900, hosted page | Physical computer, desktop browser |
| **C** | Linux computer without a graphics card, Chrome, page served locally | Automated, software drawing. Right pictures, but useless for speed |
| **W** | The same Linux computer, WebKitGTK 2.52 (MiniBrowser) | Automated. The engine family of Safari, **not Safari** |
| **E** | Chrome on C with a small window and touch switched on | Emulated. **Not a phone or tablet** |

Not tested at all: iPhone, iPad, Android, Safari, Firefox, Edge, Windows.

## Three complete runs

| Run | Commit | What happened |
|---|---|---|
| 1 | `aec0d4c` | Passed. During the hosted check on the Mac the car was then seen on the lawn: defect B7 |
| 2 | `9f99179` | One new failure, caused by the correction of B7: one of 117 drives back did not arrive |
| 3 | `43fa6a4`, the final commit | Everything that has to do with driving, walking, people, tour, keyboard, interface and introduction. The tests marked ° were not repeated: between run 2 and run 3 only a few lines changed in `js/tour.js` and `js/main.js`, which notice a car that drives itself and does not get on |

## Acceptance

| Area | Test | Runs | Result on the last run | Before that |
|---|---|---|---|---|
| Guided tour | `together.js`, C | 3 | Finished, all 17 stops | Same |
| Tour, *next* pressed 15 times | `tourskip.js`, C; and by script on M | 2 C, 1 M | Car on the road every time | **Failed** before the correction: up to 10 m on the lawn (C and M) |
| Drive There, 117 places | `ret.js`, C | 4 | 117 there, 117 back; on 3 ways back the car had to be set free | 117 and 117; then **116 back** (run 2) and **116 back** (a first correction that did not work); then 117 |
| Drive There with all traffic | `together.js`, C | 3 | 30 of 30 arrived; 3 brief contacts with other cars | 30 of 30, with 3 contacts in run 2 |
| Drive There, by hand | M | 2 | Students' Union and Sports Centre reached | – |
| Walking, 182 places | `walk.js` and `foot.js`°, C | 2 | 182 reached; one, the Munro Fox Laboratory, only as near as possible | Same |
| Public streets | `streets.js`, C | 3 | 17 there, 17 back | Same |
| Mini-roundabouts | `rounds.js`, C | 3 | 15 of 15 ways through | Same |
| Gates, one-way roads | `gates.js`, C | 3 | All as signed | Same |
| Car park 9 | `cp9.js`, C | 3 | 33 of 33 bays | Same |
| Underpass | `underpass.js`, C | 3 | Gets through both ways; brushes the side coming from the east (known, O15) | Same |
| Junction, the visitor's car | `player.js`, C | 9 and a longer one of 45 drives | Arrives every time, never at red. **2 contacts in the 45 drives** | One run of 12 drives with a contact in run 1, one in run 2, the others with none |
| Doors, signs | `doors.js`°, `signs.js`°, C | 2 | 131 doors drawn; 36 of 36 signs right | Same. Two doors and five places in Founder's Building count as tight for the test: unchanged since Phase 5 |
| Stairs | `stairs.js`°, C | 2 | 85 flights, 603 steps | Same |
| Routes on paths | `walkways.js`°, `library.js`°, C | 2 | 172 of 182 clear, 3 end with a step in height (known, O6); 17 of 18 at the library | Same |
| Vehicles | `vehicles.js`°, C | 2 | Nothing loose or missing in 10 models | Same |
| Shuttle | `fleet.js`°, C | 2 | An hour: stops, boarding and leaving work, no cars let through each other | Same |
| Getting in and out, camera, games | `play.js`, `play5f.js`°, C | 3 | 24 of 24; 1,572 of 1,572 views; 17 of 18 landmarks (the underpass is looked at from too near) | Same |
| Camera in walls | `camera.js`°, C | 2 | 4 of 1,512 (known, O11) | Same |
| Sports | `sports.js`°, `football.js`°, C | 2 | Play goes on in all of them; nobody and no ball leaves the field unnoticed | Same |
| Wildlife | `wildlife.js`°, C | 2 | No fault | Same |
| Students | `students.js`, C | 3 | 177 people, no fault | Same |
| People near doors | `gathering.js`, C | 5 | 60 people; none on a road, in a wall or a door; 47 to 52 people passed, none walked through them | Same |
| Nobody jumps | `steady.js`°, C | 3 | 34 jumps of at most 0.22 m in 449,000 steps | **1,969, up to 0.73 m** before the correction |
| Wheels on the road | `kerbs.js`°, C | 2 | 182 m of 38.7 km over the kerb line | **800 m** before the correction |
| Search and panels | C; M | 3 | 86 names found; the panel of 3 combined names uses a shorter form | Same |
| Settings, effects | M, W, C | 3 | Full, Light and Off switch | Same |
| Sound | `audio.js`°, C | 2 | Loudest peak −16.5 dBFS; nothing clips. **Not listened to** | Same |
| Memory | `soak.js`, C | 3 | Unchanged after a long run: 1,127 shapes, 683 textures | Same |
| Keyboard and controls | `keyboard.py`, C | 3 | 40 of 41 | “W drives” fails each time on this slow computer, which draws a few pictures a second. On the Mac the car drove 11 m in 3 s |
| Pause, vehicles, games by keyboard | `keyboard5f.py`, C | 1 | 24 of 25. “The score moves” failed: no point was played within its time limit, as in Phases 5G and 6A | – |
| Interface | `interface.py`, C | 1 | Seven window sizes (three desktop; four small ones, E), 15 states each: no text cut off, nothing overlapping, buttons at least 44 px. In the states *pause*, *vehicles* and *help* the test found nothing to measure, so they count only as “no fault seen”; pause and vehicles were worked by keyboard in the test above | – |
| Introduction | `intro.py`, C; M; B; W | 1 C, 3 M, 1 B, 1 W | 177 of 177 checks. On M it ran to its end at silent volume, longest wait for a picture 48 ms; B 23 ms | 125 ms once on M |
| Script errors | all | all | None | None |

## People and vehicles

`tools/tests/people.js`: everybody on foot against every vehicle that moves, and every pair of vehicles, at ordinary density. A *contact* is a body under the outline of a moving vehicle; a *near miss* is less than 40 cm from one that does more than 3 m/s. Runs differ a little, because the loading time decides how the scene begins.

| Build | Minutes | Contacts with people | Near misses | Pairs of vehicles overlapping | Run red lights | Crossings | Trips |
|---|---|---|---|---|---|---|---|
| `81f82ea`, baseline | 40 | **24** | 4 | 0 | 0 | 143 | 379 |
| First correction (waiting place) | 40 | 7 | 2 | 1 | 0 | – | – |
| Second (drivers foresee) | 40 | 4 | 0 | 0 | 0 | 143 | 379 |
| Third (between the kerbs) | 180 | 0 | 2 | 8 | 0 | 670 | 1,623 |
| `a4ee577` (roundabout, exit) | 180 | 0 | 3 | 2 | 0 | 662 | 1,654 |
| `efe4afd` | 40 | **2** | 2 | 0 | 0 | 145 | 372 |
| `aec0d4c` (no more jumps) | 180 | 0 | 0 | 1 | 0 | 654 | 1,605 |
| `aec0d4c` | 40 | 0 | 1 | 0 | 0 | 145 | 369 |
| `9f99179`, three runs | 120 | 0 | 0 | 1 | 0 | 438 | 1,124 |
| `43fa6a4`, final | 40 | 0 | 1 | 0 | 0 | 147 | 367 |

A second test with its own stricter outline (`junction.js`, 100 minutes at three densities, two versions of it) still saw contacts on the last builds: one person and one pair of vehicles on `43fa6a4`, one person on `9f99179`, one or two in each run on `aec0d4c`. Nobody ran a red light in any of them. **So contacts are now rare, but not zero.**

## Performance

**M**, hosted page, full screen width, on mains power or a well charged battery. Frames a second on average / in the slowest 1 %. Measured on `efe4afd`; what came after changes no shapes and no light.

| Place | Full | Light | Off | Full, night | Full, baseline |
|---|---|---|---|---|---|
| Main gate | 46 / 12 | 48 / 29 | 59 / 40 | 48 / 24 | 39 / 7 |
| Founder's Square | 43 / 24 | 44 / 15 | 46 / 20 | 42 / 30 | 48 / 24 |
| Founder's Building | 42 / 24 | 46 / 30 | 48 / 30 | 43 / 15 | 45 / 30 |
| Library | 39 / 24 | 46 / 30 | 54 / 40 | 40 / 24 | 42 / 22 |
| Pond | 44 / 20 | 44 / 30 | 47 / 6 | 40 / 24 | 49 / 30 |
| Woodland | 47 / 30 | 49 / 30 | 52 / 30 | 41 / 17 | 58 / 37 |
| Sports Centre | 58 / 40 | 54 / 30 | 51 / 30 | 52 / 30 | 60 / 40 |
| Gowar | 62 / 37 | 58 / 40 | 54 / 13 | 58 / 40 | 69 / 40 |
| Academic quarter | 49 / 24 | 53 / 30 | 61 / 30 | 46 / 17 | 53 / 40 |
| The Hub | 43 / 30 | 52 / 40 | 55 / 40 | 45 / 10 | 45 / 24 |

Walking on the square: 42 / 24 (baseline 48 / 27). Other programs were open and the window was partly covered between measurements, so differences below about ten frames say nothing. No gain in speed is claimed.

Standing at one place again and again (`9f99179`, full): gate 47, 55, 69, 67 on average, slowest 1 % 32, 27, 36, 40; pond 42, 54, 59, 58, slowest 1 % 11, 11, 22, 34. Places become smoother once they have been drawn. Single waits of 50 to 140 ms at a first visit remain.

Loading on M: page ready after about 10 to 14 s. Memory in use on M: about 475 MB of script memory, 1,244 shapes, 693 textures. Driving: 49 to 66 frames a second during the tour.

Not measured: frame rate on any other computer, and hours of use on a real graphics card.

## Hosted page against the branch

On M the browser fetched the page, all 67 program files, the style sheet, two data files and the narration list from the preview of `43fa6a4` and computed their SHA-256 sums. The combined sum, `1b8e9a85…d5e52`, is the same as that of the files in the branch.

## WebKit

`81f82ea` was never tried in this engine. On the final code but for the last commit: loaded (60 s with software drawing), driving, walking, search, map, tour and the three effect modes worked, no script error. The introduction ran with captions; that Linux system has no MP3 decoder, so the voice was replaced by the written words, as planned. The visitor without hair (B8) was found here.

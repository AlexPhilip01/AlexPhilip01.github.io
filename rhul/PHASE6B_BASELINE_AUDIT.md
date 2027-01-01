# Phase 6B: baseline audit

1 January 2027. Baseline: `81f82ea34ac300e9df408483fda3e6a1b257061b`, the corrected Phase 6A build. Branch for this phase: `rhul-phase6b-final-release`, made from the head of `rhul-phase6a-cinematic-introduction` (`74a8c4f`, which adds only documents to `81f82ea`).

**When this was written.** The brief asks for the audit before the implementation. The checks below were made first, on the untouched baseline. The first fixes (people standing in the road) were being measured while this file was written, and nothing was committed before it.

## 1. The baseline itself

| Check | Result |
|---|---|
| `81f82ea` is in the history of this branch | Yes |
| Students' Union scene in the introduction | Yes, 21.7 to 26.6 s |
| Founder's Building and library scenes | Both kept |
| Professor Mitchell in the introduction | No mention in `js/intro.js`, `intro.css` or the narration; his photograph is not in the files |
| `main` | `66661d3`, untouched |
| Hosted build on a real Mac (M4 Pro, built-in browser of the Claude app, 1440 x 900, silent) | Loaded in 10.0 s; the introduction began by itself and ran to the end; all six scenes in time; longest hold of the main thread 23 ms |

He is still in the campus itself, as a simulated character at the Bedford Building, with a notice that he has not taken part. The correction was about the introduction only; whether he stays is the owner's decision.

## 2. What exists and works

Results of the last full regression (`dec4a8c`, Phase 6A), the starting point for this phase:

- guided tour 17 of 17; Drive There 117 of 117, with the drive back; 182 walking destinations; signs 36 of 36; car park 9 33 of 33; streets 17 of 17;
- Founder's Building, 116 mapped buildings, surveyed ground, woodland, two ponds, underpass, footbridge, mini-roundabouts, signalled junction;
- driving, walking, sitting, watching sport, shuttle with boarding, three security cars, public traffic, bus 8, students, dog walkers, wildlife;
- tennis, football, American football; search, map, tour, photo mode, settings, help, pause; sound; introduction;
- memory steady in a long run (1,124 shapes, 682 textures).

## 3. Defects found in this audit

| No. | Priority | Defect | Evidence on the baseline |
|---|---|---|---|
| B1 | P1 | At the junction's north crossing people waited in the carriageway, beside the refuge island, and vehicles drove through them | `tools/tests/people.js`, 40 simulated minutes: 24 contacts, 4 near misses |
| B2 | P1 | Vehicles ran with their wheels over the kerb on narrow roads, by up to 1.2 m | `tools/tests/kerbs.js`: 800 m of 38.7 km |
| B3 | P1 | Drivers did not foresee a person who was already walking towards the road | Same people test |
| B4 | P2 | Cars got wedged at the Founder's mini-roundabout and at the Bakeham Lane exit, and then passed through each other | 47 such cases in 180 simulated minutes, after B2 was corrected |
| B5 | P2 | The space in front of the Students' Union, where its introduction scene is set, is empty of people | Scene and code |
| B6 | P2 | The slowest 1 % of frames at the main gate | 7 frames a second against 39 on average (section 6) |

## 4. Unresolved from earlier phases

From the register of Phase 5G (`PHASE5G_DEFECT_REGISTER.md`), all still open on the baseline:

| No. | Priority | What |
|---|---|---|
| O2 | P2 | 580 m of footway lie under the road surface or are shared with it: the widths are not known |
| O4 | P2 | 21 façades are estimates: no photograph with a usable licence or view was found |
| O5 | P2 | Three walking links at Bourne and a building south of Queen's are missing from the sources |
| O7 | P2 | Single frames of 60 to 75 ms at the gate and at the pond |
| O8 | P2 | George Eliot G and one wing of Penrose Court lie 2.5 to 3 m off the map |
| O9 | P2 | 31 doors or name boards are placed by inference |
| O3, O6 | P3 | 0.3 m footways at service buildings; three walking routes end with a step in height |
| O10, O16 | P3 | Blank number plates on traffic; the supplied crest is a small picture |
| O11 | P3 | Camera inside a wall at 4 of 1,512 places |
| O12 | P3 | A blackbird clips the edge of a roof |
| O13, O14, O15 | P3 | Two parking bays cannot be reached; a bollard and a cycle stand on a kerb line; planting brushes the east side of the underpass |
| – | P3 | The doors of the Munro Fox Laboratory and Tuke Hall are not reached on foot; car doors do not open and mirrors do not reflect |

## 5. Technical debt

- 59 program files, plain JavaScript modules, no build step. `main.js` and `walk.js` are large and written with long lines: hard to read, but splitting them now would put working behaviour at risk for no visible gain.
- Three.js r128 is old. It is loaded from a fixed address with a checksum. The project rules forbid an upgrade without approval.
- More than 90 reports of earlier phases lie beside the program.
- The tests need a browser and take more than an hour on two processor cores.

## 6. Performance of the baseline, measured

Apple M4 Pro, macOS, Chrome 158, window 1728 x 962 at twice the density, on battery (47 %), hosted `81f82ea`. Frames a second on average, and the slowest 1 %.

| Place | Full | Light | Off | Full, night |
|---|---|---|---|---|
| Main gate | 39 / 7 | 48 / 9 | 58 / 40 | 39 / 20 |
| Founder's Square | 48 / 24 | 52 / 30 | 41 / 12 | 49 / 20 |
| Founder's Building | 45 / 30 | 51 / 27 | 44 / 20 | 38 / 17 |
| Library | 42 / 22 | 53 / 40 | 48 / 40 | 39 / 19 |
| Pond | 49 / 30 | 58 / 30 | 48 / 24 | 39 / 17 |
| Woodland | 58 / 37 | 54 / 30 | 47 / 24 | 41 / 30 |
| Sports Centre | 60 / 40 | 59 / 22 | 54 / 40 | 62 / 40 |
| Gowar | 69 / 40 | 66 / 40 | 46 / 24 | 61 / 40 |
| Academic quarter | 53 / 40 | 64 / 22 | 48 / 40 | 48 / 20 |
| The Hub | 45 / 24 | 59 / 34 | 47 / 40 | 45 / 24 |

"Off" is not reliably faster than "Light" here: the computer was on battery and its clock speed moved during the run, so differences of ten frames between columns mean little. Walking across the square with full effects: 48 / 27.

## 7. Accuracy concerns

The measured facts are good (ground to 0.03 m in the middle case, 111 of 116 outlines at least 90 % covered, heights to 0.08 m, 95 % of roads within 0.01 m of OpenStreetMap). What is weak is what nobody has measured: windows, doors and materials of 21 buildings, storeys of some halls, footway widths, and everything behind fences. These are marked in the information panels and must not be presented as surveyed.

## 8. Limits of testing

- No iPhone, Android phone, tablet, Windows computer, Edge, Firefox or Safari is at hand. Phone and tablet sizes can only be emulated.
- The automated tests run in Chrome with a software renderer: correct pictures, but useless for speed.
- The only physical computer is the owner's Mac, and only while it is on line.

## 9. Order of work

1. P0: none found. No crash, no missing file, no script error.
2. P1: B1, B2, B3, then long repeated runs.
3. P2: B4, B5, then frames at the gate (B6), then a building register with evidence and confidence for every significant building.
4. P3: O11 to O14 where a correction is safe.
5. Full regression on the final commit, hosted check on the Mac, reports.

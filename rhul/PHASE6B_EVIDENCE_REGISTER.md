# Phase 6B: evidence register

All pictures were taken on 1 January 2027. **M**: the owner's Mac, M4 Pro, Chrome 158, hosted page. **C**: Linux, Chrome with software drawing. **W**: Linux, WebKitGTK 2.52 with software drawing. No picture was retouched; pairs were put side by side and labelled.

## Before and after

| Picture | Shows | Commit | Where, kind | Result | Report |
|---|---|---|---|---|---|
| [Turning round](docs/phase6b-turning.jpg) | The car after *next* was pressed fifteen times in the tour: on the lawn in a hedge, then on the road | `aec0d4c`, `9f99179` | M, hosted, by script | Corrected (B7) | [Final report](PHASE6B_FINAL_REPORT.md) |
| [Visitor in WebKit](docs/phase6b-webkit-person.jpg) | No hair, then hair | `0d1d37e`, `9f99179` | W, automated | Corrected (B8) | [Final report](PHASE6B_FINAL_REPORT.md) |
| [Students' Union](docs/phase6b-students-union.jpg) | The scene of the introduction, empty and with people | `81f82ea` (C), `aec0d4c` (M) | Introduction playing | Done (B5) | [Final report](PHASE6B_FINAL_REPORT.md) |
| No picture, numbers only | People in the carriageway; wheels over the kerb; sideways jumps | `81f82ea` and later | C, automated | Corrected (B1, B2, B3, B11) | [Test results](PHASE6B_TEST_RESULTS.md#people-and-vehicles) |

## The program

| Picture | Shows | Commit | Where, kind | Result | Report |
|---|---|---|---|---|---|
| [Start](docs/phase6b-campus.jpg) | The campus after the introduction, with attribution and disclaimer | `aec0d4c` | M, by hand | Works | [Test results](PHASE6B_TEST_RESULTS.md) |
| [Search](docs/phase6b-search.jpg) | Results for "Students" | `aec0d4c` | M, by hand | Works | same |
| [Drive There](docs/phase6b-drive-there.jpg), [arrived](docs/phase6b-arrived.jpg) | On the way to the Students' Union; there, with a security car | `aec0d4c` | M, by hand | Works | same |
| [Sports Centre](docs/phase6b-final-sports-centre.jpg) | Arrived after the long way round | `43fa6a4`, final | M, by script | Works | same |
| [Groups](docs/phase6b-gatherings.jpg) | People at the Union, The Hub, the International Building and the Sports Centre | `efe4afd` | C, automated | Works | same |
| [WebKit](docs/phase6b-webkit.jpg) | Start, walking (still without hair), map | `0d1d37e` | W, automated | Works, B8 found | same |

## The campus

| Picture | Shows | Commit | Where, kind | Result | Report |
|---|---|---|---|---|---|
| [Buildings 1](docs/phase6b-buildings-1.jpg) | International, Davison, Students' Union, Gowar, Sports Centre, Bedford, George Eliot Centre and G, Queen's; the last three frames are covered by a roof or trees, see sheet 3 | `efe4afd` | C, looked at one by one | No fault seen | [Building register](PHASE6B_BUILDING_REGISTER.md) |
| [Buildings 2](docs/phase6b-buildings-2.jpg) | Tolansky, Bourne, Wilson, Reid, Runnymede, Penrose Court, Highfield, Moore, Windsor, Shilling, The Hub | `efe4afd` | C, looked at | No fault seen | same |
| [Buildings 3](docs/phase6b-buildings-3.jpg) | From above: John Bowyer, Omnidrome, Chestnuts, Bourne, Reid, Highfield Close, Gowar, George Eliot, Runnymede | `efe4afd` | C, looked at | No fault seen | same |
| [Places](docs/phase6b-places.jpg) | Library front and rear, underpass, bear, pond, eastern side, footbridge at the entrance, Gowar. Three frames (ramp from above, square, car park 9) show only roofs; those places were tested by `library.js` and `cp9.js` | `9f99179` | C, looked at | No fault seen | [Test results](PHASE6B_TEST_RESULTS.md) |

## Hosted page

SHA-256 sums of 72 files of the preview of `43fa6a4`, computed in the browser on M, match the branch. See [Test results](PHASE6B_TEST_RESULTS.md#hosted-page-against-the-branch).

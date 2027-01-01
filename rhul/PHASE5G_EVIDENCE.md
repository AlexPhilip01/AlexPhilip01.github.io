# Phase 5G: evidence

| | |
|---|---|
| Start | `3081c94`, head of `rhul-phase5f-campus-defect-correction` |
| Branch | `rhul-phase5g-final-qa` |
| Last change to the application | `a8cb303` |

## Commits

| Commit | What |
|---|---|
| `90cddce` | Contrast, layouts, integrity check, dead code, earlier downloads, new tests |
| `fdb55a3`, `fd778f9` | Benchmark; lighter balusters |
| `f90a4e5` | Highfield Court, Queen's sign, phone layouts, accuracy test |
| `c356a42`, `8f72bcd` | Test of the doors; walkers and Windsor |
| `a8cb303` | Panel clear of the driving pads on tablets |

## Where each thing was seen

| Where | Commit | What |
|---|---|---|
| Hosted page, Chrome 158 on the owner's M4 Pro Mac | `fd778f9` | Loads, 3D library passes its check, frame rates, picture of the Square, plates |
| Hosted page, browser in the cloud | `c356a42` | Files arrive, crest and loading screen show, and a browser without WebGL is told so plainly |
| Software-drawn Chrome | `f90a4e5` | All tests of play, traffic and routes |
| | `8f72bcd` | Walkers, doors, key presses |
| | `a8cb303` | Interface at 820 and 1,024 px; the other sizes just before, on the same layout |

**The last commits have not been seen in 3D on the hosted page:** the Mac went off line. They were run from the same files locally.

## Pictures

[Campus](docs/phase5g-campus.jpg), [Highfield Court](docs/phase5g-highfield-court.jpg), [phone layouts](docs/phase5g-phone-before-after.jpg). All are pictures of the running application.

## Code review

| Checked | Result |
|---|---|
| Passwords, keys, tokens | None |
| Program errors | None in any test. On the hosted page the console was last read in Phase 5F, empty |
| Outside addresses used by the page | cdnjs (3D library, now checked), Google Fonts |
| Broken files | None |
| `eval`, debug output | None; two warnings and one error message that are wanted |
| Event listeners | 73 places in the code. Not counted while running; memory and page elements do not grow |
| Same function twice | None |

Three.js stays at r128, of 2021, as agreed at the start. Google Fonts tells Google the visitor's address; hosting the font with the page would avoid that.

New tests in `tools/tests/`: `interface.py`, `accuracy.py`, `bench.js`.

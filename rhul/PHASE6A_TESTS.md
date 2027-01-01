# Phase 6A: tests

Three places were used:

* **H**: the hosted preview on the owner's Mac (M4 Pro), really drawn by its graphics card. The narration ran at volume 0 there, because it was the middle of the night; playing time, mute and volume values were read from the page.
* **D**: a real Chrome on the development computer, without a graphics card. Run it again with `python3 rhul/tools/tests/intro.py <site folder> <three.min.js> <picture prefix>`. For the timing the 3D drawing is switched off there, because that computer needs seconds for one 3D picture; everything else runs, including the real sound clock.
* **R**: the regression of Phase 5G.

## The thirteen tests of the brief

| # | Test | Where | Result |
|---|---|---|---|
| 1 | First-time loading | H, D | Six stages in order, 7 to 8 seconds on the Mac; then the introduction starts by itself, because that browser allowed it. Where the browser does not allow it (D), the welcome waits |
| 2 | Returning visitor | H, D | “Welcome back”, nothing starts by itself, no photograph and no sound is downloaded |
| 3 | Loading completion | H, D | A stage is marked done only when its work is; the narration begins after the last |
| 4 | Voice playback | H, D | Runs to its end, 40.03 s. Every word was understood by a speech recogniser. **Not listened to by a person** |
| 5 | Volume | H, D | 60 % at first; the slider works and is remembered |
| 6 | Mute | H, D | Works; the words are then written on the screen |
| 7 | Replay | H, D | From the last screen, the welcome, and Settings; from the bar (D) |
| 8 | Skip | H, D | Voice stops, last screen appears. Replay and skip pressed three times in a row: still right |
| 9 | Two photographs and the Students’ Union | D | Founder's 6.7–15.4 s, library 16.3–19.3 s, Students’ Union 22.1–26.2 s, with fades; every phrase falls inside its scene |
| 10 | Into the campus | H, D | Camera flies to its place behind the car; the car has not moved, then drives; no reload |
| 11 | Browser refresh | H, D | As 2 |
| 12 | Missing or late files | D | No narration: written words, same timing. No photograph: the 3D campus. A photograph 12 s late: 3D view, then it fades in. Narration 9 s late: the campus is not held up |
| 13 | Window sizes | D | 1280×720, 1440×900, 1920×1080, 1024×700, 2560×1080: nothing cut off or overlapping, buttons at least 44 px high. Also right at 820×1100 and 390×844; that is a window of that size, not a tablet or a phone |

Also: reduced motion (nothing moves), driving keys do not reach the car during the introduction, `Esc` and Continue, replay from Settings while on foot returns to the same spot still on foot, each file is requested once.

**Score of `intro.py` on the final code: every check passed**, but not in one run. The full run gave 171 of 175. Two of its parts broke off for reasons in the test, not in the page: Chrome ran out of memory in one, and in the other the test itself counted as the visitor's press before the page had asked the browser. With that corrected, both parts were run again: 7 of 7. An earlier full run, before the last two small changes, gave 178 of 178.

## After the correction (Students' Union scene, commit `81f82ea`)

`intro.py` again, with two new checks: the Students' Union scene, and that nobody but the creator is named in the introduction. 175 of 177 in the full run. The two that failed are the same fault of the test as before (its own question counted as the visitor's press); corrected, that part gave 5 of 5. Largest difference between picture and voice: 0.02 s. The scores above, the entries marked H and the regression below belong to the version before this correction; nothing outside the introduction was changed.

## Found and corrected on the way

| Found | Where | Correction |
|---|---|---|
| The voice went on alone when the browser had stopped drawing the window (screen asleep or covered) | H | The voice waits and goes on with the pictures |
| The film stood still for 0.93 s when the 3D campus came back after the library | H | Each place is drawn once while the loading screen is still up. Longest hold-up afterwards: 0.02 s |
| Captions lay over the subtitles and the photo credit | D | Titles move up when captions are on; the credit moved to the top |
| *Continue to campus* was cut off at 390 px | D | The volume slider gives way there |

## Regression

The complete regression of Phase 5G was run at commit `dec4a8c`. What came after it (the rehearsal of the shots, a new storage name) runs only with the introduction, which that regression leaves out.

| Test | Result |
|---|---|
| Guided tour | finished, all 17 stops |
| Drive There, out and back | 117 of 117 and 117 of 117 |
| Walking to every destination | 182 reached, none failed |
| Signs | 36, none wrong |
| Car Park 9 | 33 of 33 bays |
| Public streets | 17 of 17 |
| Memory after a long run | unchanged (1,124 shapes, 682 textures) |
| Errors in the browser | none |
| Interface, 3 desktop windows, 10 states each | 30 of 30, no faults |
| Keyboard and controls, 41 checks | 40 passed. “W drives” failed once at 1440×860, on the slow computer; it had passed in the regression, and on the Mac the car drove 11 m on the hosted page |
| Vehicles, seats, games | one check failed, “the score moves”: no point was scored within its time limit. It failed in Phase 5G as well |

## Not tested

* The sound has not been heard by anyone. Please listen before you share the page.
* Safari, Firefox and Edge; real phones and tablets.
* Slow connections other than by delaying files.

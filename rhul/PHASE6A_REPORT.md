# Phase 6A: RHUL Digital Campus, cinematic introduction and branding

**Branch:** `rhul-phase6a-cinematic-introduction`, from the verified head of Phase 5G (`b744b9a`). `main` is unchanged.
**Code:** commit `81f82ea34ac300e9df408483fda3e6a1b257061b`; later commits change only documents and test tools.
**Preview:** https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/81f82ea34ac300e9df408483fda3e6a1b257061b/rhul.html

Phase 5G was checked first, not assumed: its branch was clean and equal to the copy on GitHub, and its own report calls it a release candidate for desktop Chrome with 16 lesser findings open. They are still open.

## What there is now

* The name **RHUL DIGITAL CAMPUS** on the loading screen, in the introduction, the browser tab, the application's corner, the help panel, the sharing picture and the plaque at the gate. The old name is gone from the application. (Earlier phase reports and the separate classic edition keep theirs, as history.)
* **Built by Alex Philip** at the bottom right of the loading, welcome and last screens, at the top right during the film, as its own scene, in the application's corner and in *Controls and about*. Beside it: “An independent project. Not an official university service.”
* A new loading screen with six honest stages and no invented percentage.
* A narrated introduction of 40 seconds with two photographs and the live 3D campus, in time with the voice.
* Mute, volume, captions, replay, skip, Continue to campus, and Replay introduction in Settings.

Details: `PHASE6A_DESIGN.md`, `PHASE6A_AUDIO.md`, `PHASE6A_ASSETS.md`, `PHASE6A_TESTS.md`, `PHASE6A_EVIDENCE.md`.

## Acceptance

| # | Criterion | |
|---|---|---|
| 1 | Title reads RHUL DIGITAL CAMPUS | Met |
| 2 | Attribution reads Built by Alex Philip | Met |
| 3 | Crest displays correctly | Met |
| 4 | Loading screen modern and polished | Built and photographed; the judgement is yours |
| 5 | Voice introduction works | It plays, in time and to the end. It is a synthetic British voice, and **nobody has listened to it yet** |
| 6 | Founder's Building during the relevant narration | Met |
| 7 | Students’ Union during the relevant narration (replaces an earlier scene at the owner's request) | Met |
| 8 | Library during the relevant narration | Met |
| 9 | Pictures and narration in time | Met, on the hosted page |
| 10 | Audio controls | Met |
| 11 | Skip and replay | Met |
| 12 | Enter without breaking the campus | Met on the hosted page and in the regression |

The hosted page was tested on the owner's Mac at commit `398a3ea`. **After the correction below** the Mac could not be reached: the corrected commit is checked on GitHub and on the preview host (the page and its files arrive, the removed file gives 404), and played in a real Chrome on the development computer, but not yet played in 3D from the hosted address.

## Correction of 1 January 2027

At the owner's request one scene, its photograph, its titles and its note were removed from the introduction and the file from the branch. The Students' Union took its place, on the words “explore on foot and discover the places that make this university distinctive”. The film became two seconds shorter (40 s). The removed file still exists in earlier commits of this branch, because history was not rewritten.

## What is needed from you

1. **Listen to it once.** Whether the voice is pleasant cannot be measured.
2. If you have them: a larger crest, a recent photograph of the Students' Union, a recording of a human voice.

## How it is made

`rhul/js/intro.js` (the introduction), `rhul/intro.css`, `rhul/assets/intro/`, `rhul/tools/make_narration.py`, `rhul/tools/tests/intro.py`; small changes in `rhul.html` and `rhul/js/main.js`. No new library. One frame loop: the application's own calls the introduction. Behind a full-screen photograph the 3D campus is not drawn at all. `?nointro` in the address leaves the introduction out, for tests.

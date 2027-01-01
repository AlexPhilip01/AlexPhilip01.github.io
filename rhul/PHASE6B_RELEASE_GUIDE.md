# Phase 6B: release guide

## Where it is

| | |
|---|---|
| Branch | `rhul-phase6b-final-release` |
| Preview | `https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/43fa6a4f5cae15822fe9d3c5c568f633f370cd61/rhul.html` |
| Application commit | `43fa6a4f5cae15822fe9d3c5c568f633f370cd61` |

Commits after that one contain only documents and pictures. `git diff --stat 43fa6a4 HEAD -- rhul.html rhul/js rhul/data rhul/assets rhul/*.css` shows nothing if that is still so.

## For a demonstration

1. Use a computer with a graphics processor, current Chrome, mains power and a wired network if there is one. On battery the picture rate falls.
2. Open the preview once beforehand, so that everything is in the cache. The first visit loaded in about 10 seconds.
3. The introduction starts by itself only on a first visit, and only if the browser allows sound. For a clean start use a new private window and press **Play introduction**. The voice starts at 60 %. Try the loudspeakers before the guests arrive.
4. To go straight into the campus add `?nointro` to the address.
5. A route of five minutes: introduction; main gate; **Tour** (17 stops) or **Search** for a building and *Drive there*; get out with **X** at Founder's Square; walk to the library; the Students' Union plaza.
6. If the picture stutters: Settings, graphics, **Light**.
7. Close programs that use the graphics processor, and turn off the screen saver.

Say at the beginning that it is **an independent project by an alumnus, not an official university application**. The page says so as well, and carries *Built by Alex Philip*.

## Without the internet

```
git clone --branch rhul-phase6b-final-release --depth 1 https://github.com/AlexPhilip01/AlexPhilip01.github.io.git
cd AlexPhilip01.github.io
python3 -m http.server 8000
```

Then open `http://localhost:8000/rhul.html`. Three.js and the typeface still come from the network: open the page once while on line with the same browser.

## Before it is made public

| What | Who |
|---|---|
| Written permission of the university for the crest | Owner. The program only repeats that permission was reported |
| Professor Mitchell: consent to the simulated character, or a decision to remove it | Owner |
| Listen to voice and sound | Owner |
| Try a phone and Safari, or keep the sentence that the page is made for computers | Owner |
| Decide about the photograph in the history of the Phase 6A branch | Owner |

## To put it on the public site

Nothing has been merged or deployed. When the owner approves: open a pull request from this branch to `main`, look at the changes, merge with a merge commit, and wait for GitHub Pages. Then open `https://alexphilip01.github.io/rhul.html` and run through the list above once.

To go back: revert the merge commit (`git revert -m 1 <commit>`). `main` was `66661d3c55e913207b0d7707e993a506e8f61587` before.

## Running the tests

See `tools/tests/README.md`. New in this phase: `people.js` (people against vehicles), `kerbs.js` (vehicles against kerbs), `gathering.js` (groups near doors), `steady.js` (nobody jumps), `tourskip.js` (the car turns round on the road).

# Phase 5E: evidence

Three kinds of test are kept apart here.

## 1. Automated tests: the page's own code, run fast in a headless browser

| Test | Result |
|---|---|
| Walking (`foot.js`) | 182 of 182 destinations, 81 km, running, by himself: 180 to the door, 2 as near as one can get. Never inside a building, no jump in height |
| Pace (`play.js`) | Walking pace after 0.43 s, running after another 0.50 s, standing after 0.78 s |
| Car to foot and back | 24 of 24 places |
| Camera | 1,572 of 1,572 views at 131 doors outside every building; round Founder's 1,508 of 1,512 rays from visitor to camera meet no drawn wall |
| Landmarks | 17 of 17 offered; 16 seen freely. The 17th is the path under the road, which the check cannot see because of the road above it; looked at by eye |
| Car | 0 to 20 mph 3.1 s; 25 mph to a stand 1.45 s, 8.3 m; indicator cancelled after the turn; body dips 2.6° and leans 2.3° at most |
| People between buildings | In 20 minutes 168 came out and 135 went in; every door shut again; 3 of 72,189 samples touched a building's corner |
| People before a car | 35 people: 35 looked, 33 stepped aside, 3 were brushed when the test drove on regardless. In the page the car stops |
| Ways | 117 of 117 buildings on foot and by road, with distance and time |
| Drive There (`ret.js`) | 117 of 117 out and back, 164 km |
| Tour (`together.js`) | Finished, 17 stops, 8.8 minutes; 30 of 30 drives with all traffic moving |
| Traffic (`junction.js`, `jam.js`) | No red light run; 12 of 12 blockages cleared |
| Walkways, library routes | 172 of 182 and 17 of 18 clear, the same as in Phase 5C and 5D |
| Other areas | Car park 9 33 of 33 bays, streets 17 of 17, doors 131, underpass both ways, students, wildlife and sports without new faults |
| Memory (`soak.js`) | Nothing left behind after 200 rounds |
| Layout (320 to 1,180 px wide) | All visible controls at least 44 by 44; no overlaps, apart from pads that are hidden while the settings are open |

Not every test was repeated on the last commit. Streets, car park 9, doors, stairs, underpass, sports, fleet, `ret.js`, `jam.js` and students ran on earlier commits of this branch. After them came changes to the camera, people, trees by the footbridge, page layout, search and birds.

## 2. Browser tests: real keys, mouse and clicks

`keyboard.py` in Chrome with software graphics, on this branch's final code: **30 of 30** actions. Drive, indicate, hazard lights, headlights, get out, walk, run, stop, first and third person, drag to look, landmark offered, closer look, back, map, search, ways, Walk there, Walk for me, stop, sound on, volume, mute, main entrance, back into the car, tour, choose a stop, back a stop, look round on foot, tour goes on. No console errors. A first run had four failures: it waited too briefly for the slow software graphics.

## 3. Hardware tests

| Machine | What |
|---|---|
| Owner's MacBook, Chrome | The hosted page loaded, led the visitor to the library, console without errors; drawing times. **Its display was asleep: nobody saw the page move there, and no frame rate was measured** |
| Phones, tablets, touch screens | **None tested** |
| Loudspeakers | **Nobody has listened to the sound** |

## Pictures

Before is Phase 5D, after is Phase 5E. All are renders of this scene.

![Before and after](docs/phase5e-before-after.jpg)
![Interface](docs/phase5e-interface.jpg)
![On foot](docs/phase5e-on-foot.jpg)
![People](docs/phase5e-people.jpg)

## Commit and preview

- Code: `daf75347c78fc6367b3a662c31b3d30f3e10083b` on `rhul-phase5e-interactive-gameplay`. The commit after it changes only the reports.
- Preview: https://raw.githack.com/AlexPhilip01/AlexPhilip01.github.io/daf75347c78fc6367b3a662c31b3d30f3e10083b/rhul.html
- Phase 5D: `dc008d0d507ca9c837d56668f629e43de39771e9` on `rhul-phase5d-photorealistic-rendering`
- `main` is still `66661d3c55e913207b0d7707e993a506e8f61587`

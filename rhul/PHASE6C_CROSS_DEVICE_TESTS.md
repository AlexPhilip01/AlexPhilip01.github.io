# Phase 6C: tests on browsers and devices

1 and 2 January 2027. Program files: list version `f876600aa566` (version 6.3.0). The same files were used for every line below, unless it says otherwise.

**How to read it.** *Real device* means a computer, phone or tablet that somebody can touch. *GitHub computer* means the real browser on a rented machine: the browser counts, the speed does not. *Simulator* and *emulator* are programs that imitate a phone. They are **not** device tests.

## The required list

| Platform | On a real device | Instead |
|---|---|---|
| macOS Chrome | **Tested, passed.** A Mac with M4 Pro, Chrome 158 | GitHub Mac, Chrome 159: 11 of 11 |
| macOS Safari | **NOT TESTED** | GitHub Mac, Safari 27.2: 11 of 11 |
| Windows Chrome | **NOT TESTED** | GitHub Windows, Chrome 159: 11 of 11 |
| Windows Edge | **NOT TESTED** | GitHub Windows, Edge 159: 11 of 11 |
| Windows Firefox | **NOT TESTED** | GitHub Windows, Firefox 162: 11 of 11 |
| iPhone Safari | **NOT TESTED** | Apple's simulator, Safari 26.5: 9 of 9 |
| Android Chrome | **NOT TESTED** | Google's emulator, Android 14, Chrome 113: 8 of 10, see below |
| iPad Safari | **NOT TESTED** | Apple's simulator, Safari 26.5: 9 of 9 |
| Android tablet | **NOT TESTED** | Window of 1024 × 768 and 768 × 1024 with touch in Chrome on Linux |

## The most important finding

**The campus did not start in Safari at all**, and that is also true of the page that is public now (Phase 6B). Safari refused to read back the painted skin of the professor's face, and that one error stopped everything. The picture is now painted in ordinary memory, and a failure there can no longer stop the campus. Before: 0 of 1 in Safari. After: 11 of 11 in Safari, 9 of 9 on the simulated iPhone and iPad.

Phase 6B had tried another WebKit browser on Linux, where the fault does not show. That is why only tests in the real browser count.

Two more came out of the same runs:

- On a simulated iPad and on the Android emulator the graphics processor was taken away while the campus was starting. It stopped with an unreadable message. Now it starts again by itself, at most twice, with a simpler picture; after that it says what to do. Tried on purpose with one and with three losses (`tests/lost_early.py`).
- The file list could not be made on Windows.

## What was checked in each browser

`tests/browsers.py`: loads; W drives; X gets out; W walks; search; effects change; every button at least 44 × 44 pixels and inside the window; the professor is near the Bedford Building; the offline copy is complete; no script errors; it opens with the web server switched off.

| Browser | Computer | Result | Start | Graphics |
|---|---|---|---|---|
| Chrome 159 | macOS, GitHub | 11 of 11 | 42 s | Apple, virtual |
| Safari 27.2 | macOS, GitHub | 11 of 11 | 55 s | Apple, virtual |
| Chrome 159 | Windows Server 2025, GitHub | 11 of 11 | 77 s | none (software) |
| Edge 159 | same | 11 of 11 | 32 s | none |
| Firefox 162 | same | 11 of 11 | 41 s | none |
| Firefox 162 | Ubuntu, GitHub | **9 of 11** | 49 s | none |

**Failed: “W drives” and “W walks” in Firefox on Ubuntu.** The machine has no graphics hardware and drew fewer than one picture in five seconds, so a key pressed for two and a half minutes moved the car 0.8 m. Everything that does not depend on speed passed. The same Firefox on Windows passed. Whether Firefox on a Linux computer with a graphics card is fine is not known.

## Simulators and emulator

`tests/simulator.py`: the page tests itself with its own touch buttons and reports back.

| | iPhone simulator | iPad simulator | Android emulator |
|---|---|---|---|
| Window | 402 × 714, 3 pixels per point | 820 × 1094, 2 | 412 × 806 |
| Recognised as | phone | tablet | phone |
| Loads | 47 to 78 s | 119 to 136 s | 480 s, after starting again once by itself |
| Driving and walking buttons | yes | yes | **failed**: 0.8 pictures a second, the car moved 0.1 m in 40 s |
| Getting out, search, size of buttons, professor, offline copy, no errors | yes | yes | yes |
| Result | **9 of 9** | **9 of 9** | **8 of 10** |

The emulator has no graphics hardware. This says nothing about a real Android phone, neither good nor bad. The browser in it is old (Chrome 113), and that it runs there is useful to know.

## By hand on the Mac

Real keys and mouse in Chrome, preview page of `e30c519`: it loads and says *Ready to use without the internet*, recognises a strong desktop and begins with full effects; drives by itself towards the Students' Union; getting out; map, search and *Walk there*; B walks along the way by itself (1.7 m a second); night and back; the tour. Only the preview's own server was asked for files. Not tried there this time: the introduction, and keys held down for driving (both done on this Mac in Phase 6B with the same program).

## Layout on small screens

Chrome on Linux with touch and the size of common devices. This is emulation.

| Window | Looked at | Result |
|---|---|---|
| Phone 390 × 844, 844 × 390 | start, settings, driving, walking, map, search, information, turning the phone | nothing cut off, no button under 44 px. [Picture](docs/phase6c-phone.jpg) |
| Tablet 768 × 1024, 1024 × 768 | same | same. [Picture](docs/phase6c-tablet.jpg) |

One finger looks round, two fingers zoom, tested with artificial touches. Turning the device keeps the place. After the graphics processor was taken away on purpose, the campus came back at the same place with the same effects and time of day.

## Starting quality

The campus looks at the size of the screen, the kind of pointer and the name of the graphics processor. What a visitor chooses in the settings is kept.

| Kind | Pixels drawn per point, at most | Shadow picture | Effects to begin with |
|---|---|---|---|
| Desktop with a strong graphics processor | 2 | 2048 | Full |
| Ordinary laptop | 1.5 | 2048 | Light |
| Tablet | 1.5 | 1024 | Light |
| Phone | 1.5 | 1024 | Off |
| No graphics processor | 1 | 1024 | Off |
| After a loss while starting | 1 | 512 | Off |

On a strong desktop nothing is reduced compared with Phase 6B. All three modes can be chosen on every device that supports them. During use the number of pixels is lowered when the picture becomes slow, as before.

## Measured speed

**Real device: Mac with M4 Pro, Chrome 158, window 1728 × 906 at 2 pixels per point.** Pictures a second on average / in the slowest 1 %, 6 seconds each, main gate, afternoon.

| Full | Light | Off | Full, driving to the Students' Union |
|---|---|---|---|
| 53 / 34 | 59 / 40 | 61 / 40 | 55 / 30 |

Phase 6B measured 46 / 12, 48 / 29 and 59 / 40 at the same place. The Mac was in use, so the difference proves nothing except that it has not become slower.

**Ordinary laptop, tablet, phone: not measured.** No such device was at hand, and numbers from simulators would be misleading.

## Long use

| Check | Result |
|---|---|
| Mac, the page open for 91 minutes, mostly in the background, driving, walking, night, tour | shapes 1,147 → 1,159, textures 688 → 690, script memory 476 → 457 MB. No error, graphics processor not lost |
| 200 rounds of everything a visitor does (`soak.js`, Linux) | 1,127 shapes and 683 textures before and after; memory 483 → 470 MB |
| Tab in the background and back | sound rests, held keys are released, the picture goes on |
| Heat, battery, phone calls, memory pressure on a phone | **not tested** |

## Trying it on a phone

Open <https://alexphilip01.github.io/rhul.html?test> after this version has been published, wait a minute and a half, touch the screen when asked, press **Copy results**. Nothing is sent anywhere.

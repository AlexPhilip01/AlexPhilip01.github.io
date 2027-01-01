# Phase 6C: known limitations

What does not work, is not known, or has not been tried. The limits of the campus model itself (estimated fronts, widths, doors, small defects O3 to O15, B2, B4, B9, B10) are unchanged and listed in [`PHASE6B_KNOWN_LIMITATIONS.md`](PHASE6B_KNOWN_LIMITATIONS.md).

## Not tried on a real device

| What | What was done instead |
|---|---|
| iPhone, iPad | Safari in Apple's simulators on a GitHub computer. The browser is the real one, the hardware is not: speed, heat, battery, memory limits, real fingers and the notch are **not tested** |
| Android phone, Android tablet | See [cross-device tests](PHASE6C_CROSS_DEVICE_TESTS.md). No real phone |
| Mac with Safari | Real Safari on a GitHub Mac (a virtual machine with an Apple graphics processor). Not on a desk, and not for longer than a few minutes |
| Windows with a graphics card | Real Chrome, Edge and Firefox on Windows Server 2025 at GitHub, **without a graphics processor**. Whether it runs fast on an ordinary Windows computer is not known |
| Windows 10 and 11 | Windows Server 2025 has the same core as Windows 11. Windows 10 was not tried |
| Mac with Intel chip | The package is built, not started. The package for Apple chips was installed and tested on a GitHub Mac |
| AppImage | Built, not started by the workflow. The .deb was installed and tested |
| Installing the web app on a phone's home screen | The conditions for installing are met (checked by Chrome itself). The step on a phone was not done |
| Hours of use, heat, battery | Only automated runs on a computer |
| Sound | Measured, not listened to |

There is a self-test for this: open <https://alexphilip01.github.io/rhul.html?test> on the device, wait a minute and a half, press **Copy results**.

## The packages are not signed

Neither Apple nor Microsoft has checked them, and both systems warn before the first start. Signing needs paid accounts in the owner's name. See the [release guide](PHASE6C_RELEASE_GUIDE.md#6-signing).

## How the offline copy behaves

- iPhones and iPads may delete the files of a page that has not been opened for some weeks, and an app on the home screen has its own storage: it has to be opened once with a connection.
- An update needs room for the changed files beside the old ones, a few hundred kilobytes to 5 MB.
- Full screen is not possible in Safari on iPhones, so the button is not shown there. The app on the home screen has no browser bars.
- Links to sources need a connection. Nothing else does.
- The desktop application does not look for new versions.

## Speed

- A computer without a graphics processor draws 1 to 6 pictures a second. It works, but it is no pleasure. Firefox on Linux without one draws fewer than one in five seconds: there, driving and walking by key failed the test.
- When a device takes the graphics processor away, the campus starts again at the same place, with a simpler picture if needed. After the third time while loading it gives up and says why.

## Rights that are still open

| What | State |
|---|---|
| University crest | Supplied by the owner, who reports permission. **No written permission is on file.** The university's brand page says that outside partners have to ask for the logo |
| Professor Chris Mitchell | Stays as a simulated character near the Bedford Building, as decided by the owner, with a notice that he has not taken part. **No consent from him is on file** |
| University's published maps | Outlines were read off them. The maps are not in the package. No written permission to trace is on file |
| Licence of the program | None has been granted. Others may look at the source but have no general right to reuse it. Only the owner can change that |

## Build tools

`npm audit` reports 8 warnings in the tools that pack the desktop application (7 moderate, 1 high). None of these tools is inside the application.

## Sources that no longer answer

Two of 109 addresses: an architect's page (404) and one page of the university's Spanish mirror (500). Eleven others refuse programs or answered unclearly and may open in a browser. See `still there` in the [source register](PHASE6C_EXTERNAL_SOURCE_REGISTER.csv).

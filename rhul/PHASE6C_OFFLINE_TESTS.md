# Phase 6C: tests without a connection

## 1. Desktop application

Installed from the finished package, like a visitor does it, and started with the connection cut. Test: `tests/desktop.js`. Workflow: `.github/workflows/rhul-release.yml`.

| System | Package | How the connection was cut | Result |
|---|---|---|---|
| macOS 15 on an Apple chip, GitHub | `…-mac-arm64.dmg`, copied to *Applications* | firewall rule for the user group that runs the application; `curl` in that group got no answer, outside it did | **21 of 21** |
| Windows Server 2025, GitHub | `…-win-x64.exe`, installed silently | firewall rule for the application | **21 of 21** |
| Ubuntu, GitHub | `…-linux-amd64.deb`, installed with `apt` | the computer's network removed for the process; `curl` got no answer | **21 of 21** |

Each run: it opens and the campus is ready; the connection is really gone, asked from inside the application; the page asked for nothing outside; an address outside is refused; no script errors; the page has no access to Node; the bridge has its five entries and nothing else; no file outside the package can be read; no browser bar or menu; crest, typeface and narration are there; the way out is there; four destinations are driven to; search; the professor near the Bedford Building; 117 places and 60 people near doors; the button closes it; a second start remembers sound and effects; it starts in full screen, leaves it and goes back.

On the way there one check failed on the Mac: the test waited 3.5 seconds for full screen, and the slow virtual Mac needed longer. The test now waits up to 40 seconds.

**Not started:** the Intel package for Macs, the .zip packages, the AppImage. **Not tried:** a real Windows computer, a real Linux desktop, wireless switched off by hand.

**Signatures.** macOS: ad-hoc signature, intact; Apple's check says *rejected*, as expected without notarising. Windows: *NotSigned*.

## 2. Web app

Test: `tests/offline_web.py`. A real Chrome on Linux and a small web server. “Without a connection” means that the server is stopped **and** the browser is set off line.

| No. | Check in the brief | Result |
|---|---|---|
| 1 | First visit with a connection | It says *not ready* until all 104 files are stored; then *Ready to use without the internet*. Every file is compared with its SHA-256 before it counts |
| 2 | Installing | Chrome finds nothing that prevents it. The step on a phone: **not tested** |
| 3 | Start without a connection | Starts, with introduction and narration |
| 4 | Loading again without a connection | Works |
| 5 | Using it without a connection | Drives to the Students' Union, search, professor, no request outside |
| 6 | Update | The old version runs to the end; only the changed files are fetched; the next start uses the new one, off line too |
| 7 | Download that breaks off | After 25 files it says so and does not claim to be ready. *Save* fetches the other 79 only |
| 8 | Too little room | It says how much is needed and goes on with a connection |
| 9 | No connection and never saved | A page explains what to do |

**28 of 28 right** in one complete run on these files, 2 January 2027.

In the real browsers the same was tried in short, “it opens with the web server switched off”: Chrome, Edge, Firefox and Safari, all passed.

## 3. How it is kept honest

- `precache.json` lists every file the campus needs, with size and checksum. The tools stop if it does not match.
- The service worker answers from one complete version only, never from a mixture.
- The word *ready* appears only after all checksums were right.

## 4. Does anything still come from outside?

No. Three.js and the typeface used to come from cdnjs and Google; both are in the package now. All 54 addresses in the program are links or credits: see the [dependency register](PHASE6C_THIRD_PARTY_DEPENDENCY_REGISTER.md).

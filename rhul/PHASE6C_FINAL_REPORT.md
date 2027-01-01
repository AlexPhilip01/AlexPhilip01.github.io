# Phase 6C: final report

1 and 2 January 2027. Built by Alex Philip. An independent project, not an official service of Royal Holloway, University of London.

Branch `rhul-phase6c-cross-device-offline-release`, from the Phase 6B commit `483ee51`. Version 6.3.0. `main` was not touched and is on `c9fc2de8f60ec3c7b2d9d4c833e6474bfac8882e`: that is the way back. (The brief says that Phase 6B was not merged. It had been, earlier on 1 January, on the owner's word.)

**In short.** One program now comes in three forms: the web page, a web app that installs and works without a connection, and a desktop application for macOS, Windows and Linux. All three use the same files, checked by the same checksums. The desktop application was installed and used with the connection cut on all three systems. **No phone, tablet, Windows computer or Mac with Safari was touched by hand**, so no claim is made for those. The packages are **not signed**.

Other reports: [devices](PHASE6C_CROSS_DEVICE_TESTS.md) · [without a connection](PHASE6C_OFFLINE_TESTS.md) · [installing](PHASE6C_INSTALLATION_GUIDE.md) · [releasing](PHASE6C_RELEASE_GUIDE.md) · [limitations](PHASE6C_KNOWN_LIMITATIONS.md) · [every file](PHASE6C_COMPLETE_FILE_INVENTORY.csv) · [photographs and media](PHASE6C_PHOTOGRAPH_AND_MEDIA_REGISTER.csv) · [sources](PHASE6C_EXTERNAL_SOURCE_REGISTER.csv) · [software](PHASE6C_THIRD_PARTY_DEPENDENCY_REGISTER.md)

## 1. Defects found and corrected

| No. | Priority | Defect | Now |
|---|---|---|---|
| C1 | P0 | **The campus did not start in Safari**, on the public page too: reading back the painted skin of the professor stopped everything | Painted in ordinary memory. Passed in Safari and on the simulated iPhone and iPad |
| C2 | P1 | If a device takes the graphics processor away while loading, the page stopped with an unreadable message | Starts again by itself, simpler, at most twice; then it says what to do |
| C3 | P1 | If that happened during use, the picture stayed black | A message, and the campus comes back at the same place with the same settings |
| C4 | P1 | Three.js and the typeface came from other companies' servers; without them nothing worked | Both are in the package |
| C5 | P2 | A phone held sideways was taken for a desktop computer | Recognised as a phone |
| C6 | P2 | Effects and colour were forgotten after closing | Remembered on the device |
| C7 | P3 | A source link in the Shilling Building's panel led nowhere | Leads to the university's present page |

## 2. What is new

- **Web app:** manifest, icons, service worker, file list with checksums, updates that fetch only what changed, a page for “never saved”, messages for broken downloads and too little room. Under *Settings → Screen and device*.
- **Desktop application:** Electron 45. Opens in full screen without any browser bar; F11, a button and the usual keys lead out. The page runs in a sandbox without Node; four requests to the main program, each checked; every address outside the package is refused.
- **Five starting qualities**, from a strong desktop to a computer without graphics hardware. The quality on a desktop is unchanged.
- **Workflow on GitHub** that builds, installs and tests everything and puts it in a draft release.
- **Registers:** 498 files, 170 pictures and sounds, 113 source entries, all software and every outside address.

Nothing was removed. Professor Chris Mitchell is still near the Bedford Building, and not in the introduction. The campus data, buildings, roads and people were not changed.

## 3. Tests of Phase 6B repeated

On the corrected program, Chrome on Linux.

| Area | Result | Phase 6B |
|---|---|---|
| Guided tour | 17 of 17 stops | same |
| Drive There | 117 there, 117 back; on 3 ways back the car had to be set free | same |
| Walking | 182 reached; one, the Munro Fox Laboratory, only as near as possible; 3 routes end with a step in height | same |
| 30 drives with all traffic | 30 arrived | same |
| Public streets, mini-roundabouts, car park 9 | 17 of 17, 15 of 15, 33 of 33 | same |
| Shuttle, an hour | stops, boarding and leaving work | same |
| People and vehicles, 3 × 40 minutes | 0 contacts, 0 near misses, 0 vehicles through each other, 0 red lights | 0, 1, 0, 0 in 40 minutes |
| Sports, wildlife, football | no fault | same |
| Doors and signs | 131 doors, 36 of 36 signs | same |
| Wheels over the kerb line | 182 m of 38.7 km | same |
| Memory after 200 rounds | unchanged | same |
| Interface, seven window sizes, 15 states each | nothing cut off, nothing overlapping, no small button | same |
| Keyboard and controls | **38 of 41**, twice. Failed: “W drives”, “B walks by itself”, “night chosen”. The Linux computer drew one picture in three to seven seconds that day, **with the Phase 6B version just the same**, so they ran out of time. On the Mac walking by itself went at 1.7 m/s and night came in 2 s | 40 of 41 |
| Pause, vehicles, games by keyboard | 24 of 25: “the score moves” failed, no point was played in its time | same |
| Introduction | **177 of 177**. In the first run 174: three checks take a photograph or the voice away, and the new offline copy brought them back from its store. The test now switches that store off; those parts were repeated and passed | 177 of 177 |
| Script errors | none | none |

## 4. Acceptance, line by line

| Demand | State |
|---|---|
| Web app at the same address | Ready. **Not published yet** |
| Desktop application without a connection | Done and tested: macOS, Windows, Linux, 21 of 21 each |
| Installable web app, seven checks | Done; installing on a real phone not tested |
| Real-device list | One of nine done: macOS Chrome. The others: **NOT TESTED** |
| Long use on phones, heat, battery | **NOT TESTED** |
| Inventory, media, source and software registers | Done. 21 files carry an open question, all named |
| Source archive, web-server files, checksums | Done. The archive was unpacked, its checksums compared and the application prepared from it |
| Signed or notarised | **No** |
| Published, public page checked | After the owner's decision, see 6 |

## 5. Commits

| Commit | Purpose |
|---|---|
| `315ce84` | Three.js and typeface in the package, qualities for devices, web app, desktop application, workflow |
| `c22de8a` | File list on Windows; check of source addresses |
| `7a7fd97` | Registers; the page says why it did not start |
| `b9ccc32` | Simulated iPhone, iPad and Android |
| `02b222f` | Correction for Safari (C1) |
| `e30c519` | Starting again after a loss while loading (C2), guides, software register, archives |
| `55d428d`, `34726b0`, `be375b4` | Tests: connection cut for the application only, smaller emulator, full screen |
| the last one | Reports and final registers |

## 6. What is left to decide

The brief allows merging “once all acceptance tests pass”. Eight of nine devices in its list could not be tried, so that condition is not met to the letter, and the merge was **not** done without asking. Points in favour of publishing: the page that is public now does not work in Safari, this one does; nothing that worked before was lost; and going back takes one command.

Still open from before: written permission for the crest, the professor's consent, somebody who listens to the sound, and a licence for the program.

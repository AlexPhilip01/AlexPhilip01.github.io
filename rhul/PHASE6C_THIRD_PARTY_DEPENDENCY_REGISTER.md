# Phase 6C: software, fonts, packages and outside addresses

Written by `rhul/tools/write_6c_dependencies.py` from the files themselves. Photographs, sounds and map data are in the other two registers.

## 1. What the campus needs while it runs

| What | Version | Licence | Where | Changed? | Checksum (SHA-256) |
|---|---|---|---|---|---|
| Three.js | r128 (npm `three` 0.128.0) | MIT, © 2010–2021 three.js authors; text in `rhul/vendor/three/LICENSE` | `rhul/vendor/three/three.min.js` | no | `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2` |
| Manrope, Latin | `@fontsource-variable/manrope` 6.0.1 | SIL Open Font Licence 1.1; text in `rhul/vendor/manrope/LICENSE` | `rhul/vendor/manrope/manrope-latin-wght-normal.woff2` | no | `9287eb2e466fa0005bc4a974f6fd83cb357031e7684d877371e2afd7e3773750` |
| Manrope, Latin extended | `@fontsource-variable/manrope` 6.0.1 | SIL Open Font Licence 1.1; text in `rhul/vendor/manrope/LICENSE` | `rhul/vendor/manrope/manrope-latin-ext-wght-normal.woff2` | no | `e6764cc24e3edebb21b0d01d20bde9687fa1724c07be27c43f242645dce5b11c` |

Nothing else. All three files are in the repository, so the page asks no other server for anything. Before this phase they came from cdnjs and Google Fonts. The
Three.js file is the same as the one from cdnjs, byte for byte.

**Desktop application only:** Electron 45.8.3 (MIT; it contains Chromium and Node.js, whose licences are in `LICENSES.chromium.html` beside the installed program).

**Voice of the introduction:** a finished recording in `rhul/assets/audio`; the program that spoke it is not part of the game. See `PHASE6A_ASSETS.md`.

## 2. What is needed only to build or test

| What | Version | Licence | For |
|---|---|---|---|
| Electron | 45.8.3 | MIT | The desktop application |
| electron-builder | 26.18.0 | MIT | Packing the installers |
| playwright-core | 1.63.0 | Apache-2.0 | Test of the installed application |
| Playwright, Selenium (Python) | newest when run | Apache-2.0 | Tests of the web page |
| Python 3 with numpy, scipy, OpenCV, scikit-image, shapely, pyproj, Pillow | newest when run | BSD, Apache-2.0, MIT, HPND | Making the campus data and icons again |
| GitHub Actions: checkout, setup-node, upload-artifact, download-artifact | v4 | MIT | Building and testing on GitHub |

`rhul/desktop/package-lock.json` fixes 288 packages for the build. None of them except Electron goes into the application. Their licences:
MIT (217), ISC (35), BSD-3-Clause (9), BlueOak-1.0.0 (9), Apache-2.0 (7), BSD-2-Clause (5), Python-2.0 (1), WTFPL OR ISC (1), WTFPL (1), 0BSD (1), (MIT OR CC0-1.0) (1), (WTFPL OR MIT) (1).

`npm audit` on 1 January 2027 reported 8 warnings in these build tools (7 moderate, 1 high, in `tar`). They concern the computer that builds, not the
application: the packed application holds no npm package.

## 3. Outside addresses in the files that run

54 addresses. **Runtime dependencies: 0.** attribution: 47, optional: 5, documentation: 1, name only: 1. No address is requested by itself: the tests watched every request of the
page (`tests/offline_web.py`) and of the desktop application (`tests/desktop.js`), and the desktop application refuses any other request.

- **runtime**: needed for the campus to work. There are none.
- **build**: only `registry.npmjs.org` and GitHub, through the tools in section 2.
- **documentation**: text inside a library. **attribution**: credit or source, opens only by a click. **optional**: link to the project or its author.

| Class | Address | In | Note |
|---|---|---|---|
| documentation | http://www.w3.org/1999/xhtml | rhul/vendor/three/three.min.js | comment or text inside Three.js; never requested |
| name only | http://www.w3.org/2000/svg | rhul.html, rhul/assets/contours-orange.svg, rhul/assets/contours.svg | the name of a format (SVG, XHTML); never requested |
| optional | https://alexphilip01.github.io | rhul/desktop/package.json | link to the project or its author, opened only by a click |
| optional | https://alexphilip01.github.io/rhul-digital-campus-og.jpg | rhul.html | picture for previews in other websites; read by them, not by the page |
| optional | https://alexphilip01.github.io/rhul.html | rhul.html, rhul/desktop/package.json, rhul/js/info.js | link to the project or its author, opened only by a click |
| attribution | https://britishlistedbuildings.co.uk/101028947 | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://britishlistedbuildings.co.uk/101189442-royal-holloway-college-statue-in-north-quadrangle-runnymede-englefield-green-east-ward | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://britishlistedbuildings.co.uk/101294234-royal-holloway-college-entrance-gates-and-lodge-runnymede-englefield-green-east-ward | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://britishlistedbuildings.co.uk/101378057-royal-holloway-college-swimming-pool-south-west-of-main-building-runnymede-englefield-green-east-ward | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://bustimes.org/services/8-slough-queensmere-heathrow-terminal-5 | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://chrismitchell.net/ | rhul/js/professor.js | source of a statement in the professor's panel, opened only by a click |
| attribution | https://commons.wikimedia.org/wiki/File:Founder%27s_Building,_Royal_Holloway,_University_of_London_-_Diliff.jpg | rhul.html, rhul/js/intro.js | the credit of a photograph or of map data |
| attribution | https://commons.wikimedia.org/wiki/File:View_of_Davidson_Building_at_night,_RHUL.jpg | rhul.html, rhul/js/intro.js | the credit of a photograph or of map data |
| attribution | https://creativecommons.org/licenses/by-sa/3.0/ | rhul.html, rhul/js/intro.js | the credit of a photograph or of map data |
| attribution | https://creativecommons.org/licenses/by-sa/4.0/ | rhul.html, rhul/js/intro.js | the credit of a photograph or of map data |
| attribution | https://en.wikipedia.org/wiki/Founder%27s_Building | rhul/js/info.js | source shown in an information panel, opened only by a click |
| optional | https://github.com/AlexPhilip01/alexphilip01.github.io/tree/main/rhul | rhul.html | link to the project or its author, opened only by a click |
| attribution | https://historicengland.org.uk/listing/the-list/list-entry/1028946 | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://intranet.royalholloway.ac.uk/students/campus-life/sport/accessibility.aspx | rhul/js/facts.js | source shown in an information panel, opened only by a click |
| attribution | https://royalholloway.ac.uk/about-us/more/how-to-find-us | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://royalholloway.ac.uk/media/1n5n0xlk/ponds-and-streams.pdf | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://venue.royalholloway.ac.uk/media/jkhnve3r/animals-on-campus-policy-with-cover-sheet-2025.pdf | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://victorianweb.org/art/architecture/holloway/1.html | rhul/js/info.js, rhul/js/landmarks.js | source shown in an information panel, opened only by a click |
| attribution | https://virtualexperience.royalholloway.ac.uk/file_hosting/virtual-tour-2025/life.html | rhul/js/info.js, rhul/js/landmarks.js | source shown in an information panel, opened only by a click |
| attribution | https://virtualexperience.royalholloway.ac.uk/file_hosting/virtual-tour-2025/study.html | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://weddings.royalholloway.ac.uk/media/vuvinfk3/campus-map-pad-2024-2025.pdf | rhul/js/facts.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/ | rhul/js/facts.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/bedford-building | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/emily-wilding-davison-building | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/gowar | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-founders-square-to-sports-centre-via-accommodation-blocks-and-the-hub | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/route-from-sports-centre-via-accommodation-blocks-and-the-hub-to-the-founders-square | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.accessable.co.uk/royal-holloway-university-of-london/access-guides/students-union | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.firstbus.co.uk/berkshire-thames-valley/plan-journey/timetables/?operator=1&service=8 | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.greenspace.co.uk/timber-sculptures-2/ | rhul/js/info.js | source shown in an information panel, opened only by a click |
| optional | https://www.linkedin.com/in/alexphilip170803/ | rhul.html | link to the project or its author, opened only by a click |
| attribution | https://www.openstreetmap.org/copyright | rhul/data/environment.json | the credit of a photograph or of map data |
| attribution | https://www.openstreetmap.org/node/6785718775 | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.openstreetmap.org/relation/20173407 | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk | rhul.html | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/about-us/art-collections-and-archives/picture-gallery/history-of-the-college/ | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/about-us/news/hrh-the-princess-royal-opens-the-new-emily-wilding-davison-building-at-royal-holloway | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/about-us/our-history/our-story/our-mascot-colossus/ | rhul/js/info.js, rhul/js/landmarks.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/2019/historyofisg.pdf | rhul/js/info.js, rhul/js/professor.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/24372/10-11_final.pdf.pdf | rhul/js/professor.js | source of a statement in the professor's panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/bqnesw1s/9591-estates-car-park-map.pdf | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/ipgehehh/woodland-trail.pdf | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf | rhul/js/facts.js, rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/o3kd5zcu/campus-map-august-2025.pdf | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/media/uawhhq2p/24-25_isg_newsletter_interactive.pdf | rhul/js/professor.js | source of a statement in the professor's panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/research-and-education/subjects/information-security/contact-us | rhul/js/professor.js | source of a statement in the professor's panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/student-life/our-campus/ | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/student-life/our-campus/explore-the-campus/campus-investment/the-beatrice-shilling-building | rhul/js/info.js | source shown in an information panel, opened only by a click |
| attribution | https://www.royalholloway.ac.uk/student-life/our-campus/explore-the-campus/places-of-interest/the-emily-wilding-davison-building/ | rhul/js/landmarks.js | source shown in an information panel, opened only by a click |

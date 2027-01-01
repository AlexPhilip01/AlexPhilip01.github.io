"""Writes PHASE6C_THIRD_PARTY_DEPENDENCY_REGISTER.md: everything that is not this project's own, and every outside address in the files that run.
python3 rhul/tools/write_6c_dependencies.py   (from the root of the repository; stops with an error if an address has no class)"""
import collections, hashlib, json, os, re, subprocess, sys
L = json.load(open('rhul/desktop/package-lock.json', encoding='utf-8'))['packages']; D = json.load(open('rhul/desktop/package.json'))['devDependencies']
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest(); pk = [(k.split('node_modules/')[-1], v) for k, v in L.items() if k]
lic = collections.Counter(v.get('license', 'not stated') if isinstance(v.get('license', ''), str) else 'see package' for _, v in pk); ver = lambda n: L['node_modules/' + n]['version']
RUN = [f['path'] for f in json.load(open('rhul/precache.json'))['files']] + ['rhul-sw.js', 'rhul/precache.json', 'rhul/desktop/main.js', 'rhul/desktop/preload.js', 'rhul/desktop/package.json']
W = {} # address -> files
for p in RUN:
    if p.endswith(('.js', '.html', '.json', '.css', '.svg')):
        for u in re.findall(r"https?://[^\s\"'`<>\\]+", open(p, encoding='utf-8', errors='replace').read()): W.setdefault(u.rstrip('.,;)').replace('&amp;', '&'), set()).add(p)
def kind(u, fs):
    if 'vendor/three' in ' '.join(fs) and len(fs) == 1: return 'documentation', 'comment or text inside Three.js; never requested'
    if 'w3.org' in u: return 'name only', 'the name of a format (SVG, XHTML); never requested'
    if 'creativecommons.org' in u or 'commons.wikimedia.org' in u or 'openstreetmap.org/copyright' in u or 'nationalarchives' in u or 'opendatacommons' in u: return 'attribution', 'the credit of a photograph or of map data'
    if 'og.jpg' in u: return 'optional', 'picture for previews in other websites; read by them, not by the page'
    if 'alexphilip01.github.io' in u or 'github.com' in u or 'linkedin.com' in u: return 'optional', 'link to the project or its author, opened only by a click'
    if 'rhul/js/professor.js' in fs and len(fs) == 1: return 'attribution', 'source of a statement in the professor\'s panel, opened only by a click'
    if any(h in u for h in ('royalholloway.ac.uk', 'historicengland', 'britishlistedbuildings', 'wikipedia', 'accessable', 'victorianweb', 'bustimes', 'firstbus', 'greenspace', 'openstreetmap')): return 'attribution', 'source shown in an information panel, opened only by a click'
    if 'localhost' in u or 'example' in u or '127.0.0.1' in u: return 'name only', 'pattern in the program; nothing outside'
    return None, ''
rows = []; bad = []
for u, fs in sorted(W.items()):
    k, why = kind(u, fs); bad.append(u) if not k else rows.append((k, u, ', '.join(sorted(os.path.relpath(f, '.') for f in fs)), why))
if bad: sys.exit('no class for:\n' + '\n'.join(bad))
n = collections.Counter(r[0] for r in rows); T = 'rhul/vendor/three/three.min.js'
out = f"""# Phase 6C: software, fonts, packages and outside addresses

Written by `rhul/tools/write_6c_dependencies.py` from the files themselves. Photographs, sounds and map data are in the other two registers.

## 1. What the campus needs while it runs

| What | Version | Licence | Where | Changed? | Checksum (SHA-256) |
|---|---|---|---|---|---|
| Three.js | r128 (npm `three` 0.128.0) | MIT, © 2010–2021 three.js authors; text in `rhul/vendor/three/LICENSE` | `{T}` | no | `{sha(T)}` |
""" + ''.join(f"| Manrope, {t} | `@fontsource-variable/manrope` 6.0.1 | SIL Open Font Licence 1.1; text in `rhul/vendor/manrope/LICENSE` | `{p}` | no | `{sha(p)}` |\n" for t, p in (('Latin', 'rhul/vendor/manrope/manrope-latin-wght-normal.woff2'), ('Latin extended', 'rhul/vendor/manrope/manrope-latin-ext-wght-normal.woff2'))) + f"""
Nothing else. All three files are in the repository, so the page asks no other server for anything. Before this phase they came from cdnjs and Google Fonts. The
Three.js file is the same as the one from cdnjs, byte for byte.

**Desktop application only:** Electron {ver('electron')} (MIT; it contains Chromium and Node.js, whose licences are in `LICENSES.chromium.html` beside the installed program).

**Voice of the introduction:** a finished recording in `rhul/assets/audio`; the program that spoke it is not part of the game. See `PHASE6A_ASSETS.md`.

## 2. What is needed only to build or test

| What | Version | Licence | For |
|---|---|---|---|
| Electron | {ver('electron')} | MIT | The desktop application |
| electron-builder | {ver('electron-builder')} | MIT | Packing the installers |
| playwright-core | {ver('playwright-core')} | Apache-2.0 | Test of the installed application |
| Playwright, Selenium (Python) | newest when run | Apache-2.0 | Tests of the web page |
| Python 3 with numpy, scipy, OpenCV, scikit-image, shapely, pyproj, Pillow | newest when run | BSD, Apache-2.0, MIT, HPND | Making the campus data and icons again |
| GitHub Actions: checkout, setup-node, upload-artifact, download-artifact | v4 | MIT | Building and testing on GitHub |

`rhul/desktop/package-lock.json` fixes {len(pk)} packages for the build. None of them except Electron goes into the application. Their licences:
{', '.join(f'{k} ({v})' for k, v in lic.most_common())}.

`npm audit` on 1 January 2027 reported 8 warnings in these build tools (7 moderate, 1 high, in `tar`). They concern the computer that builds, not the
application: the packed application holds no npm package.

## 3. Outside addresses in the files that run

{len(rows)} addresses. **Runtime dependencies: 0.** {', '.join(f'{k}: {v}' for k, v in n.most_common())}. No address is requested by itself: the tests watched every request of the
page (`tests/offline_web.py`) and of the desktop application (`tests/desktop.js`), and the desktop application refuses any other request.

- **runtime**: needed for the campus to work. There are none.
- **build**: only `registry.npmjs.org` and GitHub, through the tools in section 2.
- **documentation**: text inside a library. **attribution**: credit or source, opens only by a click. **optional**: link to the project or its author.

| Class | Address | In | Note |
|---|---|---|---|
""" + ''.join(f'| {k} | {u} | {f} | {w} |\n' for k, u, f, w in rows)
open('rhul/PHASE6C_THIRD_PARTY_DEPENDENCY_REGISTER.md', 'w', encoding='utf-8').write(out); print(len(rows), 'addresses', dict(n), len(pk), 'packages')

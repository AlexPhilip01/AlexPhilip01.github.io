"""Makes the two downloadable archives: python3 rhul/tools/make_packages.py <output folder>   (from a clean checkout)
RHUL_Digital_Campus_Source.zip   every file of the project that git knows, in its folders, with a README and SHA256SUMS.txt
RHUL_Digital_Campus_PWA.zip      only what a web server has to hand out (the files of precache.json, the service worker and the list itself)
The same commit always gives the same bytes: fixed order, fixed dates. Checksums of the archives go to SHA256SUMS-archives.txt."""
import hashlib, json, os, re, subprocess, sys, zipfile
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
git = lambda *a: subprocess.run(['git', '-c', 'core.quotepath=false', *a], capture_output=True, text=True, check=True).stdout.splitlines()
RHUL = re.compile(r'^(rhul/|rhul[-.]|\.github/workflows/rhul)'); ALL = sorted(git('ls-files')); SRC = [f for f in ALL if RHUL.match(f)]; commit = git('rev-parse', 'HEAD')[0]; v = json.load(open('rhul/version.json'))['version']
if git('status', '--porcelain', '--', *['rhul', 'rhul.html', 'rhul-sw.js']): sys.exit('there are changes that have not been committed')
subprocess.run([sys.executable, 'rhul/tools/make_precache.py', '--check'], check=True)
NOTE = 'Built by Alex Philip. An independent project, not an official service of Royal Holloway, University of London, and not endorsed by it.'
SOURCE = f"""# RHUL Digital Campus {v}: complete source

{NOTE}

Commit `{commit}` of <https://github.com/AlexPhilip01/AlexPhilip01.github.io>. {len(SRC)} files in the folders of the repository, plus this README.md and SHA256SUMS.txt.

## Run it in a browser

Needed: any web server on this computer. With Python 3:

    python3 -m http.server 8000

in this folder, then open <http://localhost:8000/rhul.html>. Opening rhul.html by a double click does not work: browsers do not load modules from files.
No connection is needed, and there is no build step.

## Build the desktop application

Needed: Node.js 22 and, for the first step only, a connection.

    cd rhul/desktop
    npm ci
    node node_modules/electron/install.js
    npm run mac        (on macOS: .dmg and .zip)
    npm run win        (on Windows: installer .exe)
    npm run linux      (on Linux: .AppImage and .deb)

The results are in rhul/desktop/dist. `npm start` opens it without packing. Signing and notarising: rhul/PHASE6C_RELEASE_GUIDE.md.

## After changing a file that the campus needs

    python3 rhul/tools/make_precache.py

## Make the campus data again (only after changing the tools)

    pip install numpy scipy opencv-python-headless scikit-image shapely pyproj

and the commands in rhul/README.md, section 1.

## Check the files

    sha256sum -c SHA256SUMS.txt          (Linux)
    shasum -a 256 -c SHA256SUMS.txt      (macOS)

## What is where

- rhul.html, rhul-sw.js: page and service worker. rhul/js: program. rhul/data: campus data. rhul/assets: photographs, narration, crest. rhul/vendor: Three.js and typeface.
- rhul/tools: everything that makes the data, with its sources in rhul/tools/source, and the tests in rhul/tools/tests.
- rhul/desktop: desktop application. .github/workflows/rhul-release.yml: building and testing on GitHub.
- rhul/PHASE6C_*: list of every file, photographs, sources and licences, and the reports. rhul-classic.html: the page before the reconstruction.

## What is not here

- {len(ALL) - len(SRC)} files of the same repository that belong to Alex Philip's portfolio and not to the campus.
- Original tiles of the height survey, the university's maps, and photographs that were only looked at: large, or not ours to pass on. Their addresses are in rhul/PHASE6C_EXTERNAL_SOURCE_REGISTER.csv.
- node_modules, app and dist of the desktop application: made by the commands above.

Licences: rhul/PHASE6C_THIRD_PARTY_DEPENDENCY_REGISTER.md and the registers beside it. The program itself has no open licence. The crest belongs to the university.
"""
PWA = f"""# RHUL Digital Campus {v}: files for a web server

{NOTE}

Put everything except this README.md and SHA256SUMS.txt at the root of a website with https. The address is then https://<website>/rhul.html.
The page is installable and keeps itself for use without a connection. The service worker rhul-sw.js must stay beside rhul.html.
Commit `{commit}`. Licences: see the source package.
"""
def pack(name, top, files, readme):
    sums = []; p = os.path.join(OUT, name)
    with zipfile.ZipFile(p, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def add(n, b):
            i = zipfile.ZipInfo(top + '/' + n, (2027, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; i.create_system = 3; z.writestr(i, b)
            if n != 'SHA256SUMS.txt': sums.append(f'{hashlib.sha256(b).hexdigest()}  {n}\n')
        add('README.md', readme.encode())
        for f in files: add(f, open(f, 'rb').read())
        add('SHA256SUMS.txt', ''.join(sums).encode())
    h = hashlib.sha256(open(p, 'rb').read()).hexdigest(); print(h, name, len(files) + 2, 'files', round(os.path.getsize(p) / 1e6, 1), 'MB'); return f'{h}  {name}\n'
run = sorted({f['path'] for f in json.load(open('rhul/precache.json'))['files']} | {'rhul-sw.js', 'rhul/precache.json', 'rhul/vendor/three/LICENSE', 'rhul/vendor/manrope/LICENSE'})
open(os.path.join(OUT, 'SHA256SUMS-archives.txt'), 'w').write(pack('RHUL_Digital_Campus_Source.zip', 'RHUL_Digital_Campus_Source', SRC, SOURCE) + pack('RHUL_Digital_Campus_PWA.zip', 'RHUL_Digital_Campus_PWA', run, PWA))

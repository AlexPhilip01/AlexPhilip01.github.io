"""Lists every file the program needs while it runs, with size and SHA-256, in precache.json. The offline copy in the browser, the desktop application and the packages are all made from this one list.
python3 tools/make_precache.py          write it (after every change to the program)
python3 tools/make_precache.py --check  fail if it is out of date or a file is missing"""
import glob, hashlib, json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); os.chdir(ROOT)
def read(p): return open(p, encoding='utf-8').read()
def find(p): return sorted(f.replace(os.sep, '/') for f in glob.glob(p))
V = json.loads(read('rhul/version.json'))
files = ['rhul.html', 'rhul-icon.png', 'rhul/intro.css', 'rhul/manifest.json', 'rhul/offline.html', 'rhul/version.json'] + find('rhul/js/*.js') + ['rhul/vendor/three/three.min.js'] + find('rhul/vendor/manrope/*.woff2') \
    + ['rhul/data/' + n for n in ('bear.json', 'campus.json', 'entrances.json', 'environment.json', 'landcover.png', 'terrain.json', 'terrain_far.bin', 'terrain_near.bin', 'walk.json')] \
    + ['rhul/assets/' + n for n in ('Royal-Holloway-RHUL-logo.png', 'contours.svg', 'contours-orange.svg', 'vehicles.json')] + find('rhul/assets/intro/*') + find('rhul/icons/*.png')
# anything that the page names and that is not in the list is a mistake
text = read('rhul.html') + read('rhul/intro.css'); named = set(re.findall(r'(?:src|href)="(rhul/[^"#?]+)"', text)) | {'rhul/vendor/' + m for m in re.findall(r'url\(rhul/vendor/([^)]+)\)', text)}; missing = [n for n in sorted(named) if n not in files]
if missing: sys.exit('named in rhul.html but not in the list: ' + ', '.join(missing))
L = [{'path': f, 'size': os.path.getsize(f), 'sha256': hashlib.sha256(open(f, 'rb').read()).hexdigest()} for f in files]
ver = hashlib.sha256(''.join(f['path'] + f['sha256'] for f in L).encode()).hexdigest()[:12]; out = json.dumps({'name': V['version'], 'version': ver, 'files': L}, indent=0) + '\n'
if '--check' in sys.argv: sys.exit(0 if read('rhul/precache.json') == out else 'precache.json is out of date: run tools/make_precache.py')
open('rhul/precache.json', 'w', encoding='utf-8', newline='\n').write(out); print(len(L), 'files,', round(sum(f['size'] for f in L) / 1048576, 2), 'MB, version', V['version'], ver)

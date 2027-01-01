"""Is every file on the web server the right one? python3 rhul/tools/check_deployed.py https://alexphilip01.github.io/
Fetches each file of precache.json, the list itself and the service worker, and compares checksums with this checkout."""
import concurrent.futures as cf, hashlib, json, os, sys, time, urllib.parse, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); base = sys.argv[1]; L = [f['path'] for f in json.load(open(os.path.join(ROOT, 'rhul/precache.json')))['files']] + ['rhul/precache.json', 'rhul-sw.js']
def one(p):
    try:
        with urllib.request.urlopen(urllib.request.Request(base + urllib.parse.quote(p) + f'?check={int(time.time())}', headers={'User-Agent': 'RHUL-check'}), timeout=60) as r: b = r.read()
    except Exception as e: return p, str(e)
    return p, None if hashlib.sha256(b).digest() == hashlib.sha256(open(os.path.join(ROOT, p), 'rb').read()).digest() else 'different'
with cf.ThreadPoolExecutor(8) as x: R = list(x.map(one, L))
bad = [r for r in R if r[1]]; print(len(R) - len(bad), 'of', len(R), 'files right', *bad, sep='\n  '); sys.exit(1 if bad else 0)

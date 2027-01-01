"""Is every source still there? Asks for each address in registers/addresses.txt once and writes: status, final address, type. python3 tools/check_links.py <output.csv>"""
import concurrent.futures as cf, csv, os, sys, urllib.request, urllib.error
L = [l.strip() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'registers', 'addresses.txt'), encoding='utf-8') if l.strip()]
def ask(u):
    for a in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) RHUL-Digital-Campus link check', 'Accept': '*/*'}), timeout=30) as r: return [u, r.status, r.geturl(), r.headers.get('content-type', '').split(';')[0]]
        except urllib.error.HTTPError as e: return [u, e.code, '', '']
        except Exception as e: out = [u, 'no answer: ' + str(e)[:80], '', '']
    return out
with cf.ThreadPoolExecutor(6) as p: R = list(p.map(ask, L))
with open(sys.argv[1], 'w', newline='', encoding='utf-8') as f: w = csv.writer(f); w.writerow(['address', 'answer', 'final address', 'type']); w.writerows(R)
print(sum(r[1] == 200 for r in R), 'of', len(R), 'answer'); [print(r[1], r[0]) for r in R if r[1] != 200]

# The website in a real, unmodified browser, driven through its own WebDriver: python browsers.py <chrome|edge|firefox|safari|ios|ipad> <folder of the site> [picture prefix]
# It loads the campus, drives, walks, searches, changes the effects, saves the offline copy, and then does without the web server.
import functools, http.server, json, os, platform, sys, threading, time
from selenium import webdriver
which, ROOT = sys.argv[1], os.path.abspath(sys.argv[2]); PRE = sys.argv[3] if len(sys.argv) > 3 else None; PORT = 8191; URL = f'http://localhost:{PORT}/rhul.html'; bad = []; n = 0
def ok(name, v, note=''):
    global n; n += 1; print(('  ok   ' if v else '  FAIL ') + name, note, flush=True)
    if not v: bad.append(name)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json'}
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
    def do_GET(s):
        try: super().do_GET()
        except OSError: pass
http.server.ThreadingHTTPServer.allow_reuse_address = True; srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
if which in ('chrome', 'edge'):
    o = webdriver.ChromeOptions() if which == 'chrome' else webdriver.EdgeOptions(); [o.add_argument(a) for a in ('--window-size=1280,800', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist')]; d = (webdriver.Chrome if which == 'chrome' else webdriver.Edge)(options=o)
elif which == 'firefox': o = webdriver.FirefoxOptions(); o.set_preference('webgl.force-enabled', True); d = webdriver.Firefox(options=o); d.set_window_size(*((800, 560) if sys.platform == 'linux' else (1280, 800))) # the Linux machine has no graphics hardware: smaller, or it draws less than a picture a second
elif which == 'safari': d = webdriver.Safari(); d.set_window_size(1280, 800)
else:
    o = webdriver.SafariOptions(); o.set_capability('platformName', 'iOS'); o.set_capability('safari:useSimulator', True); o.set_capability('safari:deviceType', 'iPhone' if which == 'ios' else 'iPad'); d = webdriver.Safari(options=o)
js = d.execute_script
def wait(cond, t, why):
    end = time.time() + t
    while time.time() < end:
        try:
            if js('try{return !!(' + cond + ')}catch(e){return false}'): return True
        except Exception as e: last = e
        if js('return !!window.rhulFailed'): break
        time.sleep(1)
    print('       waited in vain for: ' + why, js("return document.getElementById('loadingText')&&document.getElementById('loadingText').textContent"), flush=True); return False
DONE = "window.__rhul && document.getElementById('loading').classList.contains('done')"
press = "const k=arguments[0],t=arguments[1];document.body.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true}));"
def shot(name):
    if PRE: d.save_screenshot(PRE + which + '_' + name + '.png')
try:
    c = d.capabilities; print(f"{c.get('browserName')} {c.get('browserVersion')} on {platform.platform()}; {c.get('platformName')} {c.get('safari:deviceName', '')} {c.get('safari:platformVersion', '')}"); d.set_script_timeout(300); t = time.time(); d.get(URL + '?nointro')
    js("window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)));addEventListener('unhandledrejection',e=>__bad.push(String(e.reason)))"); ok('the campus loads', wait(DONE, 420, 'the campus'), f'{time.time() - t:.0f} s')
    why = js('return window.rhulFailed||null')
    if why: print('       WHY: ' + why.replace('\n', '\n       '), flush=True)
    info = js("const R=__rhul,g=R.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return {agent:navigator.userAgent,gpu:g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER),webgl2:R.renderer.capabilities.isWebGL2,profile:R.device.key,effects:R.look.level,window:[innerWidth,innerHeight,devicePixelRatio],coarse:matchMedia('(pointer: coarse)').matches}"); print('      ', json.dumps(info))
    js('window.__f=0;(function f(){__f++;requestAnimationFrame(f)})()'); time.sleep(5); print('       frames a second:', round(js('return __f') / 5, 1)); shot('start')
    js("document.querySelectorAll('#card.on [data-act=close]').forEach(b=>b.click())"); a = js('const d=__rhul.driver;return [d.x,d.z]'); js(press, 'w', 'keydown'); end = time.time() + 150
    while time.time() < end and js('const d=__rhul.driver;return Math.hypot(d.x-arguments[0],d.z-arguments[1])', *a) < 4: time.sleep(.5)
    js(press, 'w', 'keyup'); b = js('const d=__rhul.driver;return [d.x,d.z]'); ok('W drives', ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** .5 > 3, f'{((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** .5:.1f} m')
    js("__rhul.driver.v=0"); js(press, 'x', 'keydown'); js(press, 'x', 'keyup'); ok('X gets out', wait('__rhul.play.S.foot', 60, 'walking')); time.sleep(3); a = js('const w=__rhul.walker;return [w.x,w.z]'); js(press, 'w', 'keydown'); end = time.time() + 120
    while time.time() < end and js('const w=__rhul.walker;return Math.hypot(w.x-arguments[0],w.z-arguments[1])', *a) < 2: time.sleep(.5)
    js(press, 'w', 'keyup'); ok('W walks', js('const w=__rhul.walker;return Math.hypot(w.x-arguments[0],w.z-arguments[1])', *a) > 1.5); shot('walk')
    ok('search', 'Davison' in js("return __rhul.search('library')[0]")); js("__rhul.map.setOpen(true)"); time.sleep(3); shot('map'); js("__rhul.map.setOpen(false)")
    ok('effects change', js("const o=[];for(const l of ['light','off','full']){__rhul.setLook(l);o.push(__rhul.look.level)}return o.join()") in ('light,off,full', 'off,off,off')); time.sleep(3)
    small = js("return [...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.closest('[aria-hidden=true],#card:not(.on)')).map(b=>[b,b.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.width<44||r.height<44||r.left<-1||r.right>innerWidth+1)).map(([b,r])=>(b.id||b.textContent.trim().slice(0,16))+' '+Math.round(r.width)+'x'+Math.round(r.height))"); ok('buttons at least 44 px and inside the window', not small, str(small[:5]))
    ok('professor by the Bedford Building', js('const p=__rhul.professor;return !!p&&Math.hypot(p.x-72,p.z+155)<40'))
    js("__rhul.setLook('off')"); ok('the offline copy is complete', wait("__rhul.offline().kind==='ready'", 240, 'the offline copy'), js("return document.getElementById('offText').textContent")); ok('no errors', not js('return window.__bad'), str(js('return window.__bad')))
    srv.shutdown(); srv.server_close(); time.sleep(1); t = time.time(); d.get(URL + '?nointro'); ok('it opens without the web server', wait(DONE, 420, 'the campus, off line'), f'{time.time() - t:.0f} s'); time.sleep(2); shot('offline')
except Exception as e: ok('the test ran to its end', False, repr(e)[:400])
finally:
    try: d.quit()
    except Exception: pass
print(f'\n{n - len(bad)} of {n} right', bad or ''); sys.exit(1 if bad else 0)

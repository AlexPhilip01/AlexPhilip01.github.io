# The installable web app without the internet: python3 offline_web.py <folder of the site> [picture prefix] [late: only 7 to 9]
# A real Chrome on this computer, its own small web server. "Offline" means that the server is stopped AND the browser is set off line, so nothing can answer.
# 1 first visit  2 may it be installed  3 start off line  4 reload off line  5 use it off line  6 a new version  7 a broken download  8 too little room  9 never saved
import asyncio, functools, http.server, json, os, shutil, socket, subprocess, sys, tempfile, threading, time
from playwright.async_api import async_playwright
SRC, PRE = os.path.abspath(sys.argv[1]), (sys.argv[2] if len(sys.argv) > 2 else None); PORT = 8177; URL = f'http://localhost:{PORT}/rhul.html'; bad = []; n = 0
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
def ok(name, v, note=''):
    global n; n += 1; print(('  ok   ' if v else '  FAIL ') + name, note, flush=True); bad.append(name) if not v else None
class Site:
    def __init__(s, root): s.root = root; s.srv = None; s.seen = []; s.stop_after = None
    def up(s):
        S = s
        class H(http.server.SimpleHTTPRequestHandler):
            def __init__(h, *a, **k): super().__init__(*a, directory=S.root, **k)
            def log_message(h, *a): pass
            def do_GET(h):
                S.seen.append(h.path.split('?')[0])
                if S.stop_after is not None and '?save=' in h.path:
                    if S.stop_after <= 0: h.close_connection = True; h.connection.shutdown(socket.SHUT_RDWR); return
                    S.stop_after -= 1
                try: super().do_GET()
                except (BrokenPipeError, ValueError, OSError): pass
            def end_headers(h): h.send_header('Cache-Control', 'max-age=600'); super().end_headers()
        http.server.ThreadingHTTPServer.allow_reuse_address = True; s.srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H); s.srv.daemon_threads = True; threading.Thread(target=s.srv.serve_forever, daemon=True).start()
    def down(s): s.srv.shutdown(); s.srv.server_close(); s.srv = None
READY = 'window.__rhul && document.getElementById("loading").classList.contains("done")'
async def start(ctx, q='?nointro'):
    pg = await ctx.new_page(); pg.errs = []; pg.out = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)[:200])); pg.on('request', lambda r: pg.out.append(r.url) if 'localhost' not in r.url and not r.url.startswith(('blob:', 'data:')) else None)
    await pg.goto(URL + q, wait_until='commit'); return pg
async def ready(pg): await pg.wait_for_function(READY, timeout=240000)
async def saved(pg, kind='ready', t=180000): await pg.wait_for_function(f'window.__rhul.offline().kind==="{kind}"', timeout=t)
async def early(new, site, root, files):
    print('1 first visit, with a connection'); c = await new('a'); pg = await start(c); await ready(pg)
    ok('not called ready at the start', await pg.evaluate('__rhul.offline().kind') != 'ready', await pg.evaluate('document.getElementById("offText").textContent')); early = await pg.evaluate("caches.open('rhul-meta').then(c=>c.match(new URL('rhul/~active',location.href).href)).then(r=>!!r)"); ok('no copy is marked as usable yet', not early)
    await saved(pg); ok('ready after everything is stored', True, await pg.evaluate('document.getElementById("offText").textContent')); k = await pg.evaluate("(async()=>{const k=(await caches.keys()).filter(n=>n.startsWith('rhul-files-'));return [k.length,(await (await caches.open(k[0])).keys()).length]})()"); ok('every file is there', k == [1, files], str(k)); ok('no other server is asked', not pg.out, str(pg.out[:3])); ok('no errors', not pg.errs, str(pg.errs))
    print('2 installing'); cdp = await c.new_cdp_session(pg); r = await cdp.send('Page.getInstallabilityErrors'); ok('Chrome finds nothing that prevents installing', not r['installabilityErrors'], str(r['installabilityErrors'])); m = await cdp.send('Page.getAppManifest'); ok('the manifest has no errors', not m.get('errors'), str(m.get('errors')))
    print('3 start without a connection'); await c.close(); site.down(); await asyncio.sleep(1); c = await new('a'); await c.set_offline(True); pg = await start(c, ''); await ready(pg); ok('the campus opens', True); ok('with the introduction, voice included', await pg.evaluate('!!__rhul.intro.audio && __rhul.intro.voice && __rhul.intro.state') in ('welcome', 'playing'), str(await pg.evaluate('[__rhul.intro.state,__rhul.intro.voice]'))); await saved(pg); ok('it says that it is ready', True); ok('the typeface is there', await pg.evaluate("document.fonts.check('600 16px Manrope') && [...document.fonts].some(f=>f.family==='Manrope'&&f.status==='loaded')"))
    if PRE: await pg.screenshot(path=PRE + 'offline_start.jpg', type='jpeg', quality=82, timeout=120000)
    print('4 reload without a connection'); await pg.goto(URL + '?nointro', wait_until='commit'); await ready(pg); await pg.reload(wait_until='commit'); await ready(pg); ok('the campus opens again', True); ok('no errors', not pg.errs, str(pg.errs))
    print('5 using it without a connection'); await pg.evaluate("window.requestAnimationFrame=()=>0"); await pg.wait_for_timeout(300)
    d = await pg.evaluate("(()=>{const R=__rhul,d=R.driver,T=R.tour;R.prompt.start();const it=R.items.find(i=>i.key==='union');T.driveTo(it.centre[0],it.centre[1],'x');let t=0;while(T.autopilot&&t<300){d.update(1/30,T.update(1/30)||{});t+=1/30}return [!T.autopilot,Math.round(d.x),Math.round(d.z),R.search('library')[0],R.items.length]})()"); ok('driving there, search', d[0] and abs(d[1] - 103) < 40 and 'Davison' in d[3], str(d))
    ok('professor at the Bedford Building', await pg.evaluate("!!__rhul.professor && Math.hypot(__rhul.professor.x-72,__rhul.professor.z+155)<40")); 
    if PRE: await pg.screenshot(path=PRE + 'offline_use.jpg', type='jpeg', quality=82, timeout=120000)
    print('6 a new version'); await c.close(); site.up(); s = open(root + '/rhul/js/gathering.js').read(); open(root + '/rhul/js/gathering.js', 'w').write(s + '\nwindow.__newer = true;\n'); v = json.load(open(root + '/rhul/version.json')); v['version'] = '9.9.9'; json.dump(v, open(root + '/rhul/version.json', 'w')); subprocess.run([sys.executable, root + '/rhul/tools/make_precache.py'], check=True, stdout=subprocess.DEVNULL)
    c = await new('a'); site.seen.clear(); pg = await start(c); await ready(pg); ok('first the old version, whole', await pg.evaluate('window.__newer') is None); await saved(pg, 'update'); ok('the new one is announced when it is stored', True, await pg.evaluate('document.getElementById("offText").textContent')); again = [u for u in site.seen if u.startswith('/rhul/js/') or u.startswith('/rhul/data/')]; ok('only what changed was fetched', again == ['/rhul/js/gathering.js'], str(again[:4]))
    await pg.close(); site.down(); await c.set_offline(True); pg = await start(c); await ready(pg); ok('the next start uses it, off line', await pg.evaluate('window.__newer') is True); await saved(pg); ok('and says so', '9.9.9' in await pg.evaluate('document.getElementById("offText").textContent')); await c.close()
async def main():
    tmp = tempfile.mkdtemp(); root = tmp + '/site'; shutil.copytree(SRC, root, ignore=shutil.ignore_patterns('.git', 'docs', 'node_modules', '*.md')); site = Site(root); site.up(); files = len(json.load(open(root + '/rhul/precache.json'))['files'])
    async with async_playwright() as p:
        new = lambda prof: p.chromium.launch_persistent_context(tmp + '/' + prof, executable_path='/usr/bin/google-chrome', args=GL, viewport={'width': 1100, 'height': 700})
        if 'late' not in sys.argv: await early(new, site, root, files)
        else: site.down()
        print('7 a download that breaks off'); site.up(); site.stop_after = 25; c = await new('b'); pg = await start(c); await ready(pg); await saved(pg, 'failed'); t = await pg.evaluate('document.getElementById("offText").textContent'); ok('said plainly, not called ready', 'not complete' in t, t); k = await pg.evaluate("(async()=>{const k=(await caches.keys()).filter(n=>n.startsWith('rhul-files-'));return (await (await caches.open(k[0])).keys()).length})()"); ok('what arrived is kept', 15 <= k < files, str(k)); ok('a button to go on', await pg.evaluate("!document.getElementById('offSave').hidden"))
        site.stop_after = None; site.seen.clear(); await pg.evaluate("document.getElementById('offSave').click()"); await saved(pg); got = len([u for u in site.seen if u != '/rhul/precache.json']); ok('it goes on where it stopped', got == files - k, f'{got} more'); await c.close()
        print('8 too little room'); c = await new('c'); pg = await c.new_page(); cdp = await c.new_cdp_session(pg); await cdp.send('Storage.overrideQuotaForOrigin', {'origin': f'http://localhost:{PORT}', 'quotaSize': 2000000}); await pg.goto(URL + '?nointro', wait_until='commit'); await ready(pg); await saved(pg, 'space'); ok('a clear message', True, await pg.evaluate('document.getElementById("offText").textContent')); ok('the campus still runs', await pg.evaluate('!!__rhul.driver')); await c.close()
        print('9 off line, but never saved'); c = await new('d'); pg = await start(c); await pg.wait_for_function("navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>true)", timeout=240000); await pg.evaluate("navigator.serviceWorker.ready.then(()=>1)"); await pg.evaluate("caches.open('rhul-meta').then(c=>c.delete(new URL('rhul/~active',location.href).href))"); site.down(); await c.set_offline(True); await pg.goto(URL, wait_until='commit'); await pg.wait_for_timeout(1500); ok('a page that explains it', 'has not been saved' in await pg.inner_text('body')); await c.close()
    shutil.rmtree(tmp, ignore_errors=True); print(f'\n{n - len(bad)} of {n} right', bad or '')
asyncio.run(main())

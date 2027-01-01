# The graphics processor is taken away while the campus is still being built: python3 lost_early.py <folder of the site> <how many times>   once or twice: it starts again by itself; three times: it says so
import asyncio, functools, http.server, sys, threading
from playwright.async_api import async_playwright
ROOT, N = sys.argv[1], int(sys.argv[2])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8195), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
LOSE = "const k='t-lost',n=+sessionStorage.getItem(k)||0;if(n<%d){let c=0;const P=WebGL2RenderingContext.prototype,o=P.compileShader;P.compileShader=function(s){if(++c===12){sessionStorage.setItem(k,n+1);this.getExtension('WEBGL_lose_context').loseContext()}return o.call(this,s)}}" % N
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = await b.new_page(viewport={'width': 390, 'height': 760}); await pg.add_init_script(LOSE)
        await pg.goto('http://localhost:8195/rhul.html?nointro'); r = ''
        for _ in range(400):
            await asyncio.sleep(1)
            try: r = await pg.evaluate("window.rhulFailed ? 'failed: ' + document.getElementById('loadingText').textContent : window.__rhul && document.getElementById('loading').classList.contains('done') ? 'runs, losses ' + sessionStorage.getItem('t-lost') + ', effects ' + __rhul.look.level + ', shadow ' + __rhul.device.shadow : ''")
            except Exception: continue
            if r: break
        good = r.startswith('runs' if N < 3 else 'failed'); print('  ok  ' if good else '  FAIL', N, 'losses:', r); await b.close(); return good
sys.exit(0 if asyncio.run(main()) else 1)

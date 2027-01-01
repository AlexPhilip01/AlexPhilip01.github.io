# The website in Safari on a simulated iPhone or iPad (macOS with Xcode), or in Chrome on an Android emulator. NOT a real device: the program is the real browser, the hardware is not.
# python simulator.py <ios|ipad|android> <folder of the site> [picture prefix]      The page itself does the checks and sends the answers back to this small server.
import http.server, json, os, subprocess, sys, threading, time
which, ROOT, PRE = sys.argv[1], os.path.abspath(sys.argv[2]), (sys.argv[3] if len(sys.argv) > 3 else None); PORT = 8192; said = []; bad = []; n = 0
CHECK = r'''<script>window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)));addEventListener('unhandledrejection',e=>__bad.push(String(e.reason)));
(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),say=(name,ok,note)=>fetch('/answer',{method:'POST',body:JSON.stringify([name,ok,note===undefined?'':String(note)])}).catch(()=>0),until=async(f,s)=>{const t=Date.now();while(Date.now()-t<s*1000){try{if(f())return true}catch(e){}await W(500)}return false};
const second=new URLSearchParams(location.search).has('second');const t0=performance.now();let past=-1;const tick=setInterval(()=>{const t=(document.getElementById('loadingText')||{}).textContent;if(t!==past){past=t;say('at '+((performance.now()-t0)/1000).toFixed(0)+' s',null,t)}},3000);const up=await until(()=>window.rhulFailed||(window.__rhul&&document.getElementById('loading').classList.contains('done')),1100);clearInterval(tick);
if(second){await say('it opens without the web server',up&&!window.rhulFailed);return}
await say('starts needed',null,1+(+sessionStorage.getItem('rhul-again')||0));await say('the campus loads',up&&!window.rhulFailed,window.rhulFailed||((performance.now()-t0)/1000).toFixed(0)+' s');if(window.rhulFailed||!up){await say('END');return}
const R=__rhul,g=R.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');await say('facts',null,JSON.stringify({agent:navigator.userAgent,gpu:g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER),profile:R.device.key,effects:R.look.level,window:[innerWidth,innerHeight,devicePixelRatio],coarse:matchMedia('(pointer: coarse)').matches}));let fr=0,go=true;(function f(){fr++;if(go)requestAnimationFrame(f)})();await W(5000);go=false;await say('frames a second',null,fr/5);await say('SHOT start');await W(4000);
document.querySelectorAll('#card.on [data-act=close]').forEach(b=>b.click());const pad=(p,t)=>document.querySelector('[data-pad='+p+']').dispatchEvent(new PointerEvent(t,{pointerId:1,bubbles:true,pointerType:'touch'}));const d=R.driver,a=[d.x,d.z];pad('up','pointerdown');await until(()=>Math.hypot(d.x-a[0],d.z-a[1])>4,40);pad('up','pointerup');await say('the driving pad drives',Math.hypot(d.x-a[0],d.z-a[1])>3,Math.hypot(d.x-a[0],d.z-a[1]).toFixed(1)+' m');
d.v=0;document.getElementById('footBtn').click();await say('getting out',await until(()=>R.play.S.foot,60));await W(3000);const w=R.walker,b=[w.x,w.z];pad('up','pointerdown');await until(()=>Math.hypot(w.x-b[0],w.z-b[1])>2,30);pad('up','pointerup');await say('the pad walks',Math.hypot(w.x-b[0],w.z-b[1])>1.5);await say('SHOT walk');await W(4000);
document.getElementById('mapBtn').click();await W(2500);await say('SHOT map');await W(4000);await say('search',/Davison/.test(R.search('library')[0]));document.getElementById('mapClose').click();document.getElementById('moreBtn').click();await W(1500);await say('SHOT settings');await W(4000);
const small=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.closest('#card:not(.on)')).map(b=>[b,b.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.width<44||r.height<44||r.left<-1||r.right>innerWidth+1)).map(([b,r])=>(b.id||b.textContent.trim().slice(0,16))+' '+Math.round(r.width)+'x'+Math.round(r.height));await say('buttons at least 44 px and inside the screen',!small.length,small.slice(0,5));
document.getElementById('moreClose').click();await say('professor by the Bedford Building',!!R.professor&&Math.hypot(R.professor.x-72,R.professor.z+155)<40);await say('the offline copy is complete',await until(()=>R.offline().kind==='ready',240),document.getElementById('offText').textContent);await say('no errors',!__bad.length,__bad.slice(0,3));await say('END')})()</script>'''
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json'}
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
    def do_POST(s): said.append(json.loads(s.rfile.read(int(s.headers['content-length'])))); s.send_response(200); s.send_header('content-length', '0'); s.end_headers()
    def do_GET(s):
        if s.path.split('?')[0] == '/rhul.html' and 'save=' not in s.path:
            b = open(ROOT + '/rhul.html', 'rb').read().replace(b'<head>', b'<head>' + CHECK.encode(), 1); s.send_response(200); s.send_header('content-type', 'text/html; charset=utf-8'); s.send_header('content-length', str(len(b))); s.end_headers(); s.wfile.write(b); return
        try: super().do_GET()
        except OSError: pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
def shot(name):
    if not PRE: return
    f = f'{PRE}{which}_{name}.png'
    if which == 'android': open(f, 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
    else: run('xcrun', 'simctl', 'io', 'booted', 'screenshot', f)
def go(url): print(run('adb', 'shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url.replace('&', '\\&')).stderr if which == 'android' else run('xcrun', 'simctl', 'openurl', 'booted', url).stderr, end='')
if which == 'android': run('adb', 'reverse', f'tcp:{PORT}', f'tcp:{PORT}')
go(f'http://localhost:{PORT}/rhul.html?nointro'); end = time.time() + 2000; k = 0; again = time.time() + 150; done = False
while time.time() < end and not done:
    if not said and time.time() > again: again += 150; print('       no sign of the page yet: asked for again', flush=True); shot('waiting'); go(f'http://localhost:{PORT}/rhul.html?nointro')
    while k < len(said):
        name, good, note = (said[k] + [None, ''])[:3]; k += 1
        if name == 'END': done = True
        elif name.startswith('SHOT'): time.sleep(1); shot(name[5:])
        elif good is None: print('      ', name + ':', note, flush=True)
        else:
            n += 1; print(('  ok   ' if good else '  FAIL ') + name, note, flush=True)
            if not good: bad.append(name)
    time.sleep(.5)
if not done: n += 1; bad.append('the page answers to the end'); print('  FAIL the page answers to the end'); shot('stuck')
print(f'\n{n - len(bad)} of {n} right', bad or ''); sys.exit(1 if bad else 0)

# The introduction in a real Chrome: python3 intro.py <folder of the site> <three.min.js r128> <output prefix> [part ...]
# parts: first blocked back missing slow still sizes load. The narration is really played (the browser's own clock), the pictures are photographed.
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT, THREE, PRE = sys.argv[1:4]; ONLY = sys.argv[4:]
JS = open(THREE).read(); FONT = '/tmp/fnt/package/files/manrope-latin-wght-normal.woff2'
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
bad = []; n = 0
def ok(name, v, note=''):
    global n; n += 1; print(('  ok   ' if v else '  FAIL ') + name, note, flush=True)
    if not v: bad.append(name)
# what is on the screen, frame by frame, against the narration's own time
WATCH = """()=>{const I=__rhul.intro,L=window.__log=[];const f=()=>{if(I.state==='playing'){const o={t:I.audio?I.audio.currentTime:I.t,T:I.t,v:{}};for(const k in I.scene)o.v[k]=+(I.scene[k].el._o||0);for(const k of ['welcome','creator','door'])o.v[k]=+(I.part[k]._o||0);o.pic={};o.cov=I.covered;for(const k in I.scene)o.pic[k]=+((I.scene[k].pic||{})._o||0);o.cam=__rhul.camera.position.toArray().map(q=>Math.round(q));L.push(o)}requestAnimationFrame(f)};requestAnimationFrame(f)}"""
# This computer has no graphics card and needs seconds for one 3D picture, so the 3D drawing is left out while the timing is measured (everything else runs). With pictures, only what a slow machine shows would be measured.
LIGHT = "()=>{const L=__rhul.look;if(!L||!L.render)throw new Error('no look');L.__draw=L.render;L.render=()=>{}}"
STATE = "()=>{const R=__rhul,I=R.intro;return{state:I.state,active:I.active,t:I.t,voice:I.voice,at:I.audio?I.audio.currentTime:null,vol:I.audio?I.audio.volume:null,muted:I.audio?I.audio.muted:null,paused:I.audio?I.audio.paused:null,x:R.driver.x,z:R.driver.z,h:R.driver.h,mode:R.rig.mode,foot:R.play.foot,hud:getComputedStyle(document.querySelector('.hud-top')).visibility,audios:document.querySelectorAll('audio').length,again:document.body.classList.contains('intro-on')}}"

async def page(p, w=960, h=600, gesture=False, still=False, block=None, ctx=None, wait='done'):
    b = None
    if not ctx:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=GL + (['--autoplay-policy=user-gesture-required'] if gesture else ['--autoplay-policy=no-user-gesture-required']))
        # without the offline copy: it would bring back the files that some parts take away on purpose
        ctx = await b.new_context(service_workers='block', viewport={'width': w, 'height': h}, reduced_motion='reduce' if still else 'no-preference')
    pg = await ctx.new_page(); pg.errs = []; pg.asked = []
    pg.on('console', lambda m: pg.errs.append(m.text[:200]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None); pg.on('pageerror', lambda e: pg.errs.append('PAGEERR ' + str(e)[:300]))
    async def r(route):
        u = route.request.url; H = {'access-control-allow-origin': '*'}
        if 'assets/intro' in u: pg.asked.append((round(time.time(), 2), u.split('/')[-1]))
        if block:
            a = block(u)
            if a == 'gone': await route.fulfill(status=404, body='no'); return
            if a: await asyncio.sleep(a)
        if 'three.min.js' in u: await route.fulfill(body=JS, content_type='text/javascript', headers=H)
        elif 'fonts.googleapis' in u: await route.fulfill(body="@font-face{font-family:Manrope;font-weight:200 800;src:url(https://f.x/m.woff2) format('woff2')}", content_type='text/css')
        elif 'f.x/m.woff2' in u: await route.fulfill(body=open(FONT, 'rb').read(), content_type='font/woff2', headers=H)
        elif 'localhost' in u or u[:5] in ('blob:', 'data:'): await route.continue_()
        else: await route.abort()
    ready = asyncio.Event(); pg.on('console', lambda m: ready.set() if m.text == 'test: asked' else None)
    if gesture: await pg.add_init_script("const t=setInterval(()=>{const l=document.getElementById('loading'),I=window.__rhul&&__rhul.intro;if(l&&l.classList.contains('done')&&I.audio&&(I.blocked||I.state==='playing')){clearInterval(t);console.log('test: asked')}},200)")
    await pg.route('**/*', r); await pg.goto('http://localhost:8151/rhul.html', wait_until='commit')
    if gesture: await asyncio.wait_for(ready.wait(), 240) # a question from the test counts as a press of the visitor, so nothing is asked until the browser has answered the page
    if wait == 'done': await pg.wait_for_function('window.__rhul && document.getElementById("loading").classList.contains("done")', timeout=240000); await pg.evaluate(LIGHT)
    return b, ctx, pg
async def until(pg, js, s=120): await pg.wait_for_function(js, timeout=s * 1000)
async def snap(pg, name): await pg.evaluate("()=>{const L=__rhul&&__rhul.look;if(L&&L.__draw)L.__draw(__rhul.camera)}") if name[:4] != 'load' else None; await pg.screenshot(path=PRE + name + '.jpg', type='jpeg', quality=86, timeout=180000)

SCENES = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import{SCENES}from'" + ROOT + "/rhul/js/intro.js';console.log(JSON.stringify(SCENES))"], capture_output=True, text=True).stdout)
PH = json.load(open(ROOT + '/rhul/assets/intro/narration.json'))['phrases']
def scene(t): return next(s['id'] for s in SCENES if t < s['to'])
def timing():
    print('timing: the pictures against the words')
    for text, want in (('Royal Holloway, University', 'founders'), ('Discover its iconic', 'founders'), ('library and', 'library'), ('Drive through', 'drive'), ('explore on foot', 'union'), ('This independent', 'creator'), ('Your exploration', 'enter')):
        q = next(k for k in PH if k['text'].startswith(text)); ok(f'“{q["text"][:44]}” is spoken while “{want}” is shown', scene(q['t'] + .02) == want and scene(q['end'] - .02) == want, f'{q["t"]}–{q["end"]} s')

async def first(p):
    print('first visit, browser allows sound'); b, c, pg = await page(p); await pg.evaluate(WATCH); await pg.evaluate('window.__same=1')
    await until(pg, "__rhul.intro.state==='playing'", 30); s = await pg.evaluate(STATE); ok('starts by itself, with a voice', s['voice'] and not s['paused']); ok('comfortable level to begin with', abs(s['vol'] - .6) < .01 and not s['muted'], s['vol']); ok('the controls of the campus are out of the way', s['hud'] == 'hidden')
    x0 = (s['x'], s['z'], s['h'])
    await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(1500); await pg.keyboard.up('ArrowUp')
    await until(pg, "__rhul.intro.state==='end'", 90); L = await pg.evaluate('__log'); s = await pg.evaluate(STATE)
    ok('plays to the end', s['at'] > 39 and L[-1]['t'] > 38.5, f"{s['at']:.1f} s, {len(L)} pictures seen"); ok('driving keys did not reach the car', abs(s['x'] - x0[0]) + abs(s['z'] - x0[1]) < .3)
    ok('the picture follows the voice', max(abs(q['t'] - q['T']) for q in L) < .35, f"largest difference {max(abs(q['t'] - q['T']) for q in L):.2f} s")
    for a in ('founders', 'library'):
        full = [q['T'] for q in L if q['v'][a] > .99 and q['pic'][a] > .99 and all(q['v'][o] == 0 for o in ('founders', 'library') if o != a and list(q['v']).index(o) > list(q['v']).index(a))]; w = next(z for z in SCENES if z['id'] == a)
        ok(f'photograph “{a}” fully shown', full and min(full) < w['from'] + 1.6 and max(full) > w['to'] - 1.2, f'{min(full):.1f}–{max(full):.1f} s' if full else ''); ok(f'“{a}” gone afterwards', all(q['v'][a] == 0 for q in L if q['T'] > w['to'] + 1)); mid = [q['v'][a] for q in L if .05 < q['v'][a] < .95]; ok(f'“{a}” fades', len(mid) >= 1, f'{len(mid)} steps')
    ok('attribution shown while it is spoken', any(q['v']['creator'] > .95 for q in L if 28 < q['T'] < 32)); ok('no photograph while the narration ends', all(q['v'][a] == 0 for q in L if q['T'] > 28 for a in ('founders', 'library')))
    union = [q for q in L if q['v']['union'] > .99]; ok('the Students’ Union scene, on the live campus', union and min(q['T'] for q in union) < 22.6 and max(q['T'] for q in union) > 25.5 and not any(q['cov'] for q in union), f"{min(q['T'] for q in union):.1f}–{max(q['T'] for q in union):.1f} s" if union else ''); ok('and gone afterwards', all(q['v']['union'] == 0 for q in L if q['T'] > 27.7))
    page_text = await pg.evaluate("document.getElementById('intro').innerHTML+JSON.stringify(__rhul.intro.phrases)"); ok('nobody but the creator is named in the introduction', not any(w in page_text.lower() for w in ('mitchell', 'professor', 'information security', 'endors')) and 'Students’ Union' in page_text and 'Campus life, community and connection.' in page_text)
    ask = [q[1] for q in pg.asked]; ok('each file asked for once, photographs one step ahead', len(ask) == len(set(ask)) and next(i for i, a in enumerate(ask) if 'library' in a) > next(i for i, a in enumerate(ask) if 'founders' in a), ask)
    print('controls'); await pg.click('#introPlay'); await until(pg, "__rhul.intro.state==='playing'"); s = await pg.evaluate(STATE); ok('replay begins at the beginning', s['t'] < 6 and not s['paused'], round(s['t'], 2))
    await pg.click('#introMute'); s = await pg.evaluate(STATE); ok('mute', s['muted']); await pg.wait_for_timeout(600); await until(pg, "document.getElementById('introCap').textContent.length>5", 30); ok('the words are written while it is muted', True); await pg.click('#introMute'); s = await pg.evaluate(STATE); ok('unmute', not s['muted'])
    await pg.evaluate("()=>{const v=document.getElementById('introVol');v.value=30;v.dispatchEvent(new Event('input'))}"); s = await pg.evaluate(STATE); ok('volume', abs(s['vol'] - .3) < .01, s['vol'])
    await pg.click('#introSkip'); await until(pg, "__rhul.intro.state==='end'"); s = await pg.evaluate(STATE); ok('skip silences the voice and offers the way in', s['paused'])
    for _ in range(3): await pg.evaluate("()=>{const q=s=>document.querySelector(s).click();q('#introPlay');q('#introSkip')}")
    await pg.wait_for_timeout(2500); s = await pg.evaluate(STATE); ok('replay and skip in quick succession', s['state'] == 'end' and s['paused'], s['state'])
    print('into the campus'); await pg.click('#introEnter'); await until(pg, "__rhul.intro.state==='off'"); s = await pg.evaluate(STATE); ok('the overlay is gone, the controls are back', s['hud'] == 'visible' and not s['active'] and await pg.evaluate("document.getElementById('intro').hidden")); ok('no reload', await pg.evaluate('window.__same===1')); ok('the car is where it was', abs(s['x'] - x0[0]) + abs(s['z'] - x0[1]) < .5 and s['mode'] == 'chase')
    await pg.keyboard.down('ArrowUp'); await until(pg, f'Math.hypot(__rhul.driver.x-({x0[0]}),__rhul.driver.z-({x0[1]}))>2', 120); await pg.keyboard.up('ArrowUp'); ok('the car drives', True); d = await pg.evaluate("()=>{const R=__rhul;return R.camera.position.distanceTo({x:R.driver.x,y:R.driver.y,z:R.driver.z})}"); ok('the camera is behind the car', d < 40, round(d, 1))
    await pg.keyboard.press('x'); await until(pg, '__rhul.play.foot', 120); await pg.wait_for_timeout(3000); w0 = await pg.evaluate('()=>[__rhul.walker.x,__rhul.walker.z,__rhul.rig.mode]')
    print('replay from Settings, on foot'); await pg.evaluate("()=>{document.getElementById('moreBtn').click();document.getElementById('introAgain').click()}"); await until(pg, "__rhul.intro.state==='playing'"); await pg.wait_for_timeout(3000); s = await pg.evaluate(STATE); ok('plays again, with the volume that was chosen', not s['paused'] and abs(s['vol'] - .3) < .01)
    await pg.keyboard.press('Escape'); await until(pg, "__rhul.intro.state==='off'"); w1 = await pg.evaluate('()=>[__rhul.walker.x,__rhul.walker.z,__rhul.rig.mode]'); s = await pg.evaluate(STATE); ok('Escape goes back to the same place, still on foot', s['foot'] and abs(w0[0] - w1[0]) + abs(w0[1] - w1[1]) < .3 and w0[2] == w1[2], (w0, w1)); ok('no errors', not pg.errs, pg.errs)
    print('returning visitor (same browser, page loaded again)'); await pg.close(); _, _, pg = await page(p, ctx=c); await pg.wait_for_timeout(3000); s = await pg.evaluate(STATE); ok('does not start by itself', s['state'] == 'welcome' and s['at'] in (None, 0)); ok('greets a returning visitor', 'Welcome back' in await pg.inner_text('#introNote')); ok('nothing large was loaded', not pg.asked, pg.asked)
    await snap(pg, 'back'); await pg.click('#introEnter'); await until(pg, "__rhul.intro.state==='off'"); ok('enters directly', (await pg.evaluate(STATE))['hud'] == 'visible'); ok('no errors', not pg.errs, pg.errs); await b.close()

async def blocked(p):
    print('first visit, browser asks for a press first'); b, c, pg = await page(p, gesture=True); await pg.wait_for_timeout(4000); s = await pg.evaluate(STATE); ok('waits at the welcome', s['state'] == 'welcome' and s['paused']); t = await pg.inner_text('.i-go'); ok('offers both ways', 'Play introduction' in t and 'RHUL DIGITAL CAMPUS' in t.upper(), t.replace('\n', ' / '))
    await snap(pg, 'blocked'); await pg.click('#introPlay'); await until(pg, "__rhul.intro.state==='playing' && __rhul.intro.audio.currentTime>1"); ok('one press starts the voice', True); await pg.click('#introLeave'); await until(pg, "__rhul.intro.state==='off'"); s = await pg.evaluate(STATE); ok('“Continue to campus” goes straight in, silent', s['paused'] and s['hud'] == 'visible'); ok('no errors', not pg.errs, pg.errs); await b.close()

async def covered(p):
    print('window no longer drawn'); b, c, pg = await page(p); await until(pg, '__rhul.intro.t>2'); await pg.evaluate("()=>{const r=window.requestAnimationFrame;window.__held=[];window.requestAnimationFrame=f=>{window.__held.push(f);return 0};window.__go=()=>{window.requestAnimationFrame=r;for(const f of window.__held.splice(0))r(f)}}")
    await pg.wait_for_timeout(6500); s = await pg.evaluate(STATE); ok('the voice waits', s['paused'] and s['state'] == 'playing', s['at']); await pg.evaluate('__go()'); await pg.wait_for_timeout(1500); z = await pg.evaluate(STATE); ok('and goes on with the pictures', not z['paused'] and z['at'] > s['at'] and abs(z['at'] - z['t']) < .3); await b.close()

async def missing(p):
    print('files missing'); b, c, pg = await page(p, block=lambda u: 'gone' if '/intro/' in u and '.json' not in u else None); await pg.wait_for_timeout(2500); s = await pg.evaluate(STATE); ok('without the narration it does not pretend to start', s['state'] == 'welcome'); await pg.evaluate(WATCH); await pg.click('#introPlay'); await until(pg, '__rhul.intro.t>10'); await pg.wait_for_timeout(1500)
    ok('plays with the words written instead', not (await pg.evaluate(STATE))['voice'] and len(await pg.inner_text('#introCap')) > 5); ok('the 3D campus is drawn where the photograph is missing', not await pg.evaluate('__rhul.intro.covered')); await snap(pg, 'missing'); await until(pg, "__rhul.intro.state==='end'", 90); ok('still reaches the end', True); await pg.click('#introEnter'); await until(pg, "__rhul.intro.state==='off'"); ok('and the campus', (await pg.evaluate(STATE))['hud'] == 'visible'); print('   ', pg.errs[:4]); await b.close()

async def slow(p):
    print('files late'); b, c, pg = await page(p, block=lambda u: 12 if 'founders-building' in u else 9 if 'narration.mp3' in u else None); s = await pg.evaluate(STATE); ok('the campus does not wait for the narration', s['state'] == 'welcome'); await until(pg, "__rhul.intro.state==='playing'", 60); await pg.evaluate(WATCH); await until(pg, '__rhul.intro.t>17'); L = await pg.evaluate('__log'); late = [q for q in L if 7.5 < q['T'] < 11]; ok('the 3D view stands in until the photograph arrives', late and all(q['pic']['founders'] == 0 for q in late)); ok('which then fades in', any(q['pic']['founders'] > .5 for q in L if q['T'] < 15.6)); await b.close()

async def still(p):
    print('reduced motion'); b, c, pg = await page(p, still=True); await until(pg, '__rhul.intro.t>8.5'); a = await pg.evaluate("__rhul.intro.scene.founders.pic.style.transform"); await pg.wait_for_timeout(2500); ok('photographs do not move', a == await pg.evaluate("__rhul.intro.scene.founders.pic.style.transform"), a); await pg.click('#introLeave'); await until(pg, "__rhul.intro.state==='off'"); ok('enters', True); await b.close()

FIT = """()=>{const I=document.getElementById('intro'),o=[];const W=innerWidth,H=innerHeight,vis=e=>{const s=getComputedStyle(e);if(s.visibility!=='visible'||!e.offsetParent)return false;for(let q=e;q&&q!==I;q=q.parentElement)if(+getComputedStyle(q).opacity<.05)return false;return true};
const T=[...I.querySelectorAll('h1,h2,.i-title p,small,.i-credit,.i-cap,.i-sign,.i-name,.i-uni,.i-by,.i-own,.i-note,.i-btn,.i-crest,.i-bar button,.i-bar input,.i-panel .i-pic')].filter(e=>vis(e)&&(e.textContent.trim()||e.matches('input,.i-crest,.i-ico,.i-pic'))).map(e=>{const r=document.createRange();r.selectNodeContents(e);const b=e.matches('button,input,.i-crest,.i-cap,.i-pic')?e.getBoundingClientRect():r.getBoundingClientRect();return{n:e.id||e.className||e.tagName,x:b.left,y:b.top,r:b.right,b:b.bottom,f:parseFloat(getComputedStyle(e).fontSize),t:e.matches('button')?b.height:0}});
for(const a of T){if(a.x<-1||a.y<-1||a.r>W+1||a.b>H+1)o.push(a.n+' outside');if(a.f<12)o.push(a.n+' small');if(a.t&&a.t<43.5)o.push(a.n+' low');for(const c of T)if(a!==c&&T.indexOf(a)<T.indexOf(c)&&a.x<c.r-1&&c.x<a.r-1&&a.y<c.b-1&&c.y<a.b-1)o.push(a.n+' over '+c.n)}return o}"""
async def sizes(p):
    for w, h in ((1280, 720), (1440, 900), (1920, 1080), (1024, 700), (2560, 1080), (820, 1100), (390, 844)):
        print(f'window {w} by {h}'); b, c, pg = await page(p, w, h, gesture=True); await pg.wait_for_timeout(1500); r = await pg.evaluate(FIT); ok('welcome fits', not r, r); await snap(pg, f'{w}_welcome')
        await pg.evaluate("()=>{const i=__rhul.intro;i.voice=false;i.sound=()=>Promise.resolve(false);i.captions=true;fetch(i.base+'narration.json').then(r=>r.json()).then(j=>{i.phrases=j.phrases;window.__t=3;Object.defineProperty(i,'clock',{get:()=>i.now-window.__t*1000,set:()=>{},configurable:true});i.play()})}")
        for name, t in (('title', 3), ('founders', 12), ('library', 18), ('drive', 20.7), ('union', 24.5), ('creator', 31), ('door', 37.5)):
            await pg.evaluate(f'()=>{{window.__t={t};window.__f=0;const f=()=>{{if(++window.__f<6)requestAnimationFrame(f)}};requestAnimationFrame(f)}}'); await until(pg, '__f>=5', 200); await pg.wait_for_timeout(900); a = await pg.evaluate('__rhul.intro.current'); ok('it is ' + name, a == {'title': 'welcome', 'door': 'enter'}.get(name, name), a); r = await pg.evaluate(FIT); ok(name + ' fits', not r, r)
            if w in (1440, 390, 2560): await snap(pg, f'{w}_{name}')
        ok('no errors', not pg.errs, pg.errs); await b.close()

async def load(p):
    print('loading screen'); b, c, pg = await page(p, 1440, 900, wait=''); seen = []
    await pg.wait_for_selector('.crest'); await pg.wait_for_function("document.querySelector('.crest').complete&&document.fonts.status==='loaded'"); await pg.wait_for_timeout(400); crest = await pg.evaluate("()=>{const i=document.querySelector('.crest'),b=i.getBoundingClientRect();return[b.width/b.height,i.naturalWidth/i.naturalHeight]}"); await snap(pg, 'load1'); t0 = time.time()
    while time.time() - t0 < 200:
        v = await pg.evaluate("()=>[document.getElementById('loadingText').textContent,document.getElementById('loadingStep').textContent,document.querySelectorAll('.steps .done').length,document.getElementById('loading').classList.contains('done')]")
        if not seen or seen[-1][0] != v[0]: seen.append(v); print('   ', v, flush=True)
        if len(seen) == 3 and not v[3] and not hasattr(pg, 'shot'): pg.shot = 1; await snap(pg, 'load3')
        if v[3]: break
        await pg.wait_for_timeout(60)
    m = await pg.evaluate("performance.getEntriesByType('mark').filter(m=>m.name.startsWith('rhul:')).map(m=>[m.name.slice(5),Math.round(m.startTime)])"); print('   ', m)
    ok('six real stages, in order, then ready', [q[0] for q in m] == ['Preparing the campus', 'Loading buildings', 'Preparing the campus environment', 'Preparing roads and pathways', 'Loading vehicles and people', 'Finalising the experience', 'The campus is ready'] and all(a[1] < z[1] for a, z in zip(m, m[1:]))); t = await pg.evaluate("document.getElementById('loading').textContent+document.title+document.querySelector('.brand').textContent"); ok('title and attribution', t.count('RHUL DIGITAL CAMPUS') == 3 and t.count('Built by Alex Philip') == 2 and '%' not in t and '3D Campus' not in t)
    r = crest; ok('crest in its own proportions', abs(r[0] - r[1]) < .01, r); await b.close()

async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8151', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as p:
            if not ONLY: timing()
            for f in (load, first, blocked, covered, missing, slow, still, sizes):
                if not ONLY or f.__name__ in ONLY:
                    try: await f(p)
                    except Exception as e: ok(f.__name__ + ' ran to its end', False, str(e)[:300])
    finally: srv.kill()
    print(f'\n{n - len(bad)} of {n} right' + (': ' + '; '.join(bad) if bad else ''))
asyncio.run(main())

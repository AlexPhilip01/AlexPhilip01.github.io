"""The interface, state by state and window by window, in a real (software-drawn) Chrome.
For each state: controls smaller than 44 x 44 CSS px, controls or panels outside the window, controls hidden under others, text with too little contrast
(glass panels are judged over pure white and pure black, the worst the scene behind can be), controls without a name.
usage: python3 interface.py <folder that holds rhul.html> [three.min.js]   needs Playwright and Chrome. These are window sizes and emulated touch, not devices."""
import asyncio, subprocess, time, json, sys
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; JS = open(sys.argv[2] if len(sys.argv) > 2 else '/home/claude/audit/lib/package/build/three.min.js').read(); ONLY = sys.argv[3] if len(sys.argv) > 3 else ''
SIZES = [(1440, 900, 0), (1280, 720, 0), (1024, 768, 0), (820, 1180, 1), (390, 844, 1), (844, 390, 1), (320, 640, 1)]
PROBE = r"""(()=>{const out={small:[],outside:[],covered:[],contrast:[],nameless:[],n:0,texts:0},vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(!r.width||!r.height||s.visibility==='hidden'||s.display==='none')return 0;const d=e.closest('details:not([open])');if(d&&!e.closest('summary'))return 0;for(let p=e;p&&p!==document.body;p=p.parentElement){const t=getComputedStyle(p);if(+t.opacity<.05||t.display==='none'||t.visibility==='hidden')return 0}return 1};
const modal=document.querySelector('#help:not([hidden])')||document.querySelector('#garage:not([hidden])')||document.querySelector('#pause:not([hidden])')||document.querySelector('#mapPanel:not([hidden])'),root=modal||document.body,id=e=>(e.id?'#'+e.id:(e.dataset.act||e.dataset.pad||e.className||e.tagName)+'')+' "'+(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,26)+'"';
const scr=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+1)return p}return null};
for(const e of root.querySelectorAll('button,a[href],input,select,summary,[role=button]')){if(!vis(e)||e.closest('#loading'))continue;out.n++;const box=(e.matches('input[type=checkbox]')&&e.closest('label'))||e,r=box.getBoundingClientRect(),inline=e.tagName==='A'&&getComputedStyle(e).display==='inline';
 if(!inline&&(r.width<43.5||r.height<43.5))out.small.push([id(e),Math.round(r.width),Math.round(r.height)]);const sc=scr(e);if(!sc&&(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1))out.outside.push([id(e),Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]);
 const x=r.left+r.width/2,y=r.top+r.height/2;if(x>0&&y>0&&x<innerWidth&&y<innerHeight){const t=document.elementFromPoint(x,y);let ok=t&&(box.contains(t)||t.contains(box)&&t!==document.body&&!t.id);if(sc){const q=sc.getBoundingClientRect();if(y<q.top||y>q.bottom)ok=true;if(t&&sc.contains(t)&&getComputedStyle(t.closest('.opt-head')||t).position==='sticky')ok=true}if(t&&t.closest('.opt')&&!e.closest('.opt'))ok=true;/* the settings lie over the scene while they are open */if(!ok)out.covered.push([id(e),t&&id(t)])}
 const nm=(e.innerText||'').trim()||e.getAttribute('aria-label')||e.title||(e.labels&&e.labels[0]&&e.labels[0].innerText.trim())||(e.getAttribute('aria-labelledby'));if(!nm&&!e.closest('[aria-hidden=true]'))out.nameless.push(id(e))}
if(!modal){const N=['#card.on','#tourBar','#guideBar','#busPanel','.dash','#minimap','#enter','#hint:not(.hide)','.tools','.brand','.pad.left','.pad.right'].map(q=>[q,document.querySelector(q)]).filter(([q,e])=>e&&vis(e));for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i][1].getBoundingClientRect(),b=N[j][1].getBoundingClientRect(),x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>2&&y>2&&!document.body.classList.contains('more-open'))(out.panels=out.panels||[]).push([N[i][0],N[j][0],Math.round(x),Math.round(y)])}for(const[q,e]of N){const r=e.getBoundingClientRect();if(r.bottom>innerHeight+1||r.right>innerWidth+1||r.left<-1)(out.panels=out.panels||[]).push([q,'outside',Math.round(r.right),Math.round(r.bottom)])}}
const P=c=>{const m=c.match(/[\d.]+/g).map(Number);return[m[0],m[1],m[2],m[3]===undefined?1:m[3]]},L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])),ratio=(a,b)=>{const x=L(a),y=L(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),seen=new Set();while(w.nextNode()){const t=w.currentNode;if(!t.data.trim())continue;const e=t.parentElement;if(!vis(e)||/^(SCRIPT|STYLE|OPTION|TEMPLATE)$/.test(e.tagName)||e.closest('#loading'))continue;const s=getComputedStyle(e),fs=parseFloat(s.fontSize);if(fs<1)continue;out.texts++;const stack=[];let al=1;for(let p=e;p;p=p.parentElement){const t=getComputedStyle(p);al*=+t.opacity;const img=t.backgroundImage;if(/gradient/.test(img)&&/rgb/.test(img)){const g=img.match(/rgba?\([^)]+\)/);if(g)stack.push(P(g[0]))}stack.push(P(t.backgroundColor))}
 let worst=99;for(const base of[[255,255,255],[0,0,0]]){let b=base;for(const c of stack.slice().reverse())if(c[3]>0)b=over(c,b);const fg=P(s.color);fg[3]*=al;worst=Math.min(worst,ratio(over(fg,b),b))}const big=fs>=24||fs>=18.66&&+s.fontWeight>=700;if(e.closest('button:disabled'))continue;if(worst<(big?3:4.5)){const k=id(e);if(!seen.has(k)){seen.add(k);out.contrast.push([k,+worst.toFixed(2),fs])}}else if(fs<12)out.contrast.push([id(e),'font '+fs])}
return out})()"""
Q = "const R=__rhul,P=R.play;"
STATES = [
 ('opening card', ""), ('settings', "document.getElementById('moreBtn').click()"), ('settings closed, driving', "document.getElementById('moreClose').click();document.querySelector('#card [data-act=wheel]')&&document.querySelector('#card [data-act=wheel]').click()"),
 ('map', "document.getElementById('mapBtn').click()"), ('map, search results', "const i=document.getElementById('mapSearch');i.value='library';i.dispatchEvent(new Event('input',{bubbles:true}))"), ('map, place chosen', Q + "R.chooseHit(0)"),
 ('building card', "document.getElementById('mapClose').click();" + Q + "R.select('founders')"), ('shown the way', Q + "P.lead({name:'Davison Building',x:-70,z:-60},'walk')"),
 ('on foot', Q + "P.guide.stop();document.querySelectorAll('#card.on [data-act=close]').forEach(b=>b.click());if(!P.foot){R.driver.v=0;P.getOut()}"), ('Professor Mitchell', Q + "R.talk()"), ('pause', Q + "R.endTalk&&R.endTalk();R.pause(true)"), ('vehicles', "document.getElementById('pauseCar').click()"),
 ('help', "document.getElementById('garageClose').click();__rhul.pause(false);document.getElementById('help').hidden=false"), ('tour', "document.getElementById('helpClose').click();document.getElementById('tourBtn').click()"), ('buses', "document.getElementById('tourStop').click();document.getElementById('busBtn').click()")]
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8177', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); tot = {}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            for w, h, touch in SIZES:
                if ONLY and f'{w}x{h}' not in ONLY.split(','): continue
                c = await b.new_context(viewport=dict(width=w, height=h), has_touch=bool(touch), is_mobile=bool(touch)); pg = await c.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
                async def r(route):
                    u = route.request.url
                    if 'three.min.js' in u: await route.fulfill(body=JS, content_type='text/javascript', headers={'access-control-allow-origin': '*'})
                    elif 'localhost' in u or u[:5] in ('blob:', 'data:'): await route.continue_()
                    else: await route.abort()
                await pg.route('**/*', r); await pg.goto('http://localhost:8177/rhul.html?nointro')
                await pg.wait_for_function('window.__rhul && document.getElementById("loading").classList.contains("done")', timeout=170000); await pg.wait_for_timeout(1500); await pg.evaluate("__rhul.setLook('off');window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),900);0")   # few pictures: only the interface is looked at
                print(f'\n== {w} x {h}' + (' touch' if touch else ''))
                for name, js in STATES:
                    try:
                        if js: await pg.evaluate('(()=>{' + js + '})()')
                        await pg.wait_for_timeout(2200)
                        try: await pg.wait_for_function("document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity).length===0", timeout=4000)
                        except Exception: pass
                        v = await pg.evaluate(PROBE)
                    except Exception as e: print('  %-26s FAIL %s' % (name, str(e)[:160].replace('\n', ' '))); continue
                    bad = {k: v[k] for k in ('panels', 'small', 'outside', 'covered', 'contrast', 'nameless') if v.get(k)}
                    for k in bad: tot[k] = tot.get(k, 0) + len(bad[k])
                    print('  %-26s controls %3d texts %3d %s' % (name, v['n'], v['texts'], json.dumps(bad, ensure_ascii=False)[:1500] if bad else 'ok'))
                print('  errors', [e for e in errs if 'ERR_FAILED' not in e]); await c.close()
            await b.close()
    finally: srv.kill()
    print('\ntotal', tot)
asyncio.run(main())

# Phase 5E: real key presses, clicks and drags in a real (software-drawn) Chrome, as a visitor would make them.
# Needs Playwright, Chrome and a local copy of three.min.js r128. Usage: keyboard.py x <unused> <width> <height> <folder>
# ui.py out.json-steps outprefix w h [touch]; steps: [[name, js, waitms], ...]
import asyncio,subprocess,time,json,sys
from playwright.async_api import async_playwright
JS=open('/home/claude/audit/lib/package/build/three.min.js').read()
pre=sys.argv[2]; w,h=int(sys.argv[3]),int(sys.argv[4]); TREE=sys.argv[5]; touch=len(sys.argv)>6
async def main():
  srv=subprocess.Popen(['python3','-m','http.server','8143','--directory','/home/claude/audit/'+TREE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
  try:
   async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch); pg=await c.new_page(); errs=[]
    pg.on('console',lambda m: errs.append(m.text[:300]) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)[:400]))
    async def r(route):
      u=route.request.url
      if 'three.min.js' in u: await route.fulfill(body=JS,content_type='text/javascript',headers={'access-control-allow-origin':'*'})
      elif 'localhost' in u or u[:5] in('blob:','data:'): await route.continue_()
      else: await route.abort()
    pg.set_default_timeout(150000); await pg.route('**/*',r); await pg.goto('http://localhost:8143/rhul.html?nointro')
    await pg.wait_for_function('window.__rhul && document.getElementById("loading").classList.contains("done")',timeout=150000)
    await pg.wait_for_timeout(1500)

    J=lambda x: pg.evaluate(x)
    class L(list):
      def append(self,x): print('ok  ' if x[1] else 'FAIL',x[0],round(time.time()-T0),flush=True)
    T0=time.time(); ok=L()
    async def clk(q):
      r=await J("(()=>{const e=document.querySelector('%s');e.scrollIntoView&&e.closest('#moreItems')&&e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"%q)
      await pg.mouse.click(*r)
    async def until(js,t=120000):
      try: await pg.wait_for_function(js,timeout=t); return True
      except Exception: return False
    await J("__rhul.setLook('off')")
    await clk('[data-act=wheel]'); d0=await J('[__rhul.driver.x,__rhul.driver.z]')
    await pg.keyboard.down('w'); await until('Math.hypot(__rhul.driver.x-(%s),__rhul.driver.z-(%s))>3'%tuple(d0)); await pg.keyboard.up('w'); ok.append(('W drives',await J('Math.hypot(__rhul.driver.x-(%s),__rhul.driver.z-(%s))'%tuple(d0))>3))
    await pg.keyboard.press(','); ok.append((', indicates left',await J('__rhul.play.signals.side')==1)); await pg.keyboard.press('/'); ok.append(('/ hazard lights',await J('__rhul.play.signals.hazard'))); await pg.keyboard.press('/')
    await pg.keyboard.press('j'); ok.append(('J headlights',await J("document.querySelector('#lampSeg [aria-checked=true]').textContent")=='On'))
    await pg.keyboard.press('x'); ok.append(('X gets out',await until('__rhul.play.foot')))
    w0=await J('[__rhul.walker.x,__rhul.walker.z]'); await pg.keyboard.down('w'); ok.append(('W walks',await until('Math.hypot(__rhul.walker.x-(%s),__rhul.walker.z-(%s))>1'%tuple(w0)))); await pg.keyboard.down('Shift'); ok.append(('Shift runs',await until('__rhul.walker.v>2.6'))); await pg.keyboard.up('Shift'); await pg.keyboard.up('w'); ok.append(('stops',await until('__rhul.walker.v<0.05')))
    await pg.keyboard.press('2'); ok.append(('2 first person',await J('__rhul.rig.mode')=='eyes')); await pg.keyboard.press('1'); ok.append(('1 from behind',await J('__rhul.rig.mode')=='walk'))
    v0=await J('__rhul.walker.view'); await pg.mouse.move(700,300); await pg.mouse.down(); await pg.mouse.move(820,300,steps=4); await pg.mouse.up(); ok.append(('drag looks round',abs(await J('__rhul.walker.view')-v0)>.3))
    await J("__rhul.play.standAt(-4,-1)"); ok.append(('landmark offered',await until("/Colossus/.test(document.getElementById('enterName').textContent)&&!document.getElementById('enter').hidden"))); await pg.keyboard.press('e'); ok.append(('E looks closer',await J("!!__rhul.play.S.inspecting"))); await pg.keyboard.press('Escape'); ok.append(('Esc goes back',await J("!__rhul.play.S.inspecting")))
    await pg.keyboard.press('m'); ok.append(('M opens the map',await J('__rhul.map.open'))); await pg.fill('#mapSearch','mitchell'); ok.append(('search finds the professor',(await J("document.querySelector('#mapResults b').textContent"))=='Professor Chris Mitchell')); await pg.keyboard.press('Enter'); ok.append(('and the way to him',await until("/min|minute/.test(document.querySelector('#mapGo [data-act=walk]').textContent)",60000))); await pg.fill('#mapSearch','library'); ok.append(('search finds the library',(await J("document.querySelector('#mapResults b').textContent"))=='Emily Wilding Davison Building')); await pg.keyboard.press('Enter'); ok.append(('ways shown',await until("/min|minute/.test(document.querySelector('#mapGo [data-act=walk]').textContent)",60000))); await clk('#mapGo [data-act=walk]'); ok.append(('Walk there leads',await J("!!__rhul.guide.active&&__rhul.guide.active.mode==='walk'"))); await pg.keyboard.press('b'); s0=await J('__rhul.guide.active.s'); ok.append(('B walks by itself',await until('__rhul.guide.active&&__rhul.guide.active.s>%s+2'%s0))); await pg.keyboard.press('v'); ok.append(('V stops it',await J('!__rhul.guide.active')))
    await clk('#moreBtn'); await clk('#soundBtn'); await pg.wait_for_timeout(3000); ok.append(('sound starts',await J("__rhul.sound.on&&__rhul.sound.ctx.state==='running'"))); await J("(()=>{const v=document.getElementById('volume');v.value=20;v.dispatchEvent(new Event('input'))})()"); ok.append(('volume',abs(await J('__rhul.sound.volume')-.2)<.01)); await clk('#soundBtn'); ok.append(('mute',not await J('__rhul.sound.on'))); await pg.keyboard.press('u'); ok.append(('U sound on',await J('__rhul.sound.on'))); await pg.keyboard.press('u'); await clk('#lookSeg [data-id=light]'); ok.append(('effects: light chosen',await J("__rhul.look.level==='light'&&document.querySelector('#lookSeg [data-id=light]').getAttribute('aria-checked')==='true'"))); await pg.keyboard.press('ArrowRight'); ok.append(('arrow key to effects off',await J("__rhul.look.level==='off'"))); await clk('#timeSeg [data-id=night]'); ok.append(('night chosen',await until("__rhul.sky.look.night>.8",240000))); await clk('#timeSeg [data-id=afternoon]'); await clk('#gateBtn'); ok.append(('back at the main entrance',await J('Math.hypot(__rhul.walker.x-__rhul.start.x,__rhul.walker.z-__rhul.start.z)<14')))
    await pg.keyboard.press('x'); ok.append(('X with the car',await J('__rhul.play.S.boarding!==null||!__rhul.play.foot') or await until('!__rhul.play.foot',20000))); await J('__rhul.play.foot&&(__rhul.play.getIn(true),__rhul.play.seated())')
    await J("(()=>{const R=__rhul,Q=R.professor;R.play.getOut();R.play.stepOut&&!R.play.foot&&R.play.stepOut();R.play.standAt(Q.x-.3,Q.z-3,[Q.x,Q.z])})()"); ok.append(('professor offered',await until("/Mitchell/.test(document.getElementById('enterName').textContent)&&!document.getElementById('enter').hidden"))); await pg.keyboard.press('e'); ok.append(('E talks',await J('__rhul.professor.talking'))); ok.append(('he turns to the visitor',await until("(()=>{const Q=__rhul.professor,w=__rhul.walker;let d=Math.atan2(w.x-Q.x,w.z-Q.z)-Q.h;d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)<.12})()"))); await clk('[data-topic=teach]'); ok.append(('a subject answers',await J("/1992/.test(document.getElementById('talkText').textContent)"))); await pg.keyboard.press('Escape'); ok.append(('Esc ends it',await J('!__rhul.professor.talking&&!__rhul.play.S.inspecting'))); await J('__rhul.play.getIn(true),__rhul.play.seated()')
    await clk('#tourBtn'); ok.append(('tour starts',await J('__rhul.tour.active'))); await pg.select_option('#tourPick','8'); ok.append(('choose a stop',await J('__rhul.tour.k')==8)); await clk('#tourBack'); ok.append(('back a stop',await J('__rhul.tour.k')==7)); await clk('#tourWalk'); ok.append(('look round on foot',await J('__rhul.play.foot&&__rhul.tour.paused'))); await clk('#tourWalk'); ok.append(('tour goes on',await J('!__rhul.play.foot&&!__rhul.tour.paused'))); await clk('#tourStop')
    for a,b in ok: print('ok  ' if b else 'FAIL',a)
    print('ERR',[e for e in errs if 'ERR_FAILED' not in e]); await b.close()
  finally: srv.kill()
asyncio.run(main())

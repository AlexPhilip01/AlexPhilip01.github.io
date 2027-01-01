# Phase 5F: real key presses, clicks and drags in a real (software-drawn) Chrome, as a visitor would make them.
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
    P=lambda k: pg.keyboard.press(k)
    txt="document.getElementById('enterName').textContent"
    await clk('[data-act=wheel]')
    await P('Escape'); ok.append(('Esc pauses',await J("__rhul.paused&&!document.getElementById('pause').hidden&&document.activeElement.id=='pauseGo'")))
    d0=await J('[__rhul.driver.x,__rhul.driver.z,__rhul.fleet.bus.s,__rhul.traffic.vehicles[0].s]'); await pg.keyboard.down('w'); await pg.wait_for_timeout(4000); await pg.keyboard.up('w'); ok.append(('nothing moves while paused',await J('[__rhul.driver.x,__rhul.driver.z,__rhul.fleet.bus.s,__rhul.traffic.vehicles[0].s]')==d0))
    for _ in range(8): await P('Tab')
    ok.append(('Tab stays in the menu',await J("!!document.activeElement.closest('#pause')")))
    await P('Escape'); ok.append(('Esc goes on',await J('!__rhul.paused')))
    await P('p'); await clk('#pauseCar'); ok.append(('vehicles from the pause menu',await J("!document.getElementById('garage').hidden")))
    await P('ArrowDown'); await P('Enter'); ok.append(('arrow and Enter choose the security car',await J("__rhul.car.spec.id=='security'&&!__rhul.paused&&document.getElementById('garage').hidden")))
    await P('y'); await clk('[data-car=shuttle]'); ok.append(('Y, then the shuttle',await J("__rhul.car.spec.id=='shuttle'&&__rhul.driver.len==8.8")))
    a=await J('[__rhul.driver.x,__rhul.driver.z]'); await pg.keyboard.down('w'); ok.append(('W drives the shuttle',await until('Math.hypot(__rhul.driver.x-(%s),__rhul.driver.z-(%s))>1'%tuple(a),200000))); await P('y'); await clk('[data-car=van]'); ok.append(('no change while moving',await J("__rhul.car.spec.id=='shuttle'"))); await pg.keyboard.up('w'); await P('Escape'); await J('__rhul.driver.v=0')
    await clk('#tourBtn'); ok.append(('the tour takes the saloon',await J("__rhul.tour.active&&__rhul.car.spec.id=='saloon'"))); await P('p'); ok.append(('P pauses the tour, not the page',await J('__rhul.tour.paused!==false&&!__rhul.paused'))); await P('t')
    await clk('#moreBtn'); await clk('#carBtn'); ok.append(('vehicle in Settings',await J("!document.getElementById('garage').hidden"))); await clk('#garageClose')
    await P('m'); await pg.fill('#mapSearch','car park 14'); ok.append(('search finds a car park',(await J("document.querySelector('#mapResults b').textContent"))=='Car park 14')); await P('Enter'); ok.append(('and shows the ways there',await until("/min/.test(document.querySelector('#mapGo [data-act=drive] i').textContent)",20000))); await clk('#mapGo [data-act=steer]'); ok.append(('driving there by hand',await J("__rhul.guide.active&&__rhul.guide.active.name=='Car park 14'&&!!__rhul.play.park.S.goal"))); await P('v')
    await J("(()=>{const P=__rhul.play,R=__rhul;R.driver.v=0;P.getOut();P.stepOut&&!P.foot&&P.stepOut();P.standAt(0,0);const q=P.seats.find(q=>q.on=='Bench'&&!P.taken(q)&&P.walker.clear(q.x+Math.sin(q.h),q.z+Math.cos(q.h)));P.walker.place(q.x+Math.sin(q.h)*.9,q.z+Math.cos(q.h)*.9,q.h)})()"); ok.append(('a seat is offered',await until("/Bench/.test(%s)"%txt))); await P('e'); ok.append(('E sits down',await until('__rhul.walker.sit===1'))); await pg.keyboard.down('w'); ok.append(('W gets up',await until('!__rhul.play.S.seat'))); await pg.keyboard.up('w')
    await J("(()=>{const P=__rhul.play,l=P.landmarks.find(l=>l.sport=='tennis');P.standAt(l.at[0],l.at[1]+20)})()"); ok.append(('a game is offered',await until("/Tennis/.test(%s)&&/Watch/.test(document.getElementById('enterBtn').textContent)"%txt))); await P('e'); s0=await J("document.getElementById('score').textContent"); ok.append(('the score is shown',len(s0)>10)); await pg.wait_for_timeout(9000); await clk('[data-from=ball]'); ok.append(('follow the ball',await until("__rhul.play.sport.S.view=='ball'",20000))); ok.append(('the score moves',await until("document.getElementById('score').textContent!=%s"%json.dumps(s0),200000))); await P('e'); ok.append(('E goes back',await J("!__rhul.play.S.inspecting&&!document.getElementById('card').classList.contains('on')")))
    await J("(()=>{const R=__rhul,P=R.play;for(const it of R.items){if(!it.b||!it.b.data.name||it.entry)continue;const c=it.centre,p=it.rings[0][0],l=Math.hypot(p[0]-c[0],p[1]-c[1]),x=p[0]+(p[0]-c[0])/l*4,z=p[1]+(p[1]-c[1])/l*4;if(!P.walker.clear(x,z)||R.entrances.near(x,z,9)||R.houseBy(x,z)!==it)continue;P.walker.place(x,z,0);if(P.landmark()||P.seatNear(3))continue;window.__h=it.b.data.name;break}})()"); ok.append(('the building beside one is named',await until("%s===window.__h"%txt))); await P('e'); ok.append(('and tells about itself',await J("document.querySelector('#card h2').textContent===window.__h")))
    for a,b in ok: print('ok  ' if b else 'FAIL',a)
    print('ERR',[e for e in errs if 'ERR_FAILED' not in e]); await b.close()
  finally: srv.kill()
asyncio.run(main())

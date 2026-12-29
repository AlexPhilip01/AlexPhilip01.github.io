(()=>{const R=__rhul,d=R.driver,G=R.grid,C=R.data&&__rhul.map?null:null,o={};const env=R.football?null:null;
const c9=__rhul.env.car_park9,ro=R.tour.router,dt=1/30;R.tour.stop&&R.tour.stop();d.autopilot=false;d.roadRules=true;R.tour.active=false;
// every bay: the middle of the space between two neighbouring lines. In from the road by hand steering, nose first, with 'roads only' on and solid walls, then back out
const bays=[],W=c9.lines.filter(l=>l[4]==='w'),Y=c9.symbols.map(s=>({x:s[0]+Math.sin(s[2])*.9,z:s[1]+Math.cos(s[2])*.9,h:s[2],k:'Blue Badge'}));bays.push(...Y);
// covered bays lie either side of each line, between it and the next pier; open ones between two lines. A 4.6 m car in a 4 m bay leaves its tail just outside, as photographed
const openL=W.filter(l=>l[3]>4),cov=W.filter(l=>l[3]<=4);for(const l of cov)for(const e of [-1.2,1.2]){const a=l[2];bays.push({x:l[0]+Math.cos(a)*e-Math.sin(a)*.95,z:l[1]-Math.sin(a)*e-Math.cos(a)*.95,h:a,k:'covered'})}
for(let i=1;i<openL.length;i++){const p=openL[i-1],q=openL[i],a=q[2];bays.push({x:(p[0]+q[0])/2-Math.sin(a)*.9,z:(p[1]+q[1])/2-Math.cos(a)*.9,h:a,k:'open'})}
const res=bays.map(b=>{const sx=Math.sin(b.h),sz=Math.cos(b.h),back=b.k==='open'?4.6:5.2,st=[b.x-sx*back,b.z-sz*back];let ok=true,why='';d.place(st[0],st[1],b.h);if(d.blockedAt(d.x,d.z,d.h)){why='start';ok=false}let t=0;const dist=()=>(b.x-d.x)*sx+(b.z-d.z)*sz;while(ok&&t<12&&dist()>.35){d.update(dt,{throttle:d.v<1.6?1:0,brake:d.v>1.9?.4:0});t+=dt}if(dist()>.6){ok=false;why=why||'stopped '+dist().toFixed(1)+' m short'}
 while(d.v>.05&&t<20){d.update(dt,{brake:1});t+=dt}const end=[d.x,d.z];let u=0;while(ok&&u<12&&dist()<back-1){d.update(dt,{brake:.7});u+=dt}if(ok&&dist()<back-1.4){ok=false;why='could not reverse out'}return{k:b.k,ok,why,x:+b.x.toFixed(1),z:+b.z.toFixed(1),surface:R.lc.at(b.x,b.z)}});
o.bays={tested:res.length,ok:res.filter(r=>r.ok).length,kinds:res.reduce((s,r)=>(s[r.k]=(s[r.k]||0)+1,s),{}),bad:res.filter(r=>!r.ok)};
// the way in from the campus, the turning head at the end, and the way out again
const F=(()=>{R.tour.driveTo(-90,-100,'x');const f=R.tour.autopilot.follow.constructor;R.tour.stop();return f})();
const go=(a,b)=>{const r=ro.route(...a,...b);let q=r.pts;for(let k=0;k<2;k++){const u=[q[0]];for(let i=0;i<q.length-1;i++){const A=q[i],B=q[i+1];u.push([A[0]*.75+B[0]*.25,A[1]*.75+B[1]*.25],[A[0]*.25+B[0]*.75,A[1]*.25+B[1]*.75])}u.push(q[q.length-1]);q=u}d.autopilot=true;d.place(q[0][0],q[0][1],Math.atan2(q[3][0]-q[0][0],q[3][1]-q[0][1]));const f=new F(q);let t=0,hit=0,at=[];while(!f.done&&t<400){const h=d.lastHit;d.update(dt,f.control(d,9,dt));if(d.lastHit!==h){hit++;const w=Math.round(d.x)+','+Math.round(d.z);if(!at.includes(w))at.push(w)}t+=dt}let L=0;for(let i=1;i<r.pts.length;i++)L+=Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]);d.autopilot=false;return{arrives:f.done,metres:Math.round(L),hits:hit,at}};
o.fromMainGate=go([R.start.x,R.start.z],[211,136.9]);o.toExit=go([211,136.9],[-380,86]);
// a three-point turn at the head of the road
d.roadRules=true;d.place(262,165.4,Math.atan2(8,5.4));let t=0,h0=d.h,turned=0,ph=1,pt=0;while(t<60&&turned<2.9){const c=d.update.call(d,dt,ph>0?{throttle:d.v<2?1:0,steer:1}:{brake:d.v>.2?1:.7,steer:-1});t+=dt;pt+=dt;let q=d.h-h0;q=Math.atan2(Math.sin(q),Math.cos(q));turned=Math.max(turned,Math.abs(q));if(pt>3.2||(pt>1&&Math.abs(d.v)<.1)){ph=-ph;pt=0}}o.turnRound={degrees:Math.round(turned*57.3),seconds:Math.round(t)};
// clearance, walls, headroom
const mid=c9.strips.map(s=>s.reduce((a,p)=>[a[0]+p[0]/s.length,a[1]+p[1]/s.length],[0,0]));const u=R.data.buildings.find(b=>b.id==='B64').undercroft;o.headroom=u.map(q=>{const f=q.o.map(p=>R.terrain.surface(p[0],p[1]));return +(q.soffit-Math.max(...f)).toFixed(2)});
o.backWallSolid=u.map(q=>q.walls.every(([a,b,c,e])=>{for(let s=.1;s<1;s+=.1)if(!G.isSolid(a+(c-a)*s,b+(e-b)*s))return false;return true}));
// not to be confused with Car Park 17
const S=__rhul.env.parking_signs,s9=S.find(s=>s[3]==='9'),s17=S.find(s=>s[3]==='17');o.signs={P9:s9.slice(0,2),P17:s17.slice(0,2),count9:S.filter(s=>s[3]==='9').length,count17:S.filter(s=>s[3]==='17').length,apart:Math.round(Math.hypot(s9[0]-s17[0],s9[1]-s17[1]))};
const p=ro.route(211,136.9,349,215);let L=0;for(let i=1;i<p.pts.length;i++)L+=Math.hypot(p.pts[i][0]-p.pts[i-1][0],p.pts[i][1]-p.pts[i-1][1]);o.roadFrom9to17=Math.round(L);
return JSON.stringify(o)})()

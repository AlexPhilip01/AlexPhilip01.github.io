(()=>{const R=__rhul,lcAt=(x,z)=>R.lc.at(x,z),T=R.tour,d=R.driver,ro=T.router,G=R.grid,dt=1/30,o={},S=R.start;
const near=(p)=>{let b=[1e9,-1,0];ro.edges.forEach((e,i)=>{for(let k=1;k<e[4].length;k++){const[a,c]=[e[4][k-1],e[4][k]],dx=c[0]-a[0],dz=c[1]-a[1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l)),D=Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);if(D<b[0])b=[D,i,Math.atan2(dx,dz)]}});return b};
const wrong=(pts)=>{let w=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1)continue;for(let t=1;t<L-1;t+=2){const q=near([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L]);const dr=ro.dir[q[1]];if(dr&&q[0]<1&&dr*Math.cos(q[2]-Math.atan2(b[0]-a[0],b[1]-a[1]))<-.5)w++}}return w};
const inside=(pts,st)=>{let n=0;for(const a of R.data.access.filter(a=>st.includes(a.status)&&a.pts.length>1))for(const q of pts)for(let i=1;i<a.pts.length;i++){const[p0,p1]=[a.pts[i-1],a.pts[i]],dx=p1[0]-p0[0],dz=p1[1]-p0[1],t=Math.max(0,Math.min(1,((q[0]-p0[0])*dx+(q[1]-p0[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(q[0]-p0[0]-dx*t,q[1]-p0[1]-dz*t)<a.w/2-1){n++;break}}return n};
const exit=[-382,96];let n=0,noTo=[],noFrom=[],ww=[],thr=[];const len=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s};const outs={};
for(const it of R.items){if(!it.centre)continue;n++;const g=ro.nearestClear(it.centre[0],it.centre[1],G,4,[S.x,S.z]);const a=ro.route(S.x,S.z,g[0],g[1],null),b=ro.route(g[0],g[1],exit[0],exit[1],null);if(!a)noTo.push(it.key);if(!b)noFrom.push(it.key);for(const[r,m]of[[a,'in'],[b,'out']])if(r){if(wrong(r.pts))ww.push([it.key,m,wrong(r.pts)]);if(inside(r.pts,['restricted','closed']))thr.push([it.key,m])}}
o.destinations=n;o.noRouteIn=noTo;o.noRouteOut=noFrom;o.wrongWay=ww;o.throughClosed=thr;
// permitted alternatives: gate to A30 out
const R2=(a,b)=>{const r=ro.route(...a,...b,null);return r?Math.round(len(r.pts)):null};
o.squareToMainGateOutside=R2([-118,-52],[-262,-125]);o.gateToSquare=R2([-262,-125],[-118,-52]);

const push=(pl,sec=14)=>{T.stop();d.autopilot=false;const[a,b]=pl;d.place(a[0],a[1],Math.atan2(b[0]-a[0],b[1]-a[1]));d.v=0;d.noEntryText=null;let m='',k=1;for(let t=0;t<sec;t+=dt){const[tx,tz]=pl[k];let e=Math.atan2(tx-d.x,tz-d.z)-d.h;e=Math.atan2(Math.sin(e),Math.cos(e));d.autopilot=false;d.update(dt,{throttle:d.v<4?.6:0,brake:0,steer:Math.max(-1,Math.min(1,e*SG)),handbrake:false});if(d.noEntryText)m=d.noEntryText.slice(0,14);if(Math.hypot(d.x-tx,d.z-tz)<3){k++;if(k===pl.length)return'PASS'+(m?' ('+m+')':'')}}return['STOP',[Math.round(d.x*10)/10,Math.round(d.z*10)/10],m]};
let SG=2;{d.place(-90,-100,0);d.v=3;d.autopilot=false;const h=d.h;for(let i=0;i<15;i++)d.update(dt,{throttle:.3,brake:0,steer:1});o.steerSign=Math.sign(Math.atan2(Math.sin(d.h-h),Math.cos(d.h-h)));SG=2*o.steerSign||2}
const rev=p=>p.slice().reverse(),pt=(i)=>ro.edges[i][4];
const mg=[[-254,-115],[-250,-108],[-243,-98],[-234,-83]],ex=[[-361,55],[-360,66],[-364,75],[-369,80],[-377,87.5]],pg=[[192,-440],[197,-432],[201,-425],[204,-420]];
o.mainGateIn=push(mg);o.mainGateOut=push(rev(mg));o.exitOut=push(ex);o.exitIn=push(rev(ex));o.piggeryIn=push(pg);o.piggeryOut=push(rev(pg));
o.davisonIn=push([[-34.5,-146],[-34.5,-133],[-34.5,-122]]);o.p196=push([[208,-100.5],[196,-100.5],[186,-100.5]]);o.p196b=push([[186,-100.5],[196,-100.5],[208,-100.5]]);
const e1=ro.extra.map((v,i)=>v?pt(i):0).filter(Boolean);o.permitEdges=e1.map(p=>[p,push(p,60),push(rev(p),60)]);
const g=R.items.find(i=>i.key==='estates'),gp=ro.nearestClear(...g.centre,G,4,[S.x,S.z]);{const pp=ro.route(S.x,S.z,...gp,null).pts;o.estIn=pp.filter(q=>inside([q],['restricted','closed'])).map(q=>q.map(Math.round));o.estRoute=pp.filter((_,i)=>i%4===0).map(q=>q.map(Math.round))}o.dav=[G.isSolid(-34.5,-146),lcAt(-34.5,-146)];o.est=[g.centre.map(Math.round),gp.map(Math.round),ro.route(S.x,S.z,...gp,null).pts.slice(-4).map(p=>p.map(Math.round))];
return JSON.stringify(o)})()

(()=>{const R=__rhul,D=R.driver,U=R.under,T=R.terrain,out={};
const sv=[D.x,D.z,D.h,D.roadRules];D.roadRules=false;
const go=(P,limit=60)=>{D.low=undefined;D.wasIn=false;D.place(P[0][0],P[0][1],Math.atan2(P[1][0]-P[0][0],P[1][1]-P[0][1]));let i=1,t=0,hit=0,low=0,head=9,jump=0,yy=D.y;D.lastHit=0;while(i<P.length&&t<limit){const dx=P[i][0]-D.x,dz=P[i][1]-D.z;if(Math.hypot(dx,dz)<1.6){i++;continue}const a=Math.atan2(dx,dz)-D.h,e=Math.atan2(Math.sin(a),Math.cos(a)),h0=D.lastHit;D.update(1/60,{throttle:.6,brake:0,steer:Math.max(-1,Math.min(1,e*2.2))});if(D.lastHit!==h0)hit++;t+=1/60;jump=Math.max(jump,Math.abs(D.y-yy));yy=D.y;if(U.inside(D.x,D.z)&&U.covered(D.x)){if(D.low){low++;head=Math.min(head,U.soffit-D.y)}}}return{arrived:i>=P.length,seconds:+t.toFixed(1),contacts:hit,below:low>0,headroom:low?+head.toFixed(2):null,largestStep:+jump.toFixed(3),at:[+D.x.toFixed(1),+D.z.toFixed(1)]}};
const path=[[159.4,64],[158.2,71],[157,76.6],[153,79.6],[146,79.6],[141,79.6],[137,79.5],[131.6,78.8],[126,77.5]];
out.eastToWest=go(path);out.westToEast=go(path.slice().reverse());
const E=R.data.roads.edges.flatMap(e=>e[4]).filter(p=>p[1]>58&&p[1]<104&&p[0]>140&&p[0]<162).sort((a,b)=>b[1]-a[1]);const road=E;out.road=E;out.overNorth=go(road);out.overSouth=go(road.slice().reverse());
out.heights={floorEast:+U.floor(154,79.6).toFixed(2),floorMiddle:+U.floor(149,79.6).toFixed(2),floorWest:+U.floor(144,79.6).toFixed(2),soffit:+U.soffit.toFixed(2),deck:+U.deckY.toFixed(2),clearMin:+Math.min(...[146.2,147,148,149,150,151,152].map(x=>U.soffit-U.floor(x,79.6))).toFixed(2)};
let g=0,gx=0;for(let x=139.2;x<156;x+=.2){const s=Math.abs(U.floor(x+.2,79.6)-U.floor(x,79.6))/.2;if(s>g){g=s;gx=x}}out.steepest=[+(g*100).toFixed(1)+'%',+gx.toFixed(1)];
out.ends=U.segs.filter(s=>s.end).map(s=>{const x=(s.a[0]+s.b[0])/2,z=(s.a[1]+s.b[1])/2;return +(U.floor(x,z)-T.surface(x,z)).toFixed(3)});
D.roadRules=sv[3];D.low=false;D.place(sv[0],sv[1],sv[2]);return JSON.stringify(out)})()

// The groups near the doors: where they stand, and whether anybody who walks goes through them, for window.__minutes (30) minutes of scene time.
(()=>{const R=__rhul,G=R.gathering,o={people:G.people.length,places:G.report,road:0,wall:0,air:0,door:0,through:[]},dt=1/10,far={x:0,z:9999,h:0,v:0,len:5,wid:2};
for(const p of G.people){if(R.lc.at(p.x,p.z)===3)o.road++;if(R.grid.isSolid(p.x,p.z))o.wall++;if(Math.abs(p.y-R.terrain.surface(p.x,p.z))>.02)o.air++;for(const d of R.entrances.doors)if(Math.hypot(d.x-p.x,d.z-p.z)<2)o.door++}
const on={},near=new Set();for(let i=0;i<(window.__minutes||30)*60/dt;i++){R.junction.update(dt,null,[]);R.students.update(dt,null,false,[]);if(i%3)continue;
for(const[n,L]of[['door to door',R.comings.people],['walker',R.walkers.walkers],['student',R.students.people]])L.forEach((q,k)=>{if(q.away||q.gone||q.y<-50)return;for(const p of G.people){const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<6)near.add(n+k);if(d<.38){const key=n+k+'/'+p.i;if(!on[key]){on[key]=1;o.through.push([n+' '+k,+p.x.toFixed(1),+p.z.toFixed(1),+d.toFixed(2)])}}}})}
o.passed=near.size;G.setNight(1);o.night=G.people.filter(p=>!p.gone).length;G.setNight(0);return JSON.stringify(o)})()

import assert from 'node:assert/strict';
import {createGame,begin,scan,tick,issueOrder,neighbors,available,committed,allocation,stopOrder,build,quoteBuilding,serialize,deserialize,rng} from '../dist/engine.js';
const nearestNeutral=(g,n)=>n.front.flatMap(i=>neighbors(g,i)).filter(x=>g.owner[x]===-1);
function start(seed,map='med',bots=40){
 const g=createGame({scale:1,map,bots,seed,crises:false,unrest:false}),n=g.nations[0],p=g.land[Math.floor(g.land.length*.48)];
 assert(begin(g,g.owner[p]===-1?p:g.land.find(i=>g.owner[i]===-1)));return {g,n};
}
// Reproduce the original lock, even with no improvements and zero starting treasury.
for(const [map,seed] of [['med',9813],['europe',821],['world',421]]){
 const {g,n}=start(seed,map,12);for(const b of g.nations.slice(1))b.next=Infinity;
 const random=rng(seed),old=n.area;let accepted=0,after45=0;
 n.treasury=0;scan(g);assert(n.stats.net>0);
 for(let t=0;t<120;t++){
  if(t%2===0){const f=nearestNeutral(g,n);if(f.length){const q=issueOrder(g,0,f[Math.floor(random()*f.length)],.4);if(q.ok){accepted++;if(t>=45)after45++}}}
  for(let i=0;i<10;i++){tick(g,.1);assert(committed(n)<=n.force+1e-6);assert(n.force>=0&&n.treasury>=0)}
 }
 scan(g);
 assert(n.treasury>100&&accepted>8&&after45>3,JSON.stringify({map,accepted,after45,treasury:n.treasury}));
 assert(n.area>old*6);assert(n.stats.cap<n.pop*.116);
 console.log(map,'120s: accepted',accepted,'after 45s',after45,'area',n.area,'treasury',Math.round(n.treasury));
}
// A single directional order on unobstructed land must stay connected and compact.
{
 const g=createGame({scale:1,map:'med',bots:4,seed:123,crises:false}),n=g.nations[0];
 for(const m of g.nations.slice(1))m.next=Infinity;
 const p=g.land.find(i=>i%g.w>120&&i%g.w<550&&Math.floor(i/g.w)>150&&Math.floor(i/g.w)<g.h-30&&[-25,0,25].every(dx=>[-25,0,25].every(dy=>g.owner[i+dx+dy*g.w]===-1)));
 assert(begin(g,p));assert(issueOrder(g,0,p+25,.7).ok);for(let i=0;i<100;i++)tick(g,.1);scan(g);
 const connected=new Set([p]),queue=[p];while(queue.length){const i=queue.pop();for(const j of neighbors(g,i))if(g.owner[j]===0&&!connected.has(j)){connected.add(j);queue.push(j)}}
 assert.equal(connected.size,n.area);
 const perimeter=[...connected].reduce((sum,i)=>sum+4-neighbors(g,i).filter(j=>g.owner[j]===0).length,0);
 assert(perimeter*perimeter/(4*Math.PI*n.area)<2,'Territory is too elongated');
 console.log('PASS: compact connected directional expansion.');
}
// Intentionally make the budget unsustainable: emergency savings must allow recovery,
// while neutral orders remain possible, then infrastructure improves the situation.
const {g,n}=start(71);for(const b of g.nations.slice(1))b.next=Infinity;
n.treasury=0;n.tax=5;n.research=65;n.investment=65;n.stability=35;scan(g);
assert(n.austerity&&n.stats.net>0);
const p=nearestNeutral(g,n)[0];assert(issueOrder(g,0,p,.8).ok);
for(let i=0;i<400;i++)tick(g,.1);
assert(n.treasury>20);stopOrder(g,0);assert(available(n)>500);
const before=n.stats.govCap;n.treasury=10000;
const pos=g.land.find(i=>quoteBuilding(g,0,'admin',i).ok);assert(build(g,0,'admin',pos).ok);assert(n.stats.govCap>before);
const free=available(n),alloc=allocation(n,.8);assert(alloc<free);assert(alloc>0);
const saved=deserialize(serialize(g));assert(saved.nations[0].stats.reserveRate>0);
console.log('PASS: austerity recovery, neutral access without gold, administrative buildings, compatible saves.');
// Five minutes of 100 autonomous rivals on the largest map. Existing non-dispute
// pacts with the test nation prevent early elimination from cutting off this load test.
const stress=start(9813,'east',100);stress.g.pacts=stress.g.nations.slice(1).map(x=>({a:0,b:x.id,peace:true,trade:false}));let accepted=0,failed=0;const r=rng(5),startTime=performance.now();
for(let t=0;t<300;t++){
 const {g,n}=stress;
 if(t%3===0&&!g.finished){const f=nearestNeutral(g,n);if(f.length){if(issueOrder(g,0,f[Math.floor(r()*f.length)],.4).ok)accepted++;else failed++;}}
 for(let i=0;i<10;i++)tick(g,.1);
 if(t%15===0){assert(g.nations.every(x=>Number.isFinite(x.stats.net)&&x.treasury>=0&&x.force>=0&&committed(x)<=x.force+.01));}
}
scan(stress.g);assert(stress.g.nations.slice(1).some(n=>n.area>1000));assert(accepted>5);
assert.equal(stress.g.nations.reduce((s,n)=>s+n.area,0),stress.g.owner.filter(x=>x>=0).length);
assert(stress.g.time>299,'Simulation ended early: '+stress.g.time);
console.log('PASS: 300s active 100-bot simulation in',Math.round(performance.now()-startTime),'ms; accepted',accepted,'failed',failed,'area',stress.n.area);

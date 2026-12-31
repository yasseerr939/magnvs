import assert from 'node:assert/strict';
import {createGame,begin,neighbors,tick,issueOrder,quoteOrder,stopOrder,serialize,deserialize,available,committed,quoteBuilding,build,scan} from '../dist/engine.js';
const g=createGame({map:'iberia',bots:4,seed:584,crises:false,unrest:false}),n=g.nations[0];
assert(begin(g,g.land.find(p=>g.owner[p]===-1&&p%g.w>g.w*.35&&p%g.w<g.w*.64&&Math.floor(p/g.w)>g.h*.45&&Math.floor(p/g.w)<g.h*.63)));
for(const b of g.nations.slice(1))b.next=b.nextBuild=b.nextDip=Infinity;
const initial=n.area,front=()=>n.front.flatMap(x=>neighbors(g,x)).filter(p=>g.owner[p]===-1);
const [p]=front(),q=issueOrder(g,0,p,.4,{sustain:true});assert(q.ok,q.why);
const id=q.order.id;
for(let i=0;i<100;i++)tick(g,.1);
const at10=n.area;
assert(at10>initial*2,'first click produces substantial early growth');
const newTarget=front().at(-1),before=serialize(g),preview=quoteOrder(g,0,newTarget,.4,true,{sustain:true});
assert(preview.ok&&preview.redirect);assert.equal(serialize(g),before);
const free=available(n),order=issueOrder(g,0,newTarget,.4,{sustain:true});assert(order.ok&&order.redirected);assert.equal(order.order.id,id);assert.equal(n.orders.length,1);assert.equal(available(n),free);
for(let i=0;i<200;i++){tick(g,.1);assert(committed(n)<=n.force+1e-6)}
assert(n.area>at10,'growth persists after initial allocation');
console.log('First click:',initial,'→',at10,'cells at 10 sec; redirected:',n.area,'cells at 30 sec.');
// Administration is a genuine pause, not cancellation. A save retains the order.
for(let i=0;i<1200&&!n.orders.some(o=>o.waitReason==='administration');i++)tick(g,.1);
assert(n.orders.some(o=>o.waitReason==='administration'),'administrative pressure must pause the front');
const blockedArea=n.area;assert.equal(committed(n),0);
for(let i=0;i<20;i++)tick(g,.1);assert.equal(n.area,blockedArea);
const restored=deserialize(serialize(g)),r=restored.nations[0];assert.equal(r.orders[0].waitReason,'administration');
r.treasury=100000;r.resources.wood=r.resources.ore=100000;
for(let i=0;r.stats.pressure>1.25&&i<8;i++){const pos=restored.land.find(p=>restored.owner[p]===0&&quoteBuilding(restored,0,'admin',p).ok);assert(pos!==undefined);assert(build(restored,0,'admin',pos).ok);scan(restored)}
assert(r.stats.pressure<=1.25);for(let i=0;i<40;i++)tick(restored,.1);
assert(r.area>blockedArea,'construction reactivates existing order');assert(r.orders.some(o=>o.id===id));stopOrder(restored,0,id);assert.equal(r.orders.length,0);
console.log('PASS: redirect without double allocation, continuous growth, administrative pause, save/reload and resumption after actual construction.');
// The urban and logistics progression is earned in play; idle scans never add maturity.
r.treasury=100000;r.resources.wood=r.resources.ore=100000;
function place(type){const p=restored.land.find(i=>restored.owner[i]===0&&quoteBuilding(restored,0,type,i).ok);assert(p!==undefined);const q=build(restored,0,type,p);assert(q.ok,q.why);return q.building}
const city=place('city'),developed=city.development,logistics=r.stats.logistics;
place('road');place('granary');assert(r.stats.logistics>logistics);
for(let i=0;i<30;i++)scan(restored);assert.equal(city.development,developed,'UI scans are not time progression');
for(let i=0;i<300;i++)tick(restored,.2);assert(city.development>developed&&city.development<=100,'city grows with simulation time');
const roundTrip=deserialize(serialize(restored));assert.equal(roundTrip.buildings.find(b=>b.id===city.id).development,city.development);
console.log('PASS: new city maturity, logistics development and save continuity.');

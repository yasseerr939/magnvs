import assert from 'node:assert/strict';
import {MAPS} from '../dist/maps.js';
import {createGame,begin,tick,scan,neighbors,issueOrder,build,improve,coast,quoteBuilding,diplomacy,relation,converse,market,serialize,deserialize} from '../dist/engine.js';
for(const map of Object.keys(MAPS)){
 const g=createGame({scale:1,map,bots:12,seed:42});assert(g.land.length>50000);assert(g.nations.slice(1).every(n=>n.area>0));
}
const g=createGame({scale:1,map:'med',bots:40,seed:843}),n=g.nations[0];
let p=g.land.find(i=>g.owner[i]===-1&&coast(g,i)&&neighbors(g,i).filter(j=>g.owner[j]===-1).length>=3);
assert(begin(g,p));let old=n.area;const target=n.front.flatMap(i=>neighbors(g,i)).find(i=>g.owner[i]===-1);
assert(issueOrder(g,0,target,.7).ok);for(let i=0;i<60;i++)tick(g,.2);scan(g);assert(n.area>old);assert(n.force<=n.stats.cap+1);
n.treasury=100000;
for(const kind of ['farm','city','port','admin','market']){
 let q=g.land.find(i=>quoteBuilding(g,0,kind,i).ok);if(q===undefined&&kind==='port')continue;
 assert.notEqual(q,undefined);const result=build(g,0,kind,q);assert(result.ok,result.why);if(kind==='city')assert(improve(g,0,result.building.id).ok);
}
assert(n.counts.city>=2);assert(n.stats.cap<n.pop*.116);g.nations[1].treasury=10000;
while(relation(g,0,1)<65)assert(diplomacy(g,0,1,'gift').ok);
assert(converse(g,0,1,'Quiero un pacto comercial').ok);assert(converse(g,0,1,'Solicito un préstamo de 300').ok);assert.equal(n.debt,300);assert(converse(g,0,1,'Devolver préstamo de 300').ok);assert.equal(n.debt,0);
assert(market(g,0,'food',50,'buy').ok);assert(market(g,0,'food',50,'sell').ok);assert(market(g,0,'food',1000000,'sell').ok===false||n.resources.food>=0);
n.tech=100;tick(g,.2);assert.equal(n.era,1);
const copy=deserialize(serialize(g));assert.deepEqual(copy.owner,g.owner);assert(copy.started);assert.equal(copy.nations[0].name,n.name);
const stress=createGame({scale:1,map:'med',bots:100,seed:78});assert(begin(stress,stress.land.find(i=>stress.owner[i]===-1)));const time=performance.now();
for(let i=0;i<300;i++)tick(stress,.2);scan(stress);
assert(stress.nations.every(x=>Number.isFinite(x.stats.net)&&x.treasury>=0&&x.force>=0&&x.stability>=0&&x.stability<=100));
assert(stress.owner.every(x=>x>=-2&&x<stress.nations.length));
assert.equal(stress.nations.reduce((s,n)=>s+n.area,0),stress.owner.filter(x=>x>=0).length);
assert(stress.nations.slice(1).some(n=>n.area>200));
console.log('PASS: six maps, expansion, construction, economics, treaties, loans, technology, serialization, 100 bots; 60 seconds simulated in',Math.round(performance.now()-time),'ms.');

// Multiple orders reserve independent portions of the same pool.
const {available,committed,stopOrder}=await import('../dist/engine.js');
const multi=createGame({scale:1,map:'med',bots:12,seed:193});const initial=multi.land.find(i=>multi.owner[i]===-1&&i%multi.w>130&&i%multi.w<550&&Math.floor(i/multi.w)>220&&neighbors(multi,i).every(j=>multi.owner[j]===-1));assert(begin(multi,initial));const me=multi.nations[0];me.force=20000;me.treasury=10000;
const neutral=multi.land.filter(i=>multi.owner[i]===-1&&multi.landmass[i]===multi.landmass[initial]);
const q1=neutral.find(i=>i%multi.w>initial%multi.w+25),q2=neutral.find(i=>i!==q1&&Math.hypot(i%multi.w-q1%multi.w,Math.floor(i/multi.w)-Math.floor(q1/multi.w))>35);
assert(issueOrder(multi,0,q1,.4).ok);assert(issueOrder(multi,0,q2,.4).ok);assert.equal(me.orders.length,2);
assert(committed(me)<=me.force);const freeBefore=available(me);const original=me.orders[0].budget;
assert(issueOrder(multi,0,q1,.2).reinforced);assert(me.orders[0].budget>original);assert(available(me)<freeBefore);
const snapshot=deserialize(serialize(multi));assert.equal(snapshot.nations[0].orders.length,2);assert(snapshot.nations[0].orders[0].seen instanceof Set);
stopOrder(multi,0,me.orders[0].id);assert.equal(me.orders.length,1);assert(available(me)>0);for(let i=0;i<100;i++){tick(multi,.1);assert(committed(me)<=me.force+.01)}
// Backward compatibility: a former single-order save is migrated to the new format.
const legacy=JSON.parse(serialize(snapshot));legacy.nations[0].order=legacy.nations[0].orders[0];delete legacy.nations[0].orders;delete legacy.nextOrder;const migrated=deserialize(legacy);
assert.equal(migrated.nations[0].orders.length,1);
console.log('PASS: independent orders, reinforcements, reserve conservation, cancellation and legacy save migration.');

import assert from 'node:assert/strict';
import {MAPS} from '../dist/maps.js';
import {createGame,begin,scan,tick,issueOrder,issueVoyage,quoteVoyage,neighbors,available,committed,stopOrder,serialize,deserialize,build,quoteBuilding,rng} from '../dist/engine.js';
const g=createGame({map:'med',bots:12,seed:42,crises:false,unrest:false}),n=g.nations[0],m=MAPS.med;
assert.equal(g.w,m.w*3);assert.equal(g.h,m.h*3);assert(g.land.length>m.land*8.8);assert(g.land.length<m.land*9.2);
const pos=(lon,lat)=>Math.floor((m.north-lat)/(m.north-m.south)*g.h)*g.w+Math.floor((lon-m.west)/(m.east-m.west)*g.w);
function nearest(p){let best=-1,dist=Infinity;for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){const q=p+y*g.w+x;if(g.owner[q]===-1&&x*x+y*y<dist){best=q;dist=x*x+y*y}}return best}
const mainland=nearest(pos(5.35,43.35)),island=nearest(pos(9.15,42.15));
assert(mainland>=0&&island>=0&&g.landmass[mainland]!==g.landmass[island]);
for(const b of g.nations.slice(1))b.next=1e8;
assert(begin(g,mainland));assert(n.stats.cap<n.pop*.116);
const before=n.area,treasury=n.treasury;
assert.equal(issueOrder(g,0,island,.4).sea,true);assert.equal(n.orders.length,0);assert.equal(n.area,before);assert.equal(n.treasury,treasury);
const quote=quoteVoyage(g,0,island,.4);assert(quote.ok,quote.why);
const q=issueVoyage(g,0,island,.4);assert(q.ok,q.why);assert.equal(n.treasury,treasury-150);assert.equal(g.owner[q.order.pos],-1);assert.equal(q.order.kind,'voyage');
const copy=deserialize(serialize(g));assert.deepEqual(copy.owner,g.owner);assert.equal(copy.nations[0].orders[0].kind,'voyage');assert(serialize(g).length<500000);
for(let k=0;k<100;k++){tick(g,.1);tick(copy,.1);assert(committed(n)<=n.force+.001)}
assert.equal(g.owner[q.order.pos],0);assert.equal(copy.owner[q.order.pos],0);
scan(g);assert(n.area>before);assert(g.land.some(i=>g.landmass[i]===g.landmass[island]&&g.owner[i]===0));
console.log('PASS: Corsica separated from mainland; explicit timed maritime connection, save during voyage, reserves and cost preserved. '+g.land.length+' playable cells.');
// A pact prohibits a new sea dispute, and a low reserve cannot start one.
const foreign=g.coasts.find(i=>g.owner[i]>0);const other=g.owner[foreign];g.pacts.push({a:0,b:other,peace:true,trade:false});assert.equal(quoteVoyage(g,0,foreign,.4).ok,false);
stopOrder(g,0);n.force=60;const neutral=g.coasts.find(i=>g.owner[i]===-1);assert(!issueVoyage(g,0,neutral,.4).ok);
// Legacy raw ownership array loads at its original resolution.
const old=createGame({map:'med',scale:1,bots:4,seed:123});assert(begin(old,old.land.find(i=>old.owner[i]===-1)));const legacy=JSON.parse(serialize(old));delete legacy.ownerRuns;legacy.owner=Array.from(old.owner);delete legacy.o.scale;const recovered=deserialize(legacy);assert.equal(recovered.w,m.w);assert.deepEqual(recovered.owner,old.owner);
// Broad fronts, compact geometry and performance on the enlarged map.
const wide=createGame({map:'med',bots:4,seed:135,crises:false,unrest:false}),me=wide.nations[0];for(const b of wide.nations.slice(1))b.next=1e8;
const p=wide.land.find(i=>i%wide.w>500&&i%wide.w<1650&&Math.floor(i/wide.w)>820&&Math.floor(i/wide.w)<wide.h-80&&[-55,-30,0,30,55].every(dx=>[-55,-30,0,30,55].every(dy=>wide.owner[i+dx+dy*wide.w]===-1)));
assert(begin(wide,p));assert(issueOrder(wide,0,p+60,.75).ok);for(let i=0;i<100;i++)tick(wide,.1);scan(wide);
const connected=new Set([p]),stack=[p];while(stack.length){const i=stack.pop();for(const j of neighbors(wide,i))if(wide.owner[j]===0&&!connected.has(j)){connected.add(j);stack.push(j)}}
assert.equal(connected.size,me.area);const perimeter=[...connected].reduce((sum,i)=>sum+4-neighbors(wide,i).filter(j=>wide.owner[j]===0).length,0);const compactness=perimeter**2/(4*Math.PI*me.area);assert(compactness<2.1,compactness);
console.log('PASS: broad connected shape with compactness',compactness.toFixed(2));
// Real-time load test with 100 autonomous rivals and no early termination.
const stress=createGame({map:'east',bots:100,seed:9813,crises:false,unrest:false});const player=stress.nations[0];assert(begin(stress,stress.land.find(i=>stress.owner[i]===-1)));stress.pacts=stress.nations.slice(1).map(x=>({a:0,b:x.id,peace:true,trade:false}));const r=rng(5),start=performance.now();let accepted=0;
for(let t=0;t<90;t++){if(t%3===0){const f=player.front.flatMap(i=>neighbors(stress,i)).filter(x=>stress.owner[x]===-1);if(f.length&&issueOrder(stress,0,f[Math.floor(r()*f.length)],.4).ok)accepted++;}for(let k=0;k<10;k++)tick(stress,.1)}
scan(stress);assert(stress.time>89);assert(accepted>5);assert(stress.nations.every(x=>Number.isFinite(x.stats.net)&&x.treasury>=0&&x.force>=0&&committed(x)<=x.force+.01));assert.equal(stress.nations.reduce((a,n)=>a+n.area,0),stress.owner.filter(x=>x>=0).length);console.log('PASS: 90 seconds with 100 rivals in',Math.round(performance.now()-start),'ms;',stress.land.length,'land cells, save',serialize(stress).length,'bytes');

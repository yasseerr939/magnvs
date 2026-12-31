import assert from 'node:assert/strict';
import {MAPS} from '../dist/maps.js';
import {BUILD_KEYS, BUILD_LABELS, shortcut} from '../dist/controls.js';
import {BUILDINGS, createGame, begin, issueOrder, stopOrder, tick, scan, serialize, deserialize, available, committed} from '../dist/engine.js';
assert.equal(Object.keys(MAPS).length,15);
assert.deepEqual(new Set(BUILD_KEYS),new Set(Object.keys(BUILDINGS)));
for(let i=0;i<8;i++){
 assert.equal(shortcut({key:String(i+1),code:'Digit'+(i+1)}).type,BUILD_KEYS[i]);
 assert.equal(shortcut({key:'!',code:'Digit'+(i+1),shiftKey:true}).type,BUILD_KEYS[i+8]);
}
assert.equal(shortcut({key:'d',code:'KeyD'}).id,'diplomacy');
assert.equal(shortcut({key:'c',code:'KeyC'}).id,'construct');
assert.equal(shortcut({key:'ArrowRight'}).kind,'pan');
assert.equal(shortcut({key:'d',ctrlKey:true}),null);
assert.equal(new Set(Object.values(BUILD_LABELS)).size,16);
console.log('PASS: 16 permanent construction numbers; C/D and camera independent.');
for(const [key,m] of Object.entries(MAPS)){
 assert(m.w*m.h*9<=4000000,`${key} save dimensions`);
 assert(m.runs.length%2===0);
 let land=0,prev=-1;for(let i=0;i<m.runs.length;i+=2){let p=m.runs[i],l=m.runs[i+1];assert(p>=prev&&l>0&&p+l<=m.w*m.h);land+=l;prev=p+l}
 assert.equal(land,m.land);
 const g=createGame({map:key,bots:4,scale:1,seed:639});
 const start=g.land.find(p=>g.owner[p]===-1);assert(begin(g,start));tick(g,.2);assert.equal(deserialize(serialize(g)).o.map,key);
}
console.log('PASS: all 15 geographic maps, starts and save round trips.');
const g=createGame({map:'iberia',bots:4,scale:3,seed:584,crises:false,unrest:false});
let start=g.land.find(p=>g.owner[p]===-1&&p%g.w>g.w*.35&&p%g.w<g.w*.64&&Math.floor(p/g.w)>g.h*.45&&Math.floor(p/g.w)<g.h*.63);
assert(begin(g,start));
g.nations.slice(1).forEach(n=>{g.pacts.push({a:0,b:n.id,trade:false,peace:true});n.next=9999;n.nextBuild=9999;n.nextDip=9999});
const n=g.nations[0],target=n.front.flatMap(i=>[i+1,i-1,i+g.w,i-g.w]).find(p=>g.owner[p]===-1);
const result=issueOrder(g,0,target,.2,{sustain:true});assert(result.ok);const initial=result.order.original;
for(let i=0;i<180;i++){tick(g,.1);assert(available(n)>=0);assert(committed(n)<=n.force+1e-6)}
assert(result.order.original>initial,'replenished from real reserve');assert(result.order.captured>0);
const restored=deserialize(serialize(g));assert(restored.nations[0].orders.some(o=>o.sustain),'sustained order saved');
stopOrder(restored,0);assert.equal(restored.nations[0].orders.length,0);
console.log('PASS: continuous neutral expansion replenishes, conserves reserve, persists and cancels.');

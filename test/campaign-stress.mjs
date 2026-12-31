// Optional repeatable accelerated test (not executed automatically by *.test.mjs).
import * as E from '../dist/engine.js';
import assert from 'node:assert/strict';
const full=process.argv.includes('--full'),g=E.createGame({map:'med',scale:full?3:1,bots:full?100:24,seed:87,rebuild:true,difficulty:'Difícil',crises:true,unrest:true,diplomacy:true,technology:true,victory:'Libre'}),n=g.nations[0];
assert(E.begin(g,g.land.find(p=>g.owner[p]===-1&&E.neighbors(g,p).every(q=>g.owner[q]===-1))));
n.auto=true;let threats=new Set(),counter=0,steps=0,t0=performance.now();
const duration=full?300:18000,dt=full?.12:1;
for(let i=0;i<Math.ceil(duration/dt)&&!g.finished;i++){E.tick(g,dt);steps++;
 for(const a of g.nations){if(a.lastAttacker>=0){threats.add(a.id);if(a.orders.some(o=>o.target===a.lastAttacker))counter++}assert(Number.isFinite(a.stats.net)&&a.treasury>=-.01&&a.force>=-.01&&E.committed(a)<=a.force+.01);assert(a.stats.taxes===0)}
 if(i%Math.round((full?60:1800)/dt)===Math.round((full?60:1800)/dt)-1)console.log(Math.round(g.time),'s',g.nations.filter(x=>x.alive).length,'alive',threats.size,'threatened',counter,'counter ticks',Math.round(performance.now()-t0),'ms');
}
console.log({seconds:g.time,steps,threats:threats.size,counter,alive:g.nations.filter(n=>n.alive).length,era:Math.max(...g.nations.map(n=>n.era)),buildings:g.buildings.length});
if(!full)assert(threats.size>0&&counter>0);
const copy=E.deserialize(E.serialize(g));assert.equal(copy.nations[0].area,g.nations[0].area);assert.equal(copy.nations[0].economicPolicy,g.nations[0].economicPolicy);

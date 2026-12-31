import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {MAPS} from '../dist/maps.js';
import {maritimeRoute,waterLine} from '../dist/navigation.js';

const board={w:22,h:16,owner:new Int16Array(22*16).fill(-2)};
const a=4*22+3,b=4*22+17;
board.owner[a]=board.owner[b]=-1;
for(let y=0;y<=10;y++)board.owner[y*22+10]=-1;
const nav=maritimeRoute(board,a,b);
assert(nav&&nav.length>14);
assert.equal(nav.points[0],a);assert.equal(nav.points.at(-1),b);
for(let i=2;i<nav.points.length-1;i++)assert(waterLine(board,nav.points[i-1],nav.points[i]));
assert(nav.points.some(p=>Math.floor(p/22)>10));
console.log('PASS: navigation around peninsula.');

const g=E.createGame({map:'med',bots:12,seed:42,rebuild:true,crises:false,unrest:false}),n=g.nations[0],m=MAPS.med;
const position=(lon,lat)=>Math.floor((m.north-lat)/(m.north-m.south)*g.h)*g.w+Math.floor((lon-m.west)/(m.east-m.west)*g.w);
function nearest(p){let best=-1,d=Infinity;for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){const q=p+y*g.w+x;if(g.owner[q]===-1&&x*x+y*y<d){best=q;d=x*x+y*y}}return best}
const mainland=nearest(position(5.35,43.35)),island=nearest(position(9.15,42.15));
for(const bot of g.nations.slice(1))bot.next=1e8;
assert(E.begin(g,mainland));
const q=E.quoteVoyage(g,0,island,.4);assert(q.ok,q.why);assert(q.seaPath.length>=3&&q.duration>=4);
for(let i=2;i<q.seaPath.length-1;i++)assert(waterLine(g,q.seaPath[i-1],q.seaPath[i]));
const v=E.issueVoyage(g,0,island,.4);assert(v.ok);
const restored=E.deserialize(E.serialize(g));assert.deepEqual(restored.nations[0].orders[0].seaPath,q.seaPath);
for(let i=0;i<Math.ceil((q.duration+1)/.12);i++){E.tick(g,.12);E.tick(restored,.12)}
assert.equal(g.owner[q.destination],0);assert.equal(restored.owner[q.destination],0);
console.log('PASS: Marseille–Corsica voyage and save.',{duration:q.duration,cost:q.cost,points:q.seaPath.length});
E.stopOrder(g,0);E.scan(g);const ready=n.stats.readiness;
n.stability=40;n.integration=20;n.resources.food=0;E.scan(g);
assert(n.stats.readiness<ready);assert(n.stats.cap<n.pop*.116);
console.log('PASS: readiness loss from poor governance.');

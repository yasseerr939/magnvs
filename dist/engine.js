import {MAPS} from './maps.js';
import {maritimeRoute} from './navigation.js';
import {ECONOMIC_POLICIES, BASE_PRICES, policyFor, normalizeEconomy, enterpriseBudget, tradeVolume, recoverPrices, automatedTrade} from './economy.js';
export {ECONOMIC_POLICIES} from './economy.js';
import {namePolity, regionalName, regionalRuler, settlementName, migrateIdentity} from './identity-data.js';
export const VERSION=2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), ERAS=['Antigüedad','Clásica','Medieval','Moderna','Industrial','Contemporánea','Digital'];
// All strength, resources, territorial contests, and finance in MAGNVS are abstract game statistics.
export const BUILDINGS={
 city:{name:'Ciudad',icon:'city',cost:680,era:0,wood:50,ore:20,about:'Vivienda, reservas e ingresos que crecen con el desarrollo urbano.'},
 farm:{name:'Granja',icon:'farm',cost:260,era:0,wood:30,about:'Suministro de alimentos.'},
 port:{name:'Puerto',icon:'port',cost:540,era:0,wood:55,ore:10,coast:true,about:'Comercio marítimo y conexión insular.'},
 market:{name:'Mercado',icon:'market',cost:420,era:0,wood:35,about:'Actividad mercantil e ingresos por servicios comerciales.'},
 admin:{name:'Gobierno',icon:'admin',cost:760,era:0,wood:40,ore:30,about:'Capacidad administrativa e integración.'},
 mine:{name:'Mina',icon:'mine',cost:420,era:0,wood:30,about:'Extracción de minerales.'},
 road:{name:'Camino',icon:'road',cost:230,era:0,wood:20,about:'Mejora la logística y la recuperación de reservas.'},
 granary:{name:'Almacén',icon:'granary',cost:280,era:0,wood:35,about:'Mejora el abastecimiento y la recuperación de reservas.'},
 academy:{name:'Academia',icon:'academy',cost:850,era:1,wood:35,ore:30,about:'Ciencia, prosperidad y tecnología.'},
 fort:{name:'Fortaleza',icon:'fort',cost:550,era:1,wood:35,ore:50,about:'Refuerza la resistencia territorial abstracta.'},
 hospital:{name:'Hospital',icon:'hospital',cost:690,era:2,wood:35,ore:30,about:'Bienestar y demografía.'},
 factory:{name:'Industria',icon:'factory',cost:1200,era:3,wood:40,ore:80,about:'Producción, empleo e ingresos.'},
 rail:{name:'Ferrocarril',icon:'rail',cost:900,era:4,ore:80,about:'Conecta ciudades e industrias.'},
 power:{name:'Energía',icon:'power',cost:1400,era:4,ore:100,about:'Capacidad industrial y energía.'},
 airport:{name:'Aeropuerto',icon:'airport',cost:2400,era:5,ore:150,about:'Comercio y conexiones internacionales.'},
 research:{name:'Investigación',icon:'research',cost:2200,era:6,ore:140,about:'Ciencia y productividad.'}
};
// Finite, repeatable national development paths, not extra mandatory menus.
export const REFORMS={
 admin:{name:'Administración regional',about:'+5% capacidad administrativa por nivel',era:0,base:1800,building:'admin'},
 supply:{name:'Red de abastecimiento',about:'+4% alimentos y +2% productividad por nivel',era:0,base:1400,building:'farm'},
 trade:{name:'Red comercial',about:'+7% ingresos comerciales por nivel',era:1,base:2200,building:'market'},
 welfare:{name:'Bienestar público',about:'+1,5 puntos de estabilidad objetivo por nivel',era:2,base:2600,building:'hospital'}
};
export const CITY_ROLES={
 general:{name:'Ciudad general',about:'Desarrollo sin especialización.',era:0,base:0},
 trade:{name:'Centro mercantil',about:'+12 ingresos comerciales/s por nivel urbano.',era:0,base:650},
 supply:{name:'Centro agrícola',about:'+13 producción de alimentos por nivel urbano.',era:0,base:500},
 administration:{name:'Centro administrativo',about:'+320 capacidad administrativa por nivel urbano.',era:0,base:720},
 science:{name:'Ciudad universitaria',about:'+1 capacidad científica por nivel urbano.',era:1,base:850}
};
export function quoteCityRole(g,id,bid,role){
 const b=g.buildings.find(x=>x.id===bid),n=g.nations[id],r=CITY_ROLES[role];
 if(!g.started||g.finished||!n?.alive||!b||g.owner[b.pos]!==id||!['city','capital'].includes(b.type)||!r)return {ok:false,why:'Ciudad no disponible.'};
 const current=b.role||'general',cost=role==='general'?0:Math.round(r.base*(1+(b.level-1)*.35));
 if(current===role)return {ok:false,cost,why:'Especialización actual.'};
 if(b.roleChangedAt!==undefined&&g.time-b.roleChangedAt<45)return {ok:false,cost,why:'Reorganización disponible en '+Math.ceil(45-g.time+b.roleChangedAt)+' s.'};
 if(n.era<r.era)return {ok:false,cost,why:'Disponible en '+ERAS[r.era]+'.'};
 if(n.treasury<cost)return {ok:false,cost,why:'Tesoro insuficiente.'};
 return {ok:true,cost};
}
export function specializeCity(g,id,bid,role){
 const q=quoteCityRole(g,id,bid,role);if(!q.ok)return q;
 const b=g.buildings.find(x=>x.id===bid),n=g.nations[id];n.treasury-=q.cost;b.role=role;b.roleChangedAt=g.time;
 if(id===0){event(g,b.name+' · '+CITY_ROLES[role].name,'good');scan(g)}
 return q;
}
const MAX_REFORM=10, recordFmt=new Intl.NumberFormat('es-ES');
const energyStressFor=s=>s.energyStress||0;
export const reformLevel=(n,id)=>n.reforms?.[id]||0;
function remember(n,time,msg){n.chronicle??=[];n.chronicle.unshift({time,msg});if(n.chronicle.length>24)n.chronicle.pop()}
export function quoteReform(g,id,type){const n=g.nations[id],r=REFORMS[type];if(!r||!n?.alive||!n.area||!g.started||g.finished)return {ok:false,why:'Programa no disponible.'};const level=reformLevel(n,type),next=level+1;
 const cost=Math.round(r.base*Math.pow(next,1.52)+n.area*(.35+next*.08)+(n.stats.income||0)*(18+level*10)),duration=Math.round((65+level*95)*(g.o.duration==='Extendida'?1.5:g.o.duration==='Rápida'?.6:1)/Math.min(1.5,1+(n.stats.school||0)*.015));
 const info={level,next,cost,duration};if(n.project)return {...info,ok:false,why:'Ya hay un programa en marcha.'};if(level>=MAX_REFORM)return {...info,ok:false,why:'Programa completado.'};if(n.era<r.era)return {...info,ok:false,why:'Disponible en '+ERAS[r.era]+'.'};const required=1+Math.floor(level/2);if((n.counts[r.building]||0)<required)return {...info,ok:false,why:'Necesitas '+required+(required===1?' nivel de ':' niveles de ')+BUILDINGS[r.building].name.toLowerCase()+'.'};if(n.treasury<cost)return {...info,ok:false,why:'Tesoro insuficiente.'};return {...info,ok:true}}
export function startReform(g,id,type){const q=quoteReform(g,id,type);if(!q.ok)return q;const n=g.nations[id];n.treasury-=q.cost;n.project={type,level:q.next,start:g.time,end:g.time+q.duration,cost:q.cost};if(id===0)event(g,REFORMS[type].name+' iniciado.','good');return q}
function finishReform(g,n){const p=n.project;if(!p||g.time<p.end)return;n.reforms??={};n.reforms[p.type]=p.level;n.project=null;const msg=REFORMS[p.type].name+' · nivel '+p.level;remember(n,g.time,msg);if(n.id===0)event(g,msg,'good')}
function updateRecords(g,n){n.records??={};const s=n.stats,r=n.records;const values={area:n.area,pop:n.pop,cities:n.cityList.length,partners:s.links,stability:n.stability,wealth:n.treasury};for(const [k,v] of Object.entries(values))r[k]=Math.max(r[k]||0,v);if(!n.milestones)n.milestones={};for(const [k,thresholds,label] of [['area',[1000,5000,20000,100000,500000],'casillas administradas'],['cities',[3,10,25,50,100],'ciudades'],['partners',[3,8,15,30],'socios comerciales']]){for(const t of thresholds)if(values[k]>=t&&t>(n.milestones[k]||0)){n.milestones[k]=t;const msg=recordFmt.format(t)+' '+label;remember(n,g.time,msg);if(n.id===0)event(g,msg,'good')}}}
const RULERS=['Ilyas','Yusuf','Adil','Malik','Amir','Nadir','Idris','Sami','Tariq','Imran','Salim','Zayd'];
const PALETTE=['#ba7549','#7698c0','#a574b8','#c0aa60','#67a5ad','#b3656c','#749963','#d09b76','#6d76b0','#a4a675','#af85a0','#7794a7','#c8bc93','#718d83','#cc8065','#899cba','#9681af','#a3ac67','#4f9a95','#ba8b83'];
export function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export const defaultOptions={name:'Sultanato de Al-Maghrib',ruler:'Yusuf',title:'Sultán',color:'#427c56',map:'med',bots:40,difficulty:'Normal',era:0,complexity:'Avanzada',duration:'Sandbox',victory:'Libre',speed:1,technology:true,succession:true,crises:true,unrest:true,market:true,diplomacy:true,continueVictory:true};
export function neighbors(g,i){const x=i%g.w,y=Math.floor(i/g.w),a=[];if(x>0)a.push(i-1);if(x<g.w-1)a.push(i+1);if(y>0)a.push(i-g.w);if(y<g.h-1)a.push(i+g.w);return a}
export const xy=(g,i)=>[i%g.w,Math.floor(i/g.w)];
const distance=(g,a,b)=>{let x=a%g.w-b%g.w,y=Math.floor(a/g.w)-Math.floor(b/g.w);return x*x+y*y};
export function coast(g,i){return g.owner[i]>=-1&&neighbors(g,i).some(j=>g.owner[j]===-2)}
export function isLand(g,i){return i>=0&&i<g.owner.length&&g.owner[i]>=-1}
export function event(g,msg,kind='info'){g.events.unshift({time:g.time,msg,kind});if(g.events.length>80)g.events.pop()}
function state(id,o,r){return {id,name:id?'Estado':o.name,color:id?PALETTE[(id-1)%PALETTE.length]:o.color,title:id?['Rey','Emir','Presidente','Soberano','Sultán'][id%5]:o.title,ruler:id?RULERS[id%RULERS.length]:o.ruler,reign:0,history:[],era:o.era,tech:0,treasury:3400,force:9000,pop:0,demography:1,crisisUntil:0,stability:82,integration:100,tax:22,investment:25,autonomy:25,research:20,resources:{food:440,wood:300,ore:240,energy:160},debt:0,area:0,oldArea:0,cx:0,cy:0,capital:-1,alive:true,front:[],orders:[],next:1+r()*3,nextBuild:8+r()*10,nextDip:12+r()*20,personality:['Pragmático','Mercantil','Federal','Expansionista','Industrial'][id%5],counts:{},stats:{},auto:false,reforms:{},project:null,records:{},chronicle:[]}}
// A denser grid gives each campaign much more playable space. Original games
// retain their exact dimensions; geography derives from the existing public-domain raster.
const grids=new Map();
function makeGrid(map,scale){
 const key=map+':'+scale;if(grids.has(key)){const cached=grids.get(key);grids.delete(key);grids.set(key,cached);return cached;}const m=MAPS[map],old=new Uint8Array(m.w*m.h);
 for(let i=0;i<m.runs.length;i+=2)old.fill(1,m.runs[i],m.runs[i]+m.runs[i+1]);
 const w=m.w*scale,h=m.h*scale,mask=new Uint8Array(w*h),coords=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(scale===1){if(old[y*w+x]){mask[y*w+x]=1;coords.push(y*w+x)}continue}
  // Resample coast contours at three times the cell resolution. Retain the
  // centre of each original island cell so tiny islands don't disappear.
  const fx=x/scale+(1/scale-1)/2,fy=y/scale+(1/scale-1)/2,ix=Math.floor(fx),iy=Math.floor(fy),u=fx-ix,v=fy-iy;
  const get=(a,b)=>a<0||b<0||a>=m.w||b>=m.h?0:old[b*m.w+a];
  const value=get(ix,iy)*(1-u)*(1-v)+get(ix+1,iy)*u*(1-v)+get(ix,iy+1)*(1-u)*v+get(ix+1,iy+1)*u*v;
  if(value>=.49||(x%scale===Math.floor(scale/2)&&y%scale===Math.floor(scale/2)&&old[Math.floor(y/scale)*m.w+Math.floor(x/scale)])){const i=y*w+x;mask[i]=1;coords.push(i)}
 }
 const grid={w,h,land:Int32Array.from(coords)};grids.set(key,grid);while(grids.size>3)grids.delete(grids.keys().next().value);return grid;
}
function topology(g){
 const labels=new Int32Array(g.owner.length),queue=new Int32Array(g.land.length),coasts=[];let component=0;
 for(const start of g.land){if(labels[start])continue;component++;let at=0,end=1;queue[0]=start;labels[start]=component;
  while(at<end){const i=queue[at++],x=i%g.w;let coastal=false;
   for(const j of [x?i-1:-1,x<g.w-1?i+1:-1,i>=g.w?i-g.w:-1,i+g.w<g.owner.length?i+g.w:-1]){
    if(j<0)continue;if(g.owner[j]===-2){coastal=true;continue}if(!labels[j]){labels[j]=component;queue[end++]=j}
   }
   if(coastal)coasts.push(i);
  }
 }
 g.landmass=labels;g.coasts=Int32Array.from(coasts);
}
// Only changed political cells and their four neighbours can alter a frontier.
// This runtime index is rebuilt once on load; never persisted in saved games.
const runtime=new WeakMap();
function isFront(g,i,a){const w=g.w,x=i%w,o=g.owner;return (x>0&&o[i-1]>=-1&&o[i-1]!==a)||(x<w-1&&o[i+1]>=-1&&o[i+1]!==a)||(i>=w&&o[i-w]>=-1&&o[i-w]!==a)||(i+w<o.length&&o[i+w]>=-1&&o[i+w]!==a)}
const bucket=(g,p)=>Math.floor(p%g.w/16)+Math.floor(Math.floor(p/g.w)/16)*Math.ceil(g.w/16);
function addSpatial(g,b){const rt=runtime.get(g),key=bucket(g,b.pos);let list=rt.buildings.get(key);if(!list)rt.buildings.set(key,list=[]);list.push(b)}
function initializeIndexes(g){const slots=new Int32Array(g.owner.length).fill(-1),rt={slots,front:g.nations.map(()=>[]),buildings:new Map(),pacts:new Map(),pactsArray:null,pactsLength:-1};runtime.set(g,rt);
 for(const n of g.nations){n.area=0;n.sumX=0;n.sumY=0;n.front=rt.front[n.id]}
 for(const i of g.land){const a=g.owner[i];if(a<0)continue;const n=g.nations[a];n.area++;n.sumX+=i%g.w;n.sumY+=Math.floor(i/g.w);if(isFront(g,i,a)){slots[i]=n.front.length;n.front.push(i)}}
 for(const b of g.buildings)addSpatial(g,b);return rt;
}
function removeFront(rt,a,i){const slot=rt.slots[i];if(slot<0)return;const arr=rt.front[a],last=arr.pop();if(last!==i){arr[slot]=last;rt.slots[last]=slot}rt.slots[i]=-1}
function refreshFront(g,rt,i){const a=g.owner[i];if(a>=0){const active=isFront(g,i,a),slot=rt.slots[i];if(active&&slot<0){const arr=rt.front[a];rt.slots[i]=arr.length;arr.push(i)}else if(!active&&slot>=0)removeFront(rt,a,i)}if(g.paintDirty)g.paintDirty.add(i)}
function changeOwner(g,p,id){const old=g.owner[p];if(old===id)return;const rt=runtime.get(g)||initializeIndexes(g),w=g.w,x=p%w,y=Math.floor(p/w);
 if(old>=0){const n=g.nations[old];n.area--;n.sumX-=x;n.sumY-=y;removeFront(rt,old,p)}
 if(id>=0){const n=g.nations[id];n.area++;n.sumX+=x;n.sumY+=y}
 g.owner[p]=id;g.versionPaint++;refreshFront(g,rt,p);if(x>0)refreshFront(g,rt,p-1);if(x<w-1)refreshFront(g,rt,p+1);if(p>=w)refreshFront(g,rt,p-w);if(p+w<g.owner.length)refreshFront(g,rt,p+w);
}
function currentFront(g,n){return n.front}
function nearBuilding(g,p){const rt=runtime.get(g)||initializeIndexes(g),cols=Math.ceil(g.w/16),cx=Math.floor(p%g.w/16),cy=Math.floor(Math.floor(p/g.w)/16);for(let y=Math.max(0,cy-1);y<=cy+1;y++)for(let x=Math.max(0,cx-1);x<=Math.min(cols-1,cx+1);x++)for(const b of rt.buildings.get(y*cols+x)||[])if(distance(g,p,b.pos)<16)return true;return false}
// Skip the whole board after founding; only the affected cells above alter sums.
export function createGame(options={}){
 const o={...defaultOptions,...options};o.bots=clamp(Math.round(Number(o.bots)||40),4,100);o.era=clamp(Math.round(Number(o.era)||0),0,6);o.map=MAPS[o.map]?o.map:'med';o.name=String(o.name||defaultOptions.name).trim().slice(0,30)||'Magnvs';o.ruler=String(o.ruler||'Yusuf').trim().slice(0,25);o.title=String(o.title||'Sultán').slice(0,20);if(!/^#[0-9a-f]{6}$/i.test(o.color))o.color=defaultOptions.color;
 const seed=options.seed??Math.floor(Math.random()*2**31),r=rng(seed),scale=options.scale===1?1:3,{w,h,land}=makeGrid(o.map,scale),owner=new Int16Array(w*h).fill(-2);
 for(const i of land)owner[i]=-1;
 const g={version:VERSION,seed,o:{...o,scale},w,h,land,owner,nations:[],buildings:[],nextBuilding:1,nextOrder:1,relations:{},pacts:[],loans:[],events:[],time:0,lastScan:0,nextCrisis:75,started:false,finished:false,victor:false,versionPaint:0,marketTrail:[],proposals:[],resourcePrice:{food:2,wood:4,ore:6,energy:5}};
 topology(g);
 for(let i=0;i<=o.bots;i++)g.nations.push(state(i,o,r));
 initializeIndexes(g);
 const starts=[];for(let i=1;i<=o.bots;i++){
  let best=-1,score=-1;
  for(let n=0;n<100;n++){let p=land[Math.floor(r()*land.length)];if(owner[p]!==-1)continue;let d=starts.length?Math.min(...starts.map(q=>distance(g,p,q))):r()*100000;if(d>score&&neighbors(g,p).filter(q=>owner[q]>=-1).length>=3){score=d;best=p}}
  if(best<0)best=land.find(p=>owner[p]===-1);if(best===undefined)break;starts.push(best);found(g,i,best);
 }
 scan(g);if(scale===3)for(const n of g.nations.slice(1))n.force=n.stats.cap*.8;g.nations[0].area=0;return g;
}
function addBuilding(g,n,type,pos,name){const b={id:g.nextBuilding++,type,pos,owner:n,level:1,name:name||BUILDINGS[type]?.name||'Capital',capital:type==='capital',age:g.time,...(['city','capital'].includes(type)?{development:type==='capital'?55:15}:{})};g.buildings.push(b);addSpatial(g,b);return b}
function found(g,id,pos){const n=g.nations[id];if(!isLand(g,pos)||g.owner[pos]!==-1)return false;const [px,py]=xy(g,pos),radius=g.o.scale===3?11:6;
 // Flood from the capital rather than claiming disconnected islands.
 const stack=[pos],seen=new Set([pos]);while(stack.length){let i=stack.pop();if(g.owner[i]!==-1||distance(g,pos,i)>radius*radius)continue;changeOwner(g,i,id);for(let j of neighbors(g,i))if(!seen.has(j)&&g.owner[j]===-1){seen.add(j);stack.push(j)}}
 n.capital=pos;if(id)namePolity(g,n,pos);else n.origin=regionalName(g,pos);addBuilding(g,id,'capital',pos,settlementName(g,pos,'capital'));n.force=6500;n.reign=g.time;n.eraSince=g.time;remember(n,g.time,'Fundación en '+n.origin);return true;
}
export function begin(g,pos){if(g.started||!found(g,0,pos))return false;g.started=true;scan(g);g.nations[0].force=g.nations[0].stats.cap*.8;event(g,g.nations[0].name+' ha sido fundado.','good');return true}
function key(a,b){return a<b?a+':'+b:b+':'+a}
export function relation(g,a,b){if(a===b)return 100;return g.relations[key(a,b)]??(48+((a*17+b*17+g.seed)%15))}
function setRel(g,a,b,value){if(a!==b)g.relations[key(a,b)]=clamp(value,0,100)}
function disputeRelation(g,a,b){if(b<0)return;setRel(g,a,b,relation(g,a,b)-10);const pact=treaty(g,a,b);if(pact?.trade){pact.trade=false;const msg='Comercio suspendido por disputa con ';remember(g.nations[a],g.time,msg+g.nations[b].name);remember(g.nations[b],g.time,msg+g.nations[a].name);if(a===0||b===0)event(g,msg+g.nations[a===0?b:a].name+'.','warn')}}
export function treaty(g,a,b){const rt=runtime.get(g)||initializeIndexes(g);if(rt.pactsArray!==g.pacts||rt.pactsLength!==g.pacts.length){rt.pacts.clear();for(const p of g.pacts)rt.pacts.set(key(p.a,p.b),p);rt.pactsArray=g.pacts;rt.pactsLength=g.pacts.length}return rt.pacts.get(key(a,b))}
function ownedCounts(g){if(!runtime.has(g))initializeIndexes(g);for(const n of g.nations){currentFront(g,n);n.counts={};n.portList=[];n.cityList=[];n.buildingList=[];n.tradePartners=0;n.tradeCapacity=0;n.partnerVolume=0;n.cityRoles={trade:0,supply:0,administration:0,science:0}}
 for(const b of g.buildings){const owner=g.owner[b.pos];b.owner=owner>=0?owner:-1;if(owner<0)continue;const n=g.nations[owner];n.buildingList.push(b);n.counts[b.type]=(n.counts[b.type]||0)+b.level;if(b.type==='port')n.portList.push(b);if(b.type==='city'||b.type==='capital'){n.cityList.push(b);if(Object.hasOwn(n.cityRoles,b.role))n.cityRoles[b.role]+=b.level}}
 if(g.o.rebuild)for(const route of g.routes||[]){const n=g.nations[route.owner];route.active=!!n?.alive&&route.path.every(p=>g.owner[p]===route.owner);if(route.active)n.counts[route.type]=(n.counts[route.type]||0)+Math.max(1,Math.min(6,Math.ceil(route.path.length/40)))}
 for(const n of g.nations){const c=n.counts;n.tradeCapacity=2+(c.port||0)*1.5+(c.market||0)*.75+n.cityRoles.trade*.6+(c.airport||0)*1.4}
 for(const p of g.pacts)if(p.trade&&g.nations[p.a]?.area&&g.nations[p.b]?.area){const a=g.nations[p.a],b=g.nations[p.b];a.tradePartners++;b.tradePartners++;const volume=g.o.rebuild&&a.capital>=0&&b.capital>=0?tradeVolume(g,a,b):Math.min(3,Math.sqrt(Math.min(a.tradeCapacity,b.tradeCapacity))*.65);a.partnerVolume+=volume;b.partnerVolume+=volume}
}
export function scan(g){
 ownedCounts(g);
 for(const n of g.nations){if(g.o.rebuild)normalizeEconomy(n);const policy=policyFor(n);const a=n.area,c=n.counts,capital=c.capital||0,city=c.city||0,admin=c.admin||0,farms=c.farm||0,ports=c.port||0,markets=c.market||0,industry=c.factory||0,roads=(c.road||0)+(c.rail||0),school=(c.academy||0)+(c.research||0)+n.cityRoles.science,hospital=c.hospital||0,fort=c.fort||0;
  n.cx=a?n.sumX/a:0;n.cy=a?n.sumY/a:0;
  if(n.capital>=0&&g.owner[n.capital]!==n.id)n.capital=n.cityList[0]?.pos??n.front[0]??-1;if(!a&&g.started){n.alive=false;n.orders=[]}
  const large=g.o.scale===3,mature=n.cityList.reduce((sum,b)=>sum+b.level*clamp((b.development??35)/100,0,1),0),urbanBonus=large?mature:0;
  const pop=(a*(g.o.rebuild?160:380)+capital*14000+city*19000+hospital*2700+urbanBonus*6000)*(n.demography??1),cap=Math.min(pop*.115,2200+Math.sqrt(a)*(g.o.rebuild?365:525)+city*(large?1050:500)+urbanBonus*260+fort*250),govCap=((large?3000:1450)+capital*(large?1200:800)+admin*(large?2400:1800)+school*170+city*(large?450:220)+roads*(large?230:170)+urbanBonus*160+n.cityRoles.administration*320)*(1+reformLevel(n,'admin')*.05),load=a*(1+(100-n.integration)*.004),pressure=a?load/govCap:0;
  const links=n.tradePartners||0;
  const foodNeed=a*.025+city*5+capital*4+(g.o.rebuild?n.force*.0007:0),foodProduction=(a*.026+farms*30+(c.granary||0)*6+n.cityRoles.supply*13)*(1+reformLevel(n,'supply')*.04)*(g.o.rebuild?policy.supply:1),foodRatio=foodNeed?foodProduction/foodNeed:1;
  const energyNeed=industry*2.8+(c.airport||0)*3+(c.rail||0)*.45,energyMade=a*.002+(c.power||0)*14,energyRatio=energyNeed?energyMade/energyNeed:1,energyStress=clamp(1-energyRatio,0,1)*clamp(1-n.resources.energy/Math.max(1,energyNeed*8),0,1);
  const base=(a*.092+capital*25+city*(large?24:17)+urbanBonus*12+markets*14+industry*28*(1-energyStress*.55)+ports*7+roads*3+(c.airport||0)*16)*(1+n.era*.08)*(1+reformLevel(n,'supply')*.02);
  const crisis=n.crisisUntil>g.time?.65:1;
  const taxes=base*crisis*(g.o.rebuild?1/(1+Math.max(0,pressure-1)*.24):1)*clamp(n.tax/22,.45,1.8)*clamp(.45+n.stability*.0055,.45,1)*(.76+n.integration*.0024),trade=(ports*10+Math.min(n.partnerVolume,n.tradeCapacity)*(3+Math.sqrt(ports)*2.6)+markets*3+(c.airport||0)*6+n.cityRoles.trade*12)*crisis*(1+reformLevel(n,'trade')*.07);
  const economy=g.o.rebuild?enterpriseBudget(n,{area:a,capital,city,urbanBonus,markets,industry,ports,roads,farms,ore:c.mine||0,energyStress,airport:c.airport||0,pressure,crisis,supplyReform:reformLevel(n,'supply'),tradeReform:reformLevel(n,'trade')}):null;
  const income=economy?economy.enterprises+economy.trade:taxes+trade,essential=a*.025+capital*3+city*4+admin*4+industry*5+farms*1+fort*2+ports*2+n.force*(g.o.rebuild?.0022:.00045)+Object.values(n.cityRoles).reduce((a,b)=>a+b,0)*2+clamp(pressure-1,0,3)*a*.013;
  const programCost=base*Object.values(n.reforms||{}).reduce((a,b)=>a+b,0)*.0035,discretionary=base*(n.investment*.006+n.research*.003),normalCost=(essential+discretionary+programCost)*(g.o.rebuild?policy.upkeep:1);
  // At low liquidity, defer public projects and temporarily reduce services. The
  // remaining surplus repays the treasury; no negative balance or infinite trap.
  n.austerity=!!(a&&normalCost>income&&(n.treasury<250||(n.austerity&&n.treasury<700)));
  const cost=n.austerity?Math.min(normalCost,income*.82):normalCost;
  const foodStress=clamp(1-foodRatio,0,1)*clamp(1-n.resources.food/Math.max(1,foodNeed*8),0,1);
  const logistics=large?Math.min(.6,.11*Math.sqrt(roads)+.075*Math.sqrt(c.granary||0)+.10*Math.sqrt(n.cityRoles.supply)):0;
  const readiness=g.o.rebuild?clamp((.55+.45*n.stability/100)*clamp(.65+n.integration/285,.65,1)*(1-foodStress*.45)*(n.austerity?.79:1)/(1+Math.max(0,pressure-1)*.18),.25,1):1;
  const defense=g.o.rebuild?clamp((Math.max(0,n.force-committed(n))*.75+Math.min(n.force,committed(n))*.18)/Math.max(30,n.front.length),0,100):0;
  const reserveRate=(85+Math.sqrt(a)*(g.o.rebuild?9:12))*(large?1+.55/(1+a/4500):1)*(1+logistics)*clamp(n.stability/80,.32,1.2)/(1+clamp(pressure-1,0,4)*.36)*(1-foodStress*.55)*(n.austerity?.68:1);
  n.pop=pop;n.debt=g.loans.filter(l=>l.to===n.id).reduce((s,l)=>s+l.left,0);n.stats={pop,cap,readiness,defense,govCap,load,pressure,foodNeed,foodProduction,foodRatio,taxes:g.o.rebuild?0:taxes,enterprises:economy?.enterprises??0,trade:economy?.trade??trade,production:economy?.production??0,urbanRevenue:economy?.urban??0,ruralRevenue:economy?.rural??0,income,cost,normalCost,programCost,net:income-cost,reserveRate,logistics,urbanDevelopment:n.cityList.length?Math.round(n.cityList.reduce((v,b)=>v+(b.development??35),0)/n.cityList.length):0,city:city+capital,links,school,hospital,fort,ports,tradeCapacity:n.tradeCapacity,partnerVolume:n.partnerVolume,cityRoles:{...n.cityRoles},score:a+city*100+markets*35+n.era*100+n.stability*3,wood:a*.008+roads*.7,ore:a*.003+(c.mine||0)*8,energy:energyMade-energyNeed,energyNeed,energyMade,energyRatio,energyStress};
  if(n.oldArea&&a>n.oldArea)n.integration=clamp((n.integration*n.oldArea+(a-n.oldArea)*35)/a,0,100);n.oldArea=a;if(g.started&&a)updateRecords(g,n);
 }
 g.lastScan=g.time;
}
export function quoteBuilding(g,id,type,pos){
 const n=g.nations[id],b=BUILDINGS[type];if(g.o.rebuild&&['road','rail'].includes(type))return {ok:false,why:'Conecta dos puntos del territorio.'};if(!b||!n||g.owner[pos]!==id)return {ok:false,why:'Construye dentro de tu territorio.'};if(n.era<(g.o.rebuild&&type==='factory'?4:b.era))return {ok:false,why:'Disponible en la era '+ERAS[g.o.rebuild&&type==='factory'?4:b.era]+'.'};if(b.coast&&!coast(g,pos)&&!neighbors(g,pos).some(j=>coast(g,j)))return {ok:false,why:'El puerto necesita costa.'};
 if(nearBuilding(g,pos))return {ok:false,why:'Demasiado cerca de otra construcción.'};
 const cost=Math.round(b.cost*(1+(n.counts[type]||0)*.055));if(n.treasury<cost)return {ok:false,why:'Tesoro insuficiente.',cost};if(g.o.complexity==='Experta'&&(n.resources.wood<(b.wood||0)||n.resources.ore<(b.ore||0)))return {ok:false,why:'Faltan materiales.',cost};return {ok:true,cost}
}
export function build(g,id,type,pos,name){const q=quoteBuilding(g,id,type,pos);if(!q.ok)return q;const n=g.nations[id],b=BUILDINGS[type];n.treasury-=q.cost;if(g.o.complexity==='Experta'){n.resources.wood-=b.wood||0;n.resources.ore-=b.ore||0}const nameFinal=String(name|| (type==='city'?settlementName(g,pos,'city'):b.name)).slice(0,28);const x=addBuilding(g,id,type,pos,nameFinal);if(id===0){event(g,'Construcción completada: '+x.name+'.','good');scan(g)}else{n.counts[type]=(n.counts[type]||0)+1;g.versionPaint++}return {ok:true,building:x}}
export function improve(g,id,bid){const b=g.buildings.find(b=>b.id===bid),n=g.nations[id];if(!b||b.owner!==id||g.owner[b.pos]!==id)return {ok:false,why:'Construcción no disponible.'};if(b.level>=8)return {ok:false,why:'Nivel máximo.'};const price=Math.round((BUILDINGS[b.type]?.cost||950)*(.7+b.level*.65));if(n.treasury<price)return {ok:false,why:'Tesoro insuficiente.'};n.treasury-=price;if(b.type==='city'||b.type==='capital')b.development=((b.development??35)*b.level+15)/(b.level+1);b.level++;if(id===0)scan(g);else{n.counts[b.type]=(n.counts[b.type]||0)+1;g.versionPaint++}if(id===0)event(g,b.name+' · nivel '+b.level,'good');return {ok:true}}
export function rename(g,id,bid,name){const b=g.buildings.find(x=>x.id===bid);if(!b||b.owner!==id)return false;b.name=String(name).trim().slice(0,28)||b.name;b.namedByPlayer=true;return true}
// Callers validate any non-dispute pact once per order/pulse, not once per cell.
function canTake(g,id,target,other){return other===target&&other>=-1&&other!==id}
// Reserve allocations are independent and remain bounded by the state's available pool.
export const committed=n=>(n.orders||[]).reduce((sum,o)=>sum+o.budget,0);
export const available=n=>Math.max(0,n.force-committed(n));
export const protectedReserve=n=>Math.max(60,Math.min(1800,(n.stats.cap||0)*.045));
export function allocation(n,share=.4){const free=available(n);return Math.max(0,Math.floor(Math.min(free*clamp(share,.08,.8),free-protectedReserve(n))))}
function adjacent(g,id,p){return neighbors(g,p).some(j=>g.owner[j]===id)}
function frontier(g,n,target,pos,limit=600){
 // Most commands select an actual adjoining cell, so no national search is needed.
 const front=n.front,component=g.landmass[pos],w=g.w,owner=g.owner;let anchor=owner[pos]===target&&adjacent(g,n.id,pos)?pos:-1,min=Infinity;
 if(anchor<0){for(const i of front){if(g.landmass[i]!==component)continue;for(const j of neighbors(g,i))if(owner[j]===target){const d=distance(g,pos,j);if(d<min||(d===min&&j<anchor)){anchor=j;min=d}}}if(anchor<0)return []}
 const out=new Set([anchor]),radius=70*70,ax=anchor%w,ay=Math.floor(anchor/w);
 for(const i of front){if(g.landmass[i]!==component||Math.abs(i%w-ax)>71||Math.abs(Math.floor(i/w)-ay)>71)continue;for(const j of neighbors(g,i))if(owner[j]===target&&distance(g,anchor,j)<=radius)out.add(j)}
 return [...out].sort((a,b)=>distance(g,pos,a)-distance(g,pos,b)||a-b).slice(0,limit);
}
// Advance in layers from a broad local frontier, instead of chasing a remote
// point and producing narrow tendrils. Adjacent cells fill gaps within a layer.
function seedWave(g,n,o,candidates){
 if(!candidates.length){o.queue=[];o.seen=new Set();o.wave=new Map();return}
 const anchor=candidates[0],arc=clamp(Math.sqrt(Math.max(8,o.budget)/8)*1.6,9,65),min=Math.sqrt(distance(g,o.pos,anchor));
 o.anchor=anchor;o.sortedAt=-Infinity;o.component=g.landmass[o.pos];o.cx=anchor%g.w;o.cy=Math.floor(anchor/g.w);
 o.queue=candidates.filter(p=>distance(g,anchor,p)<=arc*arc&&Math.sqrt(distance(g,o.pos,p))<=min+arc*.85);
 if(!o.queue.length)o.queue=[anchor];o.seen=new Set(o.queue);o.wave=new Map(o.queue.map(p=>[p,0]));
}
function priority(g,n,o,p){const x=p%g.w,y=Math.floor(p/g.w);let support=0;if(x&&g.owner[p-1]===n.id)support++;if(x<g.w-1&&g.owner[p+1]===n.id)support++;if(y&&g.owner[p-g.w]===n.id)support++;if(y<g.h-1&&g.owner[p+g.w]===n.id)support++;
 if(g.o.rebuild)return (o.wave.get(p)??0)*1.4+Math.sqrt(distance(g,o.anchor,p))*2.2-support*4.8+Math.sqrt(distance(g,o.pos,p))*.23;return (o.wave.get(p)??0)*14+Math.sqrt(distance(g,o.anchor,p))*.23+Math.sqrt(distance(g,o.pos,p))*.045-support*4.4;
}
function sortQueue(g,n,o){const scored=o.queue.map(p=>[p,priority(g,n,o,p)]);scored.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);o.queue=scored.map(a=>a[0])}
function trimAllocations(n){
 const total=committed(n),max=Math.max(0,n.force-protectedReserve(n));if(total>max&&total>0)for(const o of n.orders)o.budget*=max/total;
}
// Read-only quote shares the same validity checks as issuing an order.
export function quoteOrder(g,id,pos,share=.4,detail=true,settings={}){
 const n=g.nations[id];if(!g.started||g.finished||!n?.alive||!isLand(g,pos))return {ok:false,why:'Selecciona terreno.'};
 const target=g.owner[pos];if(target===id)return {ok:false,why:'Es tu territorio.'};if(target>=0&&treaty(g,id,target)?.peace)return {ok:false,why:'Hay un pacto de no disputa.'};
 const component=g.landmass[pos],redirect=id===0&&target===-1&&settings.sustain&&settings.redirect!==false?n.orders.find(o=>o.kind!=='voyage'&&o.sustain&&o.target===-1&&o.component===component):null,budget=redirect?0:allocation(n,share);
 if(!redirect&&budget<24)return {ok:false,why:'Reserva insuficiente. Se recupera a '+Math.round(n.stats.reserveRate||0)+'/s.'};
 if(target>=0&&n.treasury<20)return {ok:false,why:'Tesoro insuficiente para disputar territorio. El avance neutral sigue disponible.'};
 const existing=redirect||n.orders.find(o=>o.kind!=='voyage'&&o.target===target&&o.component===component&&distance(g,o.pos,pos)<Math.pow(g.o.scale===3?32:15,2));
 if(!existing&&n.orders.length>=(id===0?4:2))return {ok:false,why:'Límite de órdenes simultáneas. Cancela una o deja que termine.'};
 const queue=detail?frontier(g,n,target,pos):null;
 if(detail&&!queue.length)return {ok:false,why:'Sin frontera terrestre aquí. Usa Navegar para conectar una costa o isla.',sea:true};
 return {ok:true,target,budget,component,existing,redirect:!!redirect,queue,estimate:target===-1?Math.floor(budget/8):null};
}
export function issueOrder(g,id,pos,share=.4,settings={}){
 const n=g.nations[id];if(n?.orders)trimAllocations(n);
 const q=quoteOrder(g,id,pos,share,true,settings);if(!q.ok)return q;
 const {target,budget,component,existing,queue}=q;
 if(q.redirect){existing.pos=pos;existing.share=share;existing.start=g.time;seedWave(g,n,existing,queue);return {ok:true,redirected:true,order:existing}}
 if(existing){existing.budget+=budget;existing.original+=budget;existing.pos=pos;existing.start=g.time;if(id===0&&target===-1&&settings.sustain!==undefined){existing.sustain=!!settings.sustain;existing.share=share}seedWave(g,n,existing,queue);return {ok:true,reinforced:true,order:existing}}
 const o={id:g.nextOrder++,kind:'land',target,pos,tactic:'balanced',composition:n.composition||'balanced',budget,original:budget,recent:[],captured:0,progress:.9,start:g.time,sustain:id===0&&target===-1&&!!settings.sustain,share};
 seedWave(g,n,o,queue);n.orders.push(o);if(target>=0)disputeRelation(g,id,target);
 return {ok:true,order:o};
}
function coastalDestination(g,id,pos){
 const owner=g.owner[pos],component=g.landmass[pos];if(coast(g,pos))return pos;let best=-1,min=Infinity;
 for(const p of g.coasts){if(g.landmass[p]!==component||g.owner[p]!==owner)continue;const d=distance(g,pos,p);if(d<min){best=p;min=d}}
 return best;
}
export function quoteVoyage(g,id,pos,share=.4){
 const n=g.nations[id];if(!g.started||g.finished||!n?.alive||!isLand(g,pos))return {ok:false,why:'Selecciona una costa o una isla.'};
 const target=g.owner[pos];if(target===id)return {ok:false,why:'Esa costa ya pertenece a tu Estado.'};
 if(target>=0&&treaty(g,id,target)?.peace)return {ok:false,why:'Hay un pacto de no disputa.'};
 const destination=coastalDestination(g,id,pos);if(destination<0)return {ok:false,why:'Ese territorio no tiene costa disponible.'};
 const ports=g.buildings.filter(b=>b.type==='port'&&g.owner[b.pos]===id);let origin=-1,min=Infinity;
 for(const b of ports){const d=distance(g,b.pos,destination);if(d<min){min=d;origin=b.pos}}
 if(n.capital>=0&&g.owner[n.capital]===id){for(const p of g.coasts){if(g.owner[p]!==id||distance(g,p,n.capital)>18*18)continue;const d=distance(g,p,destination);if(d<min){min=d;origin=p}}}
 if(origin<0)return {ok:false,why:'Construye un Puerto en tu costa o funda una capital costera.'};
 if(n.orders.length>=(id===0?4:2))return {ok:false,why:'Cancela un avance antes de navegar.'};
 if(n.orders.some(o=>o.kind==='voyage'&&o.component===g.landmass[destination]&&o.target===target))return {ok:false,why:'Ya hay una expedición hacia ese destino.'};
 const budget=allocation(n,share),cost=150;
 if(!g.o.rebuild&&n.treasury<cost)return {ok:false,why:'Necesitas 150 de oro para navegar.',cost};
 if(budget<350)return {ok:false,why:'Necesitas asignar 350 de reserva para navegar.',cost};
 if(g.o.rebuild){
  const origins=new Map();for(const b of ports){for(const p of [b.pos,...neighbors(g,b.pos),...neighbors(g,b.pos).flatMap(q=>neighbors(g,q))])if(g.owner[p]===id&&coast(g,p))origins.set(p,Math.max(origins.get(p)||1,b.level))}
  if(n.capital>=0&&g.owner[n.capital]===id)for(const p of g.coasts)if(g.owner[p]===id&&distance(g,p,n.capital)<=18*18)origins.set(p,Math.max(origins.get(p)||1,1));
  const candidates=[...origins].sort((a,b)=>distance(g,a[0],destination)-distance(g,b[0],destination)).slice(0,4);let route=null,level=1;
  for(const [p,l] of candidates){route=maritimeRoute(g,p,destination,id===0?55000:18000);if(route){origin=p;level=l;break}}
  if(!route)return {ok:false,why:'No hay una ruta marítima abierta desde tus puertos hacia esa costa.'};
  const travelCost=Math.round(110+route.length*.23/(1+level*.12));if(n.treasury<travelCost)return {ok:false,why:'Necesitas '+travelCost+' de oro para la expedición.',cost:travelCost};
  return {ok:true,origin,destination,target,budget,cost:travelCost,seaPath:route.points,length:route.length,duration:clamp((4+route.length/85)/(1+Math.min(.7,(level-1)*.14)),4,150)};
 }
 const portLevel=ports.find(b=>b.pos===origin)?.level||1;return {ok:true,origin,destination,target,budget,cost,duration:clamp((3+Math.sqrt(min)/Math.max(g.w,g.h)*8)/(1+Math.min(.65,(portLevel-1)*.12)),2.5,10)};
}
export function issueVoyage(g,id,pos,share=.4){
 const q=quoteVoyage(g,id,pos,share);if(!q.ok)return q;const n=g.nations[id];n.treasury-=q.cost;
 const o={id:g.nextOrder++,kind:'voyage',target:q.target,pos:q.destination,origin:q.origin,seaPath:q.seaPath,component:g.landmass[q.destination],budget:q.budget,original:q.budget,captured:0,queue:[],seen:new Set(),wave:new Map(),recent:[],progress:0,start:g.time,arrival:g.time+q.duration};
 n.orders.push(o);return {ok:true,order:o};
}
function endOrder(g,n,o,why){if(n.id===0)n.lastOrder={id:o.id,time:g.time,captured:o.captured,spent:o.spent||0,expense:o.expense||0,why,target:o.target};if(n.id!==0||n.auto){const delay=o.target<0?1.5:g.o.difficulty==='Difícil'?4:g.o.difficulty==='Fácil'?12:8;n.next=Math.max(n.next,g.time+delay)}return false}
export function stopOrder(g,id,orderId){const n=g.nations[id];for(const o of n.orders)if(orderId===undefined||o.id===orderId)endOrder(g,n,o,'Cancelado · reserva liberada');n.orders=orderId===undefined?[]:n.orders.filter(o=>o.id!==orderId)}
function claim(g,n,o,p,cost,cash){
 const other=g.owner[p],defender=other>=0?g.nations[other]:null;n.force-=cost;n.treasury-=cash;o.budget-=cost;o.spent=(o.spent||0)+cost;o.expense=(o.expense||0)+cash;changeOwner(g,p,n.id);
 if(defender&&g.o.rebuild){const newThreat=defender.lastAttacker!==n.id||(defender.threatUntil??0)<g.time;defender.lastAttacker=n.id;defender.threatPos=p;defender.threatUntil=g.time+24;
  if(newThreat&&defender.id===0)event(g,'Disputa fronteriza con '+n.name+'. Consulta tus órdenes.','warn');
  if(newThreat&&defender.id!==0)defender.next=Math.min(defender.next,g.time+.45);
 }
 if(defender){defender.force=Math.max(0,defender.force-cost*(g.o.rebuild&&o.composition==='infantry'?.45:.35));trimAllocations(defender)}
 o.captured++;o.recent.push(p);if(o.recent.length>220)o.recent.shift();
}
export function disputeCost(g,n,o,defender,p){
 const rt=runtime.get(g)||initializeIndexes(g),w=g.w,x=p%w,y=Math.floor(p/w),cols=Math.ceil(w/16),cx=Math.floor(x/16),cy=Math.floor(y/16);let fort=0;
 for(let by=Math.max(0,cy-2);by<=cy+2;by++)for(let bx=Math.max(0,cx-2);bx<=Math.min(cols-1,cx+2);bx++)for(const b of rt.buildings.get(by*cols+bx)||[])if(g.owner[b.pos]===defender.id&&['fort','capital'].includes(b.type)&&distance(g,p,b.pos)<=324)fort+=b.type==='fort'?b.level:1;
 const resistance=24+Math.min(48,(defender.stats.defense||0)*.62)+Math.min(35,fort*5.2);
 const tactic=o.tactic==='careful'?.78:o.tactic==='push'?1.25:1,composition=o.composition==='archers'?.93:o.composition==='infantry'?1.03:1;
 return clamp(resistance*tactic*composition/Math.max(.38,n.stats.readiness||1),18,155);
}
function pulse(g,n,o,dt,weight){
 if(o.target>=0&&treaty(g,n.id,o.target)?.peace)return endOrder(g,n,o,'Pacto acordado');
 if(o.kind==='voyage'){
  if(g.time<o.arrival)return true;
  if(g.owner[o.pos]!==o.target)return endOrder(g,n,o,'El destino cambió de control');
  if(o.budget<180||n.force<180)return endOrder(g,n,o,'Reserva insuficiente para completar la conexión');
  claim(g,n,o,o.pos,180,0);o.kind='land';o.start=g.time;
  if(o.target>=0)disputeRelation(g,n.id,o.target);
  seedWave(g,n,o,neighbors(g,o.pos).filter(p=>canTake(g,n.id,o.target,g.owner[p])));
  if(n.id===0)event(g,'Conexión marítima completada.','good');if(!o.queue.length)return endOrder(g,n,o,'Costa conectada');
 }
 // The optional continuous setting only extends peaceful neutral claims.
 // No automatic disputes or new landmass connections; pause at administrative overload.
 if(o.sustain&&o.target===-1){
  if(!g.o.rebuild&&g.o.scale===3&&(n.stats.pressure>1.45||(o.waitReason==='administration'&&n.stats.pressure>1.25))){
   o.budget=0;o.waiting=true;o.waitReason='administration';o.progress=0;return true;
  }
  o.waitReason=null;o.waiting=false;
  // Renew only this front's allocation, leaving the rest available for other orders.
  if(o.budget<Math.max(64,n.force*(o.share??.4)*.3)){const refill=allocation(n,o.share??.4);if(refill>=24){o.budget+=refill;o.original+=refill}else if(o.budget<(g.o.rebuild?12:8)){o.waiting=true;o.waitReason='reserve';return true}}
 }
 if(!o.wave||o.anchor===undefined||!o.queue.length){seedWave(g,n,o,frontier(g,n,o.target,o.pos));if(!o.queue.length)return endOrder(g,n,o,'Frontera completada')}
 let rate=g.o.rebuild?45+Math.min(90,Math.sqrt(n.area)*.8):(g.o.scale===3?102:72)+Math.sqrt(n.area)*2;rate*=clamp(n.stability/75,.45,1.12)/(1+clamp(n.stats.pressure-1,0,4)*.32);
 if(g.o.rebuild)rate*=Math.max(.35,n.stats.readiness||1)/(1+Math.max(0,n.stats.pressure-1)*.55);if(o.target>=0)rate*=.55*(g.o.rebuild?(o.tactic==='careful'?.7:o.tactic==='push'?1.25:1):1);else if(g.o.scale===3)rate*=1+.45/(1+n.area/4500);rate*=g.o.duration==='Rápida'?1.25:g.o.duration==='Extendida'?.78:1;
 o.progress+=dt*clamp(rate,g.o.rebuild?8:22,g.o.scale===3?265:165)*weight;let steps=Math.floor(o.progress);o.progress-=steps;
 let made=0,attempt=0,head=0;
 if(steps>0&&(g.time-(o.sortedAt??-Infinity)>=.09)){sortQueue(g,n,o);o.sortedAt=g.time}
 while(steps>0&&head<o.queue.length&&attempt++<steps*6+150){
  const p=o.queue[head++],other=g.owner[p],depth=o.wave.get(p)??0;o.seen.delete(p);o.wave.delete(p);
  if(g.landmass[p]!==o.component||!canTake(g,n.id,o.target,other)||!adjacent(g,n.id,p))continue;
  const defender=other>=0?g.nations[other]:null,cost=other<0?(g.o.rebuild?8+Math.min(3,Math.max(0,n.stats.pressure-1)*1.1):8):g.o.rebuild?disputeCost(g,n,o,defender,p):clamp(21+(defender.force/Math.max(1,defender.area))*1.55+defender.stats.fort*.85,21,85),cash=other<0?0:g.o.rebuild?1.4+cost*.026:1.55;
  if(o.budget<cost||n.force<cost){if(o.sustain&&o.target===-1){o.queue.splice(0,head-1);o.seen.add(p);o.wave.set(p,depth);o.waiting=true;o.waitReason='reserve';return true}return endOrder(g,n,o,'Asignación completada')}
  if(n.treasury<cash)return endOrder(g,n,o,'Tesoro insuficiente en la disputa');
  claim(g,n,o,p,cost,cash);made++;steps--;
  for(const j of neighbors(g,p))if(canTake(g,n.id,o.target,g.owner[j])&&!o.seen.has(j)){o.seen.add(j);o.queue.push(j);o.wave.set(j,depth+1)}
  
 }
 if(head)o.queue.splice(0,head);
 if(o.budget<8&&!o.sustain)return endOrder(g,n,o,'Asignación completada');
 if(!o.queue.length){if(!o.sustain)return endOrder(g,n,o,'Frontera completada');seedWave(g,n,o,frontier(g,n,o.target,o.pos));if(!o.queue.length)return endOrder(g,n,o,'Frontera completada')}
 if(!o.sustain&&g.time-o.start>60)return endOrder(g,n,o,'Orden completada');
 return true;
}
export function setEconomicPolicy(g,id,policy){const n=g.nations[id];if(!g.o.rebuild||!g.started||g.finished||!n?.alive||!Object.hasOwn(ECONOMIC_POLICIES,policy))return {ok:false,why:'Política no disponible.'};if(n.economicPolicy===policy)return {ok:true};if(g.time-(n.policyChangedAt??-Infinity)<45)return {ok:false,why:'Puedes cambiar el enfoque en '+Math.ceil(45-g.time+n.policyChangedAt)+' s.'};n.economicPolicy=policy;n.policyChangedAt=g.time;if(id===0)scan(g);return {ok:true}}
export function balanceBudget(g,id){const n=g.nations[id];if(!g.o.rebuild)n.tax=28;n.investment=15;n.research=10;n.autonomy=Math.max(n.autonomy,40);scan(g);return n.stats.net}
function offerTreaty(g,n,action){g.proposals??=[];if(n.offerAfter>g.time||g.proposals.some(p=>p.from===n.id&&p.expires>g.time))return;n.offerAfter=g.time+120;g.proposals.push({from:n.id,action,expires:g.time+90});if(g.proposals.length>20)g.proposals.shift()}
export function respondTreaty(g,from,accept){const p=g.proposals?.find(p=>p.from===from&&p.expires>g.time);if(!p)return {ok:false,msg:'La propuesta ya no está disponible.'};g.proposals=g.proposals.filter(x=>x!==p);if(!accept){setRel(g,0,from,relation(g,0,from)-3);return {ok:true,msg:'Propuesta declinada.'}}if(treaty(g,0,from)?.[p.action])return {ok:true,msg:'El acuerdo ya está activo.'};return diplomacy(g,0,from,p.action,600,true)}
// Pact terms are explicit in the reconstruction: requesting an existing pact
// never cancels it. A negotiated truce is honored for its minimum term.
export function diplomaticStatus(g,a,b){
 const n=g.nations[a],m=g.nations[b],p=treaty(g,a,b),trust=relation(g,a,b);
 if(!n?.alive||!m?.alive)return {trust,attitude:'Sin interlocutor',peaceThreshold:58,activeConflict:false,locked:0};
 const activeConflict=n.orders.some(o=>o.target===b)||m.orders.some(o=>o.target===a);
 const vulnerable=m.force<Math.max(300,m.stats.cap*.48)||m.stability<58||m.treasury<Math.max(180,m.stats.cost*3);
 const threatened=n.force>m.force*1.35&&n.area>m.area*.6;
 const peaceThreshold=activeConflict?(vulnerable?24:threatened?36:48):58;
 const attitude=activeConflict?'En disputa':trust>=80?'Cercana':trust>=60?'Cooperativa':trust>=45?'Prudente':trust>=25?'Desconfiada':'Hostil';
 return {trust,attitude,peaceThreshold,activeConflict,locked:Math.max(0,Math.ceil((p?.peaceUntil||0)-g.time))};
}
export function diplomacy(g,a,b,action,amount=600,fromOffer=false){
 if(!g.o.diplomacy||a===b||!g.nations[b]?.alive||!g.nations[a]?.alive||!g.nations[a].area||!g.nations[b].area)return {ok:false,msg:'Relación no disponible.'};
 const n=g.nations[a],m=g.nations[b],rel=relation(g,a,b);let p=treaty(g,a,b);
 if(action==='gift'){if(g.o.rebuild){n.giftAfter??={};if((n.giftAfter[b]||0)>g.time)return {ok:false,msg:'El gesto reciente aún está siendo valorado.'}}if(n.treasury<150)return {ok:false,msg:'No tienes suficiente oro.'};n.treasury-=150;m.treasury+=150;if(g.o.rebuild)n.giftAfter[b]=g.time+45;setRel(g,a,b,rel+12);return {ok:true,msg:'Agradecemos vuestro gesto. (+12 confianza)'}}
 if(g.o.rebuild&&(action==='cancelTrade'||action==='cancelPeace')){const kind=action==='cancelTrade'?'trade':'peace';if(!p?.[kind])return {ok:false,msg:'No existe ese acuerdo.'};if(kind==='peace'&&(p.peaceUntil||0)>g.time)return {ok:false,msg:'El pacto sigue vigente durante '+Math.ceil(p.peaceUntil-g.time)+' s.'};p[kind]=false;setRel(g,a,b,rel-(kind==='peace'?18:8));remember(n,g.time,'Acuerdo cancelado con '+m.name);if(a===0)scan(g);return {ok:true,msg:'Acuerdo cancelado; disminuye la confianza.'}}
 if(action==='trade'||action==='peace'){if(p?.[action]){if(g.o.rebuild)return {ok:true,msg:'El acuerdo ya está vigente.'};p[action]=false;setRel(g,a,b,rel-6);return {ok:true,msg:'El acuerdo queda cancelado.'}}
 const min=action==='trade'?50:g.o.rebuild?diplomaticStatus(g,a,b).peaceThreshold:58;if(action==='trade'&&(n.orders.some(o=>o.target===b)||m.orders.some(o=>o.target===a)))return {ok:false,msg:'Primero resolvamos la disputa abierta.'};if(rel<min&&!fromOffer)return {ok:false,msg:'No existe todavía suficiente confianza. ('+min+' necesarios)'};if(!p){p={a,b,trade:false,peace:false};g.pacts.push(p)}p[action]=true;setRel(g,a,b,rel+5);remember(n,g.time,(action==='trade'?'Comercio con ':'Pacto con ')+m.name);remember(m,g.time,(action==='trade'?'Comercio con ':'Pacto con ')+n.name);if(action==='peace'){if(g.o.rebuild){p.peaceUntil=g.time+180;for(const o of n.orders.filter(o=>o.target===b))stopOrder(g,a,o.id);for(const o of m.orders.filter(o=>o.target===a))stopOrder(g,b,o.id)}else{n.orders=n.orders.filter(o=>o.target!==b);m.orders=m.orders.filter(o=>o.target!==a)}}if(g.o.rebuild&&(a===0||b===0))scan(g);return {ok:true,msg:action==='trade'?'Aceptamos el tratado comercial.':'Aceptamos el pacto de no disputa.'}}
 if(action==='borrow'){if(!Number.isFinite(Number(amount))||Number(amount)<=0)return {ok:false,msg:'Introduce una cantidad positiva.'};amount=clamp(Math.round(amount/100)*100,100,5000);if(rel<60||m.treasury<amount*1.5||n.debt+amount>Math.max(800,n.stats.income*90))return {ok:false,msg:'No podemos conceder esa cantidad ahora: confianza, liquidez o solvencia insuficiente.'};m.treasury-=amount;n.treasury+=amount;g.loans.push({from:b,to:a,left:amount,initial:amount,due:g.time+95});n.debt+=amount;return {ok:true,msg:'Concedemos '+amount+' de oro sin interés. Reembolso gradual desde 95 s.'}}
 if(action==='repay'&&g.o.rebuild){const loans=g.loans.filter(l=>l.to===a&&l.from===b);if(!loans.length)return {ok:false,msg:'No hay financiación pendiente.'};let left=Math.min(n.treasury,Math.max(0,Number(amount)||0)),total=0;for(const l of loans){const pay=Math.min(left,l.left);l.left-=pay;left-=pay;total+=pay;if(left<=0)break}if(total<1)return {ok:false,msg:'Tesoro insuficiente o cantidad inválida.'};n.treasury-=total;m.treasury+=total;n.debt=Math.max(0,n.debt-total);g.loans=g.loans.filter(x=>x.left>.01);if(!g.loans.some(l=>l.to===a&&l.from===b))setRel(g,a,b,rel+8);return {ok:true,msg:'Reembolso recibido: '+Math.round(total)+' de oro, sin interés.'}}
 if(action==='repay'){let l=g.loans.find(l=>l.to===a&&l.from===b);if(!l)return {ok:false,msg:'No hay financiación pendiente.'};let pay=Math.min(l.left,n.treasury,amount);if(pay<1)return {ok:false,msg:'Tesoro insuficiente.'};n.treasury-=pay;m.treasury+=pay;l.left-=pay;n.debt-=pay;if(l.left<.01){g.loans=g.loans.filter(x=>x!==l);setRel(g,a,b,rel+8)}return {ok:true,msg:'Reembolso recibido: '+Math.round(pay)+' de oro.'}}
 return {ok:false,msg:'Propuesta no reconocida.'}
}
export function converse(g,a,b,message){let s=String(message).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const amount=Number(s.match(/\d+/)?.[0]||600);if(g.o.rebuild&&/cancel|romper|anular|rescind/.test(s)){if(/comerc|mercado/.test(s))return diplomacy(g,a,b,'cancelTrade');if(/paz|pacto|tregua/.test(s))return diplomacy(g,a,b,'cancelPeace')}if(/estado de la relacion|confianza|opinion|situacion|relaciones/.test(s)){const m=g.nations[b],r=relation(g,a,b),p=treaty(g,a,b);return {ok:true,msg:(m?.name||'Nuestro Estado')+': confianza '+Math.round(r)+'%, '+(p?.trade?'comercio activo':'sin comercio')+', '+(p?.peace?'pacto vigente':'sin pacto')+'.'}}if(/reembol|devol|pagar/.test(s))return diplomacy(g,a,b,'repay',amount);if(/prestamo|credito|financia/.test(s))return diplomacy(g,a,b,'borrow',amount);if(/comerc|mercado|export|import/.test(s))return diplomacy(g,a,b,'trade');if(/paz|neutral|pacto|tregua/.test(s))return diplomacy(g,a,b,'peace');if(/regalo|donacion|regal|ayuda/.test(s))return diplomacy(g,a,b,'gift');return {ok:false,msg:'Podemos hablar de comercio, pactos, financiación o reembolsos. ¿Qué proponéis?'}}
export function market(g,id,resource,amount,action){
 if(!g.o.market||!g.started||g.finished||!g.nations[id]?.alive||!Object.hasOwn(g.resourcePrice,resource))return {ok:false,msg:'Mercado no disponible.'};
 const n=g.nations[id];amount=clamp(Math.round(Number(amount)||50),1,1000);let price=Number(g.resourcePrice[resource]);if(!Number.isFinite(price)||price<=0)return {ok:false,msg:'Precio no disponible.'};
 const base=BASE_PRICES[resource]||price,next=dir=>g.o.rebuild?clamp(price+dir*amount*base*.00023,base*.45,base*2.7):clamp(price+dir*amount*.001,1,20);
 // Settle at the average of the pre/post transaction prices. The market
 // spread prevents buying and instantly selling the same goods for a profit.
 const execution=dir=>g.o.rebuild?(price+next(dir))/2:price;
 if(action==='buy'){const cost=amount*execution(1);if(n.treasury<cost)return {ok:false,msg:'Tesoro insuficiente.'};if(g.o.rebuild&&n.resources[resource]+amount>100000)return {ok:false,msg:'Almacenes llenos.'};n.treasury-=cost;n.resources[resource]+=amount;g.resourcePrice[resource]=next(1);return {ok:true,msg:'Compraste '+amount+' unidades por '+Math.round(cost)+' oro.',cost}}
 if(action==='sell'){if(n.resources[resource]<amount)return {ok:false,msg:'Reserva insuficiente.'};const proceeds=amount*execution(-1)*.92;n.resources[resource]-=amount;n.treasury+=proceeds;g.resourcePrice[resource]=next(-1);return {ok:true,msg:'Vendiste '+amount+' unidades por '+Math.round(proceeds)+' oro.',proceeds}}
 return {ok:false,msg:'Operación desconocida.'};
}
function randomPosition(g,n,r,coastal=false){const front=currentFront(g,n),cities=n.cityList||[];for(let tries=0;tries<70;tries++){let p;
 if(tries<18&&coastal&&n.capital>=0){const q=n.capital,x=clamp(q%g.w+Math.round((r()-.5)*36),0,g.w-1),y=clamp(Math.floor(q/g.w)+Math.round((r()-.5)*36),0,g.h-1);p=y*g.w+x}
 else if(front.length&&r()<.4){const q=front[Math.floor(r()*front.length)],x=clamp(q%g.w+Math.round((r()-.5)*26),0,g.w-1),y=clamp(Math.floor(q/g.w)+Math.round((r()-.5)*26),0,g.h-1);p=y*g.w+x}
 else if(cities.length&&r()<.65){const q=cities[Math.floor(r()*cities.length)].pos,x=clamp(q%g.w+Math.round((r()-.5)*60),0,g.w-1),y=clamp(Math.floor(q/g.w)+Math.round((r()-.5)*60),0,g.h-1);p=y*g.w+x}
 else{const x=clamp(Math.round(n.cx+(r()-.5)*Math.sqrt(n.area)*2),0,g.w-1),y=clamp(Math.round(n.cy+(r()-.5)*Math.sqrt(n.area)*2),0,g.h-1);p=y*g.w+x}
 if(g.owner[p]===n.id&&(!coastal||coast(g,p))&&!nearBuilding(g,p))return p}return -1}
function development(g,n,r,hard){const s=n.stats,c=n.counts,area=n.area,personality=n.personality,preferences=[],targetTowns=Math.max(1,Math.min(40,Math.floor(Math.sqrt(area)/32))),physicalTowns=Math.max(0,n.cityList.length-1);const add=(type,score)=>{if((!g.o.rebuild||!['road','rail'].includes(type))&&n.era>=(g.o.rebuild&&type==='factory'?4:BUILDINGS[type].era)&&score>0)preferences.push({type,score:score+r()*3})};
 add('fort',g.o.rebuild&&n.threatUntil>g.time?36:0);add('admin',s.pressure>.85?20+s.pressure*24:((c.admin||0)<1?12:0));add('farm',s.foodRatio<1.10?35+(1.1-s.foodRatio)*70:0);add('city',physicalTowns<targetTowns?27:(c.city||0)<targetTowns*2?17:0);add('market',(c.market||0)<2+Math.sqrt(area)/24?20+(personality==='Mercantil'?12:0):0);add('port',!(c.port||0)?23:((c.port||0)<Math.sqrt(area)/65?12:0));add('academy',(c.academy||0)<Math.max(1,Math.sqrt(area)/50)&&n.era<6?21:0);add('hospital',n.stability<83&&(c.hospital||0)<Math.sqrt(area)/22?27:(!(c.hospital||0)&&area>1200?18:0));add('power',s.energyNeed>0&&s.energyRatio<1.15?44:0);add('factory',s.energyRatio>=.95&&(c.factory||0)<Math.max(1,Math.sqrt(area)/36)?14+(personality==='Industrial'?14:0):0);add('road',s.pressure>.65&&(c.road||0)<Math.sqrt(area)/30?14:0);add('granary',s.foodRatio<1.2&&(c.granary||0)<2?15:0);add('mine',g.o.complexity==='Experta'&&n.resources.ore<100?25:0);add('research',n.era===6&&(c.research||0)<Math.sqrt(area)/70?18:0);add('airport',n.era>=5&&s.energyRatio>=1.15&&(c.airport||0)<Math.sqrt(area)/90?16:0);
 const reserve=Math.max(180,s.cost*3);if(n.treasury<reserve)return;
 if(g.o.rebuild&&n.cityList.length>=2&&r()<.16){const a=n.cityList[0],b=n.cityList[1+Math.floor(r()*(n.cityList.length-1))],type=n.era>=4&&r()<.3?'rail':'road';if(buildRoute(g,n.id,type,a.pos,b.pos).ok)return}
 // A manageable project with actual budget and prerequisites; no AI-only resources.
 if(!n.project&&g.time>80&&n.stability>55){const preference=['admin','supply','trade','welfare'].sort((a,b)=>{const weight=k=>k==='admin'?s.pressure*4:k==='supply'?(s.foodRatio<1.15?4:1):k==='trade'?(personality==='Mercantil'?4:2):n.stability<75?4:1;return weight(b)-reformLevel(n,b)*.35-(weight(a)-reformLevel(n,a)*.35)});for(const type of preference){const q=quoteReform(g,n.id,type);if(q.ok&&n.treasury>q.cost+reserve*2&&r()<.7){startReform(g,n.id,type);break}}}
 // Existing cities acquire a role in response to their owner's economy.
 if(g.time>40&&n.treasury>reserve*2){
  const town=n.cityList.find(b=>!b.role||b.role==='general');
  if(town){const role=s.pressure>.8?'administration':s.foodRatio<1.12?'supply':personality==='Industrial'&&n.era>=1?'science':personality==='Federal'?'administration':personality==='Expansionista'?'supply':'trade';const q=quoteCityRole(g,n.id,town.id,role);if(q.ok&&n.treasury>q.cost+reserve&&specializeCity(g,n.id,town.id,role).ok)return}
 }
 preferences.sort((a,b)=>b.score-a.score);for(const {type} of preferences.slice(0,4)){const b=(n.buildingList||[]).find(b=>b.type===type&&b.level<8&&g.owner[b.pos]===n.id),upgradePrice=b?Math.round(BUILDINGS[type].cost*(.7+b.level*.65)):Infinity;
 if(b&&!(type==='city'&&physicalTowns<targetTowns)&&n.treasury>reserve+upgradePrice&&(b.level<3||r()<.70)){if(improve(g,n.id,b.id).ok)return}
 const p=randomPosition(g,n,r,type==='port');if(p>=0){const q=quoteBuilding(g,n.id,type,p);if(q.ok&&n.treasury>=q.cost+reserve&&build(g,n.id,type,p).ok)return}
 }
}
function bot(g,n,r){
 if(!n.alive||!n.area)return;const s=n.stats,hard=g.o.difficulty==='Difícil'?1.2:g.o.difficulty==='Fácil'?.72:1;
 // Schedule every decision, including when a nation is recovering or already moving.
 n.next=g.time+(g.o.scale===3&&g.time<45?1.1:1.6)+r()*3/hard;
 if(n.treasury<Math.max(550,s.cost*5)||s.net<0){if(!g.o.rebuild)n.tax=clamp(n.tax+1,22,32);n.investment=clamp(n.investment-1,12,30);n.research=clamp(n.research-1,10,20)}else if(s.pressure>.9||n.stability<75){if(!g.o.rebuild)n.tax=clamp(n.tax-1,18,30);n.investment=clamp(n.investment+1,20,40);n.autonomy=clamp(n.autonomy+1,15,55)}else if(s.net>Math.max(40,s.cost*.25)){n.research=clamp(n.research+.5,15,42);n.investment=clamp(n.investment+.25,20,35)}
 if(g.o.rebuild){const desired=s.foodRatio<.98?'production':n.stability<68&&s.net>10?'welfare':n.personality==='Mercantil'&&s.links>=2?'commerce':n.personality==='Industrial'?'production':'balanced';if(desired!==n.economicPolicy)setEconomicPolicy(g,n.id,desired)}
 if(g.time>=n.nextBuild){n.nextBuild=g.time+7+(r()*7+Math.min(16,Math.sqrt(n.area)/18))/hard;development(g,n,r,hard)}
 const front=currentFront(g,n);
 // Sample adjoining regions once for both diplomacy and the next territorial choice.
 const borders=new Map();let neutral=-1,bestScore=-Infinity;
 for(let t=0;t<Math.min(front.length,60);t++){const i=front[Math.floor(r()*front.length)];for(const j of neighbors(g,i)){const a=g.owner[j];if(a< -1||a===n.id)continue;if(a===-1){const score=r()*20;if(score>bestScore){neutral=j;bestScore=score}}else if(!borders.has(a))borders.set(a,j)}}
 if(g.o.diplomacy&&g.time>=n.nextDip){n.nextDip=g.time+15+r()*30;const candidates=[...borders.keys()].sort((a,b)=>relation(g,n.id,b)-relation(g,n.id,a));let other=candidates[0];if(other===undefined&&g.time>60){const living=g.nations.filter(m=>m.id!==n.id&&m.alive&&m.area);other=living[Math.floor(r()*living.length)]?.id}
 if(other!==undefined){const rel=relation(g,n.id,other),p=treaty(g,n.id,other),m=g.nations[other],rival=m.area>n.area*1.35||m.force>n.force*1.45;let action='';if(rel<60&&n.treasury>Math.max(900,s.cost*8)&&r()<.45)action='gift';else if(!p?.peace&&rival&&borders.has(other)&&rel>=(g.o.rebuild?diplomaticStatus(g,n.id,other).peaceThreshold:58))action='peace';else if(rel>=50&&!p?.trade)action='trade';else if(n.treasury<350&&rel>=60&&other!==0)action='borrow';if(action==='gift'||action==='borrow')diplomacy(g,n.id,other,action,300);else if(action){if(other===0&&n.id!==0)offerTreaty(g,n,action);else diplomacy(g,n.id,other,action)}}}
 if(g.o.rebuild&&n.threatUntil>g.time&&n.lastAttacker>=0&&g.nations[n.lastAttacker]?.alive){
  const attacker=n.lastAttacker,enemy=g.nations[attacker],p=n.threatPos;
  if(n.force<s.cap*.5&&n.treasury>Math.max(300,s.cost*5)&&(n.recruitUntil??0)<=g.time)recruit(g,n.id);
  if(!n.orders.some(o=>o.target===attacker)&&n.force>Math.max(1200,s.cap*.26)&&n.treasury>Math.max(180,s.cost*2)&&s.pressure<2.8&&n.stability>43){
   const q=g.owner[p]===attacker&&g.landmass[p]===g.landmass[n.capital]?p:borders.get(attacker);
   if(q!==undefined){for(const o of n.orders.filter(o=>o.target<0&&o.kind!=='voyage'))stopOrder(g,n.id,o.id);
    const r=issueOrder(g,n.id,q,clamp(.32+hard*.1,.28,.53));if(r.ok){r.order.tactic=enemy.force>n.force?'careful':'balanced';return}}
  }
 }
 if(n.orders.length||available(n)<s.cap*.20||s.pressure>(g.o.rebuild?2.4:1.55)||n.stability<48)return;
 const personality=n.personality,share=clamp(.24+r()*.24*hard+(personality==='Expansionista'?.07:personality==='Mercantil'?-.06:0),.18,.6),initiative=clamp((personality==='Expansionista'? .93:personality==='Mercantil'?.65:.83)*hard,0,.95);
 if(neutral>=0){if(r()<initiative)issueOrder(g,n.id,neutral,share);return}
 const choices=[];for(const [a,j] of borders){const other=g.nations[a],rel=relation(g,n.id,a);if(treaty(g,n.id,a)?.peace||g.time<20||available(n)<s.cap*.36||n.treasury<Math.max(250,s.cost*5)||rel>=70||other.force>n.force*1.6)continue;const score=25+clamp(n.area/(other.area+100)*7,0,22)-rel*.22+(n.personality==='Expansionista'?8:n.personality==='Mercantil'?-10:0)+(other.stats?.pressure>1.5?4:0)+r()*15;choices.push([score,j])}
 choices.sort((a,b)=>b[0]-a[0]);if(choices.length&&r()<Math.min(.8,(n.personality==='Expansionista'?.62:.35)*hard)){issueOrder(g,n.id,choices[0][1],share);return}
 if(!choices.length&&g.time>30&&n.counts.port&&n.treasury>900&&r()<(personality==='Mercantil'?.24:.13)){let best=-1,dist=Infinity;for(let i=0;i<60;i++){let p=g.coasts[Math.floor(r()*g.coasts.length)];if(g.owner[p]!==-1)continue;const d=distance(g,n.capital,p);if(d<dist){best=p;dist=d}}if(best>=0)issueVoyage(g,n.id,best,.32)}
}
function fragment(g,n,r){if(!g.o.unrest||n.stability>29||n.area<450||r()>.035)return;const pos=n.front[Math.floor(r()*n.front.length)];if(pos===undefined||distance(g,pos,n.capital)<40)return;const max=Math.min(1000,Math.floor(n.area*.065)),queue=[pos],seen=new Set([pos]);let removed=0;while(queue.length&&removed<max){let p=queue.shift();if(g.owner[p]!==n.id||distance(g,p,n.capital)<30)continue;changeOwner(g,p,-1);removed++;for(const j of neighbors(g,p))if(g.owner[j]===n.id&&!seen.has(j)){seen.add(j);queue.push(j)}}if(removed>0){n.stability=clamp(n.stability+5,0,100);g.versionPaint++;if(n.id===0)event(g,'Una región se ha separado de tu Estado.','warn')}}
export function tick(g,dt=.2){
 if(!g.started||g.finished)return;g.time+=dt;const r=rng((g.seed+Math.round(g.time*1000))>>>0);
 if(g.time-g.lastScan>=(g.o.scale===3?.85:.65)){
  const elapsed=g.time-g.lastScan;if(g.o.rebuild)recoverPrices(g.resourcePrice,elapsed);
  if(g.o.scale===3)for(const b of g.buildings){if(b.type!=='city'&&b.type!=='capital')continue;const n=g.nations[g.owner[b.pos]];if(!n?.alive)continue;const s=n.stats,rate=clamp((n.stability-40)/40,0,1.3)*clamp(n.investment/25,.3,1.8)*clamp(s.foodRatio,.3,1.2)*(n.austerity?.2:1)/(1+Math.max(0,s.pressure-1));b.development=clamp((b.development??35)+elapsed*(g.o.rebuild?.035:.26)*rate,0,100)}
  scan(g);
  g.proposals=(g.proposals||[]).filter(p=>p.expires>g.time&&g.nations[p.from]?.alive);for(const p of g.pacts)if(p.trade&&g.nations[p.a]?.alive&&g.nations[p.b]?.alive){const a=g.nations[p.a],b=g.nations[p.b];if(!a.orders.some(o=>o.target===b.id)&&!b.orders.some(o=>o.target===a.id))setRel(g,p.a,p.b,Math.max(relation(g,p.a,p.b),Math.min(85,relation(g,p.a,p.b)+.022)))}
  for(const n of g.nations){if(!n.alive||!n.area)continue;const s=n.stats;
   const stress=clamp(s.pressure-.90,0,3.8),foodStress=clamp(1-s.foodRatio,0,1)*clamp(1-n.resources.food/Math.max(1,s.foodNeed*8),0,1),target=clamp(86+(n.integration-75)*.20+(n.investment-20)*.32+n.autonomy*.16+(g.o.rebuild?policyFor(n).wellbeing:-(n.tax-22)*.75)-stress*(g.o.rebuild?18:16)-foodStress*26+Math.min(10,Math.sqrt(s.hospital)*1.5)+reformLevel(n,'welfare')*1.5-energyStressFor(s)*5-(n.austerity?12:0),12,100);
   n.stability=clamp(n.stability+(target-n.stability)*.025,0,100);n.demography=clamp((n.demography??1)+(g.o.rebuild?.00012:.00085)*(clamp(s.foodRatio,.25,1.3)-.82+(n.stability-65)*.012+s.hospital*.045),.6,1.8);n.integration=clamp(n.integration+(.16+n.investment*.009+n.autonomy*.005-stress*(g.o.rebuild?.19:.095)),0,100);fragment(g,n,r);
  }
  g.lastScan=g.time;
 }
 if(g.o.crises&&g.time>=(g.nextCrisis??75)){g.nextCrisis=g.time+85+r()*70;const active=g.nations.filter(n=>n.alive&&n.area);if(active.length){const n=active[r()<.3?0:Math.floor(r()*active.length)];n.crisisUntil=g.time+25+r()*15;if(n.id===0)event(g,'Crisis económica: disminuyen temporalmente los ingresos.','warn')}}
 for(const n of g.nations){if(!n.alive||!n.area)continue;const s=n.stats;
  n.treasury=Math.max(0,n.treasury+s.net*dt);n.force=clamp(n.force+s.reserveRate*dt,0,s.cap);
  n.resources.food=clamp(n.resources.food+(s.foodProduction-s.foodNeed)*dt*.12,0,100000);n.resources.wood=clamp(n.resources.wood+s.wood*dt*.22,0,100000);n.resources.ore=clamp(n.resources.ore+s.ore*dt*.15,0,100000);n.resources.energy=clamp(n.resources.energy+s.energy*dt*.12,0,100000);
  if(g.o.rebuild&&(n.id!==0||n.marketAutomation)&&g.time>=(n.nextAutoMarket??0)){n.nextAutoMarket=g.time+12+(n.id%7);automatedTrade(g,n,market)}
  finishReform(g,n);if(g.o.rebuild&&n.recruitUntil>g.time){const extra=Math.min(s.cap-n.force,s.reserveRate*.7*dt);n.force+=Math.max(0,extra);n.integration=Math.max(0,n.integration-dt*.025)}
  if(g.o.rebuild&&g.o.technology&&n.era<6){const plan=eraProgress(g,n);n.tech=Math.min(plan.required,n.tech+dt*(.65+n.research*.012+Math.min(2,s.school)*.12));if(plan.ready&&n.tech>=plan.required&&!n.holdEra){n.era++;n.tech=0;n.eraSince=g.time;remember(n,g.time,'Nueva era: '+ERAS[n.era]);if(n.id===0)event(g,'Has entrado en '+ERAS[n.era]+'.','good')}}
  if(!g.o.rebuild&&g.o.technology&&n.era<6){const factor=g.o.duration==='Rápida'?1.8:g.o.duration==='Extendida'?.22:1;const requirement=95+n.era*25;n.tech+=dt*factor*(n.austerity?.55:1)*(.42+n.research*.024+s.school*.07+Math.sqrt(n.area)*.005);if(n.tech>=requirement){n.era++;n.tech=0;remember(n,g.time,'Nueva era: '+ERAS[n.era]);if(n.id===0)event(g,'Nueva era: '+ERAS[n.era]+'.','good')}}
  if(g.o.succession&&g.time-n.reign>(g.o.rebuild?(g.o.duration==='Rápida'?900:g.o.duration==='Extendida'?3600:1800):(g.o.duration==='Rápida'?180:g.o.duration==='Extendida'?900:360))){n.history.unshift({ruler:n.ruler,title:n.title,from:n.reign,to:g.time});n.successions=(n.successions??n.history.length-1)+1;if(n.history.length>36)n.history.pop();n.ruler=(n.id===0?RULERS[(n.id+n.successions*3)%RULERS.length]:regionalRuler(g,n,n.successions))+' '+['I','II','III','IV','V'][n.successions%5];n.reign=g.time;if(n.id===0)event(g,'Sucesión: '+n.title+' '+n.ruler+'.','good')}
  trimAllocations(n);const allocated=committed(n);n.orders=n.orders.filter(o=>pulse(g,n,o,dt,allocated?Math.max(o.sustain?.08:0,o.budget/allocated):1));if((n.id!==0||n.auto)&&n.next<=g.time)bot(g,n,r);
 }
 for(const l of g.loans){const n=g.nations[l.to],m=g.nations[l.from];if(!n?.alive||!m?.alive){l.left=0;continue}if(g.time>=l.due){const pay=Math.min(n.treasury,l.left,Math.max(1,l.initial/28)*dt);n.treasury-=pay;m.treasury+=pay;l.left-=pay;if(pay===0)setRel(g,l.from,l.to,relation(g,l.from,l.to)-dt*.2)}}g.loans=g.loans.filter(l=>l.left>.01);
 if(!g.nations[0].alive&&g.nations[0].area===0){g.finished=true;event(g,'Tu Estado ha perdido su territorio.','warn')}
 if(g.o.rebuild&&g.o.victory==='Prosperidad'&&!g.victor){const p=prosperityGoal(g);g.victoryHold=p.ready?(g.victoryHold||0)+dt:0;if(g.victoryHold>=120){g.victor=true;event(g,'Has consolidado un Estado próspero.','good');if(!g.o.continueVictory)g.finished=true}}
 if(!g.victor&&g.o.victory!=='Libre'&&((g.o.victory==='Dominio'&&g.nations[0].area/g.land.length>=.65)||(!g.o.rebuild&&g.o.victory==='Prosperidad'&&g.nations[0].treasury>=100000&&g.nations[0].stability>=85&&g.nations[0].stats.city>=10))){g.victor=true;event(g,'¡Objetivo cumplido!','good');if(!g.o.continueVictory)g.finished=true}
}
// A prosperous small state is a valid victory path: results must be sustained.
export function prosperityGoal(g){const n=g.nations[0],s=n.stats;
 const goals=[
  {label:'Ciudades fundadas',value:n.cityList?.length||0,target:5},
  {label:'Estabilidad',value:Math.floor(n.stability),target:85},
  {label:'Integración',value:Math.floor(n.integration),target:80},
  {label:'Abastecimiento',value:Math.floor(s.foodRatio*100),target:105},
  {label:'Ingresos sostenibles',value:Math.floor(s.net),target:50},
  {label:'Tesoro',value:Math.floor(n.treasury),target:25000},
  {label:g.o.diplomacy?'Socios comerciales':'Desarrollo urbano',value:g.o.diplomacy?s.links:s.urbanDevelopment,target:g.o.diplomacy?3:65}
 ];
 return {goals,ready:goals.every(x=>x.value>=x.target)&&s.pressure<=1.05,administration:s.pressure<=1.05,held:g.victoryHold||0};
}
export function serialize(g){const runs=[];let value=g.owner[0],count=0;for(const x of g.owner){if(x===value){count++;continue}runs.push(value,count);value=x;count=1}runs.push(value,count);return JSON.stringify({...g,land:undefined,landmass:undefined,coasts:undefined,paintDirty:undefined,owner:undefined,ownerRuns:runs,nations:g.nations.map(n=>({...n,front:undefined,buildingList:undefined,portList:undefined,cityList:undefined,orders:n.orders.map(o=>({...o,seen:undefined,wave:undefined,recent:undefined,queue:undefined,sortedAt:undefined})),order:undefined}))})}
export function deserialize(data){
 const x=typeof data==='string'?JSON.parse(data):data;if(x.version!==VERSION||!MAPS[x.o?.map]||x.w*x.h>4000000||x.w<=0||x.h<=0)throw Error('Partida no válida');
 if(Array.isArray(x.ownerRuns)){const owner=new Int16Array(x.w*x.h);let at=0;for(let k=0;k<x.ownerRuns.length;k+=2){const id=x.ownerRuns[k],count=x.ownerRuns[k+1];if(!Number.isInteger(id)||id< -2||id>=x.nations.length||!Number.isInteger(count)||count<=0||at+count>owner.length)throw Error('Mapa no válido');owner.fill(id,at,at+count);at+=count}if(at!==owner.length)throw Error('Mapa incompleto');x.owner=owner;delete x.ownerRuns}
 else {if(!Array.isArray(x.owner)||x.owner.length!==x.w*x.h)throw Error('Mapa no válido');x.owner=Int16Array.from(x.owner)}
 const land=[];for(let i=0;i<x.owner.length;i++)if(x.owner[i]>=-1)land.push(i);x.land=Int32Array.from(land);x.o.scale=x.w===MAPS[x.o.map].w?1:3;topology(x);x.nextOrder??=1;
 for(const n of x.nations){n.orders??=n.order?[{...n.order,id:x.nextOrder++}]:[];for(const o of n.orders){o.queue=[];o.seen=new Set();o.wave=new Map();o.recent=[];o.anchor=undefined;o.component=x.landmass[o.pos]||0}delete n.order;n.front=[];trimAllocations(n)}
 x.proposals??=[];for(const n of x.nations){n.reforms??={};n.project??=null;n.records??={};n.chronicle??=[]}initializeIndexes(x);migrateIdentity(x);scan(x);return x;
}

// Campaign pacing in simulation seconds; faster speeds are explicit player choice.
export function eraProgress(g,n){
 const times=[900,1200,1500,1800,2100,2400],scale=g.o.duration==='Rápida'?.5:g.o.duration==='Extendida'?1.5:1;
 const required=(times[n.era]||2400)*scale,elapsed=Math.max(0,g.time-(n.eraSince??0)),cities=n.cityList?.length||0;
 const prerequisites=n.era===0?cities>=2:n.era>=2?(n.stats.school||0)>=1:true;
 return {required,elapsed,remaining:Math.max(0,required-elapsed),ready:elapsed>=required&&prerequisites,prerequisites,reason:n.era===0?'Funda otra ciudad.':n.era>=2?'Construye una academia.':'',fraction:Math.min(1,elapsed/required,(n.tech||0)/required)};
}
export function recruit(g,id){const n=g.nations[id],cost=Math.max(250,Math.round(n.stats.cap*.018));
 if(!g.started||g.finished||!n.alive)return {ok:false,why:'Sin Estado activo.'};
 if(n.recruitUntil>g.time)return {ok:false,why:'Campaña en marcha.'};
 if(n.treasury<cost||n.stability<45)return {ok:false,why:'Necesitas '+cost+' de oro y estabilidad superior al 45%.'};
 n.treasury-=cost;n.recruitUntil=g.time+90;return {ok:true,cost};
}
export function routePath(g,id,a,b){
 if(a===b||g.owner[a]!==id||g.owner[b]!==id||g.landmass[a]!==g.landmass[b])return null;
 const w=g.w,dist=p=>Math.abs(p%w-b%w)+Math.abs(Math.floor(p/w)-Math.floor(b/w)), prev=new Map([[a,-1]]),heap=[[dist(a),0,a]],scores=new Map([[a,0]]);
 const push=e=>{let i=heap.length;heap.push(e);while(i){const j=(i-1)>>1;if(heap[j][0]<=e[0])break;heap[i]=heap[j];i=j}heap[i]=e};
 const pop=()=>{const v=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return v};
 let steps=0;while(heap.length&&steps++<80000){const [,cost,p]=pop();if(cost!==scores.get(p))continue;if(p===b){const out=[];for(let i=b;i!==-1;i=prev.get(i))out.push(i);return out.reverse()}for(const q of neighbors(g,p)){if(g.owner[q]!==id)continue;const next=cost+1;if(next>=(scores.get(q)??Infinity))continue;scores.set(q,next);prev.set(q,p);push([next+dist(q)*1.05,next,q])}}return null;
}
export function quoteRoute(g,id,type,a,b){
 const n=g.nations[id];if(!g.started||g.finished||!n?.alive||!['road','rail'].includes(type))return {ok:false,why:'Ruta no disponible.'};
 if(n.era<BUILDINGS[type].era)return {ok:false,why:'Disponible en '+ERAS[BUILDINGS[type].era]};
 if((g.routes||[]).some(r=>r.owner===id&&r.type===type&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a))))return {ok:false,why:'Ya existe esa conexión.'};
 const path=routePath(g,id,a,b);if(!path||path.length<5)return {ok:false,why:'Elige dos puntos separados y unidos por tierra propia.'};
 const cost=Math.round((type==='rail'?280:100)+path.length*(type==='rail'?11:3));if(n.treasury<cost)return {ok:false,why:'Necesitas '+cost+' de oro.',cost,path};
 return {ok:true,path,cost};
}
export function buildRoute(g,id,type,a,b){const q=quoteRoute(g,id,type,a,b);if(!q.ok)return q;g.nations[id].treasury-=q.cost;(g.routes??=[]).push({type,owner:id,a,b,path:q.path});if(id===0)scan(g);return q}

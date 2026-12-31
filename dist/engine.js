import {MAPS} from './maps.js';
export const VERSION=2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), ERAS=['Antigüedad','Clásica','Medieval','Moderna','Industrial','Contemporánea','Digital'];
// All strength, resources, territorial contests, and finance in MAGNVS are abstract game statistics.
export const BUILDINGS={
 city:{name:'Ciudad',icon:'city',cost:680,era:0,wood:50,ore:20,about:'Población, vivienda e ingresos.'},
 farm:{name:'Granja',icon:'farm',cost:260,era:0,wood:30,about:'Suministro de alimentos.'},
 port:{name:'Puerto',icon:'port',cost:540,era:0,wood:55,ore:10,coast:true,about:'Comercio marítimo y conexión insular.'},
 market:{name:'Mercado',icon:'market',cost:420,era:0,wood:35,about:'Recaudación y comercio.'},
 admin:{name:'Gobierno',icon:'admin',cost:760,era:0,wood:40,ore:30,about:'Capacidad administrativa e integración.'},
 mine:{name:'Mina',icon:'mine',cost:420,era:0,wood:30,about:'Extracción de minerales.'},
 road:{name:'Camino',icon:'road',cost:230,era:0,wood:20,about:'Conexiones entre asentamientos.'},
 granary:{name:'Almacén',icon:'granary',cost:280,era:0,wood:35,about:'Alimentos y reservas.'},
 academy:{name:'Academia',icon:'academy',cost:850,era:1,wood:35,ore:30,about:'Ciencia, prosperidad y tecnología.'},
 fort:{name:'Bastión',icon:'fort',cost:550,era:1,wood:35,ore:50,about:'Refuerza la resistencia territorial abstracta.'},
 hospital:{name:'Hospital',icon:'hospital',cost:690,era:2,wood:35,ore:30,about:'Bienestar y demografía.'},
 factory:{name:'Industria',icon:'factory',cost:1200,era:3,wood:40,ore:80,about:'Producción, empleo e ingresos.'},
 rail:{name:'Ferrocarril',icon:'rail',cost:900,era:4,ore:80,about:'Conecta ciudades e industrias.'},
 power:{name:'Energía',icon:'power',cost:1400,era:4,ore:100,about:'Capacidad industrial y energía.'},
 airport:{name:'Aeropuerto',icon:'airport',cost:2400,era:5,ore:150,about:'Comercio y conexiones internacionales.'},
 research:{name:'Investigación',icon:'research',cost:2200,era:6,ore:140,about:'Ciencia y productividad.'}
};
const NAME=['Aurelia','Vesperia','Númida','Lusaria','Etruria','Alborán','Valeria','Serenia','Tessalia','Maravia','Nivara','Azuria','Iliria','Sorelia','Civora','Istria','Vardania','Asteria','Ardenia','Calidia','Lumeria','Neravia','Orania','Meridia','Doria','Virelia','Corvanna','Seloria','Alvora','Thalassa','Novaria','Orthea','Solaria','Saphira','Veloria','Astoria','Rovena','Norvane','Terion','Lindor','Erithea','Dalmor','Oriana','Serevan','Kavira','Lacoria','Montara','Ostara','Emeria','Velin','Rhodia','Avoria','Tauria','Idalia','Elenia','Alboria','Luceria','Noria','Valentia','Carthia','Lycia','Marea','Selenia','Arelia','Norelia','Lucania','Caldera','Pannonia','Liguria','Tarrania','Arvia','Cyrene','Ambria','Solenne','Elyra','Myrion','Altara','Orvanna','Ravia','Selene','Cerelia','Tavira','Noria','Vallia','Lyria','Coralia','Iveria','Eldria','Melora','Astra','Tirena','Mirelia','Arcadia','Avelia','Ostra','Varen','Lorentia','Alvia','Viridia','Nerion'];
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
function state(id,o,r){return {id,name:id?NAME[(id-1)%NAME.length]+(id>NAME.length?' '+Math.ceil(id/NAME.length):''):o.name,color:id?PALETTE[(id-1)%PALETTE.length]:o.color,title:id?['Rey','Emir','Presidente','Soberano','Sultán'][id%5]:o.title,ruler:id?RULERS[id%RULERS.length]:o.ruler,reign:0,history:[],era:o.era,tech:0,treasury:3400,force:9000,pop:0,demography:1,crisisUntil:0,stability:82,integration:100,tax:22,investment:25,autonomy:25,research:20,resources:{food:440,wood:300,ore:240,energy:160},debt:0,area:0,oldArea:0,cx:0,cy:0,capital:-1,alive:true,front:[],orders:[],next:1+r()*3,nextBuild:8+r()*10,nextDip:12+r()*20,personality:['Pragmático','Mercantil','Federal','Expansionista','Industrial'][id%5],counts:{},stats:{},auto:false}}
export function createGame(options={}){
 const o={...defaultOptions,...options};o.bots=clamp(Math.round(Number(o.bots)||40),4,100);o.era=clamp(Math.round(Number(o.era)||0),0,6);o.map=MAPS[o.map]?o.map:'med';o.name=String(o.name||defaultOptions.name).trim().slice(0,30)||'Magnvs';o.ruler=String(o.ruler||'Yusuf').trim().slice(0,25);o.title=String(o.title||'Sultán').slice(0,20);if(!/^#[0-9a-f]{6}$/i.test(o.color))o.color=defaultOptions.color;
 const seed=options.seed??Math.floor(Math.random()*2**31),r=rng(seed),m=MAPS[o.map],w=m.w,h=m.h,owner=new Int16Array(w*h).fill(-2),land=new Int32Array(m.land);let k=0;
 for(let j=0;j<m.runs.length;j+=2){for(let i=m.runs[j],end=i+m.runs[j+1];i<end;i++){owner[i]=-1;land[k++]=i}}
 const g={version:VERSION,seed,o,w,h,land,owner,nations:[],buildings:[],nextBuilding:1,nextOrder:1,relations:{},pacts:[],loans:[],events:[],time:0,lastScan:0,nextCrisis:75,started:false,finished:false,victor:false,versionPaint:0,marketTrail:[],resourcePrice:{food:2,wood:4,ore:6,energy:5}};
 for(let i=0;i<=o.bots;i++)g.nations.push(state(i,o,r));
 const starts=[];for(let i=1;i<=o.bots;i++){
  let best=-1,score=-1;
  for(let n=0;n<100;n++){let p=land[Math.floor(r()*land.length)];if(owner[p]!==-1)continue;let d=starts.length?Math.min(...starts.map(q=>distance(g,p,q))):r()*100000;if(d>score&&neighbors(g,p).filter(q=>owner[q]>=-1).length>=3){score=d;best=p}}
  if(best<0)best=land.find(p=>owner[p]===-1);if(best===undefined)break;starts.push(best);found(g,i,best);
 }
 scan(g);g.nations[0].area=0;return g;
}
function addBuilding(g,n,type,pos,name){const b={id:g.nextBuilding++,type,pos,owner:n,level:1,name:name||BUILDINGS[type]?.name||'Capital',capital:type==='capital',age:g.time};g.buildings.push(b);return b}
function found(g,id,pos){const n=g.nations[id];if(!isLand(g,pos)||g.owner[pos]!==-1)return false;const [px,py]=xy(g,pos),radius=6;
 // Flood from the capital rather than claiming disconnected islands.
 const stack=[pos],seen=new Set([pos]);while(stack.length){let i=stack.pop();if(g.owner[i]!==-1||distance(g,pos,i)>radius*radius)continue;g.owner[i]=id;for(let j of neighbors(g,i))if(!seen.has(j)&&g.owner[j]===-1){seen.add(j);stack.push(j)}}
 n.capital=pos;addBuilding(g,id,'capital',pos,id===0?'Capital':n.name);n.force=6500;n.reign=g.time;return true;
}
export function begin(g,pos){if(g.started||!found(g,0,pos))return false;g.started=true;scan(g);g.nations[0].force=g.nations[0].stats.cap*.8;event(g,g.nations[0].name+' ha sido fundado.','good');return true}
function key(a,b){return a<b?a+':'+b:b+':'+a}
export function relation(g,a,b){if(a===b)return 100;return g.relations[key(a,b)]??(48+((a*17+b*17+g.seed)%15))}
function setRel(g,a,b,value){if(a!==b)g.relations[key(a,b)]=clamp(value,0,100)}
export function treaty(g,a,b){return g.pacts.find(p=>(p.a===a&&p.b===b)||(p.a===b&&p.b===a))}
function ownedCounts(g){for(const n of g.nations){n.area=0;n.sumX=0;n.sumY=0;n.front=[];n.counts={};n.portList=[];n.cityList=[]}
 for(let k=0;k<g.land.length;k++){let i=g.land[k],a=g.owner[i];if(a<0)continue;const n=g.nations[a];let x=i%g.w;n.area++;n.sumX+=x;n.sumY+=Math.floor(i/g.w);if((x>0&&g.owner[i-1]>=-1&&g.owner[i-1]!==a)||(x<g.w-1&&g.owner[i+1]>=-1&&g.owner[i+1]!==a)||(i>=g.w&&g.owner[i-g.w]>=-1&&g.owner[i-g.w]!==a)||(i<g.owner.length-g.w&&g.owner[i+g.w]>=-1&&g.owner[i+g.w]!==a))n.front.push(i)}
 for(const b of g.buildings){const owner=g.owner[b.pos];if(owner>=0)b.owner=owner;else{b.owner=-1;continue;}const n=g.nations[owner];n.counts[b.type]=(n.counts[b.type]||0)+b.level;if(b.type==='port')n.portList.push(b);if(b.type==='city'||b.type==='capital')n.cityList.push(b)}
}
export function scan(g){
 ownedCounts(g);
 for(const n of g.nations){const a=n.area,c=n.counts,capital=c.capital||0,city=c.city||0,admin=c.admin||0,farms=c.farm||0,ports=c.port||0,markets=c.market||0,industry=c.factory||0,roads=(c.road||0)+(c.rail||0),school=(c.academy||0)+(c.research||0),hospital=c.hospital||0,fort=c.fort||0;
  n.cx=a?n.sumX/a:0;n.cy=a?n.sumY/a:0;
  if(n.capital>=0&&g.owner[n.capital]!==n.id)n.capital=n.cityList[0]?.pos??n.front[0]??-1;if(!a&&g.started){n.alive=false;n.orders=[]}
  const pop=(a*380+capital*14000+city*19000+hospital*2700)*(n.demography??1),cap=Math.min(pop*.115,2200+Math.sqrt(a)*525+city*500+fort*250),govCap=1450+capital*800+admin*1800+school*170+city*220,load=a*(1+(100-n.integration)*.004),pressure=a?load/govCap:0;
  let links=0;for(const p of g.pacts)if(p.trade&&(p.a===n.id||p.b===n.id)){const ally=g.nations[p.a===n.id?p.b:p.a];if(ally?.alive)links++}
  const foodNeed=a*.025+city*5+capital*4,foodProduction=a*.026+farms*30+(c.granary||0)*6,foodRatio=foodNeed?foodProduction/foodNeed:1;
  const base=(a*.092+capital*25+city*17+markets*14+industry*28+ports*7+roads*3)*(1+n.era*.08);
  const crisis=n.crisisUntil>g.time?.65:1;
  const taxes=base*crisis*clamp(n.tax/22,.45,1.8)*clamp(.45+n.stability*.0055,.45,1)*(.76+n.integration*.0024),trade=(ports*10+links*(3+ports*1.6)+markets*3)*crisis;
  const income=taxes+trade,essential=a*.025+capital*3+city*4+admin*4+industry*5+farms*1+fort*2+ports*2+n.force*.00045+clamp(pressure-1,0,2)*a*.012;
  const discretionary=base*(n.investment*.006+n.research*.003),normalCost=essential+discretionary;
  // At low liquidity, defer public projects and temporarily reduce services. The
  // remaining surplus repays the treasury; no negative balance or infinite trap.
  n.austerity=!!(a&&normalCost>income&&(n.treasury<250||(n.austerity&&n.treasury<700)));
  const cost=n.austerity?Math.min(normalCost,income*.82):normalCost;
  const foodStress=clamp(1-foodRatio,0,1)*clamp(1-n.resources.food/Math.max(1,foodNeed*8),0,1);
  const reserveRate=(85+Math.sqrt(a)*12)*clamp(n.stability/80,.32,1.2)/(1+clamp(pressure-1,0,4)*.36)*(1-foodStress*.55)*(n.austerity?.68:1);
  n.pop=pop;n.debt=g.loans.filter(l=>l.to===n.id).reduce((s,l)=>s+l.left,0);n.stats={pop,cap,govCap,load,pressure,foodNeed,foodProduction,foodRatio,taxes,trade,income,cost,normalCost,net:income-cost,reserveRate,city:city+capital,links,school,hospital,fort,ports,score:a+city*100+markets*35+n.era*100+n.stability*3,wood:a*.008+roads*.7,ore:a*.003+(c.mine||0)*8,energy:a*.002+(c.power||0)*14};
  if(n.oldArea&&a>n.oldArea)n.integration=clamp((n.integration*n.oldArea+(a-n.oldArea)*35)/a,0,100);n.oldArea=a;
 }
 g.lastScan=g.time;g.versionPaint++;
}
export function quoteBuilding(g,id,type,pos){
 const n=g.nations[id],b=BUILDINGS[type];if(!b||!n||g.owner[pos]!==id)return {ok:false,why:'Construye dentro de tu territorio.'};if(n.era<b.era)return {ok:false,why:'Disponible en la era '+ERAS[b.era]+'.'};if(b.coast&&!coast(g,pos)&&!neighbors(g,pos).some(j=>coast(g,j)))return {ok:false,why:'El puerto necesita costa.'};
 if(g.buildings.some(x=>distance(g,pos,x.pos)<16))return {ok:false,why:'Demasiado cerca de otra construcción.'};
 const cost=Math.round(b.cost*(1+(n.counts[type]||0)*.055));if(n.treasury<cost)return {ok:false,why:'Tesoro insuficiente.',cost};if(g.o.complexity==='Experta'&&(n.resources.wood<(b.wood||0)||n.resources.ore<(b.ore||0)))return {ok:false,why:'Faltan materiales.',cost};return {ok:true,cost}
}
export function build(g,id,type,pos,name){const q=quoteBuilding(g,id,type,pos);if(!q.ok)return q;const n=g.nations[id],b=BUILDINGS[type];n.treasury-=q.cost;if(g.o.complexity==='Experta'){n.resources.wood-=b.wood||0;n.resources.ore-=b.ore||0}const nameFinal=String(name|| (type==='city'?'Ciudad '+((n.counts.city||0)+1):b.name)).slice(0,28);const x=addBuilding(g,id,type,pos,nameFinal);if(id===0){event(g,x.name+' construida.','good');scan(g)}else{n.counts[type]=(n.counts[type]||0)+1;g.versionPaint++}return {ok:true,building:x}}
export function improve(g,id,bid){const b=g.buildings.find(b=>b.id===bid),n=g.nations[id];if(!b||b.owner!==id||g.owner[b.pos]!==id)return {ok:false,why:'Construcción no disponible.'};if(b.level>=8)return {ok:false,why:'Nivel máximo.'};const price=Math.round((BUILDINGS[b.type]?.cost||950)*(.7+b.level*.65));if(n.treasury<price)return {ok:false,why:'Tesoro insuficiente.'};n.treasury-=price;b.level++;scan(g);if(id===0)event(g,b.name+' · nivel '+b.level,'good');return {ok:true}}
export function rename(g,id,bid,name){const b=g.buildings.find(x=>x.id===bid);if(!b||b.owner!==id)return false;b.name=String(name).trim().slice(0,28)||b.name;return true}
function canTake(g,id,target,other){return other>=-1&&other!==id&&(target===-1?other===-1:other===target)&&!(other>=0&&treaty(g,id,other)?.peace)}
// Reserve allocations are independent and remain bounded by the state's available pool.
export const committed=n=>(n.orders||[]).reduce((sum,o)=>sum+o.budget,0);
export const available=n=>Math.max(0,n.force-committed(n));
export const protectedReserve=n=>Math.max(60,Math.min(1800,(n.stats.cap||0)*.045));
export function allocation(n,share=.4){const free=available(n);return Math.max(0,Math.floor(Math.min(free*clamp(share,.08,.8),free-protectedReserve(n))))}
function adjacent(g,id,p){return neighbors(g,p).some(j=>g.owner[j]===id)}
function frontier(g,n,target,pos,limit=220){
 const out=[],seen=new Set();for(const i of n.front){if(g.owner[i]!==n.id)continue;for(const j of neighbors(g,i)){if(!seen.has(j)&&canTake(g,n.id,target,g.owner[j])){seen.add(j);out.push(j)}}}
 // New cells may not yet be included in the periodic global scan.
 for(const o of n.orders||[])for(const i of o.recent||[]){if(g.owner[i]!==n.id)continue;for(const j of neighbors(g,i))if(!seen.has(j)&&canTake(g,n.id,target,g.owner[j])){seen.add(j);out.push(j)}}
 out.sort((a,b)=>distance(g,pos,a)-distance(g,pos,b));
 return out.slice(0,limit);
}
function aim(g,o,anchor){
 o.anchor=anchor;const [ax,ay]=xy(g,anchor),[tx,ty]=xy(g,o.pos),dx=tx-ax,dy=ty-ay,d=Math.hypot(dx,dy),reach=clamp(Math.sqrt(o.budget/8)*.72,5,34);
 o.cx=ax+dx*Math.min(1,reach/Math.max(1,d));o.cy=ay+dy*Math.min(1,reach/Math.max(1,d));
}
function priority(g,n,o,p){const x=p%g.w,y=Math.floor(p/g.w);let support=0;if(x&&g.owner[p-1]===n.id)support++;if(x<g.w-1&&g.owner[p+1]===n.id)support++;if(y&&g.owner[p-g.w]===n.id)support++;if(y<g.h-1&&g.owner[p+g.w]===n.id)support++;
 return (x-o.cx)**2+(y-o.cy)**2+distance(g,o.anchor,p)*.25-support*11;
}
function sortQueue(g,n,o){const scored=o.queue.map(p=>[p,priority(g,n,o,p)]);scored.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);o.queue=scored.map(a=>a[0])}
function trimAllocations(n){
 const total=committed(n),max=Math.max(0,n.force-protectedReserve(n));if(total>max&&total>0)for(const o of n.orders)o.budget*=max/total;
}
export function issueOrder(g,id,pos,share=.4){
 const n=g.nations[id];if(!g.started||g.finished||!n?.alive||!isLand(g,pos))return {ok:false,why:'Selecciona terreno.'};
 const target=g.owner[pos];if(target===id)return {ok:false,why:'Es tu territorio.'};if(target>=0&&treaty(g,id,target)?.peace)return {ok:false,why:'Hay un pacto de no disputa.'};
 n.orders??=[];trimAllocations(n);
 const free=available(n);let budget=allocation(n,share);
 if(budget<24)return {ok:false,why:'Reserva insuficiente. Se recupera a '+Math.round(n.stats.reserveRate||0)+'/s.'};
 if(target>=0&&n.treasury<20)return {ok:false,why:'Tesoro insuficiente para disputar territorio. El avance neutral sigue disponible.'};
 const existing=n.orders.find(o=>o.target===target&&distance(g,o.pos,pos)<15*15);
 if(existing){existing.budget+=budget;existing.original+=budget;existing.pos=pos;existing.start=g.time;aim(g,existing,existing.queue[0]??existing.anchor??pos);sortQueue(g,n,existing);return {ok:true,reinforced:true,order:existing}}
 if(n.orders.length>=(id===0?4:2))return {ok:false,why:'Cuatro avances simultáneos como máximo. Cancela uno o deja que termine.'};
 let queue=frontier(g,n,target,pos);let sea=false;
 if((!queue.length||distance(g,pos,queue[0])>85*85)&&target===-1&&n.portList?.length&&coast(g,pos)&&free-protectedReserve(n)>=900&&n.treasury>=160){sea=true;queue=[pos]}
 if(!queue.length)return {ok:false,why:'Sin frontera compartida. Los puertos permiten incorporar costas neutrales.'};
 if(sea){n.force-=700;n.treasury-=150;g.owner[pos]=id;n.area++;queue=neighbors(g,pos).filter(j=>g.owner[j]===-1);budget=allocation(n,share);g.versionPaint++;event(g,n.name+' conecta una costa neutral.','info')}
 if(budget<24||!queue.length){if(sea){n.lastOrder={time:g.time,captured:1,why:'Conexión costera realizada'};return {ok:true,coastal:true}}return {ok:false,why:'Reserva restante insuficiente.'}}
 const o={id:g.nextOrder++,target,pos,budget,original:budget,queue,seen:new Set(queue),recent:[],captured:0,progress:.9,start:g.time};
 aim(g,o,queue[0]);sortQueue(g,n,o);n.orders.push(o);if(target>=0)setRel(g,id,target,relation(g,id,target)-10);
 return {ok:true,order:o}
}
function endOrder(g,n,o,why){if(n.id===0)n.lastOrder={time:g.time,captured:o.captured,why};if(n.id!==0||n.auto){const delay=o.target<0?1.5:g.o.difficulty==='Difícil'?4:g.o.difficulty==='Fácil'?12:8;n.next=Math.max(n.next,g.time+delay)}return false}
export function stopOrder(g,id,orderId){const n=g.nations[id];for(const o of n.orders)if(orderId===undefined||o.id===orderId)endOrder(g,n,o,'Cancelado · reserva liberada');n.orders=orderId===undefined?[]:n.orders.filter(o=>o.id!==orderId)}
function pulse(g,n,o,dt,weight){
 if(o.target>=0&&treaty(g,n.id,o.target)?.peace)return endOrder(g,n,o,'Pacto acordado');
 if(o.anchor===undefined){aim(g,o,o.queue[0]??o.pos);o.recent=[]}
 let rate=(72+Math.sqrt(n.area)*2.5)*clamp(n.stability/75,.45,1.12)/(1+clamp(n.stats.pressure-1,0,4)*.32);
 if(o.target>=0)rate*=.55;
 o.progress+=dt*clamp(rate,22,165)*weight;let steps=Math.floor(o.progress);o.progress-=steps;
 let made=0,attempt=0,sorted=false;
 while(steps>0&&attempt++<steps*6+150){
  if(!o.queue.length){o.queue=frontier(g,n,o.target,o.pos,120);o.seen=new Set(o.queue);if(!o.queue.length)break;aim(g,o,o.queue[0]);sorted=false;}
  if(!sorted||made%3===0){sortQueue(g,n,o);sorted=true}
  const p=o.queue.shift(),other=g.owner[p];o.seen.delete(p);
  if(!canTake(g,n.id,o.target,other)||!adjacent(g,n.id,p))continue;
  const defender=other>=0?g.nations[other]:null,cost=other<0?8:clamp(21+(defender.force/Math.max(1,defender.area))*1.55+defender.stats.fort*.85,21,85);
  const cash=other<0?0:1.55;
  if(o.budget<cost||n.force<cost){return endOrder(g,n,o,'Asignación completada')}
  if(n.treasury<cash)return endOrder(g,n,o,'Tesoro insuficiente en la disputa');
  n.force-=cost;n.treasury-=cash;o.budget-=cost;g.owner[p]=n.id;n.area++;if(defender){defender.area=Math.max(0,defender.area-1);defender.force=Math.max(0,defender.force-cost*.35);trimAllocations(defender)}
  o.captured++;made++;steps--;g.versionPaint++;
  o.recent.push(p);if(o.recent.length>220)o.recent.shift();
  for(const j of neighbors(g,p))if(canTake(g,n.id,o.target,g.owner[j])&&!o.seen.has(j)){o.seen.add(j);o.queue.push(j)}
 }
 if(o.budget<8)return endOrder(g,n,o,'Asignación completada');
 if(!o.queue.length)return endOrder(g,n,o,'Frontera completada');
 if(g.time-o.start>60)return endOrder(g,n,o,'Orden completada');
 return true;
}
export function balanceBudget(g,id){const n=g.nations[id];n.tax=28;n.investment=15;n.research=10;n.autonomy=Math.max(n.autonomy,40);scan(g);return n.stats.net}
export function diplomacy(g,a,b,action,amount=600){
 if(!g.o.diplomacy||a===b||!g.nations[b]?.alive||!g.nations[a]?.alive||!g.nations[a].area||!g.nations[b].area)return {ok:false,msg:'Relación no disponible.'};
 const n=g.nations[a],m=g.nations[b],rel=relation(g,a,b);let p=treaty(g,a,b);
 if(action==='gift'){if(n.treasury<150)return {ok:false,msg:'No tienes suficiente oro.'};n.treasury-=150;m.treasury+=150;setRel(g,a,b,rel+12);return {ok:true,msg:'Agradecemos vuestro gesto. (+12 confianza)'}}
 if(action==='trade'||action==='peace'){if(p?.[action]){p[action]=false;setRel(g,a,b,rel-6);return {ok:true,msg:'El acuerdo queda cancelado.'}}
 const min=action==='trade'?50:58;if(rel<min)return {ok:false,msg:'No existe todavía suficiente confianza. ('+min+' necesarios)'};if(!p){p={a,b,trade:false,peace:false};g.pacts.push(p)}p[action]=true;setRel(g,a,b,rel+5);if(action==='peace'){n.orders=n.orders.filter(o=>o.target!==b);m.orders=m.orders.filter(o=>o.target!==a)}return {ok:true,msg:action==='trade'?'Aceptamos el tratado comercial.':'Aceptamos el pacto de no disputa.'}}
 if(action==='borrow'){amount=clamp(Math.round(amount/100)*100,100,5000);if(rel<60||m.treasury<amount*1.5||n.debt+amount>Math.max(800,n.stats.income*90))return {ok:false,msg:'No podemos conceder esa cantidad ahora: confianza, liquidez o solvencia insuficiente.'};m.treasury-=amount;n.treasury+=amount;g.loans.push({from:b,to:a,left:amount,initial:amount,due:g.time+95});n.debt+=amount;return {ok:true,msg:'Concedemos '+amount+' de oro sin interés. Vence en 95 s.'}}
 if(action==='repay'){let l=g.loans.find(l=>l.to===a&&l.from===b);if(!l)return {ok:false,msg:'No hay financiación pendiente.'};let pay=Math.min(l.left,n.treasury,amount);if(pay<1)return {ok:false,msg:'Tesoro insuficiente.'};n.treasury-=pay;m.treasury+=pay;l.left-=pay;n.debt-=pay;if(l.left<.01){g.loans=g.loans.filter(x=>x!==l);setRel(g,a,b,rel+8)}return {ok:true,msg:'Reembolso recibido: '+Math.round(pay)+' de oro.'}}
 return {ok:false,msg:'Propuesta no reconocida.'}
}
export function converse(g,a,b,message){let s=String(message).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const amount=Number(s.match(/\d+/)?.[0]||600);if(/reembol|devol|pagar/.test(s))return diplomacy(g,a,b,'repay',amount);if(/prestamo|credito|financia/.test(s))return diplomacy(g,a,b,'borrow',amount);if(/comerc|mercado|export|import/.test(s))return diplomacy(g,a,b,'trade');if(/paz|neutral|pacto|tregua/.test(s))return diplomacy(g,a,b,'peace');if(/regalo|donacion|regal|ayuda/.test(s))return diplomacy(g,a,b,'gift');return {ok:false,msg:'Podemos hablar de comercio, pactos, financiación o reembolsos. ¿Qué proponéis?'}}
export function market(g,id,resource,amount,action){if(!g.o.market||!g.started||g.finished||!g.nations[id]?.alive||!Object.hasOwn(g.resourcePrice,resource))return {ok:false,msg:'Mercado no disponible.'};const n=g.nations[id];amount=clamp(Number(amount)||50,1,1000);let price=g.resourcePrice[resource];if(action==='buy'){let cost=amount*price;if(n.treasury<cost)return {ok:false,msg:'Tesoro insuficiente.'};n.treasury-=cost;n.resources[resource]+=amount;g.resourcePrice[resource]=clamp(price+amount*.001,1,20);return {ok:true,msg:'Compraste '+amount+' unidades.'}}if(action==='sell'){if(n.resources[resource]<amount)return {ok:false,msg:'Reserva insuficiente.'};n.resources[resource]-=amount;n.treasury+=amount*price*.92;g.resourcePrice[resource]=clamp(price-amount*.001,1,20);return {ok:true,msg:'Vendiste '+amount+' unidades.'}}return {ok:false,msg:'Operación desconocida.'}}
function randomPosition(g,n,r,coastal=false){for(let tries=0;tries<120;tries++){let p;if(n.front.length&&r()<.55){let q=n.front[Math.floor(r()*n.front.length)],x=clamp(q%g.w+Math.round((r()-.5)*20),0,g.w-1),y=clamp(Math.floor(q/g.w)+(Math.round((r()-.5)*20)),0,g.h-1);p=y*g.w+x}else{let x=clamp(Math.round(n.cx+(r()-.5)*Math.sqrt(n.area)*2),0,g.w-1),y=clamp(Math.round(n.cy+(r()-.5)*Math.sqrt(n.area)*2),0,g.h-1);p=y*g.w+x}
 if(g.owner[p]===n.id&&(!coastal||coast(g,p))&&!g.buildings.some(b=>distance(g,p,b.pos)<16))return p}return -1}
function bot(g,n,r){
 if(!n.alive||!n.area)return;const s=n.stats,hard=g.o.difficulty==='Difícil'?1.2:g.o.difficulty==='Fácil'?.72:1;
 if(n.treasury<550||s.net<0){n.tax=clamp(n.tax+1,22,32);n.investment=clamp(n.investment-1,12,30);n.research=clamp(n.research-1,10,20)}else if(s.pressure>1||n.stability<64){n.tax=clamp(n.tax-1,18,30);n.investment=clamp(n.investment+1,20,40);n.autonomy=clamp(n.autonomy+1,15,55)}
 if(g.time>=n.nextBuild){n.nextBuild=g.time+5+r()*9/hard;let type=s.pressure>.85?'admin':s.foodRatio<1.02?'farm':n.personality==='Mercantil'&&r()<.45?'port':n.era>0&&r()<.15?'academy':r()<.25?'city':'market';
  if(s.pressure<.85&&s.foodRatio>=1.02&&!n.counts.port&&r()<.22)type='port';if(n.era>=3&&n.personality==='Industrial'&&r()<.3)type='factory';const p=randomPosition(g,n,r,type==='port');if(p>=0)build(g,n.id,type,p);}
 if(g.o.diplomacy&&g.time>=n.nextDip){n.nextDip=g.time+12+r()*22;let other=-1;for(let tries=0;tries<25&&n.front.length;tries++){const q=n.front[Math.floor(r()*n.front.length)];other=neighbors(g,q).map(j=>g.owner[j]).find(a=>a>=0&&a!==n.id)??-1;if(other>=0)break}if(other>=0){let rel=relation(g,n.id,other);if(rel<61&&n.treasury>900&&r()<.4)diplomacy(g,n.id,other,'gift');else if(rel>=50&&!treaty(g,n.id,other)?.trade)diplomacy(g,n.id,other,'trade');else if(rel>=58&&g.nations[other].area>n.area*1.6&&!treaty(g,n.id,other)?.peace)diplomacy(g,n.id,other,'peace');else if(n.treasury<350&&rel>=60)diplomacy(g,n.id,other,'borrow',300)}}
 if(n.orders.length>=1||g.time<n.next||available(n)<s.cap*.2||s.pressure>2.6||n.stability<40)return;n.next=g.time+1.6+r()*3/hard;
 let choices=[];for(let t=0;t<Math.min(n.front.length,72);t++){const i=n.front[Math.floor(r()*n.front.length)];for(const j of neighbors(g,i)){const a=g.owner[j];if(a< -1||a===n.id||a>=0&&treaty(g,n.id,a)?.peace)continue;let score=a===-1?60:25+clamp((n.area/(g.nations[a].area+100))*7,0,22)-relation(g,n.id,a)*.18;if(a>=0){const other=g.nations[a],rel=relation(g,n.id,a);if(g.time<15||available(n)<s.cap*.34||n.treasury<150||rel>=76||other.force>n.force*2.1&&n.personality!=='Expansionista')continue;score+=(n.personality==='Expansionista'?8:n.personality==='Mercantil'?-10:0);if(other.stats?.pressure>1.5)score+=4;if(rel>=65)score-=20}choices.push([score+r()*25,j])}}
 choices.sort((a,b)=>b[0]-a[0]);const initiative=choices.length&&g.owner[choices[0][1]]>=0?(n.personality==='Expansionista'?.62:.35):.83;if(choices.length&&r()<Math.min(.95,initiative*hard))issueOrder(g,n.id,choices[0][1],clamp(.24+r()*.24*hard,.18,.6))
}
function fragment(g,n,r){if(!g.o.unrest||n.stability>29||n.area<450||r()>.035)return;const pos=n.front[Math.floor(r()*n.front.length)];if(pos===undefined||distance(g,pos,n.capital)<40)return;const max=Math.min(1000,Math.floor(n.area*.065)),queue=[pos],seen=new Set([pos]);let removed=0;while(queue.length&&removed<max){let p=queue.shift();if(g.owner[p]!==n.id||distance(g,p,n.capital)<30)continue;g.owner[p]=-1;removed++;for(const j of neighbors(g,p))if(g.owner[j]===n.id&&!seen.has(j)){seen.add(j);queue.push(j)}}if(removed>0){n.stability=clamp(n.stability+5,0,100);n.area-=removed;g.versionPaint++;if(n.id===0)event(g,'Una región se ha separado de tu Estado.','warn')}}
export function tick(g,dt=.2){
 if(!g.started||g.finished)return;g.time+=dt;const r=rng((g.seed+Math.round(g.time*1000))>>>0);
 if(g.time-g.lastScan>=.65){
  scan(g);
  for(const n of g.nations){if(!n.alive||!n.area)continue;const s=n.stats;
   const stress=clamp(s.pressure-.90,0,3.8),foodStress=clamp(1-s.foodRatio,0,1)*clamp(1-n.resources.food/Math.max(1,s.foodNeed*8),0,1),target=clamp(86+(n.integration-75)*.20+(n.investment-20)*.32+n.autonomy*.16-(n.tax-22)*.75-stress*16-foodStress*26+s.hospital*1.5-(n.austerity?12:0),12,100);
   n.stability=clamp(n.stability+(target-n.stability)*.025,0,100);n.demography=clamp((n.demography??1)+.00085*(clamp(s.foodRatio,.25,1.3)-.82+(n.stability-65)*.012+s.hospital*.045),.6,1.8);n.integration=clamp(n.integration+(.16+n.investment*.009+n.autonomy*.005-stress*.095),0,100);fragment(g,n,r);
  }
  g.lastScan=g.time;
 }
 if(g.o.crises&&g.time>=(g.nextCrisis??75)){g.nextCrisis=g.time+85+r()*70;const active=g.nations.filter(n=>n.alive&&n.area);if(active.length){const n=active[r()<.3?0:Math.floor(r()*active.length)];n.crisisUntil=g.time+25+r()*15;if(n.id===0)event(g,'Crisis económica: disminuyen temporalmente los ingresos.','warn')}}
 for(const n of g.nations){if(!n.alive||!n.area)continue;const s=n.stats;
  n.treasury=Math.max(0,n.treasury+s.net*dt);n.force=clamp(n.force+s.reserveRate*dt,0,s.cap);
  n.resources.food=clamp(n.resources.food+(s.foodProduction-s.foodNeed)*dt*.12,0,100000);n.resources.wood=clamp(n.resources.wood+s.wood*dt*.22,0,100000);n.resources.ore=clamp(n.resources.ore+s.ore*dt*.15,0,100000);n.resources.energy=clamp(n.resources.energy+s.energy*dt*.12,0,100000);
  if(g.o.technology&&n.era<6){const factor=g.o.duration==='Rápida'?1.8:g.o.duration==='Extendida'?.45:1;const requirement=95+n.era*25;n.tech+=dt*factor*(n.austerity?.55:1)*(.42+n.research*.024+s.school*.07+Math.sqrt(n.area)*.005);if(n.tech>=requirement){n.era++;n.tech=0;if(n.id===0)event(g,'Nueva era: '+ERAS[n.era]+'.','good')}}
  if(g.o.succession&&g.time-n.reign>(g.o.duration==='Rápida'?180:360)){n.history.unshift({ruler:n.ruler,title:n.title,from:n.reign,to:g.time});n.ruler=RULERS[(n.id+n.history.length*3)%RULERS.length]+' '+['I','II','III','IV','V'][n.history.length%5];n.reign=g.time;if(n.id===0)event(g,'Sucesión: '+n.title+' '+n.ruler+'.','good')}
  trimAllocations(n);const allocated=committed(n);n.orders=n.orders.filter(o=>pulse(g,n,o,dt,allocated?o.budget/allocated:1));if((n.id!==0||n.auto)&&n.next<=g.time)bot(g,n,r);
 }
 for(const l of g.loans){if(g.time>=l.due){let n=g.nations[l.to],m=g.nations[l.from],pay=Math.min(n.treasury,l.left,Math.max(1,l.initial/28)*dt);n.treasury-=pay;m.treasury+=pay;l.left-=pay;if(pay===0)setRel(g,l.from,l.to,relation(g,l.from,l.to)-dt*.2)}}g.loans=g.loans.filter(l=>l.left>.01);
 if(!g.nations[0].alive&&g.nations[0].area===0){g.finished=true;event(g,'Tu Estado ha perdido su territorio.','warn')}
 if(!g.victor&&g.o.victory!=='Libre'&&((g.o.victory==='Dominio'&&g.nations[0].area/g.land.length>=.65)||(g.o.victory==='Prosperidad'&&g.nations[0].treasury>=100000&&g.nations[0].stability>=85&&g.nations[0].stats.city>=10))){g.victor=true;event(g,'¡Objetivo cumplido!','good');if(!g.o.continueVictory)g.finished=true}
}
export function serialize(g){return JSON.stringify({...g,land:undefined,owner:Array.from(g.owner),nations:g.nations.map(n=>({...n,front:undefined,orders:n.orders.map(o=>({...o,seen:[...o.seen]})),order:undefined}))})}
export function deserialize(data){const x=typeof data==='string'?JSON.parse(data):data;if(x.version!==VERSION)throw Error('Versión antigua');const m=MAPS[x.o.map];x.owner=Int16Array.from(x.owner);x.land=new Int32Array(m.land);let j=0;for(let i=0;i<x.owner.length;i++)if(x.owner[i]>=-1)x.land[j++]=i;x.nextOrder??=1;for(const n of x.nations){n.orders??=n.order?[{...n.order,id:x.nextOrder++}]:[];for(const o of n.orders)o.seen=new Set(o.seen||o.queue);delete n.order;n.front=[];trimAllocations(n)}scan(x);return x}

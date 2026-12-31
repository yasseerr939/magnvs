import {BUILD_KEYS,BUILD_LABELS,shortcut} from './controls.js?v=0.6.1';
import {attachIcons} from './icons.js?v=0.6.0';
import {MAPS} from './maps.js?v=0.6.0';
import {geometry,bounded,anchorZoom,focus,pinchCamera,dragCamera,crossedThreshold,wheelFactor,MIN_ZOOM,MAX_ZOOM} from './camera.js?v=0.6.0';
import {citiesGeography,seaLabels} from './geography.js?v=0.6.0';
import {VERSION,ERAS,BUILDINGS,REFORMS,reformLevel,quoteReform,startReform,respondTreaty,defaultOptions,createGame,begin,scan,tick,issueOrder,issueVoyage,quoteVoyage,stopOrder,available,committed,allocation,balanceBudget,build,quoteBuilding,improve,rename,coast,relation,treaty,diplomacy,converse,market,serialize,deserialize,clamp,event} from './engine.js?v=0.7.0';
const wholeFmt=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0}),shortFmt=new Intl.NumberFormat('es-ES',{notation:'compact',maximumFractionDigits:1});
const $=id=>document.getElementById(id),fmt=n=>(Math.abs(n)>=10000?shortFmt:wholeFmt).format(n),signed=n=>(n<0?'−':'+')+fmt(Math.abs(n)),pct=n=>Math.round(n)+'%',clock=n=>{const t=Math.max(0,Math.floor(n)),pad=v=>String(v).padStart(2,'0');return (t>=3600?pad(Math.floor(t/3600))+':':'')+pad(Math.floor(t/60)%60)+':'+pad(t%60)};
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let g=createGame({...defaultOptions,bots:12,scale:1}),paused=true,speed=1,selectedMap=Object.hasOwn(MAPS,new URLSearchParams(location.search).get('map'))?new URLSearchParams(location.search).get('map'):'med',sustain=false,share=.4,tool='expand',buildType='',buildAt=-1,selectedBuilding=-1,panel='',other=-1,layer='Político',hover=-1,messages={},trader='food',tradeAmount=50,loanAmount=600,zoom=1,panX=0,panY=0,lastPaint=-1,toastTimer,drag=null,lastScroll=0,autosaveAt=0,menuWasPaused=true,setupWasPaused=true,rankCollapsed=true,ordersCollapsed=true,contextPos=-1,contextBuilding=-1,contextNation=-1,cityPage=0;
const canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false}),bitmap=document.createElement('canvas'),bctx=bitmap.getContext('2d',{alpha:false});let view={scale:1,x:0,y:0,w:1,h:1},dpr=1,base=null,image=null,stabilityBands=[];
const storageKey='magnvs-save-v2';
let cameraTarget=null,needsDraw=true,pointers=new Map(),pinch=null,panKeys=new Set(),hoverTimer=0,paintedAt=0;
const mini=$('minimap'),mctx=mini.getContext('2d',{alpha:false});
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function font(n,w='600'){return w+' '+n+'px MagnvsUI, system-ui, sans-serif'}
function hash(x,y){let v=Math.imul(x+137,374761393)+Math.imul(y+619,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295}
function noise(x,y,scale){let a=x/scale,b=y/scale,i=Math.floor(a),j=Math.floor(b);a-=i;b-=j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b}
function terrainBase(){
 bitmap.width=g.w;bitmap.height=g.h;base=new Uint8ClampedArray(g.w*g.h*4);const spec=MAPS[g.o.map],factor=g.o.scale||1;
 for(let y=0;y<g.h;y++){const lat=spec.north+(spec.south-spec.north)*y/g.h,polar=clamp((Math.abs(lat)-65)/16,0,1);for(let x=0;x<g.w;x++){
 const i=y*g.w+x,j=i*4,land=g.owner[i]>=-1,na=noise(x,y,56*factor);
 const edge=(x>0&&(g.owner[i-1]===-2)!==!land)||(x<g.w-1&&(g.owner[i+1]===-2)!==!land)||(y>0&&(g.owner[i-g.w]===-2)!==!land)||(y<g.h-1&&(g.owner[i+g.w]===-2)!==!land);
 if(!land){base[j]=edge?68:40+na*12;base[j+1]=edge?112:81+na*11;base[j+2]=edge?111:84+na*11}
 else{const dryness=clamp((1-Math.abs(Math.abs(lat)-27)/17)*(.64+na*.22),0,1),lush=[181,192,161],sand=[220,198,155],snow=[237,237,221];for(let t=0;t<3;t++){let c=lush[t]*(1-dryness)+sand[t]*dryness;c=c*(1-polar)+snow[t]*polar;base[j+t]=c+(na-.5)*13-(edge?16:0)}}
 base[j+3]=255;
 }}
 image=bctx.createImageData(g.w,g.h);g.paintDirty=new Set();stabilityBands=[];lastPaint=-1;needsDraw=true;cameraTarget=null;paintMap(true)
}
function paintMap(full=false){
 if(!base||base.length!==g.owner.length*4)return;const data=image.data,colors=g.nations.map(n=>rgb(n.color));full=full||lastPaint<0||!g.paintDirty;
 if(layer==='Estabilidad'){const bands=g.nations.map(n=>n.stability>76?2:n.stability>50?1:0);if(bands.some((v,i)=>v!==stabilityBands[i]))full=true;stabilityBands=bands;for(let i=0;i<bands.length;i++)colors[i]=[[177,110,96],[184,164,104],[114,155,123]][bands[i]]}
 if(full)data.set(base);else if(!g.paintDirty.size){lastPaint=g.versionPaint;return}
 const cells=full?g.land:g.paintDirty,tiles=new Map(),tileSize=96,tileCols=Math.ceil(g.w/tileSize);
 for(const i of cells){const x=i%g.w,y=Math.floor(i/g.w),a=g.owner[i],j=i*4;
 if(!full){const key=Math.floor(x/tileSize)+Math.floor(y/tileSize)*tileCols,r=tiles.get(key);if(r){if(x<r[0])r[0]=x;if(y<r[1])r[1]=y;if(x>r[2])r[2]=x;if(y>r[3])r[3]=y}else tiles.set(key,[x,y,x,y])}
 if(a<0){if(!full){data[j]=base[j];data[j+1]=base[j+1];data[j+2]=base[j+2]}continue}let c=colors[a],blend=a===0?.87:.81;
 if(layer==='Recursos'){let q=noise(x+500,y+200,30*(g.o.scale||1)),v=noise(x-100,y+400,12*(g.o.scale||1));c=q>.65?[183,166,106]:v>.65?[139,145,152]:[91,148,104];blend=.65}
 const border=(x>0&&g.owner[i-1]!==a)||(x<g.w-1&&g.owner[i+1]!==a)||(y>0&&g.owner[i-g.w]!==a)||(y<g.h-1&&g.owner[i+g.w]!==a);
 for(let t=0;t<3;t++){let val=base[j+t]*(1-blend)+c[t]*blend;data[j+t]=border?(a===0?[255,218,151][t]:c[t]*.55+[19,23,21][t]):val}}
 if(full)bctx.putImageData(image,0,0);
 else{let area=0;for(const [x,y,x2,y2] of tiles.values())area+=(x2-x+1)*(y2-y+1);if(area>g.owner.length*.55)bctx.putImageData(image,0,0);else for(const [x,y,x2,y2] of tiles.values())bctx.putImageData(image,0,0,x,y,x2-x+1,y2-y+1)}
 g.paintDirty?.clear();lastPaint=g.versionPaint;
}
// Restrained, high-contrast cartographic symbols instead of toy-like buildings.
const sprites={},spriteURLs={};
function sprite(type){if(sprites[type])return sprites[type];const c=document.createElement('canvas');c.width=c.height=24;const p=c.getContext('2d');const r=(x,y,w,h,col='#dce2d7')=>{p.fillStyle=col;p.fillRect(x,y,w,h)};
 const D='#102729',G='#f4bf88',I='#f3eee1',B='#b8e4d8';r(2,2,20,20,D);r(3,3,18,1,'#8fbbad');r(3,20,18,1,'#8fbbad');r(3,4,1,16,'#8fbbad');r(20,4,1,16,'#8fbbad');
 if(type==='capital'){r(6,7,12,11,G);r(7,6,10,2,G);r(10,4,4,3,G);r(8,10,2,5,D);r(11,10,2,8,D);r(14,10,2,5,D)}
 else if(type==='city'){r(6,11,5,7,I);r(12,7,6,11,I);r(7,9,3,2,G);r(13,5,4,2,G);r(14,10,2,2,D);r(8,14,2,4,D)}
 else if(type==='port'){r(11,8,2,9,B);r(9,5,6,4,B);r(10,6,4,2,D);r(6,12,2,4,B);r(16,12,2,4,B);r(7,16,10,2,B);r(10,18,4,1,B)}
 else if(type==='farm'){for(let x=6;x<19;x+=4)r(x,7,2,11,G);r(6,7,12,1,G);r(6,17,12,1,G)}
 else if(type==='market'||type==='granary'){r(6,8,12,3,G);r(7,11,10,7,I);r(8,12,2,6,D);r(12,12,3,6,D);r(6,6,12,2,I)}
 else if(type==='admin'||type==='academy'||type==='research'){r(6,7,12,2,G);r(8,6,8,1,G);r(10,5,4,1,G);for(let x=7;x<18;x+=4)r(x,10,2,6,I);r(6,17,12,2,I)}
 else if(type==='fort'){r(6,8,12,10,I);for(let x=6;x<19;x+=4)r(x,6,2,3,I);r(10,12,4,6,D)}
 else if(type==='hospital'){r(10,6,4,12,I);r(6,10,12,4,I)}
 else if(type==='mine'){r(6,15,12,3,I);r(8,12,8,3,G);r(10,9,4,3,G);r(11,6,2,3,G)}
 else if(type==='road'||type==='rail'){r(6,9,12,2,I);r(6,14,12,2,I);if(type==='rail')for(let x=7;x<18;x+=4)r(x,8,1,9,G)}
 else if(type==='factory'||type==='power'){r(6,12,12,6,I);r(7,9,4,4,G);r(14,6,3,6,G);r(8,14,2,2,D);r(13,14,2,2,D)}
 else if(type==='airport'){r(11,5,2,14,I);r(6,10,12,2,I);r(8,16,8,1,G)}
 else{r(7,7,10,10,I);r(10,10,4,4,D)}sprites[type]=c;return c}
function mapThumbnail(key){let m=MAPS[key],c=document.createElement('canvas');c.width=m.w;c.height=m.h;let x=c.getContext('2d');x.fillStyle='#315c60';x.fillRect(0,0,c.width,c.height);x.fillStyle='#c2c3a3';for(let i=0;i<m.runs.length;i+=2){let pos=m.runs[i],count=m.runs[i+1];while(count>0){let a=pos%m.w,l=Math.min(count,m.w-a);x.fillRect(a,Math.floor(pos/m.w),l,1);pos+=l;count-=l}}return c.toDataURL()}

function resize(){const b=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(b.width*dpr));canvas.height=Math.max(1,Math.round(b.height*dpr));calcView();applyCamera({zoom,panX,panY});needsDraw=true;draw(performance.now())}
function calcView(){view=geometry(canvas.width/dpr,canvas.height/dpr,g.w,g.h,zoom,panX,panY)}
const px=i=>[view.x+(i%g.w+.5)*view.scale,view.y+(Math.floor(i/g.w)+.5)*view.scale];
let structureGame=null,structureCount=0,structureBuckets=new Map(),screenStructures=[];
const bucketSize=96;
function visibleStructures(){if(structureGame!==g){structureGame=g;structureCount=0;structureBuckets=new Map()}
 const cols=Math.ceil(g.w/bucketSize);for(;structureCount<g.buildings.length;structureCount++){const b=g.buildings[structureCount],key=Math.floor(b.pos%g.w/bucketSize)+Math.floor(Math.floor(b.pos/g.w)/bucketSize)*cols;if(!structureBuckets.has(key))structureBuckets.set(key,[]);structureBuckets.get(key).push(b)}
 const {w,h,scale,x,y}=view,minX=clamp(Math.floor((-x-35)/scale/bucketSize),0,cols-1),maxX=clamp(Math.floor((w-x+35)/scale/bucketSize),0,cols-1),minY=clamp(Math.floor((-y-35)/scale/bucketSize),0,Math.ceil(g.h/bucketSize)-1),maxY=clamp(Math.floor((h-y+35)/scale/bucketSize),0,Math.ceil(g.h/bucketSize)-1),candidates=[];
 const step=buildingSize()+3,grid=new Map();for(let by=minY;by<=maxY;by++)for(let bx=minX;bx<=maxX;bx++)for(const b of structureBuckets.get(by*cols+bx)||[]){const own=g.owner[b.pos];if(own<0)continue;const major=['capital','city','port'].includes(b.type);if(!g.started&&b.type!=='capital')continue;if(g.started&&zoom<1.8&&b.type!=='capital'&&(own!==0||!major))continue;
 const [sx,sy]=px(b.pos);if(sx< -24||sy< -24||sx>w+24||sy>h+24)continue;const priority=b.id===selectedBuilding?100:b.type==='capital'?80:b.type==='city'?55:b.type==='port'?48:20,score=priority+(own===0?10:0),key=Math.floor(sx/step)+':'+Math.floor(sy/step);const old=grid.get(key);if(!old||old.score<score)grid.set(key,{b,x:sx,y:sy,score})}
 for(const v of grid.values())candidates.push(v);return candidates;
}
function visibleQueue(o,limit,owner){const result=[];for(const p of o.queue){if(g.owner[p]===owner)result.push(p);if(result.length>=limit)break}return result}
function drawAtlasLabels(){const m=MAPS[g.o.map],{x,y,w,h,scale}=view;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font(clamp(10+zoom*.28,10,14),'700');ctx.fillStyle='#def1e593';ctx.lineWidth=1.5;ctx.strokeStyle='#31555abb';
 for(const [name,lon,lat] of seaLabels[g.o.map]||[]){const tx=x+(lon-m.west)/(m.east-m.west)*g.w*scale,ty=y+(m.north-lat)/(m.north-m.south)*g.h*scale;if(tx<35||tx>w-35||ty<70||ty>h-110)continue;const pos=posAt(tx,ty);if(pos>=0&&g.owner[pos]===-2){ctx.strokeText(name,tx,ty);ctx.fillText(name,tx,ty)}}
}
function draw(now){if(!image||canvas.width<2)return;calcView();const {w,h,scale,x,y}=view;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#31555a';ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=false;if(lastPaint!==g.versionPaint&&(paused||now-paintedAt>=70)){paintMap();paintedAt=now;}ctx.drawImage(bitmap,x,y,g.w*scale,g.h*scale);
 // Geographic labels without decorative grid or route lines.
 drawAtlasLabels();screenStructures=visibleStructures();
 if(!g.started){const spec=MAPS[g.o.map];ctx.font=font(g.o.map==='world'?11:12,'650');ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineWidth=2.3;ctx.strokeStyle='#31484bc7';ctx.fillStyle='#f6edd7';for(const [name,lon,lat] of citiesGeography[g.o.map]||[]){const tx=x+(lon-spec.west)/(spec.east-spec.west)*g.w*scale,ty=y+(spec.north-lat)/(spec.north-spec.south)*g.h*scale;if(tx<10||tx>w-40||ty<60||ty>h-35)continue;ctx.fillStyle='#304d4b';ctx.fillRect(Math.round(tx)-1,Math.round(ty)-1,3,3);ctx.fillStyle='#fff2d6';ctx.strokeText(name,tx+5,ty-6);ctx.fillText(name,tx+5,ty-6)}}
 const used=[];const visible=g.nations.filter(n=>n.alive&&n.area>0).sort((a,b)=>a.id===0?-1:b.id===0?1:b.area-a.area);
 const onScreenBuildings=g.started?screenStructures:[];
 for(const n of visible){let p=Math.round(n.cy)*g.w+Math.round(n.cx);if(g.owner[p]!==n.id)p=n.capital;if(p<0)continue;const [sx,sy]=px(p);if(sx<10||sy<45||sx>w-10||sy>h-50)continue;
 const diam=Math.sqrt(n.area)*scale,short=n.id!==0&&n.name.length>19&&diam<105?(n.origin||n.name):n.name,size=clamp(diam/(Math.max(5,short.length*.58)),n.id===0?16:11,37);
 if(!g.started)continue;
 const label=short,showReserve=n.id===0||diam>40,reserveSize=clamp(size*.65,10,19);
 ctx.font=font(size,n.id===0?'800':'700');const lw=ctx.measureText(label).width+14,lh=size+(showReserve?reserveSize+5:5),half=buildingSize()/2;
 const collides=(tx,ty)=>onScreenBuildings.some(q=>Math.abs(q.x-tx)<lw/2+half&&q.y+half>ty-size/2-3&&q.y-half<ty+(showReserve?size*.87+reserveSize/2:size/2)+3);
 // Keep the text block clear of sprites, including the reserve number. Prefer the
 // territory centre; offset only if an actual visible structure would overlap.
 let ly=sy;
 if(collides(sx,ly)){const offset=half+size*.87+(showReserve?reserveSize/2:0)+10;const choices=[sy-offset,sy+offset,sy-offset-20,sy+offset+20].filter(y=>y>60&&y<h-70);ly=choices.find(y=>!collides(sx,y))??choices[0]??sy;}
 const tx=clamp(sx,Math.min(w/2,lw/2+4),Math.max(w/2,w-lw/2-4));
 if(n.id!==0&&used.some(q=>Math.abs(q.x-tx)<(q.w+lw)/2&&Math.abs(q.y-ly)<(q.h+lh)/2))continue;used.push({x:tx,y:ly,w:lw,h:lh});
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=2.8;ctx.strokeStyle='#112626f0';ctx.fillStyle=n.id===0?'#ffe4b2':'#fff8e8';ctx.strokeText(label,tx,ly);ctx.fillText(label,tx,ly);
 if(showReserve){ctx.font=font(reserveSize,'600');ctx.strokeText(fmt(n.force),tx,ly+size*.87);ctx.fillText(fmt(n.force),tx,ly+size*.87)}}
 for(const {b,x:sx,y:sy} of screenStructures){const own=g.owner[b.pos]; if(!g.started){ctx.fillStyle=g.nations[own].color;ctx.strokeStyle='#eee4bd';ctx.lineWidth=1;ctx.beginPath();ctx.arc(sx,sy,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();continue;}
 if(g.started&&zoom<1.8&&b.type==='capital'&&own!==0){ctx.strokeStyle='#f4ead5';ctx.fillStyle=g.nations[own].color;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(sx,sy-5);ctx.lineTo(sx+5,sy);ctx.lineTo(sx,sy+5);ctx.lineTo(sx-5,sy);ctx.closePath();ctx.fill();ctx.stroke();continue}
 const size=buildingSize();ctx.drawImage(sprite(b.type),Math.round(sx-size/2),Math.round(sy-size/2),size,size);if(b.id===selectedBuilding){ctx.strokeStyle='#fae8a4';ctx.lineWidth=2;ctx.strokeRect(Math.round(sx-size/2)-1,Math.round(sy-size/2)-1,size+2,size+2)}
 if(b.level>1&&zoom>1.7){ctx.fillStyle='#142d29';ctx.fillRect(sx+size/2-5,sy+size/2-5,11,10);ctx.font=font(9,'800');ctx.fillStyle='#f7eaca';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.level,sx+size/2+.5,sy+size/2)}
 if((zoom>3.1||b.id===selectedBuilding)&&(b.type==='city'||b.type==='capital')&&(own===0||b.id===selectedBuilding)&&!/^Ciudad(?: \d+)?$|^Capital$/.test(b.name)){ctx.font=font(10);const tw=ctx.measureText(b.name).width+8,ty=sy+size/2+9;if(b.id===selectedBuilding||!used.some(q=>Math.abs(q.x-sx)<(q.w+tw)/2&&Math.abs(q.y-ty)<(q.h+14)/2)){used.push({x:sx,y:ty,w:tw,h:14});ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#1b322b';ctx.lineWidth=2.7;ctx.fillStyle='#fbecd0';ctx.strokeText(b.name,sx,ty);ctx.fillText(b.name,sx,ty)}}}
 if(g.started)for(const o of g.nations[0].orders){
 if(o.kind==='voyage'){const [ax,ay]=px(o.origin),[bx,by]=px(o.pos),t=clamp((g.time-o.start)/(o.arrival-o.start),0,1),mx=ax+(bx-ax)*t,my=ay+(by-ay)*t;ctx.fillStyle='#f0e2b9';ctx.fillRect(mx-5,my-3,10,6);ctx.strokeStyle='#f0e2b9';ctx.strokeRect(bx-5,by-5,10,10);continue;}
 const recent=(o.recent||[]).slice(-24);ctx.fillStyle='#ffebae35';for(const p of recent)if(g.owner[p]===0){const [x,y]=px(p);ctx.fillRect(x-scale/2,y-scale/2,scale+.35,scale+.35)}
 const p=visibleQueue(o,1,o.target)[0];if(p!==undefined){const [sx,sy]=px(p);ctx.strokeStyle='#fff1bc';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(sx,sy,4,0,Math.PI*2);ctx.stroke()}
 }
 if(g.started){ctx.fillStyle='#ffae87a0';for(const n of g.nations){if(n.id===0||!n.alive)continue;for(const o of n.orders)if(o.target===0){for(const p of visibleQueue(o,12,0)){const [x,y]=px(p),size=Math.max(2,scale*.65);ctx.fillRect(x-size/2,y-size/2,size,size)}}}}
 if(hover>=0&&g.owner[hover]>=-1&&(tool==='build'||tool==='sea'||!g.started)){let [sx,sy]=px(hover);const radius=tool==='build'?12:Math.max(7,6*scale);ctx.strokeStyle=tool==='build'&&buildType&&!quoteBuilding(g,0,buildType,hover).ok?'#ff9b80':'#f8eab9';ctx.lineWidth=2;ctx.strokeRect(Math.round(sx-radius),Math.round(sy-radius),radius*2,radius*2);if(buildType&&tool==='build'){ctx.globalAlpha=.72;ctx.drawImage(sprite(buildType),sx-13,sy-13,26,26);ctx.globalAlpha=1}}
 drawMinimap();
}
function posAt(sx,sy){const gx=Math.floor((sx-view.x)/view.scale),gy=Math.floor((sy-view.y)/view.scale);return gx<0||gy<0||gx>=g.w||gy>=g.h?-1:gy*g.w+gx}
function screenPoint(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
const buildingSize=()=>Math.round(clamp(14+view.scale*3.3,17,36));
function findBuilding(x,y){let best=-1,dist=(buildingSize()/2+2)**2;for(const {b} of visibleStructures()){const [sx,sy]=px(b.pos),d=(sx-x)**2+(sy-y)**2;if(d<dist&&g.owner[b.pos]>=0){best=b.id;dist=d}}return best}
function applyCamera(c){const b=bounded(view.w,view.h,g.w,g.h,c.zoom,c.panX,c.panY);zoom=b.zoom;panX=b.panX;panY=b.panY;calcView();needsDraw=true}
function centerOn(pos,z=zoom){if(pos<0)return;closeContext();calcView();cameraTarget=focus(view.w,view.h,g.w,g.h,clamp(z,MIN_ZOOM,MAX_ZOOM),pos%g.w+.5,Math.floor(pos/g.w)+.5);needsDraw=true}
function zoomAt(mult,x=view.w/2,y=view.h/2){calcView();cameraTarget=null;closeContext();applyCamera(anchorZoom(view.w,view.h,g.w,g.h,{zoom,panX,panY},zoom*mult,x,y))}
const fitMap=()=>{closeContext();cameraTarget=null;applyCamera({zoom:1,panX:0,panY:0});};
function stepCamera(dt){if(panKeys.size){closeContext();let x=(panKeys.has('ArrowLeft')?1:0)-(panKeys.has('ArrowRight')?1:0),y=(panKeys.has('ArrowUp')?1:0)-(panKeys.has('ArrowDown')?1:0);if(x||y){cameraTarget=null;applyCamera({zoom,panX:panX+x*850*dt,panY:panY+y*850*dt})}}
 if(!cameraTarget)return;const t=1-Math.exp(-dt*18),c=cameraTarget,step={zoom:zoom+(c.zoom-zoom)*t,panX:panX+(c.panX-panX)*t,panY:panY+(c.panY-panY)*t};if(Math.abs(c.zoom-zoom)<.004&&Math.abs(c.panX-panX)<.3&&Math.abs(c.panY-panY)<.3){applyCamera(c);cameraTarget=null}else applyCamera(step)}
function drawMinimap(){if($('mini-shell').hidden||mini.offsetWidth===0)return;const mw=mini.width,mh=mini.height,sc=Math.min(mw/g.w,mh/g.h),mx=(mw-g.w*sc)/2,my=(mh-g.h*sc)/2;mctx.fillStyle='#315c60';mctx.fillRect(0,0,mw,mh);mctx.imageSmoothingEnabled=false;mctx.drawImage(bitmap,mx,my,g.w*sc,g.h*sc);mctx.strokeStyle='#fff1bb';mctx.lineWidth=2;const ax=clamp((0-view.x)/view.scale,0,g.w),ay=clamp((0-view.y)/view.scale,0,g.h),bx=clamp((view.w-view.x)/view.scale,0,g.w),by=clamp((view.h-view.y)/view.scale,0,g.h);mctx.strokeRect(mx+ax*sc,my+ay*sc,(bx-ax)*sc,(by-ay)*sc)}
function miniFocus(e){const r=mini.getBoundingClientRect(),mw=mini.width,mh=mini.height,sc=Math.min(mw/g.w,mh/g.h),x=clamp(((e.clientX-r.left)*mw/r.width-(mw-g.w*sc)/2)/sc,0,g.w-1),y=clamp(((e.clientY-r.top)*mh/r.height-(mh-g.h*sc)/2)/sc,0,g.h-1);cameraTarget=null;applyCamera(focus(view.w,view.h,g.w,g.h,Math.max(zoom,1.8),x,y))}
mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);miniFocus(e)});mini.addEventListener('pointermove',e=>{if(mini.hasPointerCapture(e.pointerId))miniFocus(e)});
function toast(m){$('toast').textContent=m;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800)}
function handleMapClick(p,x,y,right=false){
 closeContext();
 if(p<0||g.owner[p]<-1){if(!g.started)toast('Selecciona tierra firme.');else if(tool==='sea')toast('Selecciona una costa o una isla.');return}
 if(!g.started){if(right)return;if(g.owner[p]!==-1){toast('Elige terreno neutral.');return}if(begin(g,p)){paused=false;selectedBuilding=-1;autosaveAt=0;toast('Capital fundada. Haz clic en tierra libre para crecer.');centerOn(p,g.o.scale===3?3.7:1.8);save(true);renderUI(true)}return}
 if(g.finished){toast('Partida finalizada. Abre el menú para crear otra.');return}
 if(right){openContext(p,x,y);return}
 if(tool==='sea'){const q=issueVoyage(g,0,p,share);if(q.ok){toast('Expedición en camino · 150 oro');closeBuild();renderUI(true)}else toast(q.why);return}
 if(tool==='build'&&buildType){const q=build(g,0,buildType,p);if(q.ok){toast(q.building.name+' construida.');closeBuild();renderUI(true)}else toast(q.why);return}
 if(panel==='diplomacy'&&g.owner[p]>0){other=g.owner[p];renderDrawer(true);return}
 if(tool==='build'&&!buildType){if(g.owner[p]===0){closeBuild();openContext(p,x,y);}else toast('Elige terreno propio para construir.');return}
 const b=findBuilding(x,y),structure=g.buildings.find(o=>o.id===b);if(structure&&structure.owner===0&&g.owner[structure.pos]===0){selectedBuilding=b;setPanel('building');return}
 if(g.owner[p]!==0){let q=issueOrder(g,0,p,share,{sustain});if(!q.ok){toast(q.why);if(q.sea){enterSea();renderUI(true)}}else{renderUI(true);needsDraw=true}}else openContext(p,x,y)
}
function hideHover(){clearTimeout(hoverTimer);$('map-tip').hidden=true}
function updateHover(x,y){hover=posAt(x,y);needsDraw=true;hideHover();
 if(hover<0||g.owner[hover]<-1||!g.started||tool==='build'||contextPos!==-1)return;
 const p=hover;hoverTimer=setTimeout(()=>{if(hover!==p||drag||pinch||contextPos!==-1)return;const who=g.owner[p],tip=$('map-tip');
 if(tool==='sea'){const q=quoteVoyage(g,0,p,share);tip.textContent=q.ok?'Navegar · 150 oro':q.why;}else tip.textContent=who===-1?'Territorio libre':who===0?'Tu territorio':g.nations[who]?.name||'';
 tip.style.left=Math.max(6,Math.min(view.w-205,x+14))+'px';tip.style.top=Math.max(6,Math.min(view.h-50,y+16))+'px';tip.hidden=false;
 },520);
}
const currentCamera=()=>({zoom,panX,panY});
const gesturePoint=()=>{const [a,b]=[...pointers.values()];return {distance:Math.max(5,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
function makeDrag(id,p,button=0,touch=false){return {id,start:p,camera:currentCamera(),moved:button===1,button,touch,started:performance.now()}}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.button!==1&&e.button!==2)return;
 if(e.pointerType==='mouse'&&pointers.size)return;
 e.preventDefault();canvas.setPointerCapture(e.pointerId);const [x,y]=screenPoint(e),p={x,y};pointers.set(e.pointerId,p);
 cameraTarget=null;calcView();hideHover();closeContext();hover=-1;
 if(pointers.size>=2){pinch={from:gesturePoint(),camera:currentCamera()};drag=null;return}
 drag=makeDrag(e.pointerId,p,e.button,e.pointerType!=='mouse');if(e.altKey)drag.button=2;
 canvas.style.cursor=e.button===1?'grabbing':tool==='build'||tool==='sea'?'crosshair':'grab';
});
canvas.addEventListener('pointermove',e=>{
 const [x,y]=screenPoint(e),p={x,y};if(pointers.has(e.pointerId))pointers.set(e.pointerId,p);
 if(pinch&&pointers.size>=2){applyCamera(pinchCamera(view.w,view.h,g.w,g.h,pinch.camera,pinch.from,gesturePoint()));return}
 if(drag&&drag.id===e.pointerId){
  if(!drag.moved&&crossedThreshold(drag.start,p,drag.touch?9:5))drag.moved=true;
  if(drag.moved){applyCamera(dragCamera(view.w,view.h,g.w,g.h,drag.camera,drag.start,p));canvas.style.cursor='grabbing';return}
 }else if(e.pointerType==='mouse')updateHover(x,y);
});
function endPointer(e,cancel=false){
 const [x,y]=screenPoint(e),wasPinch=!!pinch;pointers.delete(e.pointerId);
 if(wasPinch){pinch=null;drag=null;if(pointers.size>=2){pinch={from:gesturePoint(),camera:currentCamera()}}else if(pointers.size===1){const [id,p]=[...pointers.entries()][0];drag=makeDrag(id,p,1,true)}}
 else if(drag&&drag.id===e.pointerId){const d=drag;drag=null;if(!cancel&&!d.moved&&!crossedThreshold(d.start,{x,y},d.touch?9:5)&&d.button!==1)handleMapClick(posAt(x,y),x,y,d.button===2||(d.touch&&performance.now()-d.started>450))}
 canvas.style.cursor=drag?'grabbing':tool==='build'||tool==='sea'?'crosshair':'grab';needsDraw=true;
}
canvas.addEventListener('pointerup',e=>endPointer(e));
canvas.addEventListener('pointercancel',e=>endPointer(e,true));
canvas.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))endPointer(e,true)});
canvas.addEventListener('pointerleave',()=>{hover=-1;hideHover();needsDraw=true});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{e.preventDefault();if(pointers.size)return;const [x,y]=screenPoint(e);hideHover();zoomAt(wheelFactor(e.deltaY,e.deltaMode,view.h),x,y)},{passive:false});
$('mini-toggle').onclick=()=>{const el=$('mini-shell');el.hidden=!el.hidden;$('mini-toggle').setAttribute('aria-expanded',String(!el.hidden));$('mini-toggle').setAttribute('aria-label',el.hidden?'Mostrar minimapa':'Ocultar minimapa');needsDraw=true};$('home-map').onclick=()=>centerOn(g.nations[0].capital,Math.max(zoom,g.o.scale===3?4.5:2.4));$('zoomin').onclick=()=>zoomAt(1.25);$('zoomout').onclick=()=>zoomAt(.8);$('fit').onclick=fitMap;$('layer').onclick=()=>{layer={Político:'Estabilidad',Estabilidad:'Recursos',Recursos:'Político'}[layer];$('layer-name').textContent=layer;lastPaint=-1;needsDraw=true};
const patched=new WeakMap();function patch(el,html){if(patched.get(el)===html&&el.childNodes.length)return;patched.set(el,html);let t=document.createElement('template');t.innerHTML=html;function children(a,b){const old=[...a.childNodes],next=[...b.childNodes];for(let i=0;i<next.length;i++){if(old[i])sync(old[i],next[i]);else a.append(next[i].cloneNode(true))}for(let i=next.length;i<old.length;i++)old[i].remove()}function sync(a,b){if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b.cloneNode(true));return}if(a.nodeType===3){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return}if(a.nodeType!==1)return;for(const at of [...a.attributes])if(!b.hasAttribute(at.name)&&!(a.tagName==='DETAILS'&&at.name==='open'))a.removeAttribute(at.name);for(const at of [...b.attributes])if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);if(a.tagName==='INPUT'&&a!==document.activeElement){if(a.type==='checkbox')a.checked=b.checked;else if(a.value!==b.value)a.value=b.value}if(a.tagName==='SELECT'&&a!==document.activeElement)a.value=b.value;children(a,b)}children(el,t.content)}
const line=(name,value,cls='')=>`<div class="data-line"><span>${name}</span><b class="${cls}">${value}</b></div>`;
const metric=(label,v,max=100,reverse=false)=>{let p=clamp(v/max*100,0,100),tone=reverse?(v/max>1?'over':v/max>.8?'mid':''):(p<35?'over':p<65?'mid':'');return `<div class="metric"><div class="row"><span>${label}</span><b>${Math.round(v/max*100)}%</b></div><div class="bar"><span class="${tone}" style="width:${p}%"></span></div></div>`};
const range=(key,label,value,max,min=0)=>`<label class="field"><span>${label}<b id="policy-${key}">${Math.round(value)}%</b></span><input type="range" min="${min}" max="${max}" step="1" value="${value}" data-policy="${key}"></label>`;
function closeContext(){contextPos=-1;contextBuilding=-1;contextNation=-1;$('map-context').hidden=true}
function openContext(p,x,y){
 if(!g.started||g.owner[p]<-1)return;
 closeDrawer();closeBuild();hideHover();contextPos=p;contextNation=g.owner[p];contextBuilding=findBuilding(x,y);
 const el=$('map-context'),n=g.nations[contextNation],b=g.buildings.find(b=>b.id===contextBuilding);
 const title=contextNation===0?'Construir aquí':n?.name||'Territorio libre';
 let html=`<header><b>${esc(title)}</b><button id="context-close" class="close" aria-label="Cerrar acciones">×</button></header>`;
 if(contextNation===0){
 if(b&&g.owner[b.pos]===0)html+=`<button class="context-action" data-context="building">▥ &nbsp; ${esc(b.name)} · Nivel ${b.level}</button>`;
 html+='<div class="context-grid">'+quickTypes.slice(0,6).map(k=>{
 const item=BUILDINGS[k],q=quoteBuilding(g,0,k,p),cost=q.cost??Math.round(item.cost*(1+(n.counts[k]||0)*.055));
 return `<button data-context-build="${k}" title="${esc(q.ok?item.about:q.why)}" ${q.ok?'':'disabled'}><kbd>${BUILD_LABELS[k]}</kbd><img alt="" src="${spriteURLs[k]||(spriteURLs[k]=sprite(k).toDataURL())}"><span>${item.name}</span><small>${fmt(cost)}</small></button>`;
 }).join('')+'</div><button class="context-action" data-context="more">Todas las construcciones</button>';
 }else {if(n&&g.o.diplomacy)html+=`<button class="context-action" data-context="diplomacy">Diplomacia · ${pct(relation(g,0,n.id))} confianza</button>`;html+='<button class="context-action" data-context="expand">Expandir aquí</button><button class="context-action" data-context="sea">Navegar aquí · 150 oro</button>'}
 el.innerHTML=html;el.hidden=false;el.style.left=Math.max(8,Math.min(view.w-el.offsetWidth-8,x+13))+'px';el.style.top=Math.max(8,Math.min(view.h-el.offsetHeight-8,y+13))+'px';
}
function showBuild(){
 needsDraw=true;const n=g.nations[0];
 patch($('build-list'),BUILD_KEYS.map(k=>{const b=BUILDINGS[k],locked=n.era<b.era,price=Math.round(b.cost*(1+(n.counts[k]||0)*.055)),q=locked?{ok:false,why:'Disponible en '+ERAS[b.era]}:buildAt>=0?quoteBuilding(g,0,k,buildAt):{ok:n.treasury>=price,why:'Tesoro insuficiente.'};
 return `<button class="build-item ${buildType===k?'selected':''} ${locked?'locked':''}" data-build="${k}" title="${esc(q.ok?b.about:q.why)} · ${BUILD_LABELS[k]}" aria-label="${b.name}, ${BUILD_LABELS[k]}, ${locked?'Desbloqueo: '+ERAS[b.era]:fmt(price)+' oro'}" ${q.ok?'':'disabled'}><kbd>${BUILD_LABELS[k]}</kbd><img src="${spriteURLs[k]||(spriteURLs[k]=sprite(k).toDataURL())}" alt=""><b>${b.name}</b><small>${locked?esc(ERAS[b.era]):fmt(price)+' oro'}</small><small class="build-benefit">${locked?'Bloqueado':({city:'Población',farm:'Alimentos',port:'Navegar',market:'Ingresos',admin:'Administración',mine:'Minerales',road:'Conexiones',granary:'Reservas',academy:'Tecnología',fort:'Resistencia',hospital:'Bienestar',factory:'Producción',rail:'Conexiones',power:'Energía',airport:'Comercio',research:'Tecnología'})[k]}</small></button>`}).join(''));
 $('build-hint').textContent=buildAt>=0?'En el terreno seleccionado':buildType?'Coloca '+BUILDINGS[buildType].name.toLowerCase():'1–8 · Mayús + 1–8';
}
const quickTypes=BUILD_KEYS.slice(0,8);
function quickBuild(type){if(!g.started||!BUILDINGS[type])return;
 const n=g.nations[0],item=BUILDINGS[type];if(n.era<item.era){toast(item.name+' · disponible en '+ERAS[item.era]);return}
 const spot=buildAt>=0&&tool==='build'?buildAt:contextPos>=0&&g.owner[contextPos]===0?contextPos:-1;if(spot>=0){const q=build(g,0,type,spot);toast(q.ok?q.building.name+' construida.':q.why);if(q.ok){closeContext();closeBuild()}renderUI(true);return}
 closeContext();closeDrawer();closeBuild();tool='build';buildType=type;canvas.style.cursor='crosshair';$('expand').classList.remove('active');$('construct').classList.add('active');renderUI(true)
}
function renderQuickBuild(){$('quick-build').hidden=true}
function openBuild(at=-1){closeContext();hideHover();if(!g.started){toast('Funda tu capital primero.');return}closeDrawer();buildAt=at;buildType='';tool='build';$('sea').classList.remove('active');$('expand').classList.remove('active');$('construct').classList.add('active');$('buildbar').hidden=false;showBuild();$('banner').textContent=''}
function enterSea(){if(!g.started)return;closeContext();closeDrawer();closeBuild();tool='sea';canvas.style.cursor='crosshair';$('expand').classList.remove('active');$('sea').classList.add('active');needsDraw=true}
function closeBuild(){needsDraw=true;$('sea').classList.remove('active');canvas.style.cursor='grab';buildType='';buildAt=-1;tool='expand';$('buildbar').hidden=true;$('expand').classList.add('active');$('construct').classList.remove('active')}
function closeDrawer(){panel='';needsDraw=true;$('drawer').hidden=true;selectedBuilding=-1;document.querySelectorAll('.dock[data-panel]').forEach(x=>x.classList.remove('active'));$('ranking').hidden=false}
function setPanel(p){closeContext();if(!g.started){toast('Funda primero tu capital.');return}closeBuild();if(p!=='building')selectedBuilding=-1;if(panel!==p){$('drawer-body').innerHTML='';cityPage=0}panel=p;$('drawer').hidden=false;$('drawer-tabs').hidden=!['economy','gov','tech'].includes(p);$('drawer-tabs').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.panel===p));$('ranking').hidden=true;document.querySelectorAll('.dock[data-panel]').forEach(x=>x.classList.toggle('active',x.dataset.panel===p));renderDrawer(true)}
function projectsHTML(n){const p=n.project;
 const active=p?`<div class="project-active"><div class="row"><b>${esc(REFORMS[p.type].name)} · Nv. ${p.level}</b><small>${clock(p.end-g.time)}</small></div>${metric('En desarrollo',g.time-p.start,p.end-p.start)}</div>`:'';
 return active+`<details class="management-details"><summary>Programas nacionales ${p?'· 1 en marcha':''}</summary><div class="program-list">${Object.entries(REFORMS).map(([k,r])=>{const q=quoteReform(g,0,k),level=reformLevel(n,k);return `<div class="program-card"><div class="row"><b>${r.name}</b><small>${level}/10</small></div><small>${r.about}</small><button class="full" data-reform="${k}" ${q.ok?'':'disabled'}>${level>=10?'Completado':q.ok?'Iniciar · '+fmt(q.cost)+' oro · '+clock(q.duration):esc(q.why)}</button></div>`}).join('')}</div></details>`;
}
function historyHTML(n){const r=n.records||{};return `<details class="management-details"><summary>Trayectoria del Estado</summary>${line('Región de origen',esc(n.origin||'—'))}${line('Mayor extensión',fmt(r.area||n.area)+' casillas')}${line('Máxima población',fmt(r.pop||n.pop))}${line('Ciudades · récord',fmt(r.cities||0))}${line('Socios · récord',fmt(r.partners||0))}<div class="chronicle">${(n.chronicle||[]).slice(0,12).map(e=>`<div><time>${clock(e.time)}</time><span>${esc(e.msg)}</span></div>`).join('')||'<span class="muted">Aún no hay hitos.</span>'}</div></details>`}
function cityListHTML(n){const cities=n.cityList||[],pages=Math.max(1,Math.ceil(cities.length/12));cityPage=clamp(cityPage,0,pages-1);return `<details class="management-details"><summary>Ciudades y capitales · ${cities.length}</summary><div class="city-list">${cities.slice(cityPage*12,cityPage*12+12).map(b=>`<button data-city="${b.id}"><span>${esc(b.name)}</span><b>Nv. ${b.level}</b></button>`).join('')||'<span class="muted">Sin ciudades.</span>'}</div>${pages>1?`<div class="city-pages"><button data-city-page="-1" ${cityPage===0?'disabled':''} aria-label="Ciudades anteriores">←</button><small>${cityPage+1} / ${pages}</small><button data-city-page="1" ${cityPage>=pages-1?'disabled':''} aria-label="Más ciudades">→</button></div>`:''}</details>`}
function offersHTML(){const list=(g.proposals||[]).filter(p=>p.expires>g.time&&g.nations[p.from]?.alive);if(!list.length)return '';return `<div class="section">Propuestas recibidas · ${list.length}</div>${list.map(p=>`<div class="offer-card"><div><b>${esc(g.nations[p.from].name)}</b><small>${p.action==='trade'?'Propone un tratado comercial':'Propone un pacto de no disputa'} · ${clock(p.expires-g.time)}</small></div><div class="drawer-actions"><button data-offer="${p.from}" data-accept="1">Aceptar</button><button data-offer="${p.from}" data-accept="0">Declinar</button></div></div>`).join('')}`}
function renderDrawer(force=false){
 if(!panel)return;const body=$('drawer-body'),n=g.nations[0],s=n.stats;if(!force&&body.contains(document.activeElement)&&['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;let title='',html='',kicker=n.name;const old=body.scrollTop;
 if(panel==='economy'){
 title='Economía';html=`<div class="summary-metric"><small>Balance por segundo</small><strong class="${s.net>=0?'good':'warn'}">${signed(s.net)}</strong></div>${line('Tesoro',fmt(n.treasury),'gold')}${line('Ingresos / s','+'+fmt(s.income),'good')}${line('Gastos / s','−'+fmt(s.cost),'warn')}${metric('Alimentos',Math.min(1,s.foodRatio)*100)}${n.austerity?'<p class="warning">El presupuesto se está recuperando.</p>':''}${s.energyStress>.05?'<p class="warning">Energía insuficiente: construye una central o compra energía en el mercado.</p>':''}${s.normalCost>s.income*.98?'<button class="full budget-button" id="balance-budget">Reequilibrar presupuesto</button>':''}
 <details class="management-details"><summary>Políticas económicas</summary>${line('Impuestos / s','+'+fmt(s.taxes))}${line('Comercio / s','+'+fmt(s.trade))}${line('Socios comerciales',fmt(s.links))}${s.programCost?line('Programas / s','−'+fmt(s.programCost)):''}${s.energyNeed?line('Balance energético / s',signed(s.energy),s.energy<0?'warn':'good'):''}${range('tax','Impuestos',n.tax,60,5)}${range('investment','Inversión pública',n.investment,65)}${line('Deuda',fmt(n.debt))}</details>
 <details class="management-details"><summary>Recursos y mercado</summary>${[['food','Alimentos'],['wood','Madera'],['ore','Minerales'],['energy','Energía']].map(([key,label])=>line(label,fmt(n.resources[key]))).join('')}${g.o.market?`<label class="field">Recurso<select id="market-resource">${[['food','Alimentos'],['wood','Madera'],['ore','Minerales'],['energy','Energía']].map(([k,v])=>`<option value="${k}" ${trader===k?'selected':''}>${v} · ${g.resourcePrice[k].toFixed(1)} oro</option>`).join('')}</select></label><label class="field">Cantidad<input type="number" min="1" max="1000" id="market-amount" value="${tradeAmount}"></label><div class="drawer-actions"><button data-market="buy">Comprar</button><button data-market="sell">Vender</button></div>`:''}</details>`;
 const loans=g.loans.filter(l=>l.to===0||l.from===0);if(loans.length)html+='<div class="section">Préstamos</div>'+loans.map(l=>line(esc(g.nations[l.to===0?l.from:l.to].name),fmt(l.left))).join('');
 }else if(panel==='gov'){
 title='Gobierno';html=`<div class="summary-metric"><small>Estabilidad</small><strong class="${n.stability>70?'good':n.stability>45?'gold':'warn'}">${pct(n.stability)}</strong></div>${line('Población',fmt(n.pop))}${line('Reserva libre',fmt(available(n))+' / '+fmt(s.cap))}${metric('Integración',n.integration)}${metric('Administración',s.load,Math.max(1,s.govCap),true)}${s.pressure>1?'<p class="warning">Construye o mejora un Gobierno para administrar más territorio.</p>':''}
 ${projectsHTML(n)}${cityListHTML(n)}${historyHTML(n)}
 <details class="management-details"><summary>Políticas y sucesión</summary>${range('autonomy','Autonomía',n.autonomy,65)}${line('Recuperación / s','+'+fmt(s.reserveRate),'good')}<label class="row compact"><span>Delegar gestión a la IA</span><input type="checkbox" id="autogov" ${n.auto?'checked':''}></label>${g.o.succession?line('Reinado actual',Math.floor((g.time-n.reign)/6)+' años')+n.history.map(h=>line(esc(h.title+' '+h.ruler),Math.floor((h.to-h.from)/6)+' años')).join(''):''}</details>
 <details class="management-details"><summary>Identidad del Estado</summary><label class="field">Estado<input id="rename-state" value="${esc(n.name)}" maxlength="30"></label><label class="field">Gobernante<input id="rename-ruler" value="${esc(n.ruler)}" maxlength="25"></label><label class="field">Título<input id="rename-title" value="${esc(n.title)}" maxlength="20"></label><button class="full" id="save-identity">Guardar identidad</button></details>`;
 }else if(panel==='tech'){title='Tecnología';const req=95+n.era*25;html=`${line('Era actual',ERAS[n.era],'gold')}${n.era<6?metric('Progreso a '+ERAS[n.era+1],n.tech,req):'<p class="muted">Era digital alcanzada. Continúa desarrollando los programas nacionales en Gobierno.</p>'}${range('research','Inversión científica',n.research,65)}${line('Academias e investigación',fmt(s.school))}<div class="era-track">${ERAS.map((e,i)=>`<div class="era-item ${i===n.era?'current':i>n.era?'future':''}"><span>${i<n.era?'✓':i===n.era?'◆':'○'}</span><div><b>${e}</b><br><span>${Object.values(BUILDINGS).filter(b=>b.era===i).map(b=>b.name).join(' · ')}</span></div></div>`).join('')}</div>`;
 }else if(panel==='diplomacy'){title='Diplomacia';const valid=g.nations.filter(a=>a.id!==0&&a.alive&&a.area);if(!valid.some(x=>x.id===other))other=valid[0]?.id??-1;const m=g.nations[other];html=`${g.o.diplomacy?offersHTML():''}<label class="field">Estado<select id="dip-other">${valid.sort((a,b)=>b.area-a.area).map(a=>`<option value="${a.id}" ${a.id===other?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>`;if(m&&g.o.diplomacy){const p=treaty(g,0,m.id),rel=relation(g,0,m.id);html+=`<div class="selected-nation"><i style="background:${m.color}"></i>${esc(m.title+' '+m.ruler)}</div>${line('Personalidad',m.personality)}${line('Origen',esc(m.origin||'—'))}${metric('Confianza',rel)}${line('Territorio',(m.area/g.land.length*100).toFixed(2)+'%')}${line('Comercio',p?.trade?'Activo':'Sin tratado')}${line('Pacto',p?.peace?'Activo':'Sin pacto')}${historyHTML(m)}<div class="drawer-actions"><button data-dip="trade">${p?.trade?'Cancelar comercio':'Ofrecer comercio'}</button><button data-dip="peace">${p?.peace?'Cancelar pacto':'Proponer pacto'}</button><button data-dip="gift">Mejorar relación · 150</button><button data-dip="repay">Reembolsar</button></div><label class="field">Préstamo simulado sin interés<input id="loan-amount" type="number" min="100" max="5000" step="100" value="${loanAmount}"></label><button class="full" data-dip="borrow">Solicitar préstamo</button><div class="section">Conversación</div><div class="chat">${(messages[m.id]||[{text:'Estamos dispuestos a escuchar vuestras propuestas.',mine:false}]).slice(-10).map(msg=>`<div class="dialog-bubble ${msg.mine?'mine':''}">${esc(msg.text)}</div>`).join('')}</div><label class="field"><textarea id="message" maxlength="180" placeholder="Proponer comercio, un pacto o préstamo…"></textarea></label><button class="full primary" id="send-message">Enviar propuesta</button>`}else html+='<p class="muted">Diplomacia desactivada en esta partida.</p>';
 }else if(panel==='building'){const b=g.buildings.find(b=>b.id===selectedBuilding);if(!b){closeDrawer();return}title=b.name;kicker=b.owner===0?n.name:g.nations[b.owner]?.name||'Neutral';html=`<div class="row"><img alt="" src="${sprite(b.type).toDataURL()}" width="62" height="62" style="image-rendering:pixelated"><div><b>${b.type==='capital'?'Capital':BUILDINGS[b.type]?.name}</b><div class="muted">Nivel ${b.level}/8</div></div></div><div class="divider"></div>${line('Fundación',clock(b.age))}${b.type==='city'||b.type==='capital'?line('Habitantes',fmt((b.type==='capital'?14000:19000)*b.level)):''}${line('Control',esc(kicker))}${b.owner===0?`<label class="field">Nombre<input id="building-name" maxlength="28" value="${esc(b.name)}"></label><button class="full" id="rename-building">Renombrar</button><div class="divider"></div><button class="full primary" id="upgrade" ${b.level>=8?'disabled':''}>Mejorar · ${fmt(Math.round((BUILDINGS[b.type]?.cost||950)*(.7+b.level*.65)))} oro</button><button class="full secondary" id="center-building" style="margin-top:7px">Centrar en el mapa</button>`:''}`;
 }
 $('drawer-title').textContent=title;$('drawer-kicker').textContent=kicker;patch(body,html);body.scrollTop=old;
}
function renderUI(force=false){if(force)needsDraw=true;$('game').classList.toggle('choosing',!g.started);$('expand').setAttribute('aria-pressed',String(tool==='expand'));$('sea').setAttribute('aria-pressed',String(tool==='sea'));$('construct').setAttribute('aria-pressed',String(tool==='build'));const n=g.nations[0],s=n.stats,area=g.land.length?n.area/g.land.length*100:0;$('realm-name').textContent=n.name;$('ruler-line').textContent=n.title+' '+n.ruler;$('realm-color').style.background=n.color;$('territory').textContent=area.toFixed(2)+'%';$('territory-bar').style.width=area+'%';$('gold').textContent=fmt(n.treasury);$('income').textContent=signed(s.net)+'/s';$('income').style.color=s.net<0?'var(--danger)':'var(--green)';$('population').textContent=fmt(n.pop);$('force').textContent=fmt(Math.min(n.force,s.cap));$('stability').textContent=pct(g.started?n.stability:0);$('stability-icon').style.color=n.stability>70?'var(--green)':n.stability>45?'var(--gold)':'var(--danger)';$('era').textContent=ERAS[n.era];$('clock').textContent=clock(g.time);$('pause-indicator').textContent=paused?'▶':'Ⅱ';$('speed-indicator').textContent=speed+'×';$('map-name').textContent=MAPS[g.o.map].label;
 $('banner').textContent=!g.started?'Elige tu capital sobre el mapa.':g.finished?'Partida finalizada':paused?'Partida en pausa · pulsa Espacio para continuar':tool==='sea'?'Navegar: elige una costa o isla · 150 oro':tool==='build'&&buildType?'Coloca '+BUILDINGS[buildType].name.toLowerCase()+' · Esc para cancelar':'';
 if(!rankCollapsed||force){const ranked=g.nations.filter(n=>n.area).sort((a,b)=>b.area-a.area);let items=ranked.slice(0,7);if(n.area&&!items.includes(n))items.push(n);patch($('ranking-list'),items.map(x=>`<button class="rank-row ${x.id===0?'self':''}" data-rank="${x.id}"><span class="n">${ranked.indexOf(x)+1}</span><i style="background:${x.color}"></i><span class="name">${esc(x.name)}</span><b>${(x.area/g.land.length*100).toFixed(2)}%</b></button>`).join(''));}
 $('ranking-list').hidden=rankCollapsed;$('rank-toggle').textContent=rankCollapsed?'+':'−';$('rank-toggle').setAttribute('aria-expanded',String(!rankCollapsed));
 const orders=n.orders;$('order-card').hidden=!g.started||!orders.length;$('orders-count').textContent=orders.length+(orders.length===1?' orden':' órdenes');$('orders-chevron').textContent=ordersCollapsed?'▾':'▴';$('orders-toggle').setAttribute('aria-expanded',String(!ordersCollapsed));$('order-list').hidden=ordersCollapsed;if(!ordersCollapsed||force)patch($('order-list'),orders.map(o=>`<div class="order-item"><div class="row"><b>${o.kind==='voyage'?'Navegación':o.sustain?'Avance continuo':o.target<0?'Expansión':esc(g.nations[o.target]?.name||'Disputa')}</b><button data-cancel-order="${o.id}" title="Cancelar esta orden">×</button></div><div class="order-progress"><span style="width:${clamp(o.kind==='voyage'?100*(g.time-o.start)/(o.arrival-o.start):100*(1-o.budget/o.original),0,100)}%"></span></div><small>${o.kind==='voyage'?Math.max(0,Math.ceil(o.arrival-g.time))+' s hasta destino':fmt(o.captured)+' casillas · '+(o.waiting?'recuperando reserva':fmt(o.budget)+' asignadas')}</small></div>`).join(''));
 const free=g.started?available(n):0,cap=Math.max(1,s.cap);$('free-reserve').textContent=fmt(free);$('reserve-cap').textContent=fmt(s.cap);$('reserve-bar').style.width=clamp(free/cap*100,0,100)+'%';$('reserve-committed').style.left=clamp(free/cap*100,0,100)+'%';$('reserve-committed').style.width=clamp(committed(n)/cap*100,0,100)+'%';$('share-value').textContent='Enviar '+pct(share*100)+' · '+fmt(allocation(n,share));$('reserve-recovery').textContent=g.started&&n.force<s.cap*.995?'+'+fmt(s.reserveRate)+'/s':' ';$('reserve-recovery').title='Recuperación de reservas';$('sustain').setAttribute('aria-pressed',String(sustain));const orderNote=$('order-note'),last=n.lastOrder,showLast=last&&g.time-last.time<5,incoming=g.nations.find(m=>m.id!==0&&m.alive&&m.orders.some(o=>o.target===0));orderNote.hidden=!g.started||(!incoming&&!showLast&&!n.austerity&&s.pressure<1.15);orderNote.textContent=incoming?'Disputa en tu frontera · '+incoming.name:showLast?(last.captured?fmt(last.captured)+' casillas · ':'')+last.why:n.austerity?'Tesoro en recuperación':'Administración saturada · construye Gobierno';orderNote.dataset.panel=incoming?'diplomacy':showLast?'':n.austerity?'economy':'gov';orderNote.dataset.threat=incoming?incoming.id:'';orderNote.classList.toggle('actionable',!!incoming||!showLast);orderNote.classList.toggle('incoming',!!incoming);
 patch($('notifications'),g.events.filter(e=>g.time-e.time<10&&e.kind!=='info'&&!/construida\.|ha sido fundado\./.test(e.msg)).slice(0,2).map(e=>`<div class="note ${e.kind}">${esc(e.msg)}</div>`).join(''));renderQuickBuild(n);if(!$('buildbar').hidden)showBuild();if(panel)renderDrawer(force);const offers=(g.proposals||[]).filter(p=>p.expires>g.time).length,offerCount=$('dip-count');offerCount.hidden=!offers;offerCount.textContent=offers; $('diplomacy-action').title=offers?'Diplomacia (D) · '+offers+' propuestas':'Diplomacia (D)';
}
function addChat(who,text,mine){if(!messages[who])messages[who]=[];messages[who].push({text,mine});if(messages[who].length>20)messages[who].shift()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='context-close'){closeContext();return}
 if(b.dataset.contextBuild){const p=contextPos,type=b.dataset.contextBuild,q=build(g,0,type,p);if(q.ok){toast(q.building.name+' construida.');closeContext();renderUI(true)}else toast(q.why);return}
 if(b.dataset.context){const p=contextPos,who=contextNation,bid=contextBuilding;closeContext();if(b.dataset.context==='more')openBuild(p);else if(b.dataset.context==='diplomacy'){other=who;setPanel('diplomacy')}else if(b.dataset.context==='building'){selectedBuilding=bid;setPanel('building')}else if(b.dataset.context==='sea'){const q=issueVoyage(g,0,p,share);toast(q.ok?'Expedición en camino.':q.why);renderUI(true)}else if(b.dataset.context==='expand'){const q=issueOrder(g,0,p,share,{sustain});if(!q.ok)toast(q.why);renderUI(true)}return}
 if(b.dataset.quick){quickBuild(b.dataset.quick);return}
 if(b.dataset.cancelOrder!==undefined){stopOrder(g,0,Number(b.dataset.cancelOrder));renderUI(true)}
 if(b.dataset.panel){if(b.dataset.threat)other=Number(b.dataset.threat);if(panel===b.dataset.panel&&!b.closest('#drawer-tabs'))closeDrawer();else setPanel(b.dataset.panel)}
 if(b.dataset.build){quickBuild(b.dataset.build);return}
 if(b.dataset.rank!==undefined){const id=Number(b.dataset.rank),n=g.nations[id];centerOn(n.capital,Math.max(zoom,1.3));if(id!==0){other=id;setPanel('diplomacy')}else setPanel('gov')}
 if(b.dataset.dip){if(other>=0){const q=diplomacy(g,0,other,b.dataset.dip,loanAmount);addChat(other,q.msg,false);toast(q.msg);renderDrawer(true)}}
 if(b.dataset.offer){const from=Number(b.dataset.offer),q=respondTreaty(g,from,b.dataset.accept==='1');other=from;addChat(from,q.msg,false);toast(q.msg);renderUI(true);return}
 if(b.dataset.reform){const q=startReform(g,0,b.dataset.reform);toast(q.ok?'Programa nacional iniciado.':q.why);renderUI(true);return}
 if(b.dataset.cityPage){cityPage+=Number(b.dataset.cityPage);renderDrawer(true);return}
 if(b.dataset.market){const q=market(g,0,trader,tradeAmount,b.dataset.market);toast(q.msg);renderDrawer(true)}
 if(b.dataset.city){selectedBuilding=Number(b.dataset.city);const q=g.buildings.find(b=>b.id===selectedBuilding);if(q){centerOn(q.pos,Math.max(zoom,1.8));setPanel('building')}}
 if(b.id==='balance-budget'){balanceBudget(g,0);toast('Presupuesto ajustado: impuestos 28%, inversión 15%, ciencia 10%.');renderUI(true)}
 if(b.id==='save-identity'){const n=g.nations[0];n.name=$('rename-state').value.trim().slice(0,30)||n.name;n.ruler=$('rename-ruler').value.trim().slice(0,25)||n.ruler;n.title=$('rename-title').value.trim().slice(0,20)||n.title;renderUI(true);toast('Identidad actualizada.')}
 if(b.id==='send-message'&&other>=0){const message=$('message').value.trim();if(message){addChat(other,message,true);const q=converse(g,0,other,message);addChat(other,q.msg,false);$('message').value='';renderDrawer(true)}}
 if(b.id==='upgrade'){const q=improve(g,0,selectedBuilding);toast(q.ok?'Construcción mejorada.':q.why);renderUI(true)}
 if(b.id==='rename-building'){rename(g,0,selectedBuilding,$('building-name').value);renderDrawer(true)}
 if(b.id==='center-building'){const q=g.buildings.find(b=>b.id===selectedBuilding);if(q)centerOn(q.pos,Math.max(zoom,2.2))}
});
document.addEventListener('input',e=>{const x=e.target;if(x.dataset.policy){g.nations[0][x.dataset.policy]=Number(x.value);if($('policy-'+x.dataset.policy))$('policy-'+x.dataset.policy).textContent=x.value+'%'}if(x.id==='share'){share=Number(x.value)/100;$('share-value').textContent='Enviar '+x.value+'% · '+fmt(allocation(g.nations[0],share))}if(x.id==='market-amount')tradeAmount=clamp(Number(x.value)||50,1,1000);if(x.id==='loan-amount')loanAmount=clamp(Number(x.value)||600,100,5000)});
document.addEventListener('change',e=>{const x=e.target;if(x.id==='dip-other'){other=Number(x.value);renderDrawer(true)}if(x.id==='market-resource'){trader=x.value;renderDrawer(true)}if(x.id==='autogov')g.nations[0].auto=x.checked;if(x.dataset.policy&&paused){scan(g);renderUI(true)}});
document.addEventListener('pointerdown',e=>{if(contextPos!==-1&&!e.target.closest('#map-context')&&e.target!==canvas)closeContext()});
$('sustain').onclick=()=>{sustain=!sustain;if(!sustain)for(const o of g.nations[0].orders){if(o.sustain){o.sustain=false;o.waiting=false;o.start=g.time}}toast(sustain?'Avance continuo activado para nuevas órdenes neutrales.':'Avance continuo desactivado; termina la asignación actual.');renderUI(true)};$('sea').onclick=()=>{tool==='sea'?closeBuild():enterSea();renderUI(true)};$('orders-toggle').onclick=()=>{ordersCollapsed=!ordersCollapsed;renderUI(true)};$('drawer-close').onclick=closeDrawer;$('construct').onclick=()=>{tool==='build'?closeBuild():openBuild()};$('expand').onclick=()=>{closeDrawer();closeBuild();renderUI(true)};$('build-close').onclick=closeBuild;$('stop-order').onclick=()=>{stopOrder(g,0);renderUI(true)};$('rank-toggle').onclick=()=>{rankCollapsed=!rankCollapsed;renderUI(true)};
$('pause').onclick=()=>{if(!g.started){toast('Funda la capital primero.');return}paused=!paused;renderUI(true)};$('speed').onclick=()=>{speed=({.5:1,1:2,2:4,4:.5})[speed]||1;renderUI(true)};
function save(silent=false){if(!g.started){if(!silent)toast('Funda primero una capital.');return false}try{localStorage.setItem(storageKey,JSON.stringify({state:serialize(g),speed,share,sustain,zoom,panX,panY,messages}));if(!silent)toast('Partida guardada.');return true}catch{if(!silent)toast('No queda espacio para guardar. Exporta la partida.');return false}}
function load(data){try{let x=typeof data==='string'?JSON.parse(data):data;g=deserialize(x.state);speed=x.speed||1;share=x.share||.4;sustain=!!x.sustain;selectedMap=g.o.map;autosaveAt=g.time;zoom=x.zoom||1;panX=x.panX||0;panY=x.panY||0;messages=x.messages||{};$('share').value=Math.round(share*100);$('share-value').textContent=pct(share*100);paused=true;closeContext();closeDrawer();closeBuild();terrainBase();$('setup').close();$('pause-menu').close();renderUI(true);toast('Partida recuperada.');return true}catch(e){toast('La partida no es válida o pertenece a otra versión.');return false}}
$('menu').onclick=()=>{closeContext();panKeys.clear();menuWasPaused=paused;paused=true;$('pause-menu').showModal();renderUI(true)};$('continue').onclick=()=>{$('pause-menu').close();paused=menuWasPaused;renderUI(true)};$('pause-menu').addEventListener('cancel',()=>{paused=menuWasPaused;renderUI(true)});$('save').onclick=()=>save();$('new').onclick=()=>{if(g.started)save(true);closeContext();$('pause-menu').close();setupWasPaused=paused;paused=true;refreshMapDetail();$('resume').hidden=!localStorage.getItem(storageKey);$('setup').showModal()};$('home-page').onclick=()=>{if(g.started&&!save(true)){toast('No se pudo guardar. Exporta la partida desde el menú.');return}location.href='./'};let helpWasPaused=true;function openHelp(){helpWasPaused=paused;paused=true;$('help-dialog').showModal();renderUI(true)}
 $('help').onclick=openHelp;$('controls-help').onclick=openHelp;$('help-close').onclick=()=>$('help-dialog').close();$('help-dialog').addEventListener('close',()=>{paused=helpWasPaused;renderUI(true)});
$('export').onclick=()=>{if(!g.started){toast('Funda primero una capital.');return}const blob=new Blob([JSON.stringify({state:serialize(g),speed,share,sustain,zoom,panX,panY,messages})],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='magnvs-partida.json';a.click();URL.revokeObjectURL(url)};
$('import').onchange=async e=>{const f=e.target.files[0];if(f){load(await f.text());e.target.value=''}};
function refreshMapDetail(){const m=MAPS[selectedMap];$('map-detail').textContent=m.label+' · aprox. '+fmt(m.land*9)+' casillas de tierra';document.querySelectorAll('.map-choice').forEach(x=>{x.classList.toggle('selected',x.dataset.map===selectedMap);x.setAttribute('aria-pressed',String(x.dataset.map===selectedMap))})}
function setupMaps(){$('map-total').textContent=Object.keys(MAPS).length+' mapas';$('maps').innerHTML=Object.entries(MAPS).map(([key,m])=>`<button type="button" class="map-choice" data-map="${key}" aria-pressed="false"><img src="${mapThumbnail(key)}" alt=""><b>${m.label}</b></button>`).join('');refreshMapDetail();$('maps').querySelector('.selected')?.scrollIntoView({block:'nearest'});$('maps').onclick=e=>{const b=e.target.closest('[data-map]');if(!b)return;selectedMap=b.dataset.map;refreshMapDetail();if(!g.started){g=createGame({...defaultOptions,bots:12,map:selectedMap,scale:1});terrainBase();fitMap();renderUI(true)}}}
const palette=['#427c56','#b66a58','#537fba','#bba556','#9368a9','#507f83','#d6d3ad','#4a544c'];$('colors').innerHTML=palette.map(c=>`<button type="button" class="color-pick ${c===$('color').value?'selected':''}" data-color="${c}" style="--color:${c}" aria-label="Color ${c}"></button>`).join('');$('colors').onclick=e=>{const b=e.target.closest('[data-color]');if(b){$('color').value=b.dataset.color;document.querySelectorAll('.color-pick').forEach(x=>x.classList.toggle('selected',x===b))}};$('color').oninput=()=>document.querySelectorAll('.color-pick').forEach(x=>x.classList.toggle('selected',x.dataset.color===$('color').value));$('bots').oninput=()=>$('bot-value').textContent=$('bots').value;
$('setup-form').onsubmit=e=>{e.preventDefault();let o={name:$('name').value,title:$('title').value,ruler:$('ruler').value,color:$('color').value,map:selectedMap,bots:Number($('bots').value),era:Number($('initial-era').value),difficulty:$('difficulty').value,complexity:$('complexity').value,duration:$('duration').value,victory:$('victory').value};for(let k of ['technology','succession','crises','unrest','market','diplomacy','continueVictory'])o[k]=$(k).checked;g=createGame(o);autosaveAt=0;messages={};sustain=false;rankCollapsed=true;ordersCollapsed=true;closeContext();closeDrawer();closeBuild();selectedBuilding=-1;zoom=1;panX=panY=0;speed=1;paused=true;hover=-1;terrainBase();$('setup').close();renderUI(true);draw(performance.now())};$('setup').addEventListener('cancel',e=>{if(!g.started)e.preventDefault();else paused=setupWasPaused});$('resume').onclick=()=>{try{load(localStorage.getItem(storageKey))}catch{toast('No hay partida guardada.')}};
document.addEventListener('keydown',e=>{
 if($('setup').open||$('pause-menu').open||$('help-dialog').open)return;const focused=document.activeElement;if(['TEXTAREA','SELECT'].includes(focused.tagName)||focused.tagName==='INPUT'&&!['range','checkbox','button'].includes(focused.type))return;if(focused.tagName==='INPUT'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;
 const action=shortcut(e);if(!action)return;e.preventDefault();
 if(action.kind==='pan'){panKeys.add(action.key);return}
 if(action.kind==='build'){quickBuild(action.type);return}
 const id=action.id;
 if(id==='cancel'){closeContext();closeDrawer();closeBuild();return}
 if(id==='help'){openHelp();return}
 if(['diplomacy','gov','economy','tech'].includes(id)){if(panel===id)closeDrawer();else setPanel(id);return}
 $(id)?.click();
});
document.addEventListener('keyup',e=>panKeys.delete(e.key.length===1?e.key.toLowerCase():e.key));window.addEventListener('blur',()=>{panKeys.clear();pointers.clear();drag=null;pinch=null;hideHover();closeContext()});
window.addEventListener('beforeunload',()=>save(true));
attachIcons();if(selectedMap!==g.o.map)g=createGame({...defaultOptions,bots:12,map:selectedMap,scale:1});setupMaps();terrainBase();let stored=null;try{stored=localStorage.getItem(storageKey)}catch{}$('resume').hidden=!stored;$('setup').showModal();if(new URLSearchParams(location.search).get('resume')==='1'&&stored)load(stored);document.fonts?.ready.then(()=>{needsDraw=true});new ResizeObserver(resize).observe(canvas);renderUI(true);resize();let prev=performance.now(),acc=0,lastUI=0,lastScreen=0,lastSaveWall=0,pendingSave=false;function loop(now){let delta=Math.min(.15,(now-prev)/1000);prev=now;stepCamera(delta);if(!paused&&g.started&&!g.finished){acc=Math.min(.8,acc+delta*speed);let count=0,start=performance.now();while(acc>=.1&&count++<10&&(count===1||performance.now()-start<7)){tick(g,.1);acc-=.1}if(g.time-autosaveAt>=35&&now-lastSaveWall>=24000&&!pendingSave){const current=g;pendingSave=true;const job=()=>{pendingSave=false;if(g!==current)return;save(true);autosaveAt=g.time;lastSaveWall=performance.now()};if('requestIdleCallback' in window)requestIdleCallback(job,{timeout:1500});else setTimeout(job,0)}}else acc=0;
 const running=!paused&&g.started&&!g.finished,changed=lastPaint!==g.versionPaint;if(needsDraw||(running&&((changed&&now-lastScreen>=33)||now-lastScreen>180))){draw(now);needsDraw=false;lastScreen=now}if((running||g.finished&&!$('banner').textContent.includes('finalizada'))&&now-lastUI>400){renderUI();lastUI=now}requestAnimationFrame(loop)}requestAnimationFrame(loop);

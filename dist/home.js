import {MAPS} from './maps.js';
import {createGame,begin,tick,scan} from './engine.js?v=0.5.0';
const $=id=>document.getElementById(id);
try{const resume=$('resume-home');if(resume)resume.hidden=!localStorage.getItem('magnvs-save-v2')}catch{}
function thumbnail(canvas,m){const c=canvas.getContext('2d');canvas.width=m.w;canvas.height=m.h;c.fillStyle='#2d495b';c.fillRect(0,0,m.w,m.h);c.fillStyle='#a9b298';for(let i=0;i<m.runs.length;i+=2){let p=m.runs[i],count=m.runs[i+1];while(count){const x=p%m.w,w=Math.min(count,m.w-x);c.fillRect(x,Math.floor(p/m.w),w,1);p+=w;count-=w}}}
const cards=$('map-cards');if(cards)for(const m of Object.values(MAPS)){const div=document.createElement('div'),c=document.createElement('canvas'),b=document.createElement('b');div.className='mapbox';c.setAttribute('aria-hidden','true');b.textContent=m.label;thumbnail(c,m);div.append(c,b);cards.append(div)}
const canvas=$('atlas');if(canvas){const m=MAPS.med;thumbnail(canvas,m);
 requestAnimationFrame(()=>{try{const g=createGame({scale:1,map:'med',bots:25,seed:9206,crises:false,unrest:false,name:'Magnvs'});const p=g.land.find(i=>g.owner[i]===-1&&i%g.w>120&&i%g.w<180&&Math.floor(i/g.w)>230);if(p===undefined||!begin(g,p))return;g.nations[0].auto=true;for(let i=0;i<100;i++)tick(g,.2);scan(g);const c=canvas.getContext('2d'),img=c.getImageData(0,0,g.w,g.h),d=img.data,colors=g.nations.map(n=>[parseInt(n.color.slice(1,3),16),parseInt(n.color.slice(3,5),16),parseInt(n.color.slice(5,7),16)]);
 for(const i of g.land){const a=g.owner[i];if(a<0)continue;const x=i%g.w,y=Math.floor(i/g.w),border=x>0&&g.owner[i-1]!==a||x<g.w-1&&g.owner[i+1]!==a||y>0&&g.owner[i-g.w]!==a||y<g.h-1&&g.owner[i+g.w]!==a;for(let t=0;t<3;t++)d[4*i+t]=border?colors[a][t]*.6+15:colors[a][t]*.82+d[4*i+t]*.18}
 c.putImageData(img,0,0);c.font='600 8px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=2;c.strokeStyle='#25343a';c.fillStyle='#fbf1d8';for(const n of g.nations){if(n.area<150)continue;const x=n.cx,y=n.cy;c.strokeText(n.name,x,y);c.fillText(n.name,x,y)}for(const b of g.buildings){if(b.type!=='capital')continue;c.fillStyle='#e7d5a6';c.fillRect(b.pos%g.w-2,Math.floor(b.pos/g.w)-2,4,4)}
 }catch{}})}

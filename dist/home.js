import {MAPS} from './maps.js?v=0.6.0';
const $=id=>document.getElementById(id);
try{const resume=$('resume-home');if(resume)resume.hidden=!localStorage.getItem('magnvs-save-v2')}catch{}
const continental=new Set(['world','europe','africa','northamerica','southamerica','asia','oceania']);
function thumbnail(canvas,m){const c=canvas.getContext('2d');canvas.width=m.w;canvas.height=m.h;c.fillStyle='#315c60';c.fillRect(0,0,m.w,m.h);c.fillStyle='#c2c3a3';for(let i=0;i<m.runs.length;i+=2){let p=m.runs[i],count=m.runs[i+1];while(count){const x=p%m.w,w=Math.min(count,m.w-x);c.fillRect(x,Math.floor(p/m.w),w,1);p+=w;count-=w}}}
const cards=$('map-cards');if(cards)for(const [key,m] of Object.entries(MAPS)){
 const a=document.createElement('a'),c=document.createElement('canvas'),info=document.createElement('div'),b=document.createElement('b'),arrow=document.createElement('span');
 a.className='map-tile';a.href='play.html?map='+encodeURIComponent(key);a.dataset.group=continental.has(key)?'continental':'regional';a.setAttribute('aria-label','Jugar en '+m.label);c.setAttribute('aria-hidden','true');b.textContent=m.label;arrow.textContent='→';arrow.setAttribute('aria-hidden','true');info.className='tile-info';info.append(b,arrow);thumbnail(c,m);a.append(c,info);cards.append(a)
}
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{const group=button.dataset.filter;document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))});for(const card of cards.children)card.hidden=group!=='all'&&card.dataset.group!==group}));

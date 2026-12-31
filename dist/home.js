import {MAPS} from './maps.js?v=0.6.0';
const $=id=>document.getElementById(id);
try{const resume=$('resume-home');if(resume)resume.hidden=!localStorage.getItem('magnvs-save-v2')}catch{}
const continental=new Set(['world','europe','africa','northamerica','southamerica','oceania']);
const group=key=>continental.has(key)?'continental':'regional';
function thumbnail(canvas,m){const c=canvas.getContext('2d');canvas.width=m.w;canvas.height=m.h;c.fillStyle='#20394b';c.fillRect(0,0,m.w,m.h);c.fillStyle='#9caa93';for(let i=0;i<m.runs.length;i+=2){let p=m.runs[i],count=m.runs[i+1];while(count){const x=p%m.w,w=Math.min(count,m.w-x);c.fillRect(x,Math.floor(p/m.w),w,1);p+=w;count-=w}}}
const cards=$('map-cards');let selected='med';
function select(key){selected=key;const m=MAPS[key];$('chosen-title').textContent=m.label;$('chosen-region').textContent=key==='world'?'Mapa mundial':continental.has(key)?'Continente':'Región';$('chosen-detail').textContent=Math.round(m.land*9).toLocaleString('es-ES')+' casillas terrestres';$('chosen-play').href='play.html?map='+encodeURIComponent(key);thumbnail($('chosen-preview'),m);$('chosen-preview').setAttribute('aria-label','Vista geográfica de '+m.label);for(const b of cards.children){const on=b.dataset.map===key;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))}}
for(const [key,m] of Object.entries(MAPS)){
 const b=document.createElement('button'),c=document.createElement('canvas'),name=document.createElement('span');
 b.type='button';b.className='map-tile';b.dataset.map=key;b.dataset.group=group(key);b.setAttribute('aria-pressed','false');c.setAttribute('aria-hidden','true');name.textContent=m.label;thumbnail(c,m);b.append(c,name);b.addEventListener('click',()=>select(key));cards.append(b)
}
select(MAPS.med?'med':Object.keys(MAPS)[0]);
document.querySelectorAll('.filter').forEach(button=>button.addEventListener('click',()=>{const filter=button.dataset.filter;document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))});for(const card of cards.children)card.hidden=filter!=='all'&&card.dataset.group!==filter;if(filter!=='all'&&group(selected)!==filter){const first=[...cards.children].find(b=>!b.hidden);if(first)select(first.dataset.map)}}));

// Static coastline navigation. All coordinates are fictional campaign tiles.
// A voyage never travels over land, even when the shortest line crosses a peninsula.
const dist=(w,a,b)=>Math.hypot(a%w-b%w,Math.floor(a/w)-Math.floor(b/w));
function adjacentWater(g,p){const w=g.w,x=p%w;return [x?p-1:-1,x<w-1?p+1:-1,p>=w?p-w:-1,p+w<g.owner.length?p+w:-1].filter(i=>i>=0&&g.owner[i]===-2)}
export function waterLine(g,a,b){
 const w=g.w;let x=a%w,y=Math.floor(a/w),tx=b%w,ty=Math.floor(b/w),dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1,err=dx+dy,out=[];
 for(;;){const p=y*w+x;if(g.owner[p]!==-2)return null;out.push(p);if(x===tx&&y===ty)return out;
 const e=2*err,ox=x,oy=y;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}
 if(x!==ox&&y!==oy&&(g.owner[oy*w+x]!==-2||g.owner[y*w+ox]!==-2))return null;
 }
}
function compress(w,path){if(path.length<3)return path;const out=[path[0]];let lastX=0,lastY=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],x=Math.sign(b%w-a%w),y=Math.sign(Math.floor(b/w)-Math.floor(a/w));if(i>1&&(x!==lastX||y!==lastY))out.push(a);lastX=x;lastY=y}out.push(path.at(-1));return out}
function search(g,a,b,maxNodes){const w=g.w,h=g.h,water=g.owner,goal=p=>dist(w,p,b),heap=[],scores=new Map([[a,0]]),prev=new Map([[a,-1]]);
 const push=e=>{let i=heap.length;heap.push(e);while(i){const j=(i-1)>>1;if(heap[j][0]<=e[0])break;heap[i]=heap[j];i=j}heap[i]=e};
 const pop=()=>{const v=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return v};
 push([goal(a),0,a]);let steps=0;while(heap.length&&steps++<maxNodes){const [,cost,p]=pop();if(cost!==scores.get(p))continue;if(p===b){const out=[];for(let j=p;j!==-1;j=prev.get(j))out.push(j);return out.reverse()}const x=p%w,y=Math.floor(p/w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;const q=p+dx+dy*w;if(water[q]!==-2||dx&&dy&&(water[p+dx]!==-2||water[p+dy*w]!==-2))continue;const next=cost+(dx&&dy?Math.SQRT2:1);if(next>=(scores.get(q)??Infinity))continue;scores.set(q,next);prev.set(q,p);push([next+goal(q)*1.75,next,q])}}return null;
}
export function maritimeRoute(g,origin,destination,maxNodes=48000){
 if(origin===destination)return null;const start=adjacentWater(g,origin),end=adjacentWater(g,destination);if(!start.length||!end.length)return null;
 const pairs=start.flatMap(a=>end.map(b=>[a,b,dist(g.w,a,b)])).sort((a,b)=>a[2]-b[2]);let path=null;for(const [a,b] of pairs){const direct=waterLine(g,a,b);if(direct){path=direct;break}}
 if(!path)for(const [a,b] of pairs.slice(0,2)){path=search(g,a,b,maxNodes);if(path)break}
 if(!path)return null;const points=[origin,...compress(g.w,path),destination];let length=0;for(let i=1;i<points.length;i++)length+=dist(g.w,points[i-1],points[i]);return {points,length};
}

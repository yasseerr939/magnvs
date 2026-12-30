// Camera coordinates are CSS pixels; no device-pixel-ratio coupling.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const MIN_ZOOM=.85, MAX_ZOOM=24;
export function geometry(w,h,mw,mh,z,px,py){
 const fit=Math.max(.001,Math.min(w/mw,h/mh));
 const scale=Math.max(.001,fit*z);
 return {w,h,scale,fit,x:w/2-mw*scale/2+px,y:h/2-mh*scale/2+py};
}
export function bounded(w,h,mw,mh,z,px,py){
 z=clamp(z,MIN_ZOOM,MAX_ZOOM);
 const v=geometry(w,h,mw,mh,z,px,py);
 // Small overscan permits coastlines to move away from the interface.
 const mx=Math.max(0,(mw*v.scale-w)/2)+Math.min(w*.17,128);
 const my=Math.max(0,(mh*v.scale-h)/2)+Math.min(h*.17,128);
 return {zoom:z,panX:clamp(px,-mx,mx),panY:clamp(py,-my,my)};
}
export function anchorZoom(w,h,mw,mh,current,z,x,y){
 z=clamp(z,MIN_ZOOM,MAX_ZOOM);
 const ratio=z/current.zoom;
 return bounded(w,h,mw,mh,z,x-w/2+(current.panX-(x-w/2))*ratio,y-h/2+(current.panY-(y-h/2))*ratio);
}
export function focus(w,h,mw,mh,z,x,y){
 const v=geometry(w,h,mw,mh,z,0,0);
 return bounded(w,h,mw,mh,z,w/2-(v.x+x*v.scale),h/2-(v.y+y*v.scale));
}
// One stable anchor for the entire gesture, not a series of relative updates.
export function pinchCamera(w,h,mw,mh,start,from,to){
 const z=clamp(start.zoom*to.distance/Math.max(1,from.distance),MIN_ZOOM,MAX_ZOOM);
 const ratio=z/start.zoom;
 return bounded(w,h,mw,mh,z,to.x-w/2+(start.panX-(from.x-w/2))*ratio,to.y-h/2+(start.panY-(from.y-h/2))*ratio);
}
export function dragCamera(w,h,mw,mh,start,from,to){
 return bounded(w,h,mw,mh,start.zoom,start.panX+to.x-from.x,start.panY+to.y-from.y);
}
export function crossedThreshold(from,to,threshold=5){
 return Math.hypot(to.x-from.x,to.y-from.y)>=threshold;
}
export function wheelFactor(delta,mode,h){
 const px=delta*(mode===1?16:mode===2?h:1);
 return Math.exp(-clamp(px,-250,250)*.0024);
}

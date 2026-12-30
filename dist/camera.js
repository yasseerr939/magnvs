// Camera math works entirely in screen CSS pixels, independent of DPR.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function geometry(w,h,mw,mh,z,px,py){
 const fit=Math.max(.001,Math.min((w-12)/mw,(h-Math.min(104,h*.15))/mh));
 const scale=Math.max(.001,fit*z),cx=w/2,cy=h/2;
 return {w,h,scale,fit,x:cx-mw*scale/2+px,y:cy-mh*scale/2+py};
}
export function bounded(w,h,mw,mh,z,px,py){
 const v=geometry(w,h,mw,mh,z,px,py);
 // Keep at least a useful portion of the map visible even at high zoom.
 const mx=Math.max(0,(mw*v.scale-w)/2)+Math.min(w*.28,150);
 const my=Math.max(0,(mh*v.scale-h)/2)+Math.min(h*.28,150);
 return {zoom:z,panX:clamp(px,-mx,mx),panY:clamp(py,-my,my)}
}
export function anchorZoom(w,h,mw,mh,current,z,x,y){
 z=clamp(z,.65,24);
 const ratio=z/current.zoom;
 return bounded(w,h,mw,mh,z,x-w/2+(current.panX-(x-w/2))*ratio,y-h/2+(current.panY-(y-h/2))*ratio);
}
export function focus(w,h,mw,mh,z,x,y){
 const v=geometry(w,h,mw,mh,z,0,0);
 return bounded(w,h,mw,mh,z,w/2-(v.x+x*v.scale),h/2-(v.y+y*v.scale));
}

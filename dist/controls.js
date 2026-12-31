// Fixed shortcut assignments. They are independent of era and menu order.
export const BUILD_KEYS = ['city','farm','port','market','admin','mine','road','granary','academy','fort','hospital','factory','rail','power','airport','research'];
export const BUILD_LABELS = Object.fromEntries(BUILD_KEYS.map((type,i)=>[type,i<8?String(i+1):'⇧'+(i-7)]));
export const COMMANDS = {e:'expand',n:'sea',c:'construct',b:'construct',d:'diplomacy',g:'gov',f:'economy',t:'tech',m:'mini-toggle',l:'layer',r:'rank-toggle',v:'sustain',h:'home-map',Home:'home-map','0':'fit','+':'zoomin','=':'zoomin','-':'zoomout',Escape:'cancel','?':'help',p:'menu',x:'speed'};
export function shortcut({key,code,shiftKey=false,ctrlKey=false,metaKey=false,altKey=false,repeat=false}){
 if(ctrlKey||metaKey||altKey)return null;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))return {kind:'pan',key};
 if(repeat)return null;
 if(code==='Space'||key===' ')return {kind:'command',id:'pause'};
 const digit=/^(?:Digit|Numpad)([1-8])$/.exec(code||'')||/^([1-8])$/.exec(key);
 if(digit)return {kind:'build',type:BUILD_KEYS[Number(digit[1])-1+(shiftKey?8:0)]};
 const k=key?.length===1?key.toLowerCase():key;
 return COMMANDS[k]?{kind:'command',id:COMMANDS[k]}:null;
}

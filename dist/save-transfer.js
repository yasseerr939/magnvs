import {MAPS} from './maps.js';
import {deserialize,serialize,VERSION,BUILDINGS} from './engine.js?v=campaign-5';
export const SAVE_KEY='magnvs-campaign-save';
export function validateCampaign(text){
 if(typeof text!=='string'||text.length>14_000_000)throw Error('Archivo demasiado grande.');
 const raw=JSON.parse(text),m=MAPS[raw.o?.map];
 if(raw.version!==VERSION||!m||!raw.o?.rebuild||!raw.started||!Array.isArray(raw.nations)||raw.nations.length<2||raw.nations.length>101)throw Error('No es una partida compatible de MAGNVS.');
 if(![1,3].some(scale=>raw.w===m.w*scale&&raw.h===m.h*scale))throw Error('Dimensiones de mapa incorrectas.');
 const size=raw.w*raw.h,position=p=>Number.isInteger(p)&&p>=0&&p<size;
 if(!Number.isFinite(raw.time)||raw.time<0||!Array.isArray(raw.buildings)||raw.buildings.length>100000||!Array.isArray(raw.pacts)||!Array.isArray(raw.loans))throw Error('Datos de campaña incompletos.');
 for(const [id,n] of raw.nations.entries()){
  if(n.id!==id||typeof n.name!=='string'||!Number.isFinite(n.treasury)||n.treasury<0||!Number.isFinite(n.force)||n.force<0||!Array.isArray(n.orders)||n.orders.length>6||!Number.isInteger(n.era)||n.era<0||n.era>6||!n.resources||Object.keys({food:0,wood:0,ore:0,energy:0}).some(k=>!Number.isFinite(n.resources[k])||n.resources[k]<0)||n.orders.some(o=>!position(o.pos)||!Number.isFinite(o.budget)||o.budget<0))throw Error('Estado o reservas no válidos.');
 }
 for(const b of raw.buildings)if(!position(b.pos)||!Number.isInteger(b.level)||b.level<1||b.level>8||b.type!=='capital'&&!Object.hasOwn(BUILDINGS,b.type))throw Error('Construcción no válida.');
 for(const r of raw.routes||[])if(!Array.isArray(r.path)||r.path.length>size||r.path.some(p=>!position(p)))throw Error('Conexión no válida.');
 return deserialize(raw);
}
export function downloadCampaign(game){
 const data=serialize(game),blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='magnvs-'+(game.nations[0].name||'partida').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function importCampaign(input,onError){
 input.onchange=async()=>{const file=input.files?.[0];input.value='';if(!file)return;try{
  if(file.size>14_000_000)throw Error('Archivo demasiado grande.');const game=validateCampaign(await file.text());
  if(localStorage.getItem(SAVE_KEY)&&!confirm('¿Sustituir la partida guardada por '+game.nations[0].name+'? Exporta antes la actual si quieres conservarla.'))return;
  localStorage.setItem(SAVE_KEY,serialize(game));location.href='play.html?resume=1';
 }catch(error){onError(error.message||'No se pudo importar la partida.')}};
}

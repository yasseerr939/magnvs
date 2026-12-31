// Abstract public-enterprise economy. No automatic taxation or interest
// in the reconstruction. Legacy campaigns keep their original formula.
export const ECONOMIC_POLICIES = Object.freeze({
 balanced: {name:'Equilibrada',about:'Ingresos diversos y gastos moderados.',rural:1,urban:1,trade:1,supply:1,upkeep:1,wellbeing:0},
 production: {name:'Producción',about:'Más rendimiento de granjas, minas e industrias; menos actividad comercial.',rural:1.13,urban:1.12,trade:.91,supply:1.12,upkeep:1.05,wellbeing:0},
 commerce: {name:'Comercio',about:'Mayor rendimiento de puertos y acuerdos; depende de las relaciones exteriores.',rural:.93,urban:1,trade:1.22,supply:1,upkeep:1.03,wellbeing:0},
 welfare: {name:'Bienestar',about:'Más estabilidad y desarrollo urbano, a cambio de mayores gastos.',rural:.98,urban:.98,trade:1,supply:1,upkeep:1.13,wellbeing:5}
});
export const RESOURCE_NAMES={food:'Alimentos',wood:'Madera',ore:'Mineral',energy:'Energía'};
export const BASE_PRICES={food:2,wood:4,ore:6,energy:5};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const policyFor=n=>ECONOMIC_POLICIES[n.economicPolicy]||ECONOMIC_POLICIES.balanced;

// Sales of public production and operation of public buildings are separate
// from voluntary inter-state commerce. Overextended land has diminishing returns.
export function enterpriseBudget(n,{area,capital,city,urbanBonus,markets,industry,ports,roads,farms,ore,energyStress,airport,pressure,crisis,supplyReform,tradeReform}){
 const policy=policyFor(n),administration=1/Math.pow(1+Math.max(0,pressure-1)*.52,.83);
 const conditions=clamp(.65+n.stability*.0035,.65,1)*(.72+n.integration*.0028)*crisis;
 const rural=area*.062*policy.rural*administration;
 const production=(farms*9+ore*16+industry*45*(1-energyStress*.7))*policy.rural;
 const urban=(capital*47+city*32+urbanBonus*28+markets*22+roads*5+airport*18)*policy.urban;
 const enterprises=(rural+production+urban)*(1+n.era*.065)*(1+supplyReform*.02)*conditions;
 const trade=(ports*17+Math.min(n.partnerVolume,n.tradeCapacity)*(7+Math.sqrt(ports)*4)+markets*4+airport*8+n.cityRoles.trade*14)*policy.trade*crisis*(1+tradeReform*.07);
 return {enterprises,trade,rural: rural*conditions,production:production*conditions,urban:urban*conditions,base:rural+production+urban,administration};
}
export function normalizeEconomy(n){
 if(!Object.hasOwn(ECONOMIC_POLICIES,n.economicPolicy))n.economicPolicy='balanced';
 n.marketAutomation=!!n.marketAutomation;
 n.policyChangedAt=Number.isFinite(n.policyChangedAt)?n.policyChangedAt:-Infinity;
}
export function tradeVolume(g,a,b){
 const w=g.w,dx=a.capital%w-b.capital%w,dy=Math.floor(a.capital/w)-Math.floor(b.capital/w);
 const distance=Math.hypot(dx,dy)/Math.max(g.w,g.h);
 const inland=g.landmass[a.capital]===g.landmass[b.capital];
 const ports=(a.counts.port||0)>0&&(b.counts.port||0)>0;
 const air=(a.counts.airport||0)>0&&(b.counts.airport||0)>0;
 const connectivity=air?1:ports?.95:inland?clamp(1.05-distance*1.35,.24,.9):.12;
 return Math.min(5,Math.sqrt(Math.min(a.tradeCapacity,b.tradeCapacity))*.9)*connectivity;
}
export function recoverPrices(prices,seconds){
 for(const [key,base] of Object.entries(BASE_PRICES)){
  const current=Number.isFinite(prices[key])?prices[key]:base;
  prices[key]=clamp(base+(current-base)*Math.exp(-seconds/150),base*.45,base*2.7);
 }
}
export function reserveTarget(n,key){const s=n.stats;return key==='food'?Math.max(160,s.foodNeed*16):key==='energy'?Math.max(120,s.energyNeed*14):key==='wood'?250:180}
export function automatedTrade(g,n,market){
 if(!g.o.market||!n.alive||!n.area)return null;
 const s=n.stats,reserve=Math.max(360,s.cost*12);
 // Food and energy are basic needs; buy only when production cannot cover them.
 for(const key of ['food','energy']){
  const deficit=key==='food'?s.foodNeed-s.foodProduction:-s.energy,target=reserveTarget(n,key);
  if(deficit>0&&n.resources[key]<target*.8&&n.treasury>reserve){
   const quantity=Math.min(500,Math.ceil(target-n.resources[key]),Math.floor((n.treasury-reserve)/g.resourcePrice[key]));
   if(quantity>=10)return market(g,n.id,key,quantity,'buy');
  }
 }
 // Export just the surplus, never deplete a strategic reserve.
 const candidates=Object.keys(BASE_PRICES).map(key=>({key,excess:n.resources[key]-reserveTarget(n,key)*2.5})).filter(x=>x.excess>150).sort((a,b)=>b.excess*g.resourcePrice[b.key]-a.excess*g.resourcePrice[a.key]);
 if(candidates.length&&(s.net<5||n.treasury<reserve*4||candidates[0].excess>1200)){
  const {key,excess}=candidates[0];return market(g,n.id,key,Math.min(500,Math.floor(excess)),'sell');
 }
 return null;
}

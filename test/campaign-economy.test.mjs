import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {automatedTrade,recoverPrices,tradeVolume} from '../dist/economy.js';
import {validateCampaign} from '../dist/save-transfer.js';

const g=E.createGame({map:'med',bots:12,seed:1234,rebuild:true,crises:false,unrest:false,technology:true,victory:'Prosperidad'});
for(const bot of g.nations.slice(1))bot.next=1e8;
const n=g.nations[0],start=g.land.find(p=>p%g.w>400&&p%g.w<900&&Math.floor(p/g.w)>700&&E.neighbors(g,p).every(q=>g.owner[q]===-1)&&g.owner[p]===-1);
assert(E.begin(g,start));
const initial=n.area,base=n.stats.income;
assert.equal(n.stats.taxes,0);assert(n.stats.enterprises>0);
n.tax=40;E.scan(g);assert.equal(n.stats.income,base,'legacy taxes must not affect reconstruction');
const land=g.land.filter(p=>g.owner[p]===0);
function build(type){const p=land.find(p=>E.quoteBuilding(g,0,type,p).ok);assert(p!==undefined,'no plot for '+type);return E.build(g,0,type,p)}
assert(build('city').ok);assert(build('farm').ok);assert(build('market').ok);assert(n.stats.income>base);
const income=n.stats.income,food=n.stats.foodProduction;
assert(E.setEconomicPolicy(g,0,'production').ok);assert(n.stats.foodProduction>food);assert(n.stats.income>income);
assert(!E.setEconomicPolicy(g,0,'commerce').ok,'economic policy cooldown');
for(let i=0;i<180;i++)E.tick(g,1);
assert.equal(n.area,initial,'peaceful development, no land conquest');
assert(n.treasury>2000&&n.stats.net>0,'small territory supports itself');
assert(E.setEconomicPolicy(g,0,'commerce').ok);
console.log('PASS: peaceful small economy, no taxation, production and policy cooldown.',{area:n.area,income:n.stats.income,net:n.stats.net,treasury:n.treasury});

n.treasury=100000;const gold=n.treasury,wood=n.resources.wood,price=g.resourcePrice.wood;
assert(E.market(g,0,'wood',1000,'buy').ok);
assert(E.market(g,0,'wood',1000,'sell').ok);
assert(n.treasury<gold&&Math.abs(n.resources.wood-wood)<.001,'no round-trip arbitrage');
assert(Math.abs(g.resourcePrice.wood-price)<.001);
g.resourcePrice.food=5;recoverPrices(g.resourcePrice,150);assert(g.resourcePrice.food<5&&g.resourcePrice.food>2);
n.resources.food=0;n.stats.foodNeed=120;n.stats.foodProduction=10;
assert(automatedTrade(g,n,E.market)?.ok);assert(n.resources.food>0);
console.log('PASS: market spread, dynamic price recovery, food automation.');

const rival=g.nations[1];g.relations['0:1']=78;
const previousTrade=n.stats.trade;
assert(E.diplomacy(g,0,1,'trade').ok);assert(E.treaty(g,0,1).trade);assert(n.stats.trade>previousTrade);
assert(E.diplomacy(g,0,1,'trade').ok);assert(E.treaty(g,0,1).trade,'repeated request does not cancel');
assert(E.diplomacy(g,0,1,'peace').ok);assert(!E.diplomacy(g,0,1,'cancelPeace').ok,'minimum treaty term');
assert(E.diplomacy(g,0,1,'gift').ok);assert(!E.diplomacy(g,0,1,'gift').ok);
rival.treasury=100000;assert(E.diplomacy(g,0,1,'borrow',300).ok);assert(E.diplomacy(g,0,1,'borrow',400).ok);
const reserve=n.treasury;assert(E.diplomacy(g,0,1,'repay',700).ok);assert.equal(n.treasury,reserve-700);assert(!g.loans.some(l=>l.to===0&&l.from===1));
assert(E.diplomacy(g,0,1,'cancelTrade').ok);assert(!E.treaty(g,0,1).trade);
console.log('PASS: explicit treaty cancellation, truce lock, gifts and multiple interest-free loans.');

n.marketAutomation=true;const data=E.serialize(g);const restored=validateCampaign(data);assert.equal(restored.nations[0].economicPolicy,'commerce');assert(restored.nations[0].marketAutomation);assert(E.treaty(restored,0,1).peace);assert.equal(restored.nations[0].area,initial);
assert.throws(()=>validateCampaign('{}'));
let bad=JSON.parse(data);bad.nations[0].treasury=-100;assert.throws(()=>validateCampaign(JSON.stringify(bad)));
const goal=E.prosperityGoal(g);assert(!goal.ready);assert.equal(goal.goals.length,7);
console.log('PASS: export/import validation and prosperity goal.');
// Historical progression requires time, knowledge and prerequisites and can be suspended.
n.era=0;n.eraSince=0;n.tech=E.eraProgress(g,n).required;n.holdEra=true;g.time=E.eraProgress(g,n).required+1;
E.tick(g,1);assert.equal(n.era,0);
n.holdEra=false;E.tick(g,1);assert.equal(n.era,1);
n.era=3;assert.equal(E.quoteBuilding(g,0,'factory',n.capital).why,'Disponible en la era Industrial.');
console.log('PASS: optional era hold and industrial-era manufacturing.');

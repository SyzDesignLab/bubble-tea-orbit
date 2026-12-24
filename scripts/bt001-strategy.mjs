// Reproducible one-day policy comparison; only visible current orders/inventory used when planning.
// Run from repository root with Node 24: node scripts/bt001-strategy.mjs
import {applyAction,createGame,DRINKS,INGREDIENTS,PORTS,inspectPorts,refillQuote,summarize} from '../src/game.ts';
import assert from 'node:assert/strict';
const rings=['tea','flavor','topping'];
const subsets=Array.from({length:7},(_,i)=>PORTS.filter((_,j)=>(i+1)&(1<<j)));
const exact=(ids)=>ids.slice().sort().join('|');
const recipes=new Map(Object.entries(DRINKS).map(([id,d])=>[exact(d.ingredients),id]));
const steps=[0,1,2,3,-2,-1];
const offsets=Array.from({length:216},(_,i)=>[steps[Math.floor(i/36)],steps[Math.floor(i/6)%6],steps[i%6]]);
const metrics=s=>({...s.stats,cash:s.cash,turns:s.turns,...summarize(s)});
const getRotationPlan=(os)=>os.flatMap((o,k)=>Array.from({length:Math.abs(o)},()=>({type:'rotate',ring:rings[k],direction:Math.sign(o)})));
function allowedPorts(state,ports) {
  const wanted=state.orders.map(o=>o.drink);
  for(const port of ports){
    const drink=recipes.get(exact(rings.flatMap(r=>state.rings[r][port].items.map(i=>i.id))));
    const j=wanted.indexOf(drink);
    if(j<0)return false;
    wanted.splice(j,1);
  }
  return true;
}
function execute(s,a){let r=applyAction(s,a);return r.ok?r.state:null}
function candidatePlan(original,rotated,rotationPlan,ports){
  if(!allowedPorts(rotated,ports))return null;
  let state=rotated, actions=rotationPlan.slice();
  // Do missing-only purchases after alignment, using long-lived stock first.
  // Re-evaluate after every paid action because an existing ingredient may expire.
  while(state.turns>1){
    const missing=[];
    for(const port of ports)for(const ring of rings){
      if(state.rings[ring][port].items.some(i=>i.freshness<=0)){
        const quote=refillQuote(state,ring,port);
        if(!quote.valid)return null;
        missing.push({ring,index:port,life:Math.min(...quote.missing.map(id=>INGREDIENTS[id].life))});
      }
    }
    if(!missing.length)break;
    missing.sort((a,b)=>b.life-a.life); 
    const {ring,index}=missing[0],action={type:'refill',ring,index};
    state=execute(state,action);if(!state)return null;
    actions.push(action);
  }
  const valid=inspectPorts(state);if(!ports.every(p=>valid.some(v=>v.index===p&&v.valid)))return null;
  // Record expected sale using visible state before make. No inspection of generated orders or PRNG.
  let value=ports.reduce((sum,p)=>sum+DRINKS[valid.find(v=>v.index===p).drink].price,0);
  let bonus=ports.length===3?15:ports.length===2?5:0;
  const make={type:'make',ports};
  const after=execute(state,make);if(!after)return null;
  actions.push(make);
  const purchase=state.stats.purchases-original.stats.purchases;
  const waste=after.stats.waste-original.stats.waste;
  return {actions,cups:ports.length,value,bonus,waste,purchase,net:value+bonus-purchase};
}
function compare(a,b,policy) {
  if(policy==='single')return a.actions.length-b.actions.length||b.net-a.net||a.waste-b.waste;
  if(policy==='batch')return b.cups-a.cups||a.actions.length-b.actions.length||b.net-a.net||a.waste-b.waste;
  // Reduce spoilage per completed cup and then favor net contribution per action.
  return a.waste/a.cups-b.waste/b.cups||b.net/b.actions.length-a.net/a.actions.length||a.actions.length-b.actions.length||b.cups-a.cups;
}
function bestPlan(state,policy){
  let best=null;
  for(const os of offsets){
    const rotations=getRotationPlan(os);
    if(rotations.length+1>state.turns)continue;
    let rotated=state;
    for(const a of rotations)rotated=execute(rotated,a);
    if(!rotated)continue;
    for(const ports of subsets){
      if(policy==='single'&&ports.length!==1)continue;
      const c=candidatePlan(state,rotated,rotations,ports);
      if(c&&(!best||compare(c,best,policy)<0))best=c;
    }
  }
  return best;
}
export function runStrategy(policy,seed=25){
 let state=createGame(seed),trace=[],drinkCounts=Object.fromEntries(Object.keys(DRINKS).map(id=>[id,0])),batchSizes=[0,0,0];
 while(state.turns>0){
   const plan=bestPlan(state,policy);
   const actions=plan?.actions??[{type:'rotate',ring:'tea',direction:1}]; // No sale feasible in time: burn one legitimate turn, re-evaluate
   for(const a of actions){
     const old=state;
     if(a.type==='make'){
       for(const index of a.ports){const p=inspectPorts(state).find(p=>p.index===index);drinkCounts[p.drink]++}
       batchSizes[a.ports.length-1]++;
     }
     const r=applyAction(state,a);assert.equal(r.ok,true,r.message);state=r.state;
     assert.equal(old.turns-state.turns,1);
     assert.equal(state.cash,300-state.stats.purchases+state.stats.sales+state.stats.batchBonus);
     assert.equal(state.orders.length,3);assert.equal(new Set(state.orders.map(o=>o.id)).size,3);
     trace.push({action:a,turn:40-state.turns,...metrics(state)});
   }
 }
 assert.equal(trace.length,40);
 return {policy,seed,...metrics(state),drinkCounts,batchSizes,trace};
}
if(import.meta.url===new URL(process.argv[1],'file://').href){
 for(const policy of ['single','batch','waste']){
   const {trace,...result}=runStrategy(policy,25);
   console.log(JSON.stringify(process.argv.includes('--trace')?{...result,trace}:result));
 }
}

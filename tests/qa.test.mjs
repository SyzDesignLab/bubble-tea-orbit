import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,applyAction,inspectPorts,refillQuote,summarize,DRINKS,INGREDIENTS} from '../src/game.ts';

const rings=['tea','flavor','topping'];
const portIndices=[0,2,4];
const cost={
 blackTea:5,greenTea:5,creamer:4,passionFruit:8,plum:5,probiotic:8,pearl:5,coconut:4,
};
const life={
 blackTea:12,greenTea:12,creamer:16,passionFruit:12,plum:16,probiotic:10,pearl:8,coconut:14,
};
const recipe={
 milkTea:['blackTea','creamer','pearl'],plumGreen:['greenTea','plum'],blackTea:['blackTea'],
 passionQQ:['greenTea','passionFruit','pearl','coconut'],yakultGreen:['greenTea','probiotic'],
};
const price={milkTea:40,plumGreen:30,blackTea:20,passionQQ:50,yakultGreen:35};
const exact=ids=>[...ids].sort().join('|');
const recipeBySet=new Map(Object.entries(recipe).map(([id,ingredients])=>[exact(ingredients),id]));
const countLive=s=>rings.flatMap(r=>s.rings[r].flatMap(x=>x.items)).filter(x=>x.freshness>0).reduce((n,i)=>n+cost[i.id],0);
const itemsAt=(s,i)=>rings.flatMap(r=>s.rings[r][i].items);
const independentDrink=(s,i)=>itemsAt(s,i).some(x=>x.freshness<=0)?null:recipeBySet.get(exact(itemsAt(s,i).map(x=>x.id)))??null;
const deepFreeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(deepFreeze);}return x};
function checkState(s){
 assert.equal(s.cash,300-s.stats.purchases+s.stats.sales+s.stats.batchBonus);
 assert.ok(Number.isSafeInteger(s.cash)&&s.cash>=0);
 assert.equal(summarize(s).netCash,s.cash-300);
 assert.equal(summarize(s).remainingValue,countLive(s));
 assert.equal(s.orders.length,3);
 assert.equal(new Set(s.orders.map(o=>o.id)).size,3);
 assert.equal(s.stats.rotations+s.stats.batches+s.stats.refills,40-s.turns);
 for(const r of rings){assert.equal(s.rings[r].length,6);for(const slot of s.rings[r])for(const i of slot.items)
   assert.ok(Number.isInteger(i.freshness)&&i.freshness>=0&&i.freshness<=life[i.id]);
 }
 for(const p of inspectPorts(s)){
   assert.equal(p.drink,independentDrink(s,p.index));
   assert.equal(p.valid,s.turns>0&&p.drink!==null&&s.orders.some(o=>o.drink===p.drink));
 }
 for(const r of rings)for(let i=0;i<6;i++){
   const q=refillQuote(s,r,i),missing=s.rings[r][i].items.filter(x=>x.freshness===0).map(x=>x.id);
   assert.deepEqual(q.missing,missing);
   assert.equal(q.cost,missing.reduce((n,id)=>n+cost[id],0));
   assert.equal(q.valid,s.turns>0&&missing.length>0&&s.cash>=q.cost);
 }
}
function expectedAction(s,a){
 if(!s.turns)return null;
 const nextRings=structuredClone(s.rings);
 let purchase=0,sale=0,waste=0,cogs=0,cups=0,bonus=0;
 const remainingOrders=s.orders.slice();
 const refillIndices=[];
 if(a.type==='rotate'){
   if(!rings.includes(a.ring)||![1,-1].includes(a.direction))return null;
   const source=s.rings[a.ring]; nextRings[a.ring]=Array.from({length:6},(_,i)=>structuredClone(source[(i-a.direction+6)%6]));
 }else if(a.type==='refill'){
   if(!rings.includes(a.ring)||!Number.isInteger(a.index)||a.index<0||a.index>5)return null;
   nextRings[a.ring][a.index].items.forEach((x,i)=>{if(!x.freshness){purchase+=cost[x.id];refillIndices.push(i)}});
   if(!purchase||purchase>s.cash)return null;
 }else if(a.type==='make'){
   if(!Array.isArray(a.ports)||!a.ports.length||new Set(a.ports).size!==a.ports.length||!a.ports.every(i=>portIndices.includes(i)))return null;
   for(const p of [...a.ports].sort((a,b)=>a-b)){
     const type=independentDrink(s,p),oi=remainingOrders.findIndex(o=>o.drink===type);
     if(!type||oi<0)return null;
     remainingOrders.splice(oi,1); sale+=price[type]; cups++;
     for(const r of rings)for(const x of nextRings[r][p].items){ cogs+=cost[x.id];x.freshness=0}
   }
   bonus=cups===3?15:cups===2?5:0;
 }else return null;
 for(const r of rings)for(const slot of nextRings[r])for(const x of slot.items)if(x.freshness>0){
   x.freshness--;if(!x.freshness)waste+=cost[x.id];
 }
 if(a.type==='refill')for(const index of refillIndices){let x=nextRings[a.ring][a.index].items[index];x.freshness=life[x.id]}
 return {nextRings,purchase,sale,waste,cogs,cups,bonus,remainingOrders};
}
function checkAction(s,a){
 const expected=expectedAction(s,a),snapshot=structuredClone(s);
 deepFreeze(s);
 const result=applyAction(s,a);
 assert.deepEqual(s,snapshot);
 if(!expected){assert.equal(result.ok,false,JSON.stringify(a));assert.strictEqual(result.state,s);return s}
 assert.equal(result.ok,true,result.message);
 const n=result.state;
 assert.notStrictEqual(n,s);
 assert.equal(n.turns,s.turns-1);
 assert.deepEqual(n.rings,expected.nextRings);
 for(const [stat,key] of [['purchases','purchase'],['sales','sale'],['waste','waste'],['cups','cups'],['batchBonus','bonus']])
  assert.equal(n.stats[stat]-s.stats[stat],expected[key]);
 assert.equal(countLive(n),countLive(s)+expected.purchase-expected.cogs-expected.waste,'inventory conservation');
 assert.equal(n.cash,s.cash+expected.sale+expected.bonus-expected.purchase,'cash delta');
 assert.equal(n.stats.rotations-s.stats.rotations,a.type==='rotate'?1:0);
 assert.equal(n.stats.refills-s.stats.refills,a.type==='refill'?1:0);
 assert.equal(n.stats.batches-s.stats.batches,a.type==='make'?1:0);
 assert.deepEqual(n.orders.slice(0,expected.remainingOrders.length),expected.remainingOrders,'old orders preserved');
 assert.equal(n.nextOrderId-s.nextOrderId,expected.cups);
 assert.deepEqual(n.orders.slice(expected.remainingOrders.length).map(o=>o.id),Array.from({length:expected.cups},(_,i)=>s.nextOrderId+i),'unique appended IDs');
 if(a.type!=='make')assert.equal(n.seed,s.seed);
 checkState(n);return n;
}
test('independent spec constants and exhaustive fresh ring alignment recipe table',()=>{
 assert.deepEqual(Object.fromEntries(Object.entries(INGREDIENTS).map(([id,x])=>[id,x.cost])),cost);
 assert.deepEqual(Object.fromEntries(Object.entries(INGREDIENTS).map(([id,x])=>[id,x.life])),life);
 assert.deepEqual(Object.fromEntries(Object.entries(DRINKS).map(([id,x])=>[id,x.price])),price);
 const base=createGame(),seen=new Set();
 for(let i=0;i<216;i++){
  const s=structuredClone(base),os=[Math.floor(i/36),Math.floor(i/6)%6,i%6];
  for(let j=0;j<rings.length;j++){const r=rings[j],arr=s.rings[r];s.rings[r]=Array.from({length:6},(_,k)=>arr[(k-os[j]+6)%6])}
  for(const p of inspectPorts(s)){assert.equal(p.drink,independentDrink(s,p.index));if(p.drink)seen.add(p.drink)}
 }
 assert.deepEqual([...seen].sort(),Object.keys(recipe).sort());
});
test('same initial state: three drinks in first action vs three separate sales are not double-charged',()=>{
 let a=createGame(),b=createGame();
 a=checkAction(a,{type:'make',ports:[0,2,4]});
 for(const p of [0,2,4])b=checkAction(b,{type:'make',ports:[p]});
 assert.equal(a.cash-b.cash,15);assert.equal(a.turns-b.turns,2);
 assert.equal(a.stats.purchases,74);assert.equal(b.stats.purchases,74);
});
test('model-based action/accounting checks across 12 seeded campaigns, 480 successful actions with invalid attempts',()=>{
 let accepted=0,rejected=0;
 for(let seed=1;seed<=12;seed++){
  let s=createGame(seed),rng=seed*71;
  const random=n=>{rng=(Math.imul(rng,1103515245)+12345)>>>0;return rng%n;};
  // Ensure each campaign checks production and all five basic paths progressively.
  s=checkAction(s,{type:'make',ports:[0,2,4]});accepted++;
  while(s.turns){
   let r=rings[random(3)],i=random(6);
   const a=[{type:'rotate',ring:r,direction:random(2)?1:-1},
            {type:'refill',ring:r,index:i},{type:'make',ports:[portIndices[random(3)]]},
            {type:'make',ports:[0,2]},{type:'make',ports:[4,4]},
            {type:'refill',ring:r,index:-1},{type:'rotate',ring:r,direction:0}][random(7)];
   let n=checkAction(s,a);
   if(n===s){rejected++;n=checkAction(s,{type:'rotate',ring:r,direction:1})}
   assert.notStrictEqual(n,s);accepted++;s=n;
  }
  for(const a of [{type:'make',ports:[0]},{type:'refill',ring:'tea',index:0},{type:'rotate',ring:'tea',direction:1}])assert.strictEqual(checkAction(s,a),s);
 }
 assert.equal(accepted,480);assert.ok(rejected>0);
});
test('candidate order cannot be used during same batch, even if generated drink is an exact match',()=>{
 const s=createGame(500);
 s.rings.tea[2].items[0].id='blackTea';s.rings.flavor[2].items=[];
 assert.equal(inspectPorts(s).filter(p=>p.drink==='blackTea'&&p.valid).length,2);
 assert.strictEqual(checkAction(s,{type:'make',ports:[2,4]}),s);
 const after=checkAction(s,{type:'make',ports:[2]});
 assert.equal(after.orders.at(-1).drink,'blackTea');
 assert.equal(after.stats.cups,1);
 const second=checkAction(after,{type:'make',ports:[4]});
 assert.equal(second.stats.cups,2);
});
test('one-turn final partial topping purchase: paid missing pearl, coconut expires separately, last-turn value retained',()=>{
 const s=createGame();s.turns=1;s.stats.rotations=39;
 const [pearl,coconut]=s.rings.topping[1].items;pearl.freshness=0;coconut.freshness=1;
 const after=checkAction(s,{type:'refill',ring:'topping',index:1});
 assert.equal(after.turns,0);assert.equal(after.stats.waste,4);
 assert.equal(after.stats.purchases,79);
 assert.deepEqual(after.rings.topping[1].items.map(x=>x.freshness),[8,0]);
 assert.strictEqual(checkAction(after,{type:'refill',ring:'topping',index:1}),after);
});

test('three reproducible visible-order policies complete 40 turns and default seed reaches all five drinks',async()=>{
 const {runStrategy}=await import('../scripts/bt001-strategy.mjs');
 for(const [policy,cash,cups,bonus,waste] of [['single',565,14,0,27],['batch',675,16,60,27],['waste',653,16,40,27]]){
   const run=runStrategy(policy,25);
   assert.equal(run.trace.length,40);assert.equal(run.turns,0);
   assert.equal(run.cash,cash);assert.equal(run.cups,cups);assert.equal(run.batchBonus,bonus);assert.equal(run.waste,waste);
   if(policy==='batch')assert.ok(Object.values(run.drinkCounts).every(count=>count>0));
 }
});

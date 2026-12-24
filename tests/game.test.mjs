import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, createGame, DRINKS, INGREDIENTS, inspectPorts, PORTS, refillQuote, summarize } from '../src/game.ts';

function go(state, action) {
  const result = applyAction(state, action);
  assert.equal(result.ok, true, result.message);
  return result.state;
}
function fail(state, action, matcher) {
  const before = structuredClone(state);
  const result = applyAction(state, action);
  assert.equal(result.ok, false);
  assert.strictEqual(result.state, state);
  assert.deepEqual(state, before);
  if (matcher) assert.match(result.message, matcher);
}
function rotate(state, ring, direction = 1) {
  return go(state, { type: 'rotate', ring, direction });
}
function ids(state, ring) {
  return state.rings[ring].map(s => s.items.map(i => i.id));
}
function orderPort(state, index) {
  return inspectPorts(state).find(p => p.index === index);
}
function accounting(state) {
  assert.equal(state.cash, 300 - state.stats.purchases + state.stats.sales + state.stats.batchBonus);
  assert.equal(summarize(state).netCash, state.cash - 300);
  assert.equal(40 - state.turns, state.stats.rotations + state.stats.batches + state.stats.refills);
  assert.equal(new Set(state.orders.map(o => o.id)).size, 3);
  for (const slots of Object.values(state.rings)) {
    assert.equal(slots.length, 6);
    for (const { items } of slots) for (const item of items) {
      assert.ok(Number.isInteger(item.freshness) && item.freshness >= 0 && item.freshness <= INGREDIENTS[item.id].life);
    }
  }
}

test('exact initial inventory, prices, lifetimes, three orders and 74 paid once', () => {
  const s = createGame();
  assert.deepEqual(ids(s, 'tea'), [['blackTea'], ['greenTea'], ['greenTea'], ['blackTea'], ['blackTea'], ['greenTea']]);
  assert.deepEqual(ids(s, 'flavor'), [['creamer'], ['passionFruit'], ['plum'], ['probiotic'], [], []]);
  assert.deepEqual(ids(s, 'topping'), [['pearl'], ['pearl', 'coconut'], [], [], [], ['pearl']]);
  assert.deepEqual(Object.fromEntries(Object.entries(INGREDIENTS).map(([id, i]) => [id, [i.cost, i.life]])), {
    blackTea:[5,12], greenTea:[5,12], creamer:[4,16], passionFruit:[8,12], plum:[5,16],
    probiotic:[8,10], pearl:[5,8], coconut:[4,14],
  });
  assert.deepEqual(Object.fromEntries(Object.entries(DRINKS).map(([id, d]) => [id, d.price])), {
    milkTea:40, plumGreen:30, blackTea:20, passionQQ:50, yakultGreen:35,
  });
  assert.deepEqual(PORTS, [0,2,4]);
  assert.deepEqual(s.orders.map(o => o.drink), ['milkTea','plumGreen','blackTea']);
  assert.equal(s.cash, 226);
  assert.equal(s.turns, 40);
  assert.equal(s.stats.purchases, 74);
  assert.deepEqual(summarize(s), {remainingValue:74, netCash:-74});
  assert.deepEqual(inspectPorts(s).map(p => [p.index,p.drink,p.valid]), [[0,'milkTea',true],[2,'plumGreen',true],[4,'blackTea',true]]);
  accounting(s);
});

test('all three six-slot rings rotate clockwise/counterclockwise independently, wrap and do not mutate', () => {
  for (const ring of ['tea','flavor','topping']) {
    const s = createGame();
    const before = structuredClone(s);
    const initial = ids(s, ring);
    let next = rotate(s, ring);
    assert.deepEqual(s, before);
    assert.deepEqual(ids(next, ring), [initial[5], ...initial.slice(0,5)]);
    assert.equal(next.turns, 39);
    for (const other of ['tea','flavor','topping'].filter(x => x !== ring)) assert.deepEqual(ids(next, other), ids(s, other));
    next = rotate(next, ring, -1);
    assert.deepEqual(ids(next,ring), initial);
    assert.equal(next.turns,38);
    for (let n=0;n<6;n++) next = rotate(next,ring,-1);
    assert.deepEqual(ids(next,ring),initial);
    assert.equal(next.turns,32);
    accounting(next);
  }
});

test('invalid discrete rotations and invalid output selections are costless', () => {
  const s = createGame();
  fail(s,{type:'rotate',ring:'tea',direction:0},/旋轉/);
  fail(s,{type:'rotate',ring:'unknown',direction:1},/旋轉/);
  for (const ports of [[],[0,0],[1],[6],[0,2,4,4],[0,2,9]]) fail(s,{type:'make',ports},/出杯口/);
});

test('first operation succeeds as triple batch; exact single and double bonus, no repeated fees', () => {
  for (const [ports, sales, bonus, cups, remainingValue] of [
    [[0],40,0,1,60], [[0,2],70,5,2,50], [[0,2,4],90,15,3,45],
  ]) {
    const s = createGame();
    const next = go(s,{type:'make',ports});
    assert.equal(next.cash,226+sales+bonus);
    assert.equal(next.stats.sales,sales);
    assert.equal(next.stats.batchBonus,bonus);
    assert.equal(next.stats.purchases,74);
    assert.equal(next.stats.cups,cups);
    assert.equal(next.stats.batches,1);
    assert.equal(next.stats.waste,0);
    assert.equal(next.turns,39);
    assert.equal(summarize(next).remainingValue,remainingValue);
    const sold = new Set(ports.map(p=>p===0?1:p===2?2:3));
    assert.ok(next.orders.every(o => !sold.has(o.id)));
    assert.equal(s.turns,40);
    accounting(next);
  }
});

test('all five approved drinks reachable via actual actions and deterministic replacement orders', () => {
  // Seed 7 offers both remaining drink types after the initial three-cup order.
  let s = go(createGame(7),{type:'make',ports:[0,2,4]});
  assert.deepEqual(s.orders.map(o=>o.drink), ['plumGreen','yakultGreen','passionQQ']);
  for (const ring of ['tea','flavor','topping']) s = rotate(s,ring);
  assert.deepEqual([orderPort(s,2).drink,orderPort(s,2).valid],['passionQQ',true]);
  const topping = s.rings.topping[2].items;
  assert.deepEqual(topping.map(i=>i.id), ['pearl','coconut']);
  assert.equal(topping[0].freshness,4);
  assert.equal(topping[1].freshness,10);
  s = go(s,{type:'make',ports:[2]});
  assert.deepEqual(s.rings.topping[2].items.map(i=>i.freshness),[0,0]);
  assert.deepEqual(refillQuote(s,'topping',2).missing,['pearl','coconut']);
  assert.equal(refillQuote(s,'topping',2).cost,9);
  s = rotate(rotate(s,'tea',-1),'tea',-1);
  assert.deepEqual([orderPort(s,4).drink,orderPort(s,4).valid],['yakultGreen',true]);
  s = go(s,{type:'make',ports:[4]});
  assert.equal(s.stats.cups,5);
  assert.equal(s.stats.sales,175);
  assert.equal(s.stats.batchBonus,15);
  assert.equal(s.cash,416);
  assert.equal(s.turns,32);
  accounting(s);
});

test('recipes are exact, reject extras and configured but depleted components', () => {
  const s = createGame();
  assert.equal(orderPort(s,4).drink,'blackTea');
  assert.deepEqual(s.rings.flavor[4].items,[]);
  assert.equal(refillQuote(s,'flavor',4).valid,false);
  assert.match(refillQuote(s,'flavor',4).reason,/無添加/);
  const extra = structuredClone(s);
  extra.rings.topping[4].items = [{id:'pearl',freshness:5}];
  assert.equal(orderPort(extra,4).drink,null);
  fail(extra,{type:'make',ports:[0,4]},/配方/);
  // An exhausted extra ingredient is not magically transformed into "無添加".
  extra.rings.topping[4].items[0].freshness=0;
  assert.match(orderPort(extra,4).reason,/缺料/);
  fail(extra,{type:'make',ports:[4]},/缺料/);
  const depleted = go(s,{type:'make',ports:[0]});
  assert.match(orderPort(depleted,0).reason,/缺料/);
  fail(depleted,{type:'make',ports:[0]},/缺料/);
});

test('whole batch is transactional: insufficient duplicated orders fail without consuming, replenishing, or aging', () => {
  const s = createGame(500);
  // With seed 500 the first replacement after a black tea sale is also black tea.
  // This fixture has two independently qualifying ports and only one black-tea order.
  s.rings.tea[2].items[0].id='blackTea';
  s.rings.flavor[2].items=[];
  assert.equal(orderPort(s,2).valid,true);
  assert.equal(orderPort(s,4).valid,true);
  fail(s,{type:'make',ports:[2,4]},/訂單不足/);
  const one = go(s,{type:'make',ports:[2]});
  assert.equal(one.orders.at(-1).drink,'blackTea');
  assert.equal(one.stats.cups,1);
  assert.equal(one.turns,39);
  // Two distinct existing orders CAN be fulfilled together, even for identical recipes.
  const twoOrders = structuredClone(s);
  twoOrders.orders[1].drink='blackTea';
  const two = go(twoOrders,{type:'make',ports:[2,4]});
  assert.equal(two.stats.cups,2);
  assert.equal(two.stats.sales,40);
  assert.equal(two.stats.batchBonus,5);
  assert.ok(two.orders.every(o=>o.id!==2&&o.id!==3));
  accounting(two);
});

test('freshness 1 may be used before aging; consumed materials are not counted as spoilage', () => {
  const s = createGame();
  for (const ring of ['tea','flavor','topping']) for(const i of s.rings[ring][0].items) i.freshness=1;
  s.rings.topping[5].items[0].freshness=1;
  const made = go(s,{type:'make',ports:[0]});
  assert.equal(made.stats.waste,5); // only unconsumed topping 5
  assert.equal(made.stats.sales,40);
  assert.equal(made.rings.topping[0].items[0].freshness,0);
  assert.equal(made.rings.topping[5].items[0].freshness,0);
  assert.equal(made.cash,266);
  const later = rotate(made,'tea');
  assert.equal(later.stats.waste,5); // no repeated write-off
  accounting(later);
});

test('complex topping components expire and refill individually; existing coconut ages on pearl refill', () => {
  let s=createGame();
  for(let n=0;n<8;n++) s=rotate(s,'tea');
  assert.deepEqual(s.rings.topping[1].items.map(i=>i.freshness),[0,6]);
  assert.equal(s.stats.waste,15);
  assert.equal(s.cash,226);
  assert.deepEqual(refillQuote(s,'topping',1).missing,['pearl']);
  assert.equal(refillQuote(s,'topping',1).cost,5);
  const next=go(s,{type:'refill',ring:'topping',index:1});
  assert.deepEqual(next.rings.topping[1].items.map(i=>i.freshness),[8,5]);
  assert.equal(next.cash,221);
  assert.equal(next.stats.purchases,79);
  assert.equal(next.turns,31);
  fail(next,{type:'refill',ring:'topping',index:1},/仍有效/);
  accounting(next);
});

test('new material is fresh after aging; coconut expiring during a pearl-only order is not included free', () => {
  let s=createGame();
  for(let n=0;n<13;n++) s=rotate(s,'tea');
  assert.deepEqual(s.rings.topping[1].items.map(i=>i.freshness),[0,1]);
  const beforeWaste=s.stats.waste;
  const next=go(s,{type:'refill',ring:'topping',index:1});
  assert.deepEqual(next.rings.topping[1].items.map(i=>i.freshness),[8,0]);
  assert.equal(next.stats.waste,beforeWaste+4);
  assert.equal(next.stats.purchases,79);
  const refillCoconut=go(next,{type:'refill',ring:'topping',index:1});
  assert.deepEqual(refillCoconut.rings.topping[1].items.map(i=>i.freshness),[7,14]);
  assert.equal(refillCoconut.stats.purchases,83);
  accounting(refillCoconut);
});

test('empty, affordable/full/insufficient and invalid refill cases are atomic', () => {
  const s = createGame();
  fail(s,{type:'refill',ring:'flavor',index:4},/無添加/);
  fail(s,{type:'refill',ring:'tea',index:0},/仍有效/);
  fail(s,{type:'refill',ring:'tea',index:6},/無效/);
  let after = go(s,{type:'make',ports:[0]});
  after.cash=4;
  assert.equal(refillQuote(after,'tea',0).cost,5);
  fail(after,{type:'refill',ring:'tea',index:0},/資金不足/);
  after.cash=5;
  const exact=go(after,{type:'refill',ring:'tea',index:0});
  assert.equal(exact.cash,0);
  assert.equal(exact.rings.tea[0].items[0].freshness,12);
});

test('fixed seed replacement sequence and restart, no ambient randomness', () => {
  const play = seed => go(createGame(seed),{type:'make',ports:[4,0,2]});
  assert.deepEqual(play(7),play(7));
  assert.notDeepEqual(play(7).orders,play(25).orders);
  assert.deepEqual(play(7),go(createGame(7),{type:'make',ports:[0,2,4]}));
  assert.deepEqual(createGame(),createGame(25));
  assert.deepEqual(createGame(),createGame());
  assert.equal(createGame().turns,40);
  assert.equal(createGame().cash,226);
});

test('last turn succeeds atomically, then all actions are rejected and accounting holds', () => {
  // Use 39 actual actions, and refill on last turn.
  let s=createGame();
  for(let n=0;n<39;n++) s=rotate(s,'tea');
  assert.equal(s.turns,1);
  const last=go(s,{type:'refill',ring:'tea',index:0});
  assert.equal(last.turns,0);
  assert.equal(last.rings.tea[0].items[0].freshness,12);
  assert.equal(last.stats.purchases,79);
  assert.ok(inspectPorts(last).every(p=>!p.valid));
  fail(last,{type:'rotate',ring:'tea',direction:1},/營業已結束/);
  fail(last,{type:'refill',ring:'flavor',index:0},/營業已結束/);
  fail(last,{type:'make',ports:[0]},/營業已結束/);
  accounting(last);
  // separate boundary fixture: making on the last turn is credited before closing.
  const finalMake=createGame();
  finalMake.turns=1;
  finalMake.stats.rotations=39;
  const settled=go(finalMake,{type:'make',ports:[0,2,4]});
  assert.equal(settled.turns,0);
  assert.equal(settled.cash,331);
  assert.equal(settled.stats.cups,3);
  accounting(settled);
});

// BT-001 prototype domain. No time, DOM or random side effects.
// Configured ingredients stay in their slots after consumption/spoilage (freshness 0).
// Intentional "無" is represented by an empty items array, never a depleted item.
export type Ring = 'tea' | 'flavor' | 'topping';
export type IngredientId = 'blackTea' | 'greenTea' | 'creamer' | 'passionFruit' | 'plum' | 'probiotic' | 'pearl' | 'coconut';
export type DrinkId = 'milkTea' | 'plumGreen' | 'blackTea' | 'passionQQ' | 'yakultGreen';
export type Item = { id: IngredientId; freshness: number };
export type Slot = { items: Item[] };
export type Order = { id: number; drink: DrinkId };
export type Stats = {
  sales: number; batchBonus: number; purchases: number; waste: number;
  cups: number; rotations: number; batches: number; refills: number;
};
export type GameState = {
  rings: Record<Ring, Slot[]>; orders: Order[]; cash: number;
  turns: number; seed: number; nextOrderId: number; stats: Stats;
};
export type Action =
  | { type: 'rotate'; ring: Ring; direction: 1 | -1 }
  | { type: 'make'; ports: number[] }
  | { type: 'refill'; ring: Ring; index: number };
type ActionResult = { ok: boolean; state: GameState; message: string };
type PortStatus = { index: number; drink: DrinkId | null; valid: boolean; reason: string };
type RefillQuote = { cost: number; missing: IngredientId[]; valid: boolean; reason: string };

export const INGREDIENTS: Record<IngredientId, { name: string; cost: number; life: number }> = {
  blackTea: { name: '紅茶', cost: 5, life: 12 },
  greenTea: { name: '綠茶', cost: 5, life: 12 },
  creamer: { name: '奶精', cost: 4, life: 16 },
  plum: { name: '梅子汁', cost: 5, life: 16 },
  passionFruit: { name: '百香果汁', cost: 8, life: 12 },
  probiotic: { name: '乳酸菌飲料', cost: 8, life: 10 },
  pearl: { name: '珍珠', cost: 5, life: 8 },
  coconut: { name: '椰果', cost: 4, life: 14 },
};
export const DRINKS: Record<DrinkId, { name: string; price: number; ingredients: IngredientId[] }> = {
  milkTea: { name: '珍珠奶茶', price: 40, ingredients: ['blackTea', 'creamer', 'pearl'] },
  plumGreen: { name: '梅子綠茶', price: 30, ingredients: ['greenTea', 'plum'] },
  blackTea: { name: '紅茶', price: 20, ingredients: ['blackTea'] },
  passionQQ: { name: '百香果QQ', price: 50, ingredients: ['greenTea', 'passionFruit', 'pearl', 'coconut'] },
  yakultGreen: { name: '多多綠', price: 35, ingredients: ['greenTea', 'probiotic'] },
};
export const PORTS: readonly number[] = [0, 2, 4];
const RINGS: readonly Ring[] = ['tea', 'flavor', 'topping'];
const DRINK_IDS: readonly DrinkId[] = ['milkTea', 'plumGreen', 'blackTea', 'passionQQ', 'yakultGreen'];
const INITIAL_CAPITAL = 300;
const INITIAL_TURNS = 40;
const SLOT_COUNT = 6;

function slot(...ids: IngredientId[]): Slot {
  return { items: ids.map(id => ({ id, freshness: INGREDIENTS[id].life })) };
}

function clone(state: GameState): GameState {
  const rings = {} as Record<Ring, Slot[]>;
  for (const ring of RINGS) {
    rings[ring] = state.rings[ring].map(s => ({ items: s.items.map(i => ({ ...i })) }));
  }
  return { ...state, rings, orders: state.orders.map(o => ({ ...o })), stats: { ...state.stats } };
}

export function createGame(seed = 25): GameState {
  const rings: GameState['rings'] = {
    tea: [slot('blackTea'), slot('greenTea'), slot('greenTea'), slot('blackTea'), slot('blackTea'), slot('greenTea')],
    flavor: [slot('creamer'), slot('passionFruit'), slot('plum'), slot('probiotic'), slot(), slot()],
    topping: [slot('pearl'), slot('pearl', 'coconut'), slot(), slot(), slot(), slot('pearl')],
  };
  const cost = RINGS.flatMap(ring => rings[ring].flatMap(s => s.items))
    .reduce((total, item) => total + INGREDIENTS[item.id].cost, 0);
  return {
    rings, orders: [
      { id: 1, drink: 'milkTea' }, { id: 2, drink: 'plumGreen' }, { id: 3, drink: 'blackTea' },
    ],
    cash: INITIAL_CAPITAL - cost, turns: INITIAL_TURNS, seed: seed >>> 0, nextOrderId: 4,
    stats: { sales: 0, batchBonus: 0, purchases: cost, waste: 0, cups: 0, rotations: 0, batches: 0, refills: 0 },
  };
}

// One 32-bit LCG draw per replacement order. Integer arithmetic is stable across JS runtimes.
function appendOrder(state: GameState): void {
  state.seed = (Math.imul(1664525, state.seed) + 1013904223) >>> 0;
  state.orders.push({
    id: state.nextOrderId++, drink: DRINK_IDS[Math.floor(state.seed / 0x100000000 * DRINK_IDS.length)],
  });
}

function advanceTurn(state: GameState): string {
  state.turns -= 1;
  const expired: IngredientId[] = [];
  for (const ring of RINGS) {
    for (const s of state.rings[ring]) {
      for (const item of s.items) {
        if (item.freshness <= 0) continue;
        item.freshness -= 1;
        if (item.freshness === 0) {
          state.stats.waste += INGREDIENTS[item.id].cost;
          expired.push(item.id);
        }
      }
    }
  }
  const wasteNote = expired.length ? `；到期報廢：${expired.map(x => INGREDIENTS[x].name).join('、')}` : '';
  return wasteNote + (state.turns === 0 ? '；今日營業結束' : '');
}

function recognize(state: GameState, index: number): { drink: DrinkId | null; reason: string } {
  const selected = RINGS.flatMap(ring => state.rings[ring][index].items);
  const missing = selected.filter(item => item.freshness <= 0);
  if (missing.length) return { drink: null, reason: `缺料：${missing.map(x => INGREDIENTS[x.id].name).join('、')}` };
  // Exact multiset, not subset. In particular, a configured-but-empty slot is not a recipe's "無".
  const actual = selected.map(x => x.id).sort().join('|');
  const drink = DRINK_IDS.find(id => [...DRINKS[id].ingredients].sort().join('|') === actual) ?? null;
  return { drink, reason: drink === null ? '原料組合不符合配方' : '' };
}

export function inspectPorts(state: GameState): PortStatus[] {
  return PORTS.map(index => {
    const { drink, reason } = recognize(state, index);
    if (state.turns <= 0) return { index, drink, valid: false, reason: '今日營業已結束' };
    if (drink === null) return { index, drink, valid: false, reason };
    if (!state.orders.some(o => o.drink === drink)) return { index, drink, valid: false, reason: '目前沒有這款飲料的訂單' };
    return { index, drink, valid: true, reason: '可以製作' };
  });
}

function isSlot(ring: Ring, index: number): boolean {
  return RINGS.includes(ring) && Number.isInteger(index) && index >= 0 && index < SLOT_COUNT;
}

export function refillQuote(state: GameState, ring: Ring, index: number): RefillQuote {
  if (!isSlot(ring, index)) return { cost: 0, missing: [], valid: false, reason: '無效的原料格' };
  const items = state.rings[ring][index].items;
  const missing = items.filter(x => x.freshness <= 0).map(x => x.id);
  const cost = missing.reduce((total, id) => total + INGREDIENTS[id].cost, 0);
  let reason = '可以補料';
  if (state.turns <= 0) reason = '今日營業已結束';
  else if (items.length === 0) reason = '此格為無添加';
  else if (missing.length === 0) reason = '原料仍有效，不能補料';
  else if (state.cash < cost) reason = '資金不足';
  return { cost, missing, valid: reason === '可以補料', reason };
}

function fail(state: GameState, message: string): ActionResult {
  return { ok: false, state, message };
}

export function applyAction(state: GameState, action: Action): ActionResult {
  if (state.turns <= 0) return fail(state, '今日營業已結束');

  switch (action.type) {
    case 'rotate': {
      if (!RINGS.includes(action.ring) || (action.direction !== 1 && action.direction !== -1)) {
        return fail(state, '無效的旋轉');
      }
      const next = clone(state);
      const slots = next.rings[action.ring];
      if (action.direction === 1) slots.unshift(slots.pop()!);
      else slots.push(slots.shift()!);
      next.stats.rotations += 1;
      const message = `已${action.direction === 1 ? '順時針' : '逆時針'}旋轉一格` + advanceTurn(next);
      return { ok: true, state: next, message };
    }
    case 'make': {
      // Validate the entire batch against the PRE-action state. No mutation or RNG advance on rejection.
      const { ports } = action;
      if (!Array.isArray(ports) || ports.length < 1 || ports.length > PORTS.length ||
          new Set(ports).size !== ports.length || ports.some(p => !PORTS.includes(p))) {
        return fail(state, '請選擇不重複的有效出杯口');
      }
      const remainingOrders = state.orders.slice();
      const selected: { index: number; drink: DrinkId; orderId: number }[] = [];
      for (const index of [...ports].sort((a, b) => a - b)) {
        const { drink, reason } = recognize(state, index);
        if (drink === null) return fail(state, `出杯口 ${index}：${reason}`);
        const i = remainingOrders.findIndex(o => o.drink === drink);
        if (i < 0) return fail(state, `出杯口 ${index}：${DRINKS[drink].name} 的訂單不足`);
        const [order] = remainingOrders.splice(i, 1);
        selected.push({ index, drink, orderId: order.id });
      }

      const next = clone(state);
      const completedIds = new Set(selected.map(x => x.orderId));
      let sales = 0;
      for (const { index, drink } of selected) {
        sales += DRINKS[drink].price;
        for (const ring of RINGS) {
          for (const item of next.rings[ring][index].items) item.freshness = 0;
        }
      }
      const bonus = selected.length === 3 ? 15 : selected.length === 2 ? 5 : 0;
      next.cash += sales + bonus;
      next.stats.sales += sales;
      next.stats.batchBonus += bonus;
      next.stats.cups += selected.length;
      next.stats.batches += 1; // all successful make actions, including a single cup
      next.orders = next.orders.filter(o => !completedIds.has(o.id));
      // All order selection and resource consumption have finished before replacements appear.
      while (next.orders.length < 3) appendOrder(next);
      const message = `完成 ${selected.length} 杯，收入 ${sales}${bonus ? `＋批次獎勵 ${bonus}` : ''}` + advanceTurn(next);
      return { ok: true, state: next, message };
    }
    case 'refill': {
      const quote = refillQuote(state, action.ring, action.index);
      if (!quote.valid) return fail(state, quote.reason);
      const next = clone(state);
      // Capture the missing item indices BEFORE aging. Items that expire during this
      // paid action are not part of this order; new items arrive after advancing the turn.
      const items = next.rings[action.ring][action.index].items;
      const missingAtPurchase = items.map((item, index) => item.freshness <= 0 ? index : -1).filter(index => index !== -1);
      next.cash -= quote.cost;
      next.stats.purchases += quote.cost;
      next.stats.refills += 1;
      const note = advanceTurn(next);
      for (const index of missingAtPurchase) items[index].freshness = INGREDIENTS[items[index].id].life;
      const message = `已補充 ${quote.missing.map(id => INGREDIENTS[id].name).join('、')}，支出 ${quote.cost}` + note;
      return { ok: true, state: next, message };
    }
    default:
      return fail(state, '無效的操作');
  }
}

export function summarize(state: GameState): { remainingValue: number; netCash: number } {
  const remainingValue = RINGS.flatMap(r => state.rings[r].flatMap(s => s.items))
    .reduce((total, item) => total + (item.freshness > 0 ? INGREDIENTS[item.id].cost : 0), 0);
  return { remainingValue, netCash: state.cash - INITIAL_CAPITAL };
}

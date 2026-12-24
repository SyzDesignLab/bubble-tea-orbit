import { createRoot } from 'react-dom/client';
import { StrictMode, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { applyAction, createGame, DRINKS, INGREDIENTS, inspectPorts, PORTS, refillQuote, summarize } from './game';
import type { Action, GameState, IngredientId, Ring, Slot } from './game';
import './style.css';

const RINGS: readonly Ring[] = ['tea', 'flavor', 'topping'];
const RING_NAMES: Record<Ring, string> = { tea: '茶底', flavor: '調味', topping: '配料' };
const RADII: Record<Ring, { outer: number; inner: number }> = {
  tea: { outer: 174, inner: 127 }, flavor: { outer: 123, inner: 80 }, topping: { outer: 76, inner: 34 },
};
const PALETTE: Record<IngredientId, { color: string; glyph: string; short: string }> = {
  blackTea: { color: '#efd0a8', glyph: '◆', short: '紅' },
  greenTea: { color: '#c8e8b5', glyph: '♧', short: '綠' },
  creamer: { color: '#f3e1be', glyph: '◯', short: '奶' },
  passionFruit: { color: '#ffe2a2', glyph: '✳', short: '百' },
  plum: { color: '#e5c8e6', glyph: '✿', short: '梅' },
  probiotic: { color: '#fce4dc', glyph: '◇', short: '多' },
  pearl: { color: '#dac9b8', glyph: '●', short: '珠' },
  coconut: { color: '#c8e5dc', glyph: '▣', short: '果' },
};

const CENTER = 200;
const DESIGN_WIDTH = 360;
const DESIGN_HEIGHT = 640;
const DRAG_THRESHOLD = 30; // half a sector; at most one discrete step per gesture
const TAP_DISTANCE = 8;
type Selection = { ring: Ring; index: number };
type Gesture = Selection & {
  pointerId: number;
  lastAngle: number;
  delta: number;
  startX: number;
  startY: number;
  maxDistance: number;
};

function polar(radius: number, angle: number) {
  const radians = (angle - 90) * Math.PI / 180;
  return [CENTER + radius * Math.cos(radians), CENTER + radius * Math.sin(radians)] as const;
}
function sectorPath(outer: number, inner: number, index: number) {
  const start = index * 60 - 29.1, end = index * 60 + 29.1;
  const a = polar(outer, start), b = polar(outer, end);
  const c = polar(inner, end), d = polar(inner, start);
  return `M ${a[0]} ${a[1]} A ${outer} ${outer} 0 0 1 ${b[0]} ${b[1]} L ${c[0]} ${c[1]} A ${inner} ${inner} 0 0 0 ${d[0]} ${d[1]} Z`;
}
function positionAt(svg: SVGSVGElement, clientX: number, clientY: number) {
  const matrix = svg.getScreenCTM();
  if (matrix) {
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const transformed = point.matrixTransform(matrix.inverse());
    return { x: transformed.x - CENTER, y: transformed.y - CENTER };
  }
  const bounds = svg.getBoundingClientRect();
  return { x: (clientX - bounds.left - bounds.width / 2) * 400 / bounds.width, y: (clientY - bounds.top - bounds.height / 2) * 400 / bounds.height };
}
function shortestDelta(current: number, previous: number) {
  return ((current - previous + 540) % 360) - 180;
}
function slotName(slot: Slot) {
  return slot.items.length ? slot.items.map(({ id }) => INGREDIENTS[id].name).join('＋') : '無添加';
}
function slotStatus(slot: Slot) {
  return slot.items.length
    ? slot.items.map(({ id, freshness }) => `${INGREDIENTS[id].name} ${freshness > 0 ? `剩 ${freshness} 回合` : '缺料'}`).join('、')
    : '無添加（非缺料）';
}
function slotCompactName(slot: Slot) {
  if (!slot.items.length) return '無添加';
  return slot.items.map(({ id }) => INGREDIENTS[id].name).join('＋');
}
function slotCompactStatus(slot: Slot) {
  if (!slot.items.length) return '—';
  return slot.items.length === 1
    ? slot.items[0].freshness > 0 ? `餘 ${slot.items[0].freshness}` : '缺料'
    : slot.items.map(({ id, freshness }) => `${PALETTE[id].short}${freshness > 0 ? freshness : '缺'}`).join('・');
}

function RingBoard({
  game, selection, setSelection, onRotate, selectedPorts, togglePort,
}: {
  game: GameState;
  selection: Selection;
  setSelection: (next: Selection) => void;
  onRotate: (ring: Ring, direction: 1 | -1, originIndex?: number) => void;
  selectedPorts: number[];
  togglePort: (index: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const opportunities = inspectPorts(game);

  function chooseSlot(ring: Ring, index: number) {
    setSelection({ ring, index });
  }
  function begin(event: ReactPointerEvent<SVGGElement>, ring: Ring, index: number) {
    if (!event.isPrimary || event.button !== 0 || gesture.current || game.turns <= 0 || !svg.current) return;
    event.preventDefault();
    const position = positionAt(svg.current, event.clientX, event.clientY);
    const angle = Math.atan2(position.y, position.x) * 180 / Math.PI;
    gesture.current = { ring, index, pointerId: event.pointerId, lastAngle: angle, delta: 0,
      startX: position.x, startY: position.y, maxDistance: 0 };
    try { svg.current.setPointerCapture(event.pointerId); } catch { /* fallback: cancel on leave */ }
  }
  function releaseGesture(pointerId: number) {
    if (gesture.current?.pointerId === pointerId) gesture.current = null;
    const board = svg.current;
    if (board?.hasPointerCapture(pointerId)) {
      try { board.releasePointerCapture(pointerId); } catch { /* already released by the browser */ }
    }
  }
  function accumulate(event: ReactPointerEvent<SVGSVGElement>) {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId || !svg.current) return;
    const position = positionAt(svg.current, event.clientX, event.clientY);
    // Crossing the central hub is not a reliable angular gesture.
    if (Math.hypot(position.x, position.y) < 18) { releaseGesture(event.pointerId); return; }
    const angle = Math.atan2(position.y, position.x) * 180 / Math.PI;
    current.delta += shortestDelta(angle, current.lastAngle);
    current.lastAngle = angle;
    // Compute travel in logical stage pixels, not scaled viewport pixels.
    const logicalPixelsPerUnit = svg.current.clientWidth / svg.current.viewBox.baseVal.width;
    current.maxDistance = Math.max(current.maxDistance,
      Math.hypot(position.x - current.startX, position.y - current.startY) * logicalPixelsPerUnit);
  }
  function move(event: ReactPointerEvent<SVGSVGElement>) {
    if (gesture.current?.pointerId === event.pointerId) event.preventDefault();
    accumulate(event);
  }
  function finish(event: ReactPointerEvent<SVGSVGElement>) {
    if (!gesture.current || gesture.current.pointerId !== event.pointerId) return;
    accumulate(event);
    const done = gesture.current;
    releaseGesture(event.pointerId);
    if (!done) return;
    if (Math.abs(done.delta) >= DRAG_THRESHOLD && done.maxDistance >= TAP_DISTANCE) {
      onRotate(done.ring, done.delta > 0 ? 1 : -1, done.index);
    } else if (done.maxDistance < TAP_DISTANCE) {
      chooseSlot(done.ring, done.index);
    }
    // A short/returned drag is not a valid action. No turns are charged.
  }
  function cancel(event: ReactPointerEvent<SVGSVGElement>) {
    if (gesture.current?.pointerId === event.pointerId) releaseGesture(event.pointerId);
  }
  function keyboardSelect(event: ReactKeyboardEvent<SVGGElement>, ring: Ring, index: number) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      chooseSlot(ring, index);
    }
  }

  return <svg ref={svg} className="ring-board" data-testid="ring-board" viewBox="0 0 400 400"
    aria-label="三層環形原料盤：外環茶底、中環調味、內環配料"
    onPointerDownCapture={event => {
      if (gesture.current && gesture.current.pointerId !== event.pointerId) releaseGesture(gesture.current.pointerId);
    }}
    onKeyDown={event => { if (event.key === 'Escape' && gesture.current) releaseGesture(gesture.current.pointerId); }}
    onPointerMove={move} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel}
    onPointerLeave={event => {
      if (svg.current && !svg.current.hasPointerCapture(event.pointerId)) cancel(event);
    }}>
    <circle cx={CENTER} cy={CENTER} r="177" fill="#f5f7ea" stroke="#c7d5c9" strokeWidth="2" />
    {RINGS.map(ring => <g key={ring} data-testid={`ring-${ring}`}>
      {game.rings[ring].map((slot, index) => {
        const radii = RADII[ring], middle = (radii.outer + radii.inner) / 2;
        const [x, y] = polar(middle, index * 60);
        const chosen = selection.ring === ring && selection.index === index;
        const missing = slot.items.some(item => item.freshness <= 0);
        const urgent = slot.items.some(item => item.freshness > 0 && item.freshness <= 2);
        const fill = slot.items[0] ? PALETTE[slot.items[0].id].color : '#f5f3e9';
        const glyph = slot.items.map(item => PALETTE[item.id].glyph).join('') || '○';
        const label = slotCompactName(slot);
        return <g key={index} role="button" tabIndex={0}
          aria-label={`${RING_NAMES[ring]}第${index}格：${slotStatus(slot)}`}
          aria-pressed={chosen} className="ring-slot" data-testid={`slot-${ring}-${index}`}
          data-freshness={slot.items.map(item => item.freshness).join(',')} data-ingredient={slot.items.map(item => item.id).join(',')}
          onPointerDown={event => begin(event, ring, index)}
          onKeyDown={event => keyboardSelect(event, ring, index)}
          onClick={event => { if (event.detail === 0) chooseSlot(ring, index); }}>
          <path d={sectorPath(radii.outer, radii.inner, index)} fill={missing ? '#e6ded5' : fill}
            stroke={chosen ? '#1d6d61' : '#8d9e87'} strokeWidth={chosen ? 4 : 1.1} strokeDasharray={missing ? '4 2' : undefined} />
          <g pointerEvents="none" textAnchor="middle">
            <text x={x} y={y - 12} className="slot-glyph">{glyph}</text>
            <text x={x} y={y + 1} className="slot-name" fontSize={ring === 'topping' && label.length > 4 ? 10 : 11.5}>{label}</text>
            <text x={x} y={y + 13} className={missing ? 'slot-missing' : urgent ? 'slot-urgent' : 'slot-fresh'}>{slotCompactStatus(slot)}</text>
          </g>
        </g>;
      })}
    </g>)}
    <circle cx={CENTER} cy={CENTER} r="30" fill="#254e45" />
    <text x={CENTER} y={195} className="center-title">已選</text>
    <text x={CENTER} y={211} className="center-title center-name">{RING_NAMES[selection.ring]}</text>
    {PORTS.map((index, number) => {
      const port = opportunities.find(candidate => candidate.index === index);
      const [x, y] = polar(188, index * 60);
      const selected = selectedPorts.includes(index);
      return <g key={index} role="button" tabIndex={0}
        aria-disabled={!port?.valid} aria-pressed={selected}
        aria-label={`出杯口 ${number + 1}（第${index}格）：${port?.valid ? '可製作' : '不可製作'}`}
        data-testid={`svg-port-${index}`} className="svg-port"
        onClick={() => togglePort(index)}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault(); togglePort(index);
          }
        }}>
        <circle cx={x} cy={y} r="12" fill={selected ? '#fcda77' : port?.valid ? '#27786a' : '#d9dfd4'}
          stroke={selected ? '#254e45' : '#789082'} strokeWidth={selected ? 2.5 : 1.2} />
        <text x={x} y={y} dominantBaseline="central" fontSize="12" fill={port?.valid && !selected ? '#fff' : '#253e38'} fontWeight="800" textAnchor="middle">{number + 1}</text>
      </g>;
    })}
  </svg>;
}

function Settlement({ game, restart }: { game: GameState; restart: () => void }) {
  const summary = summarize(game), stats = game.stats;
  const metrics = [
    ['銷售收入', stats.sales], ['批次收入', stats.batchBonus], ['採購支出', stats.purchases],
    ['報廢價值', stats.waste], ['剩餘原料價值', summary.remainingValue],
    ['完成杯數', stats.cups], ['旋轉次數', stats.rotations], ['製作次數', stats.batches], ['補料次數', stats.refills],
  ] as const;
  const net = summary.netCash;
  return <main className="app-frame settlement" data-testid="settlement">
    <header className="settlement-heading"><span className="eyebrow">DAY 01 · 40 回合結束</span><h1>今日營業結算</h1><p>手搖製造所 · 原型測試日</p></header>
    <section className="settlement-total" aria-label="現金結算">
      <div><span>剩餘現金</span><strong data-testid="settlement-cash">{game.cash}</strong></div>
      <div><span>現金淨收益</span><strong data-testid="settlement-net" className={net < 0 ? 'negative' : ''}>{net > 0 ? '+' : ''}{net}</strong><small>以初始資金 300 為基準</small></div>
    </section>
    <dl className="settlement-metrics">{metrics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <button className="primary-button restart-button" data-testid="restart" onClick={restart}>重新開始</button>
  </main>;
}

function Game() {
  const [game, setGame] = useState(() => createGame());
  const gameRef = useRef(game);
  const [selection, setSelection] = useState<Selection>({ ring: 'tea', index: 0 });
  const [selectedPorts, setSelectedPorts] = useState<number[]>([]);
  const [notice, setNotice] = useState({ text: '先選取三個亮起的出杯口，再按製作。', error: false });
  const ports = inspectPorts(game);
  const quote = refillQuote(game, selection.ring, selection.index);
  const chosenSlot = game.rings[selection.ring][selection.index];

  function perform(action: Action) {
    const previous = gameRef.current;
    const result = applyAction(previous, action);
    if (result.ok) {
      gameRef.current = result.state;
      setGame(result.state);
      setSelectedPorts([]);
    }
    const wasteChange = result.ok ? result.state.stats.waste - previous.stats.waste : 0;
    const suffix = wasteChange > 0 ? `（新增報廢價值 ${wasteChange}）` : '';
    setNotice({ text: result.message + suffix, error: !result.ok });
    return result.ok;
  }
  function rotate(ring: Ring, direction: 1 | -1, originIndex = selection.index) {
    const ok = perform({ type: 'rotate', ring, direction });
    if (ok) setSelection({ ring, index: (originIndex + direction + 6) % 6 });
  }
  function togglePort(index: number) {
    const port = inspectPorts(gameRef.current).find(candidate => candidate.index === index);
    if (!port?.valid) {
      setNotice({ text: port?.reason || '此出杯口目前不可製作。', error: true });
      return;
    }
    setSelectedPorts(current => current.includes(index) ? current.filter(p => p !== index) : [...current, index]);
    setNotice({ text: '選擇想製作的出杯口；一次製作最多三杯。', error: false });
  }
  function restart() {
    const start = createGame();
    gameRef.current = start;
    setGame(start);
    setSelectedPorts([]);
    setSelection({ ring: 'tea', index: 0 });
    setNotice({ text: '新的一天！先選取三個亮起的出杯口，再按製作。', error: false });
  }
  if (game.turns <= 0) return <Settlement game={game} restart={restart} />;
  const bonus = selectedPorts.length === 3 ? 15 : selectedPorts.length === 2 ? 5 : 0;

  return <main className="app-frame" data-testid="game">
    <header className="top-area">
      <div className="brand"><div><span className="eyebrow">BUBBLE TEA ORBIT · BT-001</span><h1>手搖製造所</h1></div><span className="day-pill">DAY 01</span></div>
      <div className="top-stats">
        <div><span>現金</span><strong data-testid="cash">{game.cash}</strong></div>
        <div><span>剩餘回合</span><strong data-testid="turns">{game.turns}<small> / 40</small></strong></div>
      </div>
      <section aria-label="目前訂單" className="order-section">
        <div className="section-label"><h2>訂單 · 每張一杯</h2><span>已完成 {game.stats.cups} 杯</span></div>
        <ul className="orders">{game.orders.map((order, index) => <li key={order.id} data-testid="order" data-order-id={order.id}>
          <span className="order-number">#{index + 1}</span>
          <strong>{DRINKS[order.drink].name}</strong><small>售價 {DRINKS[order.drink].price}</small>
        </li>)}</ul>
      </section>
    </header>

    <section className="board-area" aria-label="環形操作盤">
      <div className="section-label board-label"><h2>原料盤</h2><span>外茶底 · 中調味 · 內配料</span></div>
      <RingBoard game={game} selection={selection} setSelection={setSelection} onRotate={rotate}
        selectedPorts={selectedPorts} togglePort={togglePort} />
      <p className="board-caption">拖曳一格或按旋轉鈕 · 每格耗 1 回合</p>
    </section>

    <section className="action-area" aria-label="操作與製作">
      <div className="rotate-controls">
        <button type="button" className="rotate-button" onClick={() => rotate(selection.ring, -1)} data-testid="rotate-ccw" aria-label={`${RING_NAMES[selection.ring]}逆時針旋轉一格`}><span>↶</span>逆轉</button>
        <div className="ring-picker" aria-label="選擇圓環">
          {RINGS.map(ring => <button type="button" key={ring} aria-pressed={selection.ring === ring}
            data-testid={`select-${ring}`} onClick={() => setSelection({ ring, index: selection.index })}>{RING_NAMES[ring]}</button>)}
        </div>
        <button type="button" className="rotate-button" onClick={() => rotate(selection.ring, 1)} data-testid="rotate-cw" aria-label={`${RING_NAMES[selection.ring]}順時針旋轉一格`}><span>↷</span>順轉</button>
      </div>
      <div className="refill-panel">
        <div className="refill-info"><strong>{RING_NAMES[selection.ring]}第{selection.index}格 · {slotName(chosenSlot)}</strong>
          <small data-testid="slot-detail">{slotStatus(chosenSlot)}</small></div>
        <button className="secondary-button" data-testid="refill" disabled={!quote.valid}
          aria-label={quote.valid ? `補料，成本 ${quote.cost}，耗一回合` : `不能補料：${quote.reason}`}
          title={quote.reason} onClick={() => perform({ type: 'refill', ...selection })}>
          {quote.missing.length ? `補料 ${quote.cost}` : '無須補料'}
        </button>
        {quote.missing.length > 0 && !quote.valid && <small className="refill-hint">{quote.reason}</small>}
      </div>

      <div className="section-label ports-label"><h2>出杯口</h2><span>選擇亮起的出杯口</span></div>
      <div className="port-controls">
        {PORTS.map((index, i) => {
          const port = ports.find(candidate => candidate.index === index);
          const selected = selectedPorts.includes(index);
          const status = selected ? '✓ 已選' : port?.valid ? '可製作' : port?.reason.startsWith('缺料') ? '缺料' : port?.drink ? '無訂單' : '不合配方';
          return <button type="button" key={index} data-testid={`port-${index}`} data-valid={Boolean(port?.valid)}
            disabled={!port?.valid} aria-pressed={selected} className={`port-button${selected ? ' is-selected' : ''}`}
            onClick={() => togglePort(index)} title={port?.reason}
            aria-label={`出杯口 ${i + 1}：${port?.drink ? DRINKS[port.drink].name : port?.reason || '不可製作'}`}>
            <span className="port-kicker">口 {i + 1}<span>{status}</span></span>
            <strong>{port?.drink ? DRINKS[port.drink].name : '—'}</strong>
          </button>;
        })}
      </div>
      <button className="primary-button make-button" data-testid="make" onClick={() => perform({ type: 'make', ports: selectedPorts })}
        disabled={selectedPorts.length === 0}>
        製作 {selectedPorts.length} 杯 <span>{bonus > 0 ? `批次加成 +${bonus}` : '耗 1 回合'}</span>
      </button>
      <p role="status" aria-live="polite" className={`notice${notice.error ? ' notice-error' : ''}`} data-testid="notice">{notice.text}</p>
      <p className="freshness-legend">餘＝新鮮度 · 缺＝缺料（不等於無添加）</p>
    </section>
  </main>;
}

/** Keep a single 360 × 640 coordinate system for both play and settlement. */
function GameViewport() {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(() =>
    Math.min(window.innerWidth / DESIGN_WIDTH, window.innerHeight / DESIGN_HEIGHT));
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const fit = () => {
      const { width, height } = element.getBoundingClientRect();
      setScale(Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT));
    };
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fit);
    observer?.observe(element);
    window.addEventListener('resize', fit);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);
  return <div className="game-viewport" ref={viewport} data-testid="game-viewport">
    <div className="game-stage" data-testid="fixed-stage" data-scale={scale}
      style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
      <Game />
    </div>
  </div>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');
createRoot(root).render(<StrictMode><GameViewport /></StrictMode>);

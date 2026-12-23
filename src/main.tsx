import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import './style.css';

function Bootstrap() {
  return <main><h1>手搖製造所</h1><p>Bubble Tea Orbit · BT-000</p><p>專案初始化，尚未開放遊戲原型。</p></main>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');
createRoot(root).render(<StrictMode><Bootstrap /></StrictMode>);

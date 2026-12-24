# 手搖製造所 · Bubble Tea Orbit

LAB-025｜獨立遊戲專案。

目前：BT-001 一日可遊玩原型；等待首席企劃獨立審查與使用者驗收，不合併 PR；BT-001.3 另獲 GitHub Pages 試玩部署授權。

- 技術方向：React、Vite、TypeScript、SVG
- 目標：iOS、Android；9:16 直式原型；繁體中文
- 專案與《末日便利商店》、Project Epoch 完全獨立

由 Creative Director 確認正式決策；首席企劃維護企劃和獨立審查；dot 統籌實作。請先閱讀 AGENTS.md、docs/HANDOFF.md 與 docs/DECISIONS.md。未定玩法、材料規則和數值一律視為草案。

## 本地試玩
Node 24：`npm ci`、`npm run dev`。`npm test` 驗證核心與 QA，`npm run build` 執行型別檢查及建置，`node scripts/bt001-strategy.mjs` 重現策略比較。
離線試玩：`npm run build` 後執行 `node scripts/export-playtest.mjs`，用瀏覽器打開 `dist/BT-001-playtest.html`。不需要部署。

## 網頁試玩
固定入口（須待 CI／Pages 部署通過且確認 SHA）：https://syzdesignlab.github.io/bubble-tea-orbit/ 。使用開發分支的已驗證版本；見 docs/HANDOFF.md。

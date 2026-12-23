# BT-001 交接
Repository: SyzDesignLab/bubble-tea-orbit；原本 main 650d7457a696038b8a569a085edea1842959ee31；本批 dev/BT-001-prototype。
BT-000 已獨立審查通過；使用者正式授權 BT-001 範圍但未授權合併、部署、公開或下一批。
已實作原型規格見 GDD/DECISIONS/BALANCE；遊戲領域程式 src/game.ts、React/SVG src/main.tsx、style.css；測試及策略見 TEST_PLAN/BT-001。啟動 npm ci && npm run dev；新局初始三口全選即可製作 3 杯（現金331、剩39回合）。操控按鈕或拖曳；點格查看新鮮度，缺料時補充。40 回合顯示結算並可重新開始。
審查：核對 GitHub PR 最新 head/CI、實際程式與策略輸出，區分自動化瀏覽器與真人操作。未合併、未部署；等待首席企劃獨立審查與使用者驗收。

## 歷史：BT-000（已獨立審查通過）
- 首次 commit 891ea0d695ab565467d5db0225f9b2cb9a1f01ea；完整 main 650d7457a696038b8a569a085edea1842959ee31；CI 51339450750，3/3 通過。
- 私人庫及六部門職責草案；雙子代理活動時間重疊證據與各自草案完整保留在 docs/BT-000.md。BT-000 沒有正式玩法。
## BT-001 交付證據
- 分工與 task ID、啟動/完成時間、成果 SHA256 見 docs/BT-001.md。
- 2026-12-23 使用者正式要求永久交接制度，已寫入 AGENTS.md。
- 已完成：一日原型、獨立工程、介面、QA、策略比較；等待 GitHub PR/CI 完成後補入實際連結與驗證快照。
- 已定案：本批原型範圍及永久交接制度。暫定：所有數值。待驗證：真人試玩、實體 iOS/Android、正式平衡。已淘汰：BT-000 的 BT-001 未授權狀態。
- 下一步：首席企劃獨立審查，再由 Creative Director 驗收；無授權不得合併、部署、接下一批。
- 離線試玩：npm run build 後 node scripts/export-playtest.mjs 可產生單檔 HTML；由 Chromium offline/file URL 執行首次三杯驗證，無 HTTP 請求。不使用 GitHub Pages 或外部伺服器。
- 已知限制：極快零間隔 CDP 觸控模擬中曾缺少瀏覽器合成 click；需實機測試。自動策略結果非最佳解或趣味證明。

# BT-001 測試計畫
- 核心：起始配置、6 格環兩方向循環、第一批三杯、五款配方精確匹配/可達性、無添加/缺料/過期、多料獨立、局部補料、單雙三杯、原批次訂單去重、無效操作無副作用、消耗/推進/新進原料順序、資金不足、固定種子、最後一回合、結算與重開。
- UI：三環 18 格、三口、選取與製作、觸控/滑鼠拖曳和取消、環按鈕、補料/新鮮度、結算、重啟、視窗寬度與控制可達性；瀏覽器/實機執行區分。
- 以同一 seed25 比較單杯、批次與減少報廢政策；報告可重現數據及限制。自動化不等於人類玩家趣味驗收。
- 執行 npm ci、typecheck、npm test、npm run build、GitHub Actions；審查以 PR head 為準。沒有正式發佈。
- 另有 scripts/bt001-browser.mjs，可使用 npm run dev 啟動本地 Vite，再於另一終端設定 CHROMIUM_EXECUTABLE（或 Playwright 已安裝的 Chromium）與 BT001_URL 執行 npm run test:browser -- desktop / mobile。這是本地瀏覽器驗證，不是 GitHub CI 或實機。Linux 若需要特定 Chromium 啟動參數，可用 CHROMIUM_ARGS（JSON 陣列）。
- mobile-gestures 選項覆蓋觸控取消、單格拖曳、間隔後按鈕反轉（Chromium 模擬，非實機）；零間隔腳本缺合成 click 已記錄，不把它當成功。

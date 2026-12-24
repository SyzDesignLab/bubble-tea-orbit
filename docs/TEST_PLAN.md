# BT-001 測試計畫
- 核心：起始配置、6 格環兩方向循環、第一批三杯、五款配方精確匹配/可達性、無添加/缺料/過期、多料獨立、局部補料、單雙三杯、原批次訂單去重、無效操作無副作用、消耗/推進/新進原料順序、資金不足、固定種子、最後一回合、結算與重開。
- UI：三環 18 格、三口、選取與製作、觸控/滑鼠拖曳和取消、環按鈕、補料/新鮮度、結算、重啟、視窗寬度與控制可達性；瀏覽器/實機執行區分。
- 以同一 seed25 比較單杯、批次與減少報廢政策；報告可重現數據及限制。自動化不等於人類玩家趣味驗收。
- 執行 npm ci、typecheck、npm test、npm run build、GitHub Actions；審查以 PR head 為準。沒有正式發佈。
- 另有 scripts/bt001-browser.mjs，可使用 npm run dev 啟動本地 Vite，再於另一終端設定 CHROMIUM_EXECUTABLE（或 Playwright 已安裝的 Chromium）與 BT001_URL 執行 npm run test:browser -- desktop / mobile。這是本地瀏覽器驗證，不是 GitHub CI 或實機。Linux 若需要特定 Chromium 啟動參數，可用 CHROMIUM_ARGS（JSON 陣列）。
- mobile-gestures 選項覆蓋觸控取消、單格拖曳、間隔後按鈕反轉（Chromium 模擬，非實機）；零間隔腳本缺合成 click 已記錄，不把它當成功。

## BT-001.1 八尺寸固定舞台驗收
指定 CSS viewport：320×568、360×640、390×844、430×932、844×390、768×1024、1280×720、1920×1080；逐一量測舞台 offset 360×640、物理比例 9:16、scale=min(viewport width/360, viewport height/640)、水平/垂直中心，確認 document 無上下／左右捲動及必要控件位於舞台內。對每尺寸驗證旋轉、製作、補料、結算、重新開始；桌面滑鼠、手機模擬觸控取消／有效旋轉與按鈕；檢驗 stage transform 之 SVG 座標。保留初始/結算截圖、量測紀錄、既有 unit/typecheck/build/CI。實機仍待驗收。
重現固定舞台完整 QA：npm ci 後 node scripts/bt0011-viewport.mjs（Chromium 可用時設定 CHROMIUM_EXECUTABLE，或本次本地 bundled Chromium 環境變數 BT0011_BUNDLED_CHROMIUM）。輸出初始/結算 PNG 與 JSON；本批歸一化幾何及八尺寸實際數據見 docs/qa/bt0011-viewport-results.json。框架無實機測試聲明。


## BT-001.3 Pages 驗證
- pagesInfo 正向：完整 SHA、run ID、指定 repo、dev push；反向：main、fork、PR、短 SHA、非法 run ID。資源路徑必須在 /bubble-tea-orbit/assets/，拒絕根路徑、外部 URL、穿越路徑或遺漏 CSS/JS；檢查實際資源存在。
- 核對 CI 通過後才 deploy、最小權限、部署環境分支限制、過時 SHA 失敗、前置 CI 失敗不部署；負向遠端事件尚未實際注入。
- 核對 Pages build-info.json 與分支 SHA/run ID，手機與電腦八種視窗尺寸和旋轉／製作／補料／結算／重開。瀏覽器模擬不代表實機驗收。
- 每次新 Git commit 推前核對 noreply author、committer，遠端再檢查 metadata。

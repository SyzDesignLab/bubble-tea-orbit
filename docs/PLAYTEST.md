# 玩家驗收
BT-001 可供本地試玩：npm ci && npm run dev；開始現金 226、40 回合、三張固定訂單；選全三口按製作，應得現金 331、39 回合。旋轉環、補料、完成 40 回合檢查結算，重新開始回到固定初始狀態。
尚未進行使用者真人試玩或實體 iOS/Android 測試；自動化結果不代表遊戲有趣。
可離線試玩：完成 npm run build 後，執行 node scripts/export-playtest.mjs，產生 dist/BT-001-playtest.html，可用電腦瀏覽器開啟；此檔為本地 HTML，不是網站部署、不公開任何資源。關閉或刷新會回到初始狀態。

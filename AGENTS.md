# BT AI Development Protocol（部門規範草案）
- 唯一作用域 SyzDesignLab/bubble-tea-orbit。禁止跨遊戲修改。
- Creative Director 確認需求與重大決策；ChatGPT 首席企劃設計及獨立審查；dot 執行製作、協調與驗證。
- 開工前核對 main、Issue、PR、CI，讀 GDD、DECISIONS、HANDOFF、TASKS。只接受使用者正式授權 BT 工單；草案不能當開發需求。
- 可寫任務分支隔離，指定檔案所有權，禁止同時修改相同檔案。唯讀 QA 不得私自改被審查程式。按需啟動六部門，Narrative Design 本批不啟用。
- 紀錄任務 ID、啟動參數、實際可核實模型／推理強度、執行結果、測試、版本。不可虛報。未取得底層遙測須說明。
- 工單需有範圍、非目標、依賴與驗收。交付 PR、SHA、CI、風險和交接。未經額外授權不得合併、部署、公開、設自動開發排程或額外付費。
- BT-000 已審查通過；BT-001 已授權原型，正式玩法與商業數值仍未定案。待首席企劃獨立審查與使用者驗收。

## 永久交接規範（Creative Director 於 BT-001 正式授權；適用本專案所有部門與後續工單）
1. 每批開發、修正、測試及審查完成後必須更新 docs/HANDOFF.md。
2. 永久交接檔記錄最新開發進度、分支、commit SHA、PR、CI、已完成事項、待辦事項、已知問題及下一步。SHA 指對應實作／已驗證快照；交接本身產生新 SHA 時，於 PR 連結與最終驗證紀錄明確對照，不虛構自指 SHA。
3. 記錄各子代理實際分工、任務 ID、執行證據及成果。
4. 企劃決策、數值、規則變更，必須同步至對應正式文件。
5. 明確區分已定案、暫定、待驗證及已淘汰內容。
6. 不得僅依賴對話記憶保存重要資訊。
7. 任何新代理接手前必讀 AGENTS.md、HANDOFF.md、GDD.md、DECISIONS.md。
8. 未完成交接文件更新，不得將工單標記為完成。
9. 每次交付附可直接貼至新對話的交接指令。
10. 保留歷史開發紀錄，更新交接不得遺失重要決策及執行證據。
僅適用《手搖製造所》，其他專案不受影響。

## 永久介面規範（BT-001.1 正式定案）
- 遊戲視窗永遠固定 9:16，以 360×640 為邏輯尺寸；依可用視窗寬高取等比縮放，不改變 UI 相對位置或大小比例。
- 直式在電腦、平板、手機與橫放手機均水平/垂直置中；超出舞台外為背景留白，不以斷點重新排列核心 UI。
- 禁止整頁上下及左右捲動、裁切、重疊或隱藏必要操作；只有企劃指定之清單、對話框及彈窗內部可獨立捲動。
- 縮放後的滑鼠／觸控應映射至邏輯座標；必須驗證不同尺寸、橫放、旋轉、製作、補料、結算和重開。
- 開發／審查均遵守，除非 Creative Director 明確授權更改。不可影響其他遊戲。

## BT-001.3 永久公開試玩與提交隱私規範（2026-12-24 已定案）
- Creative Director 已授權本庫 Public 與 GitHub Pages 試玩；原私人庫、Cloudflare Workers/Access 方案已被取代。不得改寫歷史或影響其他專案、合併 PR、額外付費或新增 dot 輪詢。
- 公開前須審查所有分支、提交歷史、文件及相關 metadata；既有私人 Email 曝光已獲明確接受，但其他個人敏感資料、密碼、API Key、Token 一律停止公開並回報。不得在新檔案／日誌／部署中記載這些資料或私人附件連結。
- 所有後續人工及代理新提交必須使用 GitHub noreply 匿名 Email 作為 author 與 committer；採本庫 local git config（不得擅改其他庫或全域設定）。提交前確認身份，推送前檢查 git show 的 author/committer；推送後核對實際 Git metadata。GitHub 自動生成的檢查用 merge snapshot 非人工提交；若工具不能指定 noreply，不得用該工具建立新 commit。
- 固定試玩入口：https://syzdesignlab.github.io/bubble-tea-orbit/ 。GitHub Pages Source=GitHub Actions；github-pages 環境只允許已授權的 dev/BT-001-prototype 分支；新分支切換需明確授權。PR/main/Fork 不自動部署。
- Push 事件先以精確 SHA 跑測試、Typecheck、Build，驗證 Pages 路徑後才上傳 dist；部署前再次比對分支最新 SHA，部署串行，前置 CI 失敗則保留上一個成功版本。只部署已驗證的靜態資源，記錄 build-info.json、CI/run 與部署 SHA；遠端未核對不可宣稱成功。
- 保持 360×640 邏輯舞台、9:16 固定視窗。每批交接記錄實際網頁與手機／電腦驗證結果，區分模擬與實機。

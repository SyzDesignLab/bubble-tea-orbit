# BT-001 交接
Repository: SyzDesignLab/bubble-tea-orbit；原本 main 650d7457a696038b8a569a085edea1842959ee31；本批 dev/BT-001-prototype。
BT-000 已獨立審查通過；使用者正式授權 BT-001 範圍但未授權合併、部署、公開或下一批。
已實作原型規格見 GDD/DECISIONS/BALANCE；遊戲領域程式 src/game.ts、React/SVG src/main.tsx、style.css；測試及策略見 TEST_PLAN/BT-001。啟動 npm ci && npm run dev；新局初始三口全選即可製作 3 杯（現金331、剩39回合）。操控按鈕或拖曳；點格查看新鮮度，缺料時補充。40 回合顯示結算並可重新開始。
審查：核對 GitHub PR 最新 head/CI、實際程式與策略輸出，區分自動化瀏覽器與真人操作。未合併、未部署；等待首席企劃獨立審查與使用者驗收。

## 歷史：BT-000（已獨立審查通過）
- 首次 commit 891ea0d695ab565467d5db0225f9b2cb9a1f01ea；完整 main 650d7457a696038b8a569a085edea1842959ee31；CI 51339450750，3/3 通過。
- 私人庫及六部門職責草案；雙子代理活動時間重疊證據與各自草案完整保留在 docs/BT-000.md。BT-000 沒有正式玩法。
## BT-001 交付證據
- 分工：/root/bt001_core（核心，13:31:35–13:33:39 UTC）、/root/bt001_ui（介面，13:31:48–13:35:19 UTC、續查觸控至13:47:25）、/root/bt001_qa（獨立QA，13:40:08–13:41:40 UTC）。皆 requested high、模型繼承且無獨立底層遙測；各原始回執、成果 SHA256、驗證證據見 docs/BT-001.md。
- 2026-12-23 使用者正式要求永久交接制度，已寫入 AGENTS.md。
- 已完成：一日原型、獨立工程、介面、QA、策略比較、離線試玩及實作快照 PR CI。
- 已定案：本批原型範圍及永久交接制度。暫定：所有數值。待驗證：真人試玩、實體 iOS/Android、正式平衡。已淘汰：BT-000 的 BT-001 未授權狀態。
- 下一步：首席企劃獨立審查，再由 Creative Director 驗收；無授權不得合併、部署、接下一批。
- 離線試玩：npm run build 後 node scripts/export-playtest.mjs 可產生單檔 HTML；由 Chromium offline/file URL 執行首次三杯驗證，無 HTTP 請求。不使用 GitHub Pages 或外部伺服器。
- 已知限制：極快零間隔 CDP 觸控模擬中曾缺少瀏覽器合成 click；需實機測試。自動策略結果非最佳解或趣味證明。

## BT-001 正式版本／CI 回填（2026-12-23）
- 開發分支：dev/BT-001-prototype；main 保持 650d7457a696038b8a569a085edea1842959ee31。
- 實作 commit：040ff36e8317c532373e105f4e2e759a6983d0c1。
- Draft PR #1：https://github.com/SyzDesignLab/bubble-tea-orbit/pull/1 ，open、未合併。
- 實作快照 PR CI 51368319298：https://github.com/SyzDesignLab/bubble-tea-orbit/actions/runs/51368319298 ，成功，22/22、0 fail、Vite build；job 158706277608 日誌確認測試用合併快照對應 exact head 與 base，未實際合併 main。
- 本機 npm ci/typecheck/test 22/22/build；桌機與手機 Chromium 模擬，手機單獨按鈕與有間隔 cancel→swipe→tap 40→39→38。離線檔 SHA256 731ae644d1b3b4bf0109efe711f2a12e03507636983efc4ea0c5fbb3ecefae60，無外部 HTTP 請求；待真人驗收。
- 本次回填為純交接文件變更。交接文件不能內含其自身的 commit SHA；最新分支 SHA 和回填後 CI 請依 PR #1 Head/Checks 核對（最終交付回報／PR 說明記錄該 SHA 與 CI）。實作快照不變。
- 可直接貼新對話：請獨立審查 SyzDesignLab/bubble-tea-orbit 的 BT-001 PR #1 最新 head，先讀 AGENTS.md、HANDOFF.md、GDD.md、DECISIONS.md、BT-001.md、BALANCE.md、TEST_PLAN.md；核對五配方、行動時間/新鮮度、精確批次、經濟、三策略、手機桌面與離線試玩，區分實際自動化測試和玩家驗收。所有數值暫定，僅審查、不修改、不合併、不部署、不啟動 BT-002。

## BT-001.1 版面修正（2026-12-24）
- 開發基準：BT-001 PR #1 的既有 head 6c195688a7307b6c2c5d9f4dcd675eab4eff07；CI 51369802849 22/22；main 原 SHA 650d7457a696038b8a569a085edea1842959ee31。沿用 dev/BT-001-prototype 與 Draft PR #1。
- 已定案永久規範：固定 9:16、360×640 邏輯舞台，依可用空間等比縮放、雙軸置中、橫放仍直式、無整頁捲動；僅指定內部捲動可用；相對位置不變、必要控件可見且座標映射正確。詳 AGENTS、GDD、DECISIONS、TEST_PLAN。
- 核心玩法、數值、策略與既有測試保持。淘汰 BT-001 舊流動布局及全頁垂直捲動行為；真人試玩與實機仍待確認。本次僅允許版面及座標修正，不合併、不部署、不開始其他批次。
- 實作及遠端 CI 已回填於下方；下一步首席企劃獨立審查及使用者遊玩驗收。
- 實際分工：/root/bt0011_layout（UI/Engineering，UTC16:12:24–16:15:15，high requested）；/root/bt0011_qa（獨立 QA，UTC16:13:42腳本至16:15:34完成，high requested）。模型繼承且沒有獨立底層遙測；任務回執、檔案 SHA256、試驗條件、完整表格見 docs/BT-001.1.md。
- 既有 22/22、Typecheck、Build 通過；獨立八尺寸 8/8，六 touch 模擬兩 desktop mouse，各尺寸均完成取消/短拖、旋轉、製作、補料、結算及重開；實際截圖16張、原始 JSON 已交付並保存於 docs/qa/bt0011-viewport-results.json。新離線 HTML SHA256 075e27ed5d812cc396d9f5dfc2ad55d67108b12267ece1a1dc3b5fcb9413338d，無HTTP；橫轉直保留遊戲狀態。實體機待驗收。

## BT-001.1 正式提交與 CI（2026-12-24）
- 實作 commit 8e4bebd7200be5a73bc22984876a886cf4e6f75f；dev/BT-001-prototype；Draft PR #1（未合併）：https://github.com/SyzDesignLab/bubble-tea-orbit/pull/1 。main 保持 650d7457a696038b8a569a085edea1842959ee31。
- PR CI 51502555679（https://github.com/SyzDesignLab/bubble-tea-orbit/actions/runs/51502555679），job 159164445768 成功。日誌證實測試用 merge snapshot 1cbf6210f44e6da71a81eb7249910d6704f5b2a7 對應上述 head/base；22/22、0 fail，tsc --noEmit＋Vite build 成功，未實際合併 main。
- 本機八尺寸 8/8、22/22、Typecheck/Build 通過；已交付離線試玩、16 PNG 與原始 JSON。只回填文件，遊戲程式不變；最新文件 commit 與 CI 以 PR Head/Checks 核對。
- 最新交接指令：請獨立審查 BT-001.1 PR #1 最新 head，閱讀 AGENTS、HANDOFF、GDD、DECISIONS、BT-001.1、TEST_PLAN、docs/qa/bt0011-viewport-results.json；核對 360×640、9:16、八尺寸、滑鼠/觸控座標和核心規則不變，區分瀏覽器模擬與實機驗收。BT-001.3 已另獲私人試玩部署授權，須確認本批最新 CI 通過、完成空白安全驗證後才可部署；不可合併、公開或付費。


## BT-001.3 GitHub Pages（2026-12-24 建置中）
- 基準 cbb440baba15c67a38393821dfdc06dc0d9e6dec，PR CI 51502812359（22/22、Typecheck/Build）；main 650d7457a696038b8a569a085edea1842959ee31，dev/BT-001-prototype，Draft PR #1 未合併。
- 已定案：Cloudflare 已取消；公開本庫及免費 GitHub Pages 已獲授權；既有個人 Email 曝光已明確接受，不重寫歷史；新 commit 使用 noreply author/committer。其他敏感資料仍禁止。
- 已操作：本庫 Public、Pages Source GitHub Actions，github-pages 環境僅允許 dev/BT-001-prototype（1 branch／0 tags）。
- 代理：/root/bt0013_public_audit 完成歷史唯讀審查；/root/bt0013_pages_review DevOps 方案及工作流程、JS 測試文字稿，新增 2/2 測試及 YAML 結構檢查通過；兩者 requested high、繼承模型且無獨立底層遙測。根代理負責實際設定／整合。詳細見 docs/BT-001.3.md。
- 開發同一分支 push 的精確 SHA 先測試、Typecheck、Build、Pages 路徑驗證及 dist artifact，部署前再核對最新分支 SHA；部署串行並比對上線 build-info.json。固定網址 https://syzdesignlab.github.io/bubble-tea-orbit/ 尚待遠端 CI 與線上操作驗證。未確認不得宣稱完成。
- 交接指令：請獨立審查 SyzDesignLab/bubble-tea-orbit BT-001.3 PR #1 最新 head，先讀 AGENTS、HANDOFF、GDD、DECISIONS、TEST_PLAN、BT-001.3，核對 Public、Pages 部署環境／CI 和 live build-info SHA、noreply metadata、固定 9:16 手機與電腦操作，不合併、不付費、不啟動新批次。

- root 本地整合已通過 24/24、Typecheck、正常與 Pages 專用 Build；模擬 SHA 標記通過。遠端部署仍待驗證。


## BT-001.3 首次正式部署與驗證（2026-12-24）
- 13 筆 GitHub 網頁提交（bacf736 至 6213ae2）完整核對：author 使用帳號專屬 users.noreply.github.com，committer 使用 GitHub 系統 noreply@github.com。原 Git 歷史不改，沒有 CLI 授權或其他庫修改。使用者只授權本工單暫時啟用帳號 Email 隱私設定，完成提交後須恢復原關閉狀態。
- 已驗證的首次部署 commit：6213ae2e586d825f796821fc99e8014d6c44761a，Push CI [51573348535](https://github.com/SyzDesignLab/bubble-tea-orbit/actions/runs/51573348535) bootstrap job 159397183113 24/24、0 fail、Typecheck、通常及 Pages Build 全部通過；deploy job 159397379459 成功。實際公開 build-info.json 回傳同 SHA、runId 51573348535。PR CI 51573358867 目前執行中；最新狀態以 PR Checks 為準。
- 固定試玩：https://syzdesignlab.github.io/bubble-tea-orbit/ 。實際線上 Chrome 操作三杯，331 現金／39 回合；1363×936 視窗，360×640 邏輯舞台，526.5×936 置中、9:16、無整頁捲動。真實 URL 下載的 HTML/CSS/JS 與 SHA marker 另以本地鏡像運行八尺寸瀏覽器回歸，8/8 通過；包含六個觸控模擬及兩個桌面滑鼠、橫放、取消/短拖、旋轉、三杯、補料、結算與重開。直接 headless 網路受環境限制，鏡像測試不是八種實機線上驗收。真實手機仍待使用者操作驗收，尤其 844×390 橫放的文字及按鍵舒適性。
- 部署靜態資源 SHA256：index.html e8fb48424e30ccb7402b2f7e26756f253ec2cc63f25c943221653fed3999fbf4；CSS 506d1361d66c6c8a4606bdbedd129d6abaccd5b96c1f4a96ec1a556e5f138fd3；JS cae3fcac966a3ab676b9e806ad7b3b268006dadd03dd1d01b34a8b4a235d5900。交接提交只修改文件；由 Git 事件再部署同一遊戲資源，最終 head、CI、部署 SHA 於 PR #1 最終說明及 build-info.json 核對。
- 已完成：公開審查、Public、Pages、CI 部署、實際線上操作、八尺寸模擬；待首席企劃獨立審查及手機實機驗收。PR #1 仍 Draft、main 未改，不啟動其他工單、不合併、不付費。

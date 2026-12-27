# ph-ot-nightdiff 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 本專案特有需求與分類依據

- **地區與分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="PH"`（Philippines，菲律賓 DOLE 勞動法規加班費、夜班津貼與假日倍率）。
- **法規年度中繼資料（R130 / R196）**：純邏輯檔 `calc.js` 導出 `LAW_META`（`region: 'PH'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-01-01'`, `reviewDue: '2027-01-01'`, `authority: 'Department of Labor and Employment (DOLE), Republic of the Philippines'`, `officialUrl: 'https://blr.dole.gov.ph/'`）。當系統 UTC 日期超過 `reviewDue` 時顯示 `#lawExpiryBanner` 低調黃色警示條提醒以最新官方公告為準，但維持開放試算。
- **語系與頂列策略（R127）**：`v001 · Beta` 期採單語 `['en']`（依 R127 強制不顯示 `#language` 語言選單，維持手機 `390×844` 頂列單行 `≤ 56px`）；摘除 `Beta` 轉正前須補齊全 18 語 UI，公開清單 `tools/directory-names.json` 已先填齊全部 18 語系在地名稱。
- **分享動機二分（R053）與回主頁連結（R110）**：本 App 屬純個人薪資試算工具，依 R053 將 `#share` 置於「？」說明彈窗頂端；`#moreApps`（`https://peterkuo.github.io/webApps/`）只放「？」底部（`#feedback` 旁）。
- **整數分位與時區防呆（R132）**：全金額以整數分（centavos，1 PHP = 100 centavos）計算，確保單項加總與總額零尾差；日期比較採用 `Date.UTC()` 避免 DST 誤差。
- **版本與交接**：依 `NEW-APP-PLAYBOOK.md` 維護 `docs/HANDOFF.md` 與 `docs/KNOWLEDGE.md`（四層結構）；「`收尾`」時依標準 SOP 更新交接與知識庫並釋放鎖。

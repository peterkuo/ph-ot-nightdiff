# ph-ot-nightdiff 接手紀錄

## 專案身分與發布狀態

- **Slug**：`ph-ot-nightdiff`
- **顯示名稱**：PH Overtime & Holiday Pay（中文：菲律賓加班費與假日倍率）
- **地區分類**：**(A) 類硬法規地區限定 App**，`data-region="PH"`（Philippines DOLE 勞動法規，2025–2026 基準）
- **目前版本**：`v001 · Beta`（`version.js` = `'v001'`）
- **評審團 2.1 最終分數**：**93 / 100**（第 2 輪複驗，零 P0/P1；合規底線 R105 / R110 / R099 / R053 / R127 / R130 / R170 / R203 全 Pass）
- **發布狀態**：已完成本機 `main` 乾淨提交與 Local `catalog.mjs` 登記，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。

## 施工前查核與適用條件

- **查核日期**：2026-12-27
- **依循規範**：`webapp-kit/NEW-APP-PLAYBOOK.md`（2026-12-27 最新版）、`languages.md`（R127 / R130 / R132）、`docs/TASTE.md`、`docs/KNOWLEDGE-CALC-FINANCE.md`、`docs/AUDIT.md`（評審團 2.1 校準標準與 R203）。
- **適用範圍**：菲律賓私部門 DOLE 勞工法規（Labor Code Arts. 83, 86, 87, 93, 94）加班費、10PM–6AM 夜班津貼（+10%）、國定假日與特別非工作日試算。
- **語系豁免紀錄（Beta）**：依 R127 與 `languages.md`，(A) 類 `v001 · Beta` 採單語 `['en']` 並完全隱藏 `#language`（`<header>` 與「？」內皆不顯示語言選單）；轉正摘 `Beta` 前須補齊全 18 語 UI。`tools/directory-names.json` 已填齊全部 18 語系在地名稱。

## 硬防線與雙端實測紀錄

- `node tools/icons.mjs`：已產生專屬時鐘＋新月向量 PNG 圖示（180 / 192 / 512）。
- `node tools/prepare-preview.mjs`：`Preview v001` 建置 `offline.html` 並同步 `#feedback` 版本參數。
- `node --test tools/verify.mjs`：**20 / 20 通過**（含 `LAW_META` 完整性、`isLawReviewDue` `Date.UTC` 跨年判斷、6 種 DOLE 日別與雙假日／未出勤假日公式、跨夜班表切分、R190 CSV BOM 與公式注入防禦、單語 R127 與 18 語目錄名稱驗證、離線白名單與 SW 一致性）。
- `node ../webapp-kit/tools/stability-lint.mjs . --strict`：**0 error(s), 0 warn(s)**。
- `node ../webapp-kit/tools/stability-smoke.mjs ph-ot-nightdiff`：**8 / 8 gates PASS**。
- **雙端實機視口截圖實測**（無頭 Edge，獨立 Context ＋ `Browser.setDownloadBehavior: deny`）：
  - 桌機 `1280×800`：`scrollWidth=1265`, `scrollHeight=818` (`shRatio=1.02`), `.topbar` 高 `44px`，左右雙欄一屏完整呈現。
  - 手機 `390×844` Tab 1（Calculator）：`scrollWidth=390`, `scrollHeight=1011` (`shRatio=1.20`), `.topbar` 高 `44px`（≤ 56px），無水平溢位。
  - 手機 `390×844` Tab 2（Breakdown & Log）：`scrollWidth=390`, `scrollHeight=887` (`shRatio=1.05`), `.topbar` 高 `44px`。
- **尚未實機測試項目**：iPhone Safari / Android Chrome 實體手機觸控、PWA 加入主畫面安裝、實體印表機 A4 輸出與正式站 `/ph-ot-nightdiff/` GoatCounter 請求（待 GH 發布員上線後補測）。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- `en`: Calculate Philippines DOLE overtime, 10PM–6AM night differential (+10%), regular holiday (200%), and special day pay offline.
- `zh-TW`: 離線試算菲律賓 DOLE 加班費、10PM–6AM 夜班津貼（+10%）、國定假日（200%）與特別非工作日薪資（PH）。
- `zh-CN`: 离线计算菲律宾 DOLE 加班费、10PM–6AM 夜班津贴（+10%）、法定假日（200%）与特别非工作日薪资（PH）。
- `ja`: フィリピン DOLE 労働法に基づく残業代・深夜手当（+10%）・祝日倍率（200%/130%）をオフライン計算（PH）。
- `ko`: 필리핀 DOLE 노동법 기준 초과근무, 야간수당(+10%), 정규·특별공휴일 급여를 오프라인으로 계산합니다(PH).
- `es`: Calcula sin conexión horas extra, recargo nocturno (+10%, 22–6 h) y festivos de Filipinas según normas DOLE (PH).
- `pt`: Calcule offline horas extras, adicional noturno (+10%, 22h–6h) e feriados nas Filipinas conforme regras do DOLE (PH).
- `fr`: Calculez hors ligne les heures supplémentaires, la prime de nuit (+10 %) et les jours fériés aux Philippines selon le DOLE (PH).
- `de`: Berechnen Sie Überstunden, Nachtzuschlag (+10 %, 22–6 Uhr) und Feiertage auf den Philippinen (DOLE) offline (PH).
- `it`: Calcola offline straordinari, indennità notturna (+10%, 22–6) e festività nelle Filippine secondo le regole DOLE (PH).
- `ru`: Офлайн-расчет сверхурочных, ночной надбавки (+10%, 22:00–06:00) и праздничных на Филиппинах по нормам DOLE (PH).
- `tr`: Filipinler DOLE kurallarına göre fazla mesai, gece zammı (+%10) ve resmi tatil ücretlerini çevrimdışı hesaplayın (PH).
- `ar`: احسب العمل الإضافي وبدل الليل (+10% من 10م إلى 6ص) وإجازات الفلبين الرسمية وفق قواعد DOLE دون اتصال (PH).
- `hi`: फ़िलीपींस DOLE नियमों के अनुसार ओवरटाइम, नाइट शिफ्ट (+10%) और अवकाश वेतन ऑफ़लाइन गणना करें (PH)।
- `bn`: ফিলিপাইনের DOLE নিয়ম অনুযায়ী ওভারটাইম, নাইট শিফট (+১০%) ও ছুটির বেতন অফলাইনে হিসাব করুন (PH)।
- `id`: Hitung lembur, tunjangan malam (+10% 22.00–06.00), dan tarif hari libur Filipina sesuai aturan DOLE secara luring (PH).
- `vi`: Tính ngoại tuyến lương tăng ca, phụ cấp ca đêm (+10% 22h–6h) và ngày lễ tại Philippines theo chuẩn DOLE (PH).
- `th`: คำนวณค่าล่วงเวลา ค่ากะกลางคืน (+10% 22:00–06:00) และค่าจ้างวันหยุดของฟิลิปปินส์ตามเกณฑ์ DOLE แบบออฟไลน์ (PH)

## 歷史版本與正式站說明

- `history/index.json` 為首發空清單 `[]`，`tools/blocked-versions.json` 為 `[]`。
- 正式站 `/ph-ot-nightdiff/` 啟用後，GoatCounter 僅於線上頂層可見頁面計數一次，完全隔離本機試算資料與查詢參數。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T14:02:23.771Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ph-ot-nightdiff（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ph-ot-nightdiff/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ph-ot-nightdiff --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 本機候選

phase6 wave4 PH-OT-NIGHTDIFF-P2-001 夜間加班手填四小時只計三小時 local_candidate。Chrome 與離線版原例、邊界及恢復紀錄見 _codex-review/lifecycle-20261229/phase6/wave4/T4/ph-ot-nightdiff.json。未提交、發布或獨立驗收。

## v002｜A 軌 `calculator-kit` 同位取代完成（2027-01-01）

- **架構升級**：單一引擎轉接層 `calc.js` 改由 `calculator-kit` v1.1.0（`calc-kit.js` + `calc-descriptor.js`，來源為 `tools/calculator-kit/descriptor.json`）驅動，完全移除手寫倍數表與浮點公式；保留既有 `ph-ot-nightdiff.state.v1` 無損讀寫與可回退性、既有 `manifest.webmanifest`（`scope/start_url: "./"` 無新增 `id`）與全部既有賣點（Daily/Hourly/Monthly 261 & 313、6 種 DOLE 日別、Double Holiday / Paid Unworked Holiday、By Hours & By Shift Clock、15 天 Cut-off Log、CSV UTF-8 BOM + 公式防護、A4 Print Slip）。
- **Parity Matrix 摘要**：
  - `preserved`：薪資基準（Daily/Hourly/Monthly 261 & 313）、6 種 DOLE 日別與 NSD +10%、法定例外（Double/Unworked Regular Holiday）、`By Shift Clock` 跨夜中段扣餐休切分、清空/調低欄位不洗掉 `nsdRegHours`/`nsdOtHours`、`LAW_META.reviewDue`（維持 `2027-01-01` 不順延）、15 天 Cut-off Log / Undo / CSV / A4 Print Slip、R127 單語 Beta 隱藏 `#language`、R053 `#share` 在「？」頂端、R110 `#moreApps` 在「？」底部、SW / `offline.html` / `history/` 隔離。
  - `corrected`：① **浮點 `HALF_UP` 誤差修正（`edge-300`）**：`hourly ₱31,300.00, ordinary, nsdOtHours=2.01` 精確值 `786412.5` centavos，舊 JS float 錯捨為 `786412`，新 `BigInt` 引擎正確進位為 `786413`；② **`PH-OT-NIGHTDIFF-P2-001` 根治**：移入 DAG 原生 `round.clamp`（`hardMax: "$in.otHours"` / `"$in.regHours"`），移除脆弱的 capture-phase patch，超界即原地顯示 `role="alert"`、主讀數與明細優雅撤回為 `—`、停用 Add/Copy/Print、保留 `Cut-off Shift Log` 可見、不將無效草稿寫入 `localStorage`、不抹除欄位輸入值。
  - `improved`：新增 `tools/calculator-kit/descriptor.json`、`tools/oracles/index.json`（16 筆獨立 Oracle）、`tools/calculator-kit/calculator-kit.lock.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`；並修復既有 `css-print-hidden-guard`（全域 `[hidden] { display: none !important; }`）。
- **驗證全綠紀錄**：
  - `check-law-spec.mjs ph-ot-nightdiff --require-r0-verified`：`ok: true`（`R0-VERIFIED`）。
  - 三方對拍（舊引擎 × 新引擎 × 16 筆獨立 Oracle）：**1,616 組有效輸入**（16/16 Oracle 通過、1,615 雙引擎全同、1 筆 `edge-300` 浮點漂移經有理數驗證由 BigInt 修正、0 未決差異、0 回歸錯誤、3,232 次不變量檢查 0 失敗）＋ **200 組 `PH-OT-NIGHTDIFF-P2-001` 超界撤回測試** ＋ **雙向回退演練 PASS** ＋ **4/4 突變攔截**。
  - `node tools/prepare-preview.mjs`：`Preview v002`（同步 `index.html` `feedback ?v=v002` 與重建 `offline.html`）。
  - `node --test tools/verify.mjs`：**20 / 20 PASS**。
  - `node verify-calc-app.mjs ph-ot-nightdiff --require-law-spec --smoke`：**PASS**（16 Oracles / 6 R230 checks / `stability-lint --strict` **0 error, 0 warn** / `stability-smoke` **8/8 gates**）。
  - 無頭 Chrome 隔離實測（R221/R160/R115）：桌機 `1280×800`（`topbar=44px`, `scrollW=1265`, `scrollH=818`, `₱1,070.00`）、`PH-OT-NIGHTDIFF-P2-001`（OT=3 / NSD OT=4 撤回、改 3 復原 `₱1,232.50`、降 OT=2 再撤回、切 Shift Clock `₱947.50`）、R202 列印隱藏保護、手機 `390×844` Tab 1（`topbar=44px`, `scrollW=390`, `scrollH=1011`）與 Tab 2（`scrollW=390`, `scrollH=913`）、離線單檔 `offline.html`（`file://` 零錯誤，正常撤回與復原）；實看截圖評審團 2.1 自評 **97 / 100（0 P0 / 0 P1）**。
- **尚未測試／待同步事項**：實體 iOS Safari / Android Chrome 觸控、PWA 加入主畫面、實體印表機列印與線上 GitHub Pages 部署後複驗；`webapp-kit/tools/regional-inventory.json` 依單案隔離原則未於本對話更動，交由統籌更新。
- **發布方式**：`git commit & push origin main` 並執行 `publish-app.mjs ph-ot-nightdiff --sync --queue` 投遞 `directory-queue`。

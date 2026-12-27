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

# ph-ot-nightdiff 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `ph-ot-nightdiff` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 為菲律賓私部門勞工與 HR 提供零上傳、零依賴的 DOLE 勞動法規加班費（平日 125% / 休息日與特別非工作日 169%）、10PM–6AM 夜班津貼（+10%）與國定假日（200% / 260%）精確試算與 15 天結算班表對帳工具。

### 🏛️ 不可動憲法原則
- **(A) 類硬法規地區限定（`data-region="PH"`）**：所有乘數與係數嚴守菲律賓 Labor Code（Arts. 83, 86, 87, 93, 94），並於 `calc.js` 導出 `LAW_META`（`region`, `taxYear`, `effectiveFrom`, `reviewDue`, `authority`, `officialUrl`）；超過 `reviewDue` 須顯示低調黃條警示但維持開放試算（R130）。
- **整數分位守恆**：所有金額運算以整數 centavos（1 PHP = 100 centavos）為基準，各分項四捨五入後加總必精確等於總額（`regularPayCents + otPayCents + totalNsdPayCents === totalPayCents`）。
- **單語 Beta 頂列紀律（R127）**：Beta 期採單語 `['en']` 並完全隱藏 `#language`，手機 `390×844` 頂列必須維持單行 `≤ 56px`；摘除 `Beta` 轉正前須補齊全 18 語介面。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——新 App 出廠前必先在 AI 內部完成「硬防線全綠 ⇄ 獨立唯讀評審團 2.1 實看桌機／手機截圖達 ≥ 90 分且零 P0/P1」閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜**未滿 1 小時或整點分位捨入規則**｜目前採各明細列（Regular / OT / NSD Reg / NSD OT）分別以未捨入時薪 `hourlyCentsExact` 乘倍率與時數後 `Math.round` 至最近 centavo，再加總為總薪資，確保明細加總與總額 100% 一致不差 1 centavo；實務上部分菲律賓 HR 系統會先將 `Daily / 8` 捨入到 2 位小數再乘倍率，兩者在非整除日薪（如 ₱645/day = ₱80.625/hr）可能差 ₱0.01–0.05｜未來若有需求可於法定例外區加開「先捨入時薪至 2 位小數」選項。
- `2026-12-27`｜**Shift Clock 跨夜扣餐休演算法**｜依菲律賓常見排班慣例，無薪餐休預設從班表正中段扣除，前 8 小時工時歸 Regular、超過 8 小時歸 OT，且工時落於 `22:00–06:00` 區間者採逐分鐘模擬精確歸入 `NSD Reg` 或 `NSD OT`，徹底免疫跨午夜計算誤差｜若班表餐休非正中段，使用者可一鍵切回 `By Hours` 手動微調 4 欄時數。
- `2026-12-27`｜**輸入編輯狀態與計算夾取分離**｜早期 `normalizeConfig` 在編輯時直接用 `Math.min(regHours, nsdRegHours)` 覆寫狀態，導致清空 `Regular hrs` 重新輸入時會順手把 `NSD hrs` 歸零。已改為僅在計算階段處理，且於 `2027-01-01` 升級為 `calculator-kit` DAG 原生 `round.clamp`（`hardMax: "$in.regHours"` / `"$in.otHours"`）：保留使用者已輸入的 NSD 欄位數值不抹除，但在超界（如 `OT=3, NSD OT=4`）時明確警示並撤回計算結果，根治 `PH-OT-NIGHTDIFF-P2-001` 靜默截斷問題。
- `2027-01-01`｜**`reviewDue` 與 `timeZone` 對齊說明**｜`docs/LAW-SPEC.md` 雙核窗口覆核日記載 `2027-01-15`；本案依「不因換代自動順延覆核日」原則保留既有 `AGENTS.md` / `calc.js` 的 `reviewDue: '2027-01-01'` 與 `timeZone: 'UTC'`，與 R130「依系統 UTC 日期判斷是否顯示黃條警示」一致；`DEFAULT_EVAL_DATE = '2026-06-01'` 釘選在 `[2018-01-01, 2027-01-01)` 規則集，確保跨年後仍可正常開放試算並提示警示條。
- `2027-01-01`｜**BigInt 引擎修正 JS 浮點 `HALF_UP` 漂移（`edge-300`）**｜三方對拍 1,616 組實證發現舊版 float 引擎在 `hourly ₱31,300.00, ordinary, nsdOtHours=2.01`（精確值 `786412.5` centavos）會因 IEEE-754 誤差錯捨為 `786412`；升級為 `calculator-kit` BigInt 分子分母運算後精確進位為 `786413`。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-27`｜**R053 分享鍵置入「？」頂端**｜本工具屬純個人薪資核對試算（含 15 天班表紀錄），依 R053 與 `TASTE.md` 將 `#share` 置於「？」彈窗頂端，守住主頁簡潔；主頁結果卡聚焦「加入 Cut-off 紀錄 / 複製摘要 / 列印 A4」。
- `2026-12-27`｜**桌機雙欄一屏＋手機語意雙分頁**｜桌機 `1280×800` 採左輸入右即時明細雙欄並於 `@media (min-width: 920px)` 將 4 欄時數排成單列（`shRatio=1.02`）；手機 `390×844` 拆為 `Calculator`（含吸頂即時總薪資條）＋ `Breakdown & Log`，壓低 `shRatio` 至 `1.20` / `1.05`。

### 踩坑與解法（防重踩）
- `2026-12-27`｜**清空輸入框觸發連動欄位被夾成 0**｜`oninput` 若將空字串轉 0 且 `normalizeConfig` 同時反寫連動欄位上限，會摧毀相依欄位；解法是 `normalizeConfig` 僅做個別欄位硬邊界限制，跨欄位約束（如 `nsdReg <= reg`）延後至純計算階段處理（`verify.mjs` 已加回歸測試）。
- `2026-12-27`｜**`stability-lint` 跨年度 `reviewDue` 與 R161/R202 列印規則**｜`LAW_META.reviewDue` 在 `calc.js`＋`app.js` 合計至少出現兩處比對邏輯才不觸發 `law-reviewdue-check-missing`；全域 `[hidden] { display: none !important; }` 不可僅包在 `@media screen` 內，否則觸發 `css-print-hidden-guard`（R202），已於 `2027-01-01` 改回全域並實測列印隱藏警示不外洩。
- `2027-01-01`｜**`lastValidConfig` 持久化護欄**｜跨欄超界（如 `nsdOtHours > otHours`）或空值草稿絕不寫入 `localStorage`，`saveState()` 僅持久化通過 `calculateShiftPay().actionsAllowed` 的合法 `config`（`log` 仍可獨立儲存），重整後維持乾淨有效狀態且不污染既有 `ph-ot-nightdiff.state.v1`。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-27`｜**不做 SSS / PhilHealth / Pag-IBIG / BIR 預扣稅表**｜本專案聚焦 DOLE 加班費、夜班津貼與假日倍率加總（Gross Shift & Cut-off Pay），避免把高頻變動的多項社會保險級距塞進首屏破壞 80/20 純度。
- `2027-01-01`｜**已棄用舊版 DOM capture-phase 補丁**｜`v002` 候選版曾用尾端 `addEventListener(..., true)` 攔截與 `body .pending-input { display: none !important; }` 隱藏整個右欄，改由 `calculator-kit` DAG 原生 `round.clamp` + `render()` 優雅撤回替代，並保持 `Cut-off Shift Log` 可見可用。
- `2026-12-27`｜**（已過時標註）首發單線建倉規則僅限新 App**｜`ph-ot-nightdiff` 已建 GitHub 倉，後續改版依 R162 驗收全綠後可直接 `git push` 並投遞 `directory-queue`。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未壓縮項目）

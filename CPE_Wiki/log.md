# CPE LLM Wiki — Ingest 更新日誌

> 每次 AC 一題後，由 AI 整理題目精髓、AC 程式碼、語法概念與個人踩坑紀錄並同步更新 `index.md`。

---

## [2026-11-27] 初始化 CPE LLM Wiki ＋ Ingest 第 1 題 `YKL49 / UVa 11321`
- **建立架構**：`index.md`、`log.md`、`problems/`、`concepts/`。
- **收錄題目**：[01-YKL49-UVA11321.md](problems/01-YKL49-UVA11321.md)（已於瘋狂程設通過 AC，同時確認 `#include <bits/stdc++.h>` 與省略 `return 0;` 可正常編譯通過）。
- **新增概念卡**：[custom-sort.md](concepts/custom-sort.md)（全域變數黑板、`cmp` 裁判規則、負數奇偶判斷 `!= 0`）。
- **收錄個人除錯經驗**：`a % m` 誤打為 `a & m`（合法運算符不會觸發編譯錯誤，需特別留意）。

## [2026-11-27] Ingest 第 2 題 `YKL01 / UVa 10055`
- **收錄題目**：[02-YKL01-UVA10055.md](problems/02-YKL01-UVA10055.md)（6 行極簡 AC！）。
- **新增概念卡**：[io-and-types.md](concepts/io-and-types.md)（三大輸入外框與 `int` / `long long` 選擇口訣）。

## [2026-11-27] Ingest 第 3 題 `YKL02 / UVa 10783`
- **收錄題目**：[03-YKL02-UVA10783.md](problems/03-YKL02-UVA10783.md)（T 組外框、`Case` 格式、存錢筒歸零）。

## [2026-11-27] Ingest 第 4 題 `YKL03 / UVa 10812`
- **收錄題目**：[04-YKL03-UVA10812.md](problems/04-YKL03-UVA10812.md)（聯立方程式＋兩種無解判斷）。
- **新增概念卡**：[math-formula.md](concepts/math-formula.md)（先推公式再寫程式、整數除法砍小數地雷）。
- **更新概念卡**：[io-and-types.md](concepts/io-and-types.md) 補上 `while (t--)` 寫法，並補連結第 03、04 題。

## [2026-11-28] 補齊全 49 題完整詳解與解答 ＋ 建置手機版隨身複習網頁
- **完整題庫預習**：將剩餘 45 題（第 05～49 題）全部補齊「題目一句話、10 秒速記精髓、極簡 AC 程式碼、地雷紀錄」（維持真實進度：`4 / 49 已AC`，其餘標記 `📖 待練預習`）。
- **新增 5 張概念積木卡**：`string-and-char`、`number-theory-and-base`、`array-and-frequency`、`simulation-and-2d`、`sorting-and-median`（合計 8 張）。
- **建置網頁與部署**：產出單頁手機複習網頁 `docs/index.html`（含搜尋、狀態篩選、深色模式、考前默背程式碼遮罩），並推送至 GitHub Pages（`zikii647/cpe-wiki`）。

## [2026-11-28] AC 第 5 題 `YKL04 / UVa 10071`
- **實戰通過**：[05-YKL04-UVA10071.md](problems/05-YKL04-UVA10071.md) 正式於瘋狂程設 5 行秒殺 AC（進度 `5 / 49`），並同步更新 Ahbi 網頁。

## [2026-11-28] AC 第 6 題 `YKL05 / UVa 11150`
- **實戰通過**：[06-YKL05-UVA11150.md](problems/06-YKL05-UVA11150.md) 正式於瘋狂程設以 `int(n * 1.5)` 5 行秒殺 AC（進度 `6 / 49`），同步更新 Ahbi 網頁。

## [2026-11-28] AC 第 7 題 `YKL06 / UVa 10190`（第一題全新解鎖！）
- **實戰通過**：[07-YKL06-UVA10190.md](problems/07-YKL06-UVA10190.md) 一次通過 AC（進度 `7 / 49`），並補記 `continue` vs `break` 白話觀念，同步更新 Ahbi 網頁。

## [2026-11-28] AC 第 8 題 `YKL07 / UVa 11461`（第二題全新解鎖！）
- **實戰通過**：[08-YKL07-UVA11461.md](problems/08-YKL07-UVA11461.md) 一次通過 AC（進度 `8 / 49`），同步更新 Ahbi 網頁。

## [2026-11-28] AC 第 9 題 `YKL08 / UVa 100`
- **實戰通過**：[09-YKL08-UVA100.md](problems/09-YKL08-UVA100.md) 一次無失誤 AC（進度 `9 / 49`），同步更新 Ahbi 網頁。

## [2026-11-28] AC 第 10 題 `YKL09 / UVa 10931`（破雙位數里程碑！）
- **實戰通過**：[10-YKL09-UVA10931.md](problems/10-YKL09-UVA10931.md) 通過 AC（進度 `10 / 49`）。
- **收錄個人踩坑**：空字串誤打成 `" "` 導致 `reverse` 後吃 PE，改記更省力的寫法 `string s;`（已收錄至雷區總表並同步 Ahbi 網頁）。

## [2026-11-28] AC 第 11 題 `YKL10 / UVa 12019`
- **實戰通過**：[11-YKL10-UVA12019.md](problems/11-YKL10-UVA12019.md) 一次通過 AC（進度 `11 / 49`），同步更新 Ahbi 網頁。

## [2026-11-28] AC 第 12 題 `YKL11 / UVa 10035`
- **實戰通過**：[12-YKL11-UVA10035.md](problems/12-YKL11-UVA10035.md) 修正漏打 `<<` 後通過 AC（進度 `12 / 49`），同步更新 Ahbi 網頁。

## [2026-11-28] Ingest CPE 考場須知與瘋狂程設實戰指南
- **新增檔案**：[exam-guide.md](exam-guide.md)（整理 2026/12/08 報到與考試時程、必帶證件與違禁規範、瘋狂程設登入／測試／6 種評測代碼速查、考前 50 分鐘必做 4 件事、打程式提速撇步與 3 小時穩拿 2 題策略）。
- **網站整合**：於「⚡ 速查」分頁新增 `🏛️ 考場須知`、`⚡ 起手式`、`🚨 踩坑雷區` 子切換，並讓 Ahbi 支援關鍵字直達考場須知。

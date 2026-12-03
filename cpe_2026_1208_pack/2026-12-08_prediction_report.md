# 2026/12/08 CPE 出題趨勢預測與最後 4 天衝刺策略報告（64 場全歷史升級版）

> **分析基準日**：2026-12-04（距離 2026/12/08 考場尚餘 4 天）  
> **資料來源**：`cpe_problems_full.json` ＋ `cpe_problems_merged_summary.csv`（已整合 `cpe.guide` ＋ CPE 銘傳官網全歷史，共 **64 場、444 題**，`2010-06-09` ～ `2026-10-06` **零缺漏**）  
> **量化統計腳本**：`analyze_cpe.py`（完整數據存於 `cpe_analysis_metrics.json`）

---

## 核心結論與 2026/12/08 考場預測（TL;DR）

1. **64 場全歷史揭曉：舊制 CPE49「3 次超高頻王炸」與精準縮減清單**：
   - **2013-10 新制以來 52/52 場 100% 鐵律**：每場 Q1–Q3 必考 CPE49（2024–2026 近 11 場嚴格恰好 1 題，其中 **45.5%** 落在 Q1）。全 64 場僅 2010-10-11（改列 Q5）與 2013-03-26 舊系統時期 Q1–Q3 為 0。
   - **重複冷卻週期（全歷史 28 次重複）**：平均間隔 **6.86 年**（中位數約 6.0 年）。除 2010→2011 舊系統草創特例 `10035`（0.42 年）外，**其餘 27 次重複間隔最短為 2.74 年**（純 2013 新制後最短約 3.01 年）。因此 **2025–2026 剛考過的 7 題**與 **2024 考過的 4 題**（1.99–2.63 年）仍維持低優先排除池，實戰有效池縮為 **38 題**。
   - **最大數據翻盤（Tier A 從 6 題擴增至 15 題，Tier C 從 15 題收斂至僅 3 題）**：
     - **🔥 Tier A+ 超核心（歷史考過 3 次且近 3 年未出，5 題頭號鎖定）**：`10415`（冷卻 22 場 / 6.0 年）、`118`（3 次皆 Q3，冷卻 19 場 / 5.0 年）、`11332`（3 次皆 Q1，冷卻 16 場 / 4.1 年）、`10035`（冷卻 14 場 / 3.7 年）、`10242`（**2010/12、2016/12、2023/12 三次全在 12 月**，冷卻 11 場 / 3.0 年）。
     - **🔥 Tier A 高頻冷卻（出現 2 次且近 3 年未出，10 題）**：`11005`（46 場 / 12.0 年，補進位制缺口）、`10038`（9.7 年）、`299`（9.2 年）、`10409`（8.2 年）、`10050`（6.1 年）、`12019`（5.7 年）、`10642`（4.7 年）、`10190`（4.5 年）、`10931`（4.0 年，前次 12 月）、`11349`（3.6 年）。
     - **📋 Tier C 真・從未考過（全 64 場 0 紀錄）**：補齊 21 場後，16 年來真正從未出過的只剩 **3 題**（`10055`、`10057`、`10812`）。
2. **2026 年前三場出現「六大零出現（0 題）高頻缺口」**（以 16 場歷年 12 月全歷史覆核仍成立）：
   - 對照 2024–2025（8 場）與往年 12 月（**16 場、111 題**），以下六個高頻子題型在今年前三場（`03-24`、`05-26`、`10-06`）**全部掛蛋（0 題）**，12/08 反彈機率最高：
     1. **BFS 最短路 / 圖論連通塊（DFS / Flood Fill）**（2024–2025 達 0.75 題/場、歷年 12 月 0.44 題/場，今年 0 題）→ **Q4–Q6 頭號警戒**
     2. **質數篩法（Sieve）/ 質因數 / GCD / LCM**（歷年 12 月達 **0.56 題/場**，今年 0 題）→ **Q2–Q4 極高機率反彈**
     3. **二分搜尋答案 / 滑動視窗 / 前綴和**（近兩年與 12 月皆達 **0.50 題/場**，今年 0 題）→ **Q4–Q5 頭號警戒**
     4. **進位制轉換 / 大數 / 模運算快速冪**（歷年 12 月達 0.44 題/場，今年 0 題）→ **易與 CPE49 在 Q1–Q3 連動**
     5. **MST（Kruskal）/ 並查集（DSU）/ Floyd-Warshall**（近兩年 0.38 題/場、12 月 0.31 題/場，今年 0 題）→ **Q6–Q7 補位候選**
     6. **回溯搜尋（Backtracking）與 Stack / 非圖論 Priority Queue**（今年皆 0 題；經典 LCS / 背包 DP 今年前 3 場亦僅出 1 題於 Q7，Q4–Q5 掛蛋）
3. **2024–2026 題位生態重大轉移**：
   - **Q1–Q3（保底生死線）**：不再只是純數學水題，**STL 容器與排序佔比從歷年 12 月的 8.7% 翻倍成長至 21.2%**，字串解析（`getline` / `stringstream`）升至 **24.2%**；Q1–Q3 有 97.0% 落於「模擬 / 字串 / 基礎數學 / STL 排序」。
   - **Q4–Q5（4–5 題分水嶺）**：**2024–2026 全數 22 題與歷年 12 月全數 30 題中「進階圖論 = 0%」**，由 `STL / 排序 / 貪心 / 二分`（27.3%）、`數學數論`（22.7%）、`DP`（18.2%）與 `BFS / DFS / 回溯`（18.2%）構成。
   - **Q6–Q7（拉開差距區）**：`DP`（36.4%）＋ `數學組合`（27.3%）＋ `進階圖論`（22.7%）合佔 **86.4%**。
4. **「舊考古題回鍋潮」規模翻倍**：補齊 2010–2013 早期場次後發現，2024–2026 共重出 **9 道 6–16 年前的非 CPE49 舊考古題**（`10125`、`10107`、`11639`、`11039`、`382`、`706`、`10591`、`11233`、`10010`），其中 5 題源自歷年 12 月場次，刷近年真題與經典舊題投報率極高。

---

## 資料盤點與方法論聲明

| 樣本區間 | 場次數 | 總題數 | 具自動文本/程式碼或核實分類比例 | 分析權重與用途 |
| :--- | :---: | :---: | :---: | :--- |
| **2024–2026（完整無缺漏）** | 11 場 | 77 題 | **73/77 (94.8%)** 自動分類 + 4 題經典 UVa 補齊 | **主權重（65%）**：反映最新出題風格、STL 使用率與題位分布 |
| **2010–2025 歷年 12 月（完整無缺漏）** | 16 場 | 111 題 | **39/111 (35.1%)** 自動 + **67/111** 核實 UVa 分類（95.5% 覆蓋） | **輔助長週期基準（35%）**：納入 2010–2012 早期 12 月場次，精準對照年底場次慣性 |
| **2010–2023 全體場次（完整無缺漏）** | 53 場 | 367 題 | **148/367 (40.3%)** 自動分類（已補入 119 題官網官方 C++ 程式碼） | 用於 **全歷史零死角 CPE49 輪值表**、16 年舊題重出追蹤與官方答對率分析 |

> **程式碼清理說明**：`analyze_cpe.py` 在分析 `code_blocks` 前已移除 C++/Python 註解、排除空區塊並重組斷行 token；補入銘傳官網 21 場缺漏場次後，2010–2026 全歷史已無任何場次盲區。

---

## 維度 1：CPE49 一顆星必考題全歷史輪值表與冷卻候選（64 場完整版）

### 1.1 關鍵量化規律

- **必考鐵律**：**2013-10 新制以來 52/52 場 100% 在 Q1–Q3 命中 CPE49**；全 64 場 Q1–Q3 累計命中 70 題次（Q1 25 次 / Q2 23 次 / Q3 22 次；早期曾有單場 2 題），唯二 Q1–Q3 為 0 的舊制場次為 `2010-10-11`（該場 `10415` 排於 Q5）與 `2013-03-26`。2024–2026 近 11 場則為嚴格 1 題（Q1 **5 次** / Q2 3 次 / Q3 3 次）。
- **冷卻週期（28 組歷史重複間隔）**：平均 **6.86 年**（最長 15.31 年，最短 0.42 年屬 2010→2011 舊制草創特例 `10035`；其餘 27 次間隔落在 **2.74 ～ 15.31 年**）。近 2 年（2025–2026）已考的 7 題（≤ 1.71 年）與 2024 已考的 4 題（1.99–2.63 年）仍低於新制最短 2.74 年，可放心列為低優先排除池。
- **12 月場次偏好**：2010–2025 共 16 場 12 月考題的 CPE49 高度偏好**進位制/數論**（`10929`、`11332`、`10235`、`11005`、`10101`、`11417`、`10931`、`10268`）與**幾何/狀態模擬**（**`10242` 三次全在 12 月**、`10415`、`118`）。

### 1.2 高優先候選分級摘要（64 場修正後）

- **🔥 Tier A+（歷史 3 次超高頻且近 3 年未出 — 5 題絕對核心）**：
  - `UVa 10415` Eb Alto Saxophone Player（**3 次**，冷卻 22 場 / 6.0 年，前次 12 月）
  - `UVa 118` Mutant Flatworld Explorers（**3 次全在 Q3**，冷卻 19 場 / 5.0 年，前次 12 月）
  - `UVa 11332` Summing Digits（**3 次全在 Q1**，冷卻 16 場 / 4.1 年，兩次在 12 月）
  - `UVa 10035` Primary Arithmetic（**3 次**，冷卻 14 場 / 3.7 年，補進位模擬）
  - `UVa 10242` Fourth Point!!（**3 次全部在 12 月**：2010/12、2016/12、2023/12，冷卻 11 場 / 3.0 年）
- **🔥 Tier A（歷史 2 次高頻且近 3 年未出 — 10 題重點複習）**：
  - `UVa 11005` Cheapest Base（冷卻 **46 場 / 12.0 年**，前次 12 月 ＋ 補 2026 進位制缺口）
  - `UVa 10038` Jolly Jumpers（37 場 / 9.7 年）、`UVa 299` Train Swapping（35 場 / 9.2 年）、`UVa 10409` Die Game（31 場 / 8.2 年）、`UVa 10050` Hartals（23 場 / 6.1 年）
  - `UVa 12019` Doom's Day Algorithm（21 場 / 5.7 年）、`UVa 10642` Can You Solve It?（18 場 / 4.7 年）、`UVa 10190` Divide, But Not Quite Conquer!（17 場 / 4.5 年）
  - `UVa 10931` Parity（15 場 / 4.0 年，前次 12 月 ＋ 進位缺口）、`UVa 11349` Symmetric Matrix（13 場 / 3.6 年）
- **⭐ Tier B（出現 1 次且冷卻 3–16 年 — 20 題，優先看與 2026 缺口重疊者）**：
  - 補質數/GCD 缺口：`10235 Simply Emirp`（13.0 年，前次 12 月）、`11417 GCD`（7.0 年，前次 12 月）、`10193 All You Need Is Love`（14.2 年，二進位+GCD）
  - 補進位制/大數缺口：`10929 You can say 11`（15.0 年，前次 12 月）、`10019 Funny Encryption Method`（13.5 年）、`10922 2 the 9s`（11.7 年）、`948 Fibonaccimal Base`（10.5 年）、`10101 Bangla Numbers`（8.0 年，前次 12 月）、`10093 An Easy Problem!`（3.1 年，2023-10）
  - 補字串/排序/經典超久冷卻：`11150 Cola`（16.0 年）、`272 TeX Quotes`（15.5 年）、`490 Rotating Sentences`（11.2 年）、`10062 Tell me the frequencies!`（10.7 年）
- **📋 Tier C（64 場全歷史從未出過 — 僅剩 3 題）**：
  - `10055 Hashmat the Brave Warrior`、`10057 A mid-summer nights dream`、`10812 Beat the Spread!`（16 年 64 場全歷史真・0 次紀錄，速瞄公式即可）
- **❄️ 已排除池（2024–2026 剛考過 11 題）**：
  - 2025–2026 剛考 7 題：`11461`、`11063`（2 次）、`100`（2 次）、`11321`（2 次）、`10226`、`10189`（2 次）、`10252`
  - 2024 考過冷卻 4 題：`10908`（3 次，2024-05）、`10008`（2 次，2024-10）、`10268`（2 次，2024-12）、`10041`（2024-04）

### 1.3 CPE49 完整 49 題全歷史輪值表（64 場零缺漏）

> 註：「已間隔場次」以完整 64 場計（`2026-10-06` 為 0 場）；「距今」為截至 `2026-12-08` 之年數。

| # | UVa | 英文題名 | 次數 | 最後出現日期 | 已間隔（64 場制 / 距今年數） | 歷次題位 | 輪值分級 | 參考連結 |
| :-: | :-: | :--- | :-: | :-: | :---: | :-: | :--- | :--- |
| 1 | **10415** | Eb Alto Saxophone Player | **3** | 2020-12-22 | 22 場 / 6.0 年 | Q5, Q3, Q3 | **🔥 Tier A+ #1（12月）** | [2020-12-22 Q3](https://cpe.guide/courses/previous/2020-12-22/3) |
| 2 | **118** | Mutant Flatworld Explorers | **3** | 2021-12-21 | 19 場 / 5.0 年 | Q3, Q3, Q3 | **🔥 Tier A+ #2（12月）** | [2021-12-21 Q3](https://cpe.guide/courses/previous/2021-12-21/3) |
| 3 | **11332** | Summing Digits | **3** | 2022-10-18 | 16 場 / 4.1 年 | Q1, Q1, Q1 | **🔥 Tier A+ #3** | [2022-10-18 Q1](https://cpe.guide/courses/previous/2022-10-18/1) |
| 4 | **10035** | Primary Arithmetic | **3** | 2023-03-21 | 14 場 / 3.7 年 | Q4, Q1, Q1 | **🔥 Tier A+ #4** | [2023-03-21 官網](https://cpe.mcu.edu.tw/cpe/test_data/2023-03-21) |
| 5 | **10242** | Fourth Point!! | **3** | 2023-12-12 | 11 場 / 3.0 年 | Q1, Q2, Q3 | **🔥 Tier A+ #5（3次全12月）** | [2023-12-12 Q3](https://cpe.guide/courses/previous/2023-12-12/3) |
| 6 | 10908 | Largest Squares | 3 | 2024-05-21 | 9 場 / 2.6 年 | Q3, Q3, Q3 | ❄️ Tier A2（2024 考過） | [2024-05-21 Q3](https://cpe.guide/courses/previous/2024-05-21/3) |
| 7 | **11005** | Cheapest Base | **2** | 2014-12-23 | **46 場 / 12.0 年** | Q1, Q3 | **🔥 Tier A + 進位缺口** | [2014-12-23 Q3](https://cpe.guide/courses/previous/2014-12-23/3) |
| 8 | **10038** | Jolly Jumpers | **2** | 2017-03-28 | 37 場 / 9.7 年 | Q3, Q2 | **🔥 Tier A 高頻冷卻** | [2017-03-28 Q2](https://cpe.guide/courses/previous/2017-03-28/2) |
| 9 | **299** | Train Swapping | **2** | 2017-09-26 | 35 場 / 9.2 年 | Q4, Q2 | **🔥 Tier A 高頻冷卻** | [2017-09-26 Q2](https://cpe.guide/courses/previous/2017-09-26/2) |
| 10 | **10409** | Die Game | **2** | 2018-10-02 | 31 場 / 8.2 年 | Q2, Q2 | **🔥 Tier A 高頻冷卻** | [2018-10-02 Q2](https://cpe.guide/courses/previous/2018-10-02/2) |
| 11 | **10050** | Hartals | **2** | 2020-10-20 | 23 場 / 6.1 年 | Q3, Q1 | **🔥 Tier A 高頻冷卻** | [2020-10-20 Q1](https://cpe.guide/courses/previous/2020-10-20/1) |
| 12 | **12019** | Doom's Day Algorithm | **2** | 2021-03-23 | 21 場 / 5.7 年 | Q3, Q1 | **🔥 Tier A 高頻冷卻** | [2021-03-23 官網](https://cpe.mcu.edu.tw/cpe/test_data/2021-03-23) |
| 13 | **10642** | Can You Solve It? | **2** | 2022-03-22 | 18 場 / 4.7 年 | Q1, Q2 | **🔥 Tier A 高頻冷卻** | [2022-03-22 官網](https://cpe.mcu.edu.tw/cpe/test_data/2022-03-22) |
| 14 | **10190** | Divide, But Not Quite Conquer! | **2** | 2022-05-24 | 17 場 / 4.5 年 | Q1, Q1 | **🔥 Tier A 高頻冷卻** | [2022-05-24 官網](https://cpe.mcu.edu.tw/cpe/test_data/2022-05-24) |
| 15 | **10931** | Parity | **2** | 2022-12-13 | 15 場 / 4.0 年 | Q1, Q1 | **🔥 Tier A + 進位缺口** | [2022-12-13 Q1](https://cpe.guide/courses/previous/2022-12-13/1) |
| 16 | **11349** | Symmetric Matrix | **2** | 2023-05-23 | 13 場 / 3.6 年 | Q1, Q2 | **🔥 Tier A 高頻冷卻** | [2023-05-23 Q2](https://cpe.guide/courses/previous/2023-05-23/2) |
| 17 | 10008 | What's Cryptanalysis? | 2 | 2024-10-15 | 8 場 / 2.2 年 | Q2, Q1 | ❄️ Tier A2（2024 考過） | [2024-10-15 Q1](https://cpe.guide/courses/previous/2024-10-15/1) |
| 18 | 10268 | 498-bis | 2 | 2024-12-10 | 7 場 / 2.0 年 | Q1, Q3 | ❄️ Tier A2（2024 考過） | [2024-12-10 Q3](https://cpe.guide/courses/previous/2024-12-10/3) |
| 19 | 11063 | B2-Sequence | 2 | 2025-05-20 | 5 場 / 1.6 年 | Q1, Q1 | ❄️ 排除（2025 剛考） | [2025-05-20 Q1](https://cpe.guide/courses/previous/2025-05-20/1) |
| 20 | 100 | The 3n + 1 problem | 2 | 2025-09-30 | 4 場 / 1.2 年 | Q1, Q1 | ❄️ 排除（2025 剛考） | [2025-09-30 Q1](https://cpe.guide/courses/previous/2025-09-30/1) |
| 21 | 11321 | Sort! Sort!! and Sort!!! | 2 | 2025-12-09 | 3 場 / 1.0 年 | Q3, Q2 | ❄️ 排除（2025 剛考） | [2025-12-09 Q2](https://cpe.guide/courses/previous/2025-12-09/2) |
| 22 | 10189 | Minesweeper | 2 | 2026-05-26 | 1 場 / 0.5 年 | Q2, Q2 | ❄️ 排除（2026 剛考） | [2026-05-26 Q2](https://cpe.guide/courses/previous/2026-05-26/2) |
| 23 | 11150 | Cola | 1 | 2010-12-23 | 61 場 / 16.0 年 | Q2 | ⭐ Tier B 超久未出 | [2010-12-23 官網](https://cpe.mcu.edu.tw/cpe/test_data/2010-12-23) |
| 24 | 272 | TeX Quotes | 1 | 2011-05-25 | 60 場 / 15.5 年 | Q2 | ⭐ Tier B 超久未出 | [2011-05-25 官網](https://cpe.mcu.edu.tw/cpe/test_data/2011-05-25) |
| 25 | **10929** | You can say 11 | 1 | 2011-12-20 | 58 場 / 15.0 年 | Q2 | **⭐ Tier B + 大數缺口** | [2011-12-20 官網](https://cpe.mcu.edu.tw/cpe/test_data/2011-12-20) |
| 26 | 10170 | The Hotel with Infinite Rooms | 1 | 2012-09-25 | 55 場 / 14.2 年 | Q2 | ⭐ Tier B 超久未出 | [2012-09-25 官網](https://cpe.mcu.edu.tw/cpe/test_data/2012-09-25) |
| 27 | **10193** | All You Need Is Love | 1 | 2012-09-25 | 55 場 / 14.2 年 | Q4 | **⭐ Tier B + 二進位/GCD** | [2012-09-25 官網](https://cpe.mcu.edu.tw/cpe/test_data/2012-09-25) |
| 28 | 10019 | Funny Encryption Method | 1 | 2013-05-28 | 52 場 / 13.5 年 | Q1 | ⭐ Tier B（進位制） | [2013-05-28 官網](https://cpe.mcu.edu.tw/cpe/test_data/2013-05-28) |
| 29 | **10235** | Simply Emirp | 1 | 2013-12-17 | 50 場 / 13.0 年 | Q2 | **⭐ Tier B + 質數缺口** | [2013-12-17 Q2](https://cpe.guide/courses/previous/2013-12-17/2) |
| 30 | 10783 | Odd Sum | 1 | 2014-05-27 | 48 場 / 12.5 年 | Q1 | ⭐ Tier B 超久未出 | [2014-05-27 Q1](https://cpe.guide/courses/previous/2014-05-27/1) |
| 31 | 10922 | 2 the 9s | 1 | 2015-03-24 | 45 場 / 11.7 年 | Q2 | ⭐ Tier B 超久未出 | [2015-03-24 Q2](https://cpe.guide/courses/previous/2015-03-24/2) |
| 32 | 490 | Rotating Sentences | 1 | 2015-10-06 | 43 場 / 11.2 年 | Q2 | ⭐ Tier B 超久未出 | [2015-10-06 Q2](https://cpe.guide/courses/previous/2015-10-06/2) |
| 33 | **10062** | Tell me the frequencies! | 1 | 2016-03-22 | 41 場 / 10.7 年 | Q3 | **⭐ Tier B + 排序重點** | [2016-03-22 Q3](https://cpe.guide/courses/previous/2016-03-22/3) |
| 34 | 948 | Fibonaccimal Base | 1 | 2016-05-24 | 40 場 / 10.5 年 | Q3 | ⭐ Tier B 超久未出 | [2016-05-24 Q3](https://cpe.guide/courses/previous/2016-05-24/3) |
| 35 | 10056 | What is the Probability? | 1 | 2017-05-23 | 36 場 / 9.5 年 | Q3 | ⭐ Tier B 超久未出 | [2017-05-23 官網](https://cpe.mcu.edu.tw/cpe/test_data/2017-05-23) |
| 36 | 10071 | Back to High School Physics | 1 | 2017-12-19 | 34 場 / 9.0 年 | Q2 | ⭐ Tier B 超久未出 | [2017-12-19 Q2](https://cpe.guide/courses/previous/2017-12-19/2) |
| 37 | 10101 | Bangla Numbers | 1 | 2018-12-18 | 30 場 / 8.0 年 | Q3 | ⭐ Tier B 超久未出 | [2018-12-18 Q3](https://cpe.guide/courses/previous/2018-12-18/3) |
| 38 | 10420 | List of Conquests | 1 | 2019-03-26 | 29 場 / 7.7 年 | Q3 | ⭐ Tier B 超久未出 | [2019-03-26 Q3](https://cpe.guide/courses/previous/2019-03-26/3) |
| 39 | 10221 | Satellites | 1 | 2019-05-28 | 28 場 / 7.5 年 | Q3 | ⭐ Tier B 超久未出 | [2019-05-28 官網](https://cpe.mcu.edu.tw/cpe/test_data/2019-05-28) |
| 40 | **11417** | GCD | 1 | 2019-12-17 | 26 場 / 7.0 年 | Q2 | **⭐ Tier B + GCD 缺口** | [2019-12-17 Q2](https://cpe.guide/courses/previous/2019-12-17/2) |
| 41 | 10222 | Decode the Mad man | 1 | 2021-10-19 | 20 場 / 5.1 年 | Q2 | ⭐ Tier B 超久未出 | [2021-10-19 Q2](https://cpe.guide/courses/previous/2021-10-19/2) |
| 42 | **10093** | An Easy Problem! | 1 | 2023-10-17 | 12 場 / 3.1 年 | Q2 | **⭐ Tier B + 進位缺口** | [2023-10-17 官網](https://cpe.mcu.edu.tw/cpe/test_data/2023-10-17) |
| 43 | 10041 | Vito's family | 1 | 2024-04-23 | 10 場 / 2.6 年 | Q1 | ❄️ 冷卻中（2024 考過） | [2024-04-23 Q1](https://cpe.guide/courses/previous/2024-04-23/1) |
| 44 | 11461 | Square Numbers | 1 | 2025-03-25 | 6 場 / 1.7 年 | Q1 | ❄️ 排除（2025 剛考） | [2025-03-25 Q1](https://cpe.guide/courses/previous/2025-03-25/1) |
| 45 | 10226 | Hardwood species | 1 | 2026-03-24 | 2 場 / 0.7 年 | Q3 | ❄️ 排除（2026 剛考） | [2026-03-24 Q3](https://cpe.guide/courses/previous/2026-03-24/3) |
| 46 | 10252 | Common Permutation | 1 | 2026-10-06 | 0 場 / 0.2 年 | Q2 | ❄️ 排除（2026 剛考） | [2026-10-06 Q2](https://cpe.guide/courses/previous/2026-10-06/2) |
| 47 | 10055 | Hashmat the Brave Warrior | 0 | 64 場全歷史從未出 | 16 年未出 | - | 📋 Tier C（`long long`） | [UVa PDF](https://onlinejudge.org/external/100/10055.pdf) |
| 48 | 10057 | A mid-summer nights dream | 0 | 64 場全歷史從未出 | 16 年未出 | - | 📋 Tier C（排序中位數） | [UVa PDF](https://onlinejudge.org/external/100/10057.pdf) |
| 49 | 10812 | Beat the Spread! | 0 | 64 場全歷史從未出 | 16 年未出 | - | 📋 Tier C（聯立方程） | [UVa PDF](https://onlinejudge.org/external/108/10812.pdf) |

---

## 維度 2：題位 × 題型分布（2024–2026 vs 歷年 16 場 12 月）與 STL 使用率

### 2.1 各題位主標籤比例對照

| 題位區間 | 題型主標籤 | 2024–2026 完整 11 場（N=77） | 2024–2026 純自動分類（n=73） | 歷年 12 月 16 場基準（已標籤 n=106） | 趨勢變化解讀 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Q1–Q3** | 模擬與矩陣實作 | **27.3%** (9) | 25.0% (8) | 32.6% (15) | 維持 Q1–Q3 第一大類 |
| *(保底區)* | 字串處理 | **24.2%** (8) | 25.0% (8) | 15.2% (7) | **顯著上升 (+9.0%)** |
| | 數學與數論組合 | **24.2%** (8) | 25.0% (8) | 43.5% (20) | 較早期大幅收斂，不再一枝獨秀 |
| | STL / 排序 / 貪心 / 二分 | **21.2%** (7) | 21.9% (7) | 8.7% (4) | **成長逾倍 (+12.5%)**，必考容器操作 |
| | BFS / DFS / 回溯 | 3.0% (1) | 3.1% (1) | 0.0% (0) | 偶發簡單回溯（如 `441 Lotto`） |
| **Q4–Q5** | STL / 排序 / 貪心 / 二分 | **27.3%** (6) | 28.6% (6) | 16.7% (5) | **近年 Q4–Q5 最大宗 (+10.6%)** |
| *(衝 4–5 題)* | 數學與數論組合 | **22.7%** (5) | 23.8% (5) | 26.7% (8) | 穩定高頻（質數篩、因數、幾何） |
| | 動態規劃 (DP) | **18.2%** (4) | 19.0% (4) | 10.0% (3) | **上升 (+8.2%)**，經典背包/LCS 下放到 Q5 |
| | BFS / DFS / 回溯 | **18.2%** (4) | 19.0% (4) | 16.7% (5) | 穩定考圖論遍歷（BFS/DFS/回溯） |
| | 模擬與矩陣實作 | 13.6% (3) | 9.5% (2) | 23.3% (7) | 少數複雜規則模擬（如 `665`、`10273`） |
| | 圖論進階 (最短路/MST/流) | **0.0%** (0) | 0.0% (0) | **0.0%** (0) | **16 年 12 月與近 3 年皆不曾出現在 Q4–Q5** |
| **Q6–Q7** | 動態規劃 (DP) | **36.4%** (8) | 35.0% (7) | 33.3% (10) | **鐵打不動的第一霸主**（位元/樹形/LIS/背包） |
| *(高段位區)* | 數學與數論組合 | **27.3%** (6) | 25.0% (5) | 20.0% (6) | 排容、數論分塊、矩陣快速冪、組合計數 |
| | 圖論進階 (最短路/MST/流) | **22.7%** (5) | 25.0% (5) | 16.7% (5) | Dijkstra / K 短路 / MST / Floyd / Dinic |
| | BFS / DFS / 回溯 | 9.1% (2) | 10.0% (2) | 6.7% (2) | 進階 Flood Fill / 樹遞迴（`12882`、`297`） |
| | 模擬與矩陣實作 | 4.5% (1) | 5.0% (1) | 16.7% (5) | 極少數邏輯推演（如 `1657 Game`） |

> 補充對照：補入官網官方程式碼後，2010–2023 具解題文本/程式碼之 Q1–Q3（n=80）中模擬與數學佔 92.5%、STL 僅 5.0%；對比之下，**2024–2026 的 Q1–Q3 已徹底演化為「模擬、字串、數學、STL 排序四大題型各約 1/4」的均衡考法**。

### 2.2 2024–2026 C++ STL 與核心技術實測使用率（有效程式碼 n = 71 題）

| STL / 核心元件 | 全體 71 題使用率 | Q1–Q3 (n=32) | Q4–Q5 (n=20) | Q6–Q7 (n=19) | 考場備戰意義 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `vector` | **59.2%** (42) | 43.8% | **75.0%** | **68.4%** | 動態陣列與鄰接表基礎 |
| `pair` / `tuple` | **32.4%** (23) | 21.9% | **40.0%** | **42.1%** | 雙鍵排序、圖論邊權與座標核心 |
| `sort`（含自訂 `cmp`） | **16.9%** (12) | 15.6% | **20.0%** | 15.8% | Q1–Q5 最常出現的標準前置動作 |
| 字元統計 / 大小寫處理 | **16.9%** (12) | **25.0%** | — | — | Q1–Q3 每 4 題就有 1 題考字元處理 |
| DP 陣列（背包 / LCS / LIS） | **16.9%** (12) | 0.0% | **20.0%** | **42.1%** | Q6–Q7 最高頻演算法 |
| `stringstream` / `getline` | **15.5%** (11) | **21.9%** | 15.0% | — | **Q1–Q3 處理空白行與不定長測資救命神器** |
| `map` / `unordered_map` | **12.7%** (9) | 12.5% | **20.0%** | — | 字串計數、字典序輸出、兩數和雜湊 |
| 排列組合 / 排容 (`C[i][j]`) | **12.7%** (9) | 6.2% | 15.0% | **21.1%** | 巴斯卡三角形預處理常駐 Q6–Q7 |
| BFS / DFS / 回溯 | **11.3%** (8) | 3.1% | 15.0% | **26.3%** | 2026 嚴重缺貨，12/08 必防 |
| 質數篩法 / 質因數 | **8.5%** (6) | 6.2% | **20.0%** | — | Q4 招牌題型，2026 尚未出現 |
| `queue` / `priority_queue` | **8.5%** (6) | 6.2% | 10.0% | 10.5% | BFS、Heap 模擬、Dijkstra 必備 |
| `set` / `unordered_set` | **5.6%** (4) | 12.5% | — | — | Q1–Q3 判環與自動去重排序 |
| 二分搜尋（手寫 / `lower_bound`） | **5.6%** (4) | — | **15.0%** | — | Q4–Q5 破關關鍵，2026 掛蛋 |

---

## 維度 3：2026 年前三場排查 vs 歷年 16 場 12 月題型缺口

### 3.1 2026 年前三場完整考題清單（21 題）

| 場次 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **2026-03-24** | `10591` Happy Number<br>*(模擬判環)* | `10010` Where's Waldorf?<br>*(字串/8向)* | `10226` Hardwood Species ★**CPE49**<br>*(字串/map)* | `10365` Blocks<br>*(數學因數)* | `11039` Building designing<br>*(排序+DP/貪心)* | `11526` H(n)<br>*(數論分塊)* | `12063` Zeros and Ones<br>*(位元DP)* |
| **2026-05-26** | `11639` Guard the Land<br>*(幾何數學)* | `10189` Minesweeper ★**CPE49**<br>*(矩陣模擬)* | `11956` Brainfuck<br>*(指標模擬)* | `665` False coin<br>*(暴力模擬)* | `1062` Containers<br>*(貪心+lower_bound)* | `297` Quadtrees<br>*(四元樹遞迴)* | `11481` Arrange the Numbers<br>*(排容組合)* |
| **2026-10-06** | `10696` f91<br>*(數學封閉解)* | `10252` Common Permutation ★**CPE49**<br>*(字串頻率)* | `10935` Throwing cards away I<br>*(queue 模擬)* | `10665` Diatribe against Pigeonholes<br>*(排序+貪心)* | `10125` Sumsets<br>*(雜湊枚舉)* | `10436` Cheapest way<br>*(Dijkstra)* | `10154` Weights and Measures<br>*(最長鏈DP)* |

### 3.2 主題型加權缺口排行（2024–2025 權重 65% ＋ 歷年 12 月 16 場權重 35%）

| 主標籤 | 2026 實際（3 場） | 2024–2025 場均 | 歷年 12 月 16 場場均 | 加權預期（3 場） | 缺口（預期 − 實際） | 12/08 判斷 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **BFS / DFS / 回溯** | **1** | 0.75 | 0.44 | 1.92 | **+0.92** | **頭號反彈缺口**（今年僅有四元樹，圖論 BFS/DFS 為 0） |
| **數學與數論組合** | **5** | 1.75 | 2.12 | 5.64 | **+0.64** | **12 月場次傳統大宗**（質數/GCD/進位制今年全缺） |
| **圖論進階 (最短路/MST/流)** | **1** | 0.50 | 0.31 | 1.30 | **+0.30** | 今年僅出 Dijkstra，MST/DSU/Floyd 尚未出現 |
| **動態規劃 (DP)** | **3** | 1.12 | 0.81 | 3.05 | **+0.05** | 維持每場 1–2 題剛性配置，Q4–Q5 經典背包/LCS 偏少 |
| 模擬與矩陣實作 | 4 | 1.12 | 1.69 | 3.97 | −0.03 | 正常水位（仍為 Q1–Q3 常客） |
| STL / 排序 / 貪心 / 二分 | 4 | 1.12 | 0.69 | 2.92 | −1.08 | 排序/雜湊已多，但「二分搜答案/前綴和」掛蛋 |
| 字串處理 | 3 | 0.62 | 0.56 | 1.81 | −1.19 | 今年已超額（3 場出 3 題） |

### 3.3 六大「2026 掛蛋（0 題）」細分子題型精準排查

| 細分子題型 | 2026 前 3 場 | 2024–2025（8 場） | 歷年 12 月（16 場） | 2026/12/08 最可能出現題位 |
| :--- | :---: | :---: | :---: | :--- |
| **BFS 最短路 / 圖論連通塊（DFS / Flood Fill）** | **0 題** | 6 題（0.75/場） | 7 題（0.44/場） | **Q4–Q6**（如 `10150`、`11518`、`12442`、`10336` 風格） |
| **質數篩法 / 質因數 / GCD / LCM** | **0 題** | 2 題（0.25/場） | **9 題（0.56/場）** | **Q2–Q4**（可與 CPE49 `10235` / `11417` / `10193` 連動） |
| **二分搜尋答案 / 滑動視窗 / 前綴和** | **0 題** | 4 題（0.50/場） | 8 題（0.50/場） | **Q4–Q5**（如 `907`、`13242`、`11536` 風格） |
| **進位制轉換 / 大數 / 模運算快速冪** | **0 題** | 3 題（0.38/場） | 7 題（0.44/場） | **Q1–Q3 或 Q6–Q7**（CPE49 `11005` / `10931` / `10929`） |
| **MST / 並查集（DSU）/ Floyd / Max-Flow** | **0 題** | 3 題（0.38/場） | 5 題（0.31/場） | **Q6–Q7**（如 `1234 RACING`、`13211 Geonosis`、`544`） |
| **回溯搜尋（Backtracking）& Stack / 非圖論 Heap** | **0 題** | 5 題（0.63/場） | 4 題（0.25/場） | **Q3–Q5**（如 `441 Lotto`、`673` 括號、`1203 Argus`） |

### 3.4 非 CPE49 舊考古題回鍋紀錄（2024–2026 共重出 9 題）

| UVa | 題名 | 跨度 | 重出軌跡 | 備戰意義 |
| :-: | :--- | :-: | :--- | :--- |
| **10125** | Sumsets | 15.8 年 | 2010-12 (Q5) → 2026-10 (Q5) | 12 月舊題隔代回鍋 |
| **10107** | What is the Median? | 14.0 年 | 2010-10 (Q2) → 2024-10 (Q2) | Q1–Q3 排序中位數送分題 |
| **11639** | Guard the Land | 13.0 年 | 2013-05 (Q3) → 2026-05 (Q1) | Q1–Q3 矩形交集送分題 |
| **11039** | Building designing | 11.8 年 | 2014-05 (Q5) → 2026-03 (Q5) | 排序＋貪心 |
| **382** | Perfection | 11.7 年 | 2013-03 (Q1) → 2024-12 (Q2) | Q1–Q3 因數加總送分題 |
| **706** | LC-Display | 10.0 年 | 2015-12 (Q3) → 2025-12 (Q3) | 12 月舊題精準隔 10 年重出 |
| **10591** | Happy Number | 8.3 年 | 2017-12 (Q1) → 2026-03 (Q1) | `set` 判環送分題 |
| **11233** | Deli Deli | 6.3 年 | 2017-12 (Q3) → 2024-04 (Q3) | `map` 查表＋字尾規則 |
| **10010** | Where's Waldorf? | 6.3 年 | 2019-12 (Q4) → 2026-03 (Q2) | 字串 8 方向掃描 |

> **2026/12/08 預期考卷結構畫像**：  
> - **Q1–Q3**：1 題 CPE49（高機率落在 **Tier A+ 3 次高頻** 或 **進位制/質數缺口**）＋ 1 題 STL 容器（`stack` / `map` / 自訂 `sort` / `set`）或字串解析 ＋ 1 題基礎數論/模擬。  
> - **Q4–Q5**：高機率從「**BFS / DFS 連通塊**」、「**質數篩法 / 因數預處理**」、「**二分搜答案 / 前綴和**」、「**一維背包 / LCS DP**」中抽出 2 題。  
> - **Q6–Q7**：1 題進階 **DP（背包/區間/LIS/狀態壓縮）** 或 **組合數學** ＋ 1 題 **MST / 並查集 / Floyd / BFS 變形圖論**。

---

## 維度 4：考前 4 天衝刺清單與實戰策略（12/04 ～ 12/07）

### 4.1 Top 20 精選必刷題清單（依 64 場全歷史重排）

#### 【第一梯隊】目標 2–3 題保底（Q1–Q3 必搶，Top 1–10）

| 順序 | UVa 題號 | 題名 | 考點分類 | 選題量化理由（64 場版） | 參考連結 |
| :-: | :-: | :--- | :--- | :--- | :--- |
| 1 | **10415** | Eb Alto Saxophone Player | CPE49｜按鍵狀態模擬 | **🔥 Tier A+ #1**：考過 **3 次**，冷卻 22 場（6.0 年），前次即 12 月場 | [前往題解](https://cpe.guide/courses/previous/2020-12-22/3) |
| 2 | **118** | Mutant Flatworld Explorers | CPE49｜2D 地圖模擬 | **🔥 Tier A+ #2**：考過 **3 次全在 Q3**，冷卻 19 場（5.0 年），前次 12 月 | [前往題解](https://cpe.guide/courses/previous/2021-12-21/3) |
| 3 | **11332** | Summing Digits | CPE49｜數論/遞迴 | **🔥 Tier A+ #3**：考過 **3 次全在 Q1**，冷卻 16 場（4.1 年），10 行秒殺 | [前往題解](https://cpe.guide/courses/previous/2022-10-18/1) |
| 4 | **10035** | Primary Arithmetic | CPE49｜逐位進位 | **🔥 Tier A+ #4**：考過 **3 次**（補齊 2023-03 後浮出），冷卻 14 場（3.7 年） | [官網真題](https://cpe.mcu.edu.tw/cpe/test_data/2023-03-21) |
| 5 | **10242** | Fourth Point!! | CPE49｜幾何向量 | **🔥 Tier A+ #5**：考過 **3 次全在 12 月**（2010/2016/2023），端點重合易 WA | [前往題解](https://cpe.guide/courses/previous/2023-12-12/3) |
| 6 | **11005** | Cheapest Base | CPE49｜2–36 進位制 | **🔥 Tier A + 缺口**：考過 **2 次**，冷卻 **46 場（12.0 年，前次 12 月）**，補進位缺口 | [前往題解](https://cpe.guide/courses/previous/2014-12-23/3) |
| 7 | **10931** | Parity | CPE49｜二進位/進位制 | **🔥 Tier A + 缺口**：考過 2 次，冷卻 15 場（4.0 年，前次 12 月），補進位缺口 | [前往題解](https://cpe.guide/courses/previous/2022-12-13/1) |
| 8 | **10409** | Die Game | CPE49｜3D 骰子模擬 | **🔥 Tier A**：考過 2 次，冷卻 31 場（8.2 年），考前必背骰子翻轉對應 | [前往題解](https://cpe.guide/courses/previous/2018-10-02/2) |
| 9 | **10235** | Simply Emirp | CPE49｜質數判定 | **⭐ Tier B + 缺口**：冷卻 50 場（13.0 年，前次 12 月），直擊 2026 質數缺口 | [前往題解](https://cpe.guide/courses/previous/2013-12-17/2) |
| 10 | **673** | Parentheses Balance | STL｜`stack` 括號配對 | 2025-09 Q3 真題，直擊 2026 `stack` 掛蛋缺口 ＋ 第 2 題保底必備積木 | [前往題解](https://cpe.guide/courses/previous/2025-09-30/3) |

> **保底零死角 15 分鐘速覽補充（其餘高風險 Tier A/B）**：  
> - **Tier A 剩餘 7 題**：`10038`（9.7 年）、`299`（9.2 年）、`10050`（6.1 年）、`12019`（5.7 年）、`10642`（4.7 年）、`10190`（4.5 年）、`11349`（3.6 年）  
> - **Tier B 補缺口重點**：`11417 GCD`（7.0 年）、`10193`（14.2 年，二進位+GCD）、`10929`（15.0 年，大數模 11）、`10062`（10.7 年，排序）、`490`（11.2 年，15 行短碼）、`10093`（3.1 年，進位整除）

---

#### 【第二梯隊】目標 4–5 題進階（Q4–Q5 破關＋搶攻 Q6，Top 11–20）

| 順序 | UVa 題號 | 題名 | 考點分類 | 選題量化理由（全數直擊 2026 掛蛋缺口） | `cpe.guide` 連結 |
| :-: | :-: | :--- | :--- | :--- | :--- |
| 11 | **10150** | Doublets | **BFS 最短路 + 路徑還原** | 2024-12 Q5 12 月真題；直擊 **2026 最大缺口（BFS/DFS = 0 題）** | [前往題解](https://cpe.guide/courses/previous/2024-12-10/5) |
| 12 | **11518** | Dominos 2 | **有向圖 DFS / BFS** | 2024-05 Q5 真題；最標準的鄰接表 + `vis[]` 連通塊計數模板題 | [前往題解](https://cpe.guide/courses/previous/2024-05-21/5) |
| 13 | **12442** | Forwarding Emails | **圖論 DFS + 記憶化** | 2025-03 Q5 真題；進階有向圖找環與記憶化 DFS，防 TLE 必練 | [前往題解](https://cpe.guide/courses/previous/2025-03-25/5) |
| 14 | **907** | Winterim Backpacking Trip | **二分搜尋答案 + 貪心** | 2025-09 Q5 真題；直擊 **2026 二分搜答案掛蛋**，經典「最小化最大值」 | [前往題解](https://cpe.guide/courses/previous/2025-09-30/5) |
| 15 | **13242** | Pool Filling | **前綴和 + 區間枚舉** | 2025-03 Q4 真題；直擊 **2026 前綴和掛蛋**，典型 Q4 破關題 | [前往題解](https://cpe.guide/courses/previous/2025-03-25/4) |
| 16 | **543** | Goldbach's Conjecture | **質數篩法（Sieve）** | 2025-05 Q4 真題；直擊 **2026 質數篩掛蛋**（歷年 12 月 0.56 題/場） | [前往題解](https://cpe.guide/courses/previous/2025-05-20/4) |
| 17 | **10539** | Almost Prime Numbers | **篩法預處理 + 二分搜** | 2024-10 Q4 真題；一題同時練完質數篩 + `long long` + `upper_bound` | [前往題解](https://cpe.guide/courses/previous/2024-10-15/4) |
| 18 | **357** | Let Me Count The Ways | **一維完全背包 DP** | 2025-05 Q5 真題；2026 Q4–Q5 經典背包掛蛋，考場最易拿分 DP | [前往題解](https://cpe.guide/courses/previous/2025-05-20/5) |
| 19 | **10405** | Longest Common Subsequence | **二維 LCS DP** | 2025-12 Q5 去年 12 月真題；LCS 與 LIS（可順看 `111`）為 Q5–Q6 常青樹 | [前往題解](https://cpe.guide/courses/previous/2025-12-09/5) |
| 20 | **1234** | RACING | **Kruskal MST + DSU** | 2025-05 Q7 真題；直擊 **2026 MST / 並查集掛蛋**，目標 5 題衝 Q6–Q7 必背 | [前往題解](https://cpe.guide/courses/previous/2025-05-20/7) |

> **若行有餘力（衝 5–6 題加餐 3 題）**：  
> - 回溯組合：`441 Lotto`（[2025-05-20 Q3](https://cpe.guide/courses/previous/2025-05-20/3)）  
> - Heap 優先佇列：`1203 Argus`（[2025-12-09 Q4](https://cpe.guide/courses/previous/2025-12-09/4)）  
> - 逆序 Floyd-Warshall：`13211 Geonosis`（[2025-09-30 Q7](https://cpe.guide/courses/previous/2025-09-30/7)）

---

### 4.2 最後 4 天衝刺作息表（12/04 ～ 12/07）

| 日期 | 目標 2–3 題保底路線（每日 2–3 小時） | 目標 4–5 題進階路線（每日 3–4 小時） |
| :--- | :--- | :--- |
| **Day 1（12/04 五）** | 鎖定 **Tier A+ 核心（`10415`、`11005`、`118`、`10242`、`10035`、`11332`）**，零提示重打一遍並驗收邊界測資。 | 刷完 **Top 1–6** ＋ 速刷 **Top 16–17（質數篩＋二分搜）**，背熟篩法模板。 |
| **Day 2（12/05 六）** | 刷完 **Top 7–10（`10931`、`10409`、`10235`、`673`）** 與剩餘短碼（`490`、`10093`），練熟 `getline`/`stringstream` 混用。 | 刷完 **Top 7–10** ＋ **Top 11–13（BFS / DFS 連通塊與記憶化）**，手寫默背 BFS 模板。 |
| **Day 3（12/06 日）** | 挑 1 場 2025–2026 真題（建議 `2026-05-26` 或 `2025-12-09`）**限時 90 分鐘**模擬 Q1–Q3，並速覽其餘 Tier A 7 題。 | 刷完 **Top 14–15（二分搜答案/前綴和）**＋ **Top 18–20（背包/LCS/MST）**，全模板不看參考默打一次。 |
| **Day 4（12/07 一）** | **不開新難題**！翻 Tier A 閃卡、4 塊第 2 題積木與 I/O 格式雷區（空行、浮點精度、`long long`），早睡養神。 | 用 `2025-05-20` 或 `2024-12-10` 進行 **2 小時限時實戰演練（Q1–Q5）**，晚上只默背模板與雷區清單。 |

---

### 4.3 考場 180 分鐘實戰 SOP 與常見 WA 雷區

- **時間配置**：
  - **0–60 分鐘**：全速掃過 Q1–Q3，先認出當場那 **1 題 CPE49** 立刻秒殺拿第 1 題穩軍心，60 分鐘內務必拿下 2–3 題。
  - **60–140 分鐘**：同時讀完 Q4 與 Q5（**常有 Q5 比 Q4 好寫的情況**，例如 2025-05 Q5 `357` 背包比 Q4 還直覺、2025-12 Q5 `10405` LCS 僅 15 行！），挑有把握的先拿第 4 題，再拚第 5 題。
  - **140–180 分鐘**：若已 4 題以上，檢查 Q6 是否為標準 DP / Dijkstra / MST 模板題；若卡在 2–3 題，專心對 Q1–Q4 做極端測資檢查（`n = 0`, `n = 1`, 負數, `10^9` 溢位, 結尾空行）。
- **CPE 高頻 WA / PE 五大雷區**：
  1. **整數溢位**：遇到總和、階乘、平方、座標相乘、對稱矩陣，直接全域開 `using ll = long long;`。
  2. **`cin >>` 接 `getline` 殘留換行**：務必寫 `cin >> n; cin.ignore();`（或多組測資空行用 `while (getline(cin, s) && s.empty())` 吃掉）。
  3. **測資間空行格式**：多筆測資中間空行、最後一筆不空行，統一寫 `if (tc++) cout << '\n';`。
  4. **多組測資未清空全域陣列**：`vis`, `adj`, `dp`, `mp` 每次進入 `solve()` 必須 `clear()` / `assign()`。
  5. **浮點誤差**：幾何/比例題用 `double`，輸出加 `cout << fixed << setprecision(k)`，比大小盡量改整數交叉相乘。

---

## 必背 C++17 STL 與演算法精簡模板（考場手敲版）

> 以下 7 組模板直接對應 **2024–2026 使用率最高的 STL 元件** 與 **2026 六大掛蛋缺口**，每段皆精簡至考場可於 1–2 分鐘內無誤默寫。

### 模板 1：I/O 加速 + `getline` / `stringstream` + 自訂多條件 `sort`（Q1–Q3 必殺）

```cpp
#include <bits/stdc++.h>
using namespace std;
using ll = long long;

struct Item { int id, freq; };

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string line;
    int tc = 0;
    while (getline(cin, line)) {
        if (tc++) cout << '\n'; // 測資間空行
        stringstream ss(line);
        string word;
        map<string, int> cnt;
        while (ss >> word) cnt[word]++;

        vector<Item> v;
        // 自訂排序：freq 升冪，相同時 id 降冪
        sort(v.begin(), v.end(), [](const Item& a, const Item& b) {
            if (a.freq != b.freq) return a.freq < b.freq;
            return a.id > b.id;
        });
    }
}
```

### 模板 2：質數篩法（Sieve）+ GCD / 快速冪（補 2026 質數與數論缺口）

```cpp
const int MAXN = 1000000;
vector<bool> is_prime(MAXN + 1, true);
vector<int> primes;

void sieve() {
    is_prime[0] = is_prime[1] = false;
    for (int i = 2; i <= MAXN; ++i) {
        if (!is_prime[i]) continue;
        primes.push_back(i);
        for (ll j = 1LL * i * i; j <= MAXN; j += i) is_prime[j] = false;
    }
}

ll mod_pow(ll a, ll b, ll mod) {
    ll res = 1 % mod;
    for (a %= mod; b > 0; b >>= 1, a = a * a % mod)
        if (b & 1) res = res * a % mod;
    return res;
}
// C++17 直接使用 std::gcd(a, b) 與 std::lcm(a, b)
```

### 模板 3：二分搜尋答案（最小化最大值）+ 一維前綴和（補 2026 Q4–Q5 缺口）

```cpp
// 找最小可行的 ans ∈ [lo, hi] 滿足 check(mid) == true
ll binary_search_ans(ll lo, ll hi, auto check) {
    while (lo < hi) {
        ll mid = lo + (hi - lo) / 2;
        if (check(mid)) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}

// 1-indexed 前綴和：區間 [l, r] 總和 = pref[r] - pref[l - 1]
// vector<ll> pref(n + 1, 0);
// for (int i = 1; i <= n; ++i) pref[i] = pref[i - 1] + a[i];
```

### 模板 4：無權圖 BFS 最短路（含路徑還原）與 2D 網格 DFS 連通塊（補 2026 頭號缺口）

```cpp
// (A) 無權圖 BFS 最短路（適用 10150 Doublets 等）
vector<int> bfs_path(int s, int t, const vector<vector<int>>& adj) {
    int n = adj.size();
    vector<int> dist(n, -1), parent(n, -1);
    queue<int> q;
    dist[s] = 0; q.push(s);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        if (u == t) break;
        for (int v : adj[u]) {
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                parent[v] = u;
                q.push(v);
            }
        }
    }
    if (dist[t] == -1) return {};
    vector<int> path;
    for (int cur = t; cur != -1; cur = parent[cur]) path.push_back(cur);
    reverse(path.begin(), path.end());
    return path;
}

// (B) 2D 網格 Flood Fill（4 方向；若 8 方向改雙層 dr,dc ∈ {-1,0,1}）
const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
int dfs_grid(int r, int c, vector<string>& g, char target) {
    int R = g.size(), C = g[0].size();
    g[r][c] = '#'; // 標記已訪
    int sz = 1;
    for (int d = 0; d < 4; ++d) {
        int nr = r + dr[d], nc = c + dc[d];
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] == target)
            sz += dfs_grid(nr, nc, g, target);
    }
    return sz;
}
```

### 模板 5：經典 DP 雙核心（一維背包 + 二維 LCS / `O(N log N)` LIS）

```cpp
// (A) 完全背包計數（順序遍歷；若 0/1 背包改倒序 w = W..c）
vector<ll> dp(W + 1, 0);
dp[0] = 1;
for (int c : coins)
    for (int w = c; w <= W; ++w)
        dp[w] += dp[w - c];

// (B) 二維 LCS（適用 10405）
int lcs(const string& a, const string& b) {
    int n = a.size(), m = b.size();
    vector<vector<int>> f(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            f[i][j] = (a[i - 1] == b[j - 1]) ? f[i - 1][j - 1] + 1
                                             : max(f[i - 1][j], f[i][j - 1]);
    return f[n][m];
}

// (C) O(N log N) LIS（嚴格遞增用 lower_bound；非嚴格改 upper_bound）
int lis(const vector<int>& a) {
    vector<int> tail;
    for (int x : a) {
        auto it = lower_bound(tail.begin(), tail.end(), x);
        if (it == tail.end()) tail.push_back(x);
        else *it = x;
    }
    return tail.size();
}
```

### 模板 6：Kruskal MST + DSU 並查集（補 2026 Q6–Q7 進階圖論缺口）

```cpp
struct DSU {
    vector<int> p;
    DSU(int n) : p(n) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        p[a] = b; return true;
    }
};

struct Edge { int u, v; ll w; };
// 最小生成樹：w 升冪（最大生成樹改降冪，如 1234 RACING）
ll kruskal(int n, vector<Edge>& edges) {
    sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) { return a.w < b.w; });
    DSU dsu(n);
    ll total = 0;
    for (auto& e : edges)
        if (dsu.unite(e.u, e.v)) total += e.w;
    return total;
}
```

### 模板 7：Dijkstra 單源最短路（正權圖保險模板）

```cpp
using PLI = pair<ll, int>;
vector<ll> dijkstra(int s, const vector<vector<pair<int, ll>>>& adj) {
    const ll INF = 4e18;
    vector<ll> dist(adj.size(), INF);
    priority_queue<PLI, vector<PLI>, greater<PLI>> pq;
    dist[s] = 0; pq.push({0, s});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}
```

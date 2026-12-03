# 2026/12/08 CPE 出題趨勢預測與最後 4 天衝刺策略報告

> **分析基準日**：2026-12-04（距離 2026/12/08 考場尚餘 4 天）  
> **資料來源**：`cpe_data/cpe_problems_full.json` 與 `cpe_data/cpe_problems_summary.csv`（共 43 場、301 題，2013-10-01 ～ 2026-10-06）  
> **量化統計腳本**：`analyze_cpe.py`（完整數據存於 `cpe_data/cpe_analysis_metrics.json`）

---

## 核心結論與 2026/12/08 考場預測（TL;DR）

1. **舊制 CPE49 收官戰鐵律與縮減清單**：
   - 全體 43 場次 100% 驗證：**每場 Q1–Q3 嚴格恰好命中 1 題 CPE49**（2024–2026 近 11 場有 **45.5%** 落在 Q1）。
   - 歷史重複出現間隔最短為 **3.66 年**（平均 5.99 年），因此 **2025–2026 剛考過的 7 題**與 **2024 考過的 4 題**幾乎可排除，實戰有效池直接從 49 題縮為 **38 題**；最優先鎖定 **6 題高頻且冷卻 ≥ 3 年**的 Tier A 候選（`10409`、`10415`、`11332`、`10931`、`11349`、`10242`），以及與 2026 缺口重疊的超久冷卻題（`10235`、`11005`、`10062`、`11417`）。
2. **2026 年前三場出現「六大零出現（0 題）高頻缺口」**：
   - 對照 2024–2025（8 場）與往年 12 月（13 場，91 題），以下六個極高頻子題型在今年前三場（`03-24`、`05-26`、`10-06`）**全部掛蛋（0 題）**，12/08 反彈機率最高：
     1. **BFS 最短路 / 圖論連通塊（DFS / Flood Fill）**（2024–2025 達 0.75 題/場，今年 0 題）→ **Q4–Q6 頭號警戒**
     2. **二分搜尋答案 / 滑動視窗 / 前綴和**（歷年 12 月達 0.62 題/場，今年 0 題）→ **Q4–Q5 頭號警戒**
     3. **質數篩法（Sieve）/ 質因數 / GCD / LCM**（歷年 12 月達 0.62 題/場，今年 0 題）→ **Q2–Q4 極高機率反彈**
     4. **進位制轉換 / 大數 / 模運算快速冪**（歷年 12 月達 0.54 題/場，今年 0 題）→ **易與 CPE49 在 Q1–Q3 連動**
     5. **MST（Kruskal）/ 並查集（DSU）/ Floyd-Warshall**（近兩年與 12 月皆 0.38 題/場，今年 0 題）→ **Q6–Q7 補位候選**
     6. **回溯搜尋（Backtracking）與 Stack / 非圖論 Priority Queue**（今年皆 0 題；此外經典 LCS / 背包 DP 今年前 3 場僅出 1 題於 Q7，Q4–Q5 尚未出現）
3. **2024–2026 題位生態重大轉移**：
   - **Q1–Q3（保底生死線）**：不再只是純數學水題，**STL 容器與排序佔比從歷年 12 月的 10.3% 翻倍至 21.2%**，字串解析（`getline` / `stringstream`）升至 **24.2%**；Q1–Q3 有 97.0% 落於「模擬 / 字串 / 基礎數學 / STL 排序」。
   - **Q4–Q5（4–5 題分水嶺）**：**2024–2026 全數 22 題中「進階圖論 = 0%」**，由 `STL / 排序 / 貪心 / 二分`（27.3%）、`數學數論`（22.7%）、`DP`（18.2%）與 `BFS / DFS / 回溯`（18.2%）構成，皆屬單一經典演算法直球題。
   - **Q6–Q7（拉開差距區）**：`DP`（36.4%）＋ `數學組合`（27.3%）＋ `進階圖論`（22.7%）合佔 **86.4%**。
4. **額外偵測到「舊考古題回鍋潮」**：2024–2026 共重出 **5 道 6–12 年前的非 CPE49 舊考古題**（`11039`、`706`、`10591`、`11233`、`10010`），其中 4 題皆源自 2015–2019 的 12 月場次，刷近年真題與 12 月舊題投報率極高。

---

## 資料盤點與方法論聲明

| 樣本區間 | 場次數 | 總題數 | `cpe.guide` 具思路/程式碼比例 | 分析權重與用途 |
| :--- | :---: | :---: | :---: | :--- |
| **2024–2026（完整無缺漏）** | 11 場 | 77 題 | **73/77 (94.8%)** 自動分類 + 4 題經典 UVa 補齊 | **主權重（65%）**：反映最新出題風格、STL 使用率與題位分布 |
| **2013–2025 歷年 12 月（無缺漏）** | 13 場 | 91 題 | 25/91 (27.5%) 自動 + 66 題核實 UVa 分類（100% 覆蓋） | **輔助長週期基準（35%）**：消除 2017–2023 非 12 月缺漏場次偏差，精準對照年底場次慣性 |
| **2013–2023 全體場次** | 32 場 | 224 題 | 29/224 (12.9%) 自動（且 **29/29 全集中於 Q1–Q3**） | 僅用於 CPE49 輪值統計、舊題重出追蹤與 Q1–Q3 輔助對照（因 Q4–Q7 無解題文本，不直接用於高題位比例比較） |

> **程式碼清理說明**：`analyze_cpe.py` 在分析 `code_blocks` 前已移除 C++/Python 註解（避免作者標頭如 `// #include <atcoder/dsu>` 造成誤判）、排除 `undefined` 空區塊並重組斷行 token，且 2024–2026 全部 77 題皆已完成逐題分類覆核。

---

## 維度 1：CPE49 一顆星必考題輪值表與冷卻候選

### 1.1 關鍵量化規律

- **必考鐵律**：43/43 場次在 Q1–Q3 **零遺漏且嚴格恰好出現 1 題**（全體位置：Q1 14 次 / Q2 16 次 / Q3 13 次；2024–2026 近 11 場：Q1 **5 次** / Q2 3 次 / Q3 3 次）。
- **冷卻週期**：歷史上出現 2 次的 9 題 CPE49，兩次出題間隔介於 **3.66 ～ 8.99 年**（平均 **5.99 年**）。近 2 年（2025–2026）已考的 7 題與 2024 已考的 4 題，於 2026/12/08 短期重出的機率極低。
- **12 月場次偏好**：2013–2025 共 13 場 12 月考題的 CPE49 中，有多道偏好**進位制/數論**（`10235`、`11005`、`11332`、`10101`、`11417`、`10931`、`10268`）與**幾何/狀態模擬**（`10242` 兩次皆在 12 月、`10415`、`118`）。

### 1.2 高優先候選分級摘要

- **Tier A（高頻 ≥ 2 次且近 3 年未出 — 6 題核心首選）**：
  - `UVa 10409` Die Game（間隔 25 場 / 8.2 年）
  - `UVa 10415` Eb Alto Saxophone Player（間隔 17 場 / 6.0 年，前次 12 月）
  - `UVa 11332` Summing Digits（間隔 14 場 / 4.1 年）
  - `UVa 10931` Parity（間隔 13 場 / 4.0 年，前次 12 月，補 2026 進位制缺口）
  - `UVa 11349` Symmetric Matrix（間隔 12 場 / 3.5 年）
  - `UVa 10242` Fourth Point!!（間隔 11 場 / 3.0 年，2016/12 與 2023/12 兩次皆在 12 月）
  - *（註：另有 2 題歷史出現 2 次且 2025–2026 未出，但 2024 剛考過：`10908` 2024-05、`10268` 2024-12，列為次要觀察 Tier A2）*
- **Tier B（出現 1 次但已冷卻 ≥ 15 場 / 5–13 年 — 17 題，優先看與 2026 缺口重疊者）**：
  - 補質數/GCD 缺口：`10235 Simply Emirp`（13.0 年）、`11417 GCD`（7.0 年）
  - 補進位制/大數缺口：`11005 Cheapest Base`（12.0 年）、`10922 2 the 9s`（11.7 年）、`948 Fibonaccimal Base`（10.5 年）、`10101 Bangla Numbers`（8.0 年）
  - 補字串/排序/模擬經典：`490 Rotating Sentences`（11.2 年）、`10062 Tell me the frequencies!`（10.7 年）、`10038 Jolly Jumpers`（9.7 年）、`118 Mutant Flatworld Explorers`（5.0 年）
- **Tier C（資料集 0 紀錄，確定 2024–2026 連續 11 場未出 — 15 題）**：
  - 因 2017–2023 缺約 9–10 場紀錄，部分題目可能曾落於缺漏場次，但**確定近 3 年 11 場完全未考**。其中 `10193 All You Need Is Love`（二進位+GCD）、`10929 You can say 11`（大數模 11）、`10035 Primary Arithmetic`（進位）、`10057`（中位數）、`12019`（日期模擬）最值得快速掃描。
- **已排除（2025–2026 剛考過 7 題）**：`11461`、`11063`、`100`、`11321`、`10226`、`10189`、`10252`（以及 2024 考過的 `10041`、`10008`、`10908`、`10268`）。

### 1.3 CPE49 完整 49 題輪值表

> 註：「已間隔場次」以本資料集收錄之 43 場計（`2026-10-06` 為 0 場）；「距今」為截至 `2026-12-08` 之年數。

| # | UVa | 英文題名 | 次數 | 最後出現日期 | 已間隔（資料集場次 / 距今年數） | 歷次題位 | 輪值分級 | `cpe.guide` 連結 |
| :-: | :-: | :--- | :-: | :-: | :---: | :-: | :--- | :--- |
| 1 | **10409** | Die Game | 2 | 2018-10-02 | 25 場 / 8.2 年 | Q2, Q2 | **Tier A 首選** | [2018-10-02 Q2](https://cpe.guide/courses/previous/2018-10-02/2) |
| 2 | **10415** | Eb Alto Saxophone Player | 2 | 2020-12-22 | 17 場 / 6.0 年 | Q3, Q3 | **Tier A 首選** | [2020-12-22 Q3](https://cpe.guide/courses/previous/2020-12-22/3) |
| 3 | **11332** | Summing Digits | 2 | 2022-10-18 | 14 場 / 4.1 年 | Q1, Q1 | **Tier A 首選** | [2022-10-18 Q1](https://cpe.guide/courses/previous/2022-10-18/1) |
| 4 | **10931** | Parity | 2 | 2022-12-13 | 13 場 / 4.0 年 | Q1, Q1 | **Tier A 首選** | [2022-12-13 Q1](https://cpe.guide/courses/previous/2022-12-13/1) |
| 5 | **11349** | Symmetric Matrix | 2 | 2023-05-23 | 12 場 / 3.6 年 | Q1, Q2 | **Tier A 首選** | [2023-05-23 Q2](https://cpe.guide/courses/previous/2023-05-23/2) |
| 6 | **10242** | Fourth Point!! | 2 | 2023-12-12 | 11 場 / 3.0 年 | Q2, Q3 | **Tier A 首選** | [2023-12-12 Q3](https://cpe.guide/courses/previous/2023-12-12/3) |
| 7 | 10908 | Largest Squares | 2 | 2024-05-21 | 9 場 / 2.6 年 | Q3, Q3 | Tier A2（2024 考過） | [2024-05-21 Q3](https://cpe.guide/courses/previous/2024-05-21/3) |
| 8 | 10268 | 498-bis | 2 | 2024-12-10 | 7 場 / 2.0 年 | Q1, Q3 | Tier A2（2024 考過） | [2024-12-10 Q3](https://cpe.guide/courses/previous/2024-12-10/3) |
| 9 | 10189 | Minesweeper | 2 | 2026-05-26 | 1 場 / 0.5 年 | Q2, Q2 | 排除（2026 剛考） | [2026-05-26 Q2](https://cpe.guide/courses/previous/2026-05-26/2) |
| 10 | 10190 | Divide, But Not Quite Conquer! | 1 | 2013-10-01 | 42 場 / 13.2 年 | Q1 | Tier B 超久未出 | [2013-10-01 Q1](https://cpe.guide/courses/previous/2013-10-01/1) |
| 11 | **10235** | Simply Emirp | 1 | 2013-12-17 | 41 場 / 13.0 年 | Q2 | **Tier B + 質數缺口** | [2013-12-17 Q2](https://cpe.guide/courses/previous/2013-12-17/2) |
| 12 | 10783 | Odd Sum | 1 | 2014-05-27 | 39 場 / 12.5 年 | Q1 | Tier B 超久未出 | [2014-05-27 Q1](https://cpe.guide/courses/previous/2014-05-27/1) |
| 13 | **11005** | Cheapest Base | 1 | 2014-12-23 | 37 場 / 12.0 年 | Q3 | **Tier B + 進位缺口** | [2014-12-23 Q3](https://cpe.guide/courses/previous/2014-12-23/3) |
| 14 | 10922 | 2 the 9s | 1 | 2015-03-24 | 36 場 / 11.7 年 | Q2 | Tier B 超久未出 | [2015-03-24 Q2](https://cpe.guide/courses/previous/2015-03-24/2) |
| 15 | 490 | Rotating Sentences | 1 | 2015-10-06 | 34 場 / 11.2 年 | Q2 | Tier B 超久未出 | [2015-10-06 Q2](https://cpe.guide/courses/previous/2015-10-06/2) |
| 16 | **10062** | Tell me the frequencies! | 1 | 2016-03-22 | 32 場 / 10.7 年 | Q3 | **Tier B + 排序重點** | [2016-03-22 Q3](https://cpe.guide/courses/previous/2016-03-22/3) |
| 17 | 948 | Fibonaccimal Base | 1 | 2016-05-24 | 31 場 / 10.5 年 | Q3 | Tier B 超久未出 | [2016-05-24 Q3](https://cpe.guide/courses/previous/2016-05-24/3) |
| 18 | 10038 | Jolly Jumpers | 1 | 2017-03-28 | 28 場 / 9.7 年 | Q2 | Tier B 超久未出 | [2017-03-28 Q2](https://cpe.guide/courses/previous/2017-03-28/2) |
| 19 | 299 | Train Swapping | 1 | 2017-09-26 | 27 場 / 9.2 年 | Q2 | Tier B 超久未出 | [2017-09-26 Q2](https://cpe.guide/courses/previous/2017-09-26/2) |
| 20 | 10071 | Back to High School Physics | 1 | 2017-12-19 | 26 場 / 9.0 年 | Q2 | Tier B 超久未出 | [2017-12-19 Q2](https://cpe.guide/courses/previous/2017-12-19/2) |
| 21 | 10101 | Bangla Numbers | 1 | 2018-12-18 | 24 場 / 8.0 年 | Q3 | Tier B 超久未出 | [2018-12-18 Q3](https://cpe.guide/courses/previous/2018-12-18/3) |
| 22 | 10420 | List of Conquests | 1 | 2019-03-26 | 23 場 / 7.7 年 | Q3 | Tier B 超久未出 | [2019-03-26 Q3](https://cpe.guide/courses/previous/2019-03-26/3) |
| 23 | **11417** | GCD | 1 | 2019-12-17 | 21 場 / 7.0 年 | Q2 | **Tier B + GCD 缺口** | [2019-12-17 Q2](https://cpe.guide/courses/previous/2019-12-17/2) |
| 24 | 10050 | Hartals | 1 | 2020-10-20 | 18 場 / 6.1 年 | Q1 | Tier B 超久未出 | [2020-10-20 Q1](https://cpe.guide/courses/previous/2020-10-20/1) |
| 25 | 10222 | Decode the Mad man | 1 | 2021-10-19 | 16 場 / 5.1 年 | Q2 | Tier B 超久未出 | [2021-10-19 Q2](https://cpe.guide/courses/previous/2021-10-19/2) |
| 26 | **118** | Mutant Flatworld Explorers | 1 | 2021-12-21 | 15 場 / 5.0 年 | Q3 | Tier B（12 月模擬） | [2021-12-21 Q3](https://cpe.guide/courses/previous/2021-12-21/3) |
| 27 | 10041 | Vito's family | 1 | 2024-04-23 | 10 場 / 2.6 年 | Q1 | 冷卻中（2024 考過） | [2024-04-23 Q1](https://cpe.guide/courses/previous/2024-04-23/1) |
| 28 | 10008 | What's Cryptanalysis? | 1 | 2024-10-15 | 8 場 / 2.2 年 | Q1 | 冷卻中（2024 考過） | [2024-10-15 Q1](https://cpe.guide/courses/previous/2024-10-15/1) |
| 29 | 11461 | Square Numbers | 1 | 2025-03-25 | 6 場 / 1.7 年 | Q1 | 排除（2025 剛考） | [2025-03-25 Q1](https://cpe.guide/courses/previous/2025-03-25/1) |
| 30 | 11063 | B2-Sequence | 1 | 2025-05-20 | 5 場 / 1.6 年 | Q1 | 排除（2025 剛考） | [2025-05-20 Q1](https://cpe.guide/courses/previous/2025-05-20/1) |
| 31 | 100 | The 3n + 1 problem | 1 | 2025-09-30 | 4 場 / 1.2 年 | Q1 | 排除（2025 剛考） | [2025-09-30 Q1](https://cpe.guide/courses/previous/2025-09-30/1) |
| 32 | 11321 | Sort! Sort!! and Sort!!! | 1 | 2025-12-09 | 3 場 / 1.0 年 | Q2 | 排除（2025 剛考） | [2025-12-09 Q2](https://cpe.guide/courses/previous/2025-12-09/2) |
| 33 | 10226 | Hardwood species | 1 | 2026-03-24 | 2 場 / 0.7 年 | Q3 | 排除（2026 剛考） | [2026-03-24 Q3](https://cpe.guide/courses/previous/2026-03-24/3) |
| 34 | 10252 | Common Permutation | 1 | 2026-10-06 | 0 場 / 0.2 年 | Q2 | 排除（2026 剛考） | [2026-10-06 Q2](https://cpe.guide/courses/previous/2026-10-06/2) |
| 35 | 272 | TeX Quotes | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（資料集未收錄） | [UVa PDF](https://onlinejudge.org/external/2/272.pdf) |
| 36 | 10019 | Funny Encryption Method | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（進位制） | [UVa PDF](https://onlinejudge.org/external/100/10019.pdf) |
| 37 | 10035 | Primary Arithmetic | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（進位模擬） | [UVa PDF](https://onlinejudge.org/external/100/10035.pdf) |
| 38 | 10055 | Hashmat the Brave Warrior | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（`long long`） | [UVa PDF](https://onlinejudge.org/external/100/10055.pdf) |
| 39 | 10056 | What is the Probability? | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（等比級數） | [UVa PDF](https://onlinejudge.org/external/100/10056.pdf) |
| 40 | 10057 | A mid-summer nights dream | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（排序中位數） | [UVa PDF](https://onlinejudge.org/external/100/10057.pdf) |
| 41 | 10093 | An Easy Problem! | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（進位制整除） | [UVa PDF](https://onlinejudge.org/external/100/10093.pdf) |
| 42 | 10170 | The Hotel with Infinite Rooms | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（等差級數） | [UVa PDF](https://onlinejudge.org/external/101/10170.pdf) |
| 43 | **10193** | All You Need Is Love | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | **Tier C + 二進位/GCD** | [UVa PDF](https://onlinejudge.org/external/101/10193.pdf) |
| 44 | 10221 | Satellites | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（弧長/弦長） | [UVa PDF](https://onlinejudge.org/external/102/10221.pdf) |
| 45 | 10642 | Can You Solve It? | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（斜線座標公式） | [UVa PDF](https://onlinejudge.org/external/106/10642.pdf) |
| 46 | 10812 | Beat the Spread! | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（聯立方程） | [UVa PDF](https://onlinejudge.org/external/108/10812.pdf) |
| 47 | **10929** | You can say 11 | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | **Tier C + 大數模 11** | [UVa PDF](https://onlinejudge.org/external/109/10929.pdf) |
| 48 | 11150 | Cola | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（換瓶模擬） | [UVa PDF](https://onlinejudge.org/external/111/11150.pdf) |
| 49 | 12019 | Doom's Day Algorithm | 0 | 資料集無紀錄 | 近 3 年 11 場未出 | - | Tier C（星期查表） | [UVa PDF](https://onlinejudge.org/external/120/12019.pdf) |

---

## 維度 2：題位 × 題型分布（2024–2026 vs 歷年）與 STL 使用率

### 2.1 各題位主標籤比例對照

| 題位區間 | 題型主標籤 | 2024–2026 完整 11 場（N=77） | 2024–2026 純自動分類（n=73） | 歷年 12 月 13 場基準（N=91） | 趨勢變化解讀 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Q1–Q3** | 模擬與矩陣實作 | **27.3%** (9) | 25.0% (8) | 25.6% (10) | 維持 Q1–Q3 第一大類 |
| *(保底區)* | 字串處理 | **24.2%** (8) | 25.0% (8) | 17.9% (7) | **顯著上升 (+6.3%)** |
| | 數學與數論組合 | **24.2%** (8) | 25.0% (8) | 46.2% (18) | 較早期大幅收斂，不再一枝獨秀 |
| | STL / 排序 / 貪心 / 二分 | **21.2%** (7) | 21.9% (7) | 10.3% (4) | **翻倍成長 (+10.9%)**，必考容器操作 |
| | BFS / DFS / 回溯 | 3.0% (1) | 3.1% (1) | 0.0% (0) | 偶發簡單回溯（如 `441 Lotto`） |
| **Q4–Q5** | STL / 排序 / 貪心 / 二分 | **27.3%** (6) | 28.6% (6) | 19.2% (5) | **近年 Q4–Q5 最大宗 (+8.1%)** |
| *(衝 4–5 題)* | 數學與數論組合 | **22.7%** (5) | 23.8% (5) | 26.9% (7) | 穩定高頻（質數篩、因數、幾何） |
| | 動態規劃 (DP) | **18.2%** (4) | 19.0% (4) | 11.5% (3) | **上升 (+6.7%)**，經典背包/LCS 下放到 Q5 |
| | BFS / DFS / 回溯 | **18.2%** (4) | 19.0% (4) | 15.4% (4) | 穩定考圖論遍歷（BFS/DFS/回溯） |
| | 模擬與矩陣實作 | 13.6% (3) | 9.5% (2) | 19.2% (5) | 少數複雜規則模擬（如 `665`、`10273`） |
| | 圖論進階 (最短路/MST/流) | **0.0%** (0) | 0.0% (0) | 0.0% (0) | **不曾出現在 Q4–Q5** |
| **Q6–Q7** | 動態規劃 (DP) | **36.4%** (8) | 35.0% (7) | 38.5% (10) | **鐵打不動的第一霸主**（位元/樹形/LIS/背包） |
| *(高段位區)* | 數學與數論組合 | **27.3%** (6) | 25.0% (5) | 23.1% (6) | 排容、數論分塊、矩陣快速冪、組合計數 |
| | 圖論進階 (最短路/MST/流) | **22.7%** (5) | 25.0% (5) | 19.2% (5) | Dijkstra / K 短路 / MST / Floyd / Dinic |
| | BFS / DFS / 回溯 | 9.1% (2) | 10.0% (2) | 7.7% (2) | 進階 Flood Fill / 樹遞迴（`12882`、`297`） |
| | 模擬與矩陣實作 | 4.5% (1) | 5.0% (1) | 3.8% (1) | 極少數邏輯推演（如 `1657 Game`） |

> 補充對照：2013–2023 具解題文本之 29 題全數落於 Q1–Q3（`模擬 55.2%`、`數學 34.5%`、`STL 6.9%`、`字串 3.4%`），與歷年 12 月 Q1–Q3 呈現一致趨勢——**2024–2026 的 Q1–Q3 已從「純模擬＋算術」演化為「模擬、字串、數學、STL 排序四大題型各約 1/4」的均衡考法**。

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
| `set` / `unordered_set` | **5.6%** (4) | 12.5% | — | — | Q1–Q3 判環與自動去重排序 |
| 二分搜尋（手寫 / `lower_bound`） | **5.6%** (4) | — | **15.0%** | — | Q4–Q5 破關關鍵，2026 掛蛋 |
| `queue` / `priority_queue` | **8.5%** (6) | 6.2% | 10.0% | 10.5% | BFS、Heap 模擬、Dijkstra 必備 |

---

## 維度 3：2026 年前三場排查 vs 往年 12 月場次題型缺口

### 3.1 2026 年前三場完整考題清單（21 題）

| 場次 | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **2026-03-24** | `10591` Happy Number<br>*(模擬判環)* | `10010` Where's Waldorf?<br>*(字串/8向)* | `10226` Hardwood Species ★**CPE49**<br>*(字串/map)* | `10365` Blocks<br>*(數學因數)* | `11039` Building designing<br>*(排序+DP/貪心)* | `11526` H(n)<br>*(數論分塊)* | `12063` Zeros and Ones<br>*(位元DP)* |
| **2026-05-26** | `11639` Guard the Land<br>*(幾何數學)* | `10189` Minesweeper ★**CPE49**<br>*(矩陣模擬)* | `11956` Brainfuck<br>*(指標模擬)* | `665` False coin<br>*(暴力模擬)* | `1062` Containers<br>*(貪心+lower_bound)* | `297` Quadtrees<br>*(四元樹遞迴)* | `11481` Arrange the Numbers<br>*(排容組合)* |
| **2026-10-06** | `10696` f91<br>*(數學封閉解)* | `10252` Common Permutation ★**CPE49**<br>*(字串頻率)* | `10935` Throwing cards away I<br>*(queue 模擬)* | `10665` Diatribe against Pigeonholes<br>*(排序+貪心)* | `10125` Sumsets<br>*(雜湊枚舉)* | `10436` Cheapest way<br>*(Dijkstra)* | `10154` Weights and Measures<br>*(最長鏈DP)* |

### 3.2 主題型加權缺口排行（2024–2025 權重 65% ＋ 歷年 12 月權重 35%）

| 主標籤 | 2026 實際（3 場） | 2024–2025 場均 | 歷年 12 月場均 | 加權預期（3 場） | 缺口（預期 − 實際） | 12/08 判斷 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **BFS / DFS / 回溯** | **1** | 0.75 | 0.46 | 1.95 | **+0.95** | **頭號反彈缺口**（今年僅有四元樹，圖論 BFS/DFS 為 0） |
| **數學與數論組合** | **5** | 1.75 | 2.38 | 5.92 | **+0.92** | **12 月場次傳統大宗**（質數/GCD/進位制今年全缺） |
| **圖論進階 (最短路/MST/流)** | **1** | 0.50 | 0.38 | 1.38 | **+0.38** | 今年僅出 Dijkstra，MST/DSU/Floyd 尚未出現 |
| **動態規劃 (DP)** | **3** | 1.12 | 1.00 | 3.24 | **+0.24** | 維持每場 1–2 題剛性配置，經典背包/LCS 偏少 |
| 模擬與矩陣實作 | 4 | 1.12 | 1.23 | 3.49 | −0.51 | 正常水位（仍為 Q1–Q3 常客） |
| STL / 排序 / 貪心 / 二分 | 4 | 1.12 | 0.85 | 3.08 | −0.92 | 排序/雜湊已多，但「二分搜答案/前綴和」掛蛋 |
| 字串處理 | 3 | 0.62 | 0.69 | 1.95 | −1.05 | 今年已超額（3 場出 3 題） |

### 3.3 六大「2026 掛蛋（0 題）」細分子題型精準排查

| 細分子題型 | 2026 前 3 場 | 2024–2025（8 場） | 歷年 12 月（13 場） | 2026/12/08 最可能出現題位 |
| :--- | :---: | :---: | :---: | :--- |
| **BFS 最短路 / 圖論連通塊（DFS / Flood Fill）** | **0 題** | 6 題（0.75/場） | 6 題（0.46/場） | **Q4–Q6**（如 `10150`、`11518`、`12442`、`10336` 風格） |
| **二分搜尋答案 / 滑動視窗 / 前綴和** | **0 題** | 4 題（0.50/場） | 8 題（0.62/場） | **Q4–Q5**（如 `907`、`13242`、`11536` 風格） |
| **質數篩法 / 質因數 / GCD / LCM** | **0 題** | 2 題（0.25/場） | 8 題（0.62/場） | **Q2–Q4**（可與 CPE49 `10235` / `11417` 或 Q4 Sieve 連動） |
| **進位制轉換 / 大數 / 模運算快速冪** | **0 題** | 3 題（0.38/場） | 7 題（0.54/場） | **Q1–Q3 或 Q6–Q7**（CPE49 `10931` / `11005` / `10929`） |
| **MST / 並查集（DSU）/ Floyd / Max-Flow** | **0 題** | 3 題（0.38/場） | 5 題（0.38/場） | **Q6–Q7**（如 `1234 RACING`、`13211 Geonosis`、`544`） |
| **回溯搜尋（Backtracking）& Stack / 非圖論 Heap** | **0 題** | 5 題（0.63/場） | 4 題（0.31/場） | **Q3–Q5**（如 `441 Lotto`、`673` 括號、`1203 Argus`） |

> **2026/12/08 預期考卷結構畫像**：  
> - **Q1–Q3**：1 題 CPE49（高機率為**高頻冷卻模擬/幾何/進位制/質數**之一）＋ 1 題 STL 容器（`stack` / `map` / 自訂 `sort`）或字串解析 ＋ 1 題基礎數論/模擬。  
> - **Q4–Q5**：高機率從「**BFS / DFS 連通塊**」、「**質數篩法 / 因數預處理**」、「**二分搜答案 / 前綴和**」、「**一維背包 / LCS DP**」中抽出 2 題。  
> - **Q6–Q7**：1 題進階 **DP（背包/區間/LIS/狀態壓縮）** 或 **組合數學** ＋ 1 題 **MST / 並查集 / Floyd / BFS 變形圖論**。

---

## 維度 4：考前 4 天衝刺清單與實戰策略（12/04 ～ 12/07）

### 4.1 Top 20 精選必刷題清單（依目標分級）

#### 【第一梯隊】目標 3 題保底（Q1–Q3 必搶，Top 1–10）

| 順序 | UVa 題號 | 題名 | 考點分類 | 選題量化理由 | `cpe.guide` 連結 |
| :-: | :-: | :--- | :--- | :--- | :--- |
| 1 | **10409** | Die Game | CPE49｜3D 狀態模擬 | **Tier A #1**：出現 2 次，已冷卻 25 場（8.2 年），考前必背骰子翻轉對應 | [前往題解](https://cpe.guide/courses/previous/2018-10-02/2) |
| 2 | **10415** | Eb Alto Saxophone Player | CPE49｜按鍵狀態模擬 | **Tier A #2**：出現 2 次，冷卻 17 場（6.0 年），前次即為 12 月場 | [前往題解](https://cpe.guide/courses/previous/2020-12-22/3) |
| 3 | **11332** | Summing Digits | CPE49｜數論/遞迴 | **Tier A #3**：出現 2 次（皆 Q1），冷卻 14 場（4.1 年），10 行秒殺題 | [前往題解](https://cpe.guide/courses/previous/2022-10-18/1) |
| 4 | **10931** | Parity | CPE49｜二進位/進位制 | **Tier A #4 + 缺口**：出現 2 次，前次 12 月場，補 2026 進位制 0 題缺口 | [前往題解](https://cpe.guide/courses/previous/2022-12-13/1) |
| 5 | **11349** | Symmetric Matrix | CPE49｜二維矩陣 | **Tier A #5**：出現 2 次，冷卻 12 場（3.6 年），防 `long long` 負數陷阱 | [前往題解](https://cpe.guide/courses/previous/2023-05-23/2) |
| 6 | **10242** | Fourth Point!! | CPE49｜幾何向量 | **Tier A #6**：出現 2 次且 **2016/12、2023/12 都在 12 月**，端點重合易 WA | [前往題解](https://cpe.guide/courses/previous/2023-12-12/3) |
| 7 | **10235** | Simply Emirp | CPE49｜質數判定 | **Tier B + 缺口**：冷卻 41 場（13.0 年，前次 12 月），直擊 2026 質數缺口 | [前往題解](https://cpe.guide/courses/previous/2013-12-17/2) |
| 8 | **11005** | Cheapest Base | CPE49｜2–36 進位制 | **Tier B + 缺口**：冷卻 37 場（12.0 年，前次 12 月），直擊 2026 進位制缺口 | [前往題解](https://cpe.guide/courses/previous/2014-12-23/3) |
| 9 | **10062** | Tell me the frequencies! | CPE49｜字串+自訂排序 | **Tier B**：冷卻 32 場，同時練 `getline` + 多鍵 `sort` + 空行格式（Q1–Q3 核心） | [前往題解](https://cpe.guide/courses/previous/2016-03-22/3) |
| 10 | **673** | Parentheses Balance | STL｜`stack` 括號配對 | 2025-09 Q3 真題，直擊 2026 `stack` 掛蛋缺口 + 空字串測資陷阱 | [前往題解](https://cpe.guide/courses/previous/2025-09-30/3) |

> **保底零死角 15 分鐘速覽補充（不佔額度，快速看思路即可）**：  
> - Tier B 剩餘重點：`11417 GCD`（[2019-12-17 Q2](https://cpe.guide/courses/previous/2019-12-17/2)）、`118 Mutant Flatworld Explorers`（[2021-12-21 Q3](https://cpe.guide/courses/previous/2021-12-21/3)）  
> - Tier C 近 3 年 11 場未出高風險：`10193`（二進位+GCD）、`10929`（大數模 11）、`12019`（星期查表）

---

#### 【第二梯隊】目標 4–5 題進階（Q4–Q5 破關＋搶攻 Q6，Top 11–20）

| 順序 | UVa 題號 | 題名 | 考點分類 | 選題量化理由（全數直擊 2026 掛蛋缺口） | `cpe.guide` 連結 |
| :-: | :-: | :--- | :--- | :--- | :--- |
| 11 | **10150** | Doublets | **BFS 最短路 + 路徑還原** | 2024-12 Q5 12 月真題；直擊 **2026 最大缺口（BFS/DFS = 0 題）** | [前往題解](https://cpe.guide/courses/previous/2024-12-10/5) |
| 12 | **11518** | Dominos 2 | **有向圖 DFS / BFS** | 2024-05 Q5 真題；最標準的鄰接表 + `vis[]` 連通塊計數模板題 | [前往題解](https://cpe.guide/courses/previous/2024-05-21/5) |
| 13 | **12442** | Forwarding Emails | **圖論 DFS + 記憶化** | 2025-03 Q5 真題；進階有向圖找環與記憶化 DFS，防 TLE 必練 | [前往題解](https://cpe.guide/courses/previous/2025-03-25/5) |
| 14 | **907** | Winterim Backpacking Trip | **二分搜尋答案 + 貪心** | 2025-09 Q5 真題；直擊 **2026 二分搜答案掛蛋**，經典「最小化最大值」 | [前往題解](https://cpe.guide/courses/previous/2025-09-30/5) |
| 15 | **13242** | Pool Filling | **前綴和 + 區間枚舉** | 2025-03 Q4 真題；直擊 **2026 前綴和掛蛋**，典型 Q4 破關題 | [前往題解](https://cpe.guide/courses/previous/2025-03-25/4) |
| 16 | **543** | Goldbach's Conjecture | **質數篩法（Sieve）** | 2025-05 Q4 真題；直擊 **2026 質數篩掛蛋**（歷年 12 月 0.62 題/場） | [前往題解](https://cpe.guide/courses/previous/2025-05-20/4) |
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

| 日期 | 目標 3 題保底路線（每日 2–3 小時） | 目標 4–5 題進階路線（每日 3–4 小時） |
| :--- | :--- | :--- |
| **Day 1（12/04 四）** | 刷完 **Top 1–6（CPE49 Tier A 全 6 題）**，每題零提示重打一遍並驗收邊界測資。 | 刷完 **Top 1–6** ＋ 速刷 **Top 16–17（質數篩＋二分搜）**，背熟篩法模板。 |
| **Day 2（12/05 五）** | 刷完 **Top 7–10（質數/進位/排序/Stack）**，重點練 `getline`、`stringstream`、`cin.ignore()` 混用。 | 刷完 **Top 7–10** ＋ **Top 11–13（BFS / DFS 連通塊與記憶化）**，手寫默背 BFS 模板。 |
| **Day 3（12/06 六）** | 挑 1 場 2025–2026 真題（建議 `2026-05-26` 或 `2025-12-09`）**限時 90 分鐘**模擬 Q1–Q3，並速覽 Tier B/C 補充 5 題。 | 刷完 **Top 14–15（二分搜答案/前綴和）**＋ **Top 18–20（背包/LCS/MST）**，全模板不看參考默打一次。 |
| **Day 4（12/07 日）** | **不開新難題**！複習 10 題錯題與 I/O 格式雷區（空行、浮點精度、`long long`），早睡養神。 | 用 `2025-05-20` 或 `2024-12-10` 進行 **2 小時限時實戰演練（Q1–Q5）**，晚上只默背模板與雷區清單。 |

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

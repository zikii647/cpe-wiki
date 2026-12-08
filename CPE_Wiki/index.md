---
title: CPE 49 題 LLM Wiki 總目錄
updated: 2026-12-06
exam_date: 2026-12-08
goal: 2026/12/08 CPE 穩拿 2 題（不碰超綱 DP/圖論）
---

# CPE 49 題個人知識庫（LLM Wiki）

> 專為 **2026/12/8 CPE 考試（穩拿 2 題）** 打造的極簡 C++ 複習筆記本。
> 已結合官網 **64 場全歷史（444 題，2010–2026 零缺漏）** 輪值量化分析，標註每題 **2026/12/08 命中熱度標籤**，把最後 3 天精力精準集中在最高機率考題。

---

## 零、2026/12/08 最後 3 天衝刺優先表（12/05 ～ 12/07，64 場全歷史版）

> **熱度分級**：`🔥 Tier A+`（出現 3 次且冷卻 ≥ 3 年，5 題絕對核心）｜`🔥 Tier A`（出現 2 次且冷卻 ≥ 3 年，10 題高頻冷卻）｜`⭐ Tier B`（出現 1 次且冷卻 3–16 年，20 題）｜`📋 Tier C`（64 場全歷史從未考過，僅剩 3 題）｜`❄️ 已考排除`（2025–2026 剛考 7 題 ＋ 2024 冷卻 4 題，全數低於新制最短重出間隔 2.74 年）。

### 🎉 49 / 49 全數 AC！（全面轉入考前最後 3 天精準複習）

> 全部 49 題已於 **2026/12/05** 正式 100% 全清！最後 3 天（12/05～12/07）請全力聚焦下方 **Tier A+ / Tier A 高頻閃卡** 與 **第 2 題保底 4 塊積木**。

### 全 49 題最後 3 天複習優先順序

| 複習梯隊 | 涵蓋題目 | 最後 3 天複習策略 |
| :--- | :--- | :--- |
| **第一順位：🔥 Tier A+ 全 5 題已全數 AC！** | `10415`（3 次，6.0 年＋12 月）、`118`（3 次全 Q3，5.0 年＋12 月）、`11332`（3 次全 Q1，4.1 年）、`10035`（3 次，3.7 年）、`10242`（**3 次全在 12 月**，3.0 年） | **必翻閃卡＋遮碼默想**，確保考場遇到 15 分鐘穩拿第 1 題 |
| **第二順位：🔥 Tier A 已刷 10 題** | `11005`（12.0 年＋進位缺口）、`10038`（9.7 年）、`299`（9.2 年）、`10409`（8.2 年）、`10050`（6.1 年）、`12019`（5.7 年）、`10642`（4.7 年）、`10190`（4.5 年）、`10931`（4.0 年＋進位缺口）、`11349`（3.6 年） | 用「閃卡 → 🔥 Tier A」快速掃過核心口訣與易錯地雷 |
| **第三順位：⭐ Tier B 缺口重點** | `10235`（質數 13.0 年）、`11417`（GCD 7.0 年）、`10193`（二進位＋GCD 14.2 年）、`10929`（大數模 11 15.0 年）、`10062`（排序 10.7 年） | 專抓 2026 缺口（質數 / GCD / 進位 / 排序），掃一遍關鍵地雷 |
| **低優先：❄️ 已考排除（11 題）** | 25–26 剛考：`11461`、`11063`、`100`、`11321`、`10226`、`10189`、`10252`；24 年冷卻：`10908`、`10008`、`10268`、`10041` | 皆低於新制最短重出間隔 2.74 年，考前 4 天**放心略過省體力** |

> 🧱 **第 2 題保底必看**：除了 CPE49 必考題，請同步熟讀 [exam-guide.md 七、第 2 題保底必備 4 塊積木](exam-guide.md)（`set` 判環、`stack`、`queue`、`stringstream`），95.5% 非 CPE49 的 Q1–Q3 都靠這 4 塊拿分！

---

## 一、已收錄題目（49 / 49 AC · 100% 全清！）

| 順序 | 題號 | 題目名稱 | 12/08 熱度 | 核心概念 | 關鍵地雷 | 筆記連結 |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| 01 | YKL49 / UVa 11321 | Sort! Sort!! and Sort!!! | ❄️ 近兩年已考 | [自訂排序 `sort + cmp`](concepts/custom-sort.md) | 負數奇數 `!= 0`、結尾印 `0 0`、`%` 勿打成 `&` | [查看筆記](problems/01-YKL49-UVA11321.md) |
| 02 | YKL01 / UVa 10055 | Hashmat the brave warrior | 📋 Tier C | [EOF ＋ `long long`](concepts/io-and-types.md) | 數字到 $2^{32}$ 不可用 `int` | [查看筆記](problems/02-YKL01-UVA10055.md) |
| 03 | YKL02 / UVa 10783 | Odd Sum | ⭐ Tier B | [T 組外框 ＋ `Case` 輸出](concepts/io-and-types.md) | `sum` 每組歸零、`Case c: ` 空白格式 | [查看筆記](problems/03-YKL02-UVA10783.md) |
| 04 | YKL03 / UVa 10812 | Beat the Spread! | 📋 Tier C | [數學公式（聯立方程式）](concepts/math-formula.md) | `s < d` 或 `(s+d)` 奇數 ➔ `impossible` | [查看筆記](problems/04-YKL03-UVA10812.md) |
| 05 | YKL04 / UVa 10071 | Back to High School Physics | ⭐ Tier B | [數學公式 ＋ EOF](concepts/math-formula.md) | 負數 `v` 直接乘、勿取絕對值 | [查看筆記](problems/05-YKL04-UVA10071.md) |
| 06 | YKL05 / UVa 11150 | Cola | ⭐ Tier B | [數學公式（`n + n/2`）](concepts/math-formula.md) | 剩 2 瓶可借 1 瓶，公式直接 `n + n / 2` | [查看筆記](problems/06-YKL05-UVA11150.md) |
| 07 | YKL06 / UVa 10190 | Divide, But Not Quite Conquer! | 🔥 Tier A | [整除 ＋ `vector` ＋ `continue`](concepts/number-theory-and-base.md) | 先用 `n < 2 \|\| m < 2` 擋特例並 `continue;` | [查看筆記](problems/07-YKL06-UVA10190.md) |
| 08 | YKL07 / UVa 11461 | Square Numbers | ❄️ 近兩年已考 | [完全平方數枚舉（`i * i`）](concepts/math-formula.md) | 包含端點 `>= a`、`<= b`，避免 `sqrt` 誤差 | [查看筆記](problems/08-YKL07-UVA11461.md) |
| 09 | YKL08 / UVa 100 | The 3n + 1 problem | ❄️ 近兩年已考 | [步步模擬 ＋ `min/max`](concepts/simulation-and-2d.md) | `i` 可能大於 `j`（輸出保留原順序）、`long long` 防溢位 | [查看筆記](problems/09-YKL08-UVA100.md) |
| 10 | YKL09 / UVa 10931 | Parity | 🔥 Tier A | [二進位短除法 ＋ `reverse`](concepts/number-theory-and-base.md) | 勿對 `cnt` 取 `% 2`、空字串直接寫 `string s;` | [查看筆記](problems/10-YKL09-UVA10931.md) |
| 11 | YKL10 / UVa 12019 | Doom's Day Algorithm | 🔥 Tier A | [查表陣列 ＋ `% 7`](concepts/array-and-frequency.md) | 範例 `1/6 Thu` 倒推 `0=Fri`、注意 `Wednesday` 拼字 | [查看筆記](problems/11-YKL10-UVA12019.md) |
| 12 | YKL11 / UVa 10035 | Primary Arithmetic | 🔥 Tier A+ | [拆位數進位（`% 10` `/ 10`）](concepts/number-theory-and-base.md) | `a > 0 \|\| b > 0`、`operation.` 單複數與句點 | [查看筆記](problems/12-YKL11-UVA10035.md) |
| 13 | YKL12 / UVa 10170 | The Hotel with Infinite Rooms | ⭐ Tier B | [累加模擬 ＋ `long long`](concepts/io-and-types.md) | `d` 高達 $10^{15}$ 全用 `long long`、輸出 `s - 1` | [查看筆記](problems/13-YKL12-UVA10170.md) |
| 14 | YKL13 / UVa 10929 | You can say 11 | ⭐ Tier B | [字串大數 ＋ 奇偶位差](concepts/string-and-char.md) | 1000 位必用 `string`、字元轉數字要 `- '0'` | [查看筆記](problems/14-YKL13-UVA10929.md) |
| 15 | YKL14 / UVa 10222 | Decode the Mad man | ⭐ Tier B | [鍵盤查表 ＋ `getline` ＋ `find`](concepts/string-and-char.md) | 反斜線寫 `\\`、先 `tolower` 再查表 | [查看筆記](problems/15-YKL14-UVA10222.md) |
| 16 | YKL15 / UVa 10252 | Common Permutation | ❄️ 近兩年已考 | [26 格字母記帳卡 ＋ `getline`](concepts/array-and-frequency.md) | 必用 `getline` 防空行、先檢查 `'a'~'z'` | [查看筆記](problems/16-YKL15-UVA10252.md) |
| 17 | YKL16 / UVa 272 | TeX Quotes | ⭐ Tier B | [`cin.get(c)` ＋ 開關切換](concepts/string-and-char.md) | 瘋狂程設禁用 `open` 當變數名、反引號在 `Esc` 下方 | [查看筆記](problems/17-YKL16-UVA272.md) |
| 18 | YKL17 / UVa 948 | Fibonaccimal Base | ⭐ Tier B | [費氏數列建表 ＋ 貪心找零](concepts/number-theory-and-base.md) | 基底從 `1, 2` 開始、先印原數再扣、用 `started` 去前導零 | [查看筆記](problems/18-YKL17-UVA948.md) |
| 19 | YKL18 / UVa 10038 | Jolly Jumpers | 🔥 Tier A | [`vector` ＋ `push_back` ＋ `sort`](concepts/sorting-and-median.md) | `Not jolly` 的 `j` 小寫、`n==1` 為 `Jolly` | [查看筆記](problems/19-YKL18-UVA10038.md) |
| 20 | YKL19 / UVa 11063 | B2-Sequence | ❄️ 近兩年已考 | [`set` 查重 ＋ 嚴格遞增](concepts/array-and-frequency.md) | 檢查 `b[0]>=1`、`j=i` 含自己加自己、每組後多空一行 | [查看筆記](problems/20-YKL19-UVA11063.md) |
| 21 | YKL20 / UVa 10050 | Hartals | 🔥 Tier A | [陣列標記 ＋ 週期模擬](concepts/array-and-frequency.md) | 排除週五 `d%7==6`、週六 `d%7==0`，用 `bool` 陣列去重 | [查看筆記](problems/21-YKL20-UVA10050.md) |
| 22 | YKL21 / UVa 10922 | 2 the 9s | ⭐ Tier B | [大數字串 ＋ 拆位數](concepts/string-and-char.md) | 1000 位用 `string`、`"9"` 的 9-degree 是 `1` | [查看筆記](problems/22-YKL21-UVA10922.md) |
| 23 | YKL22 / UVa 10221 | Satellites | ⭐ Tier B | [數學公式（弧度與三角函數）](concepts/math-formula.md) | `a > 180` 折小角、`acos(-1.0)` 取精準 $\pi$、加 `.0` 防整數除法 | [查看筆記](problems/23-YKL22-UVA10221.md) |
| 24 | YKL23 / UVa 10062 | Tell me the frequencies! | ⭐ Tier B | [ASCII 128 格計數 ＋ 雙層迴圈](concepts/array-and-frequency.md) | `c >= 32 && c < 128` 擋 `\r`、次數小到大 ASCII 大到小、`bool first` 控組間空行 | [查看筆記](problems/24-YKL23-UVA10062.md) |
| 25 | YKL24 / UVa 10189 | Minesweeper | ❄️ 近兩年已考 | [2D 網格 ＋ 九宮格 8 方向掃描](concepts/simulation-and-2d.md) | 先檢查邊界再看 `g[x][y] == '*'`、`Field #t:` 格式、`if (t > 1)` 組間空行 | [查看筆記](problems/25-YKL24-UVA10189.md) |
| 26 | YKL25 / UVa 10041 | Vito's family | ❄️ 2024 已考 | [`vector` 排序 ＋ 中位數](concepts/sorting-and-median.md) | 用中位數 `a[n/2]` 非平均數、先 `sort`、每組 `ans = 0` 歸零 | [查看筆記](problems/26-YKL25-UVA10041.md) |
| 27 | YKL26 / UVa 10057 | A mid-summer nights dream | 📋 Tier C | [排序 ＋ 奇偶統一中位數區間](concepts/sorting-and-median.md) | 區分輸入符合個數 vs 整數總種數 `mid2 - mid1 + 1`、`mid1 = a[(n-1)/2]` | [查看筆記](problems/27-YKL26-UVA10057.md) |
| 28 | YKL27 / UVa 11332 | Summing Digits | 🔥 Tier A+ | [拆位數 ＋ 兩層 `while`](concepts/number-theory-and-base.md) | 外層 `while (n >= 10)` 反覆壓縮、`sum` 每輪歸零、開 `long long` | [查看筆記](problems/28-YKL27-UVA11332.md) |
| 29 | YKL28 / UVa 10235 | Simply Emirp | ⭐ Tier B | [質數判斷 ＋ 數字反轉](concepts/number-theory-and-base.md) | 迴文質數（`rev == n`）不是 emirp、反轉用替身 `t = n`、句尾 `.` | [查看筆記](problems/29-YKL28-UVA10235.md) |
| 30 | YKL29 / UVa 11417 | GCD | ⭐ Tier B | [雙層迴圈 ＋ `__gcd`](concepts/number-theory-and-base.md) | `__gcd` 兩條底線、`j = i + 1` 防重複、每組 `g = 0` 歸零 | [查看筆記](problems/30-YKL29-UVA11417.md) |
| 31 | YKL30 / UVa 10193 | All You Need Is Love | ⭐ Tier B | [二進位轉十進位 ＋ `__gcd`](concepts/number-theory-and-base.md) | `res = res * 2 + (c - '0')`、`Pair #t: ` 空格與 `!`、輸出句只有首字大寫 | [查看筆記](problems/31-YKL30-UVA10193.md) |
| 32 | YKL31 / UVa 10268 | 498' | ❄️ 2024 已考 | [霍納法則微分 ＋ `stringstream` 讀整行](concepts/math-formula.md) | `cin.ignore` 接 `getline` 丟 `stringstream`、絕不用 `pow()`、全程 `long long` | [查看筆記](problems/32-YKL31-UVA10268.md) |
| 33 | YKL32 / UVa 10008 | What's Cryptanalysis? | ❄️ 2024 已考 | [26 格頻率統計 ＋ 免 `sort` 倒數掃描](concepts/array-and-frequency.md) | `cin >> n` 後必加 `cin.ignore(1000, '\n')`、`isalpha(c)` 過濾符號 | [查看筆記](problems/33-YKL32-UVA10008.md) |
| 34 | YKL33 / UVa 299 | Train Swapping | 🔥 Tier A | [逆序數對 ＋ 兩層迴圈計數](concepts/sorting-and-median.md) | 不用真 `swap` 直接數 `a[i] > a[j]`、每組 `cnt = 0` 歸零、句尾 `swaps.` | [查看筆記](problems/34-YKL33-UVA299.md) |
| 35 | YKL34 / UVa 10101 | Bangla Numbers | ⭐ Tier B | [`void` 遞迴切大數 ＋ `setw(4)` 對齊](concepts/number-theory-and-base.md) | `setw(4)` 靠右對齊、輸入 `0` 特判、空白印在單位前免行尾空白、`long long` | [查看筆記](problems/35-YKL34-UVA10101.md) |
| 36 | YKL35 / UVa 11349 | Symmetric Matrix | 🔥 Tier A | [2D 壓平 1D ＋ `long long`](concepts/simulation-and-2d.md) | `cin >> ch >> ch >> n` 吃掉 `N =`、全數查 `< 0` 含正中央、`Non-symmetric.` 小寫 `s` 與句點 | [查看筆記](problems/36-YKL35-UVA11349.md) |
| 37 | YKL36 / UVa 10642 | Can You Solve It? | 🔥 Tier A | [斜線梯形公式 ＋ `long long`](concepts/math-formula.md) | 座標相乘達 $4 \times 10^{10}$ 全開 `long long`、忘公式用 `(1, 1)` 3 秒反推 | [查看筆記](problems/37-YKL36-UVA10642.md) |
| 38 | YKL37 / UVa 10056 | What is the Probability? | ⭐ Tier B | [無窮等比級數 ＋ `pow()` 小數次方](concepts/math-formula.md) | `p == 0` 必特判印 `0.0000` 防除以 0、輸入順序 `n p i`、`fixed << setprecision(4)` | [查看筆記](problems/38-YKL37-UVA10056.md) |
| 39 | YKL38 / UVa 10242 | Fourth Point!! | 🔥 Tier A+ | [平行四邊形公式 `D = A + B - C`](concepts/math-formula.md) | 4 種重合情況全寫、`fixed << setprecision(3)` 補滿小數 3 位 | [查看筆記](problems/39-YKL38-UVA10242.md) |
| 40 | YKL39 / UVa 10409 | Die Game | 🔥 Tier A | [骰子三面模擬 ＋ 對面用 `7` 減](concepts/simulation-and-2d.md) | 翻滾前先存 `old_t`、每組重置 `t=1, n=2, w=3`（考場可拿橡皮擦比劃） | [查看筆記](problems/40-YKL39-UVA10409.md) |
| 41 | YKL40 / UVa 10908 | Largest Square | ❄️ 2024 已考 | [2D 網格由中心向外擴圈模擬](concepts/simulation-and-2d.md) | 開頭必先印 `M N Q`、四向邊界先檢再查叛徒、邊長為 `2 * k + 1` | [查看筆記](problems/41-YKL40-UVA10908.md) |
| 42 | YKL41 / UVa 10019 | Funny Encryption Method | ⭐ Tier B | [自訂數 `1` 函式 ＋ 十六進位切位](concepts/number-theory-and-base.md) | 先算 `b1` 再切 `m % 10` 算 `b2`、不用真轉 16 進位 | [查看筆記](problems/42-YKL41-UVA10019.md) |
| 43 | YKL42 / UVa 490 | Rotating Sentences | ⭐ Tier B | [2D 字元順時針旋轉 90 度 ＋ `getline`](concepts/simulation-and-2d.md) | 外層 `c` 管字數內層 `r` 倒著數、`(int)size()` 防下溢、短句補 `' '` | [查看筆記](problems/43-YKL42-UVA490.md) |
| 44 | YKL43 / UVa 10420 | List of Conquests | ⭐ Tier B | [`map` 自動排序記帳 ＋ `getline` 吞尾](concepts/array-and-frequency.md) | `cin >> country` 接 `getline(cin, rest)` 免 `ignore`、勿打成全形逗號 `，` | [查看筆記](problems/44-YKL43-UVA10420.md) |
| 45 | YKL44 / UVa 10226 | Hardwood species | ❄️ 近兩年已考 | [`map` 記帳 ＋ 百分比格式化](concepts/array-and-frequency.md) | 兩次 `getline` 吃空行、必乘 `100.0` 防整數除法、`if (k > 0)` 控組間空行 | [查看筆記](problems/45-YKL44-UVA10226.md) |
| 46 | YKL45 / UVa 118 | Mutant Flatworld Explorers | 🔥 Tier A+ | [順時針方向表 `NESW` ＋ 氣味表 `scent[][]`](concepts/simulation-and-2d.md) | 左轉 `(d+3)%4`、氣味記掉落前 `(x,y)`、巢狀 `if/else` 大括號別錯位 | [查看筆記](problems/46-YKL45-UVA118.md) |
| 47 | YKL46 / UVa 10415 | Eb Alto Saxophone Player | 🔥 Tier A+ | [`map` 指法字典 ＋ 前後狀態比對](concepts/array-and-frequency.md) | `map` 鍵值對必打逗號 `,`、`cin.ignore()` + `getline` 擋空行、`if (i > 1)` 控行尾空白 | [查看筆記](problems/47-YKL46-UVA10415.md) |
| 48 | YKL47 / UVa 11005 | Cheapest Base | 🔥 Tier A | [短除法直接查價 ＋ `do...while` ＋ `1e18`](concepts/number-theory-and-base.md) | `do...while` 防 `n == 0`、`long long mn = 1e18`、`if (c > 1)` 控組間空行 | [查看筆記](problems/48-YKL47-UVA11005.md) |
| 49 | YKL48 / UVa 10093 | An Easy Problem! | ⭐ Tier B | [$b$ 進位整除 $b-1$ ＋ 62 進位字元轉換](concepts/number-theory-and-base.md) | 起點必寫 `max(2, maxD + 1)` 防 `0` 除以 0、`v = -1` 略過 `+/-`、無解 `such number is impossible!` | [查看筆記](problems/49-YKL48-UVA10093.md) |

---

## 二、核心概念與語法積木（Concepts）

* [自訂排序：`sort` ＋ `cmp` 裁判規則](concepts/custom-sort.md)
* [輸入外框與型別選擇（EOF / T 組 / `long long`）](concepts/io-and-types.md)
* [數學公式題解法（先推公式再寫程式）](concepts/math-formula.md)
* [字串讀取與字元處理（`getline` / 大小寫 / 查表）](concepts/string-and-char.md)
* [進制轉換、拆位數、質數與 `__gcd`](concepts/number-theory-and-base.md)
* [陣列標記、頻率統計與 `map` 記帳本](concepts/array-and-frequency.md)
* [2D 網格、方向陣列與步步模擬](concepts/simulation-and-2d.md)
* [`vector` 排序、中位數與兩層迴圈計數](concepts/sorting-and-median.md)

---

## 三、個人踩坑雷區總整理（考前必掃）

| 日期 | 題號 | 踩坑內容 | 避雷口訣 |
| :--- | :--- | :--- | :--- |
| 2026-11-27 | YKL49 (11321) | `a % m` 不小心打成 `a & m`（編譯會過但答案全錯） | 餘數是 `%`（Shift+5），送出前掃一眼運算符號 |
| 2026-11-28 | YKL09 (10931) | 空字串寫成 `string s = " ";`（多打空白），`reverse` 後尾巴多出空白吃 PE | 宣告空字串直接寫 `string s;`，連 `= ""` 都不用打！ |
| 2026-11-29 | YKL16 (272) | 變數取名 `open` 觸發瘋狂程設防作弊「語量規範」禁字，編輯器整片粉紅報錯 | 絕不用 `open` 當變數名（改 `first`/`flag`）；變粉紅就先看「語量規範」！ |
| 2026-12-03 | YKL43 (10420) | `getline(cin，rest)` 誤打成全形逗號 `，`（實戰編譯會直接報錯） | 打程式全程切半形輸入法，尤其逗號 `,` 和分號 `;`！ |
| 2026-12-03 | YKL44 (10226) | 寫成 `100 * p.second / total`（整數相除捨去小數，如 `33.3333` 變 `33.0000`）吃 WA | 看到比例、平均、百分比，分子最前面一定要乘 `100.0`（或 `1.0`）！ |
| 2026-12-04 | YKL46 (10415) | 初始化 `map` 時多處漏打 key 與 value `{...}` 中間的逗號 `,`（如 `{'e'{2,3,4,7,8}}`）吃 CE | `map` 大括號配對裡，`'鍵'` 跟 `{值}` 中間一定要有半形逗號 `,`！ |
| 2026-12-05 | YKL45 (118) | 把移動的 `else { x = nx; y = ny; }` 誤包進外層出界 `if` 裡，變成跟 `if (!scent[x][y])` 配對吃 WA | 巢狀 `if/else` 寫完一定要對齊檢查大括號 `{}`，`else` 要跟外層的出界判斷配對！ |
| 2026-12-06 | UVa 12503 | 陣列開 `int mv[100];` 但 1-based 迴圈跑到 `i = 100` 會剛好越界 1 格（險越界） | `i` 從 `1` 跑到 `N`，陣列永遠多開 5 格寫 `[N + 5]`（如 `mv[105]`）！ |
| 2026-12-06 | UVa 11728 | 嘗試把 `int ans[1005]` 直接寫成 `= -1`（CE）或 `= {-1}`（只填第 0 格、其餘補 0 吃 WA） | `{0}` 只是剛好全補 0；非 0 預設值一律用 `for` 迴圈或 `vector<int> a(n, val)`！ |
| 2026-12-06 | UVa 11917 | 一開始不確定 `if (mp.count(hw) == 0)` 用途（直接寫 `mp[hw]` 會在查無此鍵時自動補 `0` 吃 WA） | `map` 確認鍵存不存在，永遠先用 `mp.count(k) == 0` 當守門員！ |
| 通用提醒 | 字串與 `getline` 讀取 | `cin.ignore(1000, '\n')` 使用時機、`getline` ＋ `stringstream`、`for (char c : s)` 與 `find` / `reverse` 熟練度不足容易卡住 | `cin >>` 接 `getline` 才要 `ignore`；字串題多練「掃描 `for (char c : s)` ＋ `int pos = s.find(x)`」空白盲寫！ |
| 通用提醒 | 陣列邊界與容器操作 | 陣列相鄰比對 `a[i + 1]` 跑到 `i < n` 越界、`queue` 的 `front()/pop()` 與 `map` 的 `.first/.second` 混淆、雙層 `while` 把 `sum = nxt;` 放錯大括號 | 比鄰居一律停在 `i < n - 1`；佇列用 `front()/pop()`、字典配對才用 `.first/.second`；內層 `while` 結束後才更新外層變數！ |

---

## 四、其他系統檔案
* [C++ 白話語法字典（新手零門檻複習專區）](syntax-glossary.md)
* [CPE 考場須知、瘋狂程設介面與第 2 題保底 4 塊積木（12/08 必看）](exam-guide.md)
* [Ingest 更新日誌](log.md)
* [49 題總進度追蹤](../00_進度追蹤.md)
* [極簡起手式與速查表](../00_極簡起手式與速查表.md)

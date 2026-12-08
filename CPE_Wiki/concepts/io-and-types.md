---
title: 輸入外框、格式化輸出與型別選擇（EOF / T組 / long long）
tags: [C++, IO, EOF, long-long, 格式化輸出]
related_problems:
  - cpe56-011-UVA272
  - cpe56-012-UVA11356
  - cpe56-013-UVA1586
  - cpe56-014-UVA392
  - cpe56-033-UVA11219
  - cpe56-041-UVA12468
  - cpe56-042-UVA10035
  - cpe56-044-UVA275
  - cpe56-054-UVA516
  - cpe56-071-UVA10189
  - cpe56-084-UVA10258
  - cpe56-101-UVA880
  - cpe56-102-UVA913
  - cpe56-111-UVA530
  - cpe56-121-UVA10327
  - cpe56-123-UVA11942
  - cpe56-132-UVA12820
  - cpe56-133-UVA496
  - cpe56-141-UVA10935
---

# 輸入外框、格式化輸出與型別選擇（EOF / T 組 / `long long`）

## 一、CPE 56 四大輸入外框

1. **沒說有幾組（EOF，讀到檔尾為止）**
   ```cpp
   while (cin >> a >> b) { ... }
   ```
2. **先給組數 `T`（依題意印 `Case c:` 或 `Case #c:`）**
   ```cpp
   int t;
   cin >> t;
   for (int cs = 1; cs <= t; cs++) { ... }
   ```
   不用印編號時直接寫 `while (t--)`：
   ```cpp
   int t;
   cin >> t;
   while (t--) { ... }
   ```
3. **讀到特定結束訊號（`0`、`0 0` 或 `-1 -1`）**
   ```cpp
   // 單一數字讀到 0 結束（如 cpe56051、cpe56082、cpe56094、cpe56141）
   while (cin >> n && n) { ... }

   // 兩個數字讀到 0 0 結束（如 cpe56042、cpe56044、cpe56071、cpe56111）
   while (cin >> n >> m && (n || m)) { ... }

   // 允許 0 為合法資料時改判斷 -1 -1（如 cpe56041）
   while (cin >> a >> b && (a != -1 || b != -1)) { ... }
   ```
4. **以空行分隔多組測資（`cpe56084`）與逐字元保留排版（`cpe56011`）**
   ```cpp
   // 空行分段（cpe56084）：cin >> t 后連做兩次 getline 吃換行與第一組前空行
   int t;
   cin >> t;
   string line;
   getline(cin, line);
   getline(cin, line);
   for (int cs = 0; cs < t; cs++) {
       while (getline(cin, line) && line != "") { ... }
   }

   // 逐字元保留空白與換行（cpe56011）
   char c;
   while (cin.get(c)) { ... }
   ```

---

## 二、組間空行、行尾乾淨與固定寬度格式化

1. **組間空行（防 PE 必背）**
   ```cpp
   bool first = true; // 避開瘋狂程設禁字 open！
   // 有編號 cs 從 0 開始時更簡單：if (cs > 0) cout << endl;
   if (!first) cout << endl;
   first = false;
   ```
2. **空白印在前面（防行尾多餘空白，如 `cpe56054`、`cpe56093`、`cpe56141`）**
   - `for (int i = 0; i < 10; i++) { if (i > 0) cout << " "; cout << cnt[i]; }`
   - 逗號清單且允許 0 項時（如 `cpe56141` `Discarded cards:`）：冒號後面先不加空白，等到要印第一項時再印 `" "` + 數字，後面每項印 `", "` + 數字。
3. **補零與小數位鎖定（如 `cpe56012`、`cpe56013`、`cpe56031`）**
   - 時間／日期兩位數補零：`setw(2) << setfill('0') << d`
   - 固定小數位：`cout << fixed << setprecision(3) << ans << endl;`

---

## 三、`int` vs `long long` 怎麼選？

| 型別 | 最大可裝數字 | 在 CPE 56 何時必開？ |
| :--- | :--- | :--- |
| `int` | 約 $2.1 \times 10^9$（9 位數） | 一般小數字（如 `N <= 10^5`） |
| `long long` | 約 $9.2 \times 10^{18}$（18 位數） | **防溢位首選**：10 位數進位（`cpe56042`）、迴文加法（`cpe56081`）、二維排數平方公式（`cpe56101`～`cpe56104`）、組合數乘除（`cpe56111`） |

> **考場口訣**：不確定中間乘積會不會超過 21 億，直接開 `long long` 不吃虧！

---

## 相關題目
* [cpe56011 / UVa 272 — TEX Quotes（`cin.get(c)` ＋ `bool first`）](../problems/cpe56-011-UVA272.md)
* [cpe56012 / UVa 11356 — Dates（`setw(2) << setfill('0')`）](../problems/cpe56-012-UVA11356.md)
* [cpe56014 / UVa 392 — Polynomial Showdown（首項與後續正負號格式化）](../problems/cpe56-014-UVA392.md)
* [cpe56041 / UVa 12468 — Zapping（`-1 -1` 結束外框）](../problems/cpe56-041-UVA12468.md)
* [cpe56042 / UVa 10035 — Primary Arithmetic（`0 0` 結束 ＋ 單複數）](../problems/cpe56-042-UVA10035.md)
* [cpe56054 / UVa 516 — Prime Land（`getline` ＋ `stringstream` 吐詞機）](../problems/cpe56-054-UVA516.md)
* [cpe56084 / UVa 10258 — Contest Scoreboard（空行分段讀取）](../problems/cpe56-084-UVA10258.md)
* [cpe56141 / UVa 10935 — Throwing cards away I（逗號分隔防尾端空白）](../problems/cpe56-141-UVA10935.md)

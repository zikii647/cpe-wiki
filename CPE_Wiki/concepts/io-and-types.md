---
title: 輸入外框、格式化輸出與型別選擇（T組 / 結束訊號 / EOF / printf）
tags: [C++, IO, T組, EOF, long-long, printf]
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

# 輸入外框、格式化輸出與型別選擇（依使用頻率排列）

## 一、CPE 56 四大輸入外框（由高頻到低頻）

1. **先給組數 `T`（29 / 56 題，最高頻！）**
   ```cpp
   int T;
   cin >> T;
   int cas = 1; // 只有題目需要印 Case 1: 時才加（9 題）
   while (T--) {
       // cout << "Case " << cas++ << ": " << ans << endl;
   }
   ```
2. **讀到特定結束訊號（19 / 56 題：`0`、`0 0`、負數或特定字串）**
   ```cpp
   // 單一數字讀到 0 結束（如 cpe56051、cpe56082、cpe56094、cpe56141）
   while (cin >> n && n) { ... }

   // 兩個數字讀到 0 0 結束（如 cpe56042、cpe56112）
   while (cin >> a >> b && (a || b)) { ... }

   // 允許 0 為合法資料時改判斷負數（如 cpe56041）
   while (cin >> a >> b && a >= 0) { ... }
   ```
3. **沒說幾組，讀到檔尾 EOF（8 / 56 題）**
   ```cpp
   while (cin >> s) { ... }        // 一般資料 EOF（6 題）
   while (getline(cin, s)) { ... } // 整行 EOF（cpe56133）
   while (cin.get(c)) { ... }      // 逐字元保留空白與換行（cpe56011）
   ```
4. **空行分段與 `istringstream` 吐詞機（`cpe56054`、`cpe56084`、`cpe56123`）**
   ```cpp
   // 空行分段（cpe56084）：cin >> T 後連做兩次 getline 吃換行與組前空行
   int T;
   cin >> T;
   string s;
   getline(cin, s);
   getline(cin, s);
   while (T--) {
       while (getline(cin, s)) {
           int w, p, t; char c;
           if (!(istringstream(s) >> w >> p >> t >> c)) break;
       }
   }
   ```

---

## 二、組間空行、行尾乾淨與 `printf` 格式化

1. **組間空行（防 PE 必背，避開瘋狂程設禁字 `open`！）**
   ```cpp
   int pd = 0;
   while (T--) {
       if (pd++) cout << endl; // 第 1 組不印，第 2 組起先印空行
   }
   // 若已經有 cas = 1 編號：if (cas > 1) cout << endl;
   ```
2. **行尾無多餘空白（`cpe56054`、`cpe56073`、`cpe56074`、`cpe56141`）**
   - 空白印在非首項（`if (i) cout << " ";`）或非末項（`if (k) cout << " ";`）。
   - 畫布類題目直接用 `while (!s.empty() && s.back() == ' ') s.pop_back();` 砍乾淨。
   - 逗號清單（`cpe56141` `Discarded cards:`）：先印冒號，每張牌印 `" " << t`，若還有下一張才補 `","`。
3. **補零與固定小數位一律用 `printf`（6 / 56 題：`cpe56012`、`013`、`031`、`032`、`034`、`052`）**
   - 補零：`printf("%02d:%02d\n", h, m);`、`printf("%04d\n", y);`
   - 固定小數：`printf("%.3lf\n", ans);`、`printf("%.6lf\n", ans);`
   - `string` 丟給 `%s` 記得加 `.data()`：`printf("Case %d: %d-%s-%02d\n", cas++, y, ms[m].data(), d);`

---

## 三、`int` vs `typedef long long ll;` 怎麼選？（11 / 56 題）

| 型別 | 最大可裝數字 | 在 CPE 56 何時必開？ |
| :--- | :--- | :--- |
| `int` | 約 $2.1 \times 10^9$（9 位數） | 一般小數字（如 `N <= 10^5`） |
| `ll` (`long long`) | 約 $9.2 \times 10^{18}$（18 位數） | **防溢位首選**：10 位數進位（`cpe56042`）、質因數連乘（`cpe56054`）、費氏數列（`cpe56064`）、迴文加法（`cpe56081`）、二維排數平方公式（`cpe56101`～`cpe56104`）、組合數（`cpe56111`） |

> **考場口訣**：不確定中間乘積會不會超過 21 億，開頭加掛一行 `typedef long long ll;` 不吃虧！

---

## 相關題目
* [cpe56011 / UVa 272 — TEX Quotes（`cin.get(c)` 逐字讀寫）](../problems/cpe56-011-UVA272.md)
* [cpe56012 / UVa 11356 — Dates（`getline(cin, s, '-')` ＋ `printf %02d`）](../problems/cpe56-012-UVA11356.md)
* [cpe56013 / UVa 1586 — Molar mass（`istringstream` ＋ `printf %.3lf`）](../problems/cpe56-013-UVA1586.md)
* [cpe56014 / UVa 392 — Polynomial Showdown（首項與後續正負號格式化）](../problems/cpe56-014-UVA392.md)
* [cpe56041 / UVa 12468 — Zapping（`a >= 0` 結束外框）](../problems/cpe56-041-UVA12468.md)
* [cpe56042 / UVa 10035 — Primary Arithmetic（`0 0` 結束 ＋ `long long`）](../problems/cpe56-042-UVA10035.md)
* [cpe56054 / UVa 516 — Prime Land（`getline` ＋ `istringstream` 吐詞機）](../problems/cpe56-054-UVA516.md)
* [cpe56084 / UVa 10258 — Contest Scoreboard（空行分段 ＋ `pd++` 空行）](../problems/cpe56-084-UVA10258.md)
* [cpe56141 / UVa 10935 — Throwing cards away I（逗號分隔防尾端空白）](../problems/cpe56-141-UVA10935.md)

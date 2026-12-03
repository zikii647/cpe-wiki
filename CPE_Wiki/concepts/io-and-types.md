---
title: 輸入外框與型別選擇（EOF / T組 / long long）
tags: [C++, IO, EOF, long-long, 溢位]
related_problems:
  - 01-YKL49-UVA11321
  - 02-YKL01-UVA10055
  - 03-YKL02-UVA10783
  - 04-YKL03-UVA10812
  - 13-YKL12-UVA10170
  - 24-YKL23-UVA10062
  - 25-YKL24-UVA10189
  - 28-YKL27-UVA11332
  - 30-YKL29-UVA11417
  - 32-YKL31-UVA10268
  - 35-YKL34-UVA10101
  - 36-YKL35-UVA11349
  - 37-YKL36-UVA10642
  - 45-YKL44-UVA10226
---

# 輸入外框與型別選擇（EOF / T 組 / `long long`）

## 一、三大輸入外框

1. **沒說有幾組（EOF，讀到結束為止）**
   ```cpp
   while (cin >> a >> b) { ... }
   ```
2. **先給組數 `T`（常搭配 `Case c:` 輸出）**
   ```cpp
   int t;
   cin >> t;
   for (int c = 1; c <= t; c++) { ... }
   ```
   **不用印 `Case` 編號時的偷懶寫法**：
   ```cpp
   int t;
   cin >> t;
   while (t--) { ... }   // 做 t 次，每次 t 減 1，減到 0 停止
   ```
3. **讀到特定結束符號（如 `0` 或 `0 0`）**
   ```cpp
   // 單一數字讀到 0 結束（如 YKL27、YKL29）
   while (cin >> n && n) { ... }

   // 兩個數字讀到 0 0 結束（如 YKL49、YKL11、YKL24）
   while (cin >> n >> m && (n || m)) { ... }
   ```
4. **組與組之間印一個空行（防 PE 必背）**
   ```cpp
   // 方法 A：沒組數編號時用 bool first（避開瘋狂程設禁字 open！）
   bool first = true;
   while (getline(cin, s)) {
       if (!first) cout << endl;
       first = false;
       ...
   }

   // 方法 B：有組數編號 t 時直接判斷 t > 1（或從 0 開始用 k > 0，如 YKL24、YKL44）
   if (k > 0) cout << endl;
   ```
   - **多組測資以空白行分隔（`YKL44 / UVa 10226`）**：`cin >> t;` 後連做兩次 `getline(cin, s)` 吃掉 `t` 後換行與第一組前空行，每組用 `while (getline(cin, s) && s != "")` 讀到空白行就換下一組。
5. **吃掉輸入開頭的雜訊符號（如 `N = 3`，`YKL35 / UVa 11349`）**
   ```cpp
   char ch;
   int n;
   cin >> ch >> ch >> n;   // 連續吃掉 'N' 與 '='（自動跳過空白），乾乾淨淨讀到 n！
   ```
6. **固定寬度靠右對齊與防行尾空白（`YKL34 / UVa 10101`）**
   - `cout << setw(4) << cs << ".";`：讓編號佔滿 4 格靠右對齊（例如 `   1.`）。
   - 多段輸出怕行尾多空白吃 PE 時，把空白改印在**每個單位的前面**（如 `" kuti"`、`" " << n`），結尾就絕對乾淨！

---

## 二、`int` vs `long long` vs `string` 怎麼選？

| 型別 | 最大可裝數字 | 什麼時候用？ |
| :--- | :--- | :--- |
| `int` | 約 $2.1 \times 10^9$（21 億，約 9 位數） | 一般小數字（如題目寫 $\le 10^5$） |
| `long long` | 約 $9.2 \times 10^{18}$（約 18 位數） | 題目寫到 $2^{31}$、$2^{32}$、$10^{15}$，或多個數字相乘怕爆掉時 |
| `string` | 幾千位都裝得下 | 題目給到 1000 位超大整數（如 `YKL13`、`YKL21`），改用字串逐字算 |

> **口訣**：不確定會不會爆，**直接用 `long long` 不會吃虧**；超過 18 位就換 `string`！

---

## 相關題目
* [第 01 題：YKL49 / UVa 11321（`0 0` 結束外框）](../problems/01-YKL49-UVA11321.md)
* [第 02 題：YKL01 / UVa 10055（EOF ＋ `long long`）](../problems/02-YKL01-UVA10055.md)
* [第 03 題：YKL02 / UVa 10783（T 組 `for` ＋ `Case` 輸出）](../problems/03-YKL02-UVA10783.md)
* [第 04 題：YKL03 / UVa 10812（T 組 `while (t--)`）](../problems/04-YKL03-UVA10812.md)
* [第 13 題：YKL12 / UVa 10170（$10^{15}$ 超大數全開 `long long`）](../problems/13-YKL12-UVA10170.md)
* [第 24 題：YKL23 / UVa 10062（`getline` ＋ `bool first` 組間空行）](../problems/24-YKL23-UVA10062.md)
* [第 25 題：YKL24 / UVa 10189（`while (cin >> n >> m && (n || m))` ＋ `t > 1` 組間空行）](../problems/25-YKL24-UVA10189.md)
* [第 28 題：YKL27 / UVa 11332（`while (cin >> n && n)` ＋ `long long`）](../problems/28-YKL27-UVA11332.md)
* [第 30 題：YKL29 / UVa 11417（`while (cin >> n && n)`）](../problems/30-YKL29-UVA11417.md)
* [第 32 題：YKL31 / UVa 10268（`cin.ignore` ＋ `getline` ＋ `stringstream` ＋ `long long`）](../problems/32-YKL31-UVA10268.md)
* [第 35 題：YKL34 / UVa 10101（`setw(4)` 靠右對齊 ＋ 15 位數 `long long`）](../problems/35-YKL34-UVA10101.md)
* [第 36 題：YKL35 / UVa 11349（`cin >> ch >> ch >> n` 吃掉 `N =` ＋ `long long`）](../problems/36-YKL35-UVA11349.md)
* [第 37 題：YKL36 / UVa 10642（座標相乘最大達 $4 \times 10^{10}$，變數與函式回傳值全開 `long long`）](../problems/37-YKL36-UVA10642.md)
* [第 45 題：YKL44 / UVa 10226（兩次 `getline` 吃空行 ＋ `s != ""` ＋ `k > 0` 組間空行）](../problems/45-YKL44-UVA10226.md)

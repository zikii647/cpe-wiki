---
title: 輸入外框與型別選擇（EOF / T組 / long long）
tags: [C++, IO, EOF, long-long, 溢位]
related_problems:
  - 01-YKL49-UVA11321
  - 02-YKL01-UVA10055
  - 03-YKL02-UVA10783
  - 04-YKL03-UVA10812
  - 13-YKL12-UVA10170
  - 28-YKL27-UVA11332
  - 30-YKL29-UVA11417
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

   // 兩個數字讀到 0 0 結束（如 YKL49、YKL11）
   while (cin >> n >> m) {
       if (n == 0 && m == 0) break;
   }
   ```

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
* [第 28 題：YKL27 / UVa 11332（`while (cin >> n && n)` ＋ `long long`）](../problems/28-YKL27-UVA11332.md)
* [第 30 題：YKL29 / UVa 11417（`while (cin >> n && n)`）](../problems/30-YKL29-UVA11417.md)

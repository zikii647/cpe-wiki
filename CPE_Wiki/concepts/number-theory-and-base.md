---
title: 質因倍數、進制基底與拆位數（__gcd / 負進制 / 費氏基底）
tags: [C++, 質因數, __gcd, 進制轉換, 拆位數]
related_problems:
  - cpe56-042-UVA10035
  - cpe56-043-UVA13178
  - cpe56-044-UVA275
  - cpe56-051-UVA10699
  - cpe56-052-UVA412
  - cpe56-053-UVA993
  - cpe56-054-UVA516
  - cpe56-061-UVA446
  - cpe56-062-UVA11398
  - cpe56-063-UVA11121
  - cpe56-064-UVA948
  - cpe56-081-UVA10018
  - cpe56-083-UVA11743
  - cpe56-093-UVA1225
  - cpe56-094-UVA11728
---

# 質因倍數、進制基底與拆位數

## 一句話理解
拆十進位就是 `% 10`、`/ 10`；分解質因數試除到 `i * i <= t` 別忘最後 `if (t > 1)`；遇到負二進位「餘數是負就加 2、商加 1」！

---

## 9 塊核心數論與進制積木

1. **直式拆位數與進位模擬（`cpe56042`、`cpe56081`、`cpe56093`）**
   ```cpp
   // 兩數直式加法算進位（必用 || 確保連鎖進位算完）
   while (a > 0 || b > 0) {
       carry = (a % 10 + b % 10 + carry) / 10;
       if (carry) cnt++;
       a /= 10; b /= 10;
   }

   // 整數反轉（cpe56081）
   long long r = 0;
   while (x > 0) { r = r * 10 + x % 10; x /= 10; }
   ```
2. **質因數分解模板（`cpe56051` 相異質因數個數、`cpe56054` Prime Land）**
   ```cpp
   int cnt = 0;
   for (long long i = 2; i * i <= t; i++) {
       if (t % i == 0) {
           cnt++;
           while (t % i == 0) t /= i; // 把同一個質因數除乾淨
       }
   }
   if (t > 1) cnt++; // 殘留超過 1 本身也是質因數
   ```
3. **最大公因數與互質判斷（`cpe56052` Pi）**
   - `__gcd(a, b) == 1` 代表兩數互質（前面有兩條底線！）。
4. **從 `9` 往下貪心除個位因數（`cpe56053` Product of digits）**
   - 先特判 `0` 與 `1`，接著從 `d = 9` 往下除到 `2`，若最後剩 `n > 1` 則無解印 `-1`，否則反轉數字串輸出。
5. **分數長除法＋陣列記錄餘數位置找循環（`cpe56044` Expanding Fractions）**
   - 用 `pos[rem] = idx` 記住每個餘數第一次出現位置，重複出現就得出循環長度 `idx - pos[rem]`。
6. **預處理建表＋由小到大覆蓋（`cpe56094` Alternate Task）**
   - 先以 `for` 設 `ans[i] = -1`（絕不寫 `= {-1}`），枚舉 `n = 1..1000` 覆蓋 `ans[sum] = n`。
7. **十六進位轉固定 13 位元二進位（`cpe56061` Kibbles）**
   - `int a = stoi(sa, 0, 16);` 配 `bitset<13>(a)` 一行搞定不切換 `cin >> hex`。
8. **負二進位 Base `-2` 短除法修正（`cpe56063`）**
   ```cpp
   if (n == 0) ans = "0";
   while (n != 0) {
       int r = n % (-2);
       n /= (-2);
       if (r < 0) { r += 2; n += 1; } // 餘數轉正並將商加 1 補平衡
       ans += char('0' + r);
   }
   ```
9. **費氏數列建表由大到小貪心找零（`cpe56064` Fibonaccimal Base）**
   - `f[40] = {1, 2}` 起頭建滿 40 項，從 `39` 往下扣並用 `bool started = false;` 略過前導零。

---

## 相關題目
* [cpe56042 / UVa 10035 — Primary Arithmetic](../problems/cpe56-042-UVA10035.md)
* [cpe56044 / UVa 275 — Expanding Fractions](../problems/cpe56-044-UVA275.md)
* [cpe56051 / UVa 10699 — Count the factors](../problems/cpe56-051-UVA10699.md)
* [cpe56052 / UVa 412 — Pi](../problems/cpe56-052-UVA412.md)
* [cpe56053 / UVa 993 — Product of digits](../problems/cpe56-053-UVA993.md)
* [cpe56054 / UVa 516 — Prime Land](../problems/cpe56-054-UVA516.md)
* [cpe56061 / UVa 446 — Kibbles](../problems/cpe56-061-UVA446.md)
* [cpe56063 / UVa 11121 — Base -2](../problems/cpe56-063-UVA11121.md)
* [cpe56064 / UVa 948 — Fibonaccimal Base](../problems/cpe56-064-UVA948.md)

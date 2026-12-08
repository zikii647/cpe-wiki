---
title: 正暴窮舉、幾何公式與排列組合（O(1) 公式 / DP / next_permutation）
tags: [C++, 數學公式, 窮舉, 組合數, next_permutation]
related_problems:
  - cpe56-031-UVA11650
  - cpe56-041-UVA12468
  - cpe56-043-UVA13178
  - cpe56-052-UVA412
  - cpe56-091-UVA478
  - cpe56-092-UVA10365
  - cpe56-101-UVA880
  - cpe56-102-UVA913
  - cpe56-111-UVA530
  - cpe56-112-UVA10943
  - cpe56-113-UVA729
  - cpe56-114-UVA10098
---

# 正暴窮舉、幾何公式與排列組合

## 一句話理解
先推算式省掉多餘迴圈（如 `n % 3 == 1`、斜線求和、奇數列和），搭配組合數邊乘邊除、二維 DP 與 `next_permutation` 就能秒殺數排與組合題！

---

## 6 個必背數學與組合積木

1. **幾何圖形內點與三角形外積法（`cpe56091` Points in Figures）**
   - 計算 2D 向量外積 `(bx - ax) * (py - ay) - (by - ay) * (px - ax)`；點與三邊外積 `c1, c2, c3` 全大於 0 或全小於 0，代表在三角形嚴格內部。
2. **長方體最小表面積因數枚舉（`cpe56092` Blocks）**
   - 先枚舉 `a`（`n % a == 0`），再枚舉 `b`（`(n / a) % b == 0`），第三邊直接算 `k = n / (a * b)`，對 `2*(a*b + b*k + k*a)` 取 `min`。
3. **Cantor 對角線求根公式定位（`cpe56101`）**
   - `d = sqrt(2.0 * n)` 後再用兩個 `while` 修正 `d*(d-1)/2` 與 `d*(d+1)/2`，精確算出偏移而不必 O(sqrt(N)) 慢慢加。
4. **奇數三角形公式（`cpe56102` Joana）**
   - 第 `k = (n + 1) / 2` 列最後一個奇數為 `2*k*k - 1`，最後三個數總和直接就是 `3 * last - 6`（須開 `long long`）。
5. **組合數邊乘邊除與二維加總 DP（`cpe56111`、`cpe56112`）**
   ```cpp
   // 組合數 C(n, k)（先取 k = min(k, n - k)）
   long long res = 1;
   for (long long i = 1; i <= k; i++) res = res * (n - k + i) / i;

   // K 個非負整數和為 N（cpe56112）
   dp[n][k] = (dp[n - 1][k] + dp[n][k - 1]) % 1000000;
   ```
6. **不重複全排列神器：`sort` ＋ `do ... while (next_permutation)`（`cpe56113`、`cpe56114`）**
   ```cpp
   sort(s.begin(), s.end()); // 先排成最小字典序（cpe56113 直接組 string(n-h,'0') + string(h,'1')）
   do {
       cout << s << endl;
   } while (next_permutation(s.begin(), s.end())); // 自動跳過重複排列
   ```

---

## 相關題目
* [cpe56043 / UVa 13178 — Is it multiple of 3?](../problems/cpe56-043-UVA13178.md)
* [cpe56091 / UVa 478 — Points in Figures](../problems/cpe56-091-UVA478.md)
* [cpe56092 / UVa 10365 — Blocks](../problems/cpe56-092-UVA10365.md)
* [cpe56101 / UVa 880 — Cantor Fractions](../problems/cpe56-101-UVA880.md)
* [cpe56102 / UVa 913 — Joana and the Odd Numbers](../problems/cpe56-102-UVA913.md)
* [cpe56111 / UVa 530 — Binomial Showdown](../problems/cpe56-111-UVA530.md)
* [cpe56112 / UVa 10943 — How do you add?](../problems/cpe56-112-UVA10943.md)
* [cpe56113 / UVa 729 — The Hamming Distance Problem](../problems/cpe56-113-UVA729.md)
* [cpe56114 / UVa 10098 — Generating Fast](../problems/cpe56-114-UVA10098.md)

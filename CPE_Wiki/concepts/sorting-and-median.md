---
title: vector 排序、中位數與兩層迴圈計數
tags: [C++, vector, sort, 中位數, 逆序數對]
related_problems:
  - 19-YKL18-UVA10038
  - 26-YKL25-UVA10041
  - 27-YKL26-UVA10057
  - 34-YKL33-UVA299
---

# `vector` 排序、中位數與兩層迴圈計數

## 一句話理解
把一堆數字收進 `vector` 置物櫃，排好序之後，**找中位數、比相鄰差值、查缺漏數字**通通變超簡單！

---

## 3 個經典套路

1. **找中位數（到所有點距離總和最小的位置）**
   ```cpp
   vector<int> a(n);
   for (int i = 0; i < n; i++) cin >> a[i];
   sort(a.begin(), a.end());
   int mid = a[n / 2];          // 排好後正中間那格
   ```
2. **兩層迴圈數「前面比後面大」的逆序數對（火車交換 `UVa 299`）**
   ```cpp
   int swaps = 0;
   for (int i = 0; i < n; i++)
       for (int j = i + 1; j < n; j++)
           if (a[i] > a[j]) swaps++;
   ```
3. **檢查差值是否剛好為 `1 ~ n-1`（`UVa 10038`）**
   * 把所有 `abs(a[i] - a[i - 1])` 存進 `diff`，`sort` 之後檢查 `diff[i] == i + 1`！

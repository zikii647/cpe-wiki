---
title: 排序處秩、貪心策略與逆序數對（sort / rbegin / 計數檢查）
tags: [C++, sort, 貪心法, 逆序數對, 單調性]
related_problems:
  - cpe56-053-UVA993
  - cpe56-113-UVA729
  - cpe56-114-UVA10098
  - cpe56-121-UVA10327
  - cpe56-122-UVA11369
  - cpe56-123-UVA11942
  - cpe56-124-UVA11039
---

# 排序處秩、貪心策略與逆序數對

## 一句話理解
看到排序與貪心題（主題 `12 排序處秩`），先想這三招：**相鄰交換次數就是數 `a[i] > a[j]`**、**買二送一用 `rbegin/rend` 降冪每隔 3 個拿**、**單調檢查用 `asc` 與 `desc` 雙旗標**！

---

## 4 個高頻排序與貪心套路

1. **最小相鄰交換次數 ＝ 逆序數對總數（`cpe56121` Flip Sort）**
   - 每次交換相鄰兩人只能減少 1 對 `a[i] > a[j]`，不用真的 `swap`，雙層迴圈直接計數：
   ```cpp
   int cnt = 0;
   for (int i = 0; i < n; i++)
       for (int j = i + 1; j < n; j++)
           if (a[i] > a[j]) cnt++;
   ```
2. **由大到小排序再分組貪心（`cpe56122` Shopaholic）**
   - 用 `sort(a.rbegin(), a.rend());` 由貴到便宜排好，從 `i = 2` 開始每次 `i += 3` 累加免費商品價格。
3. **同時檢查升冪或降冪（`cpe56123` Lumberjack Sequencing）**
   - 設 `bool asc = true, desc = true;`，掃過相鄰兩元素把違規旗標設 `false`，最後只要 `asc || desc` 就是 `Ordered`。
4. **依絕對值排序並計算異號交替最大長度（`cpe56124` Building designing）**
   - 依 `abs(x)` 由大到小排序後，只要 `(a[i] > 0) != (last > 0)` 就貪心取下並更新 `last`。

---

## 相關題目
* [cpe56053 / UVa 993 — Product of digits（從 9 往下貪心分解）](../problems/cpe56-053-UVA993.md)
* [cpe56121 / UVa 10327 — Flip Sort（逆序數對計數）](../problems/cpe56-121-UVA10327.md)
* [cpe56122 / UVa 11369 — Shopaholic（`rbegin/rend` 降冪貪心）](../problems/cpe56-122-UVA11369.md)
* [cpe56123 / UVa 11942 — Lumberjack Sequencing（升／降冪旗標）](../problems/cpe56-123-UVA11942.md)
* [cpe56124 / UVa 11039 — Building designing（`abs` 排序 ＋ 異號交替）](../problems/cpe56-124-UVA11039.md)

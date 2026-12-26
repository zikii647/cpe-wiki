---
title: 排序處秩、貪心策略與逆序數對（sort / reverse / 逆序計數）
tags: [C++, sort, reverse, 貪心法, 逆序數對]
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
看到排序與貪心題（主題 `12 排序處秩`），記住三招：**相鄰交換次數就是數 `a[i] > a[j]`**、**要由大到小直接 `sort` 後補一行 `reverse`**、**檢查是否已排序直接複製一份 `vector` 排完用 `==` 比對**！

---

## 4 個高頻排序與貪心套路（對齊新版 56 題）

1. **最小相鄰交換次數 ＝ 逆序數對總數（`cpe56121` Flip Sort）**
   - 每次交換相鄰兩人只能減少 1 對 `a[i] > a[j]`，不用真的 `swap`，雙層迴圈直接計數：
   ```cpp
   int ans = 0;
   for (int i = 0; i < n; i++)
       for (int j = i + 1; j < n; j++)
           if (a[i] > a[j]) ans++;
   ```
2. **由大到小排序再每 3 個貪心取免費品（`cpe56122` Shopaholic）**
   - 用 `sort(a.begin(), a.end()); reverse(a.begin(), a.end());` 由貴到便宜排好，從 `k = 2` 開始每次 `k += 3` 累加 `a[k]`。
3. **複製 `vector` 直接比對是否升冪或降冪（`cpe56123` Lumberjack Sequencing）**
   ```cpp
   vector<int> m = a; sort(m.begin(), m.end());
   vector<int> M = m; reverse(M.begin(), M.end());
   if (a == m || a == M) cout << "Ordered" << endl;
   else cout << "Unordered" << endl;
   ```
4. **依絕對值排序並計算異號交替最大長度（`cpe56124` Building designing）**
   - 依 `abs(x)` 排序後，相鄰兩項異號就代表乘積小於 0：`ans += ((long long)a[k]) * a[k - 1] < 0;`。

---

## 相關題目
* [cpe56053 / UVa 993 — Product of digits（從 9 往下貪心分解）](../problems/cpe56-053-UVA993.md)
* [cpe56121 / UVa 10327 — Flip Sort（逆序數對計數）](../problems/cpe56-121-UVA10327.md)
* [cpe56122 / UVa 11369 — Shopaholic（`sort` ＋ `reverse` 降冪貪心）](../problems/cpe56-122-UVA11369.md)
* [cpe56123 / UVa 11942 — Lumberjack Sequencing（`vector` 複製比對升／降冪）](../problems/cpe56-123-UVA11942.md)
* [cpe56124 / UVa 11039 — Building designing（`LESS` 絕對值排序 ＋ 異號交替）](../problems/cpe56-124-UVA11039.md)

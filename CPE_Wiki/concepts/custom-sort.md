---
title: 自訂排序 sort + LESS 與 priority_queue 多條件比較
tags: [C++, sort, LESS, operator<, struct, priority_queue]
related_problems:
  - cpe56-084-UVA10258
  - cpe56-114-UVA10098
  - cpe56-124-UVA11039
  - cpe56-142-UVA13190
---

# 自訂排序 `sort + LESS` 與 `priority_queue` 比較器

## 一句話理解
預設 `sort` 只會由小排到大；遇到多欄位計分板（`cpe56084`）、大小寫混合字母序（`cpe56114`）、絕對值排序（`cpe56124`）或排程最小堆積（`cpe56142`），寫一個階梯式 `LESS` 或 `operator<` 就能精準控序！

---

## 兩大萬用比較器骨架（對齊新版 56 題）

### 1. `sort` 的自訂比較函式 `LESS` 與 `struct` 的 `operator<`
```cpp
// 情境 A：struct 直接定義 operator<，呼叫 sort(rs.begin(), rs.end()) 免傳第三參數（cpe56084）
struct R { int w, n, t; };
bool operator<(R a, R b) {
    if (a.n != b.n) return a.n > b.n; // 條件 1：解題數多者先
    if (a.t != b.t) return a.t < b.t; // 條件 2：罰時少者先
    return a.w < b.w;                 // 條件 3：編號小者先
}

// 情境 B：獨立比較函式 LESS（cpe56124 絕對值排序 / cpe56114 忽略大小寫排序）
int LESS(int a, int b) {
    if (abs(a) != abs(b)) return abs(a) < abs(b);
    return a < b;
}
sort(a.begin(), a.end(), LESS);
```

### 2. `priority_queue` 的 `operator<`（注意符號方向與 `sort` **相反**！）
```cpp
struct D {
    string s;
    int p, f, t;
};
bool operator<(const D& a, const D& b) {
    if (a.t != b.t) return a.t > b.t; // 時間小者先出列（min-heap）要寫大於 >！
    if (a.p != b.p) return a.p > b.p; // 同時間先登錄者優先，一樣寫 >
    return false;
}
```
* **避雷口訣**：「`sort` 是**誰要排前面回傳 `true`**；`priority_queue` 的 `operator<` 是**誰權重較小沉在下面**，想讓小數字先出來 `top()` 一定要寫 **`>`**！」

---

## 相關題目
* [cpe56084 / UVa 10258 — Contest Scoreboard（`struct R` ＋ `operator<` 計分板排序）](../problems/cpe56-084-UVA10258.md)
* [cpe56114 / UVa 10098 — Generating Fast（`LESS` 大小寫混合字母序）](../problems/cpe56-114-UVA10098.md)
* [cpe56124 / UVa 11039 — Building designing（`LESS` 絕對值排序）](../problems/cpe56-124-UVA11039.md)
* [cpe56142 / UVa 13190 — Rockabye Tobby（`priority_queue` 最小堆積多條件比較）](../problems/cpe56-142-UVA13190.md)

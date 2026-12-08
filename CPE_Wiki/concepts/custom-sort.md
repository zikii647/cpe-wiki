---
title: 自訂排序 sort + cmp 與 priority_queue 多條件比較
tags: [C++, sort, cmp, struct, priority_queue]
related_problems:
  - cpe56-084-UVA10258
  - cpe56-124-UVA11039
  - cpe56-142-UVA13190
---

# 自訂排序 `sort + cmp` 與 `priority_queue` 比較器

## 一句話理解
預設 `sort` 只會由小排到大；遇到多欄位計分板（`cpe56084`）、依絕對值比大小（`cpe56124`）或排程最小堆積（`cpe56142`），只要寫一個階梯式比較器就能精準控制順序！

---

## 兩大萬用比較器骨架

### 1. `sort` 的階梯比較器（`true` 代表 `a` 排前面）
```cpp
struct Team { int id, solved, pen; };

bool cmp(const Team &a, const Team &b) {
    if (a.solved != b.solved) return a.solved > b.solved; // 條件 1：解題數多者先
    if (a.pen != b.pen) return a.pen < b.pen;             // 條件 2：罰時少者先
    return a.id < b.id;                                   // 條件 3：編號小者先
}

sort(board.begin(), board.end(), cmp);
```
* **絕對值排序（`cpe56124`）**：`bool cmp(int a, int b) { return abs(a) > abs(b); }`。

### 2. `priority_queue` 的 `operator<`（注意符號方向與 `sort` **相反**！）
```cpp
struct Med {
    int tm, pri, period;
    string name;
    bool operator<(const Med &o) const {
        if (tm != o.tm) return tm > o.tm; // 小者先出列（min-heap）要寫大於 >！
        return pri > o.pri;
    }
};
```
* **避雷口訣**：「`sort` 是**我要贏寫前面**；`priority_queue` 的 `operator<` 是**誰輸了誰沉在堆底**，想要小數字先出來 `top()` 一定要寫 **`>`**！」

---

## 相關題目
* [cpe56084 / UVa 10258 — Contest Scoreboard（`struct Team` 三條件計分板排序）](../problems/cpe56-084-UVA10258.md)
* [cpe56124 / UVa 11039 — Building designing（`abs(a) > abs(b)` 排序）](../problems/cpe56-124-UVA11039.md)
* [cpe56142 / UVa 13190 — Rockabye Tobby（`priority_queue` 最小堆積多條件比較）](../problems/cpe56-142-UVA13190.md)

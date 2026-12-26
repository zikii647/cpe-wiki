---
title: 集合映對（map / set）與堆疊佇列（string 堆疊 / queue / BFS）
tags: [C++, map, set, string堆疊, queue, priority_queue, BFS]
related_problems:
  - cpe56-071-UVA10189
  - cpe56-084-UVA10258
  - cpe56-093-UVA1225
  - cpe56-094-UVA11728
  - cpe56-131-UVA642
  - cpe56-132-UVA12820
  - cpe56-133-UVA496
  - cpe56-134-UVA10730
  - cpe56-141-UVA10935
  - cpe56-142-UVA13190
  - cpe56-143-UVA673
  - cpe56-144-UVA11352
---

# 集合映對（`map`/`set`）與堆疊佇列（`string` 堆疊 / `queue` / BFS）

## 一句話理解
CPE 56 的容器核心就這五招：**`map` 分組記帳＋2D 防出界網格、`set` 去重查集、`string` 直接當堆疊配括號、`queue` 做發牌輪轉與 BFS 最短路、`priority_queue` 做排程最小堆積**！

---

## 6 個必背容器用法（完全對齊新版 56 題）

1. **`map<string, set<string>>` 排序指紋分組（`cpe56131`）**
   ```cpp
   id = s;
   sort(id.begin(), id.end());      // 重組字排序後擁有相同指紋 id
   m[id].insert(s);                 // set 自動去重＋按字典序排好！
   for (auto &w : m[id]) cout << w << endl;
   if (m[id].size() == 0) cout << "NOT A VALID WORD" << endl;
   ```
2. **`map<int, map<int, char>>` 2D 防出界網格（`cpe56071`、`cpe56144`）**
   - 直接用兩層 `map` 存二維棋盤，讀取鄰居 `m[r + dr][c + dc]` 時**就算超界也不會當機（RE）**，自動回傳預設值 `'\0'`，少寫大量邊界 `if`！
3. **`set<int>` 查重、集合比較與等差反查（`cpe56132`、`cpe56133`、`cpe56134`）**
   - `cpe56132`：用 `map<char, int> m` 統計後，把所有次數塞進 `set<int> all`，只要 `m.size() > 1 && m.size() == all.size()` 就是 Cool Word！
   - `cpe56133`：兩個 `set<int> a, b` 用 `count(x)` 檢查 `ainb`、`bina` 與交集個數 `cap`。
   - `cpe56134`：把走過的數陸續塞進 `set<int> a`，檢查第三項 `w = 2 * u - v` 是否還沒出現（`a.count(w) == 0`）。
4. **用 `string` 當堆疊配對括號（`cpe56143` Parentheses Balance）**
   - `p.push_back(c)` 壓入、`p.back()` 看頂端、`p.pop_back()` 彈出；遇右括號先查 `p.size() == 0`，結束確認 `p.size() == 0`！
5. **`queue<int>` 發牌輪轉模擬（`cpe56141` Throwing cards away I）**
   - 丟第一張：`int t = Q.front(); Q.pop();`，接著把下一張移去隊尾：`t = Q.front(); Q.pop(); Q.push(t);`。
6. **`queue<RCL>` 二維八方位 BFS 最短路（`cpe56144` Crazy King）**
   ```cpp
   struct RCL { int r, c, L; };
   queue<RCL> Q;
   Q.push({ar, ac, 0});
   while (Q.size()) {
       RCL u = Q.front(); Q.pop();
       for (auto &d : kds) {
           int nr = u.r + d[0], nc = u.c + d[1];
           if (a[nr][nc] == 'B') { /* 找到終點，步數為 u.L + 1 */ }
           if (a[nr][nc] == '.') { a[nr][nc] = 'X'; Q.push({nr, nc, u.L + 1}); }
       }
   }
   ```

---

## 相關題目
* [cpe56071 / UVa 10189 — Minesweeper（2D `map` 踩地雷免界內檢查）](../problems/cpe56-071-UVA10189.md)
* [cpe56084 / UVa 10258 — Contest Scoreboard（巢狀 `map` 計分板）](../problems/cpe56-084-UVA10258.md)
* [cpe56093 / UVa 1225 — Digit Counting（前綴和計數表）](../problems/cpe56-093-UVA1225.md)
* [cpe56131 / UVa 642 — Word Amalgamation（`map<string, set<string>>` 分組）](../problems/cpe56-131-UVA642.md)
* [cpe56132 / UVa 12820 — Cool Word（`map` ＋ `set` 檢驗次數互異）](../problems/cpe56-132-UVA12820.md)
* [cpe56133 / UVa 496 — Simply Subsets（`set` 子集與交集判斷）](../problems/cpe56-133-UVA496.md)
* [cpe56134 / UVa 10730 — Antiarithmetic?（`set` 檢查等差數列）](../problems/cpe56-134-UVA10730.md)
* [cpe56141 / UVa 10935 — Throwing cards away I（`queue` 發牌模擬）](../problems/cpe56-141-UVA10935.md)
* [cpe56142 / UVa 13190 — Rockabye Tobby（`priority_queue` 最小堆積排程）](../problems/cpe56-142-UVA13190.md)
* [cpe56143 / UVa 673 — Parentheses Balance（`string` 堆疊括號配對）](../problems/cpe56-143-UVA673.md)
* [cpe56144 / UVa 11352 — Crazy King（2D `map` ＋ `queue` 8 方位 BFS）](../problems/cpe56-144-UVA11352.md)

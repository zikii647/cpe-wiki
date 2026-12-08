---
title: 集合映對（set/map/索引表）與堆疊佇列（stack/queue/BFS）
tags: [C++, set, map, stack, queue, BFS]
related_problems:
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

# 集合映對（`set`/`map`）與堆疊佇列（`stack`/`queue`/BFS）

## 一句話理解
CPE 56 後段主題 `13 集合映對` 與 `14 堆疊佇列` 專考 STL 四寶：**`set` 查重／交集、`map` 分組記帳、`stack` 配對括號、`queue` 做輪轉模擬與 BFS 最短路徑**！

---

## 6 個必背容器用法

1. **`map<string, vector<string>>` 字母排序指紋分組（`cpe56131`）**
   ```cpp
   string key = w;
   sort(key.begin(), key.end()); // 重組字排序後擁有相同 key
   mp[key].push_back(w);
   if (mp.count(key) == 0) cout << "NOT A VALID WORD" << endl; // 先用 count 檢查防自動插鍵
   ```
2. **`set<int>` 檢查次數互異與集合關係（`cpe56132`、`cpe56133`）**
   - `cpe56132`：統計 `cnt[26]` 後把非零次數放進 `set<int> freq`，遇 `freq.count(cnt[i])` 即重複失敗。
   - `cpe56133`：兩個 `set<int> a, b` 數交集 `inter`，5 種關係一眼分明。
3. **`pos[a[i]] = i` 值反查索引陣列（`cpe56134` Antiarithmetic）**
   - 把第三項 `nxt = 2 * a[j] - a[i]` 的三層搜尋直接縮減為 O(1) 檢查 `pos[nxt] > j`。
4. **`stack<char>` 括號匹配＋`!st.empty()` 防護（`cpe56143` Parentheses Balance）**
   - 遇到右括號前一定要先檢查 `!st.empty()` 再看 `st.top()`，迴圈結束後也要檢查 `st.empty()`。
5. **`queue<int>` 發牌輪轉模擬（`cpe56141` Throwing cards away I）**
   - 丟第一張並把第二張移到隊尾：`q.pop(); q.push(q.front()); q.pop();`。
6. **`queue<pair<int, int>>` 二維八方位 BFS 最短路（`cpe56144` Crazy King）**
   ```cpp
   vector<vector<int>> dist(m, vector<int>(n, -1));
   queue<pair<int, int>> q;
   dist[sr][sc] = 0;
   q.push({sr, sc});
   while (!q.empty()) {
       auto cur = q.front(); q.pop();
       int r = cur.first, c = cur.second;
       for (int d = 0; d < 8; d++) {
           int nr = r + dx[d], nc = c + dy[d];
           if (nr >= 0 && nr < m && nc >= 0 && nc < n && !bad[nr][nc] && dist[nr][nc] == -1) {
               dist[nr][nc] = dist[r][c] + 1;
               q.push({nr, nc});
           }
       }
   }
   ```

---

## 相關題目
* [cpe56093 / UVa 1225 — Digit Counting（`cnt[10]` 數字計數）](../problems/cpe56-093-UVA1225.md)
* [cpe56131 / UVa 642 — Word Amalgamation（`map` 分組重組字）](../problems/cpe56-131-UVA642.md)
* [cpe56132 / UVa 12820 — Cool Word（`set` 檢驗出現次數互異）](../problems/cpe56-132-UVA12820.md)
* [cpe56133 / UVa 496 — Simply Subsets（`set` 交集判斷子集）](../problems/cpe56-133-UVA496.md)
* [cpe56134 / UVa 10730 — Antiarithmetic?（`pos[]` 反查位置）](../problems/cpe56-134-UVA10730.md)
* [cpe56141 / UVa 10935 — Throwing cards away I（`queue` 模擬）](../problems/cpe56-141-UVA10935.md)
* [cpe56142 / UVa 13190 — Rockabye Tobby（`priority_queue` 排程）](../problems/cpe56-142-UVA13190.md)
* [cpe56143 / UVa 673 — Parentheses Balance（`stack` 括號配對）](../problems/cpe56-143-UVA673.md)
* [cpe56144 / UVa 11352 — Crazy King（`queue` 8 方位 BFS）](../problems/cpe56-144-UVA11352.md)

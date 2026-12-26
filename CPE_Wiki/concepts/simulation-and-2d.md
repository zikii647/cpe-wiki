---
title: 二維寫真、規則模擬與螺旋排數（2D map / 方向 / 畫布）
tags: [C++, 2D陣列, 2D-map, 方向陣列, 模擬, 螺旋定位]
related_problems:
  - cpe56-071-UVA10189
  - cpe56-072-UVA10010
  - cpe56-073-UVA706
  - cpe56-074-UVA10800
  - cpe56-082-UVA10409
  - cpe56-103-UVA10161
  - cpe56-104-UVA10920
  - cpe56-144-UVA11352
---

# 二維寫真、規則模擬與螺旋排數

## 一句話理解
二維棋盤與模擬兩大神技：**用 `map<int, map<int, char>>` 存網格天然防越界**、**ASCII 畫布用 `pop_back()` 砍乾淨尾端空白**；螺旋棋盤直接算正方形外層公式 O(1) 定位！

---

## 6 個高頻模擬積木（對齊新版 56 題）

1. **2D 防出界網格與八方位方向陣列（`cpe56071` 踩地雷、`cpe56072` 單字搜尋、`cpe56144` Crazy King）**
   ```cpp
   // 寫法 A：map<int, map<int, char>> 免寫邊界判斷（cpe56071、cpe56144）
   map<int, map<int, char>> a;
   // 查 a[r + dr][c + dc] 就算超出 [0, R) 也不會 RE，會安全回傳 '\0'

   // 寫法 B：二維方向表配 range-for（cpe56144）
   int kds[8][2] = {{-1,-1},{-1,0},{-1,1},{0,1},{1,1},{1,0},{1,-1},{0,-1}};
   for (auto &d : kds) { int nr = r + d[0], nc = c + d[1]; /* ... */ }
   ```
2. **七段顯示器 5 列字模 ＋ `string(n, ch)` 拉伸（`cpe56073` LC-Display）**
   - 直接把 `0~9` 畫成 5 列固定寬度為 3 的 `vector<string> cs`，水平列重複印 1 次、垂直列重複印 `n` 次，每格印 `cs[p][3*k] + string(n, cs[p][3*k+1]) + cs[p][3*k+2]`，程式碼短一半！
3. **ASCII 折線畫布與砍尾端空白（`cpe56074` Not That Kind of Graph）**
   - 先掃一次算出高度範圍 `[m, M]`，用 `string(len, ' ')` 組好每欄再轉置成列，最後用 `while (!line.empty() && line.back() == ' ') line.pop_back();` 清乾淨右端空白。
4. **骰子六面變數備份模擬（`cpe56082` Die Game）**
   - 用變數記六面 `t, n, w, e, s, d` 並以暫存 `b` 交換，每組測資從 `(1, 2, 3, 4, 5, 6)` 開始模擬。
5. **螞蟻螺旋棋盤 L 型外層定位（`cpe56103` Ant on a Chessboard）**
   - 算層數 `k` 與轉角偏移，再依奇偶層決定是否 `swap(r, c)`。
6. **Spiral Tap 奇數外框 O(1) 定位（`cpe56104` Spiral Tap）**
   - 找最小奇數邊長 `L` 使 `L * L >= n`，從該層右上角順著四條邊倒推座標，全程開 `typedef long long ll;` 防溢位。

---

## 相關題目
* [cpe56071 / UVa 10189 — Minesweeper](../problems/cpe56-071-UVA10189.md)
* [cpe56072 / UVa 10010 — Where's Waldorf?](../problems/cpe56-072-UVA10010.md)
* [cpe56073 / UVa 706 — LC-Display](../problems/cpe56-073-UVA706.md)
* [cpe56074 / UVa 10800 — Not That Kind of Graph](../problems/cpe56-074-UVA10800.md)
* [cpe56082 / UVa 10409 — Die Game](../problems/cpe56-082-UVA10409.md)
* [cpe56103 / UVa 10161 — Ant on a Chessboard](../problems/cpe56-103-UVA10161.md)
* [cpe56104 / UVa 10920 — Spiral Tap](../problems/cpe56-104-UVA10920.md)
* [cpe56144 / UVa 11352 — Crazy King](../problems/cpe56-144-UVA11352.md)

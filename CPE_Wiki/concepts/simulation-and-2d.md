---
title: 二維寫真、規則模擬與螺旋排數（網格 / 方向 / 畫布）
tags: [C++, 2D陣列, 方向陣列, 模擬, 螺旋定位]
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
二維圖形與棋盤模擬兩大鐵則：**先寫界內檢查才讀陣列**、**輸出畫布若規定不能留尾端空白就用 `pop_back()` 修剪乾淨**；螺旋棋盤找正方形邊長外框 O(1) 倒推！

---

## 6 個高頻模擬積木

1. **安全邊界檢查與八方位掃描（`cpe56071` 踩地雷、`cpe56072` 單字搜尋、`cpe56144` Crazy King）**
   ```cpp
   // 邊界條件一定要寫在 g[x][y] 前面防 RE
   if (x >= 0 && x < n && y >= 0 && y < m && g[x][y] == '*') cnt++;
   ```
   - 方向陣列：`dx[8] = {-1,-1,-1,0,0,1,1,1}`、`dy[8] = {-1,0,1,-1,1,-1,0,1}`。
2. **七段顯示器字模矩陣（`cpe56073` LC-Display）**
   - 用 `int seg[10][7]` 記錄上／左上／右上／中／左下／右下／下開關，按倍率 `s` 畫出 `2s + 3` 列、每列以 1 個空白隔開相鄰數字。
3. **ASCII 折線畫布與砍尾端空白（`cpe56074` Not That Kind of Graph）**
   - 第一遍記錄每欄相對高度與符號，找 `minY..maxY` 開二維畫布；從最上列往下印並用 `while (!line.empty() && line.back() == ' ') line.pop_back();` 清乾淨右端空白。
4. **骰子三面狀態備份模擬（`cpe56082` Die Game）**
   - 只記頂 `t`、北 `n`、西 `w`（對面永遠為 `7 - x`），翻滾前先寫 `int old_t = t;`，每組測資重置 `(1, 2, 3)`。
5. **螞蟻螺旋棋盤 L 型外層定位（`cpe56103` Ant on a Chessboard）**
   - `long long k = sqrt(n); while (k * k < n) k++;` 找出第 `k` 層，相對於轉角 `mid = k * k - k + 1` 偏移，偶數層 `swap(a, b)`。
6. **Spiral Tap 外框右上角倒退法（`cpe56104` Spiral Tap）**
   - 每層奇數正方形邊長 `m`（`m % 2 == 1`），最大值 `m * m` 固定停在該層右上角，順著 **下 → 左 → 上 → 右** 四條邊往回退 `m * m - p` 步。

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

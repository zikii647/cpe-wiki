---
title: 2D 網格、方向陣列與步步模擬
tags: [C++, 2D陣列, 模擬, 邊界檢查, 方向陣列]
related_problems:
  - 09-YKL08-UVA100
  - 25-YKL24-UVA10189
  - 36-YKL35-UVA11349
  - 40-YKL39-UVA10409
  - 41-YKL40-UVA10908
  - 43-YKL42-UVA490
  - 46-YKL45-UVA118
---

# 2D 網格、方向陣列與步步模擬

## 一句話理解
遇到地圖、棋盤、矩陣題，用 `vector<string> g(n)` 或二維陣列存下來，移動時**一定要先檢查有沒有走出邊界**！

---

## 4 個必備積木

1. **區間端點可能倒著給（`min / max` 防呆，保留原輸出順序，`YKL08 / UVa 100`）**
   ```cpp
   int lo = min(i, j), hi = max(i, j); // 迴圈跑 lo ~ hi，但最後印的仍是原本的 i 和 j！
   ```
2. **安全邊界檢查（防止程式當機 RE）**
   - 口訣：**「先確定沒跌出地圖，才能看是不是地雷」**（邊界條件必寫在 `g[x][y]` 前面）。
   ```cpp
   if (x >= 0 && x < n && y >= 0 && y < m && g[x][y] == '*') {
       // 在地圖範圍內才去讀 g[x][y]！
   }
   ```
3. **周圍 8 格掃描（踩地雷 `YKL24 / UVa 10189` 超短寫法）**
   - 口訣：**「外層一格一格走，內層九宮格轉圈」**（`vector<string> g(n)` 像 Excel 表格，`g[i][j]` 就是第 `i` 排第 `j` 格）。
   ```cpp
   for (int dx = -1; dx <= 1; dx++)
       for (int dy = -1; dy <= 1; dy++) {
           int x = i + dx, y = j + dy;
           if (x >= 0 && x < n && y >= 0 && y < m && g[x][y] == '*')
               cnt++;
       }
   ```
4. **2D 中心對稱壓平為 1D 頭尾比對（對稱矩陣 `YKL35 / UVa 11349`）**
   - 把 `N × N` 矩陣拉直成一維 `vector<long long> a(total)`（`total = n * n`），旋轉 180 度中心對稱就等價於頭尾相等 `a[i] == a[total - 1 - i]`！
   - 須跑完整個 `0 ~ total - 1` 才能檢查到奇數矩陣正中央是否為負數。
   - 口訣：**「讀 `N =` 用兩個 char 吃掉符號；二維拉直頭尾比，全數查負開 `long long`。」**
   ```cpp
   bool ok = true;
   for (int i = 0; i < total; i++) {
       if (a[i] < 0 || a[i] != a[total - 1 - i]) ok = false;
   }
   ```

> **考場策略**：四層迴圈容易腦袋打結，考場先挑短題穩拿 2 題，2D 模擬長題留後面拼！

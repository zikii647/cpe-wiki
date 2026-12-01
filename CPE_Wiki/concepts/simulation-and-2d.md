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

## 3 個必備積木

1. **區間端點可能倒著給（`min / max` 防呆，保留原輸出順序，`YKL08 / UVa 100`）**
   ```cpp
   int lo = min(i, j), hi = max(i, j); // 迴圈跑 lo ~ hi，但最後印的仍是原本的 i 和 j！
   ```
2. **安全邊界檢查（防止程式當機 RE）**
   ```cpp
   if (nr >= 0 && nr < R && nc >= 0 && nc < C) {
       // 在地圖範圍內才去讀 g[nr][nc]！
   }
   ```
3. **周圍 8 格掃描（踩地雷 `UVa 10189` 超短寫法）**
   ```cpp
   for (int dr = -1; dr <= 1; dr++)
       for (int dc = -1; dc <= 1; dc++) {
           int nr = r + dr, nc = c + dc;
           if (nr >= 0 && nr < n && nc >= 0 && nc < m && g[nr][nc] == '*')
               cnt++;
       }
   ```

> **考場策略**：這類題目實作字數稍長，考場優先先拿下 P1 數學／統計保底題，有餘力再來寫 2D 模擬！

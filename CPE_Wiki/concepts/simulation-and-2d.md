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

## 8 個必備積木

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
5. **骰子三面狀態模擬（`YKL39 / UVa 10409`）**
   - 骰子對面相加為 `7`，只需記錄「上 `t`、北 `n`、西 `w`」三面（每組測資開頭重置 `t = 1, n = 2, w = 3`）；翻滾前**必先存 `int old_t = t;`** 防覆蓋。
   - 口訣：**「只記上北西、對面用 7 減；往哪滾就把對面翻上來、頂部倒過去，記得先存 `old_t`、每組重置！」**（考場忘記方向直接拿橡皮擦實物推導最穩）
   ```cpp
   int old_t = t;
   if (cmd == "north") { t = 7 - n; n = old_t; }
   else if (cmd == "south") { t = n; n = 7 - old_t; }
   else if (cmd == "west") { t = 7 - w; w = old_t; }
   else { t = w; w = 7 - old_t; }
   ```
6. **2D 地圖由中心向外擴圈（`YKL40 / UVa 10908`）**
   - 三層迴圈拆成「**擴半徑 → 查叛徒 → 算邊長**」三步驟：以 0-indexed 中心 `(r, c)` 往外擴半徑 `k`，四邊界 `r - k >= 0 && r + k < M && c - k >= 0 && c + k < N` 先擋住，圈內用 `bool ok = true;` 抓不同字元即 `break`，過關就升級 `ans = 2 * k + 1`。
   - 口訣：**「先印 M N Q！半徑 `k` 由小到大往外擴，四邊不撞牆、圈內沒叛徒就升級 `2*k + 1`。」**
7. **順時針方向表 ＋ 伸腳試探 ＋ 氣味表（機器人模擬 `YKL45 / UVa 118`）**
   - 用 `string dirs = "NESW";` 搭配 `dx[4] = {0, 1, 0, -1}`、`dy[4] = {1, 0, -1, 0}`（直角座標系：北 `y+1`、南 `y-1`），用 `dirs.find(ch)` 取得初始方向編號 `0～3`。
   - 轉向口訣：**右轉 `(d + 1) % 4`、左轉 `(d + 3) % 4`**（絕不寫 `(d - 1) % 4`，負數取餘數變 `-1` 會爆掉）。
   - 前進時先「伸腳試探」`nx = x + dx[d], ny = y + dy[d]`，確認沒出界才真的更新 `x = nx; y = ny;`；出界時氣味 `bool scent[55][55] = {};` 記在掉落前的最後一格 `scent[x][y]`（不是 `(nx, ny)`），且掉落時的 `break;` 只跳出內層指令 `for` 迴圈，不會跳出外層 `while`。
   ```cpp
   int nx = x + dx[d], ny = y + dy[d];
   if (nx < 0 || ny < 0 || nx > maxX || ny > maxY) {
       if (!scent[x][y]) { scent[x][y] = true; lost = true; break; }
   } else { x = nx; y = ny; } // 注意 else 要跟外層出界 if 對齊！
   ```
8. **2D 字元順時針旋轉 90 度（`YKL42 / UVa 490`）**
   - 用 `vector<string> lines` 搭配 `while (getline(cin, s))` 連空白整行讀入並記錄最長長度 `maxLen`。
   - 外層 `c` 跑字元位置 `0` → `maxLen - 1`，內層 `r` 倒數句子 `(int)lines.size() - 1` → `0`，有字印 `lines[r][c]`，短句補 `' '` 對齊。
   - 口訣：**「看輸出由上往下念（最右直行＝第 1 句）；外層 `c` 管字數、內層 `r` 倒著數；沒 `[r]` 算幾句，有 `[r]` 算幾個字！」**
   ```cpp
   for (int c = 0; c < maxLen; c++) {
       for (int r = (int)lines.size() - 1; r >= 0; r--) {
           if (c < (int)lines[r].size()) cout << lines[r][c];
           else cout << ' ';
       }
       cout << endl;
   }
   ```

> **考場策略**：四層迴圈容易腦袋打結，考場先挑短題穩拿 2 題，2D 模擬長題留後面拼！

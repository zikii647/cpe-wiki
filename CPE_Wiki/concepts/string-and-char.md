---
title: 字串字元處理與日期時間模擬（istringstream / getline / 日曆推算）
tags: [C++, string, istringstream, 字元處理, 日期時間, 閏年]
related_problems:
  - cpe56-011-UVA272
  - cpe56-012-UVA11356
  - cpe56-013-UVA1586
  - cpe56-021-UVA12289
  - cpe56-022-UVA11541
  - cpe56-023-UVA11576
  - cpe56-024-UVA10921
  - cpe56-031-UVA11650
  - cpe56-032-UVA11947
  - cpe56-033-UVA11219
  - cpe56-034-UVA11309
  - cpe56-072-UVA10010
  - cpe56-083-UVA11743
  - cpe56-143-UVA673
---

# 字串字元處理與日期時間模擬

## 一句話理解
CPE 56 前 3 類（輸入格式、字串字元、日期時間）最省力的秘訣：**字串裡夾數字直接丟給 `istringstream`**、**日期用月天數函式逐月扣減**、**空行輸入必先用 `getline` 吃換行**！

---

## 一、字串字元 5 個高頻技巧（對齊新版 56 題）

1. **`istringstream` 拆「字母＋多位數字」（`cpe56013` 分子式、`cpe56022` 壓縮解碼）**
   ```cpp
   // cpe56022：字母與數字必然成對，一行搞定！
   istringstream sin(s);
   char c; int n;
   while (sin >> c >> n) ans += string(n, c);

   // cpe56013：數字可省略時，用 isdigit(sin.peek()) 偷看下一格是不是數字
   while (sin >> c) {
       int n = 1;
       if (isdigit(sin.peek())) sin >> n;
   }
   ```
2. **一維查表字串取代繁瑣 `if-else`（`cpe56024` 電話按鍵）**
   ```cpp
   string from = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
   string to   = "22233344455566677778889999";
   for (auto &c : s) {
       size_t p = from.find(c);
       if (p != string::npos) c = to[p];
   }
   ```
3. **重疊字首字尾比對（`cpe56023` 跑馬燈）**
   - 由最大重疊往下檢查：`if (prev.substr(k - ov) == cur.substr(0, ov)) break;`。
4. **忽略大小寫統一先轉小寫（`cpe56072` 單字搜尋、`cpe56114` 排列）**
   - `for (auto &c : s) c = tolower(c);`
5. **`cin >> T;` 後接 `getline` 必先吃掉換行（`cpe56084`、`cpe56123`、`cpe56143`）**
   - `cin >> T;` 之後先多寫一次 **`getline(cin, s);`** 吞掉殘留換行，才能接到允許為空的測資行。

---

## 二、日期與時間模擬萬用積木（主題 `03 日期時間`）

1. **月天數函式 `mds(y, m)` ＋ 逐月進位（`cpe56012`、`cpe56032`）**
   ```cpp
   int mds(int y, int m) {
       int leap = (y % 4 == 0) - (y % 100 == 0) + (y % 400 == 0);
       if (m == 2) return 28 + leap;
       int ds[] = {0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
       return ds[m];
   }
   d += K;
   while (d > mds(y, m)) {
       d -= mds(y, m++);
       if (m > 12) m = 1, y++;
   }
   ```
2. **用 `char c` 吃分隔符號、用 `getline(cin, s, '-')` 拆月份（`cpe56012`、`031`、`033`、`034`）**
   - 讀 `DD/MM/YYYY`：`cin >> d >> c >> m >> c >> y;`
   - 讀 `HH:MM`：`cin >> h >> c >> m;`
   - 讀 `YYYY-Month-DD`：`cin >> y >> c; getline(cin, s, '-'); cin >> d;`
3. **12 小時鐘轉總分鐘求對稱 ＋ `printf %02d` 補零（`cpe56031` Mirror Clock）**
   ```cpp
   int tot = (720 - (h % 12) * 60 - m) % 720;
   int nh = tot / 60, nm = tot % 60;
   if (nh == 0) nh = 12;
   printf("%02d:%02d\n", nh, nm);
   ```
4. **整數 `h * 100 + m` 自動去前導零判迴文（`cpe56034` Counting Chaos）**
   - 每次加 1 分鐘並對 `1440` 取餘，反轉數字比對是否等於自己，最後 `printf("%02d:%02d\n", h, m)`。

---

## 相關題目
* [cpe56012 / UVa 11356 — Dates（`getline(cin, s, '-')` ＋ `mds` 進位）](../problems/cpe56-012-UVA11356.md)
* [cpe56013 / UVa 1586 — Molar mass（`istringstream` ＋ `sin.peek()` ＋ `printf %.3lf`）](../problems/cpe56-013-UVA1586.md)
* [cpe56022 / UVa 11541 — Decoding（`istringstream` ＋ `string(n, c)`）](../problems/cpe56-022-UVA11541.md)
* [cpe56023 / UVa 11576 — Scrolling Sign（`substr` 最大重疊）](../problems/cpe56-023-UVA11576.md)
* [cpe56024 / UVa 10921 — Find The Telephone（`A-Z` 查表字串）](../problems/cpe56-024-UVA10921.md)
* [cpe56031 / UVa 11650 — Mirror Clock（720 分鐘對稱 ＋ `printf %02d`）](../problems/cpe56-031-UVA11650.md)
* [cpe56032 / UVa 11947 — Cancer or Scorpio（加 280 天 ＋ 星座區間）](../problems/cpe56-032-UVA11947.md)
* [cpe56033 / UVa 11219 — How old are you?（年齡計算與邊界）](../problems/cpe56-033-UVA11219.md)
* [cpe56034 / UVa 11309 — COUNTING CHAOS（時間推進與迴文）](../problems/cpe56-034-UVA11309.md)

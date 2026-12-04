---
title: 陣列標記、頻率統計與 map 記帳本
tags: [C++, array, vector, map, 頻率統計, 計數]
related_problems:
  - 11-YKL10-UVA12019
  - 16-YKL15-UVA10252
  - 19-YKL18-UVA10038
  - 20-YKL19-UVA11063
  - 21-YKL20-UVA10050
  - 24-YKL23-UVA10062
  - 33-YKL32-UVA10008
  - 44-YKL43-UVA10420
  - 45-YKL44-UVA10226
  - 47-YKL46-UVA10415
---

# 陣列標記、頻率統計與 `map` 記帳本

## 一句話理解
要「統計每個字母／國家／數字出現幾次」或「標記某一天有沒有發生事件」，就把**陣列或 `map` 當成記帳本**！

---

## 7 種記帳本與查表用法

1. **統計字母出現次數＋免 `sort` 倒數掃描（26 格陣列，`YKL15`、`YKL32`）**
   ```cpp
   int cnt[26] = {0}, maxCnt = 0;  // 26 格全部自動歸零
   for (char c : line) {
       if (isalpha(c)) {
           int idx = toupper(c) - 'A';
           cnt[idx]++;
           maxCnt = max(maxCnt, cnt[idx]);
       }
   }
   // 外層次數由大到小（到 1 就停自動略過 0 次）、內層字母 A->Z，免寫 sort！
   for (int f = maxCnt; f >= 1; f--)
       for (int i = 0; i < 26; i++)
           if (cnt[i] == f) cout << char('A' + i) << " " << f << endl;
   ```
2. **ASCII 128 格計數＋雙層迴圈免 `sort`（`YKL23 / UVa 10062`）**
   - 口訣：**「`char` 自帶 ASCII 座號，進陣列直接查號加一」**；加 `c >= 32 && c < 128` 擋 `\r` 又防越界。
   ```cpp
   int cnt[128] = {0};
   for (char c : s) {
       if (c >= 32 && c < 128) cnt[c]++;
   }
   // 外層次數小到大、內層 ASCII 大到小，直接取代自訂 sort
   for (int f = 1; f <= (int)s.size(); f++)
       for (int i = 127; i >= 32; i--)
           if (cnt[i] == f) cout << i << " " << f << endl;
   ```
3. **標記事件有沒有發生（例如罷工天數 `YKL20 / UVa 10050`）**
   ```cpp
   vector<bool> mark(N + 1, false); // 第 1~N 天預設都沒事
   mark[day] = true;                // 當天發生事件就打勾
   ```
4. **查表陣列＋取餘數（例如月份天數、星期幾 `YKL10 / UVa 12019`）**
   ```cpp
   int days[] = {0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
   string week[] = {"Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"};
   cout << week[total % 7] << endl; // 用範例反推餘數 0 對應星期幾
   ```
5. **不重複點名簿查重（`set<int>`，`YKL19 / UVa 11063`）**
   ```cpp
   set<int> seen;
   if (seen.count(sum)) ok = false; // 出現過就違規
   seen.insert(sum);                // 登記進點名簿
   ```
6. **統計字串並自動照字母排序（`map<string, int>`，`YKL43`、`YKL44`）**
   - 口訣：**「`for (auto &p : mp)` ＝ 不影印整頁、直接從第一頁翻到最後一頁 `mp` 帳本，左邊標籤 `p.first`、右邊數字 `p.second`。」**
   - 算百分比時記得前面放 `100.0` 防整數除法（`YKL44`）：`fixed << setprecision(4) << 100.0 * p.second / total`；多組測資把 `map` 宣告在迴圈內即可自動歸零。
   ```cpp
   map<string, int> mp;
   mp[name]++;                      // 自動從 0 開始累加，且按字母 A->Z 排好
   for (auto &p : mp) {
       cout << p.first << " " << p.second << endl;
   }
   ```
7. **`map<char, vector<int>>` 指法字典 ＋ 前後狀態對比 `cur[] / pre[]`（`YKL46 / UVa 10415`）**
   - 左邊放字元鍵、右邊放對應編號清單，一次建表重複查詢（注意大括號內 `'鍵'` 與 `{值}` 中間必有半形逗號 `,`）。
   - 用 `cur[11]` 與 `pre[11]` 對比前後狀態：只有「這一音要按、上一音沒按」（`cur[i] == 1 && pre[i] == 0`）才 `cnt[i]++`，最後 `pre[i] = cur[i]` 交棒；輸出用 `if (i > 1) cout << " ";` 控制行尾無空白。
   ```cpp
   map<char, vector<int>> mp = {{'c', {2,3,4,7,8,9,10}}, {'C', {3}}};
   int cnt[11] = {}, pre[11] = {};
   for (char c : s) {
       int cur[11] = {};
       for (int f : mp[c]) cur[f] = 1;
       for (int i = 1; i <= 10; i++) {
           if (cur[i] == 1 && pre[i] == 0) cnt[i]++;
           pre[i] = cur[i];
       }
   }
   ```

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

## 5 種記帳本與查表用法

1. **統計字母出現次數（26 格陣列，`YKL15`、`YKL32`）**
   ```cpp
   int cnt[26] = {};               // 26 格全部自動歸零
   for (char c : s) {
       if (isalpha(c)) cnt[toupper(c) - 'A']++;
   }
   ```
2. **標記事件有沒有發生（例如罷工天數 `YKL20 / UVa 10050`）**
   ```cpp
   vector<bool> mark(N + 1, false); // 第 1~N 天預設都沒事
   mark[day] = true;                // 當天發生事件就打勾
   ```
3. **查表陣列＋取餘數（例如月份天數、星期幾 `YKL10 / UVa 12019`）**
   ```cpp
   int days[] = {0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
   string week[] = {"Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"};
   cout << week[total % 7] << endl; // 用範例反推餘數 0 對應星期幾
   ```
4. **不重複點名簿查重（`set<int>`，`YKL19 / UVa 11063`）**
   ```cpp
   set<int> seen;
   if (seen.count(sum)) ok = false; // 出現過就違規
   seen.insert(sum);                // 登記進點名簿
   ```
5. **統計字串並自動照字母排序（`map<string, int>`，`YKL43`、`YKL44`）**
   ```cpp
   map<string, int> mp;
   mp[name]++;                      // 自動從 0 開始累加
   for (auto &p : mp) {
       cout << p.first << " " << p.second << endl;
   }
   ```

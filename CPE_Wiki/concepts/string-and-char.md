---
title: 字串讀取與字元處理（getline / 大小寫 / 查表）
tags: [C++, string, getline, cin.ignore, 字元處理]
related_problems:
  - 14-YKL13-UVA10929
  - 15-YKL14-UVA10222
  - 16-YKL15-UVA10252
  - 17-YKL16-UVA272
  - 22-YKL21-UVA10922
  - 31-YKL30-UVA10193
  - 32-YKL31-UVA10268
  - 33-YKL32-UVA10008
  - 43-YKL42-UVA490
  - 44-YKL43-UVA10420
  - 45-YKL44-UVA10226
  - 47-YKL46-UVA10415
  - 49-YKL48-UVA10093
---

# 字串讀取與字元處理（`getline` / 大小寫 / 查表）

## 一句話理解
把字串 `string s` 想像成一個**「智慧鉛筆盒」**，寫 `s.某某()` 中間的點 `.` 就是叫它幫你做事；只要題目要讀**包含空白的整行句子**，就改用 `getline(cin, s)`！

### 新手必懂 3 個名詞白話翻譯
* **`s.size()`**：拿尺量長度（請問 `s` 裡面有幾個字？格子編號是 `0` 到 `s.size() - 1`）。
* **`getline(cin, s)`**：第 1 格 `cin`（從輸入讀）、第 2 格 `s`（整行存進 `s`），連空白鍵一起吃進去！
* **`key.find(c)`**：對 `key` 按 `Ctrl + F` 找字元 `c` 排在第幾格（找不到存成 `int` 會變 `-1`）。

---

## 4 個必背招式

1. **讀整行字串（`cin >>` 後面接 `getline` 必加小掃把 `cin.ignore(1000, '\n')`）**
   - 口訣：**「`cin >>` 後面要接 `getline`，中間一定要用小掃把 `cin.ignore(1000, '\n')` 把 `\n` 掃掉；連續 `getline` 千萬別加，會吃掉首字母！」**
   ```cpp
   int n;
   cin >> n;
   cin.ignore(1000, '\n'); // 把數字後面殘留空白與換行一口氣掃乾淨！（YKL32）
   string s;
   getline(cin, s);
   ```
   - **只取第一個單字、整行尾巴丟掉（`YKL43`）**：迴圈以 `cin >> country` 開頭時會自動跳過換行，接 `getline(cin, rest)` 吞掉剩餘人名，**不需要** `cin.ignore`。
   - **多組測資以空行分隔（`YKL44`）**：`cin >> t;` 後連做兩次 `getline(cin, s);` 吃掉 `t` 後換行與第一組前空行，再用 `while (getline(cin, s) && s != "")` 讀到空行結束。
   - **讀取未知個數的整行數字（`YKL31 / UVa 10268`）**：`cin.ignore(1000, '\n');` ➔ `getline(cin, line);` ➔ `stringstream ss(line);` ➔ `while (ss >> c)`。口訣：**「先拿濕紙巾擦掉換行，再整行吞進來，最後用 `stringstream` 吐詞機一個個吐出數字。」**
2. **逐字元讀取保留原本排版＋開關切換（`YKL16 / UVa 272`）**
   ```cpp
   char c;
   bool first = true;     // 注意：瘋狂程設絕不可用 open 當變數名！
   while (cin.get(c)) {
       if (c == '"') {
           if (first) cout << "``";
           else cout << "''";
           first = !first;
       } else {
           cout << c;
       }
   }
   ```
3. **字元轉數字／大小寫統一**
   ```cpp
   int d = c - '0';       // 字元 '7' 變成數字 7
   c = tolower(c);        // 大寫統一變小寫（轉大寫用 toupper(c)）
   if (isalpha(c)) { ... }// 檢查 c 是不是英文字母
   ```
4. **查表替換（例如鍵盤解碼 `YKL14 / UVa 10222`）**
   ```cpp
   string key = "`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./";
   int pos = key.find(tolower(c));
   if (pos != -1) cout << key[pos - 2];
   ```

---

## 地雷口訣
* 數字超過 18 位（如 1000 位數判 11 或 9 的倍數）➔ `long long` 裝不下，改用 **`string` 讀進來逐字算**！
* `while (getline(cin, s))` 可以一直讀整行到檔案結束（EOF）。

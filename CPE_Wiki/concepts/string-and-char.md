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

1. **讀整行字串（`cin >>` 後面接 `getline` 必加 `cin.ignore()`）**
   ```cpp
   int n;
   cin >> n;
   cin.ignore();          // 清掉數字後面殘留的換行符號！
   string s;
   getline(cin, s);
   ```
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

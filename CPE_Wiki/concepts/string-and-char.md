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
`cin >> s` 遇到空白就會停；只要題目要讀**包含空白的整行句子**，就要改用 `getline(cin, s)`！

---

## 3 個必背招式

1. **讀整行字串（`cin >>` 後面接 `getline` 必加 `cin.ignore()`）**
   ```cpp
   int n;
   cin >> n;
   cin.ignore();          // 清掉數字後面殘留的換行符號！
   string s;
   getline(cin, s);
   ```
2. **字元轉數字／大小寫統一**
   ```cpp
   int d = c - '0';       // 字元 '7' 變成數字 7
   c = tolower(c);        // 大寫統一變小寫（轉大寫用 toupper(c)）
   if (isalpha(c)) { ... }// 檢查 c 是不是英文字母
   ```
3. **查表替換（例如鍵盤解碼 `UVa 10222`）**
   ```cpp
   string key = "`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./";
   size_t pos = key.find(tolower(c));
   if (pos != string::npos) cout << key[pos - 2];
   ```

---

## 地雷口訣
* 數字超過 18 位（如 1000 位數判 11 或 9 的倍數）➔ `long long` 裝不下，改用 **`string` 讀進來逐字算**！
* `while (getline(cin, s))` 可以一直讀整行到檔案結束（EOF）。

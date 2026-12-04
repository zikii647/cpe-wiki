---
title: 進制轉換、拆位數、質數與 __gcd
tags: [C++, 進制轉換, 拆位數, 質數, __gcd, 數論]
related_problems:
  - 07-YKL06-UVA10190
  - 10-YKL09-UVA10931
  - 12-YKL11-UVA10035
  - 18-YKL17-UVA948
  - 28-YKL27-UVA11332
  - 29-YKL28-UVA10235
  - 30-YKL29-UVA11417
  - 31-YKL30-UVA10193
  - 35-YKL34-UVA10101
  - 42-YKL41-UVA10019
  - 48-YKL47-UVA11005
  - 49-YKL48-UVA10093
---

# 進制轉換、拆位數、質數與 `__gcd`

## 一句話理解
拆十進位就是 `% 10`、`/ 10`；換成任意 `base` 進位，只要把 `10` 換成 `base`（`% base`、`/ base`）就一模一樣！

---

## 11 塊超值數論積木

1. **拆數字各位數（十進位）＋反覆壓縮到個位數（`YKL27`）**
   ```cpp
   // 單次拆位
   while (n > 0) {
       int d = n % 10;   // 取最右邊一位
       n /= 10;          // 砍掉最右邊一位
   }

   // 反覆壓縮各位數總和，直到剩 1 位數
   while (n >= 10) {
       int sum = 0;
       while (n > 0) {
           sum += n % 10;
           n /= 10;
       }
       n = sum;
   }
   ```
2. **整數反轉（保留原值要用替身 `t = n`，如 `YKL28`）**
   ```cpp
   int rev = 0, t = n;
   while (t > 0) {
       rev = rev * 10 + t % 10;
       t /= 10;
   }
   ```
3. **十進位轉二進位／任意 `base` 進位（`YKL09`）**
   ```cpp
   string bin;
   while (n > 0) {
       bin += char('0' + n % 2);
       n /= 2;
   }
   reverse(bin.begin(), bin.end()); // 因為是由低位到高位算出，最後翻轉
   ```
4. **最大公因數（內建 1 行搞定，`YKL29`、`YKL30`）**
   ```cpp
   int g = __gcd(a, b);  // 前面有兩條底線！
   ```
5. **極簡質數判斷（試除到根號 `n`，`YKL28`）**
   ```cpp
   bool isPrime(int n) {
       if (n < 2) return false;
       for (int i = 2; i * i <= n; i++)
           if (n % i == 0) return false;
       return true;
   }
   ```
6. **二進位／任意進制字串轉十進位（從左到右累乘，`YKL30`）**
   ```cpp
   long long toDec(string s) {
       long long res = 0;
       for (char c : s) res = res * 2 + (c - '0'); // 換成 base 進位就把 2 改 base！
       return res;
   }
   ```
7. **建表＋由大到小貪心找零（費氏基底 `YKL17`）**
   ```cpp
   // 先把費氏數列 1, 2, 3, 5, 8... 建進陣列 f[]
   bool started = false;
   for (int i = 39; i >= 0; i--) {
       if (n >= f[i]) {
           n -= f[i];
           cout << 1;
           started = true;
       } else if (started) {
           cout << 0;   // 還沒印出第一個 1 之前，不印前導零
       }
   }
   ```
8. **自訂二進位數 `1` 函式 ＋ 十六進位逐位切開（`YKL41 / UVa 10019`）**
   - 十六進位每 1 位數獨立對應 4 個二進位位元，完全不會進位干擾，因此不用真的乘 16 次方，直接用 `m % 10` 逐位切開各自丟進 `cnt()` 加總即可！
   - **白話口訣**：「先算 `b1` 再切位數算 `b2`，進位制數 `1` 做成小函式重複用。」
   ```cpp
   int cnt(int x) {
       int c = 0;
       while (x > 0) { c += x % 2; x /= 2; }
       return c;
   }
   // b1 = cnt(m);  // 先算完 b1，再拆 m 算 b2
   // while (m > 0) { b2 += cnt(m % 10); m /= 10; }
   ```
9. **`void` 遞迴切大數＋單位拆解（孟加拉數字 `YKL34 / UVa 10101`）**
   - 超過千萬（`10000000`）時先丟給自己 `bangla(n / 10000000)` 再印 `" kuti"`，其餘依序由大到小切 `lakh`（$10^5$）、`hajar`（$10^3$）、`shata`（$10^2$）。
   - 輸入 `0` 須在主程式特判（印 `" 0"`），避免 `1 kuti` 尾巴誤印 `0`；每個單位前才印空白可完全避免行尾多空白吃 PE，15 位數需開 `long long`。
10. **短除法直接查價錢（不轉字串）＋ `do...while` 防 `0` ＋ `1e18` 找最小（`YKL47 / UVa 11005`）**
    - 將 `n` 轉成 `b` 進位（`2..36`）時，每次取 `x % b`（餘數剛好是 `0..35`）直接加進 `cost[x % b]` 再 `x /= b`，完全不必轉字串！
    - 用 `do { ... } while (x > 0);` 確保 `n = 0` 時至少會查一次 `cost[0]`；找最小值先設 `long long mn = 1e18;`（**口訣**：「找最小先設超大 `1e18`，找最大先設超小 `0`」，`1e18` 必開 `long long`）。
    ```cpp
    long long mn = 1e18, ans[37] = {};
    for (int b = 2; b <= 36; b++) {
        long long x = n, sum = 0;
        do {
            sum += cost[x % b];
            x /= b;
        } while (x > 0);
        ans[b] = sum;
        if (sum < mn) mn = sum;
    }
    ```
11. **$b$ 進位整除 $(b-1)$ 判斷法 ＋ 62 進位字元轉換（`YKL48 / UVa 10093`）**
    - 小學 9 的倍數判斷法升級版：$b$ 進位數能被 $b - 1$ 整除，只需看各位數字總和 `sum % (b - 1) == 0`，不用轉十進位！
    - 讀進 `string` 逐字元轉換（`0-9` ➔ `c - '0'`、`A-Z` ➔ `c - 'A' + 10`、`a-z` ➔ `c - 'a' + 36`，預設 `v = -1` 自動略過 `+`/`-`）。
    - **防 RE 地雷**：進位起點必寫 `for (int b = max(2, maxD + 1); b <= 62; b++)`，避免輸入 `"0"` 時算 `sum % (1 - 1)` 除以 0！無解固定印 `such number is impossible!`。

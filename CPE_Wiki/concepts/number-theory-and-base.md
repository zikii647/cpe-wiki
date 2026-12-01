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

## 5 塊超值數論積木

1. **拆數字各位數（十進位）**
   ```cpp
   while (n > 0) {
       int d = n % 10;   // 取最右邊一位
       n /= 10;          // 砍掉最右邊一位
   }
   ```
2. **十進位轉二進位／任意 `base` 進位**
   ```cpp
   string bin = "";
   while (n > 0) {
       bin += char('0' + n % 2);
       n /= 2;
   }
   reverse(bin.begin(), bin.end()); // 因為是由低位到高位算出，最後翻轉
   ```
3. **最大公因數（內建 1 行搞定）**
   ```cpp
   int g = __gcd(a, b);  // 前面有兩條底線！
   ```
4. **極簡質數判斷（試除到根號 `n`）**
   ```cpp
   bool isPrime(int n) {
       if (n < 2) return false;
       for (int i = 2; i * i <= n; i++)
           if (n % i == 0) return false;
       return true;
   }
   ```
5. **二進位／任意進制字串轉十進位（從左到右累乘）**
   ```cpp
   long long toDec(string s) {
       long long res = 0;
       for (char c : s) res = res * 2 + (c - '0'); // 換成 base 進位就把 2 改 base！
       return res;
   }
   ```

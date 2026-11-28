#include <bits/stdc++.h>
using namespace std;

int main() {
    long long n;
    while (cin >> n) {
        if (n == 0) break;                 // 讀到 0 就下班結束
        string s = "";                     // 存二進位結果的空字串
        int cnt = 0;                       // 數有幾個 1
        while (n > 0) {                    // 短除法：不斷拿除以 2 的餘數
            if (n % 2 == 1) cnt++;         // 餘數是 1 就幫計數器 +1
            s += char('0' + n % 2);        // 把數字 0 或 1 變成字元 '0'/'1' 接進去
            n /= 2;
        }
        reverse(s.begin(), s.end());       // 收集順序是倒的，最後翻轉回來！
        cout << "The parity of " << s << " is " << cnt << " (mod 2)." << endl;
    }
}

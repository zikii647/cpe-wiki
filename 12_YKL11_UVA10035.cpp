#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b;
    while (cin >> a >> b) {
        if (a == 0 && b == 0) break;             // 兩個都是 0 才結束（不能只看一個！）
        int carry = 0, cnt = 0;                  // 進位與計數器，每組都要歸零
        while (a > 0 || b > 0) {                 // 只要還有任一個數沒拆完就繼續算（防 999+1 漏進位）
            carry = (a % 10 + b % 10 + carry) / 10; // 個位數相加滿 10 進 1，沒滿就是 0
            if (carry) cnt++;                    // 有進位就 +1
            a /= 10;                             // 砍掉個位數，往左移一位
            b /= 10;
        }
        if (cnt == 0) cout << "No carry operation." << endl;
        else if (cnt == 1) cout << "1 carry operation." << endl;
        else cout << cnt << " carry operations." << endl;
    }
}
